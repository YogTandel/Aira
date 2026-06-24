import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUnmuteVoiceSuccessUI(
  client: any,
  guild: any,
  target: any,
  moderator: any,
  reason?: string | null,
) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  const lines: string[] = [
    `${icons.tick} **Member Voice Unmuted**`,
    '',
    `> **User:** ${target}`,
    `> **Moderator:** ${moderator}`,
  ];

  if (reason) {
    lines.push(`> **Reason:** ${reason}`);
  }

  lines.push('', '-# This user can now join and speak in voice channels again.');

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
