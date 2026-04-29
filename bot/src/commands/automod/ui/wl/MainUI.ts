import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildAutomodWhitelistMainUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL();

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.shield} Automod Whitelist**`,
            ``,
            `> Manage users and roles that bypass automod.`,
            ``,
            `**Commands:**`,
            `- \`automod wl user_add <user>\``,
            `- \`automod wl user_remove <user>\``,
            `- \`automod wl role_add <role>\``,
            `- \`automod wl role_remove <role>\``,
            `- \`automod wl list\``,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
