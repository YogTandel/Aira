import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export async function buildExtraOwnerListUI(client: any, guild: any, data: any[]) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL();

  /**
   * FETCH USERS PROPERLY
   */
  const listArr = await Promise.all(
    data.map(async (u, i) => {
      let user = client.users.cache.get(u.userId);

      // 🔥 fallback fetch
      if (!user) {
        try {
          user = await client.users.fetch(u.userId);
        } catch {
          user = null;
        }
      }

      const name = user ? `**${user.username}**` : `Unknown User`;

      return [
        `> \`${String(i + 1).padStart(2, '0')}.\` ${name}`,
        `>     Mention: <@${u.userId}>`,
        `>     ID: \`${u.userId}\``,
      ].join('\n');
    }),
  );

  const list = listArr.join('\n\n');

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [`**- ${icons.crown} Extra Owners List**`, ``, `> Total: **${data.length}**`].join(
              '\n',
            ),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addSeparatorComponents()
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(list));
}
