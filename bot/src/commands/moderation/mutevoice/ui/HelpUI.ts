import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildMuteVoiceHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.others} **Voice Mute Command**`,
            ``,
            `> Prevent a member from joining or speaking in voice channels.`,
            ``,
            `**Options:**`,
            ``,
            `> \`/mutevoice user:@user\``,
            `> Mute a user permanently.`,
            ``,
            `> \`/mutevoice user:@user time:30m\``,
            `> Mute a user for a duration (1m, 1h, 1d, 1w, 1mo, 1y).`,
            ``,
            `> \`/mutevoice user:@user time:30m reason:spam\``,
            `> Mute a user with a reason and duration.`,
            ``,
            `> \`/mutevoice help:true\``,
            `> Show this help menu.`,
            ``,
            `**Prefix Usage:**`,
            ``,
            `> \`mutevoice @user\``,
            `> \`mutevoice @user 30m\``,
            `> \`mutevoice @user 10m spamming\``,
            ``,
            `**Notes:**`,
            ``,
            `> If the \`Voice Mute\` role does not exist, the bot will create it.`,
            `> The role will deny \`Connect\` and \`Speak\` permissions in all voice channels.`,
            `> If the user tries to join a voice channel, they will be disconnected and receive a DM.`,
            `> The bot must have \`Manage Roles\` permission and the role must be below the bot's highest role.`,
            `> You must have \`Manage Roles\` permission or be an Administrator.`,
            ``,
            `-# Requires \`Manage Roles\` permission`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
