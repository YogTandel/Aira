import { ContainerBuilder, TextDisplayBuilder } from 'discord.js';
import { flagForCountry } from '@/f1/countryFlags';
import type { F1Race, F1SessionSlot } from '@/f1/types';

export function buildCountdownUI(
  race: F1Race,
  session: F1SessionSlot & { unix: number },
) {
  const flag = flagForCountry(race.country);

  return new ContainerBuilder().addTextDisplayComponents(
    new TextDisplayBuilder().setContent(
      [
        `⏳ **${flag} ${race.raceName}**`,
        ``,
        `**Next session:** ${session.emoji} ${session.label}`,
        `**Starts:** <t:${session.unix}:F> (<t:${session.unix}:R>)`,
      ].join('\n'),
    ),
  );
}
