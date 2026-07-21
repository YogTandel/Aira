import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildInvitesHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.utility} **Invite Tracking Commands**`),
          new TextDisplayBuilder().setContent(
            [
              `Track who invited members and rank inviters.`,
              ``,
              `> \`${p}invites invites [member]\` — View invite stats`,
              `> \`${p}invites leaderboard\` — Top inviters`,
              `> \`${p}invites add member amount\` — Add bonus invites (Admin)`,
              `> \`${p}invites remove member amount\` — Remove invites (Admin)`,
              `> \`${p}invites reset\` — Wipe all invite data (Admin)`,
              `> \`${p}invites help\` — Show this help`,
              ``,
              `**Permissions:** Manage Guild for tracking · Administrator for admin commands`,
              `**Aliases:** \`inv\`, \`invlb\``,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
