import {
  ApplicationCommandType,
  ContextMenuCommandBuilder,
  InteractionContextType,
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  StickerFormatType,
} from 'discord.js';

import { logger } from '@/utils/logger';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import {
  buildStealErrorUI,
  buildStealHelpUI,
  buildStealSuccessUI,
} from '@/commands/moderation/steal/ui/StealUI';
import {
  cleanEmojiName,
  extract7tvEmoteId,
  fetch7tvEmoteImageBuffer,
  fetchEmoteImageBuffer,
  fetchSingular7tvEmote,
  is7tvEmoteUrl,
  parseDiscordEmoji,
} from '@/commands/moderation/steal/utils/emote';

/* ── HELPERS ──────────────────────────────────────────────────────────────── */

function canManageExpressions(guild: any, member: any): boolean {
  const isOwner = member.id === guild.ownerId;
  const isAdmin = member.permissions.has(PermissionFlagsBits.Administrator);
  return isOwner || isAdmin || member.permissions.has(PermissionFlagsBits.ManageGuildExpressions);
}

async function ensureStealPermissions(guild: any, member: any, botMember: any) {
  if (!canManageExpressions(guild, member)) {
    return buildStealErrorUI(
      'Missing Permission',
      'You need the `Manage Expressions` permission to add emojis or stickers.',
    );
  }
  if (!canManageExpressions(guild, botMember)) {
    return buildStealErrorUI(
      'Bot Missing Permission',
      'I need the `Manage Expressions` permission to add emojis or stickers.',
    );
  }
  return null;
}

function contextReply(context: any, options: any) {
  if (context?.isMessageContextMenuCommand?.() || context?.isChatInputCommand?.()) {
    if (context.deferred || context.replied) return context.editReply(options);
    return context.reply(options);
  }
  if (context?.channel?.send) {
    return context.channel.send({
      ...options,
      reply: { messageReference: context.id },
    });
  }
  if (context?.reply) return context.reply(options);
  throw new Error('Cannot reply: unknown context type');
}

function ephemeralFlags(context: any) {
  const isInteraction = Boolean(context?.user && !context?.author);
  return MessageFlags.IsComponentsV2 | (isInteraction ? MessageFlags.Ephemeral : 0);
}

async function addEmojiFromBuffer(
  guild: any,
  name: string,
  buffer: Buffer,
  authorTag: string,
  previewUrl?: string,
) {
  const clean = cleanEmojiName(name);
  const exists = guild.emojis.cache.find((e: any) => e.name === clean);
  if (exists) {
    throw new Error(`Emote already exists on this server: ${exists}`);
  }

  const created = await guild.emojis.create({
    attachment: buffer,
    name: clean,
    reason: `Stolen by ${authorTag}`,
  });

  const mention = created.animated ? `<a:${created.name}:${created.id}>` : `<:${created.name}:${created.id}>`;
  const url =
    previewUrl ||
    `https://cdn.discordapp.com/emojis/${created.id}.${created.animated ? 'gif' : 'png'}`;

  return buildStealSuccessUI('emoji', created.name, url, mention);
}

async function stealDiscordEmoji(
  guild: any,
  parsed: { name: string; id: string; animated: boolean },
  authorTag: string,
) {
  if (guild.emojis.cache.has(parsed.id)) {
    throw new Error(
      `Emote already exists on this server: <${parsed.animated ? 'a' : ''}:${parsed.name}:${parsed.id}>`,
    );
  }

  const extension = parsed.animated ? 'gif' : 'png';
  const emoteUrl = `https://cdn.discordapp.com/emojis/${parsed.id}.${extension}`;
  const buffer = await fetchEmoteImageBuffer(emoteUrl);
  return addEmojiFromBuffer(guild, parsed.name, buffer, authorTag, emoteUrl);
}

async function steal7tvEmote(guild: any, urlOrId: string, authorTag: string) {
  const emoteId = extract7tvEmoteId(urlOrId) || urlOrId;
  const emote = await fetchSingular7tvEmote(emoteId);
  const buffer = await fetch7tvEmoteImageBuffer(emote);
  const preview = `${emote.url}2x.${emote.animated ? 'gif' : 'png'}`;
  return addEmojiFromBuffer(guild, emote.name, buffer, authorTag, preview);
}

async function stealSticker(guild: any, sticker: any, authorTag: string) {
  const format = sticker.format ?? sticker.format_type;
  let extension: string;

  switch (format) {
    case StickerFormatType.PNG:
    case StickerFormatType.APNG:
    case 1:
    case 2:
      extension = 'png';
      break;
    case StickerFormatType.GIF:
    case 4:
      extension = 'gif';
      break;
    case StickerFormatType.Lottie:
    case 3:
      throw new Error('Lottie stickers cannot be stolen or re-uploaded.');
    default:
      throw new Error('Unsupported sticker format.');
  }

  const exists = guild.stickers.cache.find((s: any) => s.name === sticker.name);
  if (exists) {
    throw new Error(`Sticker \`${sticker.name}\` already exists in this server.`);
  }

  const url = `https://cdn.discordapp.com/stickers/${sticker.id}.${extension}`;
  const buffer = await fetchEmoteImageBuffer(url);

  const created = await guild.stickers.create({
    file: buffer,
    name: sticker.name,
    tags: sticker.tags || sticker.name,
    description: sticker.description || sticker.name,
    reason: `Stolen by ${authorTag}`,
  });

  return buildStealSuccessUI('sticker', created.name, url);
}

async function stealFromMessage(context: any, targetMessage: any) {
  const guild = context.guild;
  const authorTag = context.user?.tag || context.author?.tag || 'Unknown';

  const sticker =
    targetMessage.stickers?.first?.() ||
    targetMessage.stickers?.values?.()?.next?.()?.value ||
    (Array.isArray(targetMessage.stickers) ? targetMessage.stickers[0] : null) ||
    targetMessage.stickerItems?.[0] ||
    targetMessage.sticker_items?.[0];

  const content = targetMessage.content || '';
  const emoteMatch = content.match(/<a?:\w+:\d{17,20}>/);

  if (!emoteMatch && !sticker) {
    return contextReply(context, {
      components: [
        buildStealErrorUI(
          'Nothing to Steal',
          'Could not find an emote or sticker in the message to steal.',
        ),
      ],
      flags: ephemeralFlags(context),
    });
  }

  try {
    if (emoteMatch) {
      const parsed = parseDiscordEmoji(emoteMatch[0]);
      if (!parsed) throw new Error('Invalid emoji in message.');
      const ui = await stealDiscordEmoji(guild, parsed, authorTag);
      return contextReply(context, {
        components: [ui],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const ui = await stealSticker(guild, sticker, authorTag);
    return contextReply(context, {
      components: [ui],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err: any) {
    logger.error(`[Steal] ${err.message}`);
    return contextReply(context, {
      components: [buildStealErrorUI('Failed', err.message)],
      flags: ephemeralFlags(context),
    });
  }
}

async function stealFromSource(guild: any, source: string, authorTag: string) {
  const parsed = parseDiscordEmoji(source);
  if (parsed) return stealDiscordEmoji(guild, parsed, authorTag);

  if (is7tvEmoteUrl(source) || extract7tvEmoteId(source)) {
    return steal7tvEmote(guild, source, authorTag);
  }

  throw new Error(
    'Invalid source. Provide a Discord emoji (`<:name:id>`) or a 7TV URL (`https://7tv.app/emotes/...`).',
  );
}

/* ── COMMAND DATA ─────────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('steal')
  .setDescription('Add custom emotes from Discord or 7TV (like DinkDonk emote)')
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions)
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add an emote from another Discord server or 7TV')
      .addStringOption((opt) =>
        opt
          .setName('url_or_emoji')
          .setDescription('Discord emoji or 7TV emote URL')
          .setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub.setName('help').setDescription('Show help for the steal command'),
  );

/** Right-click message → Apps → Steal Emote/Sticker */
export const contextMenu = new ContextMenuCommandBuilder()
  .setName('Steal Emote/Sticker')
  .setType(ApplicationCommandType.Message)
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuildExpressions)
  .setContexts(InteractionContextType.Guild);

/* ── SLASH EXECUTE ────────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply({
      components: [buildStealErrorUI('Server Only', 'This command can only be used in a server.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const sub = interaction.options.getSubcommand();

  if (sub === 'help') {
    return interaction.reply({
      components: [buildStealHelpUI(interaction.client, '/')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const botMember = await guild.members.fetchMe();
  const denied = await ensureStealPermissions(guild, member, botMember);
  if (denied) {
    return interaction.reply({
      components: [denied],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  if (sub !== 'add') {
    return interaction.reply({
      components: [buildStealHelpUI(interaction.client, '/')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const source = interaction.options.getString('url_or_emoji', true).trim();
  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const ui = await stealFromSource(guild, source, interaction.user.tag);
    return interaction.editReply({ components: [ui] });
  } catch (err: any) {
    logger.error(`[Steal Add] ${err.message}`);
    return interaction.editReply({
      components: [buildStealErrorUI('Failed', err.message)],
    });
  }
}

/* ── CONTEXT MENU ─────────────────────────────────────────────────────────── */

export async function executeContextMenu(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply({
      components: [buildStealErrorUI('Server Only', 'This command can only be used in a server.')],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const guild = interaction.guild;
  const member = await guild.members.fetch(interaction.user.id);
  const botMember = await guild.members.fetchMe();
  const denied = await ensureStealPermissions(guild, member, botMember);
  if (denied) {
    return interaction.reply({
      components: [denied],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });

  const targetMessage = interaction.targetMessage;
  if (!targetMessage) {
    return interaction.editReply({
      components: [
        buildStealErrorUI('Error', 'Could not find the message to steal an emote from.'),
      ],
    });
  }

  return stealFromMessage(interaction, targetMessage);
}

/* ── PREFIX EXECUTE ───────────────────────────────────────────────────────── */

export async function executePrefix(message: any, args: string[]) {
  const guild = message.guild;
  if (!guild) return;

  const prefix = await getGuildPrefix(guild.id);
  const sub = args.shift()?.toLowerCase();

  if (!sub || sub === 'help') {
    return message.reply({
      components: [buildStealHelpUI(message.client, prefix)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const member = await guild.members.fetch(message.author.id);
  const botMember = await guild.members.fetchMe();
  const denied = await ensureStealPermissions(guild, member, botMember);
  if (denied) {
    return message.reply({
      components: [denied],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  if (sub === 'add') {
    const source = args.join(' ').trim();
    if (!source) {
      return message.reply({
        components: [
          buildStealErrorUI(
            'Usage',
            `Use \`${prefix}steal add <emoji|7tv-url>\` or right-click a message → Apps → Steal Emote/Sticker.`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    try {
      const ui = await stealFromSource(guild, source, message.author.tag);
      return message.reply({
        components: [ui],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err: any) {
      logger.error(`[Steal Prefix Add] ${err.message}`);
      return message.reply({
        components: [buildStealErrorUI('Failed', err.message)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  }

  // Reply-to-message steal (legacy / convenience)
  if (message.reference?.messageId) {
    try {
      const replied = await message.channel.messages.fetch(message.reference.messageId);
      return stealFromMessage(message, replied);
    } catch {
      return message.reply({
        components: [buildStealErrorUI('Error', 'Could not fetch the replied message.')],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  }

  // Treat bare emoji/url as add
  const source = [sub, ...args].join(' ').trim();
  const parsed = parseDiscordEmoji(source);
  if (parsed || is7tvEmoteUrl(source)) {
    try {
      const ui = await stealFromSource(guild, source, message.author.tag);
      return message.reply({
        components: [ui],
        flags: MessageFlags.IsComponentsV2,
      });
    } catch (err: any) {
      return message.reply({
        components: [buildStealErrorUI('Failed', err.message)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  }

  return message.reply({
    components: [buildStealHelpUI(message.client, prefix)],
    flags: MessageFlags.IsComponentsV2,
  });
}
