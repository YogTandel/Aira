import { MessageFlags } from 'discord.js';
import { icons } from '@/utils/icons';

import { buildJailResetUI } from '@/commands/security/jail/ui/reset/ResetUI';
import { buildJailResetTimeoutUI } from '@/commands/security/jail/ui/reset/TimeoutUI';
import { buildJailResetCancelledUI } from '@/commands/security/jail/ui/reset/CancelledUI';

import { hasJailAccess } from '@/commands/security/jail/utils/jailPermission';
import { handleJailResetFlow } from '@/commands/security/jail/utils/resetFlow';

export async function execute(interaction: any) {
  const allowed = await hasJailAccess(interaction);

  if (!allowed) {
    return interaction.reply({
      content: `${icons.cross} No permission.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.reply({
    components: [buildJailResetUI(interaction.client, interaction.user)],
    flags: MessageFlags.IsComponentsV2,
  });

  const msg = await interaction.fetchReply();

  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: 180_000 });

  collector.on('collect', async (i: any) => {
    if (i.user.id !== interaction.user.id) {
      return i.reply({
        content: `${icons.cross} You cannot use this interaction.`,
        flags: MessageFlags.Ephemeral,
      });
    }

    if (i.customId === 'jail_reset_confirm') {
      finished = true;
      collector.stop('completed');

      await handleJailResetFlow(interaction, i);
    }

    if (i.customId === 'jail_reset_cancel') {
      finished = true;
      collector.stop('cancelled');

      return i.update({
        components: [buildJailResetCancelledUI(i.client, i.user)],
      });
    }
  });

  collector.on('end', async (_: any, reason: any) => {
    if (!finished && reason === 'time') {
      await msg.edit({
        components: [buildJailResetTimeoutUI(interaction.client, interaction.user)],
      });
    }
  });
}
