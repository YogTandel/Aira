import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import {
  getServerMediaLabel,
  getServerMediaTitle,
  getServerMediaUrl,
  type ServerMediaType,
} from '@/commands/utility/shared/serverMedia';

export function buildServerMediaUI(guild: any, type: ServerMediaType) {
  const url = getServerMediaUrl(guild, type);
  const label = getServerMediaLabel(type);

  if (!url) {
    return {
      components: [
        new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.cross} **No ${getServerMediaTitle(type)}**\n\n> **${guild.name}** does not have a server ${label} set.`,
          ),
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] as const },
    };
  }

  const icon = guild.iconURL({ size: 512 }) ?? 'https://cdn.discordapp.com/embed/avatars/0.png';

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.server} **${guild.name}'s ${getServerMediaTitle(type)}**`),
          new TextDisplayBuilder().setContent(`> Server ${label} for **${guild.name}**`),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addMediaGalleryComponents(new MediaGalleryBuilder().addItems({ media: { url } }))
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setLabel('Open in Browser').setStyle(ButtonStyle.Link).setURL(url),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] as const },
  };
}
