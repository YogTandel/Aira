import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MessageFlags,
} from 'discord.js';
import { env } from '@/config/env';
import { isWorkerBot } from '@/config/botRole';
import { LAVALINK_DEFAULT_SEARCH, lavalinkNodes } from '@/config/lavalink';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

/**
 * CHANNEL CONFIG
 */
const CHANNELS = {
  error: env.ERROR_LOG_CHANNEL_ID,
  guild: env.GUILD_LOG_CHANNEL_ID,
  status: env.STATUS_LOG_CHANNEL_ID,
  command: env.COMMAND_LOG_CHANNEL_ID,
  report: env.REPORT_LOG_CHANNEL_ID || env.ERROR_LOG_CHANNEL_ID,
};

/**
 *  SEND HELPER (MULTI CHANNEL)
 */
async function send(client: any, container: ContainerBuilder, channelId: string) {
  if (!channelId?.trim() || isWorkerBot()) return;

  try {
    const channel =
      client.channels.cache.get(channelId) ??
      (await client.channels.fetch(channelId).catch(() => null));

    if (!channel?.isTextBased?.()) {
      logger.error(`❌ Log channel not found or not text: ${channelId}`);
      return;
    }

    await channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: {
        parse: [],
      },
    });
  } catch (err) {
    logger.error('Log send failed:', err);
  }
}

/**
 * COMMAND LOG
 */
export async function sendCommandLog(data: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  const container = new ContainerBuilder()
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`# Command Executed`))
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `${icons.arrow} **Command:** ${data.command}`,
              `${icons.arrow} **Guild:** ${data.guild?.name} (${data.guild?.id})`,
              `${icons.arrow} **Channel:** ${data.channel?.name} (${data.channel?.id})`,
              `${icons.arrow} **User:** <@${data.user.id}>`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(data.user.displayAvatarURL({ size: 256 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F> • <t:${timestamp}:R>`),
    );

  await send(data.client, container, CHANNELS.command);
}

/**
 * STARTUP LOG
 */
export async function sendStartupLog(client: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  const container = new ContainerBuilder()
    .setAccentColor(0x57f287)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `## ${icons.tick} Bot Online`,
              `**Tag:** ${client.user.tag}`,
              `**Servers:** ${client.guilds.cache.size}`,
              `**Version:** ${env.VERSION}`,
              `**Audio nodes:** ${lavalinkNodes.length} node(s) configured`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user?.displayAvatarURL({ size: 256 }) ?? ''),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F> • <t:${timestamp}:R>`),
    );

  await send(client, container, CHANNELS.status);
}

type LavalinkNodeInfo = {
  name: string;
  host: string;
  port: number;
  secure?: boolean;
};

type LavalinkStatusLogData = {
  client: any;
  event: 'connect' | 'reconnect' | 'disconnect' | 'error';
  node: LavalinkNodeInfo;
  connectedCount: number;
  totalCount: number;
  reason?: string;
  error?: string;
};

function formatNodeEndpoint(node: LavalinkNodeInfo) {
  const scheme = node.secure ? 'https' : 'http';
  return `${scheme}://${node.host}:${node.port}`;
}

/**
 * LAVALINK STATUS LOG
 */
export async function sendLavalinkStatusLog(data: LavalinkStatusLogData) {
  const timestamp = Math.floor(Date.now() / 1000);
  const endpoint = formatNodeEndpoint(data.node);
  const nodesOnline = `${data.connectedCount}/${data.totalCount}`;

  const eventMeta = {
    connect: {
      color: 0x57f287,
      title: `${icons.music} Audio Node Online`,
      lines: [
        `**Node:** \`${data.node.name}\``,
        `**Endpoint:** \`${endpoint}\``,
        `**Nodes online:** ${nodesOnline}`,
        `**Search:** \`${process.env.LAVALINK_SEARCH_PLATFORM || LAVALINK_DEFAULT_SEARCH}\``,
      ],
    },
    reconnect: {
      color: 0x57f287,
      title: `${icons.tick} Audio Node Reconnected`,
      lines: [
        `**Node:** \`${data.node.name}\``,
        `**Endpoint:** \`${endpoint}\``,
        `**Nodes online:** ${nodesOnline}`,
      ],
    },
    disconnect: {
      color: 0xfee75c,
      title: `${icons.warn} Audio Node Disconnected`,
      lines: [
        `**Node:** \`${data.node.name}\``,
        `**Endpoint:** \`${endpoint}\``,
        `**Reason:** ${data.reason || 'Unknown'}`,
        `**Nodes online:** ${nodesOnline}`,
      ],
    },
    error: {
      color: 0xed4245,
      title: `${icons.cross} Audio Node Error`,
      lines: [
        `**Node:** \`${data.node.name}\``,
        `**Endpoint:** \`${endpoint}\``,
        `**Error:** ${data.error || 'Unknown error'}`,
        `**Nodes online:** ${nodesOnline}`,
      ],
    },
  }[data.event];

  const container = new ContainerBuilder()
    .setAccentColor(eventMeta.color)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [`## ${eventMeta.title}`, '', ...eventMeta.lines].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(data.client.user.displayAvatarURL({ size: 256 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F> • <t:${timestamp}:R>`),
    );

  await send(data.client, container, CHANNELS.status);
}

/**
 * ERROR LOG
 */
export async function sendErrorLog(error: any, context?: string, client?: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  if (!client) return;

  const container = new ContainerBuilder()
    .setAccentColor(0xed4245)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`# ${icons.cross} Error Occurred`),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**Context:** ${context || 'Unknown'}`,
          `\`\`\`${String(error?.message || error).slice(0, 1000)}\`\`\``,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F> • <t:${timestamp}:R>`),
    );

  await send(client, container, CHANNELS.error);
}

/**
 * BUG REPORT LOG (/report)
 */
export async function sendReportLog(data: {
  client: any;
  user: any;
  guild: any;
  message: string;
}) {
  const timestamp = Math.floor(Date.now() / 1000);

  const container = new ContainerBuilder()
    .setAccentColor(0xed4245)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`# ${icons.warn} Bug Report`))
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**Reporter:** ${data.user.globalName ?? data.user.username} (<@${data.user.id}>)`,
              `**Server:** ${data.guild?.name ?? 'Unknown'} (${data.guild?.id ?? 'Unknown'})`,
              '',
              '~~----------------------------~~',
              data.message,
              '~~----------------------------~~',
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(data.user.displayAvatarURL({ size: 256 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F> • <t:${timestamp}:R>`),
    );

  await send(data.client, container, CHANNELS.report);
}

/**
 * SHUTDOWN LOG
 */
export async function sendShutdownLog(client: any, signal?: string) {
  const timestamp = Math.floor(Date.now() / 1000);

  const container = new ContainerBuilder()
    .setAccentColor(0xfee75c)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `## ${icons.warn} Bot Shutting Down`,
              `**Reason:** ${signal || 'Manual'}`,
              `**Servers:** ${client.guilds.cache.size}`,
              `**Bot:** ${client.user?.tag ?? 'Unknown'}`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user?.displayAvatarURL({ size: 256 }) ?? ''),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F> • <t:${timestamp}:R>`),
    );

  await send(client, container, CHANNELS.status);
}

/**
 * SUCCESS LOG
 */
export async function sendSuccessLog(data: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  const container = new ContainerBuilder()
    .setAccentColor(0x57f287) // green
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`# ${icons.tick} Command Success`),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `${icons.tick} **Command:** ${data.command}`,
              `${icons.arrow} **Guild:** ${data.guild?.name} (${data.guild?.id})`,
              `${icons.arrow} **Channel:** ${data.channel?.name} (${data.channel?.id})`,
              `${icons.arrow} **User:** <@${data.user.id}>`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(data.user.displayAvatarURL({ size: 256 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F> • <t:${timestamp}:R>`),
    );

  await send(data.client, container, CHANNELS.command);
}

/**
 * Guild Join Log
 */
export async function sendGuildJoinLog(client: any, guild: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  const owner = await guild.fetchOwner().catch(() => null);

  const container = new ContainerBuilder()
    .setAccentColor(0x57f287)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`# ${icons.tick} Joined New Server`),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**Server:** ${guild.name}`,
              `**ID:** ${guild.id}`,
              `**Members:** ${guild.memberCount}`,
              `**Owner:** ${owner ? `<@${owner.id}>` : 'Unknown'}`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            guild.iconURL({ size: 256 }) || client.user.displayAvatarURL(),
          ),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F>`));

  await send(client, container, CHANNELS.guild);
}

/**
 * Guild leave Log
 */
export async function sendGuildLeaveLog(client: any, guild: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  const container = new ContainerBuilder()
    .setAccentColor(0xed4245)
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`# ${icons.cross} Left Server`))
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**Server:** ${guild.name}`,
              `**ID:** ${guild.id}`,
              `**Members:** ${guild.memberCount}`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            guild.iconURL({ size: 256 }) || client.user.displayAvatarURL(),
          ),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F>`));

  await send(client, container, CHANNELS.guild);
}

/**
 * Fleet worker bot joined or left a server (logged by manager).
 */
export async function sendFleetBotGuildLog(client: any, data: {
  action: 'join' | 'leave';
  workerLabel: string;
  botTag: string;
  botUserId: string;
  guildId: string;
  guildName: string;
  memberCount: number;
  inviterId?: string;
  inviterTag?: string;
}) {
  const timestamp = Math.floor(Date.now() / 1000);
  const isJoin = data.action === 'join';

  const lines = [
    `**Player:** ${data.workerLabel} (\`${data.botTag}\`)`,
    `**Server:** ${data.guildName}`,
    `**ID:** ${data.guildId}`,
    `**Members:** ${data.memberCount}`,
    `**Bot:** <@${data.botUserId}>`,
  ];

  if (isJoin && data.inviterId) {
    lines.push(`**Invited by:** <@${data.inviterId}>${data.inviterTag ? ` (\`${data.inviterTag}\`)` : ''}`);
  }

  const container = new ContainerBuilder()
    .setAccentColor(isJoin ? 0x9b59b6 : 0xed4245)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `# ${isJoin ? icons.music : icons.cross} Fleet Bot ${isJoin ? 'Invited' : 'Removed'}`,
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user?.displayAvatarURL({ size: 256 }) ?? ''),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F>`));

  await send(client, container, CHANNELS.guild);
}
