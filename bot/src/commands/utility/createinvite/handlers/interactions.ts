import { MessageFlags } from 'discord.js';

import { isBotDeveloper } from '@/commands/customize/utils/isBotDeveloper';
import { createGuildInvite } from '@/commands/utility/createinvite/utils/createGuildInvite';
import {
  CREATE_INVITE_IDS,
  buildCreateInviteDeniedUI,
  buildCreateInviteUI,
  createInviteReplyFlags,
} from '@/commands/utility/createinvite/ui/buildCreateInviteUI';

function deny(interaction: any) {
  return interaction.reply({
    components: [buildCreateInviteDeniedUI()],
    flags: createInviteReplyFlags(true),
  });
}

export async function handleCreateInviteSelect(interaction: any): Promise<boolean> {
  const id = String(interaction.customId ?? '');
  if (!id.startsWith(`${CREATE_INVITE_IDS.select}:`)) return false;

  if (!isBotDeveloper(interaction.user.id)) {
    await deny(interaction);
    return true;
  }

  const page = Number(id.slice(`${CREATE_INVITE_IDS.select}:`.length)) || 0;
  const guildId = interaction.values?.[0] as string | undefined;
  if (!guildId) {
    await interaction.reply({
      components: [buildCreateInviteDeniedUI()],
      flags: createInviteReplyFlags(true),
    });
    return true;
  }

  await interaction.deferUpdate();

  const guild =
    interaction.client.guilds.cache.get(guildId) ??
    (await interaction.client.guilds.fetch(guildId).catch(() => null));

  if (!guild) {
    await interaction.editReply({
      components: [
        buildCreateInviteUI(interaction.client, {
          page,
          result: {
            guildName: 'Unknown',
            guildId,
            error: 'Bot is not in that server (or it left).',
          },
        }),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
    return true;
  }

  const result = await createGuildInvite(guild);
  await interaction.editReply({
    components: [
      buildCreateInviteUI(interaction.client, {
        page,
        result: result.ok
          ? {
              guildName: guild.name,
              guildId: guild.id,
              url: result.url,
              channelName: result.channelName,
            }
          : {
              guildName: guild.name,
              guildId: guild.id,
              error: result.reason,
            },
      }),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
  return true;
}

export async function handleCreateInviteButton(interaction: any): Promise<boolean> {
  const id = String(interaction.customId ?? '');
  if (!id.startsWith(`${CREATE_INVITE_IDS.page}:`)) return false;

  if (!isBotDeveloper(interaction.user.id)) {
    await deny(interaction);
    return true;
  }

  const page = Number(id.slice(`${CREATE_INVITE_IDS.page}:`.length));
  if (!Number.isFinite(page) || page < 0) {
    await interaction.deferUpdate().catch(() => null);
    return true;
  }

  await interaction.update({
    components: [buildCreateInviteUI(interaction.client, { page })],
    flags: MessageFlags.IsComponentsV2,
  });
  return true;
}
