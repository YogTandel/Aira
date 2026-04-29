import { MessageFlags } from 'discord.js';

import { buildAutomodPunishmentUI } from '@/commands/automod/ui/punishment/MainUI';
import { buildAutomodPunishmentUpdatedUI } from '@/commands/automod/ui/punishment/UpdatedUI';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  return interaction.reply({
    components: [buildAutomodPunishmentUI(interaction.client, interaction.guild, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  return message.reply({
    components: [buildAutomodPunishmentUI(message.client, message.guild, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * BUTTON HANDLER
 */
export async function handleButtons(interaction: any) {
  if (!interaction.isButton()) return;

  const map: any = {
    automod_punish_warn: 'warn',
    automod_punish_timeout: 'timeout',
    automod_punish_kick: 'kick',
    automod_punish_ban: 'ban',
  };

  const type = map[interaction.customId];
  if (!type) return;

  return interaction.update({
    components: [
      buildAutomodPunishmentUpdatedUI(
        interaction.client,
        interaction.guild,
        interaction.user,
        type,
      ),
    ],
  });
}
