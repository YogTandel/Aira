import { EmbedBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';

import { buildSetsuggestHelpUI } from '@/commands/suggest/ui/HelpUI';
import { setSuggestionChannel, setSuggestionEnabled } from '@/suggestions/db';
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

export async function executeHelp(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);
  return interaction.reply({
    components: [buildSetsuggestHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executeChannel(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const channel = interaction.options.getChannel('channel', true);
  if (!channel.isTextBased()) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Choose a text channel.`, true));
  }

  await setSuggestionChannel(interaction.guildId, channel.id);

  const embed = new EmbedBuilder()
    .setColor(0x5865f2)
    .setTitle('Suggestions')
    .setDescription(
      'Post your suggestions here (at least 5 words). Staff can review them with `/suggest`.',
    );

  await channel.send({ embeds: [embed] }).catch(() => null);

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Suggestion channel set to ${channel}.`, true),
  );
}

export async function executeConfig(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const enabled = interaction.options.getBoolean('enabled', true);
  await setSuggestionEnabled(interaction.guildId, enabled);

  return interaction.reply(
    buildSimpleReply(
      `${icons.tick} Suggestions ${enabled ? 'enabled' : 'disabled'}.`,
      true,
    ),
  );
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);
  return message.reply({
    components: [buildSetsuggestHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}
