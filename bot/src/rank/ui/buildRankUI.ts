import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export function buildRankUI(
  target: { username: string; displayAvatarURL: () => string },
  level: number,
  xp: number,
  xpTotal: number,
) {
  const xpNeeded = level * 500;

  const lines = [
    `${icons.rank} **${target.username}'s Rank**`,
    ``,
    `> **Level:** ${level}`,
    `> **XP:** ${xp.toLocaleString()} / ${xpNeeded.toLocaleString()}`,
    `> **Total XP:** ${xpTotal.toLocaleString()}`,
  ].join('\n');

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(target.displayAvatarURL())),
  );
}
