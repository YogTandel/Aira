import { logger } from '@/utils/logger';
import { getBotProfile } from '@/utils/getBotProfile';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { buildHelpContainer } from '@/commands/help/ui/ui';
import { MessageFlags, SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('Get detailed information about commands and categories');

/**
 * COUNT STATS
 */
function getCommandStats(client: any) {
  const commands = client?.commands;

  if (!commands || typeof commands.values !== 'function') {
    logger.warn('⚠ commands not loaded');
    return {
      totalCommands: 0,
      totalSubcommands: 0,
      totalAll: 0,
    };
  }

  const totalCommands = commands.size || 0;
  let totalSubcommands = 0;

  for (const cmd of commands.values()) {
    const json = cmd.data?.toJSON?.();
    const options = (json?.options ?? []) as any[];

    for (const opt of options) {
      if (opt.type === 1) totalSubcommands++;

      if (opt.type === 2 && opt.options) {
        for (const sub of opt.options) {
          if (sub.type === 1) totalSubcommands++;
        }
      }
    }
  }

  return {
    totalCommands,
    totalSubcommands,
    totalAll: totalCommands + totalSubcommands,
  };
}

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const stats = getCommandStats(interaction.client);
  const profile = await getBotProfile(interaction.guildId);
  const prefix = await getGuildPrefix(interaction.guildId);

  return interaction.reply({
    components: buildHelpContainer(interaction.client, stats, prefix, profile),
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * PREFIX
 */
export async function executePrefix(message: any) {
  const stats = getCommandStats(message.client);
  const profile = await getBotProfile(message.guildId);
  const prefix = await getGuildPrefix(message.guildId);

  return message.reply({
    components: buildHelpContainer(message.client, stats, prefix, profile),
    flags: MessageFlags.IsComponentsV2,
  });
}
