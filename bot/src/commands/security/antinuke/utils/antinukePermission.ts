import { db } from '@/db';
import { env } from '@/config/env';
import { eq, and } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

const BOT_OWNERS = env.DEVS_IDS;

export async function hasAntinukeAccess(interactionOrMessage: any) {
  const user = interactionOrMessage.user ?? interactionOrMessage.author;
  const guild = interactionOrMessage.guild;

  if (!guild) return false;

  /**
   *  SERVER OWNER
   */
  if (guild.ownerId === user.id) return true;

  /**
   *  ADMIN PERMISSION
   */
  const member = await guild.members.fetch(user.id);
  if (member.permissions.has('Administrator')) return true;

  /**
   *  BOT OWNER
   */
  if (BOT_OWNERS.includes(user.id)) return true;

  /**
   *  EXTRA OWNER (DB)
   */
  const data = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guild.id), eq(extraOwners.userId, user.id)))
    .limit(1);

  if (data.length > 0) return true;

  return false;
}
