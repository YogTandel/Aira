export type RpsSession = {
  gameId: string;
  messageId: string | null;
  channelId: string;
  playerA: string;
  playerB: string;
  playerAChoice: string | null;
  playerBChoice: string | null;
  playerAScore: number;
  playerBScore: number;
  lastRevealA: string | null;
  lastRevealB: string | null;
  phase: 'picking' | 'result' | 'timeout';
  timeout: ReturnType<typeof setTimeout> | null;
};

const games = new Map<string, RpsSession>();

export function getRpsSession(gameId: string) {
  return games.get(gameId) ?? null;
}

export function setRpsSession(session: RpsSession) {
  games.set(session.gameId, session);
}

export function deleteRpsSession(gameId: string) {
  const session = games.get(gameId);
  if (session?.timeout) clearTimeout(session.timeout);
  games.delete(gameId);
}

export function scheduleRpsTimeout(gameId: string, ms: number, onTimeout: () => void) {
  const session = games.get(gameId);
  if (!session) return;
  if (session.timeout) clearTimeout(session.timeout);
  session.timeout = setTimeout(onTimeout, ms);
}

export function determineWinner(a: string, b: string): 'A' | 'B' | 'tie' {
  if (a === b) return 'tie';
  const winning: Record<string, string> = {
    Rock: 'Scissors',
    Paper: 'Rock',
    Scissors: 'Paper',
  };
  return winning[a] === b ? 'A' : 'B';
}

export function getMoveEmoji(move: string) {
  if (move === 'Rock') return '✊';
  if (move === 'Paper') return '✋';
  if (move === 'Scissors') return '✌️';
  return '';
}
