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
  buildNoMediaMessage,
  buildProfileMediaButtonId,
  formatUserDisplay,
  getMediaUrl,
  getTypeTitle,
  getViewLabel,
  hasGlobalAsset,
  hasServerAsset,
  type ProfileMediaType,
  type ProfileMediaView,
} from '@/commands/utility/shared/profileMedia';

function getMentionOptions(mentionUser: boolean) {
  return mentionUser
    ? { allowedMentions: { parse: ['users'] as const } }
    : { allowedMentions: { parse: [] as const } };
}

export function buildProfileMediaUI(
  type: ProfileMediaType,
  user: any,
  member: any | null,
  view: ProfileMediaView,
  guildId: string | null,
  mentionUser = false,
) {
  const url = getMediaUrl(type, view, user, member);
  const mentionOpts = getMentionOptions(mentionUser);

  if (!url) {
    return {
      components: [
        new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(buildNoMediaMessage(type, user, mentionUser)),
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      ...mentionOpts,
    };
  }

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.user} **${user.username}'s ${getTypeTitle(type)}**`,
          ),
          new TextDisplayBuilder().setContent(
            `> Showing **${getViewLabel(type, view)}** for ${formatUserDisplay(user, mentionUser)}`,
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            user.displayAvatarURL({ size: 512 }) ?? user.defaultAvatarURL,
          ),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems({
        media: { url },
      }),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    );

  const buttons: ButtonBuilder[] = [];

  if (member && hasServerAsset(type, member)) {
    buttons.push(
      new ButtonBuilder()
        .setCustomId(buildProfileMediaButtonId(type, user.id, guildId, 'server', mentionUser))
        .setLabel(type === 'avatar' ? 'Server Avatar' : 'Server Banner')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji(icons.server)
        .setDisabled(view === 'server'),
    );
  }

  if (hasGlobalAsset(type, user)) {
    buttons.push(
      new ButtonBuilder()
        .setCustomId(buildProfileMediaButtonId(type, user.id, guildId, 'global', mentionUser))
        .setLabel(type === 'avatar' ? 'Global Avatar' : 'Global Banner')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('🌐')
        .setDisabled(view === 'global'),
    );
  }

  buttons.push(
    new ButtonBuilder()
      .setLabel('Open in Browser')
      .setStyle(ButtonStyle.Link)
      .setURL(url),
  );

  container.addActionRowComponents(new ActionRowBuilder<ButtonBuilder>().addComponents(...buttons));

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    ...mentionOpts,
  };
}
