import { getWSLatency } from '@/services/ws';
import { measureDB, measureAPI } from '@/services/metrics';

export async function getMetrics(client: any, start: number) {
  const ws = Math.round(client.ws.ping);
  const response = Date.now() - start;

  const [db, api] = await Promise.all([measureDB(), measureAPI()]);

  const wsInternal = getWSLatency();

  const status = ws < 100 && db !== -1 ? 'Excellent (100%)' : ws < 200 ? 'Good (85%)' : 'Degraded';

  return {
    status,
    response,
    ws,
    db,
    api,
    wsInternal,
  };
}
