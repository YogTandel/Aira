export function getStatsPage(client: any) {
  return `**- Aira Stats**
> **Servers**: \`${client.guilds.cache.size}\`
> **Users**: \`${client.users.cache.size}\`
> **Channels**: \`${client.channels.cache.size}\`
> **Commands**: \`${client.commands?.size || 0}\`

**- Technical Info**
> **Node**: \`${process.version}\`
> **Discord.js**: \`v14\`
> **Latency**: \`${client.ws.ping}ms\``;
}
