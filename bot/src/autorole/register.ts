import { logger } from '@/utils/logger';
import { handleAutoroleMemberAdd } from '@/autorole/listeners';

export function registerAutoroleEvents(client: any) {
  client.on('guildMemberAdd', handleAutoroleMemberAdd);
  logger.info('✅ Autorole events registered');
}
