import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import {
  applyMusicFilter,
  getFilterLabel,
  getPlayerControlState,
  type MusicFilterId,
} from '@/music/playerControls';
import { mirrorPlayingViews } from '@/music/panel';
import { buildNowPlayingControlsOnly } from '@/commands/music/ui/buildNowPlayingUI';
import {
  ackMusicSlash,
  isMusicSlash,
  respondMusic,
} from '@/music/slashRespond';
import {
  assertPlayer,
  assertSameVoice,
  assertVoice,
} from '@/music/utils';

export async function run(source: any, filterId: MusicFilterId) {
  const member = source.member ?? source.guild?.members?.cache?.get(source.user?.id ?? source.author?.id);
  const guildId = source.guild.id;
  const client = source.client;
  const isSlash = isMusicSlash(source);

  const voice = assertVoice(member);
  if (!voice.ok) return isSlash ? respondMusic(source, voice.error) : source.reply(voice.error);

  const playerResult = assertPlayer(client, guildId, true);
  if (!playerResult.ok) {
    return isSlash ? respondMusic(source, playerResult.error) : source.reply(playerResult.error);
  }

  const same = assertSameVoice(member, playerResult.player, true);
  if (!same.ok) return isSlash ? respondMusic(source, same.error) : source.reply(same.error);

  if (isSlash) {
    await ackMusicSlash(source);
  }

  const player = playerResult.player;
  await applyMusicFilter(player, filterId);

  if (player.message) {
    await player.message
      .edit(
        buildNowPlayingControlsOnly(
          { kind: 'active', state: getPlayerControlState(player) },
          player,
        ),
      )
      .catch(() => null);
    await mirrorPlayingViews(client, player, player.message);
  }

  const label = getFilterLabel(filterId === 'none' ? null : filterId);
  const reply = buildSimpleReply(`${icons.music} Audio filter set to **${label}**.`, true);

  return respondMusic(source, reply);
}

export async function execute(interaction: any) {
  const filterId = interaction.options.getString('effect', true) as MusicFilterId;
  return run(interaction, filterId);
}

export async function executePrefix(message: any, args: string[]) {
  const raw = args[0]?.toLowerCase();
  const map: Record<string, MusicFilterId> = {
    none: 'none',
    off: 'none',
    bassboost: 'bassboost',
    bass: 'bassboost',
    nightcore: 'nightcore',
    vaporwave: 'vaporwave',
    '8d': '8d',
    karaoke: 'karaoke',
    slowmode: 'slowmode',
    slow: 'slowmode',
  };

  const filterId = map[raw];
  if (!filterId) {
    return message.reply(
      buildSimpleReply(
        'Use `filter <none|bassboost|nightcore|vaporwave|8d|karaoke|slowmode>`.',
        false,
      ),
    );
  }

  return run(message, filterId);
}
