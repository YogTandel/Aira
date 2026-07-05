import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildF1HelpUI(prefix: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.F1} **Formula 1 Commands**`),
          new TextDisplayBuilder().setContent(
            [
              `**Race info**`,
              `> \`${p}f1 schedule\` — Current GP weekend sessions`,
              `> \`${p}f1 calendar\` — Full season calendar`,
              `> \`${p}f1 next\` — Next race summary`,
              `> \`${p}f1 countdown\` — Soonest upcoming session`,
              `> \`${p}f1 last\` — Last race podium`,
              `> \`${p}f1 quali\` — Qualifying grid`,
              `> \`${p}f1 sprint\` — Sprint results`,
              `> \`${p}f1 grid\` — Starting grid`,
              `> \`${p}f1 standings driver\` — Driver championship`,
              `> \`${p}f1 standings constructor\` — Constructor championship`,
              ``,
              `**Predictions** (admin: open/close/score)`,
              `> \`${p}f1 prediction open\` — Open picks for next race`,
              `> \`${p}f1 prediction submit\` — Submit your picks`,
              `> \`${p}f1 prediction mine\` — Your current picks`,
              `> \`${p}f1 prediction list\` — All picks (after close)`,
              `> \`${p}f1 prediction leaderboard\` — Season points`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            'https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/F1.svg/240px-F1.svg.png',
          ),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `-# Data by [Jolpica F1 API](https://api.jolpi.ca/ergast/f1/) · Aliases: \`gp\`, \`grandprix\``,
      ),
    );
}
