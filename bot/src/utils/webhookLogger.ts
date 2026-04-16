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
};

/**
 *  SEND HELPER (MULTI CHANNEL)
 */
async function send(client: any, container: ContainerBuilder, channelId: string) {
  try {
    const channel = client.channels.cache.get(channelId);

    if (!channel) {
      logger.error(`❌ Log channel not found: ${channelId}`);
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
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 256 })),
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
              `**Bot:** ${client.user.tag}`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 256 })),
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
