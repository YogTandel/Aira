import { ButtonStyle, type User } from 'discord.js';

export type RoleplayActionKey =
  | 'hug'
  | 'kiss'
  | 'lick'
  | 'pat'
  | 'slap'
  | 'tickle'
  | 'poke'
  | 'deathstare'
  | 'kill'
  | 'dance'
  | 'cry'
  | 'laugh'
  | 'smile'
  | 'blush'
  | 'wink'
  | 'thumbsup'
  | 'clap'
  | 'bow'
  | 'salute'
  | 'facepalm'
  | 'shrug'
  | 'sleep'
  | 'eat'
  | 'run';

export type RoleplayActionConfig = {
  description: string;
  title: string;
  nekoAction: string | null;
  giphySearch: string;
  needsTarget: boolean;
  message: (actor: User, target?: User) => string;
  buttonLabel?: string;
  buttonStyle?: ButtonStyle;
};

export const ROLEPLAY_ACTIONS: Record<RoleplayActionKey, RoleplayActionConfig> = {
  hug: {
    description: 'Give someone a warm hug',
    title: 'Hug Time',
    nekoAction: 'hug',
    giphySearch: 'anime hug',
    needsTarget: true,
    message: (a, t) => `**${a.username}** gives **${t!.username}** a warm hug`,
    buttonLabel: 'Hug Back',
    buttonStyle: ButtonStyle.Primary,
  },
  kiss: {
    description: 'Kiss someone',
    title: 'Kiss',
    nekoAction: 'kiss',
    giphySearch: 'anime kiss',
    needsTarget: true,
    message: (a, t) => `**${a.username}** kisses **${t!.username}**`,
    buttonLabel: 'Kiss Back',
    buttonStyle: ButtonStyle.Danger,
  },
  lick: {
    description: 'Lick someone',
    title: 'Lick',
    nekoAction: null,
    giphySearch: 'anime lick',
    needsTarget: true,
    message: (a, t) => `**${a.username}** licks **${t!.username}**`,
    buttonLabel: 'Lick Back',
    buttonStyle: ButtonStyle.Primary,
  },
  pat: {
    description: 'Pat someone',
    title: 'Pat Pat',
    nekoAction: 'pat',
    giphySearch: 'anime pat head',
    needsTarget: true,
    message: (a, t) => `**${a.username}** pats **${t!.username}** on the head`,
    buttonLabel: 'Pat Back',
    buttonStyle: ButtonStyle.Primary,
  },
  slap: {
    description: 'Slap someone',
    title: 'Slap',
    nekoAction: 'slap',
    giphySearch: 'anime slap',
    needsTarget: true,
    message: (a, t) => `**${a.username}** slaps **${t!.username}**`,
    buttonLabel: 'Slap Back',
    buttonStyle: ButtonStyle.Danger,
  },
  tickle: {
    description: 'Tickle someone',
    title: 'Tickle Attack',
    nekoAction: 'tickle',
    giphySearch: 'anime tickle',
    needsTarget: true,
    message: (a, t) => `**${a.username}** tickles **${t!.username}**`,
    buttonLabel: 'Tickle Back',
    buttonStyle: ButtonStyle.Primary,
  },
  poke: {
    description: 'Poke someone',
    title: 'Poke',
    nekoAction: 'poke',
    giphySearch: 'anime poke',
    needsTarget: true,
    message: (a, t) => `**${a.username}** pokes **${t!.username}**`,
    buttonLabel: 'Poke Back',
    buttonStyle: ButtonStyle.Primary,
  },
  deathstare: {
    description: 'Give someone a death stare',
    title: 'Death Stare',
    nekoAction: 'deathstare',
    giphySearch: 'anime death stare',
    needsTarget: true,
    message: (a, t) => `**${a.username}** gives **${t!.username}** a deadly stare`,
    buttonLabel: 'Stare Back',
    buttonStyle: ButtonStyle.Danger,
  },
  kill: {
    description: 'Kill someone',
    title: 'Kill Action',
    nekoAction: null,
    giphySearch: 'anime kill',
    needsTarget: true,
    message: (a, t) => `**${a.username}** eliminates **${t!.username}**`,
    buttonLabel: 'Fight Back',
    buttonStyle: ButtonStyle.Danger,
  },
  dance: {
    description: 'Dance!',
    title: 'Dance Time',
    nekoAction: 'dance',
    giphySearch: 'anime dance',
    needsTarget: false,
    message: (a) => `**${a.username}** is dancing!`,
  },
  cry: {
    description: 'Cry',
    title: 'Crying',
    nekoAction: 'cry',
    giphySearch: 'anime cry',
    needsTarget: false,
    message: (a) => `**${a.username}** is crying!`,
  },
  laugh: {
    description: 'Laugh out loud',
    title: 'Laughing',
    nekoAction: 'laugh',
    giphySearch: 'anime laugh',
    needsTarget: false,
    message: (a) => `**${a.username}** is laughing!`,
  },
  smile: {
    description: 'Smile',
    title: 'Smiling',
    nekoAction: 'smile',
    giphySearch: 'anime smile',
    needsTarget: false,
    message: (a) => `**${a.username}** is smiling!`,
  },
  blush: {
    description: 'Blush',
    title: 'Blushing',
    nekoAction: 'blush',
    giphySearch: 'anime blush',
    needsTarget: false,
    message: (a) => `**${a.username}** is blushing!`,
  },
  wink: {
    description: 'Wink',
    title: 'Wink',
    nekoAction: 'wink',
    giphySearch: 'anime wink',
    needsTarget: false,
    message: (a) => `**${a.username}** winks!`,
  },
  thumbsup: {
    description: 'Give a thumbs up',
    title: 'Thumbs Up',
    nekoAction: 'thumbsup',
    giphySearch: 'anime thumbs up',
    needsTarget: false,
    message: (a) => `**${a.username}** gives a thumbs up!`,
  },
  clap: {
    description: 'Clap',
    title: 'Clapping',
    nekoAction: null,
    giphySearch: 'anime clap',
    needsTarget: false,
    message: (a) => `**${a.username}** is clapping!`,
  },
  bow: {
    description: 'Take a bow',
    title: 'Taking a Bow',
    nekoAction: null,
    giphySearch: 'anime bow',
    needsTarget: false,
    message: (a) => `**${a.username}** takes a respectful bow!`,
  },
  salute: {
    description: 'Salute',
    title: 'Salute',
    nekoAction: null,
    giphySearch: 'anime salute',
    needsTarget: false,
    message: (a) => `**${a.username}** salutes!`,
  },
  facepalm: {
    description: 'Facepalm',
    title: 'Facepalm',
    nekoAction: 'facepalm',
    giphySearch: 'anime facepalm',
    needsTarget: false,
    message: (a) => `**${a.username}** facepalms!`,
  },
  shrug: {
    description: 'Shrug',
    title: 'Shrug',
    nekoAction: 'shrug',
    giphySearch: 'anime shrug',
    needsTarget: false,
    message: (a) => `**${a.username}** shrugs!`,
  },
  sleep: {
    description: 'Go to sleep',
    title: 'Sleepy Time',
    nekoAction: 'sleep',
    giphySearch: 'anime sleep',
    needsTarget: false,
    message: (a) => `**${a.username}** falls asleep!`,
  },
  eat: {
    description: 'Eat something',
    title: 'Nom Nom',
    nekoAction: 'eat',
    giphySearch: 'anime eat',
    needsTarget: false,
    message: (a) => `**${a.username}** is eating!`,
  },
  run: {
    description: 'Run away',
    title: 'Running Away',
    nekoAction: 'run',
    giphySearch: 'anime run',
    needsTarget: false,
    message: (a) => `**${a.username}** runs away!`,
  },
};

export const ROLEPLAY_SUBCOMMANDS = Object.keys(ROLEPLAY_ACTIONS) as RoleplayActionKey[];

/** Already registered as standalone fun prefix commands */
export const FUN_ROLEPLAY_CONFLICTS = new Set(['kill', 'lick']);
