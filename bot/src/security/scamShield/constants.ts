export const SCAM_ACCENT = 0xf5a623;

export const TIMEOUT_OPTIONS = [
  { label: '10 minutes', value: '600000', ms: 600_000 },
  { label: '1 hour', value: '3600000', ms: 3_600_000 },
  { label: '6 hours', value: '21600000', ms: 21_600_000 },
  { label: '12 hours', value: '43200000', ms: 43_200_000 },
  { label: '1 day', value: '86400000', ms: 86_400_000 },
  { label: '1 week', value: '604800000', ms: 604_800_000 },
] as const;

export const DEFAULT_TIMEOUT_MS = 600_000;
export const DEFAULT_HASH_DISTANCE = 12;
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export const MAX_CONCURRENT_SCANS_PER_GUILD = 2;
export const OCR_TIMEOUT_MS = 3000;
export const HASH_BITS = 16;

export const CUSTOM_IDS = {
  logChannel: 'scam_log_channel',
  action: 'scam_action',
  timeoutDuration: 'scam_timeout_duration',
  flagging: 'scam_flagging',
} as const;

export type ScamAction = 'softban' | 'timeout';
export type ScamFlagging = 'hash_ocr' | 'hash_only';

export function formatTimeoutLabel(ms: number): string {
  const opt = TIMEOUT_OPTIONS.find((o) => o.ms === ms);
  if (opt) return opt.label;
  if (ms < 60_000) return `${Math.round(ms / 1000)} seconds`;
  if (ms < 3_600_000) return `${Math.round(ms / 60_000)} minutes`;
  if (ms < 86_400_000) return `${Math.round(ms / 3_600_000)} hours`;
  if (ms < 604_800_000) return `${Math.round(ms / 86_400_000)} days`;
  return `${Math.round(ms / 604_800_000)} weeks`;
}
