import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { jailSettings } from '@/db/schema';

import { logger } from '@/utils/logger';
import { icons } from '@/utils/icons';

/**
 * SEND JAIL LOG
 */
export async function sendJailLog(
  client: any,
  guild: any,
  action: 'jail' | 'unjail',
  target: string,
  moderator: string,
  reason?: string,
) {
  try {
    /**
     * GET SETTINGS
     */
    const [settings] = await db
      .select()
      .from(jailSettings)
      .where(eq(jailSettings.guildId, guild.id));

    if (!settings?.logChannelId) return;

    /**
     * GET CHANNEL
     */
    const channel = guild.channels.cache.get(settings.logChannelId);

    if (!channel || !channel.isTextBased()) return;

    /**
     * BUILD UI
     */
    const isJail = action === 'jail';

    const title = isJail ? `**- ${icons.warn} User Jailed**` : `**- ${icons.tick} User Released**`;

    const description = [
      title,
      ``,
      `> **User:** ${target}`,
      `> **Moderator:** ${moderator}`,
      `> **Action:** ${isJail ? 'Jail' : 'Unjail'}`,
      `> **Reason:** ${reason || (isJail ? 'No reason provided' : 'Manual unjail')}`,
      ``,
      `> **Time:** <t:${Math.floor(Date.now() / 1000)}:R>`,
    ].join('\n');

    const ui = new ContainerBuilder().addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(description))
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(
            guild.iconURL({ size: 1024 }) || client.user.displayAvatarURL(),
          ),
        ),
    );

    /**
     * SEND
     */
    await channel.send({
      components: [ui],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] },
    });
  } catch (err) {
    logger.error('sendJailLog error:', err);
  }
}
