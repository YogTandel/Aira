import {
  ActionRowBuilder,
  ContainerBuilder,
  MessageFlags,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
} from 'discord.js';

import { getSpotifyLink } from '@/music/spotify/db';
import { fetchSpotifyPlaylists } from '@/music/spotify/userApi';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const SPOTIFY_PLAYLIST_SELECT_ID = 'spotify_playlist_pick';

export async function buildPlaylistsUI(userId: string) {
  const link = await getSpotifyLink(userId);
  if (!link) return null;

  const page = await fetchSpotifyPlaylists(userId, 25, 0);
  if (!page.items.length) {
    return {
      empty: true as const,
      message: `${icons.cross} No playlists found on your Spotify account.`,
    };
  }

  const select = new StringSelectMenuBuilder()
    .setCustomId(SPOTIFY_PLAYLIST_SELECT_ID)
    .setPlaceholder('Select a playlist to play')
    .addOptions(
      page.items.slice(0, 25).map((p) => ({
        label: p.name.slice(0, 100),
        value: p.id,
        description: `${p.trackCount} track${p.trackCount === 1 ? '' : 's'}`.slice(0, 100),
      })),
    );

  const container = new ContainerBuilder()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `${icons.music} **Your Spotify playlists**`,
          `> Showing **${Math.min(page.items.length, 25)}** of **${page.total}**`,
          `> Select one to queue (up to 100 tracks).`,
        ].join('\n'),
      ),
    )
    .addActionRowComponents(new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select));

  return { empty: false as const, container };
}

export async function execute(interaction: any) {
  try {
    const ui = await buildPlaylistsUI(interaction.user.id);
    if (!ui) {
      return interaction.reply(
        buildSimpleReply(
          `${icons.cross} No Spotify account linked. Run \`/spotify link\` first.`,
          true,
        ),
      );
    }
    if (ui.empty) {
      return interaction.reply(buildSimpleReply(ui.message, true));
    }

    return interaction.reply({
      components: [ui.container],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  } catch (err) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} ${(err as Error).message}`, true),
    );
  }
}

export async function executePrefix(message: any) {
  try {
    const ui = await buildPlaylistsUI(message.author.id);
    if (!ui) {
      return message.reply(
        buildSimpleReply(
          `${icons.cross} No Spotify account linked. Run \`spotify link\` first.`,
          false,
        ),
      );
    }
    if (ui.empty) {
      return message.reply(buildSimpleReply(ui.message, false));
    }

    return message.reply({
      components: [ui.container],
      flags: MessageFlags.IsComponentsV2,
    });
  } catch (err) {
    return message.reply(buildSimpleReply(`${icons.cross} ${(err as Error).message}`, false));
  }
}
