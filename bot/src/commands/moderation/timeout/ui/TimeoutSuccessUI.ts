import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildTimeoutSuccessUI(
  target: any,
  duration: string,
  expiresAt: number,
  moderator: any,
  reason?: string,
) {
  const avatar = target.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.tick} **Member Muted**`,
            ``,
            `> **User:** <@${target.id}>`,
            `> **Duration:** \`${duration}\``,
            `> **Expires:** <t:${expiresAt}:R>`,
            `> **Reason:** ${reason || 'No reason provided'}`,
            `> **By:** <@${moderator.id}>`,
            ``,
            `-# Member cannot send messages until the timeout expires`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
  );
}
