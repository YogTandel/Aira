import { SlashCommandBuilder } from 'discord.js';

import { formatCooldown, getReportCooldownRemaining, markReportSent } from '@/report/cooldown';
import { buildPrefixMentionReply, buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { sendReportLog } from '@/utils/webhookLogger';

const MIN_WORDS = 8;

export const data = new SlashCommandBuilder()
  .setName('report')
  .setDescription("Report a bug, broken command, or translation mistake to Aira's developers")
  .addStringOption((opt) =>
    opt
      .setName('message-to-dev')
      .setDescription('Describe the problem in a clear, complete sentence')
      .setRequired(true),
  );

function validateReport(userId: string, guild: any, message: string): string | null {
  const remaining = getReportCooldownRemaining(userId);
  if (remaining > 0) {
    return `${icons.cross} You must wait **${formatCooldown(remaining)}** before submitting another report.`;
  }

  if (!guild) {
    return `${icons.cross} This command only works in a server.`;
  }

  if (guild.ownerId !== userId) {
    return `${icons.cross} Only the **server owner** can submit a bug report.`;
  }

  if (message.trim().split(/\s+/).filter(Boolean).length < MIN_WORDS) {
    return `${icons.cross} Please describe the problem in a full sentence (at least ${MIN_WORDS} words).`;
  }

  return null;
}

export async function execute(interaction: any) {
  const message = interaction.options.getString('message-to-dev', true);
  const denied = validateReport(interaction.user.id, interaction.guild, message);
  if (denied) return interaction.reply(buildSimpleReply(denied, true));

  await sendReportLog({
    client: interaction.client,
    user: interaction.user,
    guild: interaction.guild,
    message,
  });
  markReportSent(interaction.user.id);

  return interaction.reply(
    buildSimpleReply(`${icons.tick} Thanks for the report! Our developers will take a look.`, true),
  );
}

export async function executePrefix(message: any, args: string[]) {
  const text = args.join(' ').trim();
  const denied = validateReport(message.author.id, message.guild, text);
  if (denied) return message.reply(buildPrefixMentionReply(message.author, denied));

  await sendReportLog({
    client: message.client,
    user: message.author,
    guild: message.guild,
    message: text,
  });
  markReportSent(message.author.id);

  return message.reply(
    buildPrefixMentionReply(
      message.author,
      `${icons.tick} Thanks for the report! Our developers will take a look.`,
    ),
  );
}
