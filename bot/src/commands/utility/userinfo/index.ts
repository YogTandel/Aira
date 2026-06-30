import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';
import {
  fetchProfileContext,
  resolveTargetUser,
} from '@/commands/utility/shared/profileMedia';
import { buildUserInfoUI } from '@/commands/utility/userinfo/ui/buildUserInfoUI';
import { getUserInfo } from '@/commands/utility/userinfo/utils/getUserInfo';

export const data = new SlashCommandBuilder()
  .setName('userinfo')
  .setDescription("View a user's information")
  .addUserOption((opt) =>
    opt.setName('user').setDescription('The user to view (defaults to you)').setRequired(false),
  );

async function sendUserInfo(source: any, targetUser?: any, mentionUser = false) {
  const guild = source.guild ?? null;
  const user = resolveTargetUser(source, targetUser);
  const { user: fetched, member } = await fetchProfileContext(source.client, guild, user.id);
  const info = await getUserInfo(fetched, member);
  const requester = source.user ?? source.author;

  return source.reply({
    components: [buildUserInfoUI(fetched, info, mentionUser, requester)],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: mentionUser ? { users: [fetched.id] } : { parse: [] },
  });
}

export async function execute(interaction: any) {
  const target = interaction.options.getUser('user');
  return sendUserInfo(interaction, target ?? undefined, false);
}

export async function executePrefix(message: any, args: string[]) {
  const target = message.mentions.users.first();

  if (args.length > 0 && !target) {
    return message.reply(
      buildSimpleReply(`${icons.cross} Mention a user or run \`userinfo\` without arguments.`, false),
    );
  }

  return sendUserInfo(message, target ?? undefined, true);
}
