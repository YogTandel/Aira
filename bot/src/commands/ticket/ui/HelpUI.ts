import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildTicketHelpUI(prefix: string, avatar: string) {
  const p = prefix || '/';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.ticket} **Ticket Commands**`),
          new TextDisplayBuilder().setContent(
            [
              `**Setup & management**`,
              `> \`${p}ticket setup\` — Create a ticket panel`,
              `> \`${p}ticket panel\` — Send / resend panel`,
              `> \`${p}ticket settings\` — Manage existing panels`,
              `> \`${p}ticket delete-panel name:\` — Remove a panel by name`,
              `> \`${p}ticket naming\` — Configure channel naming`,
              ``,
              `**In-ticket**`,
              `> \`${p}ticket add\` — Add user/role to ticket`,
              `> \`${p}ticket remove\` — Remove user/role`,
              `> \`${p}ticket close\` — Close & send transcript card + HTML`,
              `> \`${p}ticket rename\` — Rename ticket channel`,
              `> \`${p}ticket delete\` — Delete ticket channel`,
              `> \`${p}ticket transcript\` — Generate transcript card + HTML download`,
              ``,
              `**Stats**`,
              `> \`${p}ticket stats\` — Server ticket statistics`,
              `> \`${p}ticket leaderboard\` — Staff leaderboard`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );
}
