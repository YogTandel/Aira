import { MessageFlags } from 'discord.js';
import { buildWhitelistManageUI } from '@/commands/security/whitelist/ui/ManageUI';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { buildMissingTargetUI } from '@/commands/security/whitelist/ui/MissingTargetUI';
import { hasWhitelistAccess } from '@/commands/security/whitelist/utils/whitelistPermission';

export async function execute(interaction: any) {
  const target = interaction.options.getUser('user') || interaction.options.getRole('role');

  /**
   * NO TARGET
   */
  if (!target) {
    return interaction.reply({
      ...buildMissingTargetUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * PERMISSION
   */
  const allowed = await hasWhitelistAccess(interaction);
  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * REMOVE UI
   */
  const ui = buildWhitelistManageUI(interaction.user, target, [], 'remove');

  return interaction.reply({
    embeds: ui.embeds,
    components: ui.components,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  const target = message.mentions.users.first() || message.mentions.roles.first();

  /**
   * NO TARGET
   */
  if (!target) {
    return message.reply(buildMissingTargetUI(message.author));
  }

  /**
   * PERMISSION
   */
  const allowed = await hasWhitelistAccess(message);
  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  /**
   * REMOVE UI
   */
  const ui = buildWhitelistManageUI(message.author, target, [], 'remove');

  return message.reply({
    embeds: ui.embeds,
    components: ui.components,
  });
}
