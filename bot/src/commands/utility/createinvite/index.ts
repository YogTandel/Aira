import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import { isBotDeveloper } from '@/commands/customize/utils/isBotDeveloper';
import {
  buildCreateInviteDeniedUI,
  buildCreateInviteUI,
  createInviteReplyFlags,
} from '@/commands/utility/createinvite/ui/buildCreateInviteUI';

// Developer-only; only ever invoked via prefix, so skip the global slash deploy to save a slot.
export const skipSlashDeploy = true;

export const data = new SlashCommandBuilder()
  .setName('createinvite')
  .setDescription('Create an invite for a server the bot is in (developers only)');

async function sendCreateInvitePanel(ctx: any, ephemeral: boolean) {
  const userId = ctx.user?.id ?? ctx.author?.id;
  if (!userId || !isBotDeveloper(userId)) {
    return ctx.reply({
      components: [buildCreateInviteDeniedUI()],
      flags: ephemeral
        ? createInviteReplyFlags(true)
        : MessageFlags.IsComponentsV2,
    });
  }

  return ctx.reply({
    components: [buildCreateInviteUI(ctx.client)],
    flags: createInviteReplyFlags(ephemeral),
  });
}

export async function execute(interaction: any) {
  return sendCreateInvitePanel(interaction, true);
}

export async function executePrefix(message: any) {
  return sendCreateInvitePanel(message, false);
}
