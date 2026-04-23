import { MessageFlags } from 'discord.js';
import { buildWhitelistViewUI } from '@/commands/security/whitelist/ui/ViewUI';
import { hasWhitelistAccess } from '@/commands/security/whitelist/utils/whitelistPermission';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';

export async function execute(interaction: any) {
  const allowed = await hasWhitelistAccess(interaction);

  if (!allowed) {
    return interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.Ephemeral,
    });
  }

  const ui = buildWhitelistViewUI(interaction.user);

  return interaction.reply({
    embeds: ui.embeds,
    components: ui.components,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const allowed = await hasWhitelistAccess(message);

  if (!allowed) {
    return message.reply(buildNoPermissionUI(message.author));
  }

  const ui = buildWhitelistViewUI(message.author);

  return message.reply({
    embeds: ui.embeds,
    components: ui.components,
  });
}
