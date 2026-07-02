import {
  ChannelType,
  MessageFlags,
  PermissionFlagsBits,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import {
  actionBitrate,
  actionBlock,
  actionClaim,
  actionCreateChat,
  actionDelete,
  actionFind,
  actionInvite,
  actionJoin,
  actionKick,
  actionPassword,
  actionReset,
  actionSetLimit,
  actionSetName,
  actionSetPrivacy,
  actionSetRegion,
  actionToggleWaiting,
  actionTransfer,
  actionTrust,
  actionUnblock,
  actionUntrust,
  buildInfoUI,
} from '@/tempvoice/actions';
import { getTempVoiceSettings, setTempVoiceSettings } from '@/tempvoice/db/tempvoiceDb';
import { postGlobalInterfacePanel, postInterfaceMessage } from '@/tempvoice/interface';
import { requireOwnerSession, requireTempSession } from '@/tempvoice/owner';
import { RTC_REGIONS } from '@/tempvoice/permissions';
import { tvError, tvInfo, tvSuccess } from '@/tempvoice/replies';
import type { PrivacyMode } from '@/tempvoice/types';
import { getMemberTempSession } from '@/tempvoice/context';
import { buildTempVoiceHelpUI } from '@/commands/tempvoice/ui/HelpUI';
import { buildInterfacePayload } from '@/commands/tempvoice/ui/buildInterface';
import { acceptFromWaitingRoom, denyFromWaitingRoom } from '@/tempvoice/waitingRoom';

function parsePrivacy(raw: string): PrivacyMode | null {
  const v = raw.toLowerCase();
  if (v === 'public' || v === 'locked' || v === 'hidden') return v;
  return null;
}

async function replySlash(interaction: any, payload: any) {
  if (payload.components) {
    return interaction.reply({
      ...payload,
      flags: (payload.flags ?? 0) | MessageFlags.IsComponentsV2,
    });
  }
  return interaction.reply(payload);
}

export async function runTempVoiceSubcommand(interaction: any, sub: string) {
  const member = interaction.member;

  if (sub === 'help') {
    const prefix = (await import('@/utils/getGuildPrefix')).getGuildPrefix(
      interaction.guild.id,
    );
    const p = await prefix;
    return interaction.reply({
      components: [buildTempVoiceHelpUI(interaction.client, interaction.guild, p)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (sub === 'setup') {
    if (!member.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return interaction.reply(
        buildSimpleReply(`${icons.cross} You need **Manage Channels** to run setup.`, true),
      );
    }

    const creator = interaction.options.getChannel('creator');
    const category = interaction.options.getChannel('category');
    const panel = interaction.options.getChannel('panel');

    if (!creator || creator.type !== ChannelType.GuildVoice) {
      return interaction.reply(tvError('Select a valid **voice** creator channel.'));
    }

    const me = interaction.guild.members.me;
    const needed = [
      PermissionFlagsBits.ManageChannels,
      PermissionFlagsBits.MoveMembers,
      PermissionFlagsBits.Connect,
      PermissionFlagsBits.SendMessages,
      PermissionFlagsBits.AttachFiles,
    ];

    const missing = needed.filter((p) => !me?.permissions.has(p));
    if (missing.length) {
      return interaction.reply(
        tvError(
          `Bot is missing permissions: ${missing.map((p) => `\`${p}\``).join(', ')}`,
        ),
      );
    }

    await setTempVoiceSettings(interaction.guild.id, {
      creatorChannelId: creator.id,
      categoryId:
        category?.type === ChannelType.GuildCategory
          ? category.id
          : creator.parentId,
      panelChannelId: panel?.isTextBased() ? panel.id : null,
    });

    // Auto-post the global interface panel (like TempVoice) if a panel channel is configured
    const updated = await getTempVoiceSettings(interaction.guild.id);
    let globalPanelResult: { ok: boolean; text: string } = {
      ok: false,
      text: `> Global panel: Not posted (no panel channel set)`,
    };

    if (updated.panelChannelId) {
      const msg = await postGlobalInterfacePanel(interaction.guild, updated);
      globalPanelResult = msg
        ? { ok: true, text: `> Global panel: Posted in <#${msg.channelId}>` }
        : {
            ok: false,
            text:
              `> Global panel: Failed to post (check **Send Messages**, **Attach Files**, **Embed Links** in <#${updated.panelChannelId}>)`,
          };
    }

    return interaction.reply(
      tvSuccess(
        [
          `Temp Voice configured.`,
          `> Creator: <#${creator.id}>`,
          `> Category: <#${category?.id ?? creator.parentId ?? 'none'}>`,
          `> Panel target: ${panel?.isTextBased() ? `<#${panel.id}>` : 'Voice channel chat (default)'}`,
          globalPanelResult.text,
          `> The interface panel is posted automatically when a temp channel is created.`,
          `> You can re-post/update it any time with \`/tempvoice interface\`.`,
        ].join('\n'),
      ),
    );
  }

  if (sub === 'config') {
    if (!member.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return interaction.reply(
        buildSimpleReply(`${icons.cross} You need **Manage Channels**.`, true),
      );
    }

    const key = interaction.options.getString('key');
    const value = interaction.options.getString('value');
    const settings = await getTempVoiceSettings(interaction.guild.id);

    if (!key) {
      const lines = [
        `**Temp Voice config**`,
        `> Creator: ${settings.creatorChannelId ? `<#${settings.creatorChannelId}>` : 'Not set'}`,
        `> Category: ${settings.categoryId ? `<#${settings.categoryId}>` : 'Not set'}`,
        `> Panel: ${settings.panelChannelId ? `<#${settings.panelChannelId}>` : 'VC chat'}`,
        `> Name template: \`${settings.nameTemplate}\``,
        `> Default limit: ${settings.defaultLimit}`,
        `> Default privacy: ${settings.defaultPrivacy}`,
        `> Default bitrate: ${settings.defaultBitrate}`,
        `> Interface: ${settings.interfaceEnabled ? 'On' : 'Off'}`,
      ];
      return interaction.reply(tvInfo(lines.join('\n')));
    }

    const updates: Record<string, unknown> = {};

    switch (key) {
      case 'name_template':
        if (value) updates.nameTemplate = value.slice(0, 100);
        break;
      case 'default_limit': {
        const n = parseInt(value ?? '', 10);
        if (!Number.isNaN(n)) updates.defaultLimit = Math.min(99, Math.max(0, n));
        break;
      }
      case 'default_privacy': {
        const p = parsePrivacy(value ?? '');
        if (p) updates.defaultPrivacy = p;
        break;
      }
      case 'default_bitrate': {
        const b = parseInt(value ?? '', 10);
        if (!Number.isNaN(b)) updates.defaultBitrate = b * 1000;
        break;
      }
      case 'interface':
        updates.interfaceEnabled = value?.toLowerCase() !== 'off';
        break;
      case 'greeting':
        updates.greetingText = value ?? null;
        break;
      default:
        return interaction.reply(
          tvError(
            'Unknown key. Use: `name_template`, `default_limit`, `default_privacy`, `default_bitrate`, `interface`, `greeting`.',
          ),
        );
    }

    await setTempVoiceSettings(interaction.guild.id, updates as any);
    return interaction.reply(tvSuccess(`Updated **${key}**.`));
  }

  if (sub === 'interface') {
    if (!member.permissions.has(PermissionFlagsBits.ManageChannels)) {
      return interaction.reply(
        buildSimpleReply(`${icons.cross} You need **Manage Channels**.`, true),
      );
    }

    const settings = await getTempVoiceSettings(interaction.guild.id);
    const targetChannel = interaction.options.getChannel('channel');

    let voiceChannel = targetChannel?.isVoiceBased() ? targetChannel : null;
    let session = voiceChannel
      ? await (await import('@/tempvoice/db/tempvoiceDb')).getTempVoiceSession(voiceChannel.id)
      : null;

    if (!voiceChannel || !session) {
      const ctx = await getMemberTempSession(member);
      voiceChannel = ctx?.channel ?? null;
      session = ctx?.session ?? null;
    }

    if (!voiceChannel || !session) {
      const panel =
        settings.panelChannelId
          ? interaction.guild.channels.cache.get(settings.panelChannelId)
          : null;

      if (!panel || !panel.isTextBased()) {
        return interaction.reply(
          tvError(
            'No active temp channel found, and configured panel channel is missing. Set panel in `/tempvoice setup` or join a temp channel first.',
          ),
        );
      }

      const msg = await postGlobalInterfacePanel(interaction.guild, settings);

      if (!msg) {
        return interaction.reply(
          tvError(
            'Failed to post panel in the configured channel. Check Send Messages / Attach Files / Embed Links permissions.',
          ),
        );
      }

      return interaction.reply(
        tvSuccess(
          `Global TempVoice panel is ready in <#${msg.channelId}>. It now controls each user's **current** temp channel.`,
        ),
      );
    }

    const posted = await postInterfaceMessage(interaction.guild, voiceChannel, session, settings);
    if (!posted) {
      return interaction.reply(
        tvError(
          'Failed to post interface. Check bot permissions in the target panel channel (Send Messages, Attach Files, Embed Links).',
        ),
      );
    }
    return interaction.reply(tvSuccess(`Interface posted in <#${posted.channelId}>.`));
  }

  if (sub === 'find') {
    const user = interaction.options.getUser('user');
    if (!user) return interaction.reply(tvError('Specify a user.'));
    return replySlash(interaction, await actionFind(interaction.guild, user.id));
  }

  if (sub === 'join') {
    const password = interaction.options.getString('password') ?? '';
    return replySlash(interaction, await actionJoin(member, password));
  }

  if (sub === 'info') {
    const check = await requireTempSession(member);
    if (!check.ok) return interaction.reply(check.reply);
    return interaction.reply({
      components: [
        buildInfoUI(interaction.client, member, check.channel, check.session),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (sub === 'claim') {
    const check = await requireOwnerSession(member, 'claim', true);
    if (!check.ok) return interaction.reply(check.reply);
    return replySlash(
      interaction,
      await actionClaim(member, check.channel, check.session),
    );
  }

  const ownerSubs: Record<string, any> = {
    name: async () => {
      const check = await requireOwnerSession(member, 'name');
      if (!check.ok) return check.reply;
      const n = interaction.options.getString('name');
      if (!n) return tvError('Provide a **name**.');
      return actionSetName(member, check.channel, check.session, n);
    },
    limit: async () => {
      const check = await requireOwnerSession(member, 'limit');
      if (!check.ok) return check.reply;
      const n = interaction.options.getInteger('limit');
      if (n === null) return tvError('Provide a **limit** (0–99).');
      return actionSetLimit(check.channel, check.session, n);
    },
    privacy: async () => {
      const check = await requireOwnerSession(member, 'privacy');
      if (!check.ok) return check.reply;
      const p = interaction.options.getString('mode') as PrivacyMode;
      return actionSetPrivacy(check.channel, check.session, p);
    },
    waiting: async () => {
      const check = await requireOwnerSession(member, 'waiting');
      if (!check.ok) return check.reply;
      const action = interaction.options.getString('action') ?? 'toggle';
      if (action === 'toggle') {
        return actionToggleWaiting(member, check.channel, check.session);
      }

      const u = interaction.options.getUser('user');
      if (!u) return tvError('Specify a user for waiting room accept/deny.');

      if (action === 'accept') {
        const ok = await acceptFromWaitingRoom(interaction.guild, check.session, u.id);
        return ok
          ? tvSuccess(`Accepted <@${u.id}> from waiting room.`)
          : tvError('That user is not in your waiting room.');
      }

      if (action === 'deny') {
        const ok = await denyFromWaitingRoom(interaction.guild, check.session, u.id);
        return ok
          ? tvSuccess(`Denied <@${u.id}> from waiting room.`)
          : tvError('That user is not in your waiting room.');
      }

      return tvError('Invalid waiting action. Use toggle, accept, or deny.');
    },
    chat: async () => {
      const check = await requireOwnerSession(member, 'chat');
      if (!check.ok) return check.reply;
      return actionCreateChat(member, check.channel, check.session);
    },
    trust: async () => {
      const check = await requireOwnerSession(member, 'trust');
      if (!check.ok) return check.reply;
      const u = interaction.options.getUser('user');
      if (!u) return tvError('Specify a user.');
      return actionTrust(check.channel, check.session, u.id);
    },
    untrust: async () => {
      const check = await requireOwnerSession(member, 'untrust');
      if (!check.ok) return check.reply;
      const u = interaction.options.getUser('user');
      if (!u) return tvError('Specify a user.');
      return actionUntrust(check.channel, check.session, u.id);
    },
    block: async () => {
      const check = await requireOwnerSession(member, 'block');
      if (!check.ok) return check.reply;
      const u = interaction.options.getUser('user');
      if (!u) return tvError('Specify a user.');
      return actionBlock(check.channel, check.session, u.id);
    },
    unblock: async () => {
      const check = await requireOwnerSession(member, 'unblock');
      if (!check.ok) return check.reply;
      const u = interaction.options.getUser('user');
      if (!u) return tvError('Specify a user.');
      return actionUnblock(check.channel, check.session, u.id);
    },
    invite: async () => {
      const check = await requireOwnerSession(member, 'invite');
      if (!check.ok) return check.reply;
      const u = interaction.options.getUser('user');
      if (!u) return tvError('Specify a user.');
      return actionInvite(member, u.id, check.channel);
    },
    kick: async () => {
      const check = await requireOwnerSession(member, 'kick');
      if (!check.ok) return check.reply;
      const u = interaction.options.getUser('user');
      if (!u) return tvError('Specify a user.');
      return actionKick(check.channel, check.session, u.id, member.id);
    },
    region: async () => {
      const check = await requireOwnerSession(member, 'region');
      if (!check.ok) return check.reply;
      const r = interaction.options.getString('region') ?? 'automatic';
      return actionSetRegion(check.channel, check.session, r);
    },
    transfer: async () => {
      const check = await requireOwnerSession(member, 'transfer');
      if (!check.ok) return check.reply;
      const u = interaction.options.getUser('user');
      if (!u) return tvError('Specify a user.');
      return actionTransfer(check.channel, check.session, u.id);
    },
    delete: async () => {
      const check = await requireOwnerSession(member, 'delete');
      if (!check.ok) return check.reply;
      return actionDelete(interaction.guild, check.channel, check.session);
    },
    reset: async () => {
      const check = await requireOwnerSession(member, 'reset');
      if (!check.ok) return check.reply;
      return actionReset(member, check.channel, check.session);
    },
    password: async () => {
      const check = await requireOwnerSession(member, 'password');
      if (!check.ok) return check.reply;
      const pass = interaction.options.getString('password');
      return actionPassword(check.session, pass);
    },
    bitrate: async () => {
      const check = await requireOwnerSession(member, 'bitrate');
      if (!check.ok) return check.reply;
      const kbps = interaction.options.getInteger('kbps');
      if (!kbps) return tvError('Provide bitrate in kbps.');
      return actionBitrate(check.channel, check.session, kbps * 1000);
    },
  };

  const handler = ownerSubs[sub];
  if (handler) {
    const payload = await handler();
    return replySlash(interaction, payload);
  }

  return interaction.reply(tvError('Unknown subcommand.'));
}

export async function runTempVoicePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase() ?? 'help';
  const rest = args.slice(1);

  if (sub === 'help') {
    const prefix = await (await import('@/utils/getGuildPrefix')).getGuildPrefix(
      message.guild.id,
    );
    return message.reply({
      components: [buildTempVoiceHelpUI(message.client, message.guild, prefix)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const fakeInteraction = {
    member: message.member,
    guild: message.guild,
    client: message.client,
    user: message.author,
    options: {
      getChannel: () => null,
      getString: (name: string) => {
        if (name === 'name') return rest.join(' ');
        if (name === 'password') return rest.join(' ');
        if (name === 'mode') return rest[0];
        if (name === 'region') return rest[0];
        if (name === 'key') return rest[0];
        if (name === 'value') return rest.slice(1).join(' ');
        return rest.join(' ');
      },
      getInteger: (name: string) => {
        const n = parseInt(rest[0] ?? '', 10);
        return Number.isNaN(n) ? null : n;
      },
      getUser: async (name: string) => {
        const mention = rest[0]?.match(/^<@!?(\d+)>$/);
        if (mention) return message.client.users.fetch(mention[1]).catch(() => null);
        const member = message.mentions.members?.first();
        return member?.user ?? null;
      },
    },
    reply: async (payload: any) => message.reply(payload),
  };

  if (sub === 'setup') {
    return message.reply(
      buildSimpleReply(
        `${icons.info} Use \`/tempvoice setup\` with channel options — prefix setup requires slash for channel picks.`,
        false,
      ),
    );
  }

  if (['find'].includes(sub)) {
    const mention = rest[0]?.match(/^<@!?(\d+)>$/);
    const userId = mention?.[1] ?? message.mentions.users.first()?.id;
    if (!userId) {
      return message.reply(tvError('Mention a user: `tempvoice find @user`'));
    }
    return message.reply(await actionFind(message.guild, userId));
  }

  if (sub === 'join') {
    return message.reply(await actionJoin(message.member, rest.join(' ')));
  }

  if (sub === 'name' && rest.length) {
    const check = await requireOwnerSession(message.member, 'name');
    if (!check.ok) return message.reply(check.reply);
    return message.reply(
      await actionSetName(message.member, check.channel, check.session, rest.join(' ')),
    );
  }

  if (sub === 'limit' && rest[0]) {
    const check = await requireOwnerSession(message.member, 'limit');
    if (!check.ok) return message.reply(check.reply);
    const n = parseInt(rest[0], 10);
    if (Number.isNaN(n)) return message.reply(tvError('Invalid limit.'));
    return message.reply(await actionSetLimit(check.channel, check.session, n));
  }

  if (sub === 'privacy' && rest[0]) {
    const check = await requireOwnerSession(message.member, 'privacy');
    if (!check.ok) return message.reply(check.reply);
    const p = parsePrivacy(rest[0]);
    if (!p) return message.reply(tvError('Use: public, locked, or hidden.'));
    return message.reply(await actionSetPrivacy(check.channel, check.session, p));
  }

  if (sub === 'claim') {
    const check = await requireOwnerSession(message.member, 'claim', true);
    if (!check.ok) return message.reply(check.reply);
    return message.reply(await actionClaim(message.member, check.channel, check.session));
  }

  if (sub === 'info') {
    const check = await requireTempSession(message.member);
    if (!check.ok) return message.reply(check.reply);
    return message.reply({
      components: [
        buildInfoUI(message.client, message.member, check.channel, check.session),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  return message.reply(
    buildSimpleReply(
      `Use \`tempvoice help\` for all commands. Example: \`tempvoice name My Room\`, \`tempvoice limit 5\`.`,
      false,
    ),
  );
}
