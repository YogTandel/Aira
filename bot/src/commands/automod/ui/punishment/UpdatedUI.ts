import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildAutomodPunishmentUpdatedUI(client: any, guild: any, user: any, type: string) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL();

  const labelMap: any = {
    warn: 'Warn',
    timeout: 'Timeout',
    kick: 'Kick',
    ban: 'Ban',
  };

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.tick} Punishment Updated**`,
            ``,
            `> Selected: **${labelMap[type] || 'Unknown'}**`,
            ``,
            `> Automod will now apply this action.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
