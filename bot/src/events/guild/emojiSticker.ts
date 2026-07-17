import { AuditLogEvent } from 'discord.js';

import { logger } from '@/utils/logger';
import { processAntinukeAudit } from '@/commands/security/antinuke/utils/processAntinukeAudit';

const PROTECTION_KEY = 'emoji_sticker';

export async function emojiCreateHandler(emoji: any) {
  try {
    const guild = emoji.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: PROTECTION_KEY,
      auditType: AuditLogEvent.EmojiCreate,
      targetId: emoji.id,
      logLabel: 'Emoji create abuse',
      revert: async () => {
        await emoji.delete().catch(() => null);
      },
    });
  } catch (err) {
    logger.error('Antinuke emojiCreate error:', err);
  }
}

export async function emojiDeleteHandler(emoji: any) {
  try {
    const guild = emoji.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: PROTECTION_KEY,
      auditType: AuditLogEvent.EmojiDelete,
      targetId: emoji.id,
      logLabel: 'Emoji delete abuse',
    });
  } catch (err) {
    logger.error('Antinuke emojiDelete error:', err);
  }
}

export async function emojiUpdateHandler(_oldEmoji: any, newEmoji: any) {
  try {
    const guild = newEmoji.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: PROTECTION_KEY,
      auditType: AuditLogEvent.EmojiUpdate,
      targetId: newEmoji.id,
      logLabel: 'Emoji update abuse',
    });
  } catch (err) {
    logger.error('Antinuke emojiUpdate error:', err);
  }
}

export async function stickerCreateHandler(sticker: any) {
  try {
    const guild = sticker.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: PROTECTION_KEY,
      auditType: AuditLogEvent.StickerCreate,
      targetId: sticker.id,
      logLabel: 'Sticker create abuse',
      revert: async () => {
        await sticker.delete().catch(() => null);
      },
    });
  } catch (err) {
    logger.error('Antinuke stickerCreate error:', err);
  }
}

export async function stickerDeleteHandler(sticker: any) {
  try {
    const guild = sticker.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: PROTECTION_KEY,
      auditType: AuditLogEvent.StickerDelete,
      targetId: sticker.id,
      logLabel: 'Sticker delete abuse',
    });
  } catch (err) {
    logger.error('Antinuke stickerDelete error:', err);
  }
}

export async function stickerUpdateHandler(_oldSticker: any, newSticker: any) {
  try {
    const guild = newSticker.guild;
    if (!guild) return;

    await processAntinukeAudit({
      guild,
      protectionKey: PROTECTION_KEY,
      auditType: AuditLogEvent.StickerUpdate,
      targetId: newSticker.id,
      logLabel: 'Sticker update abuse',
    });
  } catch (err) {
    logger.error('Antinuke stickerUpdate error:', err);
  }
}
