import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildPrefixHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.info} **Prefix Command Help**`,
            ``,
            `> **Slash Usage:**`,
            `> \`/prefix set <prefix>\` — Set a custom prefix for this server`,
            `> \`/prefix reset\` — Reset to the default prefix`,
            ``,
            `> **Prefix Usage:**`,
            `> \`prefix set <prefix>\` — Set a custom prefix for this server`,
            `> \`prefix reset\` — Reset to the default prefix`,
            ``,
            `> **Examples:**`,
            `> \`/prefix set !\` — Changes prefix to \`!\``,
            `> \`prefix set ?\` — Changes prefix to \`?\``,
            `> \`/prefix reset\` — Resets back to default`,
            ``,
            `> **Note:** The prefix must be between 1-5 characters long.`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}
