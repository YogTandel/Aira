import WebSocket from 'ws';
import { Client } from 'discord.js';
import { logger } from '@/utils/logger';

let ws: WebSocket | null = null;
let lastPing = 0;
let latency = -1;
let interval: NodeJS.Timeout | null = null;

let enabled = false; // 🔥 track connection state

export function connectWS(client: Client) {
  ws = new WebSocket('ws://localhost:3001');

  ws.on('open', () => {
    enabled = true;
    logger.info('🌐 WS connected');

    ws?.send(
      JSON.stringify({
        type: 'BOT_READY',
        guilds: client.guilds.cache.size,
        botId: client.user?.id,
      }),
    );

    interval = setInterval(() => {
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
    if (enabled) {
      logger.warn('⚠️ WS disconnected');
    }

    enabled = false;
    latency = -1;

    if (interval) clearInterval(interval);

    setTimeout(() => connectWS(client), 10000); // slower retry
  });

  ws.on('error', () => {
    // 🔥 SILENT FAIL (IMPORTANT)
    // no spam logs
  });
}

export function getWSLatency() {
  return latency;
}
