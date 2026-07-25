import {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandSubcommandGroupBuilder,
} from 'discord.js';

import {
  canAddMore,
  countGuildSubscriptions,
  listGuildSubscriptions,
  removeSubscription,
  updateStreamSettings,
  type NotifyPlatform,
} from '@/social/notify/db';
import type { SocialStreamSettings } from '@/db/schema';
import {
  normalizeInstagramTarget,
  normalizeKickTarget,
  normalizeTwitchTarget,
  normalizeXTarget,
  normalizeYoutubeTarget,
} from '@/social/notify/fetchers';
import { testSubscription } from '@/social/notify/poller';
import { searchCreators } from '@/social/notify/search';
import { toAutocompleteChoices } from '@/social/notify/search/types';
import { subscribeCreator } from '@/social/notify/subscribeCreator';
import { buildCreatorPickerUI } from '@/social/notify/ui/buildCreatorPicker';
import { buildSubscriptionListUI } from '@/social/notify/ui/buildSubscriptionList';
import { buildPrefixMentionReply, buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { env } from '@/config/env';
import { logger } from '@/utils/logger';

export type PlatformConfig = {
  platform: NotifyPlatform;
  commandName: string;
  label: string;
  targetOption: string;
  targetDescription: string;
  normalize: (input: string) => string | Promise<string>;
  aliases?: string[];
  /** Twitch/Kick/YouTube: DinkDonk-style live embeds with offline updates */
  streamAlerts?: boolean;
  /** Instagram: custom post message + ping role */
  alertSettings?: boolean;
};

export const PLATFORM_CONFIGS: PlatformConfig[] = [
  {
    platform: 'youtube',
    commandName: 'youtube',
    label: 'YouTube',
    targetOption: 'channel',
    targetDescription: 'Search name — use /youtube find to see avatars',
    normalize: normalizeYoutubeTarget,
    aliases: ['yt'],
    streamAlerts: true,
  },
  {
    platform: 'twitch',
    commandName: 'twitch',
    label: 'Twitch',
    targetOption: 'user',
    targetDescription: 'Search name — use /twitch find to see avatars',
    normalize: normalizeTwitchTarget,
    streamAlerts: true,
  },
  {
    platform: 'kick',
    commandName: 'kicklive',
    label: 'Kick',
    targetOption: 'user',
    targetDescription: 'Search name — use /kicklive find to see avatars',
    normalize: normalizeKickTarget,
    aliases: ['kickstream'],
    streamAlerts: true,
  },
  {
    platform: 'x',
    commandName: 'x',
    label: 'X',
    targetOption: 'user',
    targetDescription: 'Search @username — use /x find to see avatars',
    normalize: normalizeXTarget,
    aliases: ['twitter'],
  },
  {
    platform: 'instagram',
    commandName: 'instagram',
    label: 'Instagram',
    targetOption: 'user',
    targetDescription: 'Instagram @username (use /instagram find to verify + avatars)',
    normalize: normalizeInstagramTarget,
    aliases: ['insta', 'ig'],
    alertSettings: true,
  },
];

function canManage(interaction: any): boolean {
  const member = interaction.member;
  if (!member) return false;
  if (interaction.guild?.ownerId === interaction.user.id) return true;
  if (env.DEVS_IDS.includes(interaction.user.id)) return true;
  return member.permissions?.has(PermissionFlagsBits.ManageGuild) ?? false;
}

function canManageMessage(message: any): boolean {
  if (!message.guild) return false;
  if (message.guild.ownerId === message.author.id) return true;
  if (env.DEVS_IDS.includes(message.author.id)) return true;
  return message.member?.permissions?.has(PermissionFlagsBits.ManageGuild) ?? false;
}

function platformIcon(config: PlatformConfig): string {
  const map: Record<NotifyPlatform, string> = {
    youtube: icons.youtube,
    twitch: icons.twitch,
    kick: icons.kick,
    x: icons.x,
    instagram: icons.instagram,
  };
  return map[config.platform];
}

function buildPrefixHelp(config: PlatformConfig): string {
  const streamExtra = config.streamAlerts
    ? [
        '',
        '**Stream alert options** (subscribe / edit):',
        '> `ping_role` · `live_message` · `offline_message` · `cleanup`',
        '> Templates: `{{name}}` `{{url}}` `{{title}}` `{{game}}`',
        `> \`/social ${config.commandName} edit\` — change alert settings`,
      ]
    : [];

  const postExtra = config.alertSettings
    ? [
        '',
        '**Post alert options** (subscribe / edit):',
        '> `ping_role` · `post_message`',
        '> Templates: `{{name}}` `{{url}}` `{{title}}` `{{caption}}`',
        `> \`/social ${config.commandName} edit\` — change alert settings`,
      ]
    : [];

  return [
    `${platformIcon(config)} **${config.label} notifications**`,
    '',
    `> \`/social ${config.commandName} find\` — browse creators with profile pictures`,
    `> \`/social ${config.commandName} subscribe\` — search name or pick from list`,
    `> \`/social ${config.commandName} list\` — view subscriptions`,
    `> \`/social ${config.commandName} unsubscribe\` — remove one`,
    `> \`/social ${config.commandName} test\` — send a test alert`,
    ...streamExtra,
    ...postExtra,
    '',
    `> Prefix: \`${config.commandName} list\` · \`${config.commandName} subscribe <target>\``,
  ].join('\n');
}

function addPostAlertSubscribeOptions(sub: any) {
  return sub
    .addRoleOption((opt: any) =>
      opt.setName('ping_role').setDescription('Role to ping on new posts'),
    )
    .addStringOption((opt: any) =>
      opt
        .setName('post_message')
        .setDescription('Custom post message ({{name}} {{url}} {{title}} {{caption}})'),
    );
}

function postSettingsFromInteraction(interaction: any): SocialStreamSettings | undefined {
  const pingRole = interaction.options.getRole('ping_role');
  const postMessage = interaction.options.getString('post_message');

  if (!pingRole && !postMessage) return undefined;

  const settings: SocialStreamSettings = {};
  if (pingRole) settings.pingRoleId = pingRole.id;
  if (postMessage) settings.postMessage = postMessage;
  return settings;
}

function postSettingsFromEditInteraction(
  interaction: any,
  existing?: SocialStreamSettings | null,
): SocialStreamSettings {
  const merged: SocialStreamSettings = { ...(existing ?? {}) };
  const pingRole = interaction.options.getRole('ping_role');
  const removePing = interaction.options.getBoolean('remove_ping_role');
  const postMessage = interaction.options.getString('post_message');

  if (removePing) delete merged.pingRoleId;
  else if (pingRole) merged.pingRoleId = pingRole.id;
  if (postMessage != null) merged.postMessage = postMessage || undefined;

  return merged;
}

function addStreamSubscribeOptions(sub: any) {
  return sub
    .addRoleOption((opt: any) =>
      opt.setName('ping_role').setDescription('Role to ping when they go live'),
    )
    .addStringOption((opt: any) =>
      opt
        .setName('live_message')
        .setDescription('Custom live message ({{name}} {{url}} {{title}} {{game}})'),
    )
    .addStringOption((opt: any) =>
      opt
        .setName('offline_message')
        .setDescription('Custom offline message ({{name}} {{url}} {{title}})'),
    )
    .addBooleanOption((opt: any) =>
      opt
        .setName('cleanup')
        .setDescription('Delete the alert message when the stream ends'),
    );
}

function streamSettingsFromInteraction(interaction: any): SocialStreamSettings | undefined {
  const pingRole = interaction.options.getRole('ping_role');
  const liveMessage = interaction.options.getString('live_message');
  const offlineMessage = interaction.options.getString('offline_message');
  const cleanup = interaction.options.getBoolean('cleanup');

  if (!pingRole && !liveMessage && !offlineMessage && cleanup == null) return undefined;

  const settings: SocialStreamSettings = {};
  if (pingRole) settings.pingRoleId = pingRole.id;
  if (liveMessage) settings.liveMessage = liveMessage;
  if (offlineMessage) settings.offlineMessage = offlineMessage;
  if (cleanup != null) settings.cleanup = cleanup;
  return settings;
}

function streamSettingsFromEditInteraction(
  interaction: any,
  existing?: SocialStreamSettings | null,
): SocialStreamSettings {
  const merged: SocialStreamSettings = { ...(existing ?? {}) };
  const pingRole = interaction.options.getRole('ping_role');
  const removePing = interaction.options.getBoolean('remove_ping_role');
  const liveMessage = interaction.options.getString('live_message');
  const offlineMessage = interaction.options.getString('offline_message');
  const cleanup = interaction.options.getBoolean('cleanup');

  if (removePing) delete merged.pingRoleId;
  else if (pingRole) merged.pingRoleId = pingRole.id;
  if (liveMessage != null) merged.liveMessage = liveMessage || undefined;
  if (offlineMessage != null) merged.offlineMessage = offlineMessage || undefined;
  if (cleanup != null) merged.cleanup = cleanup;

  return merged;
}

function addTargetOption(sub: any, config: PlatformConfig) {
  return sub.addStringOption((opt: any) =>
    opt
      .setName(config.targetOption)
      .setDescription(config.targetDescription)
      .setRequired(true)
      .setAutocomplete(true),
  );
}

export function buildPlatformGroup(
  group: SlashCommandSubcommandGroupBuilder,
  config: PlatformConfig,
): SlashCommandSubcommandGroupBuilder {
  const data = group
    .setName(config.commandName)
    .setDescription(`${config.label} live and content notifications`)
    .addSubcommand((sub) => {
      let s = sub
        .setName('subscribe')
        .setDescription(`Subscribe this channel to ${config.label} alerts`);
      s = addTargetOption(s, config);
      s = s.addChannelOption((opt: any) =>
        opt
          .setName('alert_channel')
          .setDescription('Alert channel (defaults to current channel)'),
      );
      if (config.streamAlerts) s = addStreamSubscribeOptions(s);
      if (config.alertSettings) s = addPostAlertSubscribeOptions(s);
      return s;
    })
    .addSubcommand((sub) =>
      addTargetOption(
        sub
          .setName('unsubscribe')
          .setDescription(`Remove a ${config.label} subscription`),
        config,
      ),
    )
    .addSubcommand((sub) =>
      sub.setName('list').setDescription(`List ${config.label} subscriptions in this server`),
    )
    .addSubcommand((sub) => {
      let s = addTargetOption(
        sub.setName('test').setDescription(`Send a test alert for a ${config.label} subscription`),
        config,
      );
      if (config.streamAlerts) {
        s = s.addStringOption((opt: any) =>
          opt
            .setName('message_type')
            .setDescription('Preview online or offline alert (streamer need not be live for offline)')
            .addChoices(
              { name: 'Online (live preview)', value: 'online' },
              { name: 'Offline preview', value: 'offline' },
            ),
        );
      }
      return s;
    })
    .addSubcommand((sub) =>
      sub
        .setName('find')
        .setDescription(`Browse ${config.label} creators with profile pictures`)
        .addStringOption((opt: any) =>
          opt
            .setName('query')
            .setDescription(`Search ${config.label} creator name`)
            .setRequired(true)
            .setAutocomplete(true),
        ),
    );

  if (config.streamAlerts) {
    data.addSubcommand((sub) => {
      let s = sub
        .setName('edit')
        .setDescription(`Edit ${config.label} stream alert settings`);
      s = addTargetOption(s, config);
      s = s
        .addChannelOption((opt: any) =>
          opt.setName('alert_channel').setDescription('Alert channel (defaults to current)'),
        )
        .addRoleOption((opt: any) =>
          opt.setName('ping_role').setDescription('Role to ping when they go live'),
        )
        .addBooleanOption((opt: any) =>
          opt.setName('remove_ping_role').setDescription('Remove the ping role'),
        )
        .addStringOption((opt: any) =>
          opt.setName('live_message').setDescription('Custom live message template'),
        )
        .addStringOption((opt: any) =>
          opt.setName('offline_message').setDescription('Custom offline message template'),
        )
        .addBooleanOption((opt: any) =>
          opt.setName('cleanup').setDescription('Delete alert when stream ends'),
        );
      return s;
    });
  }

  if (config.alertSettings) {
    data.addSubcommand((sub) => {
      let s = sub
        .setName('edit')
        .setDescription(`Edit ${config.label} post alert settings`);
      s = addTargetOption(s, config);
      s = s
        .addChannelOption((opt: any) =>
          opt.setName('alert_channel').setDescription('Alert channel (defaults to current)'),
        )
        .addRoleOption((opt: any) =>
          opt.setName('ping_role').setDescription('Role to ping on new posts'),
        )
        .addBooleanOption((opt: any) =>
          opt.setName('remove_ping_role').setDescription('Remove the ping role'),
        )
        .addStringOption((opt: any) =>
          opt.setName('post_message').setDescription('Custom post message template'),
        );
      return s;
    });
  }

  return data;
}

export async function executePlatform(config: PlatformConfig, interaction: any) {
    if (!interaction.guild) {
      return interaction.reply(buildSimpleReply('This command only works in a server.', true));
    }

    const sub = interaction.options.getSubcommand();

    if (sub === 'list') {
      await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });
      const subs = await listGuildSubscriptions(interaction.guild.id);
      return interaction.editReply(await buildSubscriptionListUI(config, subs));
    }

    if (!canManage(interaction)) {
      return interaction.reply(
        buildSimpleReply(`${icons.cross} You need Manage Server for this.`, true),
      );
    }

    const rawTarget =
      sub === 'find'
        ? interaction.options.getString('query', true)
        : sub === 'list'
          ? ''
          : interaction.options.getString(config.targetOption, true);

    if (sub === 'find') {
      await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });
      const results = await searchCreators(config.platform, rawTarget);
      if (!results.length) {
        return interaction.editReply(
          buildSimpleReply(`${icons.cross} No ${config.label} creators found for that search.`, true),
        );
      }

      return interaction.editReply(buildCreatorPickerUI(config, results));
    }

    if (sub === 'subscribe') {
      const channel =
        interaction.options.getChannel('alert_channel') ?? interaction.channel;
      if (!channel || !('id' in channel)) {
        return interaction.reply(buildSimpleReply(`${icons.cross} Invalid channel.`, true));
      }

      const count = await countGuildSubscriptions(interaction.guild.id);
      if (!canAddMore(interaction.guild.id, count)) {
        return interaction.reply(
          buildSimpleReply(`${icons.cross} Subscription limit reached for this server.`, true),
        );
      }

      let target: string;
      try {
        target = await Promise.resolve(config.normalize(rawTarget));
      } catch {
        const results = await searchCreators(config.platform, rawTarget);
        if (results.length) {
          return interaction.reply(
            buildCreatorPickerUI(
              config,
              results,
              `**Pick a ${config.label} creator**\n> Discord's search dropdown cannot show avatars — choose the right profile below.`,
            ),
          );
        }

        return interaction.reply(
          buildSimpleReply(
            `${icons.cross} Could not find that ${config.label} creator. Try \`/social ${config.commandName} find\`.`,
            true,
          ),
        );
      }

      const result = await subscribeCreator({
        guildId: interaction.guild.id,
        channelId: channel.id,
        platform: config.platform,
        label: config.label,
        target,
        createdBy: interaction.user.id,
        streamSettings: config.streamAlerts
          ? streamSettingsFromInteraction(interaction)
          : config.alertSettings
            ? postSettingsFromInteraction(interaction)
            : undefined,
      });

      if (!result.ok) {
        return interaction.reply(buildSimpleReply(`${icons.cross} ${result.message}`, true));
      }

      return interaction.reply(
        buildSimpleReply(
          result.warning
            ? `${icons.tick} ${result.warning}`
            : `${icons.tick} Subscribed <#${channel.id}> to **${config.label}** \`${target}\`.`,
          true,
        ),
      );
    }

    if (sub === 'unsubscribe') {
      let target: string;
      try {
        target = await Promise.resolve(config.normalize(rawTarget));
      } catch {
        target = rawTarget.toLowerCase();
      }

      const alertChannel = interaction.options.getChannel('alert_channel');
      const removed = await removeSubscription(
        interaction.guild.id,
        config.platform,
        target,
        alertChannel?.id ?? interaction.channelId,
      );

      return interaction.reply(
        buildSimpleReply(
          removed
            ? `${icons.tick} Unsubscribed **${config.label}** \`${target}\`.`
            : `${icons.cross} No matching subscription found.`,
          true,
        ),
      );
    }

    if (sub === 'edit' && (config.streamAlerts || config.alertSettings)) {
      const alertChannel =
        interaction.options.getChannel('alert_channel') ?? interaction.channel;

      let target: string;
      try {
        target = await Promise.resolve(config.normalize(rawTarget));
      } catch (err) {
        return interaction.reply(
          buildSimpleReply(`${icons.cross} ${(err as Error).message}`, true),
        );
      }

      const subs = await listGuildSubscriptions(interaction.guild.id);
      const match = subs.find(
        (s) =>
          s.platform === config.platform &&
          s.target === target &&
          s.channelId === alertChannel?.id &&
          s.enabled,
      );

      if (!match) {
        return interaction.reply(
          buildSimpleReply(`${icons.cross} No subscription found for that target and channel.`, true),
        );
      }

      const settings = config.streamAlerts
        ? streamSettingsFromEditInteraction(interaction, match.streamSettings)
        : postSettingsFromEditInteraction(interaction, match.streamSettings);
      await updateStreamSettings(
        interaction.guild.id,
        config.platform,
        target,
        alertChannel!.id,
        settings,
      );

      return interaction.reply(
        buildSimpleReply(`${icons.tick} Updated **${config.label}** alert settings for \`${target}\`.`, true),
      );
    }

    if (sub === 'test') {
      let target: string;
      try {
        target = await Promise.resolve(config.normalize(rawTarget));
      } catch (err) {
        return interaction.reply(
          buildSimpleReply(`${icons.cross} ${(err as Error).message}`, true),
        );
      }

      const subs = await listGuildSubscriptions(interaction.guild.id);
      const match = subs.find(
        (s) => s.platform === config.platform && s.target === target && s.enabled,
      );

      if (!match) {
        return interaction.reply(
          buildSimpleReply(`${icons.cross} Subscribe first, then run test.`, true),
        );
      }

      await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });
      try {
        const messageType = config.streamAlerts
          ? (interaction.options.getString('message_type') as 'online' | 'offline' | null)
          : null;
        await testSubscription(interaction.client, match, messageType ?? undefined);
        return interaction.editReply(
          buildSimpleReply(`${icons.tick} Test alert sent to <#${match.channelId}>.`, true),
        );
      } catch (err) {
        return interaction.editReply(
          buildSimpleReply(`${icons.cross} ${(err as Error).message}`, true),
        );
      }
    }

    return interaction.reply(buildSimpleReply(`${icons.cross} Unknown subcommand.`, true));
}

export async function executePlatformPrefix(config: PlatformConfig, message: any, args: string[]) {
    if (!message.guild) {
      return message.reply(
        buildPrefixMentionReply(message.author, `${icons.cross} Use this in a server.`),
      );
    }

    const sub = args[0]?.toLowerCase();
    const targetRaw = args.slice(1).join(' ').trim();

    if (!sub || sub === 'help') {
      return message.reply(
        buildPrefixMentionReply(message.author, buildPrefixHelp(config)),
      );
    }

    if (sub === 'list') {
      const subs = await listGuildSubscriptions(message.guild.id);
      return message.reply(await buildSubscriptionListUI(config, subs, message.author.id));
    }

    if (!canManageMessage(message)) {
      return message.reply(
        buildPrefixMentionReply(
          message.author,
          `${icons.cross} You need **Manage Server** for this.`,
        ),
      );
    }

    if (!targetRaw) {
      return message.reply(
        buildPrefixMentionReply(
          message.author,
          `${icons.cross} Missing ${config.targetOption}. Example: \`${config.commandName} ${sub} @creator\``,
        ),
      );
    }

    if (sub === 'subscribe') {
      const result = await subscribeCreator({
        guildId: message.guild.id,
        channelId: message.channel.id,
        platform: config.platform,
        label: config.label,
        target: targetRaw,
        createdBy: message.author.id,
      });

      return message.reply(
        buildPrefixMentionReply(
          message.author,
          result.ok
            ? result.warning
              ? `${icons.tick} ${result.warning}`
              : `${icons.tick} Subscribed <#${message.channel.id}> to **${config.label}** \`${targetRaw}\`.`
            : `${icons.cross} ${result.message}`,
        ),
      );
    }

    if (sub === 'unsubscribe') {
      let target: string;
      try {
        target = await Promise.resolve(config.normalize(targetRaw));
      } catch {
        target = targetRaw.toLowerCase();
      }

      const removed = await removeSubscription(
        message.guild.id,
        config.platform,
        target,
        message.channel.id,
      );

      return message.reply(
        buildPrefixMentionReply(
          message.author,
          removed
            ? `${icons.tick} Unsubscribed **${config.label}** \`${target}\`.`
            : `${icons.cross} No matching subscription found.`,
        ),
      );
    }

    if (sub === 'test') {
      let target: string;
      try {
        target = await Promise.resolve(config.normalize(targetRaw));
      } catch (err) {
        return message.reply(
          buildPrefixMentionReply(message.author, `${icons.cross} ${(err as Error).message}`),
        );
      }

      const subs = await listGuildSubscriptions(message.guild.id);
      const match = subs.find(
        (s) => s.platform === config.platform && s.target === target && s.enabled,
      );

      if (!match) {
        return message.reply(
          buildPrefixMentionReply(
            message.author,
            `${icons.cross} Subscribe first, then run test.`,
          ),
        );
      }

      try {
        await testSubscription(message.client, match);
        return message.reply(
          buildPrefixMentionReply(
            message.author,
            `${icons.tick} Test alert sent to <#${match.channelId}>.`,
          ),
        );
      } catch (err) {
        return message.reply(
          buildPrefixMentionReply(message.author, `${icons.cross} ${(err as Error).message}`),
        );
      }
    }

    return message.reply(
      buildPrefixMentionReply(
        message.author,
        `${icons.cross} Unknown subcommand. Try \`${config.commandName} help\`.`,
      ),
    );
}

export async function autocompletePlatform(config: PlatformConfig, interaction: any) {
    try {
      const focused = interaction.options.getFocused(true);
      if (focused.name !== config.targetOption && focused.name !== 'query') {
        return interaction.respond([]);
      }

      const query = String(focused.value ?? '').trim();
      const sub = interaction.options.getSubcommand(false) ?? '';

      if ((sub === 'unsubscribe' || sub === 'test') && interaction.guild) {
        const subs = await listGuildSubscriptions(interaction.guild.id);
        const platformSubs = subs.filter((s) => s.platform === config.platform && s.enabled);
        const q = query.toLowerCase();
        const matches = platformSubs
          .filter((s) => !q || s.target.toLowerCase().includes(q) || (s.displayName || '').toLowerCase().includes(q))
          .slice(0, 25)
          .map((s) => ({
            name: (s.displayName ? `${s.displayName} (@${s.target})` : s.target).slice(0, 100),
            value: s.target.slice(0, 100),
          }));

        if (sub === 'unsubscribe' || matches.length) {
          return interaction.respond(matches);
        }
      }

      if (query.length < 2) {
        return interaction.respond([]);
      }

      const results = await searchCreators(config.platform, query, { lightweight: true });
      return interaction.respond(toAutocompleteChoices(results));
    } catch (err) {
      logger.debug(
        `[Social] ${config.commandName} autocomplete: ${(err as Error)?.message ?? err}`,
      );
      try {
        if (!interaction.responded) await interaction.respond([]);
      } catch {
        // expired
      }
    }
}
