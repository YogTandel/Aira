import {
  AttachmentBuilder,
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  PermissionFlagsBits,
  TextDisplayBuilder,
} from 'discord.js';

import { buildRankHelpUI } from '@/commands/rank/ui/HelpUI';
import { formatDuration } from '@/economy/rewards';
import {
  getGuildSettings,
  getLeaderboard,
  getUserRank,
  listLevelRoles,
  removeLevelRole,
  resetGuild,
  resetUser,
  setGuildSettings,
  upsertLevelRole,
} from '@/rank/db';
import { renderRankLeaderboardCard, type RankPodiumUser } from '@/rank/renderLeaderboardCard';
import { renderRankCard } from '@/rank/renderRankCard';
import { buildLeaderboardLines, buildLeaderboardUI } from '@/rank/ui/buildLeaderboardUI';
import { buildSimpleReply, wrapV2 } from '@/ui/SimpleUI';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { icons } from '@/utils/icons';

const RANK_CARD_FILENAME = 'rank-card.png';
const RANK_LEADERBOARD_FILENAME = 'rank-leaderboard.png';

function requireAdmin(interaction: any) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
    return buildSimpleReply(`${icons.cross} You need **Administrator** permission.`, true);
  }
  return null;
}

function requireManageGuild(interaction: any) {
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) {
    return buildSimpleReply(`${icons.cross} You need **Manage Server** permission.`, true);
  }
  return null;
}

/* ── HELP ─────────────────────────────────────────────────────────────── */

export async function executeHelp(interaction: any) {
  const prefix = await getGuildPrefix(interaction.guildId);
  const avatar = getBotAvatar(interaction.client, undefined, interaction.guild);

  return interaction.reply({
    components: [buildRankHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefixHelp(message: any) {
  const prefix = await getGuildPrefix(message.guildId);
  const avatar = getBotAvatar(message.client, undefined, message.guild);

  return message.reply({
    components: [buildRankHelpUI(prefix, avatar)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/* ── SHOW / LEADERBOARD ───────────────────────────────────────────────── */

async function buildRankCardPayload(target: any, row: { level: number; xp: number; xpTotal: number }) {
  const buffer = await renderRankCard({
    username: target.username,
    displayName: target.globalName ?? target.username,
    avatarURL: target.displayAvatarURL({ extension: 'png', size: 256 }),
    level: row.level,
    xp: row.xp,
    xpNeeded: row.level * 500,
    xpTotal: row.xpTotal,
  });

  const attachment = new AttachmentBuilder(buffer, { name: RANK_CARD_FILENAME });
  const container = new ContainerBuilder().addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems(
      new MediaGalleryItemBuilder().setURL(`attachment://${RANK_CARD_FILENAME}`),
    ),
  );

  return {
    components: [container],
    files: [attachment],
    flags: MessageFlags.IsComponentsV2,
  };
}

export async function executeShow(interaction: any) {
  const target = interaction.options.getUser('user') ?? interaction.user;
  const row = await getUserRank(interaction.guildId, target.id);
  const payload = await buildRankCardPayload(target, row);

  return interaction.reply(payload);
}

export async function executePrefixShow(message: any) {
  const target = message.mentions.users.first() ?? message.author;
  const row = await getUserRank(message.guildId, target.id);
  const payload = await buildRankCardPayload(target, row);

  return message.reply(payload);
}

async function buildRankLeaderboardPayload(
  client: any,
  guildName: string,
  rows: { userId: string; level: number; xpTotal: number }[],
) {
  if (!rows.length) {
    return wrapV2(buildLeaderboardUI([]), false);
  }

  const top3 = await Promise.all(
    rows.slice(0, 3).map(async (row): Promise<RankPodiumUser | null> => {
      try {
        const user = await client.users.fetch(row.userId);
        return {
          username: user.globalName ?? user.username,
          avatarURL: user.displayAvatarURL({ extension: 'png', size: 128 }),
          level: row.level,
          xpTotal: row.xpTotal,
        };
      } catch {
        return null;
      }
    }),
  );
  while (top3.length < 3) top3.push(null);

  const buffer = await renderRankLeaderboardCard(guildName, top3);
  const attachment = new AttachmentBuilder(buffer, { name: RANK_LEADERBOARD_FILENAME });

  const container = new ContainerBuilder().addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems(
      new MediaGalleryItemBuilder().setURL(`attachment://${RANK_LEADERBOARD_FILENAME}`),
    ),
  );

  const rest = rows.slice(3);
  if (rest.length) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(buildLeaderboardLines(rest, 4)),
    );
  }

  return { components: [container], files: [attachment], flags: MessageFlags.IsComponentsV2 };
}

export async function executeLeaderboard(interaction: any) {
  const rows = await getLeaderboard(interaction.guildId, 10);
  const payload = await buildRankLeaderboardPayload(
    interaction.client,
    interaction.guild?.name ?? 'Server',
    rows,
  );

  return interaction.reply(payload);
}

export async function executePrefixLeaderboard(message: any) {
  const rows = await getLeaderboard(message.guildId, 10);
  const payload = await buildRankLeaderboardPayload(
    message.client,
    message.guild?.name ?? 'Server',
    rows,
  );

  return message.reply(payload);
}

/* ── ADMIN ────────────────────────────────────────────────────────────── */

export async function executeConfig(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const enabled = interaction.options.getBoolean('enabled', true);
  await setGuildSettings(interaction.guildId, { enabled });

  return interaction.reply(
    buildSimpleReply(`${icons.tick} XP gain is now **${enabled ? 'enabled' : 'disabled'}**.`, false),
  );
}

export async function executeAnnounce(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const enabled = interaction.options.getBoolean('enabled', true);
  const channel = interaction.options.getChannel('channel');

  await setGuildSettings(interaction.guildId, {
    announceEnabled: enabled,
    ...(channel ? { announceChannelId: channel.id } : {}),
  });

  return interaction.reply(
    buildSimpleReply(
      `${icons.tick} Level-up announcements are now **${enabled ? 'enabled' : 'disabled'}**${channel ? ` in ${channel}` : ''}.`,
      false,
    ),
  );
}

export async function executeMessage(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const action = interaction.options.getString('action', true);

  if (action === 'reset') {
    await setGuildSettings(interaction.guildId, { message: null });
    return interaction.reply(buildSimpleReply(`${icons.tick} Level-up message reset to default.`, false));
  }

  const text = interaction.options.getString('text');
  if (!text) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Provide \`text\` when using \`set\`.`, true));
  }

  await setGuildSettings(interaction.guildId, { message: text });
  return interaction.reply(buildSimpleReply(`${icons.tick} Level-up message updated.`, false));
}

export async function executeIgnoreChannels(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const action = interaction.options.getString('action', true);
  const settings = await getGuildSettings(interaction.guildId);

  if (action === 'list') {
    if (!settings.ignoreChannels.length) {
      return interaction.reply(buildSimpleReply(`${icons.info} No ignored channels configured.`, true));
    }
    const lines = settings.ignoreChannels.map((id) => `> <#${id}>`).join('\n');
    return interaction.reply(buildSimpleReply(`${icons.rank} **Ignored Channels**\n\n${lines}`, true));
  }

  const channel = interaction.options.getChannel('channel');
  if (!channel) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Provide a \`channel\`.`, true));
  }

  if (action === 'add') {
    if (settings.ignoreChannels.includes(channel.id)) {
      return interaction.reply(buildSimpleReply(`${icons.info} ${channel} is already ignored.`, true));
    }
    await setGuildSettings(interaction.guildId, {
      ignoreChannels: [...settings.ignoreChannels, channel.id],
    });
    return interaction.reply(buildSimpleReply(`${icons.tick} ${channel} will no longer grant XP.`, false));
  }

  // remove
  if (!settings.ignoreChannels.includes(channel.id)) {
    return interaction.reply(buildSimpleReply(`${icons.cross} ${channel} isn't in the ignore list.`, true));
  }
  await setGuildSettings(interaction.guildId, {
    ignoreChannels: settings.ignoreChannels.filter((id) => id !== channel.id),
  });
  return interaction.reply(buildSimpleReply(`${icons.tick} ${channel} will grant XP again.`, false));
}

export async function executeSetCooldown(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const ms = interaction.options.getInteger('ms', true);
  await setGuildSettings(interaction.guildId, { xpCooldownMs: ms });

  return interaction.reply(
    buildSimpleReply(`${icons.tick} XP cooldown set to **${formatDuration(ms)}**.`, false),
  );
}

export async function executeUreset(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const member = interaction.options.getUser('member', true);
  await resetUser(interaction.guildId, member.id);

  return interaction.reply(buildSimpleReply(`${icons.tick} Reset rank data for ${member}.`, false));
}

export async function executeResetGuild(interaction: any) {
  const denied = requireAdmin(interaction);
  if (denied) return interaction.reply(denied);

  const confirm = interaction.options.getBoolean('confirm', true);
  if (!confirm) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Set \`confirm\` to true to reset all rank data.`, true));
  }

  const count = await resetGuild(interaction.guildId);
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Reset rank data for this server (${count} member records removed).`, false),
  );
}

/* ── ROLE REWARDS ─────────────────────────────────────────────────────── */

export async function executeRoleAdd(interaction: any) {
  const denied = requireManageGuild(interaction);
  if (denied) return interaction.reply(denied);

  const role = interaction.options.getRole('role', true);
  const level = interaction.options.getInteger('level', true);

  await upsertLevelRole(interaction.guildId, level, role.id);
  return interaction.reply(
    buildSimpleReply(`${icons.tick} Members reaching level **${level}** will now receive ${role}.`, false),
  );
}

export async function executeRoleRemove(interaction: any) {
  const denied = requireManageGuild(interaction);
  if (denied) return interaction.reply(denied);

  const role = interaction.options.getRole('role', true);
  const removed = await removeLevelRole(interaction.guildId, role.id);

  if (!removed) {
    return interaction.reply(buildSimpleReply(`${icons.cross} That role isn't configured as a level reward.`, true));
  }

  return interaction.reply(buildSimpleReply(`${icons.tick} Removed ${role} from level rewards.`, false));
}

export async function executeRoleList(interaction: any) {
  const roles = await listLevelRoles(interaction.guildId);

  if (!roles.length) {
    return interaction.reply(buildSimpleReply(`${icons.info} No level role rewards configured.`, true));
  }

  const lines = roles.map((r) => `> Level **${r.level}** → <@&${r.roleId}>`);
  return interaction.reply(
    buildSimpleReply(`${icons.rank} **Level Role Rewards**\n\n${lines.join('\n')}`, true),
  );
}
