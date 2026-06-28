import {
  getWhitelist,
  enableAllWhitelist,
  removeAllWhitelist,
  addWhitelistCategories,
  removeWhitelistCategories,
} from '@/commands/security/whitelist/utils/whitelistService';

import { logger } from '@/utils/logger';
import { buildWhitelistManageUI } from '@/commands/security/whitelist/ui/ManageUI';
import { mapWhitelistToKeys } from '@/commands/security/whitelist/utils/whitelistMapper';

export async function handleWhitelistManage(interaction: any) {
  try {
    /**
     * =========================
     * SELECT MENU
     * =========================
     */
    if (interaction.isStringSelectMenu()) {
      if (interaction.customId.startsWith('wl_select_')) {
        const parts = interaction.customId.split('_');

        if (parts.length < 4) return;

        const targetId = parts[2];
        const mode = parts[3];
        const selected = interaction.values;

        if (!targetId || targetId === 'none') {
          logger.error('INVALID TARGET ID:', interaction.customId);
          return;
        }

        const guild = interaction.guild;
        if (!guild) return;

        const guildId = guild.id;

        /**
         * 🔥 IMPORTANT FIX → GET TARGET OBJECT
         */
        const target = guild.members.cache.get(targetId)?.user || guild.roles.cache.get(targetId);

        if (!target) {
          logger.error('TARGET NOT FOUND:', targetId);
          return;
        }

        /**
         * CURRENT STATE
         */
        const data = await getWhitelist(guildId, targetId);
        const current = mapWhitelistToKeys(data);

        /**
         * APPLY CHANGE
         */
        if (mode === 'remove') {
          const toRemove = current.filter((k) => !selected.includes(k));

          await removeWhitelistCategories(guildId, targetId, toRemove);
        } else {
          await addWhitelistCategories(guildId, target, selected);
        }

        /**
         * REFRESH UI
         */
        const updated = await getWhitelist(guildId, targetId);
        const newCurrent = mapWhitelistToKeys(updated);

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
     * =========================
     * BUTTONS
     * =========================
     */
    if (interaction.isButton()) {
      const guild = interaction.guild;
      if (!guild) return;

      const guildId = guild.id;

      /**
       * ENABLE ALL
       */
      if (interaction.customId.startsWith('wl_enable_all_')) {
        const targetId = interaction.customId.replace('wl_enable_all_', '');

        if (!targetId || targetId === 'none') return;

        const target = guild.members.cache.get(targetId)?.user || guild.roles.cache.get(targetId);

        if (!target) {
          logger.error('TARGET NOT FOUND (ENABLE ALL):', targetId);
          return;
        }

        await enableAllWhitelist(guildId, target);

        const data = await getWhitelist(guildId, targetId);
        const current = mapWhitelistToKeys(data);

        const ui = buildWhitelistManageUI(interaction.user, target, current, 'add');

        return interaction.update({
          embeds: ui.embeds,
          components: ui.components,
        });
      }

      /**
       * REMOVE ALL
       */
      if (interaction.customId.startsWith('wl_remove_all_')) {
        const targetId = interaction.customId.replace('wl_remove_all_', '');

        if (!targetId || targetId === 'none') return;

        const target = guild.members.cache.get(targetId)?.user || guild.roles.cache.get(targetId);

        if (!target) {
          logger.error('TARGET NOT FOUND (REMOVE ALL):', targetId);
          return;
        }

        await removeAllWhitelist(guildId, targetId);

        const data = await getWhitelist(guildId, targetId);
        const current = mapWhitelistToKeys(data);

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
