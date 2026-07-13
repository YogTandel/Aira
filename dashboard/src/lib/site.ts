export const SITE = {
  name: 'Aira',
  tagline: 'Your all-in-one Discord companion',
  description:
    'Music, moderation, temp voice, logging, and more — built for communities that want power without clutter.',
  url: 'https://airahq.vercel.app',
  discordInvite: 'https://discord.gg/DgVYYukE83',
  supportEmail: 'support@aira.bot',
  lastUpdated: 'July 4, 2026',
  /**
   * Public HTTPS base for ticket transcript HTML (ngrok → aira-webhooks → bot).
   * Example: https://your-domain.ngrok-free.dev
   */
  transcriptBaseUrl: (
    (import.meta.env.VITE_TRANSCRIPT_BASE_URL as string | undefined)?.trim() || ''
  ).replace(/\/$/, ''),
} as const;
