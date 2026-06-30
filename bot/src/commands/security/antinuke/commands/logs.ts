import { db } from '@/db';
import { icons } from '@/utils/icons';
import { antinuke } from '@/db/schema';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildLogsSuccessUI } from '@/commands/security/antinuke/ui/LogsUI';

export async function execute(interaction: any) {
  if (!interaction.guild) return;

  const channel = interaction.options.getChannel('channel');

  /**
   * VALIDATION
   */
  if (!channel || !channel.isTextBased()) {
    return interaction.reply(
      buildSimpleReply(`${icons.cross} Please select a valid text channel`, true),
    );
  }

  /**
   * SAVE TO DB
   */
  await db
    .insert(antinuke)
    .values({
      guildId: interaction.guild.id,
      logChannelId: channel.id,
    })
    .onConflictDoUpdate({
      target: antinuke.guildId,
      set: {
        logChannelId: channel.id,
        updatedAt: new Date().toISOString(),
      },
    });

  /**
   * UI RESPONSE
   */
  const ui = buildLogsSuccessUI(interaction.user, channel);

  return interaction.reply(ui);
}

/**
 * PREFIX VERSION
 */
export async function executePrefix(message: any, args: string[]) {
  if (!message.guild) return;

  const channel = message.mentions.channels.first() || message.guild.channels.cache.get(args[0]);

  if (!channel || !channel.isTextBased()) {
    return message.reply(buildSimpleReply(`${icons.cross} Please mention a valid text channel`));
  }

  await db
    .insert(antinuke)
    .values({
      guildId: message.guild.id,
      logChannelId: channel.id,
    })
    .onConflictDoUpdate({
      target: antinuke.guildId,
      set: {
        logChannelId: channel.id,
        updatedAt: new Date().toISOString(),
      },
    });

  const ui = buildLogsSuccessUI(message.author, channel);

  return message.reply(ui);
}
