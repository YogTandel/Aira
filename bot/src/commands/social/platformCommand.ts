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
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { env } from '@/config/env';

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
    targetDescription: 'Channel URL, @handle, or channel ID',
    normalize: normalizeYoutubeTarget,
    aliases: ['yt'],
  },
  {
    platform: 'twitch',
    commandName: 'twitch',
    label: 'Twitch',
    targetOption: 'user',
    targetDescription: 'Twitch username or channel URL',
    normalize: normalizeTwitchTarget,
  },
  {
    platform: 'kick',
    commandName: 'kicklive',
    label: 'Kick',
    targetOption: 'user',
    targetDescription: 'Kick username or channel URL',
    normalize: normalizeKickTarget,
    aliases: ['kickstream'],
  },
  {
    platform: 'x',
    commandName: 'x',
    label: 'X',
    targetOption: 'user',
    targetDescription: 'X/Twitter @username or profile URL',
    normalize: normalizeXTarget,
    aliases: ['twitter'],
  },
  {
    platform: 'instagram',
    commandName: 'instagram',
    label: 'Instagram',
    targetOption: 'user',
    targetDescription: 'Instagram @username or profile URL',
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

function buildListUI(platform: PlatformConfig, subs: Awaited<ReturnType<typeof listGuildSubscriptions>>) {
  const filtered = subs.filter((s) => s.platform === platform.platform && s.enabled);
  const lines = [
    `${icons.youtube} **${platform.label} subscriptions**`,
    '',
  ];

  if (!filtered.length) {
    lines.push('> No active subscriptions in this server.');
  } else {
    for (const sub of filtered) {
      lines.push(`> <#${sub.channelId}> — \`${sub.target}\``);
    }
  }

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(lines.join('\n')),
  );

  return { components: [container], flags: MessageFlags.IsComponentsV2 };
}

export function buildPlatformCommand(config: PlatformConfig) {
  const data = new SlashCommandBuilder()
    .setName(config.commandName)
    .setDescription(`${config.label} live and content notifications`)
    .addSubcommand((sub) =>
      sub
        .setName('subscribe')
        .setDescription(`Subscribe this channel to ${config.label} alerts`)
        .addStringOption((opt) =>
          opt
            .setName(config.targetOption)
            .setDescription(config.targetDescription)
            .setRequired(true),
        )
        .addChannelOption((opt) =>
          opt
            .setName('channel')
            .setDescription('Alert channel (defaults to current channel)'),
        ),
    )
    .addSubcommand((sub) =>
      sub
        .setName('unsubscribe')
        .setDescription(`Remove a ${config.label} subscription`)
        .addStringOption((opt) =>
          opt
            .setName(config.targetOption)
            .setDescription(config.targetDescription)
            .setRequired(true),
        ),
    )
    .addSubcommand((sub) =>
      sub.setName('list').setDescription(`List ${config.label} subscriptions in this server`),
    )
    .addSubcommand((sub) =>
      sub
        .setName('test')
        .setDescription(`Send a test alert for a ${config.label} subscription`)
        .addStringOption((opt) =>
          opt
            .setName(config.targetOption)
            .setDescription(config.targetDescription)
            .setRequired(true),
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

    const rawTarget = interaction.options.getString(config.targetOption, true);

    if (sub === 'subscribe') {
      const channel =
        interaction.options.getChannel('channel') ?? interaction.channel;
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
      } catch (err) {
        return interaction.reply(
          buildSimpleReply(`${icons.cross} ${(err as Error).message}`, true),
        );
      }

      try {
        await fetchPlatformContent(config.platform, target);
      } catch (err) {
        return interaction.reply(
          buildSimpleReply(
            `${icons.cross} Could not verify ${config.label} target: ${(err as Error).message}`,
            true,
          ),
        );
      }

      await addSubscription({
        guildId: interaction.guild.id,
        channelId: channel.id,
        platform: config.platform,
        target,
        createdBy: interaction.user.id,
      });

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

  return {
    data,
    execute,
    aliases: config.aliases,
  };
}
