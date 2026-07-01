export function pushTrackHistory(player: any, track: any) {
  if (!track?.info) return;

  player._trackHistory = player._trackHistory ?? [];
  const uri = track.info.uri ?? track.info.identifier;
  if (!uri) return;

  const top = player._trackHistory[0];
  if (top?.info?.uri === uri || top?.info?.identifier === uri) return;

  player._trackHistory.unshift(track);
  if (player._trackHistory.length > 25) {
    player._trackHistory.length = 25;
  }
}

export function rememberCurrentTrack(player: any, track: any) {
  if (player._playingTrack && player._playingTrack !== track) {
    pushTrackHistory(player, player._playingTrack);
  }
  player._playingTrack = track;
}

export function playPreviousTrack(player: any) {
  const history = player._trackHistory as any[] | undefined;
  if (!history?.length) return false;

  const previous = history.shift();
  const queue = player.queue;

  if (player.current) {
    if (typeof queue.add === 'function') {
      try {
        queue.add(player.current, 0);
      } catch {
        queue.add(player.current);
      }
    }
  }

  if (typeof queue.add === 'function') {
    try {
      queue.add(previous, 0);
    } catch {
      queue.add(previous);
    }
  }

  player.queueEndedByUser = 'previous';
  player.stop();
  return true;
}
