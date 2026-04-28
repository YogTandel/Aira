import { MessageFlags } from 'discord.js';
import { buildNoAccessUI } from '@/commands/customize/ui/NoAccessUI';
import { hasSystemAccess } from '@/commands/customize/utils/hasSystemAccess';

/**
 * CHECK + AUTO REPLY
 */
export async function checkAccessAndReply(ctx: any, isPrefix = false) {
  const guild = ctx.guild;
  const member = isPrefix ? ctx.member : ctx.member;
  const user = isPrefix ? ctx.author : ctx.user;

  const allowed = await hasSystemAccess(guild, member, user.id);

  if (allowed) return true;

  if (isPrefix) {
    await ctx.reply({
      components: [buildNoAccessUI(ctx.client, user)],
      flags: MessageFlags.IsComponentsV2,
    });
  } else {
    await ctx.reply({
      components: [buildNoAccessUI(ctx.client, user)],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  return false;
}
