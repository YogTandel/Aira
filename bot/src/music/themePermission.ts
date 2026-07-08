import { PermissionFlagsBits } from 'discord.js';

import { env } from '@/config/env';

export function canManageMusicTheme(source: any) {
  const user = source.user ?? source.author;
  const guild = source.guild;
  const member =
    source.member ??
    guild?.members?.cache?.get(user?.id ?? '');

  if (!guild || !user || !member) return false;

  if (guild.ownerId === user.id) return true;
  if (env.DEVS_IDS.includes(user.id)) return true;
  if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;

  return false;
}

export function buildMusicThemeDeniedReply() {
  return {
    content: [
      '**Server theme changes** require one of the following:',
      '> Server **owner**',
      '> Server **administrator**',
      '> Bot **developer**',
      '',
      'Anyone can use `preview: true` to preview a theme without saving.',
    ].join('\n'),
  };
}

export function buildMusicSetupDeniedReply() {
  return {
    content: [
      '**Music setup** requires one of the following:',
      '> Server **owner**',
      '> Server **administrator**',
    ].join('\n'),
  };
}
