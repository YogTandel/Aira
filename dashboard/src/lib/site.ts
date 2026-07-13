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
  /**
   * Same ngrok/VPS HTTPS origin that serves Discord OAuth + /api/* for the dashboard.
   */
  apiBaseUrl: (
    (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim() ||
    (import.meta.env.VITE_TRANSCRIPT_BASE_URL as string | undefined)?.trim() ||
    ''
  ).replace(/\/$/, ''),
  /** Discord application client id (public) — used for bot invite links. */
  discordClientId: (
    (import.meta.env.VITE_DISCORD_CLIENT_ID as string | undefined)?.trim() || ''
  ),
} as const;

export function botInviteUrl(guildId?: string) {
  const clientId = SITE.discordClientId;
  if (!clientId) return SITE.discordInvite;
  const url = new URL('https://discord.com/oauth2/authorize');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('permissions', '8');
  url.searchParams.set('scope', 'bot applications.commands');
  if (guildId) url.searchParams.set('guild_id', guildId);
  url.searchParams.set('disable_guild_select', guildId ? 'true' : 'false');
  return url.toString();
}
