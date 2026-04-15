import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  MessageFlags,
} from 'discord.js';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

const LOG_CHANNEL_ID = process.env.LOG_CHANNEL_ID!;

/**
 * 🔥 SEND HELPER (CHANNEL)
 */
async function send(client: any, container: ContainerBuilder) {
  try {
    const channel = client.channels.cache.get(LOG_CHANNEL_ID);

    if (!channel) {
      logger.error('❌ Log channel not found');
      return;
    }

    await channel.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    logger.error('Log send failed:', err);
  }
}

/**
 *  COMMAND LOG (V2)
 */
export async function sendCommandLog(data: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  const container = new ContainerBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`# ${data.client.user.username} • Command Executed`),
    )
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

  await send(data.client, container);
}

/**
 *  STARTUP LOG (V2)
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
              `**Version:** ${process.env.VERSION}`,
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

  await send(client, container);
}

/**
 *  ERROR LOG (V2)
 */
export async function sendErrorLog(error: any, context?: string, client?: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  if (!client) return; // ⚠️ prevent crash if client missing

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

  await send(client, container);
}

/**
 * 🟡 SHUTDOWN LOG (V2)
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

  await send(client, container);
}
