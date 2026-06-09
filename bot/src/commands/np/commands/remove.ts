import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { noPrefixUsers } from '@/db/schema';
import { sendSuccessLog } from '@/utils/webhookLogger';

export async function execute(interaction: any, target: any) {
  await db
    .update(noPrefixUsers)
    .set({ enabled: false, updatedAt: new Date().toISOString() })
    .where(eq(noPrefixUsers.id, target.id));

  await sendSuccessLog({
    command: `np remove`,
    user: interaction.user,
    guild: interaction.guild,
    channel: interaction.channel,
    client: interaction.client,
  });
}

export async function executePrefix(message: any, user: any) {
  await db
    .update(noPrefixUsers)
    .set({ enabled: false, updatedAt: new Date().toISOString() })
    .where(eq(noPrefixUsers.id, user.id));

  await sendSuccessLog({
    command: `np remove (prefix)`,
    user: message.author,
    guild: message.guild,
    channel: message.channel,
    client: message.client,
  });
}
