export function parseBonusPicks(raw: string) {
  const lines = raw.split('\n').map((l) => l.trim()).filter(Boolean);
  let superFlop = '';
  let wild = '';

  for (const line of lines) {
    const lower = line.toLowerCase();
    if (lower.startsWith('super flop:') || lower.startsWith('flop:')) {
      superFlop = line.split(':').slice(1).join(':').trim();
    } else if (lower.startsWith('wild:') || lower.startsWith('wild prediction:')) {
      wild = line.split(':').slice(1).join(':').trim();
    }
  }

  if (!superFlop && lines[0] && !lines[0].toLowerCase().includes('wild')) {
    superFlop = lines[0].replace(/^super flop:\s*/i, '').trim();
  }
  if (!wild && lines.length > 1) {
    wild = lines[1].replace(/^wild(?: prediction)?:\s*/i, '').trim();
  } else if (!wild && lines[0]?.toLowerCase().includes('wild')) {
    wild = lines[0].split(':').slice(1).join(':').trim();
  }

  return { superFlop, wild };
}
