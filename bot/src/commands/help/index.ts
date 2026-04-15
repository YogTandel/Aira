import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SlashCommandBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { env } from '@/config/env';

export const data = new SlashCommandBuilder().setName('help').setDescription('Show all commands');

function buildHelpContainer(client?: any, totalCommands?: number) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Aira Help Menu**'),
          new TextDisplayBuilder().setContent(
            [`> Prefix: \`${env.PREFIX}\``, `> Commands: \`${totalCommands ?? 0}\``].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(client?.user?.displayAvatarURL({ size: 256 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    );
}

/**
 * slash version
 */
export async function execute(interaction: any) {
  const totalCommands = interaction.client.commands?.size || 0;

  return interaction.reply({
    components: [buildHelpContainer(interaction.client, totalCommands)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * prefix version
 */
export async function executePrefix(message: any) {
  const totalCommands = message.client.commands?.size || 0;

  return message.reply({
    components: [buildHelpContainer(message.client, totalCommands)],
    flags: MessageFlags.IsComponentsV2,
  });
}
