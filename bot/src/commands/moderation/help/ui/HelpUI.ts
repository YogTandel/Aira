import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildModerationHelpUI(client: any, guild: any, user: any) {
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
                `**- ${icons.mod} Moderation**`,
                `> Powerful tools to manage and control your server efficiently.`,
                `> Keep chats clean, organized, and under control.`,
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
            `> \`ban\` → Ban a member from accessing the server`,
            `> \`unban\` → Unban a member`,
            `> \`kick\` → Kick a member from the server`,
            `> \`timeout\` → Give a member a timeout`,
            `> \`untimeout\` → Remove a timeout from a member`,
            `> \`clear\` → Clear current chat messages or a specific chat`,
            `> \`lock\` → Lock a channel`,
            `> \`unlock\` → Unlock a channel`,
            `> \`hide\` → Hide a channel`,
            `> \`unhide\` → Unhide a channel`,
            `> \`nuke\` → Clone & reset a channel`,
            `> \`nick\` → Set or remove a nickname`,
            `> \`purge\` → Bulk delete messages`,
            `> \`snipe\` → View deleted messages`,
            `> \`steal\` → Steal emotes/stickers (Discord + 7TV)`,
            `> \`role\` → Assign or remove roles from a member, server, or role's members`,
            `> \`rolelist\` → View roles`,
            `> \`prefix\` → Change bot prefix`,
            `> \`mutevoice\` → Mute a member in voice channels until manually unmute them`,
            `> \`vcban\` → Voice ban user`,
            `> \`vckick\` → Kick a member from a voice channel`,
            `> \`move\` → Move a member to another voice channel`,
            `> \`moveme\` → Move yourself to another voice channel`,
            `> \`mutetext\` → Mute a member textually`,
            `> \`unmutetext\` → Unmute a member textually`,
            `> \`prison\` → Restrict a member's permissions and access to channels until manually unjailed`,
            `> \`warn\` → Warn a member and keep track of their warnings, and shows the warn list`,
            `> \`temprole\` → Temporarily assign a role to a member for a specified duration`,
          ].join('\n'),
        ),
      )

      /**
       * INFO
       */
      .addSeparatorComponents()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.info} Info**`,
            `> Use buttons or commands to navigate other categories.`,
            `> Designed for fast and efficient moderation workflow.`,
          ].join('\n'),
        ),
      )

      /**
       * FOOTER
       */
      .addSeparatorComponents()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(`Requested by ${user}`))
  );
}
