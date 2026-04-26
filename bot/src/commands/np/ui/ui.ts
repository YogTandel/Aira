import { getBotAvatar } from '@/utils/getBotProfile';
import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

export function buildNPContainer(
  client: any,
  title: string,
  description: string,
  user: any,
  profile?: any,
) {
  const timestamp = Math.floor(Date.now() / 1000);
  const avatar = getBotAvatar(client, profile);

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`## ${title}`),
          new TextDisplayBuilder().setContent(description),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# No Prefix Users Update <t:${timestamp}:F>`),
    );
}
