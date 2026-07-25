import {
  getAllWhitelist,
  removeAllWhitelist,
  removeWhitelistCategories,
} from '@/commands/security/whitelist/utils/whitelistService';

import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildWhitelistViewUI } from '@/commands/security/whitelist/ui/ViewUI';
import { buildWhitelistViewResultUI } from '@/commands/security/whitelist/ui/ViewResultUI';

export async function handleWhitelistInteractions(interaction: any) {
  try {
    /**
     * =========================
     * CATEGORY SELECT
     * =========================
     */
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId === 'whitelist_view_select') {
        const category = interaction.values[0];

        const rows = await getAllWhitelist(interaction.guild.id);

        let filtered = rows;

        /**
         * FILTER CATEGORY
         */
        if (category !== 'all') {
          filtered = rows.filter((r: any) => r[category] === true);
        }

        /**
         * MAP TO UI ENTRIES (🔥 FIXED)
         */
        const entries = filtered.map((r: any) => ({
          id: r.targetId,
          name: r.name || r.targetId,
          type: r.type, // ✅ user | role
        }));

        const ui = buildWhitelistViewResultUI(interaction.user, category, entries, 13);

        await interaction.deferUpdate();
        return interaction.editReply(ui);
      }

      /**
       * =========================
       * REMOVE SELECT
       * =========================
       */
      if (interaction.customId.startsWith('whitelist_remove_select_')) {
        const category = interaction.customId.replace('whitelist_remove_select_', '');
        const selected = interaction.values;

        if (selected.includes('none')) {
          return interaction.reply(buildSimpleReply('Nothing to remove.', true));
        }

        await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });

        for (const targetId of selected) {
          if (category === 'all') {
            await removeAllWhitelist(interaction.guild.id, targetId);
          } else {
            await removeWhitelistCategories(interaction.guild.id, targetId, [category]);
          }
        }

        return interaction.followUp(
          buildSimpleReply(
            `✅ Removed ${selected.length} entr${selected.length > 1 ? 'ies' : 'y'} from ${category}`,
            true,
          ),
        );
      }
    }

    /**
     * =========================
     * BACK BUTTON
     * =========================
     */
    if (interaction.isButton()) {
      if (interaction.customId === 'whitelist_back_categories') {
        const ui = buildWhitelistViewUI(interaction.user);

        await interaction.deferUpdate();
        return interaction.editReply(ui);
      }
    }
  } catch (err) {
    logger.error('Whitelist interaction error', err);

    if (!interaction.replied && !interaction.deferred) {
      return interaction.reply(buildSimpleReply('❌ Something went wrong.', true));
    }
  }
}
