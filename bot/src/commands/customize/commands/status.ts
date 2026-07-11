import { MessageFlags } from 'discord.js';

import { isBotDeveloper } from '@/commands/customize/utils/isBotDeveloper';
import { ensureStatusMessages } from '@/commands/customize/utils/presenceSettings';
import {
  buildStatusDeniedUI,
  buildStatusManagerUI,
  statusManagerReplyFlags,
} from '@/commands/customize/ui/buildStatusManagerUI';

export async function execute(interaction: any) {
  if (!isBotDeveloper(interaction.user.id)) {
    return interaction.reply({
      components: [buildStatusDeniedUI(interaction.client)],
      flags: statusManagerReplyFlags(true),
    });
  }

  await ensureStatusMessages();
  const ui = await buildStatusManagerUI(interaction.client);

  return interaction.reply({
    components: [ui],
    flags: statusManagerReplyFlags(true),
  });
}

export async function executePrefix(message: any, _args: string[]) {
  if (!isBotDeveloper(message.author.id)) {
    return message.reply({
      components: [buildStatusDeniedUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await ensureStatusMessages();
  const ui = await buildStatusManagerUI(message.client);

  return message.reply({
    components: [ui],
    flags: MessageFlags.IsComponentsV2,
  });
}
