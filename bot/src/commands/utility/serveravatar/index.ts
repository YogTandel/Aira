import { InteractionContextType, SlashCommandBuilder } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildServerMediaUI } from '@/commands/utility/shared/buildServerMediaUI';

export const data = new SlashCommandBuilder()
  .setName('serveravatar')
  .setDescription("View this server's avatar")
  .setContexts(InteractionContextType.Guild);

async function sendServerAvatar(source: any) {
  const guild = source.guild;
  if (!guild) {
    return source.reply(
      buildSimpleReply(`${icons.cross} This command can only be used in a server.`, Boolean(source.editReply)),
    );
  }

  const fresh = await guild.fetch().catch(() => guild);
  return source.reply(buildServerMediaUI(fresh, 'avatar'));
}

export async function execute(interaction: any) {
  return sendServerAvatar(interaction);
}

export async function executePrefix(message: any) {
  return sendServerAvatar(message);
}
