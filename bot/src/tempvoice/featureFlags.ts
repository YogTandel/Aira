import type { TempVoiceFeatureFlags, TvFeatureKey } from '@/tempvoice/types';

const ALL_FEATURES: TvFeatureKey[] = [
  'name',
  'limit',
  'privacy',
  'waiting',
  'chat',
  'trust',
  'untrust',
  'invite',
  'kick',
  'region',
  'block',
  'unblock',
  'claim',
  'transfer',
  'delete',
  'info',
  'reset',
  'password',
  'bitrate',
];

export function defaultFeatureFlags(): TempVoiceFeatureFlags {
  const flags = {} as TempVoiceFeatureFlags;
  for (const key of ALL_FEATURES) {
    flags[key] = true;
  }
  return flags;
}

export function parseFeatureFlags(raw: string | null | undefined): TempVoiceFeatureFlags {
  const defaults = defaultFeatureFlags();
  if (!raw) return defaults;

  try {
    const parsed = JSON.parse(raw) as Partial<TempVoiceFeatureFlags>;
    return { ...defaults, ...parsed };
  } catch {
    return defaults;
  }
}

export function isFeatureEnabled(
  flags: TempVoiceFeatureFlags,
  feature: TvFeatureKey,
): boolean {
  return flags[feature] !== false;
}
