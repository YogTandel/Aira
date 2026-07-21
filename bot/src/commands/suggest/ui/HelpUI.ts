import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildSuggestHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.feedback} **Suggestion Moderation**`),
          new TextDisplayBuilder().setContent(
            [
              `Run in the configured suggestion channel.`,
              ``,
              `> \`${p}suggest accept id:<code> reason:<text>\``,
              `> \`${p}suggest deny id:<code> reason:<text>\``,
              `> \`${p}suggest reply id:<code> reason:<text>\``,
              `> \`${p}suggest delete id:<code>\``,
              `> \`${p}suggest help\` — Show this help`,
              ``,
              `**Permissions:** Administrator`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}

export function buildSetsuggestHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.feedback} **Suggestion Setup**`),
          new TextDisplayBuilder().setContent(
            [
              `Configure the suggestions channel.`,
              ``,
              `> \`${p}setsuggest channel #suggestions\` — Set channel`,
              `> \`${p}setsuggest config enabled:true|false\` — Toggle system`,
              `> \`${p}setsuggest help\` — Show this help`,
              ``,
              `Members post suggestions (5+ words) in the channel.`,
              `**Permissions:** Administrator`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
