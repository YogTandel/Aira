import {
  ContainerBuilder,
  TextDisplayBuilder,
  MediaGalleryBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

/**
 * Success UI — shows the stolen emoji/sticker.
 */
export function buildStealSuccessUI(
  type: 'emoji' | 'sticker',
  name: string,
  imageUrl?: string,
) {
  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `${icons.tick} **${type === 'emoji' ? 'Emoji' : 'Sticker'} Added**`,
        ``,
        `> **Name:** \`${name}\``,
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

/**
 * Error UI.
 */
export function buildStealErrorUI(title: string, description: string) {
  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [`${icons.cross} **${title}**`, ``, `> ${description}`].join('\n'),
    ),
  );
}
