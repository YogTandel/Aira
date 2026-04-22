import { db } from '@/db';
import { env } from '@/config/env';
import { eq, and } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

const BOT_OWNERS = env.DEVS_IDS;

export async function hasWhitelistAccess(interactionOrMessage: any) {
  const user = interactionOrMessage.user ?? interactionOrMessage.author;
  const guild = interactionOrMessage.guild;

  if (!guild) return false;

  const member = await guild.members.fetch(user.id).catch(() => null);
  const botMember = guild.members.me;

  if (!member || !botMember) return false;

  /**
   * SERVER OWNER (FULL BYPASS)
   */
  if (guild.ownerId === user.id) return true;

  /**
   * BOT OWNER (FULL BYPASS)
   */
  if (BOT_OWNERS.includes(user.id)) return true;

  /**
   * EXTRA OWNER (FULL BYPASS)
   */
  const extra = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guild.id), eq(extraOwners.userId, user.id)))
    .limit(1);

  if (extra.length > 0) return true;

  /**
   *  ROLE HIERARCHY CHECK (IMPORTANT)
   */
  if (member.roles.highest.position >= botMember.roles.highest.position) {
    return false;
  }

  /**
   *  ONLY ADMINS ALLOWED (NO MODS)
   */
  if (member.permissions.has('Administrator')) return true;

  return false;
}
