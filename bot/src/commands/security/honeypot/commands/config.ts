import { MessageFlags } from 'discord.js';

import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { refreshTrapMessage } from '@/security/honeypot/refreshTrap';
import { getHoneypotSettings, upsertHoneypotSettings } from '@/security/honeypot/settings';
import { buildHoneypotSetupUI } from '@/security/honeypot/setupUI';
import { logger } from '@/utils/logger';

/**
 * Open the setup panel. For servers that already have honeypot enabled,
 * refresh the trap-channel warning to the new softban-style Components V2 UI
 * without wiping channel / action settings.
 */
export async function execute(interaction: any) {
  try {
    if (!interaction.guild) return;

    const settings = await getHoneypotSettings(interaction.guild.id);
    if (settings.enabled && settings.channelId) {
      // Persist normalized action (kick→softban, none→disabled) and refresh trap UI.
      const synced = await upsertHoneypotSettings(interaction.guild.id, {
        action: settings.action,
      });
      void refreshTrapMessage(interaction.guild, synced).catch((err) => {
        logger.warn(`[Honeypot] trap UI refresh: ${(err as Error).message}`);
      });
    }

    const ui = await buildHoneypotSetupUI(
      interaction.client,
      interaction.user,
      interaction.guild,
      false,
      settings,
    );
    await interaction.reply(ui);

    setTimeout(async () => {
      try {
        const disabledUI = await buildHoneypotSetupUI(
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
    logger.error('Honeypot config error:', err);
    if (!interaction.replied) {
      await interaction.reply(buildErrorReply('Operation Failed', 'Failed to load honeypot setup UI'));
    }
  }
}

export async function executePrefix(message: any) {
  try {
    if (!message.guild) return;

    const settings = await getHoneypotSettings(message.guild.id);
    if (settings.enabled && settings.channelId) {
      const synced = await upsertHoneypotSettings(message.guild.id, {
        action: settings.action,
      });
      void refreshTrapMessage(message.guild, synced).catch((err) => {
        logger.warn(`[Honeypot] trap UI refresh: ${(err as Error).message}`);
      });
    }

    const ui = await buildHoneypotSetupUI(
      message.client,
      message.author,
      message.guild,
      false,
      settings,
    );
    const msg = await message.reply({
      components: ui.components,
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: ui.allowedMentions,
    });

    setTimeout(async () => {
      try {
        const disabledUI = await buildHoneypotSetupUI(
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
    logger.error('Honeypot config prefix error:', err);
    return message.reply(buildErrorReply('Operation Failed', 'Failed to load honeypot setup UI'));
  }
}
