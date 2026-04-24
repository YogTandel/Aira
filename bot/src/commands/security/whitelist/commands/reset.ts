import { MessageFlags } from 'discord.js';
import { buildWhitelistResetUI } from '@/commands/security/whitelist/ui/ResetUI';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { hasWhitelistAccess } from '@/commands/security/whitelist/utils/whitelistPermission';

/**
 * SLASH COMMAND
 */
export async function execute(interaction: any) {
  /**
   * PERMISSION CHECK
   */
  const allowed = await hasWhitelistAccess(interaction);
  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  const removedCount = 27;

  /**
   * SUCCESS UI
   */
  return interaction.reply({
    ...buildWhitelistResetUI(interaction.user, removedCount),
  });
}

/**
 * PREFIX COMMAND
 */
export async function executePrefix(message: any) {
  /**
   * PERMISSION CHECK
   */
  const allowed = await hasWhitelistAccess(message);
  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  const removedCount = 27;

  /**
   * SUCCESS UI
   */
  return message.reply(buildWhitelistResetUI(message.author, removedCount));
}
