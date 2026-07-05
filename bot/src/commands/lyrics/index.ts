import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { isFleetMode, isManagerBot } from '@/config/botRole';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { handleFleetLyricsCommand } from '@/music/handlers/fleetButtons';

export const data = new SlashCommandBuilder()
  .setName('lyrics')
  .setDescription('View lyrics for the current track (fleet players)')
  .setContexts(InteractionContextType.Guild)
  .addStringOption((opt) =>
    opt
      .setName('mode')
      .setDescription('Current or live synced lyrics')
      .setRequired(true)
      .addChoices(
        { name: 'Current', value: 'current' },
        { name: 'Live', value: 'live' },
      ),
  )
  .addStringOption((opt) =>
    opt
      .setName('player')
      .setDescription('Fleet player slot (default: your voice channel player)')
      .setRequired(false)
      .addChoices(
        { name: 'Player 1', value: '1' },
        { name: 'Player 2', value: '2' },
        { name: 'Player 3', value: '3' },
      ),
  );

export async function execute(interaction: any) {
  if (!isManagerBot() || !isFleetMode()) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Lyrics require the music fleet (manager bot).`, true),
    );
    return;
  }

  return handleFleetLyricsCommand(interaction);
}
