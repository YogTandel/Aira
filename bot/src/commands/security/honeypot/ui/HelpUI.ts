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
import { HONEYPOT_ACCENT } from '@/security/honeypot/constants';

export function buildHoneypotHelpUI(client: any, _user: any, profile?: any) {
  const avatar = getBotAvatar(client, profile);

  return new ContainerBuilder()
    .setAccentColor(HONEYPOT_ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.antinuke} **Honeypot**\n\n> Trap raiders and spam bots in a decoy channel, then auto-punish anyone who posts there.`,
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
          `> \`/honeypot config\` — Configure the trap channel, logs, and action`,
          `> \`/honeypot help\` — Show this help`,
          ``,
          `**- How it works:**`,
          `> • Pick (or auto-create) a decoy channel — legitimate members should never post there`,
          `> • Anyone who does gets their recent messages deleted and the configured action applied`,
          `> • **Kick** / **Ban** / **Cleanup only** (no punishment, just deletes messages)`,
          `> • Admins, Manage Server, Ban Members, Kick Members, and the server owner are exempt`,
          ``,
          `> Set a logs channel in \`/honeypot config\` before enabling.`,
        ].join('\n'),
      ),
    );
}
