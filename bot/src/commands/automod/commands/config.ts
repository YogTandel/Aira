import { MessageFlags } from 'discord.js';

import { buildAutomodConfigSetupUI } from '@/commands/automod/ui/config/SetupUI';
import { buildAutomodConfigTimeoutUI } from '@/commands/automod/ui/config/TimeoutUI';
import { buildAutomodConfigCancelledUI } from '@/commands/automod/ui/config/CancelledUI';

import { buildErrorReply } from '@/commands/automod/ui/ErrorUI';
import { handleAutomodConfigFlow } from '@/commands/automod/utils/configFlow';

/**
 * SLASH
 */
export async function execute(interaction: any) {
  await interaction.reply({
    components: [buildAutomodConfigSetupUI(interaction.client)],
    flags: MessageFlags.IsComponentsV2,
  });

  const msg = await interaction.fetchReply();
  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 180000 });

  collector.on('collect', async (i: any) => {
    if (i.user.id !== interaction.user.id) {
      return i.reply(
        buildErrorReply('Not Authorized', 'Only the command executor can use this interaction'),
      );
    }

    if (i.customId === 'automod_setup_start') {
      finished = true;
      collector.stop();

      await handleAutomodConfigFlow(interaction, i);
      return;
    }

    if (i.customId === 'automod_setup_cancel') {
      finished = true;
      collector.stop();

      return i.update({
        components: [buildAutomodConfigCancelledUI(i.client, i.user)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  });

  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      await msg.edit({
        components: [buildAutomodConfigTimeoutUI(interaction.client, interaction.user)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const msg = await message.reply({
    components: [buildAutomodConfigSetupUI(message.client)],
    flags: MessageFlags.IsComponentsV2,
  });

  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 180000 });

  collector.on('collect', async (i: any) => {
    if (i.user.id !== message.author.id) {
      return i.reply(
        buildErrorReply('Not Authorized', 'Only the command executor can use this interaction'),
      );
    }

    if (i.customId === 'automod_setup_start') {
      finished = true;
      collector.stop();

      await handleAutomodConfigFlow(message, i);
      return;
    }

    if (i.customId === 'automod_setup_cancel') {
      finished = true;
      collector.stop();

      return i.update({
        components: [buildAutomodConfigCancelledUI(i.client, i.user)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  });

  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      await msg.edit({
        components: [buildAutomodConfigTimeoutUI(message.client, message.author)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  });
}
