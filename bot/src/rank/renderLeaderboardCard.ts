import { renderPodiumCard, type PodiumEntry } from '@/utils/renderPodiumCard';

export type RankPodiumUser = {
  username: string;
  avatarURL: string;
  level: number;
  xpTotal: number;
};

export async function renderRankLeaderboardCard(
  guildName: string,
  top3: (RankPodiumUser | null)[],
): Promise<Buffer> {
  const entries: (PodiumEntry | null)[] = top3.map((u) =>
    u
      ? {
          avatarURL: u.avatarURL,
          username: u.username,
          statLine: `Level ${u.level} · ${u.xpTotal.toLocaleString()} XP`,
        }
      : null,
  );

  return renderPodiumCard(`${guildName} — Rank Leaderboard`, entries);
}
