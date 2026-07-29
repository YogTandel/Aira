import { MessageFlags } from 'discord.js';

import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { hasHoneypotAccess } from '@/commands/security/honeypot/utils/honeypotPermission';
import { CUSTOM_IDS, type HoneypotAction } from '@/security/honeypot/constants';
import { refreshTrapMessage } from '@/security/honeypot/refreshTrap';
import { buildHoneypotSetupUI } from '@/security/honeypot/setupUI';
import { upsertHoneypotSettings } from '@/security/honeypot/settings';
import { logger } from '@/utils/logger';

async function refreshSetup(interaction: any) {
  const ui = await buildHoneypotSetupUI(interaction.client, interaction.user, interaction.guild);
  await interaction.editReply(ui);
}

export async function handleHoneypotChannelSelect(interaction: any): Promise<boolean> {
  if (!interaction.isChannelSelectMenu()) return false;
  const id = interaction.customId;
  if (id !== CUSTOM_IDS.trapChannel && id !== CUSTOM_IDS.logChannel) return false;
  if (!interaction.guild) return true;

  if (!(await hasHoneypotAccess(interaction))) {
    await interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
    return true;
  }

  try {
    await interaction.deferUpdate();
    const channelId = interaction.values[0] ?? null;

    if (id === CUSTOM_IDS.trapChannel) {
      if (!channelId) return true;
      const next = await upsertHoneypotSettings(interaction.guild.id, {
        channelId,
        messageId: null,
      });
      if (next.enabled) {
        await refreshTrapMessage(interaction.guild, next);
      }
    } else {
      await upsertHoneypotSettings(interaction.guild.id, { logChannelId: channelId });
    }

    await refreshSetup(interaction);
  } catch (err) {
    logger.error(`[Honeypot] channel select: ${(err as Error).message}`);
  }
  return true;
}

export async function handleHoneypotStringSelect(interaction: any): Promise<boolean> {
  if (!interaction.isStringSelectMenu()) return false;
  if (interaction.customId !== CUSTOM_IDS.action) return false;
  if (!interaction.guild) return true;

  if (!(await hasHoneypotAccess(interaction))) {
    await interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
    return true;
  }

  try {
    await interaction.deferUpdate();
    const value = interaction.values[0] as HoneypotAction;
    const next = await upsertHoneypotSettings(interaction.guild.id, { action: value });
    if (next.enabled && next.channelId) {
      await refreshTrapMessage(interaction.guild, next);
    }
    await refreshSetup(interaction);
  } catch (err) {
    logger.error(`[Honeypot] string select: ${(err as Error).message}`);
  }
  return true;
}
