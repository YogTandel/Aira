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

export type SpotifyLoadPhase = 'fetching' | 'resolving' | 'queuing' | 'starting';

export function buildSpotifyLoadingReply(
  label: string,
  phase: SpotifyLoadPhase,
  progress?: { current: number; total: number },
) {
  const phaseLine =
    phase === 'fetching'
      ? `> ${icons.loading} Fetching tracks from Spotify…`
      : phase === 'resolving'
        ? `> ${icons.loading} Resolving tracks for playback…`
        : phase === 'queuing'
          ? `> ${icons.loading} Adding tracks to the queue…`
          : `> ${icons.loading} Starting playback…`;

  const progressLine =
    progress && progress.total > 0
      ? `> Progress: **${progress.current}/${progress.total}**`
      : null;

  return {
    components: [
      new ContainerBuilder().addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.music} **Loading · ${label}**`,
            ``,
            phaseLine,
            progressLine,
            `> This can take a moment for larger playlists.`,
          ]
            .filter(Boolean)
            .join('\n'),
        ),
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  };
}

export type SpotifyLoadingHandle = {
  update: (
    phase: SpotifyLoadPhase,
    progress?: { current: number; total: number },
  ) => Promise<void>;
  finish: (payload: { components: unknown[]; flags?: number }) => Promise<void>;
};

/** Show an immediate loading view (slash editReply / prefix reply+edit). */
export async function beginSpotifyLoading(
  source: any,
  initialLabel: string,
): Promise<SpotifyLoadingHandle & { setLabel: (label: string) => void }> {
  const isInteraction = typeof source.deferReply === 'function';
  let prefixMessage: any = null;
  let lastEdit = 0;
  let label = initialLabel;

  const payload = buildSpotifyLoadingReply(label, 'fetching');

  if (isInteraction) {
    if (!source.deferred && !source.replied) {
      await source.deferReply({ flags: MessageFlags.IsComponentsV2 });
    }
    await source.editReply(payload);
  } else {
    prefixMessage = await source.reply(payload);
  }

  const edit = async (next: { components: unknown[]; flags?: number }) => {
    if (isInteraction) {
      await source.editReply(next);
      return;
    }
    if (prefixMessage && typeof prefixMessage.edit === 'function') {
      await prefixMessage.edit(next);
    }
  };

  return {
    setLabel(nextLabel: string) {
      label = nextLabel;
    },
    async update(phase, progress) {
      const now = Date.now();
      // Throttle mid-queue updates to avoid Discord rate limits
      if (phase === 'queuing' && progress && now - lastEdit < 1500) {
        const isLast = progress.current >= progress.total;
        if (!isLast && progress.current % 5 !== 0) return;
      }
      lastEdit = now;
      await edit(buildSpotifyLoadingReply(label, phase, progress)).catch(() => null);
    },
    async finish(finalPayload) {
      await edit(finalPayload);
    },
  };
}
