export function shufflePlayerQueue(player: any) {
  const queue = player.queue;
  if (!queue?.length) return false;

  const items = queue.slice();
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }

  if (typeof queue.clear === 'function') {
    queue.clear();
  } else {
    queue.length = 0;
  }

  for (const track of items) {
    queue.add(track);
  }

  return true;
}
