import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildJailRoleHierarchyUI(client: any, target: any, roles: string[]) {
  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `**- ${icons.cross} Role Hierarchy Issue**`,
            ``,
            `> I cannot jail ${target} because they have higher roles.`,
            ``,
            `> **Unmanageable roles:** ${roles.join(', ')}`,
            ``,
            `-# Move my role above these roles.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
      ),
  );
}
