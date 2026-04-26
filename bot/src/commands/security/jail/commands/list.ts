import { MessageFlags } from 'discord.js';

import { buildJailListUI } from '@/commands/security/jail/ui/list/ListUI';
import { buildJailListEmptyUI } from '@/commands/security/jail/ui/list/EmptyUI';

/**
 * ⚠️ TEMP DATA (NO DB YET)
 * Replace this later with DB query
 */
function getJailedUsers(guildId: string) {
  return []; // ← currently empty (since no DB yet)
}

/**
 * SLASH COMMAND
 */
export async function execute(interaction: any) {
  const guildId = interaction.guildId;

  /**
   * FETCH DATA
   */
  const data = getJailedUsers(guildId);

  /**
   * EMPTY STATE
   */
  if (!data || data.length === 0) {
    return interaction.reply({
      components: [buildJailListEmptyUI(interaction.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * PAGINATION (basic)
   */
  const page = 1;
  const perPage = 10;

  const paginated = data.slice(0, perPage);
  const totalPages = Math.ceil(data.length / perPage);

  /**
   * SEND UI
   */
  return interaction.reply({
    components: [
      buildJailListUI(interaction.client, interaction.guild, paginated, page, totalPages),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX COMMAND
 */
export async function executePrefix(message: any) {
  const guildId = message.guildId;

  /**
   * FETCH DATA
   */
  const data = getJailedUsers(guildId);

  /**
   * EMPTY
   */
  if (!data || data.length === 0) {
    return message.reply({
      components: [buildJailListEmptyUI(message.client)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  /**
   * PAGINATION
   */
  const page = 1;
  const perPage = 10;

  const paginated = data.slice(0, perPage);
  const totalPages = Math.ceil(data.length / perPage);

  return message.reply({
    components: [buildJailListUI(message.client, message.guild, paginated, page, totalPages)],
    flags: MessageFlags.IsComponentsV2,
  });
}
