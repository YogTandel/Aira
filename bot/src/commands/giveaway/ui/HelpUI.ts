import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildGiveawayHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.others} **Giveaway Commands**`),
          new TextDisplayBuilder().setContent(
            [
              `Create and manage timed giveaways with optional requirements.`,
              ``,
              `> \`${p}giveaway create winners time prize\` — Start a giveaway`,
              `> \`${p}giveaway end message_id\` — End early`,
              `> \`${p}giveaway reroll message_id\` — Reroll winners`,
              `> \`${p}giveaway list-entries message_id\` — List entrants`,
              `> \`${p}giveaway get-data message_id\` — View giveaway data`,
              `> \`${p}giveaway get-all\` — List active giveaways`,
              `> \`${p}giveaway help\` — Show this help`,
              ``,
              `**Time format:** \`30m\`, \`2h\`, \`1d\`, \`1w\``,
              `**Requirements:** \`none\`, \`invites\`, \`roles\` (+ value)`,
              `**Permissions:** Manage Server`,
              `**Aliases:** \`gw\`, \`gstart\``,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
