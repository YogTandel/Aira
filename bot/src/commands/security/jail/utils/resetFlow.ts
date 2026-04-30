import { logger } from '@/utils/logger';
import { buildJailResetProgressUI } from '@/commands/security/jail/ui/reset/ProgressUI';
import { buildJailResetCompleteUI } from '@/commands/security/jail/ui/reset/CompleteUI';

import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { jailSettings, jailedUsers, jailLogs } from '@/db/schema';

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

export async function handleJailResetFlow(interaction: any, i: any) {
  const guild = interaction.guild;
  const guildId = interaction.guild.id;

  let roleDeleted = false;
  let channelDeleted = false;
  let usersReleased = 0;
  let dbCleared = false;

  /**
   * STEP 1 → DELETE ROLE
   */
  await i.update({
    components: [buildJailResetProgressUI(i.client, 1, i.user)],
  });

  const role = guild.roles.cache.find((r: any) => r.name === 'Quarantine');

  if (role) {
    try {
      await role.delete('Jail reset');
      roleDeleted = true;
    } catch (err) {
      logger.error('Failed to delete role', err);
    }
  }

  await delay(1000);

  /**
   * STEP 2 → DELETE CHANNEL
   */
  await i.editReply({
    components: [buildJailResetProgressUI(i.client, 2, i.user)],
  });

  const channel = guild.channels.cache.find((c: any) => c.name === 'jail');

  if (channel) {
    try {
      await channel.delete('Jail reset');
      channelDeleted = true;
    } catch (err) {
      logger.error('Failed to delete channel', err);
    }
  }

  await delay(1000);

  /**
   * STEP 3 → CLEAR DATABASE
   */
  await i.editReply({
    components: [buildJailResetProgressUI(i.client, 3, i.user)],
  });

  try {
    // count users before delete (for UI)
    const users = await db.select().from(jailedUsers).where(eq(jailedUsers.guildId, guildId));

    usersReleased = users.length;

    await db.delete(jailedUsers).where(eq(jailedUsers.guildId, guildId));
    await db.delete(jailLogs).where(eq(jailLogs.guildId, guildId));
    await db.delete(jailSettings).where(eq(jailSettings.guildId, guildId));

    dbCleared = true;
  } catch (err) {
    logger.error('DB reset failed', err);
  }

  await delay(1200);

  /**
   * COMPLETE
   */
  await i.editReply({
    components: [
      buildJailResetCompleteUI(i.client, guild, {
        roleDeleted,
        channelDeleted,
        usersReleased,
        dbCleared,
      }),
    ],
  });
}
