import { logger } from '@/utils/logger';
import {
  handleReactionRoleAdd,
  handleReactionRoleRemove,
} from '@/roles/reactionListeners';

export function registerRoleReactionEvents(client: any) {
  client.on('messageReactionAdd', handleReactionRoleAdd);
  client.on('messageReactionRemove', handleReactionRoleRemove);
  logger.info('✅ Role reaction events registered');
}
