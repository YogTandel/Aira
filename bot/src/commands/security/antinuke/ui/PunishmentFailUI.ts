import {
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildPunishmentFailUI(data: {
  user: any;
  reason: string;
  error: string;
  type: string;
}) {
  const timestamp = Math.floor(Date.now() / 1000);

  return new ContainerBuilder()
    .setAccentColor(0xed4245)
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`# ${icons.warn} Antinuke Punishment Failed`),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `${icons.users} **User:** <@${data.user.id}>`,
          `${icons.warn} **Action:** ${data.type.toUpperCase()}`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [`${icons.cross} **Error:**`, `\`\`\`${data.error.slice(0, 500)}\`\`\``].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `💡 **Suggested Fixes:**`,
          `- Move bot role above target user`,
          `- Give proper permissions (Ban/Kick/Manage Roles)`,
          `- Avoid protecting higher-role admins`,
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
