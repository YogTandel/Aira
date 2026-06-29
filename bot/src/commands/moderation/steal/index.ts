import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildStealSuccessUI, buildStealErrorUI } from '@/commands/moderation/steal/ui/StealUI';

/* ── HELPERS ──────────────────────────────────────────────────────────────── */

/**
 * Check if user has Manage Expressions permission.
 */
function canManageExpressions(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  return isOwner || isAdmin || member.permissions.has(PermissionFlagsBits.ManageGuildExpressions);
}

/**
 * Extract custom emoji info from a string like <:name:123> or <a:name:123>.
 */
function parseEmojiString(input: string): { name: string; id: string; animated: boolean } | null {
  const match = input.match(/^<a?:(\w+):(\d{17,20})>$/);
  if (!match) return null;
  return { name: match[1], id: match[2], animated: input.startsWith('<a:') };
}

/**
 * Build CDN URL for a custom emoji.
 */
function emojiUrl(id: string, animated: boolean): string {
  return `https://cdn.discordapp.com/emojis/${id}.${animated ? 'gif' : 'png'}`;
}

/**
 * Build CDN URL for a sticker.
 */
function stickerUrl(sticker: any): string {
  return `https://media.discordapp.net/stickers/${sticker.id}.${sticker.format === 1 ? 'png' : 'webp'}`;
}

/* ── COMMAND DATA ─────────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('steal')
  .setDescription('Steal an emoji or sticker from a message and add it to the server')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions)
  .addStringOption((opt) =>
    opt
      .setName('emoji')
      .setDescription('The emoji to steal (e.g. <:name:123456789>)')
      .setRequired(false),
  );

/* ── SLASH EXECUTE ────────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const emojiInput = interaction.options.getString('emoji');

  /**
   * PERMISSION CHECK
   */
  if (!canManageExpressions(guild, member)) {
    return interaction.reply({
      components: [
        buildStealErrorUI(
          'Missing Permission',
          'You need the `Manage Expressions` permission to add emojis or stickers.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  /**
   * BOT PERMISSION CHECK
   */
  const botMember = await guild.members.fetchMe();
  if (!canManageExpressions(guild, botMember)) {
    return interaction.reply({
      components: [
        buildStealErrorUI(
          'Bot Missing Permission',
          'I need the `Manage Expressions` permission to add emojis or stickers.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  /**
   * OPTION 1: Emoji string provided directly
   */
  if (emojiInput) {
    const parsed = parseEmojiString(emojiInput);
    if (!parsed) {
      return interaction.reply({
        components: [
          buildStealErrorUI(
            'Invalid Emoji',
            'Please provide a valid custom emoji like `<:name:123456789>` or `<a:name:123456789>`.',
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }

    try {
      // Check if emoji already exists in this guild
      const exists = guild.emojis.cache.find(
        (e: any) => e.name === parsed.name || e.id === parsed.id,
      );
      if (exists) {
        return interaction.reply({
          components: [
            buildStealErrorUI(
              'Already Exists',
              `The emoji \`${parsed.name}\` already exists in this server.`,
            ),
          ],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        });
      }

      if (guild.emojis.cache.size >= guild.premiumTier * 100 + 100) {
        return interaction.reply({
          components: [
            buildStealErrorUI(
              'Emoji Slots Full',
              'This server has reached its emoji limit. Boost the server to get more slots.',
            ),
          ],
          flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
        });
      }

      const created = await guild.emojis.create({
        attachment: emojiUrl(parsed.id, parsed.animated),
        name: parsed.name,
        reason: `Emoji stolen by ${interaction.user.tag}`,
      });

      return interaction.reply({
        components: [
          buildStealSuccessUI('emoji', created.name, emojiUrl(parsed.id, parsed.animated)),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err: any) {
      logger.error(`[Steal Emoji] ${err.message}`);
      return interaction.reply({
        components: [buildStealErrorUI('Failed', `Could not add the emoji: ${err.message}`)],
        flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
      });
    }
  }

  // No emoji option provided — for slash commands, the emoji option is the only way
  return interaction.reply({
    components: [
      buildStealErrorUI(
        'Nothing to Steal',
        'Provide the emoji to steal using the `emoji` option. For prefix commands, reply to a message containing an emoji or sticker.',
      ),
    ],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });
}

/* ── PREFIX EXECUTE ───────────────────────────────────────────────────────── */

export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  const member = await guild.members.fetch(message.author.id);

  /**
   * PERMISSION CHECK
   */
  if (!canManageExpressions(guild, member)) {
    return message.reply({
      components: [
        buildStealErrorUI('Missing Permission', 'You need the `Manage Expressions` permission.'),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const botMember = await guild.members.fetchMe();
  if (!canManageExpressions(guild, botMember)) {
    return message.reply({
      components: [
        buildStealErrorUI('Bot Missing Permission', 'I need the `Manage Expressions` permission.'),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * OPTION 1: Emoji provided as argument
   */
  const emojiArg = args[0];
  if (emojiArg) {
    const parsed = parseEmojiString(emojiArg);
    if (!parsed) {
      return message.reply({
        components: [
          buildStealErrorUI('Invalid Emoji', 'Provide a valid emoji like `<:name:123456789>`.'),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    try {
      const exists = guild.emojis.cache.find(
        (e: any) => e.name === parsed.name || e.id === parsed.id,
      );
      if (exists) {
        return message.reply({
          components: [
            buildStealErrorUI(
              'Already Exists',
              `\`${parsed.name}\` already exists in this server.`,
            ),
          ],
          flags: MessageFlags.IsComponentsV2,
        });
      }

      if (guild.emojis.cache.size >= guild.premiumTier * 100 + 100) {
        return message.reply({
          components: [
            buildStealErrorUI('Emoji Slots Full', 'This server has reached its emoji limit.'),
          ],
          flags: MessageFlags.IsComponentsV2,
        });
      }

      const created = await guild.emojis.create({
        attachment: emojiUrl(parsed.id, parsed.animated),
        name: parsed.name,
        reason: `Emoji stolen by ${message.author.tag}`,
      });

      return message.reply({
        components: [
          buildStealSuccessUI('emoji', created.name, emojiUrl(parsed.id, parsed.animated)),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err: any) {
      logger.error(`[Steal Prefix Emoji] ${err.message}`);
      return message.reply({
        components: [buildStealErrorUI('Failed', err.message)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  }

  /**
   * OPTION 2: Check replied message
   */
  const ref = message.reference;
  if (!ref?.messageId) {
    return message.reply({
      components: [
        buildStealErrorUI(
          'Nothing to Steal',
          'Provide an emoji to steal, or reply to a message containing an emoji or sticker.',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  let repliedMessage: any;
  try {
    repliedMessage = await message.channel.messages.fetch(ref.messageId);
  } catch {
    return message.reply({
      components: [buildStealErrorUI('Error', 'Could not fetch the replied message.')],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await stealFromMessage(message, repliedMessage);
}

/* ── SHARED LOGIC ─────────────────────────────────────────────────────────── */

/**
 * Helper to reply on either a Message (prefix) or Interaction (slash).
 * Uses channel.send for Message objects to avoid 'this.channel' being
 * undefined in Message.reply (which can happen with partial caches).
 */
function contextReply(context: any, options: any) {
  // Message (prefix) — use channel.send with reply reference
  if (context?.channel?.send) {
    return context.channel.send({
      ...options,
      reply: { messageReference: context.id },
    });
  }
  // Interaction (slash) — already replied/deferred
  if (context?.replied || context?.deferred) {
    return context.editReply(options);
  }
  // Interaction that hasn't been replied to yet
  if (context?.reply) {
    return context.reply(options);
  }
  // Last resort
  throw new Error('Cannot reply: unknown context type');
}

async function stealFromMessage(context: any, targetMessage: any) {
  const guild = context.guild;
  const authorTag = context.user?.tag || context.author?.tag || 'Unknown';

  // Try stickers first
  if (targetMessage.stickers?.size > 0) {
    const sticker = targetMessage.stickers.first();
    return await stealSticker(context, guild, sticker, authorTag);
  }

  // Try emojis in message content
  const emojiMatches = targetMessage.content.matchAll(/<a?:(\w+):(\d{17,20})>/g);
  const emojis = [...emojiMatches];

  if (emojis.length > 0) {
    // Steal the first emoji found
    const [, name, id] = emojis[0];
    const animated = emojis[0][0].startsWith('<a:');
    return await stealEmoji(context, guild, name, id, animated, authorTag);
  }

  // Nothing found
  return contextReply(context, {
    components: [
      buildStealErrorUI(
        'Nothing to Steal',
        'The replied message does not contain any custom emoji or sticker.',
      ),
    ],
    flags: MessageFlags.IsComponentsV2 | (context.user ? MessageFlags.Ephemeral : 0),
  });
}

async function stealEmoji(
  context: any,
  guild: any,
  name: string,
  id: string,
  animated: boolean,
  authorTag: string,
) {
  try {
    const exists = guild.emojis.cache.find((e: any) => e.name === name || e.id === id);
    if (exists) {
      return contextReply(context, {
        components: [
          buildStealErrorUI('Already Exists', `\`${name}\` already exists in this server.`),
        ],
        flags: MessageFlags.IsComponentsV2 | (context.user ? MessageFlags.Ephemeral : 0),
      });
    }

    if (guild.emojis.cache.size >= guild.premiumTier * 100 + 100) {
      return contextReply(context, {
        components: [buildStealErrorUI('Emoji Slots Full', 'Server has reached its emoji limit.')],
        flags: MessageFlags.IsComponentsV2 | (context.user ? MessageFlags.Ephemeral : 0),
      });
    }

    const created = await guild.emojis.create({
      attachment: emojiUrl(id, animated),
      name,
      reason: `Emoji stolen by ${authorTag}`,
    });

    return contextReply(context, {
      components: [buildStealSuccessUI('emoji', created.name, emojiUrl(id, animated))],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err: any) {
    logger.error(`[Steal Emoji] ${err.message}`);
    return contextReply(context, {
      components: [buildStealErrorUI('Failed', err.message)],
      flags: MessageFlags.IsComponentsV2 | (context.user ? MessageFlags.Ephemeral : 0),
    });
  }
}

async function stealSticker(context: any, guild: any, sticker: any, authorTag: string) {
  try {
    const exists = guild.stickers.cache.find((s: any) => s.name === sticker.name);
    if (exists) {
      return contextReply(context, {
        components: [
          buildStealErrorUI(
            'Already Exists',
            `Sticker \`${sticker.name}\` already exists in this server.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2 | (context.user ? MessageFlags.Ephemeral : 0),
      });
    }

    if (guild.stickers.cache.size >= guild.premiumTier * 5 + 5) {
      return contextReply(context, {
        components: [
          buildStealErrorUI('Sticker Slots Full', 'Server has reached its sticker limit.'),
        ],
        flags: MessageFlags.IsComponentsV2 | (context.user ? MessageFlags.Ephemeral : 0),
      });
    }

    const url = stickerUrl(sticker);

    const created = await guild.stickers.create({
      file: url,
      name: sticker.name,
      tags: sticker.name,
      reason: `Sticker stolen by ${authorTag}`,
    });

    return contextReply(context, {
      components: [buildStealSuccessUI('sticker', created.name, url)],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err: any) {
    logger.error(`[Steal Sticker] ${err.message}`);
    return contextReply(context, {
      components: [buildStealErrorUI('Failed', err.message)],
      flags: MessageFlags.IsComponentsV2 | (context.user ? MessageFlags.Ephemeral : 0),
    });
  }
}
