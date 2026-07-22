import { ChannelType, InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { MUSIC_CARD_MODES, MUSIC_THEMES } from '@/music/themes';
import { MUSIC_ALIASES } from '@/commands/music/aliases';
import * as setup from '@/commands/music/commands/setup';
import * as reset from '@/commands/music/commands/reset';
import * as theme from '@/commands/music/commands/theme';
import * as help from '@/commands/music/commands/help';
import * as listbots from '@/commands/music/commands/listbots';
import * as fleetSetup from '@/commands/music/commands/fleetSetup';
import * as fleetInvite from '@/commands/music/commands/fleetInvite';
import * as lastfmHelp from '@/commands/lastfm/commands/help';
import * as lastfmLogin from '@/commands/lastfm/commands/login';
import * as lastfmUnlink from '@/commands/lastfm/commands/unlink';
import * as lastfmMe from '@/commands/lastfm/commands/me';
import * as lastfmConfig from '@/commands/lastfm/commands/config';
import { buildSimpleReply } from '@/ui/SimpleUI';

export const aliases = [...MUSIC_ALIASES.music];

const themeChoices = MUSIC_THEMES.map((value) => ({
  name: value.charAt(0).toUpperCase() + value.slice(1),
  value,
}));

const modeChoices = MUSIC_CARD_MODES.map((value) => ({
  name: value.charAt(0).toUpperCase() + value.slice(1),
  value,
}));

export const data = new SlashCommandBuilder()
  .setName('music')
  .setDescription('Music settings')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) =>
    sub
      .setName('theme')
      .setDescription('Set the server music card theme and light/dark mode')
      .addStringOption((opt) =>
        opt
          .setName('theme')
          .setDescription('Musicard theme (default: Melt)')
          .setRequired(false)
          .addChoices(...themeChoices),
      )
      .addStringOption((opt) =>
        opt
          .setName('mode')
          .setDescription('Card appearance — light or dark')
          .setRequired(false)
          .addChoices(...modeChoices),
      )
      .addBooleanOption((opt) =>
        opt
          .setName('preview')
          .setDescription('Preview only — does not save (anyone can use)')
          .setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('setup')
      .setDescription('Create the single-card #aira-music panel (admin only)')
      .addChannelOption((opt) =>
        opt
          .setName('category')
          .setDescription('Category to create the channel under (e.g. Music)')
          .setRequired(false)
          .addChannelTypes(ChannelType.GuildCategory),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('reset')
      .setDescription('Reset the existing music panel for this server (admin only)'),
  )
  .addSubcommand((sub) =>
    sub.setName('help').setDescription('Show all music commands and panel tips'),
  )
  .addSubcommand((sub) =>
    sub.setName('listbots').setDescription('List music fleet players and their status'),
  )
  .addSubcommandGroup((group) =>
    group
      .setName('fleet')
      .setDescription('Multi-player music fleet')
      .addSubcommand((sub) =>
        sub
          .setName('setup')
          .setDescription('Multi-bot fleet cards (needs Player 1–3 invited) — not the single card'),
      )
      .addSubcommand((sub) =>
        sub.setName('invite').setDescription('Get invite links for fleet worker bots (Player 1–2)'),
      ),
  )
  .addSubcommandGroup((group) =>
    group
      .setName('lastfm')
      .setDescription('Last.fm scrobbling')
      .addSubcommand((sub) => sub.setName('help').setDescription('Show Last.fm command help'))
      .addSubcommand((sub) => sub.setName('login').setDescription('Connect your Last.fm account'))
      .addSubcommand((sub) =>
        sub.setName('unlink').setDescription('Disconnect your Last.fm account'),
      )
      .addSubcommand((sub) =>
        sub.setName('me').setDescription('Show your Last.fm connection status'),
      )
      .addSubcommand((sub) =>
        sub
          .setName('config')
          .setDescription('Turn scrobbling on or off')
          .addStringOption((opt) =>
            opt
              .setName('power')
              .setDescription('Enable or disable scrobbling')
              .setRequired(true)
              .addChoices({ name: 'Power On', value: 'on' }, { name: 'Power Off', value: 'off' }),
          ),
      ),
  );

export async function execute(interaction: any) {
  const group = interaction.options.getSubcommandGroup(false);
  if (group === 'fleet') {
    const sub = interaction.options.getSubcommand();
    if (sub === 'setup') {
      return fleetSetup.execute(interaction);
    }
    if (sub === 'invite') {
      return fleetInvite.execute(interaction);
    }
  }

  if (group === 'lastfm') {
    const sub = interaction.options.getSubcommand();
    if (sub === 'help') return lastfmHelp.execute(interaction);
    if (sub === 'login') return lastfmLogin.execute(interaction);
    if (sub === 'unlink') return lastfmUnlink.execute(interaction);
    if (sub === 'me') return lastfmMe.execute(interaction);
    if (sub === 'config') return lastfmConfig.execute(interaction);
  }

  const sub = interaction.options.getSubcommand();
  if (sub === 'theme') return theme.execute(interaction);
  if (sub === 'setup') {
    const category = interaction.options.getChannel('category');
    return setup.execute(interaction, category);
  }
  if (sub === 'reset') return reset.execute(interaction);
  if (sub === 'help') return help.execute(interaction);
  if (sub === 'listbots') return listbots.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase();

  if (sub === 'fleet' && args[1]?.toLowerCase() === 'setup') {
    return fleetSetup.executePrefix(message, args.slice(2));
  }
  if (sub === 'fleet' && args[1]?.toLowerCase() === 'invite') {
    return fleetInvite.executePrefix(message, args.slice(2));
  }
  if (sub === 'theme') {
    return theme.executePrefix(message, args.slice(1));
  }

  if (sub === 'setup') {
    return setup.executePrefix(message, args.slice(1));
  }

  if (sub === 'reset') {
    return reset.executePrefix(message, args.slice(1));
  }

  if (sub === 'help') {
    return help.executePrefix(message);
  }

  if (sub === 'listbots') {
    return listbots.executePrefix(message);
  }

  return message.reply(
    buildSimpleReply(
      'Use `music help`, `music setup [category]`, `music fleet setup`, `music fleet invite`, `music reset`, `music theme <melt|bloom|...> [light|dark] [preview]`, or `lastfm`/`fm` for Last.fm scrobbling.',
      false,
    ),
  );
}
