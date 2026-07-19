/** Default OCR scam keyword / phrase patterns (case-insensitive). */
export const DEFAULT_OCR_PATTERNS: RegExp[] = [
  /\b(free\s+nitro|discord\s+nitro|steam\s+gift)\b/i,
  /\b(claim\s+your|claim\s+now|claim\s+reward|claim\s+prize)\b/i,
  /\b(airdrop|giveaway)\b.{0,40}\b(claim|register|verify|connect)\b/i,
  /\b(connect\s+(your\s+)?wallet|wallet\s+connect|metamask|seed\s+phrase)\b/i,
  /\b(withdrawal\s+success|withdraw\s+now|cashout)\b/i,
  /\b(verify\s+(your\s+)?account|account\s+verification)\b.{0,30}\b(discord|steam|nitro)\b/i,
  /\b(dm\s+me\s+to\s+claim|message\s+me\s+to\s+claim)\b/i,
  /\b(crypto\s+giveaway|bitcoin\s+giveaway|eth\s+giveaway)\b/i,
  /\b(register\s+here|click\s+here\s+to\s+claim)\b/i,
  /\b(elon\s+musk).{0,40}\b(giveaway|bitcoin|eth)\b/i,
];

export function matchOcrKeywords(text: string): string | null {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized || normalized.length < 8) return null;

  for (const pattern of DEFAULT_OCR_PATTERNS) {
    const m = normalized.match(pattern);
    if (m) return m[0].slice(0, 120);
  }
  return null;
}
