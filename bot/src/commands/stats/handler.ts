import { MessageFlags } from 'discord.js';
import { buildStatsUI } from '@/commands/stats/ui/buildStatsUI';

export async function sendStats(ctx: any, page: string, isPrefix = false) {
  const client = ctx.client;

  const ui = await buildStatsUI(client, page);

  const msg = await ctx.reply({
    components: [ui],
    flags: MessageFlags.IsComponentsV2,
  });

  /**
   * ⏱ Disable buttons after 15s
   */
  setTimeout(async () => {
    try {
      const disabledUI = await buildStatsUI(client, page, true);

      if (isPrefix) {
        await msg.edit({
          components: [disabledUI],
          flags: MessageFlags.IsComponentsV2,
        });
      } else {
        await ctx.editReply({
          components: [disabledUI],
        });
      }
    } catch {}
  }, 30000);

  return msg;
}
