import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';

export function buildSpotifyHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.music} Spotify**`,
              `> Link your Spotify account to play **your** playlists, liked songs, and recently played tracks in Discord.`,
              `> Audio still plays through Aira's music system (YouTube mirror) — Spotify provides your library.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addSeparatorComponents()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- Account**`,
          `> \`/spotify link\` → Connect your Spotify account`,
          `> \`/spotify unlink\` → Disconnect Spotify`,
          `> \`/spotify me\` → Show your linked profile`,
          ``,
          `**- Library**`,
          `> \`/spotify playlists\` → Browse & play your playlists`,
          `> \`/spotify playlist <name>\` → Play a playlist by name`,
          `> \`/spotify liked\` → Queue Liked Songs (up to 100)`,
          `> \`/spotify recent\` → Queue recently played (up to 50)`,
          ``,
          `**- Prefix**`,
          `> \`spotify help\` · \`spotify link\` · \`spotify liked\` · …`,
        ].join('\n'),
      ),
    );
}

export function buildSpotifyLinkReply(authUrl: string) {
  return {
    components: [
      new ContainerBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `${icons.music} **Link Spotify**`,
              ``,
              `> Click the button below to authorize Aira.`,
              `> The link expires in about **10 minutes**.`,
              `> After linking, use \`/spotify playlists\`, \`/spotify liked\`, or \`/spotify recent\`.`,
            ].join('\n'),
          ),
        )
        .addActionRowComponents(
          new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder()
              .setLabel('Connect Spotify')
              .setStyle(ButtonStyle.Link)
              .setURL(authUrl),
          ),
        ),
    ],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  };
}
