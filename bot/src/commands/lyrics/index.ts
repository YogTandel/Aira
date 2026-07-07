import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { isFleetMode, isManagerBot } from '@/config/botRole';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { handleFleetLyricsCommand } from '@/music/handlers/fleetButtons';
import { resolveLyricsWorkerId } from '@/music/lyrics/resolveLyricsWorker';
import { startLiveLyrics } from '@/music/lyrics/liveLyrics';
import { showCurrentLyrics } from '@/music/lyrics/currentLyrics';
import type { WorkerId } from '@/music/fleet/types';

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
        { name: 'Main Aira', value: '0' },
        { name: 'Player 1', value: '1' },
        { name: 'Player 2', value: '2' },
        { name: 'Player 3', value: '3' },
      ),
  );

export async function execute(interaction: any) {
  if (!isManagerBot() || !isFleetMode()) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Lyrics require the music fleet (manager bot).`),
    );
    return;
  }

  return handleFleetLyricsCommand(interaction);
}

function buildPrefixLyricsSource(message: any) {
  let replyMessage: any = null;

  return {
    client: message.client,
    guild: message.guild,
    user: message.author,
    member: message.member,
    token: null,
    applicationId: message.client.application?.id,
    deferred: false,
    replied: false,
    async deferReply() {
      this.deferred = true;
    },
    async reply(payload: any) {
      this.replied = true;
      replyMessage = await message.reply(payload);
      this._lyricsMessage = replyMessage;
      return replyMessage;
    },
    async editReply(payload: any) {
      if (replyMessage) {
        return replyMessage.edit(payload);
      }
      replyMessage = await message.reply(payload);
      this._lyricsMessage = replyMessage;
      this.replied = true;
      return replyMessage;
    },
    get _lyricsMessage() {
      return replyMessage;
    },
    set _lyricsMessage(value: any) {
      replyMessage = value;
    },
  };
}

export async function executePrefix(message: any, args: string[]) {
  if (!isManagerBot() || !isFleetMode()) {
    return message.reply(
      buildSimpleReply(`${icons.cross} Lyrics require the music fleet (manager bot).`),
    );
  }

  const modeArg = args.find((arg) => ['current', 'live'].includes(arg.toLowerCase()));
  const mode = modeArg?.toLowerCase() === 'live' ? 'live' : 'current';
  const playerArg = args.find((arg) => /^[0-3]$/.test(arg)) as WorkerId | undefined;

  const workerId = await resolveLyricsWorkerId(
    message.client,
    message.guild.id,
    message.member,
    playerArg ?? null,
  );

  const source = buildPrefixLyricsSource(message);

  if (mode === 'live') {
    return startLiveLyrics(source, workerId);
  }

  return showCurrentLyrics(source, workerId);
}
