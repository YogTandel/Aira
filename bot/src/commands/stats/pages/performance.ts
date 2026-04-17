import si from 'systeminformation';

export async function getPerformancePage(client: any) {
  const guilds = client.guilds.cache.size;

  let totalMembers = 0;
  let cachedMembers = 0;
  let totalChannels = 0;

  client.guilds.cache.forEach((g: any) => {
    totalMembers += g.memberCount || 0;
    cachedMembers += g.members.cache.size || 0;
    totalChannels += g.channels.cache.size || 0;
  });

  const efficiency = totalMembers > 0 ? ((cachedMembers / totalMembers) * 100).toFixed(1) : '0';

  const cpu = await si.currentLoad();

  return [
    `**- Bot Performance**`,
    `> **Latency**: \`${client.ws.ping}ms\``,
    `> **CPU Load**: \`${cpu.currentLoad.toFixed(1)}%\``,
    `> **Shards**: \`${client.shard?.count || 1}\``,
    `> **Guilds**: \`${guilds}\``,

    ``,
    `**- Cache Statistics**`,
    `> **Users**: \`${totalMembers.toLocaleString()}\``,
    `> **Cached Users**: \`${cachedMembers.toLocaleString()}\``,
    `> **Channels**: \`${totalChannels}\``,
    `> **Cache Efficiency**: \`${efficiency}%\``,

    ``,
    `**- Runtime Info**`,
    `> **Commands Loaded**: \`${client.commands?.size || 0}\``,
    `> **WS Status**: \`${client.ws.status}\``,
    `> **Ping Status**: \`${client.ws.ping < 150 ? 'Excellent' : 'Degraded'}\``,
  ].join('\n');
}
