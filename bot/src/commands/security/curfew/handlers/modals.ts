import { hasCurfewAccess } from '@/commands/security/curfew/utils/curfewPermission';
import { CUSTOM_IDS, parseHM } from '@/security/curfew/constants';
import { buildCurfewSetupUI } from '@/security/curfew/setupUI';
import { upsertCurfewSettings } from '@/security/curfew/settings';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';

export async function handleCurfewTimeModal(interaction: any): Promise<boolean> {
  if (!interaction.isModalSubmit?.()) return false;
  if (interaction.customId !== CUSTOM_IDS.timeModal) return false;
  if (!interaction.guild) return true;

  if (!(await hasCurfewAccess(interaction))) {
    return interaction.reply(buildSimpleReply(`${icons.cross} You are not allowed to use this.`, true));
  }

  const startRaw = interaction.fields.getTextInputValue(CUSTOM_IDS.timeModalStart);
  const endRaw = interaction.fields.getTextInputValue(CUSTOM_IDS.timeModalEnd);

  const start = parseHM(startRaw);
  const end = parseHM(endRaw);

  if (!start || !end) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Enter both times as \`HH:MM\` in 24h format, e.g. \`21:00\`.`, true),
    );
    return true;
  }

  try {
    await upsertCurfewSettings(interaction.guild.id, {
      startHour: start.hour,
      startMinute: start.minute,
      endHour: end.hour,
      endMinute: end.minute,
    });

    await interaction.reply(buildSimpleReply(`${icons.tick} Curfew time range updated.`, true));

    try {
      const ui = await buildCurfewSetupUI(interaction.client, interaction.user, interaction.guild);
      await interaction.message?.edit(ui);
    } catch {
      /* original panel may have expired */
    }
  } catch (err) {
    logger.error(`[Curfew] time modal: ${(err as Error).message}`);
    await interaction.reply(buildSimpleReply(`${icons.cross} Failed to save the time range.`, true));
  }

  return true;
}
