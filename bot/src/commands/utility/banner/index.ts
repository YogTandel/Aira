import { SlashCommandBuilder } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { buildProfileMediaUI } from '@/commands/utility/shared/buildProfileMediaUI';
import {
  fetchProfileContext,
  getDefaultView,
  resolveTargetUser,
} from '@/commands/utility/shared/profileMedia';

export const data = new SlashCommandBuilder()
  .setName('banner')
  .setDescription("View a user's profile banner")
  .addUserOption((opt) =>
    opt.setName('user').setDescription('The user to view (defaults to you)').setRequired(false),
  );

async function sendBannerUI(source: any, targetUser?: any, mentionUser = false) {
  const guild = source.guild ?? null;
  const user = resolveTargetUser(source, targetUser);
  const { user: fetched, member } = await fetchProfileContext(source.client, guild, user.id);
  const view = getDefaultView('banner', fetched, member);
  const payload = buildProfileMediaUI(
    'banner',
    fetched,
    member,
    view,
    guild?.id ?? null,
    mentionUser,
  );
  return source.reply(payload);
}

export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  return sendBannerUI(interaction, target ?? undefined, false);
}

export async function executePrefix(message: any, args: string[]) {
  const target = message.mentions.users.first();

  if (args.length > 0 && !target) {
    return message.reply(
      buildSimpleReply(`${icons.cross} Mention a user or run \`banner\` without arguments.`, false),
    );
  }

  return sendBannerUI(message, target ?? undefined, true);
}
