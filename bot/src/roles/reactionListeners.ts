import type { MessageReaction, PartialMessageReaction, User, PartialUser } from 'discord.js';

import { findReactionRole } from '@/roles/db';
import { emojiToKey } from '@/roles/db';
import { toggleMemberRole } from '@/roles/toggle';
import { logger } from '@/utils/logger';

export async function handleReactionRoleAdd(
  reaction: MessageReaction | PartialMessageReaction,
  user: User | PartialUser,
) {
  if (user.bot) return;

  try {
    if (reaction.partial) await reaction.fetch();
    if (user.partial) await user.fetch();

    const message = reaction.message;
    if (!message.guild || !('members' in message.guild)) return;

    const member = await message.guild.members.fetch(user.id).catch(() => null);
    if (!member) return;

    const emoji = reaction.emoji;
    const key = emojiToKey(emoji);
    const mapping = await findReactionRole(message.id, key, 'reaction');
    if (!mapping?.enabled) return;

    await toggleMemberRole(member, mapping.roleId);
  } catch (err) {
    logger.error('[RoleReaction] add failed:', err);
  }
}

export async function handleReactionRoleRemove(
  reaction: MessageReaction | PartialMessageReaction,
  user: User | PartialUser,
) {
  if (user.bot) return;

  try {
    if (reaction.partial) await reaction.fetch();
    if (user.partial) await user.fetch();

    const message = reaction.message;
    if (!message.guild) return;

    const member = await message.guild.members.fetch(user.id).catch(() => null);
    if (!member) return;

    const key = emojiToKey(reaction.emoji);
    const mapping = await findReactionRole(message.id, key, 'reaction');
    if (!mapping?.enabled) return;

    const role = member.guild.roles.cache.get(mapping.roleId);
    if (role && member.roles.cache.has(role.id)) {
      await member.roles.remove(role, '[Role Reaction] Reaction removed').catch(() => null);
    }
  } catch (err) {
    logger.error('[RoleReaction] remove failed:', err);
  }
}
