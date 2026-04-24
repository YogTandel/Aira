import {
  getWhitelist,
  enableAllWhitelist,
  removeAllWhitelist,
  removeWhitelistCategories,
  addWhitelistCategories,
} from '@/commands/security/whitelist/utils/whitelistService';

import { logger } from '@/utils/logger';
import { buildWhitelistManageUI } from '@/commands/security/whitelist/ui/ManageUI';
import { mapWhitelistToKeys } from '@/commands/security/whitelist/utils/whitelistMapper';

export async function handleWhitelistManage(interaction: any) {
  try {
    /**
     * SELECT MENU
     */
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId.startsWith('wl_select_')) {
        const parts = interaction.customId.split('_');

        const targetId = parts[2];
        const mode = parts[3];
        const selected = interaction.values;

        if (!targetId || !mode) return;

        const data = await getWhitelist(interaction.guildId, targetId);
        const current = mapWhitelistToKeys(data);

        if (mode === 'remove') {
          const toRemove = current.filter((k) => !selected.includes(k));

          await removeWhitelistCategories(interaction.guildId, targetId, toRemove);
        } else {
          await addWhitelistCategories(interaction.guildId, targetId, selected);
        }

        /**
         * REFRESH UI
         */
        const updated = await getWhitelist(interaction.guildId, targetId);
        const newCurrent = mapWhitelistToKeys(updated);

        const target =
          interaction.guild.members.cache.get(targetId)?.user ||
          interaction.guild.roles.cache.get(targetId);

        const ui = buildWhitelistManageUI(
          interaction.user,
          target,
          newCurrent,
          mode === 'remove' ? 'remove' : 'add',
        );

        return interaction.update({
          embeds: ui.embeds,
          components: ui.components,
        });
      }
    }

    /**
     * BUTTONS
     */
    if (interaction.isButton()) {
      const guildId = interaction.guild.id;

      if (interaction.customId.startsWith('wl_enable_all_')) {
        const targetId = interaction.customId.replace('wl_enable_all_', '');

        await enableAllWhitelist(guildId, targetId);

        const data = await getWhitelist(guildId, targetId);
        const current = mapWhitelistToKeys(data);

        const target =
          interaction.guild.members.cache.get(targetId)?.user ||
          interaction.guild.roles.cache.get(targetId);

        const ui = buildWhitelistManageUI(interaction.user, target, current, 'add');

        return interaction.update({
          embeds: ui.embeds,
          components: ui.components,
        });
      }

      if (interaction.customId.startsWith('wl_remove_all_')) {
        const targetId = interaction.customId.replace('wl_remove_all_', '');

        await removeAllWhitelist(guildId, targetId);

        const data = await getWhitelist(guildId, targetId);
        const current = mapWhitelistToKeys(data);

        const target =
          interaction.guild.members.cache.get(targetId)?.user ||
          interaction.guild.roles.cache.get(targetId);

        const ui = buildWhitelistManageUI(interaction.user, target, current, 'remove');

        return interaction.update({
          embeds: ui.embeds,
          components: ui.components,
        });
      }
    }
  } catch (err) {
    logger.error('WHITELIST HANDLER ERROR:', err);

    if (!interaction.replied && !interaction.deferred) {
      return interaction.reply({
        content: '❌ Something went wrong.',
        flags: 64,
      });
    }
  }
}
