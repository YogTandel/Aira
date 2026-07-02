import { SlashCommandBuilder } from 'discord.js';

import { getNpStats } from '@/commands/np/db/npDb';
import { canViewNpStats } from '@/commands/np/utils/canViewNpStats';
import { buildNpStatsUI } from '@/commands/npstats/ui/buildNpStatsUI';
import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';

export const data = new SlashCommandBuilder()
  .setName('npstats')
  .setDescription('View no-prefix system database statistics');

export async function execute(interaction: any) {
  const allowed = await canViewNpStats(
    interaction.guild,
    interaction.member,
    interaction.user.id,
  );

  if (!allowed) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} Only the **server owner**, **administrators** (above bot role), or **bot developers** can use this.`,
        true,
      ),
    );
  }

  const stats = await getNpStats();
  const payload = buildNpStatsUI(stats, interaction.user.username);

  return interaction.reply(payload);
}

export async function executePrefix(message: any) {
  const allowed = await canViewNpStats(message.guild, message.member, message.author.id);

  if (!allowed) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} Only the **server owner**, **administrators** (above bot role), or **bot developers** can use this.`,
        false,
      ),
    );
  }

  const stats = await getNpStats();
  const payload = buildNpStatsUI(stats, message.author.username);

  return message.reply(payload);
}
