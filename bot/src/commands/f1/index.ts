import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { F1_ALIASES } from '@/commands/f1/aliases';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { currentSeasonYear } from '@/f1/jolpicaClient';
import * as schedule from '@/commands/f1/commands/schedule';
import * as calendar from '@/commands/f1/commands/calendar';
import * as next from '@/commands/f1/commands/next';
import * as countdown from '@/commands/f1/commands/countdown';
import * as last from '@/commands/f1/commands/last';
import * as quali from '@/commands/f1/commands/quali';
import * as sprint from '@/commands/f1/commands/sprint';
import * as grid from '@/commands/f1/commands/grid';
import * as standings from '@/commands/f1/commands/standings';
import * as help from '@/commands/f1/commands/help';
import * as predOpen from '@/commands/f1/commands/prediction/open';
import * as predClose from '@/commands/f1/commands/prediction/close';
import * as predSubmit from '@/commands/f1/commands/prediction/submit';
import * as predMine from '@/commands/f1/commands/prediction/mine';
import * as predList from '@/commands/f1/commands/prediction/list';
import * as predScore from '@/commands/f1/commands/prediction/score';
import * as predLeaderboard from '@/commands/f1/commands/prediction/leaderboard';

export const aliases = [...F1_ALIASES];

const currentYear = currentSeasonYear();

export const data = new SlashCommandBuilder()
  .setName('f1')
  .setDescription('Formula 1 race info and prediction leagues')
  .setContexts(InteractionContextType.Guild, InteractionContextType.BotDM)
  .addSubcommand((sub) =>
    sub.setName('schedule').setDescription('Current GP weekend — all session times'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('calendar')
      .setDescription('Full season race calendar')
      .addIntegerOption((opt) =>
        opt
          .setName('year')
          .setDescription(`Season year (default: ${currentYear})`)
          .setRequired(false)
          .setMinValue(1950)
          .setMaxValue(currentYear),
      ),
  )
  .addSubcommand((sub) => sub.setName('next').setDescription('Quick summary of the next race'))
  .addSubcommand((sub) =>
    sub.setName('countdown').setDescription('Soonest upcoming session with countdown'),
  )
  .addSubcommand((sub) => sub.setName('last').setDescription('Last race podium and fastest lap'))
  .addSubcommand((sub) =>
    sub
      .setName('quali')
      .setDescription('Qualifying grid with Q times')
      .addIntegerOption((opt) =>
        opt.setName('round').setDescription('Round number (default: latest)').setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('sprint')
      .setDescription('Sprint race results')
      .addIntegerOption((opt) =>
        opt.setName('round').setDescription('Round number (default: latest)').setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('grid')
      .setDescription('Starting grid for a round')
      .addIntegerOption((opt) =>
        opt.setName('round').setDescription('Round number (default: latest)').setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('standings')
      .setDescription('Driver or constructor championship standings')
      .addStringOption((opt) =>
        opt
          .setName('championship')
          .setDescription('Championship type')
          .setRequired(true)
          .addChoices(
            { name: 'Driver', value: 'driver' },
            { name: 'Constructor', value: 'constructor' },
          ),
      )
      .addIntegerOption((opt) =>
        opt
          .setName('year')
          .setDescription(`Season year (default: ${currentYear})`)
          .setRequired(false)
          .setMinValue(1950)
          .setMaxValue(currentYear),
      ),
  )
  .addSubcommand((sub) => sub.setName('help').setDescription('F1 command list and credits'))
  .addSubcommandGroup((group) =>
    group
      .setName('prediction')
      .setDescription('Per-server prediction league')
      .addSubcommand((sub) =>
        sub
          .setName('open')
          .setDescription('Open predictions for the next race (admin)'),
      )
      .addSubcommand((sub) =>
        sub.setName('close').setDescription('Lock submissions before the race (admin)'),
      )
      .addSubcommand((sub) =>
        sub.setName('submit').setDescription('Submit your podium and bonus picks'),
      )
      .addSubcommand((sub) =>
        sub.setName('mine').setDescription('View your picks for the current round'),
      )
      .addSubcommand((sub) =>
        sub
          .setName('list')
          .setDescription('All submissions (hidden until close)'),
      )
      .addSubcommand((sub) =>
        sub.setName('score').setDescription('Grade picks after the race (admin)'),
      )
      .addSubcommand((sub) =>
        sub
          .setName('leaderboard')
          .setDescription('Season points ranking for this server'),
      ),
  );

export async function execute(interaction: any) {
  const group = interaction.options.getSubcommandGroup(false);
  if (group === 'prediction') {
    const sub = interaction.options.getSubcommand();
    if (sub === 'open') return predOpen.execute(interaction);
    if (sub === 'close') return predClose.execute(interaction);
    if (sub === 'submit') return predSubmit.execute(interaction);
    if (sub === 'mine') return predMine.execute(interaction);
    if (sub === 'list') return predList.execute(interaction);
    if (sub === 'score') return predScore.execute(interaction);
    if (sub === 'leaderboard') return predLeaderboard.execute(interaction);
  }

  const sub = interaction.options.getSubcommand();
  if (sub === 'schedule') return schedule.execute(interaction);
  if (sub === 'calendar') return calendar.execute(interaction);
  if (sub === 'next') return next.execute(interaction);
  if (sub === 'countdown') return countdown.execute(interaction);
  if (sub === 'last') return last.execute(interaction);
  if (sub === 'quali') return quali.execute(interaction);
  if (sub === 'sprint') return sprint.execute(interaction);
  if (sub === 'grid') return grid.execute(interaction);
  if (sub === 'standings') return standings.execute(interaction);
  if (sub === 'help') return help.execute(interaction);
}

export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase();

  if (sub === 'prediction' || sub === 'predict') {
    const action = args[1]?.toLowerCase() ?? 'submit';
    if (action === 'submit' || action === 'predict') return predSubmit.executePrefix(message);
    return message.reply(
      buildSimpleReply(`${icons.info} Use \`/f1 prediction ${action}\` for this action.`),
    );
  }

  if (!sub || sub === 'schedule') return schedule.executePrefix(message);
  if (sub === 'calendar') return calendar.executePrefix(message, args.slice(1));
  if (sub === 'next') return next.executePrefix(message);
  if (sub === 'countdown') return countdown.executePrefix(message);
  if (sub === 'last') return last.executePrefix(message);
  if (sub === 'quali') return quali.executePrefix(message, args.slice(1));
  if (sub === 'sprint') return sprint.executePrefix(message, args.slice(1));
  if (sub === 'grid') return grid.executePrefix(message, args.slice(1));
  if (sub === 'standings') return standings.executePrefix(message, args.slice(1));
  if (sub === 'help') return help.executePrefix(message);

  return message.reply(
    buildSimpleReply(`${icons.cross} Unknown subcommand. Try \`f1 help\`.`),
  );
}
