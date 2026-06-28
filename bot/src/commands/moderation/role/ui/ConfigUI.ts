import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
} from 'discord.js';
import { icons } from '@/utils/icons';

/* ─── Permission definitions ─────────────────────────────────────────────── */

export interface PermissionEntry {
  key: string;
  name: string;
  description: string;
  bitfield: bigint;
}

/**
 * All manageable role permissions grouped into pages.
 */
export const PERMISSION_PAGES: PermissionEntry[][] = [
  // Page 1 — Administration
  [
    {
      key: 'Administrator',
      name: 'Administrator',
      description: 'Gives all permissions',
      bitfield: PermissionFlagsBits.Administrator,
    },
    {
      key: 'ManageGuild',
      name: 'Manage Server',
      description: 'Manage server settings',
      bitfield: PermissionFlagsBits.ManageGuild,
    },
    {
      key: 'ManageRoles',
      name: 'Manage Roles',
      description: 'Create and edit roles',
      bitfield: PermissionFlagsBits.ManageRoles,
    },
    {
      key: 'ManageChannels',
      name: 'Manage Channels',
      description: 'Create and edit channels',
      bitfield: PermissionFlagsBits.ManageChannels,
    },
    {
      key: 'ManageWebhooks',
      name: 'Manage Webhooks',
      description: 'Create and edit webhooks',
      bitfield: PermissionFlagsBits.ManageWebhooks,
    },
    {
      key: 'ManageEmojisAndStickers',
      name: 'Manage Emojis',
      description: 'Create and edit emojis & stickers',
      bitfield: PermissionFlagsBits.ManageEmojisAndStickers,
    },
    {
      key: 'ManageEvents',
      name: 'Manage Events',
      description: 'Create and manage events',
      bitfield: PermissionFlagsBits.ManageEvents,
    },
    {
      key: 'ManageThreads',
      name: 'Manage Threads',
      description: 'Manage thread channels',
      bitfield: PermissionFlagsBits.ManageThreads,
    },
  ],
  // Page 2 — Text Permissions
  [
    {
      key: 'ViewChannel',
      name: 'View Channels',
      description: 'View text and voice channels',
      bitfield: PermissionFlagsBits.ViewChannel,
    },
    {
      key: 'SendMessages',
      name: 'Send Messages',
      description: 'Send messages in text channels',
      bitfield: PermissionFlagsBits.SendMessages,
    },
    {
      key: 'SendMessagesInThreads',
      name: 'Send Messages in Threads',
      description: 'Send messages in threads',
      bitfield: PermissionFlagsBits.SendMessagesInThreads,
    },
    {
      key: 'CreatePublicThreads',
      name: 'Create Public Threads',
      description: 'Create public threads',
      bitfield: PermissionFlagsBits.CreatePublicThreads,
    },
    {
      key: 'CreatePrivateThreads',
      name: 'Create Private Threads',
      description: 'Create private threads',
      bitfield: PermissionFlagsBits.CreatePrivateThreads,
    },
    {
      key: 'EmbedLinks',
      name: 'Embed Links',
      description: 'Show link previews in messages',
      bitfield: PermissionFlagsBits.EmbedLinks,
    },
    {
      key: 'AttachFiles',
      name: 'Attach Files',
      description: 'Attach files in messages',
      bitfield: PermissionFlagsBits.AttachFiles,
    },
    {
      key: 'AddReactions',
      name: 'Add Reactions',
      description: 'Add emoji reactions',
      bitfield: PermissionFlagsBits.AddReactions,
    },
  ],
  // Page 3 — Text Permissions 2
  [
    {
      key: 'UseExternalEmojis',
      name: 'Use External Emojis',
      description: 'Use emojis from other servers',
      bitfield: PermissionFlagsBits.UseExternalEmojis,
    },
    {
      key: 'UseExternalStickers',
      name: 'Use External Stickers',
      description: 'Use stickers from other servers',
      bitfield: PermissionFlagsBits.UseExternalStickers,
    },
    {
      key: 'UseExternalSounds',
      name: 'Use External Sounds',
      description: 'Use sounds from other servers',
      bitfield: PermissionFlagsBits.UseExternalSounds,
    },
    {
      key: 'MentionEveryone',
      name: 'Mention @everyone',
      description: 'Mention @everyone, @here, and all roles',
      bitfield: PermissionFlagsBits.MentionEveryone,
    },
    {
      key: 'ManageMessages',
      name: 'Manage Messages',
      description: 'Delete and edit messages',
      bitfield: PermissionFlagsBits.ManageMessages,
    },
    {
      key: 'ReadMessageHistory',
      name: 'Read Message History',
      description: 'View past messages',
      bitfield: PermissionFlagsBits.ReadMessageHistory,
    },
    {
      key: 'SendTTSMessages',
      name: 'Send TTS Messages',
      description: 'Send text-to-speech messages',
      bitfield: PermissionFlagsBits.SendTTSMessages,
    },
    {
      key: 'SendVoiceMessages',
      name: 'Send Voice Messages',
      description: 'Send voice messages',
      bitfield: PermissionFlagsBits.SendVoiceMessages,
    },
  ],
  // Page 4 — Voice Permissions
  [
    {
      key: 'Connect',
      name: 'Connect',
      description: 'Connect to voice channels',
      bitfield: PermissionFlagsBits.Connect,
    },
    {
      key: 'Speak',
      name: 'Speak',
      description: 'Speak in voice channels',
      bitfield: PermissionFlagsBits.Speak,
    },
    {
      key: 'MuteMembers',
      name: 'Mute Members',
      description: 'Mute voice channel members',
      bitfield: PermissionFlagsBits.MuteMembers,
    },
    {
      key: 'DeafenMembers',
      name: 'Deafen Members',
      description: 'Deafen voice channel members',
      bitfield: PermissionFlagsBits.DeafenMembers,
    },
    {
      key: 'MoveMembers',
      name: 'Move Members',
      description: 'Move members between voice channels',
      bitfield: PermissionFlagsBits.MoveMembers,
    },
    {
      key: 'UseVAD',
      name: 'Use Voice Activity',
      description: 'Use voice activity detection',
      bitfield: PermissionFlagsBits.UseVAD,
    },
    {
      key: 'PrioritySpeaker',
      name: 'Priority Speaker',
      description: 'Be prioritized in voice channels',
      bitfield: PermissionFlagsBits.PrioritySpeaker,
    },
    {
      key: 'RequestToSpeak',
      name: 'Request to Speak',
      description: 'Request to speak in stage channels',
      bitfield: PermissionFlagsBits.RequestToSpeak,
    },
  ],
  // Page 5 — Membership & Moderation
  [
    {
      key: 'KickMembers',
      name: 'Kick Members',
      description: 'Remove members from the server',
      bitfield: PermissionFlagsBits.KickMembers,
    },
    {
      key: 'BanMembers',
      name: 'Ban Members',
      description: 'Ban members from the server',
      bitfield: PermissionFlagsBits.BanMembers,
    },
    {
      key: 'ModerateMembers',
      name: 'Timeout Members',
      description: 'Timeout server members',
      bitfield: PermissionFlagsBits.ModerateMembers,
    },
    {
      key: 'ManageNicknames',
      name: 'Manage Nicknames',
      description: 'Change member nicknames',
      bitfield: PermissionFlagsBits.ManageNicknames,
    },
    {
      key: 'ChangeNickname',
      name: 'Change Nickname',
      description: 'Change your own nickname',
      bitfield: PermissionFlagsBits.ChangeNickname,
    },
    {
      key: 'CreateInstantInvite',
      name: 'Create Invite',
      description: 'Create server invites',
      bitfield: PermissionFlagsBits.CreateInstantInvite,
    },
    {
      key: 'ViewAuditLog',
      name: 'View Audit Log',
      description: 'View server audit log',
      bitfield: PermissionFlagsBits.ViewAuditLog,
    },
  ],
  // Page 6 — Advanced
  [
    {
      key: 'Stream',
      name: 'Video',
      description: 'Share video and stream',
      bitfield: PermissionFlagsBits.Stream,
    },
    {
      key: 'UseApplicationCommands',
      name: 'Use Slash Commands',
      description: 'Use application commands',
      bitfield: PermissionFlagsBits.UseApplicationCommands,
    },
    {
      key: 'UseEmbeddedActivities',
      name: 'Use Activities',
      description: 'Use embedded activities',
      bitfield: PermissionFlagsBits.UseEmbeddedActivities,
    },
    {
      key: 'ViewGuildInsights',
      name: 'View Insights',
      description: 'View server analytics',
      bitfield: PermissionFlagsBits.ViewGuildInsights,
    },
    {
      key: 'ViewCreatorMonetizationAnalytics',
      name: 'View Monetization',
      description: 'View creator analytics',
      bitfield: PermissionFlagsBits.ViewCreatorMonetizationAnalytics,
    },
    {
      key: 'UseSoundboard',
      name: 'Use Soundboard',
      description: 'Use soundboard in voice',
      bitfield: PermissionFlagsBits.UseSoundboard,
    },
    {
      key: 'CreateGuildExpressions',
      name: 'Create Expressions',
      description: 'Create emoji & sticker',
      bitfield: PermissionFlagsBits.CreateGuildExpressions,
    },
    {
      key: 'CreateEvents',
      name: 'Create Events',
      description: 'Create server events',
      bitfield: PermissionFlagsBits.CreateEvents,
    },
  ],
  // Page 7 — Misc
  [
    {
      key: 'SendPolls',
      name: 'Send Polls',
      description: 'Create and send polls',
      bitfield: PermissionFlagsBits.SendPolls,
    },
    {
      key: 'UseExternalApps',
      name: 'Use External Apps',
      description: 'Use external applications',
      bitfield: PermissionFlagsBits.UseExternalApps,
    },
    {
      key: 'PinMessages',
      name: 'Pin Messages',
      description: 'Pin messages in channels',
      bitfield: PermissionFlagsBits.PinMessages,
    },
    {
      key: 'BypassSlowmode',
      name: 'Bypass Slowmode',
      description: 'Ignore slowmode limits',
      bitfield: PermissionFlagsBits.BypassSlowmode,
    },
  ],
];

export const TOTAL_PAGES = PERMISSION_PAGES.length;

/* ─── Build Config UI ────────────────────────────────────────────────────── */

/**
 * Build the interactive role config container.
 */
export function buildRoleConfigUI(
  client: any,
  guild: any,
  role: any,
  page: number,
  sessionId: string,
  disabled = false,
) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });
  const permissions = role.permissions;
  const pageData = PERMISSION_PAGES[page] ?? [];
  const memberCount = guild.members.cache.filter((m: any) => m.roles.cache.has(role.id)).size;

  // ── Role info text ────────────────────────────────────────────────────
  const infoLines: string[] = [
    `**Role Permissions** — ${role}`,
    ``,
    `> **Name:** ${role.name}`,
    `> **ID:** \`${role.id}\``,
    `> **Members:** \`${memberCount}\``,
    `> **Position:** \`${role.position}\``,
    `> **Page:** \`${page + 1}/${TOTAL_PAGES}\``,
    ``,
  ];

  // Permission status lines
  for (const perm of pageData) {
    const enabled = permissions.has(perm.bitfield);
    const cross = icons.cross || '<:cross:1496747301836685393>';
    const tick = icons.tick || '<:tick:1496747304416313374>';
    infoLines.push(`> ${enabled ? tick : cross} **${perm.name}** — *${perm.description}*`);
  }

  infoLines.push('', '-# Select permissions below to toggle them');

  // ── Select menu with permission options ───────────────────────────────
  const selectMenu = new StringSelectMenuBuilder()
    .setCustomId(`role_cfg_sel_${sessionId}`)
    .setPlaceholder(`Toggle permissions — Page ${page + 1}/${TOTAL_PAGES}`)
    .setMinValues(1)
    .setMaxValues(1)
    .setDisabled(disabled)
    .addOptions(
      pageData.map((perm) => {
        const enabled = permissions.has(perm.bitfield);
        return {
          label: `${perm.name} [${enabled ? 'ON' : 'OFF'}]`,
          value: perm.key,
          description: perm.description,
        };
      }),
    );

  // ── Navigation buttons ────────────────────────────────────────────────
  const isFirst = page === 0;
  const isLast = page === TOTAL_PAGES - 1;

  const firstBtn = new ButtonBuilder()
    .setCustomId(`role_cfg_first_${sessionId}`)
    .setStyle(ButtonStyle.Primary)
    .setEmoji('⏪')
    .setDisabled(disabled || isFirst);

  const prevBtn = new ButtonBuilder()
    .setCustomId(`role_cfg_prev_${sessionId}`)
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('◀️')
    .setDisabled(disabled || isFirst);

  const nextBtn = new ButtonBuilder()
    .setCustomId(`role_cfg_next_${sessionId}`)
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('▶️')
    .setDisabled(disabled || isLast);

  const lastBtn = new ButtonBuilder()
    .setCustomId(`role_cfg_last_${sessionId}`)
    .setStyle(ButtonStyle.Primary)
    .setEmoji('⏩')
    .setDisabled(disabled || isLast);

  const doneBtn = new ButtonBuilder()
    .setCustomId(`role_cfg_done_${sessionId}`)
    .setLabel('Done')
    .setStyle(ButtonStyle.Success)
    .setDisabled(disabled);

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(infoLines.join('\n')))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(selectMenu),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        firstBtn,
        prevBtn,
        nextBtn,
        lastBtn,
        doneBtn,
      ),
    );
}
