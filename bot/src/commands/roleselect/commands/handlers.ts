import { MessageFlags, PermissionFlagsBits } from 'discord.js';

import { and, eq } from 'drizzle-orm';

import { buildRoleselectHelpUI } from '@/commands/rolereaction/ui/HelpUI';
import {
  getRoleSelectOptions,
  upsertRoleSelectOption,
} from '@/roles/db';
import { rebuildRoleSelectMenu } from '@/roles/handlers/interactions';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { icons } from '@/utils/icons';
import { db } from '@/db';
import { roleSelectPanels } from '@/db/schema';

function requireAdmin(interaction: any) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return buildSimpleReply(`${icons.cross} Administrator permission required.`, true);
  }
  return null;
}

export async function executeHelp(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);
  const { buildRoleselectHelpUI: helpUi } = await import('@/commands/rolereaction/ui/HelpUI');
  return interaction.reply({
    components: [helpUi(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executeAdd(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const messageId = interaction.options.getString('message_id', true);
  const role = interaction.options.getRole('role', true);
  const label = interaction.options.getString('label', true);
  const description = interaction.options.getString('description');

  await upsertRoleSelectOption({
    guildId: interaction.guildId,
    messageId,
    roleId: role.id,
    label,
    description,
  });

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Added **${label}** → ${role} to panel. Run \`/roleselect save\`.`, true),
  );
}

export async function executeRemove(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const messageId = interaction.options.getString('message_id', true);
  const role = interaction.options.getRole('role', true);

  await db
    .delete(roleSelectPanels)
    .where(and(eq(roleSelectPanels.messageId, messageId), eq(roleSelectPanels.roleId, role.id)));

  return interaction.reply(buildSimpleReply(`${icons.tick} Removed option for ${role}.`, true));
}

export async function executeSave(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const messageId = interaction.options.getString('message_id', true);
  const message = await interaction.channel.messages.fetch(messageId).catch(() => null);

  if (!message) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Message not found.`, true));
  }

  if (message.author.id !== interaction.client.user.id) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Message must be sent by the bot.`, true),
    );
  }

  const options = await getRoleSelectOptions(messageId);
  if (!options.length) {
    return interaction.reply(buildSimpleReply(`${icons.cross} No options configured.`, true));
  }

  const row = await rebuildRoleSelectMenu(messageId);
  if (!row) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Failed to build menu.`, true));
  }

  await message.edit({ components: [row] });
  return interaction.reply(buildSimpleReply(`${icons.tick} Role select menu applied.`, true));
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);
  const { buildRoleselectHelpUI: helpUi } = await import('@/commands/rolereaction/ui/HelpUI');
  return message.reply({
    components: [helpUi(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}
