import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import type { PlatformConfig } from '@/commands/social/platformCommand';
import { FALLBACK_ART, safeDiscordMediaUrl } from '@/music/albumArt';
import type { NotifySubscription } from '@/social/notify/db';
import { updateSubscriptionMeta } from '@/social/notify/db';
import {
  getCreatorProfile,
  resolveCreatorProfiles,
  type CreatorProfile,
} from '@/social/notify/resolveCreatorProfile';
import { icons } from '@/utils/icons';

function subscriptionProfileUrl(sub: NotifySubscription): string | undefined {
  switch (sub.platform) {
    case 'youtube':
      if (sub.platformId) {
        return sub.target && !/^UC[\w-]{22}$/i.test(sub.target)
          ? `https://www.youtube.com/@${sub.target}`
          : `https://www.youtube.com/channel/${sub.platformId}`;
      }
      if (/^UC[\w-]{22}$/i.test(sub.target)) {
        return `https://www.youtube.com/channel/${sub.target}`;
      }
      return `https://www.youtube.com/@${sub.target}`;
    case 'twitch':
      return `https://twitch.tv/${sub.target}`;
    case 'kick':
      return `https://kick.com/${sub.target}`;
    case 'x':
      return `https://x.com/${sub.target}`;
    case 'instagram':
      return `https://www.instagram.com/${sub.target}/`;
    default:
      return undefined;
  }
}

function subscriptionSubtitle(sub: NotifySubscription): string | undefined {
  switch (sub.platform) {
    case 'youtube':
      if (sub.target && !/^UC[\w-]{22}$/i.test(sub.target)) return `@${sub.target}`;
      return undefined;
    case 'twitch':
    case 'kick':
    case 'x':
    case 'instagram':
      return `@${sub.target}`;
    default:
      return undefined;
  }
}

function profileFromSubscription(sub: NotifySubscription): CreatorProfile | null {
  if (!sub.displayName) return null;
  return {
    name: sub.displayName,
    iconUrl: safeDiscordMediaUrl(sub.avatarUrl, FALLBACK_ART),
    subtitle: subscriptionSubtitle(sub),
    url: subscriptionProfileUrl(sub),
  };
}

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

  // Prefer cached meta. Only scrape profiles that are missing a display name,
  // and never wait longer than Discord's interaction window.
  const needsFetch = filtered.filter((sub) => !profileFromSubscription(sub));
  const profiles = needsFetch.length
    ? await Promise.race([
        resolveCreatorProfiles(
          platform.platform,
          needsFetch.map((sub) => sub.platformId ?? sub.target),
        ),
        new Promise<Map<string, CreatorProfile>>((resolve) =>
          setTimeout(() => resolve(new Map()), 2_500),
        ),
      ])
    : new Map<string, CreatorProfile>();

  for (const sub of needsFetch) {
    const key = (sub.platformId ?? sub.target).toLowerCase();
    const profile = profiles.get(key);
    if (!profile?.name) continue;

    await updateSubscriptionMeta(sub.id, {
      displayName: profile.name,
      avatarUrl: profile.iconUrl,
      ...(sub.platform === 'youtube' &&
      !sub.platformId &&
      /^UC[\w-]{22}$/i.test(sub.target)
        ? { platformId: sub.target }
        : {}),
    }).catch(() => {});
  }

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
    const profile =
      profileFromSubscription(sub) ??
      getCreatorProfile(profiles, sub.platformId ?? sub.target);
    const iconUrl = safeDiscordMediaUrl(profile.iconUrl, FALLBACK_ART);
    const handle = `@${sub.target}`;
    const nameIsHandle =
      profile.name.replace(/^@/, '').toLowerCase() === sub.target.toLowerCase();

    const lines = [formatCreatorTitle(profile), `> Alerts in <#${sub.channelId}>`];
    if (!nameIsHandle) lines.push(`> ${handle}`);

    container.addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(iconUrl)),
    );
  }

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
    ...(mentionUserId ? { allowedMentions: { users: [mentionUserId] } } : {}),
  };
}
