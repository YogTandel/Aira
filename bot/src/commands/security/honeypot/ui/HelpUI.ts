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
import { HONEYPOT_ACCENT, HONEYPOT_THUMBNAIL } from '@/security/honeypot/constants';

export function buildHoneypotHelpUI(client: any, _user: any, profile?: any) {
  const avatar = getBotAvatar(client, profile) || HONEYPOT_THUMBNAIL;

  return new ContainerBuilder()
    .setAccentColor(HONEYPOT_ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.antinuke} **Honeypot**\n\n> Trap spam bots in a decoy channel. Anyone who posts there is softbanned (or banned).`,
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
          `> \`/security honeypot config\` — Configure the trap channel, logs, and action`,
          `> \`/security honeypot help\` — Show this help`,
          ``,
          `**- How it works:**`,
          `> • Pick (or auto-create) a \`honeypot\` decoy channel — real members should never post there`,
          `> • Anyone who does gets a **softban** (ban + unban) that purges their recent messages, or a permanent **ban**`,
          `> • Softban / Ban / Disabled (track only)`,
          `> • Admins, Manage Server, Ban Members, Kick Members, and the server owner are exempt`,
          `> • Opening config on a server that already has honeypot enabled refreshes the trap warning UI`,
        ].join('\n'),
      ),
    );
}
