import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { funV2Reply, simpleFunContainer } from '@/commands/fun/ui/funV2';
import {
  missingUserReply,
  resolveUserFromPrefix,
  runDare,
  runFakeMessage,
  runHack,
  runHowdumb,
  runHowgay,
  runKill,
  runBully,
  runSlap,
  runBackshots,
  runLick,
  runMeme,
  runNitro,
  runPickup,
  runRickroll,
  runRizz,
  runSimprate,
  runTextToEmoji,
  runToken,
  runTruth,
  runWizz,
} from '@/commands/fun/handlers';

const SUBCOMMANDS = [
  'meme',
  'hack',
  'howgay',
  'howdumb',
  'simprate',
  'kill',
  'bully',
  'slap',
  'backshots',
  'lick',
  'dare',
  'truth',
  'pickup',
  'nitro',
  'token',
  'texttoemoji',
  'rickroll',
  'rizz',
  'wizz',
  'fakemessage',
  'help',
] as const;

const SUB_ALIASES: Record<string, string> = {
  pickoup: 'pickup',
};

const STANDALONE_PREFIX = SUBCOMMANDS.filter((s) => s !== 'help');

/** Prefix: `hack`, `meme`, `pickoup`, etc. — not only `fun hack` */
export const aliases = ['f', ...STANDALONE_PREFIX, ...Object.keys(SUB_ALIASES)];

function resolveSubcommand(sub: string) {
  return SUB_ALIASES[sub] ?? sub;
}

function isStandaloneFunCommand(name?: string) {
  if (!name) return false;
  const resolved = resolveSubcommand(name);
  return STANDALONE_PREFIX.includes(resolved as (typeof STANDALONE_PREFIX)[number]);
}

function buildFunHelp() {
  const lines = SUBCOMMANDS.filter((s) => s !== 'help').map((s) => `- \`${s}\``);
  return funV2Reply(
    simpleFunContainer(
      `${icons.fun} Fun Commands`,
      [`Use \`/fun <command>\`, \`<command>\`, or \`fun <command>\` with prefix.`, '', ...lines].join('\n'),
    ),
  );
}

export const data = new SlashCommandBuilder()
  .setName('fun')
  .setDescription('Fun and entertainment commands')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('meme').setDescription('Send a meme from Reddit'))
  .addSubcommand((sub) =>
    sub
      .setName('hack')
      .setDescription("Pretend to hack someone's Discord account")
      .addUserOption((opt) => opt.setName('user').setDescription('User to hack').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('howgay')
      .setDescription('Check how gay someone is (just for fun)')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('User to check').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('howdumb')
      .setDescription("Check someone's dumb rate (just for fun)")
      .addUserOption((opt) =>
        opt.setName('user').setDescription('User to check').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('simprate')
      .setDescription('Check how much of a simp someone is')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('User to check (defaults to you)').setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('kill')
      .setDescription('Kill someone (just for fun)')
      .addUserOption((opt) => opt.setName('user').setDescription('User to kill').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('bully')
      .setDescription('Bully someone (just for fun)')
      .addUserOption((opt) => opt.setName('user').setDescription('User to bully').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('slap')
      .setDescription('Slap someone (just for fun)')
      .addUserOption((opt) => opt.setName('user').setDescription('User to slap').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('backshots')
      .setDescription('Backshots someone (just for fun)')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('User to target').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('lick')
      .setDescription('Lick someone (just for fun)')
      .addUserOption((opt) => opt.setName('user').setDescription('User to lick').setRequired(true)),
  )
  .addSubcommand((sub) => sub.setName('dare').setDescription('Get a random dare challenge'))
  .addSubcommand((sub) => sub.setName('truth').setDescription('Get a random truth question'))
  .addSubcommand((sub) => sub.setName('pickup').setDescription('Get a random pickup line'))
  .addSubcommand((sub) => sub.setName('nitro').setDescription('Generate a fake nitro gift link'))
  .addSubcommand((sub) =>
    sub
      .setName('token')
      .setDescription('Generate a fake Discord token')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('User (defaults to you)').setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('texttoemoji')
      .setDescription('Convert text to emojis')
      .addStringOption((opt) =>
        opt.setName('text').setDescription('Text to convert').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('rickroll')
      .setDescription('Detect if a URL is a rickroll')
      .addStringOption((opt) =>
        opt.setName('url').setDescription('URL to check').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('rizz')
      .setDescription('Get a random rizz line')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('User to rizz up (optional)').setRequired(false),
      ),
  )
  .addSubcommand((sub) => sub.setName('wizz').setDescription('Fake server destruction command'))
  .addSubcommand((sub) =>
    sub
      .setName('fakemessage')
      .setDescription('Generate a fake Discord message card')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('User to impersonate').setRequired(true),
      )
      .addStringOption((opt) =>
        opt
          .setName('message')
          .setDescription('Message content')
          .setRequired(true)
          .setMaxLength(500),
      )
      .addStringOption((opt) =>
        opt
          .setName('theme')
          .setDescription('Card theme')
          .setRequired(false)
          .addChoices(
            { name: 'Dark', value: 'dark' },
            { name: 'Light', value: 'light' },
            { name: 'AMOLED', value: 'amoled' },
            { name: 'Midnight', value: 'midnight' },
            { name: 'Forest', value: 'forest' },
            { name: 'Ocean', value: 'ocean' },
            { name: 'Sunset', value: 'sunset' },
            { name: 'Purple', value: 'purple' },
          ),
      )
      .addStringOption((opt) =>
        opt
          .setName('timestamp')
          .setDescription('Custom timestamp')
          .setRequired(false)
          .setMaxLength(20),
      )
      .addBooleanOption((opt) =>
        opt.setName('app').setDescription('Show APP badge').setRequired(false),
      )
      .addBooleanOption((opt) =>
        opt.setName('verified').setDescription('Show verified badge').setRequired(false),
      ),
  )
  .addSubcommand((sub) => sub.setName('help').setDescription('List fun subcommands'));

async function dispatch(sub: string, source: any, isSlash: boolean, args: string[] = []) {
  switch (sub) {
    case 'help':
      return source.reply(buildFunHelp());
    case 'meme':
      return runMeme(source, isSlash);
    case 'hack': {
      const user = isSlash
        ? source.options.getUser('user', true)
        : resolveUserFromPrefix(source, args);
      if (!user) return missingUserReply(source);
      return runHack(source, user, isSlash);
    }
    case 'howgay': {
      const user = isSlash
        ? source.options.getUser('user', true)
        : resolveUserFromPrefix(source, args);
      if (!user) return missingUserReply(source);
      return runHowgay(source, user);
    }
    case 'howdumb': {
      const user = isSlash
        ? source.options.getUser('user', true)
        : resolveUserFromPrefix(source, args);
      if (!user) return missingUserReply(source);
      return runHowdumb(source, user);
    }
    case 'simprate': {
      const user = isSlash
        ? (source.options.getUser('user') ?? source.user)
        : (resolveUserFromPrefix(source, args) ?? source.author);
      return runSimprate(source, user);
    }
    case 'kill': {
      const actor = isSlash ? source.user : source.author;
      const user = isSlash
        ? source.options.getUser('user', true)
        : resolveUserFromPrefix(source, args);
      if (!user) return missingUserReply(source);
      return runKill(source, actor, user);
    }
    case 'bully': {
      const actor = isSlash ? source.user : source.author;
      const user = isSlash
        ? source.options.getUser('user', true)
        : resolveUserFromPrefix(source, args);
      if (!user) return missingUserReply(source);
      return runBully(source, actor, user);
    }
    case 'slap': {
      const actor = isSlash ? source.user : source.author;
      const user = isSlash
        ? source.options.getUser('user', true)
        : resolveUserFromPrefix(source, args);
      if (!user) return missingUserReply(source);
      return runSlap(source, actor, user);
    }
    case 'backshots': {
      const actor = isSlash ? source.user : source.author;
      const user = isSlash
        ? source.options.getUser('user', true)
        : resolveUserFromPrefix(source, args);
      if (!user) return missingUserReply(source);
      return runBackshots(source, actor, user);
    }
    case 'lick': {
      const actor = isSlash ? source.user : source.author;
      const user = isSlash
        ? source.options.getUser('user', true)
        : resolveUserFromPrefix(source, args);
      if (!user) return missingUserReply(source);
      return runLick(source, actor, user);
    }
    case 'dare':
      return runDare(source);
    case 'truth':
      return runTruth(source);
    case 'pickup':
    case 'pickoup':
      return runPickup(source);
    case 'nitro':
      return runNitro(source);
    case 'token': {
      const user = isSlash
        ? (source.options.getUser('user') ?? source.user)
        : (resolveUserFromPrefix(source, args) ?? source.author);
      return runToken(source, user);
    }
    case 'texttoemoji': {
      const text = isSlash ? source.options.getString('text', true) : args.join(' ');
      if (!text?.trim()) {
        return source.reply(buildSimpleReply(`${icons.cross} Provide text to convert.`, false));
      }
      return runTextToEmoji(source, text);
    }
    case 'rickroll': {
      const url = isSlash ? source.options.getString('url', true) : args[0];
      if (!url) {
        return source.reply(buildSimpleReply(`${icons.cross} Provide a URL.`, false));
      }
      return runRickroll(source, url, isSlash);
    }
    case 'rizz': {
      const user = isSlash
        ? (source.options.getUser('user') ?? source.user)
        : (resolveUserFromPrefix(source, args) ?? source.author);
      return runRizz(source, user, isSlash);
    }
    case 'wizz':
      return runWizz(source, isSlash);
    case 'fakemessage': {
      if (isSlash) {
        return runFakeMessage(
          source,
          {
            user: source.options.getUser('user', true),
            message: source.options.getString('message', true),
            theme: source.options.getString('theme'),
            timestamp: source.options.getString('timestamp'),
            app: source.options.getBoolean('app'),
            verified: source.options.getBoolean('verified'),
          },
          true,
        );
      }

      const user = resolveUserFromPrefix(source, args);
      if (!user) return missingUserReply(source);
      const message = args.slice(1).join(' ');
      if (!message.trim()) {
        return source.reply(
          buildSimpleReply(`${icons.cross} Usage: \`fakemessage @user message here\`.`, false),
        );
      }
      return runFakeMessage(source, { user, message }, false);
    }
    default:
      return source.reply(buildFunHelp());
  }
}

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  return dispatch(sub, interaction, true);
}

export async function executePrefix(message: any, args: string[], invokedAs?: string) {
  if (isStandaloneFunCommand(invokedAs)) {
    const sub = resolveSubcommand(invokedAs!);
    return dispatch(sub, message, false, args);
  }

  const sub = resolveSubcommand(args[0]?.toLowerCase() ?? 'help');
  return dispatch(sub, message, false, args.slice(1));
}
