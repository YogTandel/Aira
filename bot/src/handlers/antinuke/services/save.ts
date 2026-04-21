import { getAntinukeSummary } from '@/services/antinuke/summary';
import { buildSaveSuccessEmbed } from '@/ui/antinuke/saveSuccessUI';
import { buildAntinukeSetupUI } from '@/commands/security/antinuke/ui/SetupUI';
import { setAntinukeState } from '@/commands/security/antinuke/services/antinukeService';

export async function handleSave(interaction: any) {
  const guildId = interaction.guild.id;

  /**
   * ENABLE SYSTEM
   */
  await setAntinukeState(guildId, true);

  /**
   * SUMMARY
   */
  const summary = await getAntinukeSummary(guildId);

  /**
   * EMBED
   */
  const embed = buildSaveSuccessEmbed(interaction.user, summary);

  /**
   * DISABLED UI
   */
  const disabledUI = await buildAntinukeSetupUI(
    interaction.client,
    interaction.user,
    guildId,
    true,
  );

  await interaction.deferUpdate();

  return interaction.editReply({
    embeds: [embed],
    components: disabledUI.components,
  });
}
