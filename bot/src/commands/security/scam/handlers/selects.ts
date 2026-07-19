import { MessageFlags } from 'discord.js';
import { logger } from '@/utils/logger';
import { hasScamAccess } from '@/commands/security/scam/utils/scamPermission';
import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { CUSTOM_IDS, type ScamAction, type ScamFlagging } from '@/security/scamShield/constants';
import { buildScamSetupUI } from '@/security/scamShield/setupUI';
import { upsertScamSettings } from '@/security/scamShield/settings';

async function refreshSetup(interaction: any) {
  const ui = await buildScamSetupUI(interaction.client, interaction.user, interaction.guild);
  await interaction.editReply(ui);
}

export async function handleScamChannelSelect(interaction: any): Promise<boolean> {
  if (!interaction.isChannelSelectMenu()) return false;
  if (interaction.customId !== CUSTOM_IDS.logChannel) return false;
  if (!interaction.guild) return true;

  if (!(await hasScamAccess(interaction))) {
    await interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
    return true;
  }

  try {
    await interaction.deferUpdate();
    const channelId = interaction.values[0];
    await upsertScamSettings(interaction.guild.id, { logChannelId: channelId });
    await refreshSetup(interaction);
  } catch (err) {
    logger.error(`[ScamShield] log channel select: ${(err as Error).message}`);
  }
  return true;
}

export async function handleScamStringSelect(interaction: any): Promise<boolean> {
  if (!interaction.isStringSelectMenu()) return false;
  const id = interaction.customId;
  if (
    id !== CUSTOM_IDS.action &&
    id !== CUSTOM_IDS.timeoutDuration &&
    id !== CUSTOM_IDS.flagging
  ) {
    return false;
  }
  if (!interaction.guild) return true;

  if (!(await hasScamAccess(interaction))) {
    await interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
    return true;
  }

  try {
    await interaction.deferUpdate();
    const value = interaction.values[0];

    if (id === CUSTOM_IDS.action) {
      await upsertScamSettings(interaction.guild.id, {
        action: value as ScamAction,
      });
    } else if (id === CUSTOM_IDS.timeoutDuration) {
      const timeoutMs = Number(value);
      if (Number.isFinite(timeoutMs) && timeoutMs > 0) {
        await upsertScamSettings(interaction.guild.id, { timeoutMs, action: 'timeout' });
      }
    } else if (id === CUSTOM_IDS.flagging) {
      await upsertScamSettings(interaction.guild.id, {
        flagging: value as ScamFlagging,
      });
    }

    await refreshSetup(interaction);
  } catch (err) {
    logger.error(`[ScamShield] string select: ${(err as Error).message}`);
  }
  return true;
}
