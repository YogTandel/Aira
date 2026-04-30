import {
  getWhitelist,
  upsertWhitelist,
} from '@/commands/security/whitelist/utils/whitelistService';

import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';

import { buildWhitelistManageUI } from '@/commands/security/whitelist/ui/ManageUI';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { buildMissingTargetUI } from '@/commands/security/whitelist/ui/MissingTargetUI';

import { mapWhitelistToKeys } from '@/commands/security/whitelist/utils/whitelistMapper';
import { hasWhitelistAccess } from '@/commands/security/whitelist/utils/whitelistPermission';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const guild = interaction.guild;
  if (!guild) return;

  const target = interaction.options.getUser('user') || interaction.options.getRole('role');

  if (!target) {
    return interaction.reply({
      ...buildMissingTargetUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  const allowed = await hasWhitelistAccess(interaction);
  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply();

  try {
    await upsertWhitelist(guild.id, target);

    const data = await getWhitelist(guild.id, target.id);
    const current = mapWhitelistToKeys(data);

    const ui = buildWhitelistManageUI(interaction.user, target, current, 'remove');

    return interaction.editReply({
      embeds: ui.embeds,
      components: ui.components,
    });
  } catch (err) {
    logger.error('REMOVE ERROR:', err);

    return interaction.editReply(buildErrorReply('Operation Failed', 'Failed to load whitelist'));
  }
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const guild = message.guild;
  if (!guild) return;

  const target = message.mentions.users.first() || message.mentions.roles.first();

  if (!target) {
    return message.reply(buildMissingTargetUI(message.author));
  }

  const allowed = await hasWhitelistAccess(message);
  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  try {
    await upsertWhitelist(guild.id, target);

    const data = await getWhitelist(guild.id, target.id);
    const current = mapWhitelistToKeys(data);

    const ui = buildWhitelistManageUI(message.author, target, current, 'remove');

    return message.reply({
      embeds: ui.embeds,
      components: ui.components,
    });
  } catch (err) {
    logger.error('REMOVE PREFIX ERROR:', err);

    return message.reply(buildErrorReply('Operation Failed', 'Failed to load whitelist'));
  }
}
