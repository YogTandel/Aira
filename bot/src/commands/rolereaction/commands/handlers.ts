import { MessageFlags, PermissionFlagsBits } from 'discord.js';

import { buildRolereactionHelpUI } from '@/commands/rolereaction/ui/HelpUI';
import { addReactionRole, removeReactionRole } from '@/roles/db';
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
    components: [buildRolereactionHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executeAdd(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const messageId = interaction.options.getString('message_id', true);
  const emojiStr = interaction.options.getString('emoji', true);
  const role = interaction.options.getRole('role', true);

  const channel = interaction.channel;
  const message = await channel.messages.fetch(messageId).catch(() => null);
  if (!message) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Message not found in this channel.`, true));
  }

  const parsed = emojiStr.match(/^<a?:(\w+):(\d+)>$|^(\S+)$/);
  const emojiKey = parsed?.[2] ?? parsed?.[3] ?? emojiStr;
  const emojiName = parsed?.[1] ?? emojiStr;

  await addReactionRole({
    guildId: interaction.guildId,
    messageId,
    roleId: role.id,
    type: 'reaction',
    emojiKey,
    emojiName,
  });

  await message.react(emojiKey).catch(() => message.react(emojiStr).catch(() => null));

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Reaction role added: ${emojiStr} → ${role}`, true),
  );
}

export async function executeRemove(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const messageId = interaction.options.getString('message_id', true);
  const emojiStr = interaction.options.getString('emoji', true);
  const parsed = emojiStr.match(/^<a?:(\w+):(\d+)>$|^(\S+)$/);
  const emojiKey = parsed?.[2] ?? parsed?.[3] ?? emojiStr;

  await removeReactionRole(messageId, emojiKey, 'reaction');
  return interaction.reply(buildSimpleReply(`${icons.tick} Reaction role removed.`, true));
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);
  return message.reply({
    components: [buildRolereactionHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}
