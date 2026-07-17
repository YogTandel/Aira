import { logger } from '@/utils/logger';
import { handleGreetingMemberAdd, handleGreetingMemberRemove } from '@/greeting/listeners';

export function registerGreetingEvents(client: any) {
  client.on('guildMemberAdd', handleGreetingMemberAdd);
  client.on('guildMemberRemove', handleGreetingMemberRemove);
  logger.info('✅ Greeting events registered');
}
