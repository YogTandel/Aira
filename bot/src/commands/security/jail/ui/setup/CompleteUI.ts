import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailSetupCompleteUI(client: any, roleId: string, channelId: string) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `**- Jail System Setup Complete**\n> The jail system has been successfully configured!`,
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            client.guilds.cache.first()?.iconURL({ size: 1024 }) || client.user.displayAvatarURL(),
          ),
        ),
    )

    .addSeparatorComponents()

    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- Configuration:**`,
          `> **Quarantine Role:** <@&${roleId}>`,
          `> **Jail Channel:** <#${channelId}>`,
          `> **Status:** Enabled`,
          ``,
          `> **Important Reminder:**`,
          `> Make sure my role is positioned **above** all user roles.`,
          `> Otherwise I cannot jail higher roles.`,
          ``,
          `> -# Use \`jail @user [reason]\` to start.`,
        ].join('\n'),
      ),
    );
}
