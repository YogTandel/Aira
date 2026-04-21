import {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildPunishmentDM(user: any, type: string) {
  const timestamp = Math.floor(Date.now() / 1000);

  return new ContainerBuilder()
    .setAccentColor(0xed4245)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`# ${icons.cross} Antinuke Action Triggered`),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `${icons.users} **User:** ${user.username}`,
          `${icons.warn} **Reason:** Suspicious activity detected`,
          `${icons.locked} **Action Taken:** ${type.toUpperCase()}`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `💡 You exceeded the allowed action limit set by the server.`,
          `If you believe this is a mistake, contact server staff.`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# <t:${timestamp}:F> • <t:${timestamp}:R>`),
    );
}
