import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import * as help from '@/commands/spotify/commands/help';
import * as link from '@/commands/spotify/commands/link';
import * as unlink from '@/commands/spotify/commands/unlink';
import * as me from '@/commands/spotify/commands/me';
import * as playlists from '@/commands/spotify/commands/playlists';
import * as playlist from '@/commands/spotify/commands/playlist';
import * as liked from '@/commands/spotify/commands/liked';
import * as recent from '@/commands/spotify/commands/recent';
import { buildSpotifyPrefixHelp } from '@/commands/spotify/commands/help';

export const aliases = ['spfy'];

export const data = new SlashCommandBuilder()
  .setName('spotify')
  .setDescription('Link Spotify and play your playlists, liked songs, and recent tracks')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show Spotify command help'))
  .addSubcommand((sub) => sub.setName('link').setDescription('Connect your Spotify account'))
  .addSubcommand((sub) => sub.setName('unlink').setDescription('Disconnect your Spotify account'))
  .addSubcommand((sub) => sub.setName('me').setDescription('Show your linked Spotify profile'))
  .addSubcommand((sub) =>
    sub.setName('playlists').setDescription('Browse and play your Spotify playlists'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('playlist')
      .setDescription('Play a Spotify playlist by name')
      .addStringOption((opt) =>
        opt
          .setName('name')
          .setDescription('Playlist name')
          .setRequired(true)
          .setAutocomplete(true),
      ),
  )
  .addSubcommand((sub) =>
    sub.setName('liked').setDescription('Queue your Liked Songs (up to 100)'),
  )
  .addSubcommand((sub) =>
    sub.setName('recent').setDescription('Queue recently played tracks (up to 50)'),
  );

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'help') return help.execute(interaction);
  if (sub === 'link') return link.execute(interaction);
  if (sub === 'unlink') return unlink.execute(interaction);
  if (sub === 'me') return me.execute(interaction);
  if (sub === 'playlists') return playlists.execute(interaction);
  if (sub === 'playlist') return playlist.execute(interaction);
  if (sub === 'liked') return liked.execute(interaction);
  if (sub === 'recent') return recent.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase();
  if (!sub || sub === 'help') return help.executePrefix(message);
  if (sub === 'link') return link.executePrefix(message);
  if (sub === 'unlink') return unlink.executePrefix(message);
  if (sub === 'me') return me.executePrefix(message);
  if (sub === 'playlists' || sub === 'pls') return playlists.executePrefix(message);
  if (sub === 'playlist' || sub === 'pl') return playlist.executePrefix(message, args.slice(1));
  if (sub === 'liked' || sub === 'likes') return liked.executePrefix(message);
  if (sub === 'recent' || sub === 'recents') return recent.executePrefix(message);
  return message.reply(buildSpotifyPrefixHelp());
}

export async function autocomplete(interaction: any) {
  return playlist.autocompletePlaylists(interaction);
}
