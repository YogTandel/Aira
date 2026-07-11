import { MessageFlags } from 'discord.js';

import { isBotDeveloper } from '@/commands/customize/utils/isBotDeveloper';
import { ensureActivityMessages } from '@/commands/customize/utils/presenceSettings';
import {
  activityManagerReplyFlags,
  buildActivityDeniedUI,
  buildActivityManagerUI,
} from '@/commands/customize/ui/buildActivityManagerUI';

export async function execute(interaction: any) {
  if (!isBotDeveloper(interaction.user.id)) {
    return interaction.reply({
      components: [buildActivityDeniedUI(interaction.client)],
      flags: activityManagerReplyFlags(true),
    });
  }

  await ensureActivityMessages();
  const ui = await buildActivityManagerUI(interaction.client);

  return interaction.reply({
    components: [ui],
    flags: activityManagerReplyFlags(true),
  });
}

export async function executePrefix(message: any, _args: string[]) {
  if (!isBotDeveloper(message.author.id)) {
    return message.reply({
      components: [buildActivityDeniedUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await ensureActivityMessages();
  const ui = await buildActivityManagerUI(message.client);

  return message.reply({
    components: [ui],
    flags: MessageFlags.IsComponentsV2,
  });
}
