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

  const hasHigherRole = member.roles.highest.position > botMember.roles.highest.position;

  if (member.permissions.has('Administrator') && hasHigherRole) return true;

  if (member.permissions.has('ManageGuild') && hasHigherRole) return true;

  return false;
}
