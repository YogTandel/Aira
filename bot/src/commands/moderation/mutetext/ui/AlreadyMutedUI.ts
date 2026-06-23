import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildMuteTextAlreadyMutedUI(client: any, guild: any, target: any, role: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.cross} **Already Text Muted**`,
            ``,
            `> **User:** ${target}`,
            `> **Role:** ${role.name}`,
            ``,
            `> This member already has the \`${role.name}\` role and cannot send messages in text channels.`,
            ``,
            `> Use \`/unmutetext user:${target}\` to remove the mute.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
