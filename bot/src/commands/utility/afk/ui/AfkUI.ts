import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { icons } from '@/utils/icons';
import type { AfkEntry } from '@/utils/afkCache';

/**
 * Build the AFK scope confirmation UI.
 * Shows "This Server" and "All Servers" scope buttons plus a close button.
 */
export function buildAfkConfirmUI(client: any, guild: any, _userId: string, disabled = false) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `${icons.info} **AFK — Choose Scope**`,
              ``,
              `> Select where you want to be marked as AFK:`,
              ``,
              `> **This Server** — Only shown as AFK in this server`,
              `> **All Servers** — Shown as AFK everywhere the bot can see`,
              ``,
              `-# Buttons expire after 2 minutes`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('afk_scope_server')
          .setStyle(ButtonStyle.Primary)
          .setEmoji(icons.server)
          .setLabel('This Server')
          .setDisabled(disabled),
        new ButtonBuilder()
          .setCustomId('afk_scope_global')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('🌐')
          .setLabel('All Servers')
          .setDisabled(disabled),
        new ButtonBuilder()
          .setCustomId('afk_close')
          .setStyle(ButtonStyle.Danger)
          .setEmoji(icons.cross)
          .setDisabled(disabled),
      ),
    );
}

/**
 * Build the success message shown after AFK is set.
 */
export function buildAfkSetUI(
  client: any,
  _guild: any,
  user: any,
  scope: 'server' | 'global',
  reason?: string,
) {
  const avatar =
    user.displayAvatarURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });
  const scopeLabel = scope === 'global' ? '🌐 All Servers' : `${icons.server} This Server`;

  const lines: string[] = [
    `${icons.tick} **AFK Set**`,
    ``,
    `> You are now AFK in **${scopeLabel}**`,
  ];

  if (reason) {
    lines.push(`> **Reason:** ${reason}`);
  }

  lines.push(``, `-# Send a message anywhere to remove AFK`);

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
  );
}

/**
 * Build the auto-reply shown when someone pings an AFK user.
 */
export function buildAfkReplyUI(client: any, _guild: any, afkEntry: AfkEntry, mentionedUser: any) {
  const avatar =
    mentionedUser.displayAvatarURL?.({ size: 1024 }) ||
    client.user.displayAvatarURL({ size: 1024 });
  const relative = `<t:${Math.floor(afkEntry.timestamp / 1000)}:R>`;
  const scopeBadge = afkEntry.scope === 'global' ? '🌐 Global' : `${icons.server} Server`;

  const lines: string[] = [
    `- **${mentionedUser.displayName}** is currently AFK`,
    ``,
    `> **AFK for:** ${relative}`,
  ];

  if (afkEntry.reason) {
    lines.push(`> **Reason:** ${afkEntry.reason}`);
  }

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
  );
}

/**
 * Build the error message when a user is already AFK.
 */
export function buildAfkAlreadySetUI(client: any, _guild: any, user: any) {
  const avatar =
    user.displayAvatarURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.warn} **Already AFK**`,
            ``,
            `> You are already marked as AFK.`,
            `> Send a message in any channel to remove it.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
  );
}

/**
 * Build the confirmation message when AFK is removed.
 */
export function buildAfkRemovedUI(client: any, _guild: any, user: any) {
  const avatar =
    user.displayAvatarURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.tick} **AFK Removed**`,
            ``,
            `> Welcome back, **${user.displayName}**!`,
            `> Your AFK status has been removed.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
  );
}
