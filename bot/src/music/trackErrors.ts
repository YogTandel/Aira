import { icons } from '@/utils/icons';

export function formatTrackPlaybackError(title: string | undefined, rawMessage: string) {
  const track = title?.trim() || 'that track';
  const msg = rawMessage.toLowerCase();

  if (msg.includes('decoding') || msg.includes('expected decoding to halt')) {
    return (
      `${icons.cross} **${track}** got a broken YouTube stream (TV AAC). Skipping to next…\n` +
      `> Common on flagged VPS IPs even with OAuth. Try another source or a clean Lavalink host.`
    );
  }

  if (msg.includes('requires login') || msg.includes('sign in') || msg.includes('not a bot')) {
    return (
      `${icons.cross} **${track}** was blocked by YouTube (login / bot check). Skipping to next…\n` +
      `> Complete YouTube OAuth on the Lavalink host (device code → \`refreshToken\` + \`skipInitialization: true\`), and include the TV client.`
    );
  }

  if (msg.includes('all clients failed')) {
    return (
      `${icons.cross} **${track}** could not load from YouTube. Skipping to next…\n` +
      `> All YouTube clients failed — usually missing/invalid OAuth on the host. Add the TV client and a valid \`refreshToken\`.`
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
