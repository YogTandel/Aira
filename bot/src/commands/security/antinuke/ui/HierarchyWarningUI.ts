import { icons } from '@/utils/icons';
import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';

export function buildHierarchyWarning(user: any, member: any, type: string) {
  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`${icons.warn} **Antinuke Failed**`),
        new TextDisplayBuilder().setContent(
          `${icons.cross} Unable to apply **${type}** punishment due to role hierarchy.`,
        ),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          '- **Reason:**',
          'The target user has a higher or equal role than the bot.',
          'Discord does not allow moderation in this case.',
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        [
          '- **Fix Required:**',
          '• Move the bot role **above all admin roles**',
          '• Ensure bot has proper permissions',
          '• Re-run setup after fixing',
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(`- **Target User:** <@${member.id}>`),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(`-# Antinuke System`));

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
