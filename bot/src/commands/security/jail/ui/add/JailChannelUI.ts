import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailChannelUI(client: any, target: any, moderator: any, reason: string) {
  /**
   * HANDLE AVATAR SAFELY
   */
  let avatar: string;

  if (typeof target === 'string') {
    const user = client.users.cache.get(target.replace(/[<@!>]/g, ''));
    avatar = user?.displayAvatarURL({ size: 1024 }) || client.user.displayAvatarURL();
  } else {
    avatar = target.displayAvatarURL({ size: 1024 });
  }

  return (
    new ContainerBuilder()
      /**
       * MAIN SECTION
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              [
                `**- You have been jailed**`,
                ``,
                `> ${target}, you have been quarantined by ${moderator}.`,
                ``,
                `> **Reason:** ${reason || 'No reason provided'}`,
              ].join('\n'),
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
      )

      /**
       * DIVIDER
       */
      .addSeparatorComponents()

      /**
       * INFO SECTION
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- What happens now?**`,
            `> You can only see and message in this channel`,
            `> All your roles have been temporarily removed`,
            `> You cannot access any other channels`,
            ``,
            `**- What should you do?**`,
            `> Please write an apology or explanation here to be considered for release.`,
            `> Server staff will review your case.`,
          ].join('\n'),
        ),
      )
  );
}
