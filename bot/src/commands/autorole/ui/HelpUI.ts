import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildAutoroleHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.role} **Autorole Commands**`),
          new TextDisplayBuilder().setContent(
            [
              `Assign roles automatically when members join.`,
              ``,
              `> \`${p}autorole set @Role @Role2\` — Set join roles (max 8)`,
              `> \`${p}autorole list\` — View configured roles`,
              `> \`${p}autorole clear\` — Remove all autoroles`,
              `> \`${p}autorole help\` — Show this help`,
              ``,
              `**Permissions:** Manage Roles · Bot needs Manage Roles`,
              `**Aliases:** \`join-role\``,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
