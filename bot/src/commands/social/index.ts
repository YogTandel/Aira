import {
  ContainerBuilder,
  MessageFlags,
  SlashCommandBuilder,
  TextDisplayBuilder,
} from 'discord.js';

import { buildSocialHelpContent } from '@/commands/social/helpContent';
import { buildPrefixMentionReply } from '@/ui/SimpleUI';

export const aliases = ['social', 'socialhelp'];

export const data = new SlashCommandBuilder()
  .setName('social')
  .setDescription('List all social embed and notification commands');

function buildSocialHelpUI() {
  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(buildSocialHelpContent()),
  );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}

export async function execute(interaction: any) {
  return interaction.reply(buildSocialHelpUI());
}

export async function executePrefix(message: any) {
  return message.reply(
    buildPrefixMentionReply(message.author, buildSocialHelpContent()),
  );
}
