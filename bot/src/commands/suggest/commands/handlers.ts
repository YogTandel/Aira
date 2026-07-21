import { EmbedBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';

import { buildSuggestHelpUI } from '@/commands/suggest/ui/HelpUI';
import {
  deleteSuggestion,
  getSuggestionByCode,
  getSuggestionSettings,
  markSuggestionReplied,
} from '@/suggestions/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { icons } from '@/utils/icons';

function requireAdmin(interaction: any) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return buildSimpleReply(`${icons.cross} Administrator permission required.`, true);
  }
  return null;
}

async function assertSuggestionChannel(interaction: any) {
  const settings = await getSuggestionSettings(interaction.guildId);
  if (!settings?.channelId || interaction.channelId !== settings.channelId) {
    return buildSimpleReply(`${icons.cross} Use this command in the suggestion channel.`, true);
  }
  return null;
}

async function updateSuggestionEmbed(
  interaction: any,
  code: string,
  status: 'accepted' | 'denied' | 'replied',
  reason: string,
) {
  const suggestion = await getSuggestionByCode(interaction.guildId, code);
  if (!suggestion) return null;

  const channel = interaction.channel;
  const message = await channel.messages.fetch(suggestion.messageId).catch(() => null);
  if (!message) return null;

  const colors = { accepted: 0x57f287, denied: 0xed4245, replied: 0xfee75c };
  const titles = { accepted: 'Accepted', denied: 'Denied', replied: 'Staff Reply' };

  const oldEmbed = message.embeds[0];
  const embed = EmbedBuilder.from(oldEmbed ?? {})
    .setColor(colors[status])
    .setTitle(`${titles[status]} — ${oldEmbed?.description?.slice(0, 50) ?? 'Suggestion'}`)
    .addFields({ name: 'Staff response', value: reason.slice(0, 1024) });

  await message.edit({ embeds: [embed] });

  if (suggestion.threadId) {
    const thread = await interaction.guild.channels.fetch(suggestion.threadId).catch(() => null);
    if (thread?.isThread()) {
      await thread.setLocked(true).catch(() => null);
      await thread.setArchived(true).catch(() => null);
    }
  }

  await markSuggestionReplied(code);
  return suggestion;
}

export async function executeHelp(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);
  return interaction.reply({
    components: [buildSuggestHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executeAccept(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);
  const channelErr = await assertSuggestionChannel(interaction);
  if (channelErr) return interaction.reply(channelErr);

  const id = interaction.options.getString('id', true);
  const reason = interaction.options.getString('reason', true);
  const result = await updateSuggestionEmbed(interaction, id, 'accepted', reason);
  if (!result) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Suggestion \`#${id}\` not found.`, true));
  }

  return interaction.reply(buildSimpleReply(`${icons.tick} Suggestion **#${id}** accepted.`, true));
}

export async function executeDeny(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);
  const channelErr = await assertSuggestionChannel(interaction);
  if (channelErr) return interaction.reply(channelErr);

  const id = interaction.options.getString('id', true);
  const reason = interaction.options.getString('reason', true);
  const result = await updateSuggestionEmbed(interaction, id, 'denied', reason);
  if (!result) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Suggestion \`#${id}\` not found.`, true));
  }

  return interaction.reply(buildSimpleReply(`${icons.tick} Suggestion **#${id}** denied.`, true));
}

export async function executeReply(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);
  const channelErr = await assertSuggestionChannel(interaction);
  if (channelErr) return interaction.reply(channelErr);

  const id = interaction.options.getString('id', true);
  const reason = interaction.options.getString('reason', true);
  const result = await updateSuggestionEmbed(interaction, id, 'replied', reason);
  if (!result) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Suggestion \`#${id}\` not found.`, true));
  }

  return interaction.reply(buildSimpleReply(`${icons.tick} Replied to suggestion **#${id}**.`, true));
}

export async function executeDelete(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);
  const channelErr = await assertSuggestionChannel(interaction);
  if (channelErr) return interaction.reply(channelErr);

  const id = interaction.options.getString('id', true);
  const suggestion = await getSuggestionByCode(interaction.guildId, id);
  if (!suggestion) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Suggestion not found.`, true));
  }

  const message = await interaction.channel.messages.fetch(suggestion.messageId).catch(() => null);
  await message?.delete().catch(() => null);
  await deleteSuggestion(id);

  return interaction.reply(buildSimpleReply(`${icons.tick} Suggestion **#${id}** deleted.`, true));
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);
  return message.reply({
    components: [buildSuggestHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}
