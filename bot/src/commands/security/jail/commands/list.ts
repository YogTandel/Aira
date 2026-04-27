import { MessageFlags } from 'discord.js';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { jailedUsers } from '@/db/schema';

import { buildJailListUI } from '@/commands/security/jail/ui/list/ListUI';
import { buildJailListEmptyUI } from '@/commands/security/jail/ui/list/EmptyUI';

/**
 * GET DATA FROM DB + NORMALIZE
 */
async function getJailedUsers(guildId: string) {
  const rows = await db.select().from(jailedUsers).where(eq(jailedUsers.guildId, guildId));

  return rows.map((u) => ({
    userId: u.userId,
    moderatorId: u.jailedBy,
    reason: u.reason,
    timestamp: u.jailedAt,
  }));
}

/**
 * SLASH COMMAND
 */
export async function execute(interaction: any) {
  const guildId = interaction.guildId;

  const data = await getJailedUsers(guildId);

  if (!data || data.length === 0) {
    return interaction.reply({
      components: [buildJailListEmptyUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const page = 1;
  const perPage = 10;

  const total = data.length;
  const totalPages = Math.ceil(total / perPage);
  const paginated = data.slice((page - 1) * perPage, page * perPage);

  return interaction.reply({
    components: [
      buildJailListUI(interaction.client, interaction.guild, paginated, page, totalPages, total),
    ],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}

/**
 * PREFIX COMMAND
 */
export async function executePrefix(message: any) {
  const guildId = message.guildId;

  const data = await getJailedUsers(guildId);

  if (!data || data.length === 0) {
    return message.reply({
      components: [buildJailListEmptyUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const page = 1;
  const perPage = 10;

  const total = data.length;
  const totalPages = Math.ceil(total / perPage);
  const paginated = data.slice((page - 1) * perPage, page * perPage);

  return message.reply({
    components: [
      buildJailListUI(message.client, message.guild, paginated, page, totalPages, total),
    ],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] },
  });
}
