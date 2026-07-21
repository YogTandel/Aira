import { logger } from '@/utils/logger';
import { handleSuggestionMessage } from '@/suggestions/listeners';

export function registerSuggestionEvents(client: any) {
  client.on('messageCreate', async (message: any) => {
    await handleSuggestionMessage(message);
  });
  logger.info('✅ Suggestion events registered');
}
