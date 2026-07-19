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
import { SCAM_ACCENT } from '@/security/scamShield/constants';

export function buildScamHelpUI(client: any, _user: any, profile?: any) {
  const avatar = getBotAvatar(client, profile);

  return new ContainerBuilder()
    .setAccentColor(SCAM_ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.shield} **Scam Image Shield**\n\n> Catch scam images with perceptual hashing and OCR, then softban or timeout the sender.`,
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
          `> \`/scam setup\` — Configure logging, action, and flagging`,
          `> \`/scam help\` — Show this help`,
          ``,
          `**- How it works:**`,
          `> • **Hashing** — Known scam images matched by pHash and deleted immediately`,
          `> • **OCR** — New variants scanned for scam text (optional)`,
          `> • **Shared hash DB** — Hashes learned from any Aira server help every other server`,
          `> • **Softban** — Ban then immediate unban (clears recent messages)`,
          `> • **Timeout** — Mute the user for a chosen duration`,
          ``,
          `> Set a log channel in \`/scam setup\` to enable the shield.`,
        ].join('\n'),
      ),
    );
}
