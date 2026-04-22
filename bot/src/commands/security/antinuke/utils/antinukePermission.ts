import { db } from '@/db';
import { env } from '@/config/env';
import { eq, and } from 'drizzle-orm';
import { extraOwners } from '@/db/schema';

const BOT_OWNERS = env.DEVS_IDS;

export async function hasAntinukeAccess(interactionOrMessage: any) {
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
   * EXTRA OWNER (FULL BYPASS — YOUR REQUIREMENT)
   */
  const extra = await db
    .select()
    .from(extraOwners)
    .where(and(eq(extraOwners.guildId, guild.id), eq(extraOwners.userId, user.id)))
    .limit(1);

  if (extra.length > 0) return true;

  /**
   * HIERARCHY CHECK (APPLIES TO ADMINS + MODS)
   */
  if (member.roles.highest.position >= botMember.roles.highest.position) {
    return false;
  }

  /**
   * ADMIN
   */
  if (member.permissions.has('Administrator')) return true;

  /**
   * MOD PERMISSIONS (CUSTOM LOGIC)
   * You can tweak this list
   */
  if (member.permissions.has('ManageGuild')) return true;

  return false;
}
