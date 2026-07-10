import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { getSpotifyLink } from '@/music/spotify/db';
import { fetchSpotifyMe } from '@/music/spotify/userApi';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

const FALLBACK_ICON = 'https://cdn.discordapp.com/embed/avatars/0.png';

async function buildMeUI(userId: string) {
  const link = await getSpotifyLink(userId);
  if (!link) return null;

  let profile = {
    displayName: link.displayName,
    id: link.spotifyUserId,
    avatarUrl: link.avatarUrl,
  };

  try {
    const live = await fetchSpotifyMe(userId);
    profile = { displayName: live.displayName, id: live.id, avatarUrl: live.avatarUrl };
  } catch {
    // use stored profile
  }

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.music} **Linked Spotify**`,
            ``,
            `> **${profile.displayName}**`,
            `> ID: \`${profile.id}\``,
            `> [Open profile](https://open.spotify.com/user/${profile.id})`,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(
        new ThumbnailBuilder().setURL(profile.avatarUrl || FALLBACK_ICON),
      ),
  );
}

export async function execute(interaction: any) {
  const ui = await buildMeUI(interaction.user.id);
  if (!ui) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} No Spotify account linked. Run \`/spotify link\` first.`,
        true,
      ),
    );
  }

  return interaction.reply({
    components: [ui],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });
}

export async function executePrefix(message: any) {
  const ui = await buildMeUI(message.author.id);
  if (!ui) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} No Spotify account linked. Run \`spotify link\` first.`,
        false,
      ),
    );
  }

  return message.reply({
    components: [ui],
    flags: MessageFlags.IsComponentsV2,
  });
}
