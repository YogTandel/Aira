import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailSuccessUI(client: any, target: any, reason: string, author: any) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `- ${icons.tick} **User Jailed Successfully**`,
            ``,
            `> **User:** ${target}`,
            `> **Reason:** ${reason || 'No reason'}`,
            `> **Jailed by:** ${author}`,
            `> **Time:** <t:${Math.floor(Date.now() / 1000)}:F>`,
            ``,
            `> -# User is now quarantined.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(target.displayAvatarURL({ size: 512 }))),
  );
}
