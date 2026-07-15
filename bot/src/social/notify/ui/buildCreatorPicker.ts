import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { FALLBACK_ART, safeDiscordMediaUrl } from '@/music/albumArt';
import type { NotifyPlatform } from '@/social/notify/db';
import { instagramAvatarForDiscord } from '@/social/notify/instagramAvatar';
import type { CreatorSuggestion } from '@/social/notify/search/types';

type PickerConfig = {
  platform: NotifyPlatform;
  label: string;
};

export function buildCreatorPickerUI(
  config: PickerConfig,
  results: CreatorSuggestion[],
  intro?: string,
) {
  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      intro ??
        `**Pick a ${config.label} creator**\n> Discord search only shows names — here you can see profile pictures.`,
    ),
  );

  for (const item of results.slice(0, 8)) {
    const lines = [`**${item.name}**`];
    if (item.subtitle) lines.push(`> ${item.subtitle}`);

    const thumb =
      config.platform === 'instagram'
        ? instagramAvatarForDiscord(item.value, item.iconUrl)
        : safeDiscordMediaUrl(item.iconUrl, FALLBACK_ART);

    container.addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(thumb)),
    );

    container.addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`social_pick:${config.platform}:${encodeURIComponent(item.value)}`)
          .setLabel('Subscribe')
          .setStyle(ButtonStyle.Success),
      ),
    );
  }

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  };
}
