import { renderPodiumCard, type PodiumEntry } from '@/utils/renderPodiumCard';

export type EconomyPodiumUser = {
  username: string;
  avatarURL: string;
  total: number;
};

export async function renderEconomyLeaderboardCard(
  guildName: string,
  top3: (EconomyPodiumUser | null)[],
): Promise<Buffer> {
  const entries: (PodiumEntry | null)[] = top3.map((u) =>
    u
      ? {
          avatarURL: u.avatarURL,
          username: u.username,
          statLine: `${u.total.toLocaleString()} coins`,
        }
      : null,
  );

  return renderPodiumCard(`${guildName} — Economy Leaderboard`, entries);
}
