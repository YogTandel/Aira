import {
  ActionRowBuilder,
  MessageFlags,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
} from 'discord.js';

import { buildNoPermissionUI } from '@/commands/security/antinuke/ui/PunishmentUI';
import { hasCurfewAccess } from '@/commands/security/curfew/utils/curfewPermission';
import { CUSTOM_IDS, formatHM } from '@/security/curfew/constants';
import { buildCurfewSetupUI } from '@/security/curfew/setupUI';
import { getCurfewSettings, upsertCurfewSettings } from '@/security/curfew/settings';
import { logger } from '@/utils/logger';

async function refreshSetup(interaction: any) {
  const ui = await buildCurfewSetupUI(interaction.client, interaction.user, interaction.guild);
  await interaction.editReply(ui);
}

export async function handleCurfewButton(interaction: any): Promise<boolean> {
  if (!interaction.isButton?.()) return false;
  const id = interaction.customId;
  if (![CUSTOM_IDS.toggleEnabled, CUSTOM_IDS.toggleNotify, CUSTOM_IDS.toggleDerank, CUSTOM_IDS.setTime].includes(id)) {
    return false;
  }
  if (!interaction.guild) return true;

  if (!(await hasCurfewAccess(interaction))) {
    await interaction.reply({
      ...buildNoPermissionUI(interaction.user),
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
    return true;
  }

  try {
    if (id === CUSTOM_IDS.setTime) {
      const settings = await getCurfewSettings(interaction.guild.id);
      const modal = new ModalBuilder()
        .setCustomId(CUSTOM_IDS.timeModal)
        .setTitle('Curfew time range (UTC)')
        .addComponents(
          new ActionRowBuilder<TextInputBuilder>().addComponents(
            new TextInputBuilder()
              .setCustomId(CUSTOM_IDS.timeModalStart)
              .setLabel('Start (HH:MM, 24h UTC)')
              .setStyle(TextInputStyle.Short)
              .setValue(formatHM(settings.startHour, settings.startMinute))
              .setPlaceholder('21:00')
              .setMaxLength(5)
              .setRequired(true),
          ),
          new ActionRowBuilder<TextInputBuilder>().addComponents(
            new TextInputBuilder()
              .setCustomId(CUSTOM_IDS.timeModalEnd)
              .setLabel('End (HH:MM, 24h UTC)')
              .setStyle(TextInputStyle.Short)
              .setValue(formatHM(settings.endHour, settings.endMinute))
              .setPlaceholder('09:00')
              .setMaxLength(5)
              .setRequired(true),
          ),
        );
      await interaction.showModal(modal);
      return true;
    }

    await interaction.deferUpdate();
    const settings = await getCurfewSettings(interaction.guild.id);

    if (id === CUSTOM_IDS.toggleEnabled) {
      await upsertCurfewSettings(interaction.guild.id, { enabled: !settings.enabled });
    } else if (id === CUSTOM_IDS.toggleNotify) {
      await upsertCurfewSettings(interaction.guild.id, { notifyOwner: !settings.notifyOwner });
    } else if (id === CUSTOM_IDS.toggleDerank) {
      await upsertCurfewSettings(interaction.guild.id, { derankBots: !settings.derankBots });
    }

    await refreshSetup(interaction);
  } catch (err) {
    logger.error(`[Curfew] button: ${(err as Error).message}`);
  }
  return true;
}
