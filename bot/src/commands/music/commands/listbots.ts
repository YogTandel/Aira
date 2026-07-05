import { EmbedBuilder } from 'discord.js';

import { getFleetState } from '@/music/fleet/state';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import {
  getConfiguredPlayerIds,
  getGuildPresentPlayers,
  playerBotId,
  playerLabel,
} from '@/music/fleet/guildWorkers';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

async function buildListbotsEmbed(guild: any) {
  const state = await getFleetState(guild.id);
  const present = await getGuildPresentPlayers(guild);
  const configured = getConfiguredPlayerIds();

  const embed = new EmbedBuilder()
    .setTitle('Aira Music Fleet')
    .setColor(0x9b59b6)
    .setDescription(
      present.length
        ? `${present.length}/${configured.length} player bot(s) in this server.`
        : 'No player bots in this server yet — invite them to enable fleet playback.',
    );

  for (const workerId of configured) {
    const slot = state.slots.find((s) => s.workerId === workerId);
    const inGuild = present.includes(workerId);
    const botId = playerBotId(workerId);

    const status = !inGuild
      ? '⚫ Not in server'
      : slot?.status === 'idle'
        ? '⚪ Ready'
        : slot?.status === 'playing'
          ? '🔴 Playing'
          : slot?.status === 'paused'
            ? '⏸️ Paused'
            : '🔄 Connecting';

    const channel = slot?.voiceChannelName ? `#${slot.voiceChannelName}` : '—';
    const track = slot?.trackTitle ? `${slot.trackTitle} — ${slot.trackAuthor ?? ''}` : '—';

    embed.addFields({
      name: playerLabel(workerId),
      value: `${status}\nChannel: **${channel}**\nTrack: ${track}${botId ? `\nBot: <@${botId}>` : ''}`.slice(
        0,
        1024,
      ),
      inline: true,
    });
  }

  if (!configured.length) {
    embed.setDescription('No worker bots configured on the manager bot.');
  }

  return embed;
}

export async function execute(interaction: any) {
  if (!isManagerBot() || !isFleetMode()) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} Fleet list is only available on the manager bot.`, true),
    );
    return;
  }

  const embed = await buildListbotsEmbed(interaction.guild);
  await interaction.reply({ embeds: [embed], ephemeral: true });
}

export async function executePrefix(message: any) {
  return execute({
    reply: (payload: any) => message.reply(payload),
    guild: message.guild,
  });
}
