import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SlashCommandBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { env } from '@/config/env';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { noPrefixUsers } from '@/db/schema';
import { sendErrorLog, sendSuccessLog } from '@/utils/webhookLogger';

export const data = new SlashCommandBuilder()
  .setName('np')
  .setDescription('Manage no prefix users only for selected users')
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Add user to no prefix')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('remove')
      .setDescription('Remove user to no prefix')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true)),
  );

/**
 * UI BUILDER
 */
function buildContainer(client: any, title: string, description: string, user: any) {
  const timestamp = Math.floor(Date.now() / 1000);

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`## ${title}`),
          new TextDisplayBuilder().setContent(description),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 256 }))),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# No Prefix Users Update <t:${timestamp}:F>`),
    );
}

/**
 *  DEV CHECK
 */
function isDev(userId: string) {
  return env.DEVS_IDS.includes(userId);
}

/**
 *  SLASH COMMAND
 */
export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  const target = interaction.options.getUser('user');

  if (!isDev(interaction.user.id)) {
    return interaction.reply({
      content: `${icons.cross} Not allowed`,
      flags: MessageFlags.Ephemeral,
    });
  }

  await interaction.deferReply();

  try {
    /**
     * ADD
     */
    if (sub === 'add') {
      await db
        .insert(noPrefixUsers)
        .values({
          id: target.id,
          username: target.username,
          enabled: true,
        })
        .onConflictDoUpdate({
          target: noPrefixUsers.id,
          set: {
            enabled: true,
            username: target.username,
            updatedAt: new Date(),
          },
        });

      await sendSuccessLog({
        command: `np add`,
        user: interaction.user,
        guild: interaction.guild,
        channel: interaction.channel,
        client: interaction.client,
      });

      return interaction.editReply({
        components: [
          buildContainer(
            interaction.client,
            `${icons.tick} No Prefix Enabled`,
            `> <@${target.id}> can now use commands without prefix`,
            target,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: {
          parse: [],
        },
      });
    }

    /**
     * REMOVE
     */
    if (sub === 'remove') {
      await db
        .update(noPrefixUsers)
        .set({ enabled: false, updatedAt: new Date() })
        .where(eq(noPrefixUsers.id, target.id));

      await sendSuccessLog({
        command: `np remove`,
        user: interaction.user,
        guild: interaction.guild,
        channel: interaction.channel,
        client: interaction.client,
      });

      return interaction.editReply({
        components: [
          buildContainer(
            interaction.client,
            `${icons.cross} No Prefix Disabled`,
            `> <@${target.id}> can no longer use no prefix`,
            target,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
        allowedMentions: {
          parse: [],
        },
      });
    }
  } catch (err) {
    logger.error(`Error executing np (slash) command: ${(err as Error).message}`);
    await sendErrorLog(err, 'NP Command', interaction.client);
    return interaction.editReply({
      content: `${icons.cross} Failed`,
    });
  }
}

/**
 *  PREFIX COMMAND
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
      await db
        .insert(noPrefixUsers)
        .values({
          id: user.id,
          username: user.username,
          enabled: true,
        })
        .onConflictDoUpdate({
          target: noPrefixUsers.id,
          set: {
            enabled: true,
            username: user.username,
            updatedAt: new Date(),
          },
        });

      await sendSuccessLog({
        command: `np add (prefix)`,
        user: message.author,
        guild: message.guild,
        channel: message.channel,
        client: message.client,
      });

      return message.reply(`${icons.tick} ${user.username} can now use no prefix`);
    }

    if (sub === 'remove') {
      await db
        .update(noPrefixUsers)
        .set({ enabled: false, updatedAt: new Date() })
        .where(eq(noPrefixUsers.id, user.id));

      await sendSuccessLog({
        command: `np remove (prefix)`,
        user: message.author,
        guild: message.guild,
        channel: message.channel,
        client: message.client,
      });

      return message.reply(`${icons.tick} ${user.username} removed from no prefix`);
    }
  } catch (err) {
    logger.error(`Error executing np (prefix) command: ${(err as Error).message}`);
    await sendErrorLog(err, 'NP Prefix', message.client);
    return message.reply(`${icons.cross} Failed`);
  }
}
