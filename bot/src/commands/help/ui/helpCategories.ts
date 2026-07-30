import { icons } from '@/utils/icons';

export const HELP_CATEGORY_LINES = [
  `${icons.antinuke} **: Security**`,
  `${icons.automod} **: Automod**`,
  `${icons.mod} **: Moderation**`,
  `${icons.paintbrush} **: Customize**`,
  `${icons.utility} **: Utility**`,
  `${icons.others} **: Others**`,
  `${icons.economy} **: Economy**`,
  `${icons.np} **: No Prefix**`,
  `${icons.voice} **: Voice**`,
  `${icons.role} **: Custom Roles**`,
  `${icons.greet} **: Greeting**`,
  `${icons.feedback} **: Feedback**`,
  `${icons.music} **: Music**`,
  `${icons.music} **: Spotify**`,
  `${icons.F1} **: F1**`,
  `${icons.vcroleemoji} **: Temp Voice**`,
  `${icons.ticket} **: Ticket**`,
  `${icons.logs} **: Logger**`,
  `${icons.fun} **: Fun**`,
  `${icons.Games} **: Games**`,
  `${icons.paintbrush} **: Image**`,
  `${icons.youtube} **: YouTube**`,
  `${icons.twitch} **: Twitch**`,
  `${icons.kick} **: Kick**`,
  `${icons.x} **: X**`,
  `${icons.instagram} **: Instagram**`,
  `${icons.youtube} **: Social**`,
  `${icons.rank} **: Rank**`,
  `${icons.user} **: Profile**`,
  `${icons.minecraft} **: Minecraft**`,
  `${icons.valorant} **: Valorant**`,
] as const;

export const HELP_SELECT_OPTIONS = [
  {
    label: 'Home',
    value: 'home',
    description: 'Go back to main help page',
    emoji: { id: '1496478229043875912', name: 'home' },
  },
  {
    label: 'Security',
    value: 'security',
    description: 'Show all Security commands',
    emoji: { id: '1496507959109484574', name: 'antinuke' },
  },
  {
    label: 'Automod',
    value: 'automod',
    description: 'Show all Automod commands',
    emoji: { id: '1496465364270448721', name: 'automod' },
  },
  {
    label: 'Moderation',
    value: 'moderation',
    description: 'Show all Moderation commands',
    emoji: { id: '1496508981546582056', name: 'mod' },
  },
  {
    label: 'Customize',
    value: 'customize',
    description: 'Show all Customize commands',
    emoji: { id: '1496508015757758617', name: 'customize' },
  },
  {
    label: 'Utility',
    value: 'utility',
    description: 'Show all Utility commands',
    emoji: { id: '1496508597381628115', name: 'utility' },
  },
  {
    label: 'Feedback',
    value: 'feedback',
    description: 'Show all Feedback system commands',
    emoji: { id: '1496537539886973048', name: 'feedback' },
  },
  {
    label: 'Music',
    value: 'music',
    description: 'Show all Music commands',
    emoji: { id: '1496513592571199558', name: 'music' },
  },
  {
    label: 'Spotify',
    value: 'spotify',
    description: 'Link Spotify and play your library',
    emoji: { id: '1496513592571199558', name: 'music' },
  },
  {
    label: 'F1',
    value: 'f1',
    description: 'Show all F1 commands',
    emoji: { id: '1498679824171008118', name: 'F1' },
  },
  {
    label: 'Temp Voice',
    value: 'temp_voice',
    description: 'Show all Temp Voice commands',
    emoji: { id: '1496515107218395197', name: 'temp_voice' },
  },
  {
    label: 'Ticket',
    value: 'ticket',
    description: 'Show all Ticket commands',
    emoji: { id: '1496520100600221738', name: 'ticket' },
  },
  {
    label: 'Logger',
    value: 'logger',
    description: 'Show all Logger commands',
    emoji: { id: '1496531699197284492', name: 'logger' },
  },
  {
    label: 'Others',
    value: 'others',
    description: 'Show giveaways and community events',
    emoji: { id: '1496509468651950211', name: 'others' },
  },
  {
    label: 'Economy',
    value: 'economy',
    description: 'Show all Economy commands',
    emoji: { id: '1529052051978326057', name: 'economy' },
  },
  {
    label: 'No Prefix',
    value: 'np',
    description: 'Show all No Prefix commands',
    emoji: { id: '1496507931779268688', name: 'np' },
  },
  {
    label: 'Voice',
    value: 'voice',
    description: 'Show all Voice commands',
    emoji: { id: '1496509907816677426', name: 'voice' },
  },
  {
    label: 'Custom Roles',
    value: 'custom_roles',
    description: 'Show all Roles commands',
    emoji: { id: '1496511049103310968', name: 'custom_roles' },
  },
  {
    label: 'Greeting',
    value: 'greeting',
    description: 'Show all Greeting and event system commands',
    emoji: { id: '1496512938079424643', name: 'greeting' },
  },
  {
    label: 'Fun',
    value: 'fun',
    description: 'Show all Fun commands',
    emoji: { id: '1496531716272029898', name: 'fun' },
  },
  {
    label: 'Games',
    value: 'games',
    description: 'Show all Games commands',
    emoji: { id: '1526529127312658492', name: 'Games' },
  },
  {
    label: 'Image',
    value: 'image',
    description: 'Show all Image editing commands',
    emoji: { id: '1496508015757758617', name: 'customize' },
  },
  {
    label: 'YouTube',
    value: 'youtube',
    description: 'Show all YouTube integration commands',
    emoji: { id: '1496479436156047553', name: 'youtube' },
  },
  {
    label: 'Twitch',
    value: 'twitch',
    description: 'Show all Twitch integration commands',
    emoji: { id: '1496480336131915837', name: 'twitch' },
  },
  {
    label: 'Kick',
    value: 'kick',
    description: 'Show all Kick integration commands',
    emoji: { id: '1524417865149583490', name: 'kick' },
  },
  {
    label: 'X',
    value: 'x',
    description: 'Show all X integration commands',
    emoji: { id: '1524417778533273763', name: 'X_' },
  },
  {
    label: 'Instagram',
    value: 'instagram',
    description: 'Show all Instagram integration commands',
    emoji: { id: '1524418713149898823', name: 'instagram' },
  },
  {
    label: 'Social',
    value: 'social',
    description: 'All social embed & notification commands',
    emoji: { id: '1496479436156047553', name: 'youtube' },
  },
  {
    label: 'Rank',
    value: 'rank',
    description: 'Show all Rank system commands',
    emoji: { id: '1496532132779262123', name: 'rank' },
  },
  {
    label: 'Profile',
    value: 'profile',
    description: 'Show all Profile commands',
    emoji: { id: '1496478219451371600', name: 'user' },
  },
  {
    label: 'Minecraft',
    value: 'minecraft',
    description: 'Show all Minecraft commands',
    emoji: { id: '1496533988511059999', name: 'minecraft' },
  },
  {
    label: 'Valorant',
    value: 'valorant',
    description: 'Show all Valorant commands',
    emoji: { id: '1496533985688420552', name: 'valorant' },
  },
] as const;

function splitInHalf<T>(items: readonly T[]): [T[], T[]] {
  const mid = Math.ceil(items.length / 2);
  return [items.slice(0, mid) as T[], items.slice(mid) as T[]];
}

export function buildCategoryGridText() {
  const [left, right] = splitInHalf(HELP_CATEGORY_LINES);
  const max = Math.max(left.length, right.length);
  const rows: string[] = [];

  for (let i = 0; i < max; i++) {
    const l = left[i];
    const r = right[i];
    if (l && r) rows.push(`${l}  ·  ${r}`);
    else if (l) rows.push(l);
    else if (r) rows.push(r);
  }

  return rows.join('\n');
}

export function buildHelpSelectMenuRows() {
  const [rowA, rowB] = splitInHalf(HELP_SELECT_OPTIONS);

  return [
    {
      customId: 'help_category',
      placeholder: 'Categories (1/2)',
      options: rowA,
    },
    {
      customId: 'help_category_b',
      placeholder: 'Categories (2/2)',
      options: rowB,
    },
  ] as const;
}
