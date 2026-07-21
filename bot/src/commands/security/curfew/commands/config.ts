import { MessageFlags } from 'discord.js';

import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { buildCurfewSetupUI } from '@/security/curfew/setupUI';
import { logger } from '@/utils/logger';

export async function execute(interaction: any) {
  try {
    if (!interaction.guild) return;

    const ui = await buildCurfewSetupUI(interaction.client, interaction.user, interaction.guild);
    await interaction.reply(ui);

    setTimeout(async () => {
      try {
        const disabledUI = await buildCurfewSetupUI(
          interaction.client,
          interaction.user,
          interaction.guild,
          true,
        );
        await interaction.editReply(disabledUI);
      } catch {
        /* expired */
      }
    }, 120_000);
  } catch (err) {
    logger.error('Curfew config error:', err);
    if (!interaction.replied) {
      await interaction.reply(buildErrorReply('Operation Failed', 'Failed to load curfew setup UI'));
    }
  }
}

export async function executePrefix(message: any) {
  try {
    if (!message.guild) return;

    const ui = await buildCurfewSetupUI(message.client, message.author, message.guild);
    const msg = await message.reply({
      components: ui.components,
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: ui.allowedMentions,
    });

    setTimeout(async () => {
      try {
        const disabledUI = await buildCurfewSetupUI(
          message.client,
          message.author,
          message.guild,
          true,
        );
        await msg.edit({
          components: disabledUI.components,
          flags: MessageFlags.IsComponentsV2,
          allowedMentions: disabledUI.allowedMentions,
        });
      } catch {
        /* expired */
      }
    }, 120_000);
  } catch (err) {
    logger.error('Curfew config prefix error:', err);
    return message.reply(buildErrorReply('Operation Failed', 'Failed to load curfew setup UI'));
  }
}
