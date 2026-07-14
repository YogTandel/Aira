export type HangmanGuess = { guess: string; userId: string };

export type HangmanSession = {
  gameId: string;
  messageId: string | null;
  channelId: string;
  starterId: string;
  phrase: string;
  customPhrase: boolean;
  guesses: HangmanGuess[];
  wrongGuesses: number;
  maxWrongGuesses: number;
  ended: boolean;
  timeout: ReturnType<typeof setTimeout> | null;
};

const games = new Map<string, HangmanSession>();

export function getHangmanSession(gameId: string) {
  return games.get(gameId) ?? null;
}

export function setHangmanSession(session: HangmanSession) {
  games.set(session.gameId, session);
}

export function deleteHangmanSession(gameId: string) {
  const session = games.get(gameId);
  if (session?.timeout) clearTimeout(session.timeout);
  games.delete(gameId);
}

export function scheduleHangmanTimeout(gameId: string, ms: number, onTimeout: () => void) {
  const session = games.get(gameId);
  if (!session) return;
  if (session.timeout) clearTimeout(session.timeout);
  session.timeout = setTimeout(() => {
    onTimeout();
  }, ms);
}
