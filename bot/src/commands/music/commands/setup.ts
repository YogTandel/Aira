import {
  ChannelType,
  PermissionFlagsBits,
} from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { setMusicPanelChannel } from '@/music/db/musicDb';
import { deployFreshPanel, MUSIC_PANEL_CHANNEL_NAME } from '@/music/panel';
import {
  ackMusicSlash,
  isMusicSlash,
  respondMusic,
} from '@/music/slashRespond';
import {
  buildMusicSetupDeniedReply,
  canManageMusicTheme,
} from '@/music/themePermission';

export function resolveCategoryFromArgs(guild: any, raw: string) {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const mentionMatch = trimmed.match(/^<#(\d+)>$/);
  const idOrName = mentionMatch?.[1] ?? trimmed;

  return (
    guild.channels.cache.find(
      (c: any) =>
        c.type === ChannelType.GuildCategory &&
        (c.id === idOrName || c.name.toLowerCase() === idOrName.toLowerCase()),
    ) ?? null
  );
}

export async function resolvePanelChannel(guild: any, category?: any) {
  const categoryId =
    category?.type === ChannelType.GuildCategory ? category.id : undefined;

  const existing = guild.channels.cache.find(
    (c: any) =>
      c.type === ChannelType.GuildText && c.name === MUSIC_PANEL_CHANNEL_NAME,
  );

  if (existing) {
    if (categoryId && existing.parentId !== categoryId) {
      await existing.setParent(categoryId, { lockPermissions: false }).catch(() => null);
    }
    return existing;
  }

  return guild.channels.create({
    name: MUSIC_PANEL_CHANNEL_NAME,
    type: ChannelType.GuildText,
    parent: categoryId,
    topic: 'Send a song name or link here — no /play needed.',
    permissionOverwrites: [
      {
        id: guild.roles.everyone.id,
        allow: [
          PermissionFlagsBits.ViewChannel,
          PermissionFlagsBits.SendMessages,
          PermissionFlagsBits.ReadMessageHistory,
        ],
      },
    ],
  });
}

export function assertPanelPermissions(source: any, guild: any) {
  if (!canManageMusicTheme(source)) {
    return { ok: false as const, denied: true as const };
  }

  const me = guild.members.me;
  if (!me?.permissions.has(PermissionFlagsBits.ManageChannels)) {
    return {
      ok: false as const,
      error: buildSimpleReply(
        `${icons.cross} I need **Manage Channels** to create the music panel channel.`,
        true,
      ),
    };
  }

  if (!me.permissions.has(PermissionFlagsBits.ManageMessages)) {
    return {
      ok: false as const,
      error: buildSimpleReply(
        `${icons.cross} I need **Manage Messages** to clear the panel channel.`,
        true,
      ),
    };
  }

  return { ok: true as const, me };
}

async function runSetup(source: any, category?: any) {
  const guild = source.guild;
  const isSlash = isMusicSlash(source);

  const perms = assertPanelPermissions(source, guild);

  if (!perms.ok) {
    if (perms.denied) {
      return respondMusic(
        source,
        buildSimpleReply(`${icons.cross} ${buildMusicSetupDeniedReply().content}`, true),
      );
    }
    return isSlash ? respondMusic(source, perms.error) : source.channel.send(perms.error);
  }

  if (isSlash) {
    await ackMusicSlash(source);
  }

  const panelChannel = await resolvePanelChannel(guild, category);

  await panelChannel.permissionOverwrites
    .edit(perms.me.id, {
      ViewChannel: true,
      SendMessages: true,
      ManageMessages: true,
      EmbedLinks: true,
      AttachFiles: true,
      ReadMessageHistory: true,
    })
    .catch(() => null);

  if (isManagerBot() && isFleetMode()) {
    await setMusicPanelChannel(guild.id, panelChannel.id);

    const categoryNote =
      category?.type === ChannelType.GuildCategory
        ? ` under **${category.name}**`
        : panelChannel.parent
          ? ` under **${panelChannel.parent.name}**`
          : '';

    const { getGuildPresentPlayers, hasFleetWorkerInGuild } = await import('@/music/fleet/guildWorkers');
    const { deployMasterPanel } = await import('@/music/fleet/masterPanel');
    const { buildFleetWorkerInviteRows } = await import('@/music/fleet/inviteLinks');
    const { buildFleetSetupCompletePayload, buildFleetSetupMissingWorkersPayload } = await import(
      '@/commands/music/ui/buildFleetSetupUI'
    );

    const present = await getGuildPresentPlayers(guild);

    if (!hasFleetWorkerInGuild(present)) {
      const missingWorkers = buildFleetWorkerInviteRows(present).filter((row) => !row.inGuild);
      return respondMusic(
        source,
        buildFleetSetupMissingWorkersPayload({ inviteRows: missingWorkers, ephemeral: isSlash }),
      );
    }

    try {
      await deployMasterPanel(source.client, guild.id, panelChannel);
    } catch {
      return respondMusic(
        source,
        buildSimpleReply(
          `${icons.cross} Could not create the fleet panel. Check my channel permissions and try again.`,
          true,
        ),
      );
    }

    const inviteRows = buildFleetWorkerInviteRows(present);
    return respondMusic(
      source,
      buildFleetSetupCompletePayload({
        panelChannelMention: `${panelChannel}`,
        categoryNote,
        inviteRows,
        ephemeral: isSlash,
      }),
    );
  }

  await deployFreshPanel(source.client, guild.id, panelChannel);

  const categoryNote =
    category?.type === ChannelType.GuildCategory
      ? ` under **${category.name}**`
      : panelChannel.parent
        ? ` under **${panelChannel.parent.name}**`
        : '';

  return respondMusic(
    source,
    buildSimpleReply(
      `${icons.tick} Music panel ready in ${panelChannel}${categoryNote}. Send song names or links there.`,
      true,
    ),
  );
}

export async function execute(interaction: any, category?: any) {
  return runSetup(interaction, category);
}

export async function executePrefix(message: any, args: string[]) {
  const categoryArg = args.join(' ').trim();
  const category = categoryArg ? resolveCategoryFromArgs(message.guild, categoryArg) : null;

  if (categoryArg && !category) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} Category **${categoryArg}** not found. Use an existing category name or ID.`,
        false,
      ),
    );
  }

  return runSetup(message, category);
}
