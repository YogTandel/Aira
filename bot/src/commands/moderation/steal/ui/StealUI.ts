import {
  ContainerBuilder,
  MediaGalleryBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildStealSuccessUI(
  type: 'emoji' | 'sticker',
  name: string,
  imageUrl?: string,
  mention?: string,
) {
  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `${icons.tick} **${type === 'emoji' ? 'Emoji' : 'Sticker'} Added**`,
        ``,
        mention ? `> ${mention}` : `> **Name:** \`${name}\``,
        `> Successfully added to this server.`,
      ].join('\n'),
    ),
  );

  if (imageUrl) {
    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({
        media: { url: imageUrl },
      }),
    );
  }

  return container;
}

export function buildStealErrorUI(title: string, description: string) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`${icons.cross} **${title}**`, ``, `> ${description}`].join('\n'),
    ),
  );
}

export function buildStealHelpUI(client: any, prefix = '/') {
  const icon = client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `## ${icons.fun} Steal Command Help`,
            ``,
            `> Easily add custom emotes to your Discord server from other servers or 7TV.`,
            `> Steal emotes from messages or add them directly by URL or emoji.`,
            ``,
            `**- Commands**`,
            `> \`${prefix}steal add <source>\` — Add an emote from Discord or 7TV`,
            `> \`${prefix}steal help\` — Show this help message`,
            ``,
            `**- Supported sources**`,
            `> Discord emoji from another server (\`<:name:id>\`)`,
            `> 7TV emote URL (\`https://7tv.app/emotes/...\`)`,
            ``,
            `**- Context menu**`,
            `> Right-click a message → **Apps** → **Steal Emote/Sticker**`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
