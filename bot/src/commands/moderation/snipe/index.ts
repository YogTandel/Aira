import { MessageFlags, PermissionFlagsBits, SlashCommandBuilder } from 'discord.js';

import { logger } from '@/utils/logger';
import { getSnipes } from '@/utils/snipeCache';
import { buildSnipeUI, buildSnipeEmptyUI, buildSnipeIndexErrorUI } from '@/commands/moderation/snipe/ui/SnipeUI';

/* ── COMMAND DATA ──────────────────────────────────────────────────────────── */

export const data = new SlashCommandBuilder()
  .setName('snipe')
  .setDescription('View recently deleted messages in this channel')
  .addIntegerOption((opt) =>
    opt
      .setName('number')
      .setDescription('Which deleted message to view (1 = most recent)')
      .setMinValue(1)
      .setMaxValue(5)
      .setRequired(false),
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages);

/* ── SLASH EXECUTE ────────────────────────────────────────────────────────── */

export async function execute(interaction: any) {
  const channelId = interaction.channel.id;
  const index = interaction.options.getInteger('number') ?? 1;
  const snipeData = getSnipes(channelId, index);

  if (!snipeData) {
    // Check if there are any snipes at all
    const all = getSnipes(channelId);
    if (!all || (Array.isArray(all) && all.length === 0)) {
      return interaction.reply({
        components: [buildSnipeEmptyUI()],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    // There are snipes but the index is out of range
    const total = Array.isArray(all) ? all.length : 1;
    return interaction.reply({
      components: [buildSnipeIndexErrorUI(total)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  return interaction.reply({
    components: [buildSnipeUI(snipeData as any)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/* ── PREFIX EXECUTE ───────────────────────────────────────────────────────── */

export async function executePrefix(message: any, args: string[]) {
  const channelId = message.channel.id;
  const index = args[0] ? Math.max(1, parseInt(args[0], 10) || 1) : 1;

  const snipeData = getSnipes(channelId, index);

  if (!snipeData) {
    const all = getSnipes(channelId);
    if (!all || (Array.isArray(all) && all.length === 0)) {
      return message.reply({
        components: [buildSnipeEmptyUI()],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    const total = Array.isArray(all) ? all.length : 1;
    return message.reply({
      components: [buildSnipeIndexErrorUI(total)],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  return message.reply({
    components: [buildSnipeUI(snipeData as any)],
    flags: MessageFlags.IsComponentsV2,
  });
}
