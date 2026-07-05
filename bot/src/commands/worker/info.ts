import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { getWorkerId } from '@/config/botRole';
import { playerLabel } from '@/music/fleet/guildWorkers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const data = new SlashCommandBuilder()
  .setName('info')
  .setDescription('About this Aira music player bot')
  .setContexts(InteractionContextType.Guild);

export async function execute(interaction: any) {
  const workerId = getWorkerId();
  const label = workerId ? playerLabel(workerId) : 'Music Player';

  await interaction.reply(
    buildSimpleReply(
      [
        `${icons.music} **${label}**`,
        `${icons.bot} ${interaction.client.user?.tag ?? 'Aira Worker'}`,
        `${icons.info} Music fleet player — join voice and play from the main Aira panel.`,
      ].join('\n'),
      true,
    ),
  );
}
