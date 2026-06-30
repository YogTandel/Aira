import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import { isDev } from '@/commands/np/utils/isDev';
import { getBotProfile } from '@/utils/getBotProfile';
import { buildDevInviteUI } from '@/commands/utility/invite/ui/buildDevInviteUI';
import { buildInviteUI } from '@/commands/utility/invite/ui/buildInviteUI';

export const data = new SlashCommandBuilder()
  .setName('invite')
  .setDescription('Get an invite link to add the bot to your server');

function buildInvitePayload(client: any, user: any, guildId?: string | null, mentionUser = false) {
  const profilePromise = guildId ? getBotProfile(guildId) : Promise.resolve(null);

  return profilePromise.then((profile) => {
    const dev = isDev(user.id);
    const container = dev
      ? buildDevInviteUI(client, user, profile)
      : buildInviteUI(client, user, profile, mentionUser);

    return {
      components: [container],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: mentionUser ? { parse: ['users'] as const } : { parse: [] as const },
    };
  });
}

export async function execute(interaction: any) {
  const payload = await buildInvitePayload(
    interaction.client,
    interaction.user,
    interaction.guildId,
    false,
  );
  return interaction.reply(payload);
}

export async function executePrefix(message: any) {
  const payload = await buildInvitePayload(
    message.client,
    message.author,
    message.guildId,
    true,
  );
  return message.reply(payload);
}
