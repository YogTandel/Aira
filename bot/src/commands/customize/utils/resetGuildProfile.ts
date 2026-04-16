import { Client } from 'discord.js';

export async function resetGuildProfile(client: Client, guildId: string) {
  const guild = await client.guilds.fetch(guildId);
  const me = await guild.members.fetchMe();

  await me.setNickname(null).catch(() => {});

  await client.rest
    .patch(`/guilds/${guildId}/members/@me`, {
      body: {
        avatar: null,
        banner: null,
      },
    })
    .catch(() => {});
}
