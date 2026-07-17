import { EmbedBuilder, MessageFlags } from 'discord.js';

import { getFleetState } from '@/music/fleet/state';
import { isFleetMode, isManagerBot } from '@/config/botRole';
import {
  buildFleetPresenceNote,
  getConfiguredPlayerIds,
  getGuildPresentPlayers,
  playerBotId,
  playerLabel,
} from '@/music/fleet/guildWorkers';
import { buildFleetWorkerInviteUrl } from '@/music/fleet/inviteLinks';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import type { FleetSlotStatus } from '@/music/fleet/types';

function formatFleetBotStatus(inGuild: boolean, status: FleetSlotStatus | undefined) {
  if (!inGuild) {
    return `${icons.cross} Not invited here`;
  }

  switch (status) {
    case 'playing':
      return `${icons.music} Playing`;
    case 'paused':
      return `${icons.warn} Paused`;
    case 'connecting':
      return `${icons.loading} Connecting`;
    case 'idle':
    default:
      return `${icons.tick} Ready`;
  }
}

async function buildListbotsEmbed(guild: any) {
  const state = await getFleetState(guild.id);
  const present = await getGuildPresentPlayers(guild);
  const configured = getConfiguredPlayerIds();

  const embed = new EmbedBuilder()
    .setTitle('Aira Music Fleet')
    .setColor(0x9b59b6)
    .setDescription(buildFleetPresenceNote(present));

  for (const workerId of configured) {
    const slot = state.slots.find((s) => s.workerId === workerId);
    const inGuild = present.includes(workerId);
    const botId = playerBotId(workerId);

    const status = formatFleetBotStatus(inGuild, slot?.status);
    const inviteUrl = !inGuild ? buildFleetWorkerInviteUrl(workerId) : null;

    const channel = slot?.voiceChannelName ? `#${slot.voiceChannelName}` : '—';
    const track = slot?.trackTitle ? `${slot.trackTitle} — ${slot.trackAuthor ?? ''}` : '—';

    let value = `${status}\nChannel: **${channel}**\nTrack: ${track}`;
    if (botId) value += `\nBot: <@${botId}>`;
    if (inviteUrl) value += `\nInvite: ${inviteUrl}`;

    embed.addFields({
      name: playerLabel(workerId),
      value: value.slice(0, 1024),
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
  await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}

export async function executePrefix(message: any) {
  return execute({
    reply: (payload: any) => message.reply(payload),
    guild: message.guild,
  });
}
