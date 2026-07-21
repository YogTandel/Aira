export const CURFEW_ACCENT = 0x5865f2;

export const CUSTOM_IDS = {
  toggleEnabled: 'curfew_toggle_enabled',
  toggleNotify: 'curfew_toggle_notify',
  toggleDerank: 'curfew_toggle_derank',
  setTime: 'curfew_set_time',
  timeModal: 'curfew_time_modal',
  timeModalStart: 'curfew_time_start',
  timeModalEnd: 'curfew_time_end',
} as const;

export function formatHM(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function parseHM(input: string): { hour: number; minute: number } | null {
  const match = input.trim().match(/^(\d{1,2}):?(\d{2})$/);
  if (!match) return null;

  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

  return { hour, minute };
}
