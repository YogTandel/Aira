import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { buildRoleListUI } from '@/commands/moderation/rolelist/ui/RoleListUI';

/* ── CONSTANTS ─────────────────────────────────────────────────────────────── */

const ROLES_PER_PAGE = 10;
const INACTIVITY_MS = 120_000; // 2 min
const sessions = new Map<string, { guildId: string; page: number; userId: string }>();

/**
 * Generate a short session ID.
 */
function genId(): string {
  return Math.random().toString(36).slice(2, 12);
}

/* ── COMMAND DATA ──────────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('rolelist')
  .setDescription('Shows a list of server roles');

/* ── SLASH EXECUTE ────────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const guild = interaction.guild;

  const sessionId = genId();
  sessions.set(sessionId, {
    guildId: guild.id,
    page: 0,
    userId: interaction.user.id,
  });

  const roles = getSortedRoles(guild);

  await interaction.reply({
    components: [buildRoleListUI(interaction.client, guild, roles, 0, sessionId)],
    flags: MessageFlags.IsComponentsV2,
  });

  const msg = await interaction.fetchReply();
  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: INACTIVITY_MS });

  collector.on('collect', async (i: any) => {
    // Only the original user
    if (i.user.id !== interaction.user.id) {
      return i.reply({
        content: 'Only the command executor can navigate this list.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const session = sessions.get(sessionId);
    if (!session) return;

    const customId = i.customId;
    const prefix = customId.replace(`_${sessionId}`, '');

    // Close button
    if (prefix === 'rl_close') {
      finished = true;
      collector.stop('closed');
      try {
        await i.message.delete();
      } catch {
        // Message might already be deleted
      }
      return;
    }

    // Navigation
    const totalPages = getTotalPages(guild);
    let newPage = session.page;

    if (prefix === 'rl_first') newPage = 0;
    else if (prefix === 'rl_prev') newPage = Math.max(0, session.page - 1);
    else if (prefix === 'rl_next') newPage = Math.min(totalPages - 1, session.page + 1);
    else if (prefix === 'rl_last') newPage = totalPages - 1;

    if (newPage !== session.page) {
      session.page = newPage;
      sessions.set(sessionId, session);

      const roles = getSortedRoles(guild);
      await i.update({
        components: [buildRoleListUI(interaction.client, guild, roles, newPage, sessionId)],
      });
    }
  });

  collector.on('end', async (_: any, reason: string) => {
    sessions.delete(sessionId);
    if (!finished && reason === 'time') {
      try {
        const roles = getSortedRoles(guild);
        await msg.edit({
          components: [buildRoleListUI(interaction.client, guild, roles, 0, sessionId, true)],
        });
      } catch {
        // Message might have been deleted
      }
    }
  });
}

/* ── PREFIX EXECUTE ───────────────────────────────────────────────────────── */

export async function executePrefix(message: any) {
  const guild = message.guild;

  const sessionId = genId();
  sessions.set(sessionId, {
    guildId: guild.id,
    page: 0,
    userId: message.author.id,
  });

  const roles = getSortedRoles(guild);

  const msg = await message.reply({
    components: [buildRoleListUI(message.client, guild, roles, 0, sessionId)],
    flags: MessageFlags.IsComponentsV2,
  });

  let finished = false;

  const collector = msg.createMessageComponentCollector({ time: INACTIVITY_MS });

  collector.on('collect', async (i: any) => {
    if (i.user.id !== message.author.id) {
      return i.reply({
        content: 'Only the command executor can navigate this list.',
        flags: MessageFlags.Ephemeral,
      });
    }

    const session = sessions.get(sessionId);
    if (!session) return;

    const customId = i.customId;
    const prefix = customId.replace(`_${sessionId}`, '');

    if (prefix === 'rl_close') {
      finished = true;
      collector.stop('closed');
      try {
        await i.message.delete();
      } catch {
        // Message might already be deleted
      }
      return;
    }

    const totalPages = getTotalPages(guild);
    let newPage = session.page;

    if (prefix === 'rl_first') newPage = 0;
    else if (prefix === 'rl_prev') newPage = Math.max(0, session.page - 1);
    else if (prefix === 'rl_next') newPage = Math.min(totalPages - 1, session.page + 1);
    else if (prefix === 'rl_last') newPage = totalPages - 1;

    if (newPage !== session.page) {
      session.page = newPage;
      sessions.set(sessionId, session);

      const roles = getSortedRoles(guild);
      await i.update({
        components: [buildRoleListUI(message.client, guild, roles, newPage, sessionId)],
      });
    }
  });

  collector.on('end', async (_: any, reason: string) => {
    sessions.delete(sessionId);
    if (!finished && reason === 'time') {
      try {
        const roles = getSortedRoles(guild);
        await msg.edit({
          components: [buildRoleListUI(message.client, guild, roles, 0, sessionId, true)],
        });
      } catch {
        // Message might have been deleted
      }
    }
  });
}

/* ── HELPERS ───────────────────────────────────────────────────────────────── */

function getSortedRoles(guild: any): any[] {
  return [...guild.roles.cache
    .filter((r: any) => r.id !== guild.id)
    .values()
  ].sort((a: any, b: any) => b.position - a.position);
}

function getTotalPages(guild: any): number {
  const count = guild.roles.cache.filter((r: any) => r.id !== guild.id).size;
  return Math.max(1, Math.ceil(count / ROLES_PER_PAGE));
}
