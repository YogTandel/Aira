import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';

export function buildGiveawayEntriesUI(entries: string[], prize?: string) {
  const lines =
    entries.length > 0
      ? entries.map((id, i) => `> **${i + 1}.** <@${id}>`).join('\n')
      : '> No entries yet.';

  const header = [
    prize ? `**Prize:** ${prize}` : null,
    `**Entries:** ${entries.length}`,
    ``,
    lines,
  ]
    .filter((line) => line !== null)
    .join('\n');

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`${icons.others} **Giveaway Entries**`),
        new TextDisplayBuilder().setContent(header),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
