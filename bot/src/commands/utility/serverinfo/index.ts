import { logger } from '@/utils/logger';
import { InteractionContextType, MessageFlags, SlashCommandBuilder } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildServerInfoUI } from '@/commands/utility/serverinfo/ui/buildServerInfoUI';
import { getServerInfo } from '@/commands/utility/serverinfo/utils/getServerInfo';

export const data = new SlashCommandBuilder()
  .setName('serverinfo')
  .setDescription('View information about this server')
  .setContexts(InteractionContextType.Guild);

function buildPayload(guild: any, info: any, user: any, mentionUser: boolean) {
  return {
    components: [buildServerInfoUI(guild, info, user)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: mentionUser ? { parse: ['users'] as const } : { parse: [] as const },
  };
}

async function sendServerInfo(source: any, mentionUser: boolean) {
  const guild = source.guild;
  if (!guild) {
    return source.reply(
      buildSimpleReply(`${icons.cross} This command can only be used in a server.`, Boolean(source.editReply)),
    );
  }

  const user = source.user ?? source.author;

  try {
    const info = await getServerInfo(guild);
    return source.reply(buildPayload(guild, info, user, mentionUser));
  } catch (err) {
    logger.error('serverinfo error:', err);
    return source.reply(
      buildSimpleReply(`${icons.cross} Failed to fetch server information.`, Boolean(source.editReply)),
    );
  }
}

export async function execute(interaction: any) {
  return sendServerInfo(interaction, false);
}

export async function executePrefix(message: any) {
  return sendServerInfo(message, true);
}
