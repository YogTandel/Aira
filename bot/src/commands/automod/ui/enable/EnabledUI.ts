import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildAutomodEnabledUI(client: any, guild: any, user: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.tick} Automod Enabled**`,
            `> Auto Moderation system is now active.`,
            `> Your server is protected using Discord AutoMod rules.`,
            ``,
            `**- Active Protections:**`,
            `> - Keyword filtering`,
            `> - Spam & mention protection`,
            `> - Built-in content filters`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
