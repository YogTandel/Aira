import { ChannelType } from 'discord.js';
import { logger } from '@/utils/logger';
import { buildJailSetupProgressUI } from '@/commands/security/jail/ui/setup/ProgressUI';
import { buildJailSetupCompleteUI } from '@/commands/security/jail/ui/setup/CompleteUI';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { jailSettings } from '@/db/schema';

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

async function applyJailPermissions(guild: any, role: any, jailChannelId: string) {
  const channels = guild.channels.cache;

  for (const [, ch] of channels) {
    try {
      if (ch.id === jailChannelId) continue;
      if (ch.type === ChannelType.GuildCategory) continue;
      if (!ch.permissionOverwrites) continue;

      const everyonePerms = ch.permissionOverwrites.cache.get(guild.roles.everyone.id);
      const isPublic = !everyonePerms || everyonePerms.allow.has('ViewChannel');

      if (!isPublic) continue;

      await ch.permissionOverwrites.edit(role.id, {
        ViewChannel: false,
        SendMessages: false,
      });
    } catch (err) {
      logger.error(`Failed to update channel ${ch.id}`, err);
    }
  }
}

/**
 * MAIN FLOW
 */
export async function handleJailSetupFlow(interaction: any, i: any) {
  const guild = interaction.guild;
  const guildId = guild.id;

  /**
   * GET EXISTING SETTINGS
   */
  const [existing] = await db.select().from(jailSettings).where(eq(jailSettings.guildId, guildId));

  /**
   * STEP 1 → ROLE (REUSE IF EXISTS)
   */
  await i.update({
    components: [buildJailSetupProgressUI(i.client, 1, i.user)],
  });

  let role = existing?.jailRoleId && guild.roles.cache.get(existing.jailRoleId);

  if (!role) {
    role = await guild.roles.create({
      name: 'Quarantine',
      reason: 'Jail system setup',
      permissions: [],
    });
  }

  // Quarantine must sit below the bot or role adds fail with 50013 (Admin does not help).
  try {
    const me = guild.members.me ?? (await guild.members.fetchMe());
    const targetPos = Math.max(1, me.roles.highest.position - 1);
    if (role.position !== targetPos) {
      await role.setPosition(targetPos, { reason: 'Place Quarantine under bot for jail' });
    }
  } catch (err) {
    logger.warn('[Jail setup] Could not reposition Quarantine role:', err);
  }

  await delay(1000);

  /**
   * STEP 2 → CHANNEL
   */
  await i.editReply({
    components: [buildJailSetupProgressUI(i.client, 2, i.user)],
  });

  let channel = existing?.jailChannelId && guild.channels.cache.get(existing.jailChannelId);

  if (!channel) {
    channel = await guild.channels.create({
      name: 'jail',
      type: 0,
      permissionOverwrites: [
        { id: guild.roles.everyone.id, deny: ['ViewChannel'] },
        { id: role.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] },
        {
          id: guild.members.me.id,
          allow: ['ViewChannel', 'SendMessages', 'ManageChannels', 'ManageRoles'],
        },
      ],
    });
  }

  await delay(1000);

  /**
   * STEP 3 → PERMISSIONS
   */
  await i.editReply({
    components: [buildJailSetupProgressUI(i.client, 3, i.user)],
  });

  await applyJailPermissions(guild, role, channel.id);

  await delay(1500);

  /**
   * SAVE TO DATABASE
   */
  await db
    .insert(jailSettings)
    .values({
      guildId,
      enabled: true,
      jailRoleId: role.id,
      jailChannelId: channel.id,
      logChannelId: existing?.logChannelId ?? null,
    })
    .onConflictDoUpdate({
      target: jailSettings.guildId,
      set: {
        enabled: true,
        jailRoleId: role.id,
        jailChannelId: channel.id,
        logChannelId: existing?.logChannelId ?? null,
        updatedAt: new Date().toISOString(),
      },
    });

  /**
   * COMPLETE UI
   */
  await i.editReply({
    components: [buildJailSetupCompleteUI(i.client, role.id, channel.id)],
  });

  return { role, channel };
}
