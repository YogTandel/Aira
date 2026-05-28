import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildExcludeRolesSuccessUI(roleIds: string[], client: any) {
  const roleList = roleIds.length > 0 
    ? `<@&${roleIds.join('> <@&')}>`
    : 'No roles';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**${icons.tick} Exempt Roles Updated**`,
              ``,
              `> Roles that are now excluded from AutoMod:`,
              `> ${roleList}`,
            ].join('\n'),
          ),
        ),
    );
}

export function buildExcludeRolesErrorUI(client: any) {
  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**${icons.cross} Failed to Update Exempt Roles**`,
              ``,
              `> An error occurred while updating the exempt roles.`,
              `> Please try again or contact support.`,
            ].join('\n'),
          ),
        ),
    );
}
