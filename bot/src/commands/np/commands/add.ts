import { db } from '@/db';
import { noPrefixUsers } from '@/db/schema';
import { cacheNoPrefixUser, invalidateNoPrefixUserCache } from '@/commands/np/db/npDb';
import { sendSuccessLog } from '@/utils/webhookLogger';

async function upsertNoPrefixUser(user: { id: string; username: string }) {
  await db
    .insert(noPrefixUsers)
    .values({
      id: user.id,
      username: user.username,
      enabled: true,
      type: 'lifetime',
    })
    .onConflictDoUpdate({
      target: noPrefixUsers.id,
      set: {
        enabled: true,
        username: user.username,
        type: 'lifetime',
        updatedAt: new Date().toISOString(),
      },
    });

  await invalidateNoPrefixUserCache(user.id);
  await cacheNoPrefixUser({
    id: user.id,
    username: user.username,
    enabled: true,
    type: 'lifetime',
    expiresAt: null,
  });
}

export async function execute(interaction: any, target: any) {
  await upsertNoPrefixUser(target);

  await sendSuccessLog({
    command: `np add`,
    user: interaction.user,
    guild: interaction.guild,
    channel: interaction.channel,
    client: interaction.client,
  });
}

export async function executePrefix(message: any, user: any) {
  await upsertNoPrefixUser(user);

  await sendSuccessLog({
    command: `np add (prefix)`,
    user: message.author,
    guild: message.guild,
    channel: message.channel,
    client: message.client,
  });
}
