import { logger } from '@/utils/logger';
import {
  bootstrapInviteCache,
  handleGuildCreateInvites,
  handleInviteCreate,
  handleInviteDelete,
  handleInviteMemberAdd,
  handleInviteMemberRemove,
} from '@/invites/listeners';

export function registerInviteEvents(client: any) {
  client.once('clientReady', () => void bootstrapInviteCache(client));

  client.on('inviteCreate', handleInviteCreate);
  client.on('inviteDelete', handleInviteDelete);
  client.on('guildMemberAdd', handleInviteMemberAdd);
  client.on('guildMemberRemove', handleInviteMemberRemove);
  client.on('guildCreate', handleGuildCreateInvites);

  logger.info('✅ Invite tracking events registered');
}
