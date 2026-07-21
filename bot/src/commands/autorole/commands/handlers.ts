import { MessageFlags, PermissionFlagsBits } from 'discord.js';

import { buildAutoroleHelpUI } from '@/commands/autorole/ui/HelpUI';
import { clearAutoroleIds, getAutoroleIds, setAutoroleIds } from '@/autorole/db';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { icons } from '@/utils/icons';

function requireManageRoles(interaction: any) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles)) {
    return buildSimpleReply(`${icons.cross} You need **Manage Roles** permission.`, true);
  }
  return null;
}

export async function executeHelp(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildAutoroleHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executeSet(interaction: any) {
  const denied = requireManageRoles(interaction);
  if (denied) return interaction.reply(denied);

  const roles = interaction.options.getRole('roles', true);
  const extra = interaction.options.getRole('role2');
  const extra2 = interaction.options.getRole('role3');

  const roleIds = [roles.id, extra?.id, extra2?.id].filter(Boolean) as string[];
  await setAutoroleIds(interaction.guildId, roleIds);

  const mentions = roleIds.map((id) => `<@&${id}>`).join(', ');
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Autoroles set: ${mentions}`, false),
  );
}

export async function executeList(interaction: any) {
  const roleIds = await getAutoroleIds(interaction.guildId);
  if (!roleIds.length) {
    return interaction.reply(
      buildSimpleReply(`${icons.info} No autoroles configured. Use \`/autorole set\`.`, false),
    );
  }

  const mentions = roleIds.map((id) => `<@&${id}>`).join('\n> ');
  return interaction.reply(
    buildSimpleReply(`${icons.role} **Autoroles**\n> ${mentions}`, false),
  );
}

export async function executeClear(interaction: any) {
  const denied = requireManageRoles(interaction);
  if (denied) return interaction.reply(denied);

  await clearAutoroleIds(interaction.guildId);
  return interaction.reply(buildSimpleReply(`${icons.tick} Autoroles cleared.`, false));
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);

  return message.reply({
    components: [buildAutoroleHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefixSet(message: any, args: string[]) {
  if (!message.member?.permissions?.has(PermissionFlagsBits.ManageRoles)) {
    return message.reply(buildSimpleReply(`${icons.cross} You need **Manage Roles**.`, false));
  }

  const roleIds = [...message.mentions.roles.keys()];
  if (!roleIds.length) {
    return message.reply(
      buildSimpleReply(`${icons.info} Mention roles: \`${args[0] ?? 'autorole'} set @Role\``, false),
    );
  }

  await setAutoroleIds(message.guildId, roleIds);
  const mentions = roleIds.map((id) => `<@&${id}>`).join(', ');
  return message.reply(buildSimpleReply(`${icons.tick} Autoroles set: ${mentions}`, false));
}

export async function executePrefixList(message: any) {
  const roleIds = await getAutoroleIds(message.guildId);
  if (!roleIds.length) {
    return message.reply(buildSimpleReply(`${icons.info} No autoroles configured.`, false));
  }

  const mentions = roleIds.map((id) => `<@&${id}>`).join(', ');
  return message.reply(buildSimpleReply(`${icons.role} Autoroles: ${mentions}`, false));
}

export async function executePrefixClear(message: any) {
  if (!message.member?.permissions?.has(PermissionFlagsBits.ManageRoles)) {
    return message.reply(buildSimpleReply(`${icons.cross} You need **Manage Roles**.`, false));
  }

  await clearAutoroleIds(message.guildId);
  return message.reply(buildSimpleReply(`${icons.tick} Autoroles cleared.`, false));
}
