import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildUnmuteVoiceNotMutedUI(client: any, guild: any, target: any, roleName: string) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.cross} **Not Voice Muted**`,
            ``,
            `> **User:** ${target}`,
            ``,
            `> This member does not have the \`${roleName}\` role, so they are not voice muted.`,
            ``,
            `> Use \`/mutevoice user:${target}\` to mute them.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
