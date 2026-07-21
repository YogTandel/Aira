import { ContainerBuilder, SectionBuilder, TextDisplayBuilder, ThumbnailBuilder } from 'discord.js';

import { icons } from '@/utils/icons';

export const GENDER_LABELS: Record<string, string> = {
  female: '♀ Female',
  male: '♂ Male',
  'non-binary': '⚧ Non-binary',
};

export const PRONOUN_LABELS: Record<string, string> = {
  'she-her': 'she/her',
  'he-him': 'he/him',
  'they-them': 'they/them',
  'xe-xem': 'xe/xem',
  'ze-zem': 'ze/zem',
  other: 'other',
};

export type ProfileShowData = {
  age: number | null;
  description: string | null;
  gender: string | null;
  pronoun: string | null;
  birthdayDay: number | null;
  birthdayMonth: number | null;
  birthdayYear: number | null;
};

export type ProfileRankData = { level: number; xp: number; xpTotal: number } | null;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function formatBirthday(day: number | null, month: number | null, year: number | null): string {
  if (!day || !month) return 'Not set';
  const monthName = MONTH_NAMES[month - 1] ?? String(month);
  return year ? `${monthName} ${day}, ${year}` : `${monthName} ${day}`;
}

export function buildProfileUI(
  target: { username: string; id: string; displayAvatarURL: () => string },
  profile: ProfileShowData | null,
  rank: ProfileRankData,
  balance: { money: number; bank: number } | null,
) {
  const lines = [
    `${icons.user} **${target.username}'s Profile**`,
    ``,
    `> **Age:** ${profile?.age ?? 'Not set'}`,
    `> **Gender:** ${profile?.gender ? GENDER_LABELS[profile.gender] ?? profile.gender : 'Not set'}`,
    `> **Pronouns:** ${profile?.pronoun ? PRONOUN_LABELS[profile.pronoun] ?? profile.pronoun : 'Not set'}`,
    `> **Birthday:** ${formatBirthday(profile?.birthdayDay ?? null, profile?.birthdayMonth ?? null, profile?.birthdayYear ?? null)}`,
    `> **Bio:** ${profile?.description ?? 'Not set'}`,
  ];

  if (rank) {
    lines.push(``, `> **Level:** ${rank.level} (${rank.xp}/${rank.level * 500} XP · ${rank.xpTotal.toLocaleString()} total)`);
  }

  if (balance) {
    lines.push(`> **Balance:** ${(balance.money + balance.bank).toLocaleString()} coins`);
  }

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(new TextDisplayBuilder().setContent(lines.join('\n')))
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(target.displayAvatarURL())),
  );
}
