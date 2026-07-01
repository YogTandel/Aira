import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as create from '@/commands/playlist/commands/create';
import * as view from '@/commands/playlist/commands/view';
import * as play from '@/commands/playlist/commands/play';
import * as add from '@/commands/playlist/commands/add';
import * as remove from '@/commands/playlist/commands/remove';
import * as deleteCmd from '@/commands/playlist/commands/delete';
import { listUserPlaylists } from '@/music/playlists';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export const aliases = [...MUSIC_ALIASES.playlist];

export const data = new SlashCommandBuilder()
  .setName('playlist')
  .setDescription('Create and manage your personal music playlists')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) =>
    sub
      .setName('create')
      .setDescription('Create a new playlist')
      .addStringOption((opt) =>
        opt.setName('name').setDescription('Playlist name').setRequired(true).setMaxLength(32),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('view')
      .setDescription('View your playlists or tracks in one playlist')
      .addStringOption((opt) =>
        opt
          .setName('name')
          .setDescription('Playlist name (omit to list all)')
          .setRequired(false)
          .setMaxLength(32)
          .setAutocomplete(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('play')
      .setDescription('Play one of your playlists')
      .addStringOption((opt) =>
        opt
          .setName('name')
          .setDescription('Playlist name')
          .setRequired(true)
          .setMaxLength(32)
          .setAutocomplete(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add a track to a playlist')
      .addStringOption((opt) =>
        opt.setName('name').setDescription('Playlist name').setRequired(true).setMaxLength(32),
      )
      .addStringOption((opt) =>
        opt
          .setName('query')
          .setDescription('Song URL or search (uses now playing if omitted)')
          .setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove a track from a playlist by position')
      .addStringOption((opt) =>
        opt.setName('name').setDescription('Playlist name').setRequired(true).setMaxLength(32),
      )
      .addIntegerOption((opt) =>
        opt
          .setName('position')
          .setDescription('Track number from /playlist view')
          .setRequired(true)
          .setMinValue(1),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('delete')
      .setDescription('Delete a playlist')
      .addStringOption((opt) =>
        opt.setName('name').setDescription('Playlist name').setRequired(true).setMaxLength(32),
      ),
  );

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'create') return create.execute(interaction);
  if (sub === 'view') return view.execute(interaction);
  if (sub === 'play') return play.execute(interaction);
  if (sub === 'add') return add.execute(interaction);
  if (sub === 'remove') return remove.execute(interaction);
  if (sub === 'delete') return deleteCmd.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase();

  if (sub === 'create') return create.executePrefix(message, args.slice(1));
  if (sub === 'view' || sub === 'list') return view.executePrefix(message, args.slice(1));
  if (sub === 'play') return play.executePrefix(message, args.slice(1));
  if (sub === 'add') return add.executePrefix(message, args.slice(1));
  if (sub === 'remove' || sub === 'rm') return remove.executePrefix(message, args.slice(1));
  if (sub === 'delete' || sub === 'del') return deleteCmd.executePrefix(message, args.slice(1));

  return message.reply(
    buildSimpleReply(
      [
        `${icons.music} **Playlist commands**`,
        `> \`playlist create <name>\` · \`playlist view [name]\``,
        `> \`playlist play <name>\` · \`playlist add <name> [query]\``,
        `> \`playlist remove <name> <#>\` · \`playlist delete <name>\``,
      ].join('\n'),
      false,
    ),
  );
}

export async function autocomplete(interaction: any) {
  const focused = interaction.options.getFocused(true);
  const userId = interaction.user.id;
  const playlists = await listUserPlaylists(userId);

  const query = focused.value?.toLowerCase?.() ?? '';
  const matches = playlists
    .filter((playlist) => playlist.name.toLowerCase().includes(query))
    .slice(0, 25)
    .map((playlist) => ({
      name: `${playlist.name} (${playlist.trackCount})`.slice(0, 100),
      value: playlist.name.slice(0, 100),
    }));

  return interaction.respond(matches);
}
