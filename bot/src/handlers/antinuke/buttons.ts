import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { icons } from '@/utils/icons';
import { MessageFlags } from 'discord.js';
import { antinukeProtections } from '@/db/schema';
import { toggleCategory } from '@/services/antinuke/toggle';
import { setAntinukeState } from '@/services/antinuke/state';
import { handleSave } from '@/handlers/antinuke/services/save';
import { buildAntinukeFixUI } from '@/commands/security/antinuke/ui/FixUI';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';
import { buildAntinukeSetupUI } from '@/commands/security/antinuke/ui/SetupUI';
import { buildLimitModal } from '@/commands/security/antinuke/utils/buildLimitModal';

export async function handleAntinukeButtons(interaction: any) {
  const id = interaction.customId;

  if (!id.startsWith('antinuke_')) return false;
  if (!interaction.guild) return true;

  /**
   * FIX DASHBOARD
   */
  if (id === 'antinuke_fix') {
    await interaction.deferUpdate();
    return interaction.editReply(buildAntinukeFixUI(interaction.user));
  }

  /**
   * BACK
   */
  if (id === 'antinuke_back') {
    await interaction.deferUpdate();

    const ui = await buildAntinukeSetupUI(
      interaction.client,
      interaction.user,
      interaction.guild.id,
    );

    return interaction.editReply(ui);
  }

  /**
   * SAVE
   */
  if (id === 'antinuke_save') {
    return handleSave(interaction);
  }

  /**
   * GLOBAL DISABLE
   */
  if (id === 'antinuke_disable') {
    await setAntinukeState(interaction.guild.id, false);

    return interaction.reply({
      content: `${icons.tick} Antinuke disabled`,
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * RESET
   */
  if (id === 'antinuke_reset') {
    await db
      .delete(antinukeProtections)
      .where(eq(antinukeProtections.guildId, interaction.guild.id));

    return interaction.reply({
      content: `${icons.autoplay} All settings reset`,
      flags: MessageFlags.Ephemeral,
    });
  }

  /**
   * LIMIT MODAL
   */
  if (id.startsWith('antinuke_limit_')) {
    const key = id.split('_').slice(2).join('_');
    const protection = PROTECTIONS.find((p) => p.key === key);
    if (!protection) return;

    return interaction.showModal(buildLimitModal(key, protection.label));
  }

  /**
   * CATEGORY TOGGLE
   */
  if (id.startsWith('antinuke_disable_')) {
    const key = id.split('_').slice(2).join('_');
    return toggleCategory(interaction, key);
  }

  return true;
}
