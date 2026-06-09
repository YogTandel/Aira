import { db } from '@/db';
import { noPrefixUsers } from '@/db/schema';
import { sendSuccessLog } from '@/utils/webhookLogger';

export async function execute(interaction: any, target: any) {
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
        updatedAt: new Date().toISOString(),
      },
    });

  await sendSuccessLog({
    command: `np add`,
    user: interaction.user,
    guild: interaction.guild,
    channel: interaction.channel,
    client: interaction.client,
  });
}

export async function executePrefix(message: any, user: any) {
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
        updatedAt: new Date().toISOString(),
      },
    });

  await sendSuccessLog({
    command: `np add (prefix)`,
    user: message.author,
    guild: message.guild,
    channel: message.channel,
    client: message.client,
  });
}
