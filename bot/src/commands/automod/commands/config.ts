import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { MessageFlags } from 'discord.js';

import { buildAutomodConfigSetupUI } from '@/commands/automod/ui/config/SetupUI';
import { buildAutomodConfigTimeoutUI } from '@/commands/automod/ui/config/TimeoutUI';
import { buildAutomodConfigCancelledUI } from '@/commands/automod/ui/config/CancelledUI';

import { handleAutomodConfigFlow } from '@/commands/automod/utils/configFlow';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  /**
   * SEND SETUP UI
   */
  await interaction.reply({
    components: [
      buildAutomodConfigSetupUI(interaction.client, interaction.guild, interaction.user),
    ],
    flags: MessageFlags.IsComponentsV2,
  });

  const msg = await interaction.fetchReply();
  let finished = false;

  /**
   * COLLECTOR
   */
  const collector = msg.createMessageComponentCollector({
    time: 180_000,
  });

  collector.on('collect', async (i: any) => {
    /**
     * USER CHECK
     */
    if (i.user.id !== interaction.user.id) {
      return i.reply({
        content: `${icons.cross} You cannot use this interaction.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    /**
     * START SETUP
     */
    if (i.customId === 'automod_setup_start') {
      finished = true;
      collector.stop('completed');

      try {
        await handleAutomodConfigFlow(interaction, i);
      } catch (err) {
        logger.error('AUTOMOD SETUP ERROR:', err);

        return i.editReply({
          content: `${icons.cross} Setup failed.`,
          components: [],
        });
      }
    }

    /**
     * CANCEL
     */
    if (i.customId === 'automod_setup_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildAutomodConfigCancelledUI(i.client, i.guild, i.user)],
      });
    }
  });

  /**
   * TIMEOUT
   */
  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      await msg.edit({
        components: [
          buildAutomodConfigTimeoutUI(interaction.client, interaction.guild, interaction.user),
        ],
      });
    }
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  /**
   * SEND UI
   */
  const msg = await message.reply({
    components: [buildAutomodConfigSetupUI(message.client, message.guild, message.author)],
    flags: MessageFlags.IsComponentsV2,
  });

  let finished = false;

  const collector = msg.createMessageComponentCollector({
    time: 180_000,
  });

  collector.on('collect', async (i: any) => {
    /**
     * USER CHECK
     */
    if (i.user.id !== message.author.id) {
      return i.reply({
        content: `${icons.cross} You cannot use this interaction.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    /**
     * START
     */
    if (i.customId === 'automod_setup_start') {
      finished = true;
      collector.stop('completed');

      try {
        await handleAutomodConfigFlow(message, i);
      } catch (err) {
        logger.error('AUTOMOD SETUP ERROR:', err);

        return i.editReply({
          content: `${icons.cross} Setup failed.`,
          components: [],
        });
      }
    }

    /**
     * CANCEL
     */
    if (i.customId === 'automod_setup_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildAutomodConfigCancelledUI(i.client, i.guild, i.user)],
      });
    }
  });

  /**
   * TIMEOUT
   */
  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      await msg.edit({
        components: [buildAutomodConfigTimeoutUI(message.client, message.guild, message.author)],
      });
    }
  });
}
