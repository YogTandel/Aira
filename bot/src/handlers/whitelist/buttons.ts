import { MessageFlags } from 'discord.js';
import { buildWhitelistViewUI } from '@/commands/security/whitelist/ui/ViewUI';
import { buildWhitelistViewResultUI } from '@/commands/security/whitelist/ui/ViewResultUI';

export async function handleWhitelistInteractions(interaction: any) {
  try {
    /**
     * CATEGORY SELECT
     */
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'whitelist_view_select') {
        const category = interaction.values[0];

        const data = [
          { id: '932333604732817478', name: 'smoki', type: 'user' },
          { id: '1348342880883966065', name: 'luffy', type: 'user' },
        ];

        const ui = buildWhitelistViewResultUI(interaction.user, category, data);

        await interaction.deferUpdate();
        return interaction.editReply(ui);
      }

      /**
       * REMOVE SELECT
       */
      if (interaction.customId.startsWith('whitelist_remove_select_')) {
        const category = interaction.customId.replace('whitelist_remove_select_', '');
        const selected = interaction.values;

        if (selected.includes('none')) {
          return interaction.reply({
            content: 'Nothing to remove.',
            flags: MessageFlags.Ephemeral,
          });
        }

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        return interaction.followUp({
          content: `✅ Removed ${selected.length} entr${
            selected.length > 1 ? 'ies' : 'y'
          } from ${category}`,
          flags: MessageFlags.Ephemeral,
        });
      }
    }

    /**
     * BACK BUTTON
     */
    if (interaction.isButton()) {
      if (interaction.customId === 'whitelist_back_categories') {
        const ui = buildWhitelistViewUI(interaction.user);

        await interaction.deferUpdate();
        return interaction.editReply(ui);
      }
    }
  } catch (err) {
    console.error('Whitelist interaction error:', err);

    if (!interaction.replied && !interaction.deferred) {
      return interaction.reply({
        content: '❌ Something went wrong.',
        flags: MessageFlags.Ephemeral,
      });
    }
  }
}
