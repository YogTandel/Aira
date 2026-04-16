import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { env } from '@/config/env';

export function buildHelpContainer(client?: any, totalCommands?: number) {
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
