import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { icons } from '@/utils/icons';
import { funV2Reply, simpleFunContainer } from '@/commands/fun/ui/funV2';
import {
  FUN_ROLEPLAY_CONFLICTS,
  ROLEPLAY_ACTIONS,
  ROLEPLAY_SUBCOMMANDS,
  type RoleplayActionKey,
} from '@/commands/roleplay/roleplayActions';
import {
  isRoleplayAction,
  resolveUserFromPrefix,
  runRoleplay,
} from '@/commands/roleplay/handlers';

const STANDALONE_PREFIX = ROLEPLAY_SUBCOMMANDS.filter((s) => !FUN_ROLEPLAY_CONFLICTS.has(s));

export const aliases = ['rp', ...STANDALONE_PREFIX];

const slashBuilder = new SlashCommandBuilder()
  .setName('roleplay')
  .setDescription('Roleplay commands with GIFs')
  .setContexts(InteractionContextType.Guild);

for (const name of ROLEPLAY_SUBCOMMANDS) {
  const config = ROLEPLAY_ACTIONS[name];
  slashBuilder.addSubcommand((sub) => {
    sub.setName(name).setDescription(config.description);
    if (config.needsTarget) {
      sub.addUserOption((opt) =>
        opt.setName('user').setDescription('The user to interact with').setRequired(true),
      );
    }
    return sub;
  });
}

export const data = slashBuilder;

function buildRoleplayHelp() {
  const target = ROLEPLAY_SUBCOMMANDS.filter((s) => ROLEPLAY_ACTIONS[s].needsTarget);
  const solo = ROLEPLAY_SUBCOMMANDS.filter((s) => !ROLEPLAY_ACTIONS[s].needsTarget);

  return funV2Reply(
    simpleFunContainer(
      `${icons.fun} Roleplay Commands`,
      [
        'Use `/roleplay <action>`, `roleplay <action>`, or standalone prefix (e.g. `hug @user`).',
        '',
        '**With someone:**',
        ...target.map((s) => `- \`${s}\``),
        '',
        '**Solo:**',
        ...solo.map((s) => `- \`${s}\``),
      ].join('\n'),
    ),
  );
}

async function dispatch(action: string, source: any, isSlash: boolean, args: string[] = []) {
  if (!isRoleplayAction(action)) {
    return source.reply(buildRoleplayHelp());
  }

  const target = isSlash
    ? (source.options.getUser('user') ?? null)
    : resolveUserFromPrefix(source, args);

  return runRoleplay(source, action, isSlash, target);
}

function isStandaloneRoleplayCommand(name?: string) {
  return !!name && STANDALONE_PREFIX.includes(name as RoleplayActionKey);
}

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  return dispatch(sub, interaction, true);
}

export async function executePrefix(message: any, args: string[], invokedAs?: string) {
  if (isStandaloneRoleplayCommand(invokedAs)) {
    return dispatch(invokedAs!, message, false, args);
  }

  const sub = args[0]?.toLowerCase();
  if (!sub) {
    return message.reply(buildRoleplayHelp());
  }

  return dispatch(sub, message, false, args.slice(1));
}
