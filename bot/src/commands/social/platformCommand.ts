import {
  ContainerBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  TextDisplayBuilder,
} from 'discord.js';

import {
  addSubscription,
  canAddMore,
  countGuildSubscriptions,
  listGuildSubscriptions,
  removeSubscription,
  type NotifyPlatform,
} from '@/social/notify/db';
import {
  fetchPlatformContent,
  normalizeInstagramTarget,
  normalizeKickTarget,
  normalizeTwitchTarget,
  normalizeXTarget,
  normalizeYoutubeTarget,
} from '@/social/notify/fetchers';
import { testSubscription } from '@/social/notify/poller';
import { searchCreators } from '@/social/notify/search';
import { subscribeCreator } from '@/social/notify/subscribeCreator';
import { buildCreatorPickerUI } from '@/social/notify/ui/buildCreatorPicker';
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
  },
  {
    platform: 'twitch',
    commandName: 'twitch',
    label: 'Twitch',
    targetOption: 'user',
    targetDescription: 'Search name — use /twitch find to see avatars',
    normalize: normalizeTwitchTarget,
  },
  {
    platform: 'kick',
    commandName: 'kicklive',
    label: 'Kick',
    targetOption: 'user',
    targetDescription: 'Search name — use /kicklive find to see avatars',
    normalize: normalizeKickTarget,
    aliases: ['kickstream'],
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
    targetDescription: 'Search @username — use /instagram find to see avatars',
    normalize: normalizeInstagramTarget,
    aliases: ['insta', 'ig'],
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
  return [
    `${platformIcon(config)} **${config.label} notifications**`,
    '',
    `> \`/${config.commandName} find\` — browse creators with profile pictures`,
    `> \`/${config.commandName} subscribe\` — search name or pick from list`,
    `> \`/${config.commandName} list\` — view subscriptions`,
    `> \`/${config.commandName} unsubscribe\` — remove one`,
    `> \`/${config.commandName} test\` — send a test alert`,
    '',
    `> Prefix: \`${config.commandName} list\` · \`${config.commandName} subscribe <target>\``,
  ].join('\n');
}

function buildListContent(
  platform: PlatformConfig,
  subs: Awaited<ReturnType<typeof listGuildSubscriptions>>,
): string {
  const filtered = subs.filter((s) => s.platform === platform.platform && s.enabled);
  const lines = [`${platformIcon(platform)} **${platform.label} subscriptions**`, ''];

  if (!filtered.length) {
    lines.push('> No active subscriptions in this server.');
  } else {
    for (const sub of filtered) {
      lines.push(`> <#${sub.channelId}> — \`${sub.target}\``);
    }
  }

  return lines.join('\n');
}

function buildListUI(platform: PlatformConfig, subs: Awaited<ReturnType<typeof listGuildSubscriptions>>) {
  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(buildListContent(platform, subs)),
  );

  return { components: [container], flags: MessageFlags.IsComponentsV2 };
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

export function buildPlatformCommand(config: PlatformConfig) {
  const data = new SlashCommandBuilder()
    .setName(config.commandName)
    .setDescription(`${config.label} live and content notifications`)
    .addSubcommand((sub) =>
      addTargetOption(
        sub
          .setName('subscribe')
          .setDescription(`Subscribe this channel to ${config.label} alerts`),
        config,
      ).addChannelOption((opt: any) =>
        opt
          .setName('alert_channel')
          .setDescription('Alert channel (defaults to current channel)'),
      ),
    )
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
    .addSubcommand((sub) =>
      addTargetOption(
        sub
          .setName('test')
          .setDescription(`Send a test alert for a ${config.label} subscription`),
        config,
      ),
    )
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

  async function execute(interaction: any) {
    if (!interaction.guild) {
      return interaction.reply(buildSimpleReply('This command only works in a server.', true));
    }

    const sub = interaction.options.getSubcommand();

    if (sub === 'list') {
      const subs = await listGuildSubscriptions(interaction.guild.id);
      return interaction.reply(buildListUI(config, subs));
    }

    if (!canManage(interaction)) {
      return interaction.reply(
        buildSimpleReply(`${icons.cross} You need Manage Server for this.`, true),
      );
    }

    const rawTarget =
      sub === 'find'
        ? interaction.options.getString('query', true)
        : interaction.options.getString(config.targetOption, true);

    if (sub === 'find') {
      const results = await searchCreators(config.platform, rawTarget);
      if (!results.length) {
        return interaction.reply(
          buildSimpleReply(`${icons.cross} No ${config.label} creators found for that search.`, true),
        );
      }

      return interaction.reply(buildCreatorPickerUI(config, results));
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
            `${icons.cross} Could not find that ${config.label} creator. Try \`/${config.commandName} find\`.`,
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
      });

      if (!result.ok) {
        return interaction.reply(buildSimpleReply(`${icons.cross} ${result.message}`, true));
      }

      return interaction.reply(
        buildSimpleReply(
          `${icons.tick} Subscribed <#${channel.id}> to **${config.label}** \`${target}\`.`,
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

      const removed = await removeSubscription(
        interaction.guild.id,
        config.platform,
        target,
        interaction.channelId,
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

      await interaction.deferReply({ ephemeral: true });
      try {
        await testSubscription(interaction.client, match);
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

  async function executePrefix(message: any, args: string[]) {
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
      return message.reply(
        buildPrefixMentionReply(message.author, buildListContent(config, subs)),
      );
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
      const count = await countGuildSubscriptions(message.guild.id);
      if (!canAddMore(message.guild.id, count)) {
        return message.reply(
          buildPrefixMentionReply(
            message.author,
            `${icons.cross} Subscription limit reached for this server.`,
          ),
        );
      }

      let target: string;
      try {
        target = await Promise.resolve(config.normalize(targetRaw));
      } catch (err) {
        return message.reply(
          buildPrefixMentionReply(message.author, `${icons.cross} ${(err as Error).message}`),
        );
      }

      try {
        await fetchPlatformContent(config.platform, target);
      } catch (err) {
        return message.reply(
          buildPrefixMentionReply(
            message.author,
            `${icons.cross} Could not verify ${config.label} target: ${(err as Error).message}`,
          ),
        );
      }

      await addSubscription({
        guildId: message.guild.id,
        channelId: message.channel.id,
        platform: config.platform,
        target,
        createdBy: message.author.id,
      });

      return message.reply(
        buildPrefixMentionReply(
          message.author,
          `${icons.tick} Subscribed <#${message.channel.id}> to **${config.label}** \`${target}\`.`,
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

  async function autocomplete(interaction: any) {
    const focused = interaction.options.getFocused(true);
    if (focused.name !== config.targetOption && focused.name !== 'query') {
      return interaction.respond([]);
    }

    const query = String(focused.value ?? '').trim();
    const sub = interaction.options.getSubcommand();

    if ((sub === 'unsubscribe' || sub === 'test') && interaction.guild) {
      const subs = await listGuildSubscriptions(interaction.guild.id);
      const platformSubs = subs.filter((s) => s.platform === config.platform && s.enabled);
      const q = query.toLowerCase();
      const matches = platformSubs
        .filter((s) => !q || s.target.toLowerCase().includes(q))
        .slice(0, 25)
        .map((s) => ({
          name: s.target.slice(0, 100),
          value: s.target.slice(0, 100),
        }));

      if (sub === 'unsubscribe' || matches.length) {
        return interaction.respond(matches);
      }
    }

    if (query.length < 2) {
      return interaction.respond([]);
    }

    try {
      const results = await searchCreators(config.platform, query);
      return interaction.respond(results.slice(0, 25));
    } catch (err) {
      logger.debug(
        `[Social] ${config.commandName} autocomplete: ${(err as Error)?.message ?? err}`,
      );
      return interaction.respond([]);
    }
  }

  return {
    data,
    execute,
    executePrefix,
    autocomplete,
    aliases: config.aliases,
  };
}
