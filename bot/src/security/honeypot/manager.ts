import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import type { Message } from 'discord.js';

import { logger } from '@/utils/logger';
import {
  CUSTOM_IDS,
  HONEYPOT_ACCENT,
  HONEYPOT_THUMBNAIL,
  pastTenseAction,
  type HoneypotAction,
} from './constants';
import { refreshTrapMessage } from './refreshTrap';
import { upsertHoneypotSettings, type HoneypotSettings } from './settings';

async function dmWarning(message: Message, action: HoneypotAction) {
  if (action === 'disabled') return;

  const guild = message.guild;
  if (!guild) return;

  const actionText = pastTenseAction(action);
  const channelLink = `https://discord.com/channels/${guild.id}/${message.channelId}`;

  try {
    const container = new ContainerBuilder()
      .setAccentColor(HONEYPOT_ACCENT)
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              `## Honeypot Triggered\n\nYou have been **${actionText}** from **${guild.name}** for sending a message in the [honeypot](${channelLink}) channel.`,
            ),
            new TextDisplayBuilder().setContent(
              `-# This is an automated message. Replies are not monitored.`,
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(HONEYPOT_THUMBNAIL)),
      );

    await message.author.send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch {
    // DMs closed — ignore
  }
}

/**
 * Softban: ban with message purge, then unban — same as honeypot.riskymh.dev.
 * Permanent ban keeps the ban. Disabled skips punishment (trap still logs/reacts).
 */
async function applyPunishment(message: Message, action: HoneypotAction) {
  const member = message.member;
  if (!member || action === 'disabled') {
    return { applied: false, reason: action === 'disabled' ? null : 'No member' };
  }

  const guild = message.guild;
  if (!guild) return { applied: false, reason: 'No guild' };

  try {
    if (action === 'ban') {
      if (!member.bannable) {
        return { applied: false, reason: 'Missing permissions / role hierarchy to ban this member.' };
      }
      await member.ban({
        reason: 'Honeypot triggered',
        deleteMessageSeconds: 3600,
      });
      return { applied: true, reason: null };
    }

    if (action === 'softban') {
      if (!member.bannable) {
        return {
          applied: false,
          reason: 'Missing permissions / role hierarchy to softban this member.',
        };
      }
      await member.ban({
        reason: 'Honeypot softban',
        deleteMessageSeconds: 3600,
      });
      await guild.members.unban(member.id, 'Honeypot softban').catch(() => null);
      return { applied: true, reason: null };
    }

    return { applied: false, reason: null };
  } catch (err) {
    return { applied: false, reason: (err as Error).message };
  }
}

async function sendTriggerLog(
  message: Message,
  settings: HoneypotSettings,
  applied: boolean,
  reason: string | null,
) {
  if (!settings.logChannelId) return;

  try {
    const channel =
      message.guild?.channels.cache.get(settings.logChannelId) ??
      (await message.guild?.channels.fetch(settings.logChannelId).catch(() => null));

    if (!channel?.isTextBased?.()) return;

    const actionText = pastTenseAction(settings.action);
    const text =
      `<@${message.author.id}> was ${actionText} for triggering the honeypot in <#${message.channelId}>\n` +
      `User ID: \`${message.author.id}\`` +
      (applied ? '' : reason ? `\nAction not applied: ${reason}` : '');

    const container = new ContainerBuilder();

    if (settings.action === 'ban') {
      // Ban: Section + Unban button accessory.
      container.addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(new TextDisplayBuilder().setContent(text))
          .setButtonAccessory(
            new ButtonBuilder()
              .setCustomId(`${CUSTOM_IDS.unbanPrefix}${message.author.id}`)
              .setStyle(ButtonStyle.Secondary)
              .setLabel('Unban'),
          ),
      );
    } else {
      // Softban / disabled: same copy, Components V2 text only.
      container.addTextDisplayComponents(new TextDisplayBuilder().setContent(text));
    }

    await (channel as any).send({
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.debug(`[Honeypot] log send failed: ${(err as Error).message}`);
  }
}

async function reactHoney(message: Message) {
  try {
    await message.react('🍯');
  } catch {
    // Missing react perms — ignore
  }
}

export async function triggerHoneypot(message: Message, settings: HoneypotSettings) {
  await reactHoney(message);

  if (settings.action === 'disabled') {
    const next = await upsertHoneypotSettings(message.guild!.id, {
      lastTriggeredAt: Date.now(),
      triggerCount: settings.triggerCount + 1,
    });
    await refreshTrapMessage(message.guild, next).catch(() => null);
    return;
  }

  await dmWarning(message, settings.action);
  const { applied, reason } = await applyPunishment(message, settings.action);

  const next = await upsertHoneypotSettings(message.guild!.id, {
    lastTriggeredAt: Date.now(),
    triggerCount: settings.triggerCount + 1,
  });

  await sendTriggerLog(message, next, applied, reason);
  await refreshTrapMessage(message.guild, next).catch(() => null);
}
