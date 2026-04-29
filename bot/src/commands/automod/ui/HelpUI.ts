import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export function buildAutomodHelpUI(client: any, guild: any, user: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return (
    new ContainerBuilder()

      /**
       * HEADER
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              [
                `**- ${icons.shield} Auto Moderation System**`,
                `> Manage Discord's built-in automod system with advanced controls.`,
                `> Protect your server from spam, abuse, and unwanted content.`,
              ].join('\n'),
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
      )

      /**
       * COMMANDS
       */
      .addSeparatorComponents()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.others} Commands**`,
            `> \`automod enable\` → Enable automod system`,
            `> \`automod disable\` → Disable automod system`,
            `> \`automod config\` → Configure automod rules`,
            `> \`automod punishment\` → Set punishment type`,
            `> \`automod whitelist\` → Manage whitelist`,
            `**Whitelist Subcommands:**`,
            `> \`automod wl user add/remove\` → Manage user whitelist`,
            `> \`automod wl role add/remove\` → Manage role whitelist`,
            `> \`automod wl list\` → View all whitelisted targets`,
          ].join('\n'),
        ),
      )

      /**
       * FEATURES
       */
      .addSeparatorComponents()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.info} Features**`,
            `> - Keyword filtering (custom words & regex)`,
            `> - Built-in filters (profanity, slurs, sexual content)`,
            `> - Mention spam & raid protection`,
            `> - Advanced punishment system (block / timeout / alert)`,
            `> - Role & user whitelist system`,
            `> - Fully integrated with Discord AutoMod`,
          ].join('\n'),
        ),
      )

      /**
       * FOOTER
       */
      .addSeparatorComponents()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent([`Requested by ${user}`].join('\n')),
      )
  );
}
