import { MessageFlags } from 'discord.js';
import { logger } from '@/utils/logger';
import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { buildScamSetupUI } from '@/security/scamShield/setupUI';

export async function execute(interaction: any) {
  try {
    if (!interaction.guild) return;

    const ui = await buildScamSetupUI(interaction.client, interaction.user, interaction.guild);
    await interaction.reply(ui);

    setTimeout(async () => {
      try {
        const disabledUI = await buildScamSetupUI(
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
    logger.error('Scam setup error:', err);
    if (!interaction.replied) {
      await interaction.reply(buildErrorReply('Operation Failed', 'Failed to load scam setup UI'));
    }
  }
}

export async function executePrefix(message: any) {
  try {
    if (!message.guild) return;

    const ui = await buildScamSetupUI(message.client, message.author, message.guild);
    const msg = await message.reply({
      components: ui.components,
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: ui.allowedMentions,
    });

    setTimeout(async () => {
      try {
        const disabledUI = await buildScamSetupUI(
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
    logger.error('Scam setup prefix error:', err);
    return message.reply(buildErrorReply('Operation Failed', 'Failed to load scam setup UI'));
  }
}
