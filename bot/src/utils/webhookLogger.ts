import { icons } from '@/utils/icons';
import { EmbedBuilder } from 'discord.js';

const WEBHOOK_URL = process.env.WEBHOOK_URL!;

/**
 * send helper
 */
async function send(payload: any) {
  try {
    await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    console.error('Webhook send failed:', err);
  }
}

/**
 * COMMAND LOG
 */
export async function sendCommandLog(data: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  const embed = new EmbedBuilder()
    .setColor('#1C1F26')
    .setAuthor({
      name: data.client.user.username,
      iconURL: data.client.user.displayAvatarURL(),
    })
    .setTitle(`${icons.tick} Command Executed: ${data.command}`)
    .setThumbnail(data.user.displayAvatarURL({ size: 256 }))
    .setDescription(
      [
        `${icons.arrow} **Command Name:** ${data.command}`,
        `${icons.arrow} **Guild:** ${data.guild?.name} (${data.guild?.id})`,
        `${icons.arrow} **Channel:** ${data.channel?.name} (${data.channel?.id})`,
        `${icons.arrow} **User:** [${data.user.username}](https://discord.com/users/${data.user.id})`,
        `\n`,
        `${icons.time} <t:${timestamp}:F> • <t:${timestamp}:R>`,
      ].join('\n'),
    )
    .setTimestamp();

  await send({
    username: data.client.user.username,
    avatar_url: data.client.user.displayAvatarURL(),
    embeds: [embed.toJSON()],
  });
}

/**
 * STARTUP LOG
 */
export async function sendStartupLog(client: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  const embed = new EmbedBuilder()
    .setColor('#57F287')
    .setAuthor({
      name: client.user.username,
      iconURL: client.user.displayAvatarURL(),
    })
    .setTitle(`${icons.tick} Bot Online`)
    .setThumbnail(client.user.displayAvatarURL({ size: 256 }))
    .setDescription(
      [
        `**Tag:** ${client.user.tag}`,
        `**Servers:** ${client.guilds.cache.size}`,
        `**Version:** ${process.env.VERSION}`,
        `\n`,
        `${icons.time} <t:${timestamp}:F> • <t:${timestamp}:R>`,
      ].join('\n'),
    )
    .setTimestamp();

  await send({
    username: client.user.username,
    avatar_url: client.user.displayAvatarURL(),
    embeds: [embed.toJSON()],
  });
}

/**
 * ERROR LOG
 */
export async function sendErrorLog(error: any, context?: string) {
  const timestamp = Math.floor(Date.now() / 1000);

  const embed = new EmbedBuilder()
    .setColor('#ED4245')
    .setTitle(`${icons.cross} Error Occurred`)
    .setDescription(
      [
        `**Context:** ${context || 'Unknown'}`,
        `\`\`\`${String(error?.message || error).slice(0, 1000)}\`\`\``,
        `\n`,
        `${icons.time} <t:${timestamp}:F> • <t:${timestamp}:R>`,
      ].join('\n'),
    )
    .setTimestamp();

  await send({
    embeds: [embed.toJSON()],
  });
}
