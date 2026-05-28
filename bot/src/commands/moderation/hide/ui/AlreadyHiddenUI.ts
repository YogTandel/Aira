import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildAlreadyHiddenUI(client: any, guild: any, channel: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- Channel Already Hidden**`,
            `> **Channel:** <#${channel.id}>`,
            `> This channel is already hidden from @everyone.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
