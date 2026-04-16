import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SlashCommandBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ChatInputCommandInteraction,
  Attachment,
  Client,
} from 'discord.js';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { icons } from '@/utils/icons';
import { logger } from '@/utils/logger';
import { botProfiles } from '@/db/schema';
import { uploadImage } from '@/utils/uploader';
import { ApplyGuildProfileOptions } from '@/types';
import { enqueueProfileUpdate } from '@/utils/profileQueue';
import { sendErrorLog, sendSuccessLog } from '@/utils/webhookLogger';

/**
 * APPLY PROFILE (FIXED)
 */
export async function applyGuildProfile({
  client,
  guildId,
  name,
  avatarUrl,
  bannerUrl,
}: ApplyGuildProfileOptions): Promise<void> {
  try {
    const body: {
      nick?: string | null;
      avatar?: string | null;
      banner?: string | null;
    } = {};

    if (name !== undefined) body.nick = name;

    if (avatarUrl !== undefined) {
      if (avatarUrl === null) {
        body.avatar = null;
      } else {
        const res = await fetch(avatarUrl);
        if (!res.ok) throw new Error(`Avatar fetch failed`);

        const buffer = Buffer.from(await res.arrayBuffer());

        if (buffer.length <= 256_000) {
          const base64 = buffer.toString('base64');
          const mime = res.headers.get('content-type') ?? 'image/png';
          body.avatar = `data:${mime};base64,${base64}`;
        } else {
          logger.warn('Avatar too large, skipped');
        }
      }
    }

    if (bannerUrl !== undefined) {
      if (bannerUrl === null) {
        body.banner = null;
      } else {
        const res = await fetch(bannerUrl);
        if (!res.ok) throw new Error(`Banner fetch failed`);

        const buffer = Buffer.from(await res.arrayBuffer());
        const base64 = buffer.toString('base64');
        const mime = res.headers.get('content-type') ?? 'image/png';

        body.banner = `data:${mime};base64,${base64}`;
      }
    }

    await new Promise((r) => setTimeout(r, 800));

    await client.rest.patch(`/guilds/${guildId}/members/@me`, { body });
  } catch (err) {
    logger.error(`Apply failed: ${err instanceof Error ? err.message : err}`);
  }
}

/**
 * RESET
 */
async function resetGuildProfile(client: Client, guildId: string) {
  const guild = await client.guilds.fetch(guildId);
  const me = await guild.members.fetchMe();

  await me.setNickname(null).catch(() => {});

  await client.rest
    .patch(`/guilds/${guildId}/members/@me`, {
      body: {
        avatar: null,
        banner: null,
      },
    })
    .catch(() => {});
}

/**
 * COMMAND
 */
export const data = new SlashCommandBuilder()
  .setName('customize')
  .setDescription('Customize bot for this server')
  .addSubcommand((sub) =>
    sub
      .setName('set')
      .setDescription('Set full profile')
      .addStringOption((o) => o.setName('name').setDescription('Name'))
      .addAttachmentOption((o) => o.setName('avatar').setDescription('Upload avatar'))
      .addStringOption((o) => o.setName('avatar_url').setDescription('Avatar URL'))
      .addStringOption((o) => o.setName('banner_url').setDescription('Banner URL')),
  )
  .addSubcommand((sub) =>
    sub
      .setName('edit')
      .setDescription('Edit specific fields')
      .addStringOption((o) => o.setName('name').setDescription('Name'))
      .addAttachmentOption((o) => o.setName('avatar').setDescription('Upload avatar'))
      .addStringOption((o) => o.setName('avatar_url').setDescription('Avatar URL'))
      .addStringOption((o) => o.setName('banner_url').setDescription('Banner URL')),
  )
  .addSubcommand((sub) => sub.setName('remove').setDescription('Reset profile'))
  .addSubcommand((sub) => sub.setName('refresh').setDescription('Re-apply profile'));

/**
 * UI
 */
function buildContainer(client: Client, data: any, title: string) {
  const timestamp = Math.floor(Date.now() / 1000);

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`## ${title}`),
          new TextDisplayBuilder().setContent(
            [
              `> **Name:** ${data.botName || client.user?.username}`,
              `> **Avatar:** ${data.avatarUrl ? `[Click](${data.avatarUrl})` : 'Default'}`,
              `> **Banner:** ${data.bannerUrl ? `[Click](${data.bannerUrl})` : 'None'}`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            data.avatarUrl || client.user?.displayAvatarURL({ size: 256 }),
          ),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setSpacing(SeparatorSpacingSize.Small).setDivider(true),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Customize Profile Update <t:${timestamp}:F>`),
    );
}

/**
 * EXECUTE
 */
export async function execute(interaction: ChatInputCommandInteraction) {
  const sub = interaction.options.getSubcommand();
  await interaction.deferReply();

  const guildId = interaction.guildId!;
  const client = interaction.client;

  try {
    if (sub === 'set' || sub === 'edit') {
      const name = interaction.options.getString('name');
      const avatarAttachment = interaction.options.getAttachment('avatar') as Attachment | null;
      const avatarUrlInput = interaction.options.getString('avatar_url');
      const bannerUrl = interaction.options.getString('banner_url');

      const [existing] = await db
        .select()
        .from(botProfiles)
        .where(eq(botProfiles.guildId, guildId))
        .limit(1);

      let avatarUrl = existing?.avatarUrl ?? null;

      if (avatarAttachment) {
        const res = await fetch(avatarAttachment.url);
        const buffer = Buffer.from(await res.arrayBuffer());
        avatarUrl = await uploadImage(buffer);
      } else if (avatarUrlInput) {
        avatarUrl = avatarUrlInput;
      }

      const finalData = {
        botName: name ?? existing?.botName ?? null,
        avatarUrl,
        bannerUrl: bannerUrl ?? existing?.bannerUrl ?? null,
      };

      await db
        .insert(botProfiles)
        .values({ guildId, ...finalData })
        .onConflictDoUpdate({
          target: botProfiles.guildId,
          set: { ...finalData, updatedAt: new Date() },
        });
      enqueueProfileUpdate({
        client,
        guildId,
        name: finalData.botName,
        avatarUrl: finalData.avatarUrl,
        bannerUrl: finalData.bannerUrl,
      });

      await applyGuildProfile({
        client,
        guildId,
        name: finalData.botName,
        avatarUrl: finalData.avatarUrl,
        bannerUrl: finalData.bannerUrl,
      });

      await sendSuccessLog({
        command: `customize ${sub}`,
        user: interaction.user,
        guild: interaction.guild,
        channel: interaction.channel,
        client,
      });

      return interaction.editReply({
        components: [
          buildContainer(
            client,
            finalData,
            sub === 'set' ? `${icons.tick} Profile Set` : `${icons.tick} Profile Updated`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (sub === 'remove') {
      await db.delete(botProfiles).where(eq(botProfiles.guildId, guildId));
      await resetGuildProfile(client, guildId);

      return interaction.editReply({
        components: [buildContainer(client, {}, `${icons.tick} Profile Removed`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    if (sub === 'refresh') {
      const [profile] = await db
        .select()
        .from(botProfiles)
        .where(eq(botProfiles.guildId, guildId))
        .limit(1);

      if (!profile) throw new Error('NO_PROFILE');

      await applyGuildProfile({
        client,
        guildId,
        name: profile.botName,
        avatarUrl: profile.avatarUrl,
        bannerUrl: profile.bannerUrl,
      });

      return interaction.editReply({
        components: [buildContainer(client, profile, `${icons.tick} Profile Refreshed`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }
  } catch (err) {
    logger.error(`Error executing customize (slash) command: ${(err as Error).message}`);
    await sendErrorLog(err, 'Customize Command');

    return interaction.editReply({
      content: `${icons.cross} Failed`,
    });
  }
}

/**
 * PREFIX VERSION
 */
export async function executePrefix(message: any, args: string[]) {
  const client = message.client;
  const guildId = message.guildId;

  if (!guildId) return;

  const sub = args.shift()?.toLowerCase();

  try {
    /**
     * 🔹 SET / EDIT
     */
    if (sub === 'set' || sub === 'edit') {
      const name = args[0] || null;
      const avatarUrl = args[1] || null;
      const bannerUrl = args[2] || null;

      const [existing] = await db
        .select()
        .from(botProfiles)
        .where(eq(botProfiles.guildId, guildId))
        .limit(1);

      const finalData = {
        botName: name ?? existing?.botName ?? null,
        avatarUrl: avatarUrl ?? existing?.avatarUrl ?? null,
        bannerUrl: bannerUrl ?? existing?.bannerUrl ?? null,
      };

      await db
        .insert(botProfiles)
        .values({ guildId, ...finalData })
        .onConflictDoUpdate({
          target: botProfiles.guildId,
          set: { ...finalData, updatedAt: new Date() },
        });

      enqueueProfileUpdate({
        client,
        guildId,
        name: finalData.botName,
        avatarUrl: finalData.avatarUrl,
        bannerUrl: finalData.bannerUrl,
      });

      await applyGuildProfile({
        client,
        guildId,
        name: finalData.botName,
        avatarUrl: finalData.avatarUrl,
        bannerUrl: finalData.bannerUrl,
      });

      await sendSuccessLog({
        command: `customize ${sub}`,
        user: message.author,
        guild: message.guild,
        channel: message.channel,
        client,
      });

      return message.reply({
        components: [
          buildContainer(
            client,
            finalData,
            sub === 'set' ? `${icons.tick} Profile Set` : `${icons.tick} Profile Updated`,
          ),
        ],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * 🔹 REMOVE
     */
    if (sub === 'remove') {
      await db.delete(botProfiles).where(eq(botProfiles.guildId, guildId));
      await resetGuildProfile(client, guildId);

      return message.reply({
        components: [buildContainer(client, {}, `${icons.tick} Profile Removed`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * 🔹 REFRESH
     */
    if (sub === 'refresh') {
      const [profile] = await db
        .select()
        .from(botProfiles)
        .where(eq(botProfiles.guildId, guildId))
        .limit(1);

      if (!profile) throw new Error('NO_PROFILE');

      await applyGuildProfile({
        client,
        guildId,
        name: profile.botName,
        avatarUrl: profile.avatarUrl,
        bannerUrl: profile.bannerUrl,
      });

      return message.reply({
        components: [buildContainer(client, profile, `${icons.tick} Profile Refreshed`)],
        flags: MessageFlags.IsComponentsV2,
      });
    }

    /**
     * ❌ INVALID
     */
    return message.reply(`${icons.cross} Invalid usage`);
  } catch (err) {
    logger.error('Error executing customize (prefix) command: ', err);
    await sendErrorLog(err, 'Customize Prefix Command', client);

    return message.reply(`${icons.cross} Failed`);
  }
}
