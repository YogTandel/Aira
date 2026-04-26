import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailRemoveSuccessUI(client: any, target: string, moderator: string) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.tick} User Released from Jail**`,
            ``,
            `> **User:** ${target}`,
            `> **Released by:** ${moderator}`,
            `> **Time:** <t:${Math.floor(Date.now() / 1000)}:F>`,
            ``,
            `> -# Their roles have been restored successfully.`,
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
