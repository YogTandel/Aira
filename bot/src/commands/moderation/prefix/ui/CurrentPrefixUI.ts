import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildPrefixCurrentUI(client: any, guild: any, currentPrefix: string) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.info} **Current Prefix**`,
            ``,
            `> The current prefix for this server is \`${currentPrefix}\``,
            `> Use \`${currentPrefix}help\` to see all commands.`,
            `> Use \`/prefix set <prefix>\` or \`${currentPrefix}prefix set <prefix>\` to change it.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
