import { getAntinukeSummary } from '@/services/antinuke/summary';
import { buildSaveSuccessEmbed } from '@/ui/antinuke/saveSuccessUI';
import { buildAntinukeSetupUI } from '@/commands/security/antinuke/ui/SetupUI';
import { setAntinukeState } from '@/commands/security/antinuke/services/antinukeService';

export async function handleSave(interaction: any) {
  const guildId = interaction.guild.id;

  await setAntinukeState(guildId, true);

  const summary = await getAntinukeSummary(guildId);
  const successUI = buildSaveSuccessEmbed(interaction.user, summary);

  const disabledUI = await buildAntinukeSetupUI(
    interaction.client,
    interaction.user,
    guildId,
    true,
  );

  await interaction.deferUpdate();

  await interaction.editReply(disabledUI);

  return interaction.followUp(successUI);
}
