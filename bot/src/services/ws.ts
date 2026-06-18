import WebSocket from 'ws';
import { env } from '@/config/env';
import { Client } from 'discord.js';
import { logger } from '@/utils/logger';

let ws: WebSocket | null = null;
let lastPing = 0;
let latency = -1;
let pingInterval: NodeJS.Timeout | null = null;
let reconnectTimeout: NodeJS.Timeout | null = null;
let connectedOnce = false;

function clearTimers() {
  if (pingInterval) clearInterval(pingInterval);
  if (reconnectTimeout) clearTimeout(reconnectTimeout);

  pingInterval = null;
  reconnectTimeout = null;
}

function scheduleReconnect(client: Client) {
  if (!env.WS_URL || reconnectTimeout) return;

  reconnectTimeout = setTimeout(() => {
    reconnectTimeout = null;
    connectWS(client);
  }, 10000);
}

export function connectWS(client: Client) {
  if (!env.WS_URL) {
    logger.info('🌐 WS disabled: WS_URL is not configured');
    return;
  }

  if (ws?.readyState === WebSocket.OPEN || ws?.readyState === WebSocket.CONNECTING) return;

  ws = new WebSocket(env.WS_URL);

  ws.on('open', () => {
    connectedOnce = true;
    latency = -1;
    logger.info(`🌐 WS connected: ${env.WS_URL}`);

    ws?.send(
      JSON.stringify({
        type: 'BOT_READY',
        guilds: client.guilds.cache.size,
        botId: client.user?.id,
      }),
    );

    pingInterval = setInterval(() => {
      if (!ws || ws.readyState !== WebSocket.OPEN) return;

      lastPing = Date.now();
      ws.send(JSON.stringify({ type: 'PING' }));
    }, 5000);
  });

  ws.on('message', (msg) => {
    try {
      const data = JSON.parse(msg.toString());

      if (data.type === 'PONG') {
        latency = Date.now() - lastPing;
      }
    } catch {}
  });

  ws.on('close', () => {
    if (connectedOnce) {
      logger.warn('⚠️ WS disconnected');
    }

    ws = null;
    latency = -1;
    clearTimers();
    scheduleReconnect(client);
  });

  ws.on('error', () => {
    latency = -1;
  });
}

export function getWSLatency() {
  return latency;
}
