import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildMuteTextSuccessUI(
  client: any,
  guild: any,
  target: any,
  moderator: any,
  reason?: string | null,
  time?: number | null,
) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  const lines: string[] = [
    `${icons.tick} **Member Text Muted**`,
    '',
    `> **User:** ${target}`,
    `> **Moderator:** ${moderator}`,
  ];

  if (reason) {
    lines.push(`> **Reason:** ${reason}`);
  }

  if (time) {
    const unit = time >= 60 ? 'seconds' : 'seconds';
    lines.push(`> **Duration:** ${time} seconds`);
    lines.push(`> **Status:** Temporary Mute`);
  } else {
    lines.push(`> **Status:** Permanent Mute`);
  }

  lines.push('', '-# This user can no longer send messages in text channels.');

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
