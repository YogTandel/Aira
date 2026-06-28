import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';
import { icons } from '@/utils/icons';

export function buildTempRoleHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.role} **Temporary Role Command**`,
            ``,
            `> **Usage:** \`temprole <user> <role> <duration>\``,
            `> **Example:** \`temprole @User 10m\``,
            ``,
            `> **Duration formats:**`,
            `> \`10m\` — Minutes`,
            `> \`1h\` — Hours`,
            `> \`1d\` — Days`,
            `> \`1w\` — Weeks`,
            `> \`1mo\` — Months (30 days)`,
            ``,
            `-# The role will be automatically removed after the time expires`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
