import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import type { PlatformConfig } from '@/commands/social/platformCommand';
import type { NotifySubscription } from '@/social/notify/db';
import {
  getCreatorProfile,
  resolveCreatorProfiles,
  type CreatorProfile,
} from '@/social/notify/resolveCreatorProfile';
import { icons } from '@/utils/icons';

const FALLBACK_ICON = 'https://cdn.discordapp.com/embed/avatars/0.png';

function formatCreatorTitle(profile: CreatorProfile): string {
  if (profile.url) return `[**${profile.name}**](${profile.url})`;
  return `**${profile.name}**`;
}

function platformIcon(platform: PlatformConfig['platform']): string {
  const map = {
    youtube: icons.youtube,
    twitch: icons.twitch,
    kick: icons.kick,
    x: icons.x,
    instagram: icons.instagram,
  } as const;
  return map[platform];
}

export async function buildSubscriptionListUI(
  platform: PlatformConfig,
  subs: NotifySubscription[],
  mentionUserId?: string,
) {
  const filtered = subs.filter((s) => s.platform === platform.platform && s.enabled);
  const profiles = await resolveCreatorProfiles(
    platform.platform,
    filtered.map((sub) => sub.target),
  );

  const container = new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        mentionUserId ? `<@${mentionUserId}>` : null,
        `${platformIcon(platform.platform)} **${platform.label} subscriptions**`,
        '',
        filtered.length
          ? `> ${filtered.length} active subscription${filtered.length === 1 ? '' : 's'}`
          : '> No active subscriptions in this server.',
      ]
        .filter(Boolean)
        .join('\n'),
    ),
  );

  for (const sub of filtered) {
    const profile = getCreatorProfile(profiles, sub.target);
    const lines = [formatCreatorTitle(profile), `> Alerts in <#${sub.channelId}>`];
    if (profile.subtitle?.startsWith('@')) lines.push(`> ${profile.subtitle}`);

    container.addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(profile.iconUrl ?? FALLBACK_ICON),
        ),
    );
  }

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    ...(mentionUserId ? { allowedMentions: { users: [mentionUserId] } } : {}),
  };
}
