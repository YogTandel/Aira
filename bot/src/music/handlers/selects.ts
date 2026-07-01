import { MessageFlags } from 'discord.js';

import { buildNowPlayingControlsOnly } from '@/commands/music/ui/buildNowPlayingUI';
import { mirrorPlayingViews } from '@/music/panel';
import {
  applyMusicFilter,
  getFilterLabel,
  getPlayerControlState,
  type MusicFilterId,
} from '@/music/playerControls';
import {
  assertSameVoice,
  getPlayer,
} from '@/music/utils';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';

export async function handleMusicSelect(interaction: any) {
  if (interaction.customId !== 'music:filters') return false;

  const player = getPlayer(interaction.client, interaction.guild.id);
  if (!player) {
    await interaction.reply(buildSimpleReply(`${icons.cross} No active player.`, true));
    return true;
  }

  const same = assertSameVoice(interaction.member, player, true);
  if (!same.ok) {
    await interaction.reply(same.error);
    return true;
  }

  const filterId = interaction.values[0] as MusicFilterId;
  applyMusicFilter(player, filterId);

  await interaction.update(
    buildNowPlayingControlsOnly(
      { kind: 'active', state: getPlayerControlState(player) },
      player,
    ),
  );

  await mirrorPlayingViews(interaction.client, player, interaction.message);

  const label = getFilterLabel(filterId === 'none' ? null : filterId);
  await interaction.followUp({
    content: `${icons.music} Audio filter set to **${label}**.`,
    flags: MessageFlags.Ephemeral,
  });

  return true;
}
