import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  StringSelectMenuOptionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { safeDiscordMediaUrl } from '@/music/albumArt';
import { musicIcons } from '@/music/musicIcons';
import { getPlayerControlState } from '@/music/playerControls';
import { getDisplayLengthMs, getEnrichedTrackInfo } from '@/music/spotifyApi';
import { formatDurationLabel } from '@/music/utils';
import { icons } from '@/utils/icons';

export const NP_TRACK_SELECT_ID = 'music:np:track';

/** Soft pink-purple accent (Cloudy-style now playing). */
const NP_ACCENT = 0xf5a9ff;

function clampLabel(text: string, max: number) {
  const trimmed = text.trim() || 'Unknown';
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

function requesterLabel(track: any) {
  const requester = track?.info?.requester ?? track?.requester;
  if (!requester) return 'Unknown';
  return (
    requester.globalName ||
    requester.displayName ||
    requester.username ||
    requester.tag ||
    (requester.id ? `<@${requester.id}>` : 'Unknown')
  );
}

function emojiBtn(
  customId: string,
  icon: { id: string; name: string },
  label: string,
  style = ButtonStyle.Secondary,
) {
  return new ButtonBuilder()
    .setCustomId(customId)
    .setStyle(style)
    .setLabel(label)
    .setEmoji({ id: icon.id, name: icon.name });
}

function buildControlRow(player: any) {
  const state = getPlayerControlState(player);
  const loopStyle =
    state.loop === 'none'
      ? ButtonStyle.Secondary
      : state.loop === 'track'
        ? ButtonStyle.Primary
        : ButtonStyle.Success;

  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    emojiBtn(
      state.paused ? 'music:resume' : 'music:pause',
      musicIcons.pause,
      state.paused ? 'Resume' : 'Pause',
    ),
    emojiBtn('music:skip', musicIcons.next, 'Skip'),
    emojiBtn('music:stop', musicIcons.stop, 'Stop'),
    emojiBtn('music:loop', musicIcons.loop, 'Loop', loopStyle),
    emojiBtn('music:favorite', musicIcons.favorite, 'Like'),
  );
}

function buildTrackSelect(player: any) {
  const current = player.current;
  const queue = Array.isArray(player.queue) ? [...player.queue] : [];
  const options: StringSelectMenuOptionBuilder[] = [];

  const currentInfo = getEnrichedTrackInfo(current);
  options.push(
    new StringSelectMenuOptionBuilder()
      .setLabel(clampLabel(String(currentInfo.title ?? 'Unknown'), 100))
      .setDescription(clampLabel(`By ${currentInfo.author ?? 'Unknown'}`, 100))
      .setValue('0')
      .setEmoji({ id: musicIcons.queue.id, name: musicIcons.queue.name })
      .setDefault(true),
  );

  for (let i = 0; i < queue.length && options.length < 25; i++) {
    const info = getEnrichedTrackInfo(queue[i]);
    options.push(
      new StringSelectMenuOptionBuilder()
        .setLabel(clampLabel(String(info.title ?? 'Unknown'), 100))
        .setDescription(clampLabel(`By ${info.author ?? 'Unknown'}`, 100))
        .setValue(String(i + 1))
        .setEmoji({ id: musicIcons.queue.id, name: musicIcons.queue.name }),
    );
  }

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(NP_TRACK_SELECT_ID)
      .setPlaceholder('Queue - Select a track to play')
      .setMinValues(1)
      .setMaxValues(1)
      .addOptions(options),
  );
}

/**
 * Cloudy-style Components V2 now-playing panel for `/nowplaying`.
 * Container (header + art + stats + queue select) + control button row.
 */
export function buildNowPlayingCommandPayload(player: any) {
  const track = player?.current;
  if (!track) return null;

  const info = getEnrichedTrackInfo(track);
  const uri = info.uri || track.info?.uri || '';
  const title = String(info.title ?? 'Unknown Track');
  const artist = String(info.author ?? 'Unknown Artist');
  const duration = formatDurationLabel(getDisplayLengthMs(track));
  const art = safeDiscordMediaUrl(info.thumbnail);
  const state = getPlayerControlState(player);
  const queued = Array.isArray(player.queue) ? player.queue.length : 0;
  const autoplayLabel = state.isAutoplay ? 'Autoplay' : 'No Autoplay';

  const titleLine = uri ? `**[${title}](${uri})**` : `**${title}**`;

  const container = new ContainerBuilder()
    .setAccentColor(NP_ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`### ${icons.music} Now Playing`),
          new TextDisplayBuilder().setContent(
            `${titleLine}\n-# ${icons.user} ${artist}  •  ${icons.time} \`${duration}\``,
          ),
          new TextDisplayBuilder().setContent(
            `-# ${icons.users} Requested by ${requesterLabel(track)}`,
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(art)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `-# ${icons.music} ${queued} song${queued === 1 ? '' : 's'} in queue  •  ${icons.voice} Volume: ${state.volume}%  •  ${state.isAutoplay ? icons.autoplay : icons.cross} ${autoplayLabel}`,
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(buildTrackSelect(player));

  return {
    components: [container, buildControlRow(player)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  };
}
