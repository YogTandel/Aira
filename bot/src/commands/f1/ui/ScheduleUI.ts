import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { collectSessionSlots } from '@/f1/currentGp';
import { flagForCountry } from '@/f1/countryFlags';
import { sessionUnix } from '@/f1/jolpicaClient';
import type { CurrentGpInfo } from '@/f1/types';
import { icons } from '@/utils/icons';

export function buildScheduleUI(info: CurrentGpInfo) {
  const { race, mode } = info;
  const flag = flagForCountry(race.country);
  const badge = mode === 'live' ? '(Live weekend)' : '(Up next)';
  const slots = collectSessionSlots(race);

  const lines = slots.map((slot) => {
    const unix = sessionUnix(slot.date, slot.time);
    const time = unix ? `<t:${unix}:F>` : 'TBA';
    const label =
      slot.label === 'Grand Prix'
        ? `${slot.emoji} Grand Prix`
        : `${slot.emoji} ${slot.label}`;
    return `${label}:     ${time}`;
  });

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `🗓️ ${flag} **The ${race.raceName} full schedule:** ${badge}`,
          ),
          new TextDisplayBuilder().setContent(lines.join('\n')),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            'https://upload.wikimedia.org/wikipedia/commons/thumb/3/33/F1.svg/240px-F1.svg.png',
          ),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `ℹ️ Times are based on the system's timezone.\n-# ${icons.F1} Round ${race.round} · ${race.season}`,
      ),
    );
}
