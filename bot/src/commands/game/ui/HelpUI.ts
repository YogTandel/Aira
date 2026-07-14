import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildGameHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.Games} **Games**`,
            ``,
            `> Mini-games you can play in any server channel.`,
            ``,
            `**Commands**`,
            ``,
            `> \`/game help\` — Show this help`,
            `> \`/game coinflip\` — Flip a coin`,
            `> \`/game roll\` — Roll dice (optional dice & sides)`,
            `> \`/game hangman\` — Start a community hangman game`,
            `> \`/game rps\` — Challenge someone to rock-paper-scissors`,
            ``,
            `**Prefix**`,
            ``,
            `> \`game help\``,
            `> \`game coinflip\``,
            `> \`game roll [dice] [sides]\``,
            `> \`game hangman\``,
            `> \`game rps @user\``,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}

export function gameV2(container: ContainerBuilder, ephemeral = false) {
  return {
    components: [container],
    flags: ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] as const },
  };
}
