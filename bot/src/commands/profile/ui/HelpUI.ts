import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';

export function buildProfileHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.user} **Profile Commands**`),
          new TextDisplayBuilder().setContent(
            [
              `Set up a personal profile members can view in this server.`,
              ``,
              `> \`${p}profile show [user]\` — View a profile`,
              `> \`${p}profile set-age <age>\` — Set your age`,
              `> \`${p}profile set-description <description>\` — Set your bio`,
              `> \`${p}profile set-gender <gender>\` — Set your gender`,
              `> \`${p}profile set-pronoun <pronoun>\` — Set your pronouns`,
              `> \`${p}profile set-birthday\` — Set your birthday (opens a form)`,
              `> \`${p}profile help\` — Show this help`,
              ``,
              `**Permissions:** Everyone`,
              `**Aliases:** \`prof\``,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
