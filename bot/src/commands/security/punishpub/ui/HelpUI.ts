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
import { MAX_FLAG_AMOUNT, PUNISH_PUB_ACCENT } from '@/security/punishPub/constants';

export function buildPunishPubHelpUI(client: any, _user: any, profile?: any) {
  const avatar = getBotAvatar(client, profile);

  return new ContainerBuilder()
    .setAccentColor(PUNISH_PUB_ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.antinuke} **PunishPub**\n\n> Anti-advertising — flag invite / link spam, then ban, kick, or mute once the limit is hit.`,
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
          `> \`/security punishpub config\` — Enable/disable and set flags + punishment`,
          `> \`/security punishpub help\` — Show this help`,
          `> Prefix: \`punishpub <on|off> [amount] [ban|kick|mute]\``,
          `> Prefix help: \`punishpub help\``,
          ``,
          `**- Options:**`,
          `> • **status** — \`ON\` / \`OFF\` (Administrator only)`,
          `> • **amount** — Max flags before punishment (1–${MAX_FLAG_AMOUNT})`,
          `> • **punishement** — \`BAN\` / \`KICK\` / \`MUTE\``,
          ``,
          `**- How it works:**`,
          `> • Deletes Discord invites and non-whitelisted links`,
          `> • Each hit adds a flag for that member`,
          `> • At the threshold, the configured punishment is applied and flags reset`,
          `> • Admins, Manage Server, the owner, and extraowners are exempt`,
          ``,
          `> Example: \`/security punishpub config status:ON amount:3 punishement:MUTE\``,
        ].join('\n'),
      ),
    );
}
