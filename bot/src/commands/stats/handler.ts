import { env } from '@/config/env';
import { icons } from '@/utils/icons';
import { ContainerBuilder, MessageFlags, TextDisplayBuilder } from 'discord.js';
import { buildStatsUI } from '@/commands/stats/ui/buildStatsUI';

export function canUseStats(userId: string) {
  return env.DEVS_IDS.includes(userId);
}

export async function sendStats(ctx: any, page: string, isPrefix = false) {
  const userId = ctx.user?.id ?? ctx.author?.id;

  if (!userId || !canUseStats(userId)) {
    return ctx.reply({
      components: [
        new ContainerBuilder().addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.cross} Developer Only**`,
              ``,
              `> Only bot developers can use this command.`,
            ].join('\n'),
          ),
        ),
      ],
      flags: isPrefix
        ? MessageFlags.IsComponentsV2
        : MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const client = ctx.client;

  const ui = await buildStatsUI(client, page);

  const msg = await ctx.reply({
    components: [ui],
    flags: MessageFlags.IsComponentsV2,
  });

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
