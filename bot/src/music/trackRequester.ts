/** Display name for the user who queued the track. */
export function trackRequesterLabel(track: any): string | undefined {
  const requester = track?.info?.requester ?? track?.requester;
  if (!requester) return undefined;

  const name =
    requester.globalName ||
    requester.displayName ||
    requester.username ||
    requester.tag ||
    (typeof requester === 'string' ? requester : undefined);

  if (!name) return undefined;
  const trimmed = String(name).trim();
  return trimmed || undefined;
}
