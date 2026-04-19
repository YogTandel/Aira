import buildAntinukeCategoryUI from '@/commands/security/antinuke/ui/buildAntinukeCategoryUI';

export async function handleAntinukeCategory(interaction: any, key: string) {
  try {
    const ui = buildAntinukeCategoryUI(interaction.client, interaction.user, key);

    if (!ui) {
      return interaction.reply({
        content: '❌ Invalid category',
        ephemeral: true,
      });
    }

    await interaction.update(ui);
  } catch (err) {
    console.error('Antinuke category error:', err);
  }
}
