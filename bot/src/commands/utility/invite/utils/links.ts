import { env } from '@/config/env';

export const SUPPORT_SERVER_URL = 'https://discord.gg/DgVYYukE83';

/** Administrator permissions — matches existing onboarding / mention flows */
const INVITE_PERMISSIONS = '8';

export function buildBotInviteUrl(clientId?: string) {
  const id = clientId ?? env.CLIENT_ID;
  return `https://discord.com/oauth2/authorize?client_id=${id}&permissions=${INVITE_PERMISSIONS}&scope=bot`;
}
