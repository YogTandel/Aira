import { logger } from '@/utils/logger';
import { InteractionContextType, MessageFlags, SlashCommandBuilder } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildMemberCountUI } from '@/commands/utility/membercount/ui/buildMemberCountUI';
import {
  getMemberStats,
  shouldDeferMemberCount,
} from '@/commands/utility/membercount/utils/getMemberStats';

export const data = new SlashCommandBuilder()
  .setName('membercount')
  .setDescription('View member statistics for this server')
  .setContexts(InteractionContextType.Guild);

function buildPayload(guild: any, stats: any, user: any, mentionUser: boolean) {
  return {
    components: [buildMemberCountUI(guild, stats, user)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: mentionUser ? { parse: ['users'] as const } : { parse: [] as const },
  };
}

export async function execute(interaction: any) {
  if (!interaction.guild) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} This command can only be used in a server.`, true),
    );
  }

  const defer = shouldDeferMemberCount(interaction.guild);
  if (defer) await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    const stats = await getMemberStats(interaction.guild);
    const payload = buildPayload(interaction.guild, stats, interaction.user, false);

    return defer ? interaction.editReply(payload) : interaction.reply(payload);
  } catch (err) {
    logger.error('membercount error:', err);
    const error = buildSimpleReply(`${icons.cross} Failed to fetch member stats.`, true);

    if (defer && (interaction.deferred || interaction.replied)) {
      return interaction.editReply(error);
    }

    return interaction.reply(error);
  }
}

export async function executePrefix(message: any) {
  if (!message.guild) return;

  const defer = shouldDeferMemberCount(message.guild);
  const loading = defer
    ? await message.reply(buildSimpleReply(`${icons.loading} Counting members...`, false))
    : null;

  try {
    const stats = await getMemberStats(message.guild);
    const payload = buildPayload(message.guild, stats, message.author, true);

    return loading ? loading.edit(payload) : message.reply(payload);
  } catch (err) {
    logger.error('membercount prefix error:', err);
    const error = buildSimpleReply(`${icons.cross} Failed to fetch member stats.`, false);

    return loading ? loading.edit(error) : message.reply(error);
  }
}
