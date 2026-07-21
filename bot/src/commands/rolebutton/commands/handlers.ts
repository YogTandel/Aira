import { ActionRowBuilder, MessageFlags, PermissionFlagsBits } from 'discord.js';

import { addReactionRole, removeReactionRole } from '@/roles/db';
import { buildRoleButton } from '@/roles/handlers/interactions';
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
  const { buildRolebuttonHelpUI: helpUi } = await import('@/commands/rolereaction/ui/HelpUI');
  return interaction.reply({
    components: [helpUi(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executeAdd(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const messageId = interaction.options.getString('message_id', true);
  const emojiStr = interaction.options.getString('emoji', true);
  const role = interaction.options.getRole('role', true);

  const message = await interaction.channel.messages.fetch(messageId).catch(() => null);
  if (!message) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Message not found.`, true));
  }

  if (message.author.id !== interaction.client.user.id) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Message must be sent by the bot.`, true),
    );
  }

  const parsed = emojiStr.match(/^<a?:(\w+):(\d+)>$|^(\S+)$/);
  const emojiKey = parsed?.[2] ?? parsed?.[3] ?? emojiStr;

  await addReactionRole({
    guildId: interaction.guildId,
    messageId,
    roleId: role.id,
    type: 'button',
    emojiKey,
    emojiName: parsed?.[1] ?? emojiStr,
  });

  const existing = message.components.flatMap((r: any) => r.components);
  const button = buildRoleButton(emojiKey, emojiStr, role.name);
  const row = new ActionRowBuilder<any>().addComponents(...existing.slice(0, 4), button);

  await message.edit({ components: [row] });

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Role button added for ${role}.`, true),
  );
}

export async function executeRemove(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const messageId = interaction.options.getString('message_id', true);
  const emojiStr = interaction.options.getString('emoji', true);
  const parsed = emojiStr.match(/^<a?:(\w+):(\d+)>$|^(\S+)$/);
  const emojiKey = parsed?.[2] ?? parsed?.[3] ?? emojiStr;

  await removeReactionRole(messageId, emojiKey, 'button');
  return interaction.reply(buildSimpleReply(`${icons.tick} Role button removed.`, true));
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);
  const { buildRolebuttonHelpUI: helpUi } = await import('@/commands/rolereaction/ui/HelpUI');
  return message.reply({
    components: [helpUi(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}
