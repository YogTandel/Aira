import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildPrefixSuccessUI(client: any, guild: any, newPrefix: string) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.tick} **Prefix Updated**`,
            ``,
            `> The prefix for this server has been changed to \`${newPrefix}\``,
            `> Use \`${newPrefix}help\` to see all commands.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}

export function buildPrefixResetSuccessUI(client: any, guild: any, defaultPrefix: string) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.tick} **Prefix Reset**`,
            ``,
            `> The prefix for this server has been reset to \`${defaultPrefix}\``,
            `> Use \`${defaultPrefix}help\` to see all commands.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
