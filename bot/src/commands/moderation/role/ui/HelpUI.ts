import { icons } from '@/utils/icons';
import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

export function buildRoleHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.role} **Role Command**`,
            ``,
            `> Manage server roles with ease.`,
            ``,
            `**Subcommands:**`,
            ``,
            `> \`/role all\` — Add or remove a role for every member`,
            `> \`/role give\` — Give a role to a specific user`,
            `> \`/role human\` — Add a role to all human members`,
            `> \`/role bot\` — Add a role to all bot members`,
            `> \`/role create\` — Create a new role`,
            `> \`/role config\` — Configure role permissions interactively`,
            ``,
            `**Prefix Usage:**`,
            ``,
            `> \`role all <add|remove> <role> <all|users|bots>\``,
            `> \`role give <user> <role>\``,
            `> \`role human <role>\``,
            `> \`role bot <role>\``,
            `> \`role create <name>\``,
            `> \`role config <role>\``,
            ``,
            `-# Requires \`Manage Roles\` permission`,
            `-# Your highest role must be above the role you assign`,
            `-# Roles with Administrator need confirmation`,
            `-# Target role must be below the bot's highest role`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
