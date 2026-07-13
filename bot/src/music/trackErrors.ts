import { icons } from '@/utils/icons';

export function formatTrackPlaybackError(title: string | undefined, rawMessage: string) {
  const track = title?.trim() || 'that track';
  const msg = rawMessage.toLowerCase();

  if (msg.includes('requires login') || msg.includes('sign in') || msg.includes('not a bot')) {
    return (
      `${icons.cross} **${track}** was blocked by YouTube (login or age-restriction). Skipping to next…\n` +
      `> Try another song name (Spotify search), a **Spotify link**, or set Lavalink \`poToken\`.`
    );
  }

  if (msg.includes('all clients failed')) {
    return (
      `${icons.cross} **${track}** could not load from YouTube. Skipping to next…\n` +
      `> Try a **Spotify link** or a different search. Audio still needs YouTube behind the scenes.`
    );
  }

  if (
    msg.includes('unavailable') ||
    msg.includes('private') ||
    msg.includes('removed') ||
    msg.includes('copyright')
  ) {
    return `${icons.cross} **${track}** is unavailable. Skipping to next…`;
  }

  if (msg.includes('timed out') || msg.includes('timeout')) {
    return `${icons.cross} **${track}** timed out while loading. Skipping to next…`;
  }

  return `${icons.cross} Failed to play **${track}**. Skipping to next…`;
}
