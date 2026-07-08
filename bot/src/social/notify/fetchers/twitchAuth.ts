import { socialNotifyConfig } from '@/social/embed/config';
import { fetchJson } from '@/social/notify/fetchers/http';

let cachedToken: { value: string; expiresAt: number } | null = null;

export async function getTwitchToken(): Promise<string> {
  if (cachedToken && cachedToken.expiresAt > Date.now()) return cachedToken.value;

  if (!socialNotifyConfig.twitchClientId || !socialNotifyConfig.twitchClientSecret) {
    throw new Error('TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET are required');
  }

  const body = new URLSearchParams({
    client_id: socialNotifyConfig.twitchClientId,
    client_secret: socialNotifyConfig.twitchClientSecret,
    grant_type: 'client_credentials',
  });

  const data = await fetchJson<{ access_token: string; expires_in: number }>(
    'https://id.twitch.tv/oauth2/token',
    { method: 'POST', body, headers: { 'Content-Type': 'application/x-www-form-urlencoded' } },
  );

  cachedToken = {
    value: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000 - 60_000,
  };
  return cachedToken.value;
}
