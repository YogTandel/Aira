import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildWhitelistListUI(client: any, guild: any, users: any[], roles: any[]) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL();

  const userList =
    users.length === 0
      ? '> None'
      : users.map((u, i) => `> \`${i + 1}.\` <@${u.userId}>`).join('\n');

  const roleList =
    roles.length === 0
      ? '> None'
      : roles.map((r, i) => `> \`${i + 1}.\` <@&${r.roleId}>`).join('\n');

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.shield} Automod Whitelist**`,
              ``,
              `> Users: **${users.length}**`,
              `> Roles: **${roles.length}**`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )

    .addSeparatorComponents()

    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [`**Users**`, userList, ``, `**Roles**`, roleList].join('\n'),
      ),
    );
}
