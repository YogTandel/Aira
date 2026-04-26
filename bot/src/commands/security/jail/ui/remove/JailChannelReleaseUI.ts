import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailChannelReleaseUI(client: any, target: string, moderator: string) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.tick} Released from Jail**`,
            ``,
            `> ${target}, you have been released from jail by ${moderator}.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(
          client.users.cache.get(target.replace(/[<@>]/g, ''))?.displayAvatarURL({
            size: 1024,
          }) || client.user.displayAvatarURL(),
        ),
      ),
  );
}
