import { env } from '@/config/env';

export const SUPPORT_SERVER_URL = 'https://discord.gg/DgVYYukE83';
export const WEBSITE_URL = 'https://airahq.vercel.app';
export const WEBSITE_COMMANDS_URL = `${WEBSITE_URL}/commands`;
export const WEBSITE_TRANSCRIPTS_URL = `${WEBSITE_URL}/transcripts`;

/** Administrator permissions — matches existing onboarding / mention flows */
const INVITE_PERMISSIONS = '8';

export function buildBotInviteUrl(clientId?: string) {
  const id = clientId ?? env.CLIENT_ID;
  return `https://discord.com/oauth2/authorize?client_id=${id}&permissions=${INVITE_PERMISSIONS}&scope=bot`;
}
