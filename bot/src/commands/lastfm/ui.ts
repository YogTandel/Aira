import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import type { LastFmLink } from '@/music/lastfm/db';
import { icons } from '@/utils/icons';

export function buildLastFmHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.music} Last.fm**`,
              `> Connect your Last.fm account and Aira will scrobble the tracks you listen to, just like listening in any other music app.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addSeparatorComponents(new SeparatorBuilder())
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- Account**`,
          `> \`/music lastfm login\` → Connect your Last.fm account`,
          `> \`/music lastfm unlink\` → Disconnect Last.fm`,
          `> \`/music lastfm me\` → Show your connection status`,
          `> \`/music lastfm config <power>\` → Turn scrobbling on/off`,
          ``,
          `**- Prefix**`,
          `> \`lastfm help\` · \`lastfm login\` · \`lastfm me\` · \`fm\` (alias)`,
        ].join('\n'),
      ),
    );
}

export function buildLastFmLinkReply(authUrl: string, ephemeral = true) {
  return {
    components: [
      new ContainerBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `${icons.music} **Connect Last.fm**`,
              ``,
              `> Click the button below to authorize Aira on Last.fm.`,
              `> The link expires in about **10 minutes**.`,
              `> Once connected, I'll scrobble the tracks you listen to.`,
            ].join('\n'),
          ),
        )
        .addActionRowComponents(
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder().setLabel('Connect Last.fm').setStyle(ButtonStyle.Link).setURL(authUrl),
          ),
        ),
    ],
    flags: ephemeral ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral : MessageFlags.IsComponentsV2,
  };
}

export function buildLastFmStatusUI(link: LastFmLink | null, ephemeral = true) {
  const flags = ephemeral
    ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
    : MessageFlags.IsComponentsV2;

  if (!link) {
    return {
      components: [
        new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.cross} You haven't connected Last.fm yet — run \`/music lastfm login\` or \`fm login\`.`,
          ),
        ),
      ],
      flags,
    };
  }

  const status = link.enabled ? `${icons.tick} Enabled` : `${icons.cross} Disabled`;
  const connected = new Date(link.connectedAt).toLocaleString('en-US');

  return {
    components: [
      new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.music} **Last.fm**`,
            '',
            `> **Account:** [${link.username}](https://www.last.fm/user/${encodeURIComponent(link.username)})`,
            `> **Scrobbling:** ${status}`,
            `> **Connected:** ${connected}`,
          ].join('\n'),
        ),
      ),
    ],
    flags,
  };
}
