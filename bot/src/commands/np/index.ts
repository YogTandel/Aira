import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { sendErrorLog } from '@/utils/webhookLogger';
import { SlashCommandBuilder, MessageFlags } from 'discord.js';

import * as add from '@/commands/np/commands/add';
import * as remove from '@/commands/np/commands/remove';

import { isDev } from '@/commands/np/utils/isDev';
import { getBotProfile } from '@/utils/getBotProfile';
import { buildNPContainer } from '@/commands/np/ui/ui';
import { buildSimpleReply } from '@/ui/SimpleUI';

// Developer-only; only ever invoked via prefix, so skip the global slash deploy to save a slot.
export const skipSlashDeploy = true;

export const data = new SlashCommandBuilder()
  .setName('np')
  .setDescription('Manage no prefix users')
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add user')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove user')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true)),
  );

/**
 * SLASH
 */
export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  const target = interaction.options.getUser('user');
  const profile = await getBotProfile(interaction.guildId);

  if (!isDev(interaction.user.id)) {
    return interaction.reply(buildSimpleReply(`${icons.cross} Not allowed`, true));
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  try {
    if (sub === 'add') {
      await add.execute(interaction, target);

      return interaction.editReply({
        components: [
          buildNPContainer(
            interaction.client,
            `${icons.tick} No Prefix Enabled`,
            `> <@${target.id}> can now use commands without prefix`,
            target,
            profile,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }

    if (sub === 'remove') {
      await remove.execute(interaction, target);

      return interaction.editReply({
        components: [
          buildNPContainer(
            interaction.client,
            `${icons.cross} No Prefix Disabled`,
            `> <@${target.id}> can no longer use no prefix`,
            target,
            profile,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: { parse: [] },
      });
    }
  } catch (err) {
    logger.error(`NP Slash Error: ${(err as Error).message}`);
    await sendErrorLog(err, 'NP Slash', interaction.client);

    return interaction.editReply(buildSimpleReply(`${icons.cross} Failed`));
  }
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  if (!isDev(message.author.id)) {
    return message.reply(`${icons.cross} Not allowed`);
  }

  const sub = args[0];
  const user = message.mentions.users.first();

  if (!sub || !user) {
    return message.reply(`Usage: np add/remove @user`);
  }

  try {
    if (sub === 'add') {
      await add.executePrefix(message, user);
      return message.reply(`${icons.tick} ${user.username} can now use no prefix`);
    }

    if (sub === 'remove') {
      await remove.executePrefix(message, user);
      return message.reply(`${icons.tick} ${user.username} removed from no prefix`);
    }
  } catch (err) {
    logger.error(`NP Prefix Error: ${(err as Error).message}`);
    await sendErrorLog(err, 'NP Prefix', message.client);

    return message.reply(`${icons.cross} Failed`);
  }
}
