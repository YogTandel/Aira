import { EmbedBuilder } from 'discord.js';

import { getFleetState } from '@/music/fleet/state';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function execute(interaction: any) {
  if (!isManagerBot() || !isFleetMode()) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Fleet list is only available on the manager bot.`, true),
    );
    return;
  }

  const state = await getFleetState(interaction.guild.id);
  const embed = new EmbedBuilder()
    .setTitle('Aira Music Fleet')
    .setColor(0x9b59b6)
    .setDescription('Player bots assigned per voice channel.');

  for (const slot of state.slots) {
    const status =
      slot.status === 'idle'
        ? '⚪ Ready'
        : slot.status === 'playing'
          ? '🔴 Playing'
          : slot.status === 'paused'
            ? '⏸️ Paused'
            : '🔄 Connecting';

    const channel = slot.voiceChannelName ? `#${slot.voiceChannelName}` : '—';
    const track = slot.trackTitle ? `${slot.trackTitle} — ${slot.trackAuthor ?? ''}` : '—';

    embed.addFields({
      name: `Player ${slot.workerId}`,
      value: `${status}\nChannel: **${channel}**\nTrack: ${track}`.slice(0, 1024),
      inline: true,
    });
  }

  await interaction.reply({ embeds: [embed], ephemeral: true });
}

export async function executePrefix(message: any) {
  return execute({
    reply: (payload: any) => message.reply(payload),
    guild: message.guild,
  });
}
