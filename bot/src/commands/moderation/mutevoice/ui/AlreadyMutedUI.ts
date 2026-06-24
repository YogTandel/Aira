import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildMuteVoiceAlreadyMutedUI(client: any, guild: any, target: any, role: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.cross} **Already Voice Muted**`,
            ``,
            `> **User:** ${target}`,
            `> **Role:** ${role.name}`,
            ``,
            `> This member already has the \`${role.name}\` role and cannot join voice channels.`,
            ``,
            `> Use \`/unmutevoice user:${target}\` to remove the mute.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
