import { icons } from '@/utils/icons';
import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

export function buildMissingTargetUI(user: any) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.cross} **Missing Target**`),
          new TextDisplayBuilder().setContent(
            [
              'You must provide a **user or role** to continue.',
              '',
              '- `/whitelist add user:@user`',
              '- `/whitelist add role:@role`',
              '',
              'Or mention in prefix:',
              '`wl @user` / `wl @role`',
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by <@${user.id}>`),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
