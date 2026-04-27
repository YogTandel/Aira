import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

type ResetResult = {
  roleDeleted?: boolean;
  channelDeleted?: boolean;
  usersReleased?: number;
  dbCleared?: boolean; // ✅ NEW
};

export function buildJailResetCompleteUI(client: any, guild: any, data?: ResetResult) {
  const roleDeleted = data?.roleDeleted ?? false;
  const channelDeleted = data?.channelDeleted ?? false;
  const usersReleased = data?.usersReleased ?? 0;
  const dbCleared = data?.dbCleared ?? false; // ✅ NEW

  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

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
                `**- ${icons.tick} Jail System Reset Complete**`,
                ``,
                `> The jail system has been completely reset!`,
              ].join('\n'),
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
      )

      /**
       * SEPARATOR
       */
      .addSeparatorComponents()

      /**
       * DETAILS
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- What was removed:**`,
            `> Jail role: ${
              roleDeleted ? `${icons.tick} Deleted` : `${icons.cross} Not Found / Failed`
            }`,
            `> Jail channel: ${
              channelDeleted ? `${icons.tick} Deleted` : `${icons.cross} Not Found / Failed`
            }`,
            `> Database data: ${dbCleared ? `${icons.tick} Cleared` : `${icons.cross} Failed`}`,
            `> Jailed users: ${icons.tick} Released (${usersReleased} users)`,
            ``,
            `> -# All previously jailed users have had their roles restored.`,
          ].join('\n'),
        ),
      )
  );
}
