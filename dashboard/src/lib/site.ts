export const SITE = {
  name: 'Aira',
  tagline: 'Your all-in-one Discord companion',
  description:
    'Music, moderation, temp voice, logging, and more — built for communities that want power without clutter.',
  url: 'https://airahq.vercel.app',
  discordInvite: 'https://discord.gg/DgVYYukE83',
  supportEmail: 'support@aira.bot',
  lastUpdated: 'July 4, 2026',
  /** Public Cloudinary cloud name used for ticket transcript HTML. */
  cloudinaryCloudName:
    (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME as string | undefined)?.trim() || '',
} as const;
