import { handleRankMessage } from '@/rank/listeners';

export function registerRankEvents(client: any) {
  client.on('messageCreate', handleRankMessage);
}
