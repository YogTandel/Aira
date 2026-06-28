import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildNickSuccessUI(
  client: any,
  guild: any,
  target: any,
  moderator: any,
  nickname: string,
  reason?: string | null,
) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  const lines: string[] = [
    `${icons.tick} **Nickname Changed**`,
    '',
    `> **User:** ${target}`,
    `> **New Nickname:** \`${nickname}\``,
    `> **Moderator:** ${moderator}`,
  ];

  if (reason) {
    lines.push(`> **Reason:** ${reason}`);
  }

  lines.push('', "-# The member's nickname has been updated.");

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
