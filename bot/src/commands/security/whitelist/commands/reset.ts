import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';

import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { buildWhitelistResetUI } from '@/commands/security/whitelist/ui/ResetUI';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { resetWhitelistGuild } from '@/commands/security/whitelist/utils/whitelistService';
import { hasWhitelistAccess } from '@/commands/security/whitelist/utils/whitelistPermission';

/**
 * SLASH COMMAND
 */
export async function execute(interaction: any) {
  const allowed = await hasWhitelistAccess(interaction);

  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const removedCount = await resetWhitelistGuild(interaction.guild.id);

    return interaction.editReply(buildWhitelistResetUI(interaction.user, removedCount));
  } catch (err) {
    logger.error('RESET ERROR:', err);

    return interaction.editReply(buildErrorReply('Operation Failed', 'Failed to reset whitelist'));
  }
}

/**
 * PREFIX COMMAND
 */
export async function executePrefix(message: any) {
  const allowed = await hasWhitelistAccess(message);

  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  try {
    const removedCount = await resetWhitelistGuild(message.guild.id);

    return message.reply(buildWhitelistResetUI(message.author, removedCount));
  } catch (err) {
    logger.error('RESET PREFIX ERROR:', err);

    return message.reply(buildErrorReply('Operation Failed', 'Failed to reset whitelist'));
  }
}
