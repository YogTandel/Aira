import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
} from 'discord.js';

import { listUserPlaylists } from '@/music/playlists';

export const PLAYLIST_BUTTON_ID = 'music:playlist';
export const PLAYLIST_SELECT_ID = 'music:playlist:select';

export function buildPlaylistButton(disabled = false) {
  return new ButtonBuilder()
    .setCustomId(PLAYLIST_BUTTON_ID)
    .setStyle(ButtonStyle.Secondary)
    .setLabel('Playlist')
    .setEmoji({ id: '1521844007724908635', name: 'playlist' })
    .setDisabled(disabled);
}

export function buildPlaylistButtonRow(disabled = false) {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(buildPlaylistButton(disabled));
}

export async function buildPlaylistSelectRow(userId: string) {
  const playlists = await listUserPlaylists(userId);

  if (!playlists.length) return null;

  const menu = new StringSelectMenuBuilder()
    .setCustomId(PLAYLIST_SELECT_ID)
    .setPlaceholder('Choose a playlist')
    .addOptions(
      playlists.slice(0, 25).map((playlist) => ({
        label: playlist.name.slice(0, 100),
        description: `${playlist.trackCount} track${playlist.trackCount === 1 ? '' : 's'}`.slice(0, 100),
        value: playlist.id,
      })),
    );

  return new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(menu);
}

export function buildPlaySuccessPayload(message: string, showPlaylistButton: boolean) {
  if (!showPlaylistButton) {
    return { content: message };
  }

  return {
    content: message,
    components: [buildPlaylistButtonRow()],
  };
}
