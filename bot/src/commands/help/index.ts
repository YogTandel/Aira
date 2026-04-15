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

const TOTAL_COMMANDS = 2;

function buildHelpContainer(client?: any) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent('- **Aira Help Menu**'),
          new TextDisplayBuilder().setContent(
            [`> Prefix: \`${env.PREFIX}\``, `> Commands: \`${TOTAL_COMMANDS}\``].join('\n'),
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
  return interaction.reply({
    components: [buildHelpContainer(interaction.client)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * prefix version
 */
export async function executePrefix(message: any) {
  return message.reply({
    components: [buildHelpContainer(message.client)],
    flags: MessageFlags.IsComponentsV2,
  });
}
