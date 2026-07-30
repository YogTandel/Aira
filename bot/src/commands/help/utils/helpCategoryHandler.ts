import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { icons } from '@/utils/icons';
import { getBotAvatar } from '@/utils/getBotProfile';
import { SUPPORT_SERVER_URL, WEBSITE_URL } from '@/commands/utility/invite/utils/links';
import { buildHelpSelectMenuRows } from '@/commands/help/ui/helpCategories';

/**
 * Map of category values (from the help dropdown) to their display names.
 */
const CATEGORY_LABELS: Record<string, string> = {
  home: 'Home',
  security: 'Security',
  automod: 'Automod',
  moderation: 'Moderation',
  customize: 'Customize',
  utility: 'Utility',
  np: 'No Prefix',
  voice: 'Voice',
  custom_roles: 'Custom Roles',
  greeting: 'Greeting',
  feedback: 'Feedback',
  music: 'Music',
  spotify: 'Spotify',
  f1: 'F1',
  temp_voice: 'Temp Voice',
  ticket: 'Ticket',
  logger: 'Logger',
  others: 'Others',
  economy: 'Economy',
  fun: 'Fun',
  games: 'Games',
  image: 'Image',
  youtube: 'YouTube',
  twitch: 'Twitch',
  kick: 'Kick',
  x: 'X',
  instagram: 'Instagram',
  social: 'Social',
  rank: 'Rank',
  profile: 'Profile',
  minecraft: 'Minecraft',
  valorant: 'Valorant',
};

const CATEGORY_ICONS: Record<string, string> = {
  home: icons.helphome,
  security: icons.antinuke,
  automod: icons.automod,
  moderation: icons.mod,
  customize: icons.paintbrush,
  utility: icons.utility,
  np: icons.np,
  voice: icons.voice,
  custom_roles: icons.role,
  greeting: icons.greet,
  feedback: icons.feedback,
  music: icons.music,
  spotify: icons.music,
  f1: icons.F1,
  temp_voice: icons.vcroleemoji,
  ticket: icons.ticket,
  logger: icons.logs,
  others: icons.others,
  economy: icons.economy,
  fun: icons.fun,
  games: icons.Games,
  image: icons.paintbrush,
  youtube: icons.youtube,
  twitch: icons.twitch,
  kick: icons.kick,
  x: icons.x,
  instagram: icons.instagram,
  social: icons.youtube,
  rank: icons.rank,
  profile: icons.user,
  minecraft: icons.minecraft,
  valorant: icons.valorant,
};

/**
 * Map category values to command names that belong to that category.
 * These are matched against loaded command names (cmd.data.name).
 */
const CATEGORY_COMMANDS: Record<string, string[]> = {
  security: ['antinuke', 'extraowner', 'jail', 'whitelist', 'security', 'scam', 'honeypot', 'curfew', 'punishpub'],
  automod: ['automod'],
  moderation: [
    'ban',
    'unban',
    'kick',
    'clear',
    'purge',
    'hide',
    'unhide',
    'lock',
    'unlock',
    'move',
    'moveme',
    'mutetext',
    'unmutetext',
    'mutevoice',
    'unmutevoice',
    'nick',
    'timeout',
    'untimeout',
    'nuke',
    'prefix',
    'prison',
    'role',
    'rolelist',
    'roleinfo',
    'snipe',
    'steal',
    'temprole',
    'vckick',
    'warn',
    'moderation',
  ],
  customize: ['customize'],
  utility: [
    'help',
    'ping',
    'stats',
    'afk',
    'schedule',
    'avatar',
    'banner',
    'invite',
    'invites',
    'counter',
    'membercount',
    'serveravatar',
    'serverbanner',
    'serverinfo',
    'userinfo',
    'system',
  ],
  np: ['np', 'npstats'],
  voice: [],
  custom_roles: ['rolereaction', 'rolebutton', 'roleselect', 'autorole'],
  greeting: ['greet', 'farewell'],
  feedback: ['suggest', 'setsuggest', 'report'],
  music: [
    'play',
    'pause',
    'resume',
    'skip',
    'stop',
    'queue',
    'clearqueue',
    'nowplaying',
    'volume',
    'loop',
    'autoplay',
    'join',
    'leave',
    'filter',
    '247',
    'playlist',
    'music',
    'spotify',
    'lastfm',
    'lyrics',
  ],
  spotify: ['spotify'],
  f1: ['f1'],
  temp_voice: ['tempvoice'],
  ticket: ['ticket'],
  logger: ['logsetup'],
  others: ['giveaway'],
  economy: ['economy'],
  fun: ['fun', 'roleplay'],
  games: ['game'],
  image: ['image'],
  youtube: ['social', 'socialembed'],
  twitch: ['social', 'socialembed'],
  kick: ['social', 'socialembed'],
  x: ['social', 'socialembed'],
  instagram: ['social', 'socialembed'],
  social: ['social', 'socialembed'],
  rank: ['rank'],
  profile: ['profile'],
  minecraft: [],
  valorant: [],
};

/**
 * Build a category command list UI.
 */
export function buildCategoryCommandListUI(
  client: any,
  commands: any,
  category: string,
  prefix: string,
  profile?: any,
) {
  const commandNames = CATEGORY_COMMANDS[category] ?? [];
  const avatar = getBotAvatar(client, profile);
  const label = CATEGORY_LABELS[category] ?? category;

  // Build the command list
  const lines: string[] = [];

  if (commandNames.length === 0) {
    lines.push(`**${label}**`, ``, `> No commands available in this category yet.`);
  } else {
    const icon = CATEGORY_ICONS[category] ?? '';
    lines.push(`${icon} **: ${label}**`, ``);

    for (const name of commandNames) {
      const cmd = commands.get(name);
      if (cmd?.data?.description) {
        if (cmd.data.description.length > 80) {
          lines.push(`> \`${prefix}${name}\` — ${cmd.data.description.slice(0, 80)}…`);
        } else {
          lines.push(`> \`${prefix}${name}\` — ${cmd.data.description}`);
        }
      } else if (cmd) {
        lines.push(`> \`${prefix}${name}\``);
      }
      // Skip if command not loaded
    }

    // Count loaded vs total
    const loaded = commandNames.filter((n) => commands.has(n)).length;
    lines.push(``, `-# Showing ${loaded}/${commandNames.length} commands in this category`);
  }

  // Build select menus (split across two rows)
  const selectRows = buildHelpSelectMenuRows();

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );

  for (const row of selectRows) {
    container.addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(row.customId)
          .setPlaceholder(row.placeholder)
          .addOptions([...row.options]),
      ),
    );
  }

  container.addActionRowComponents(
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('help_search_command')
        .setLabel('Find Command')
        .setEmoji({ id: '1494745209483956335', name: 'search' })
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId('help_search_module')
        .setLabel('Find Module')
        .setEmoji({ id: '1494745209483956335', name: 'search' })
        .setStyle(ButtonStyle.Secondary),
      new ButtonBuilder()
        .setCustomId('help_close')
        .setStyle(ButtonStyle.Danger)
        .setEmoji({ id: '1494743902220189706', name: 'delete' }),
    ),
  );

  const outsideRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel('Invite Me')
      .setStyle(ButtonStyle.Link)
      .setEmoji({ id: '1478443926120697906', name: 'Bot' })
      .setURL(
        `https://discord.com/oauth2/authorize?client_id=${client.user.id}&permissions=8&scope=bot`,
      ),
    new ButtonBuilder()
      .setLabel('Support Server')
      .setStyle(ButtonStyle.Link)
      .setEmoji({ id: '1494922150627381339', name: 'server' })
      .setURL(SUPPORT_SERVER_URL),
    new ButtonBuilder()
      .setLabel('Website')
      .setStyle(ButtonStyle.Link)
      .setEmoji({ id: '1494922376734052393', name: 'website' })
      .setURL(WEBSITE_URL),
  );

  return [container, outsideRow];
}
