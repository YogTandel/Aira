import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { getBotAvatar } from '@/utils/getBotProfile';
import { icons } from '@/utils/icons';
import { CURFEW_ACCENT } from '@/security/curfew/constants';

export function buildCurfewHelpUI(client: any, _user: any, profile?: any) {
  const avatar = getBotAvatar(client, profile);

  return new ContainerBuilder()
    .setAccentColor(CURFEW_ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.antinuke} **Curfew**\n\n> Schedule a daily window where every role temporarily loses **Administrator** — great for stopping raids, vanity theft, or staff mistakes overnight.`,
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- Commands:**`,
          `> \`/curfew config\` — Configure the schedule and options`,
          `> \`/curfew help\` — Show this help`,
          ``,
          `**- How it works:**`,
          `> • Set a start and end time (24h, **UTC**) — Administrator is stripped at the start and restored at the end`,
          `> • Checked every 5 minutes, so changes apply shortly after the scheduled time`,
          `> • **Notify owner** — DM the server owner when curfew starts/ends`,
          `> • **Derank bots** — also strip Administrator from other bots' integration roles (off by default)`,
          `> • The bot's own role is always protected so it can restore permissions afterward`,
        ].join('\n'),
      ),
    );
}
