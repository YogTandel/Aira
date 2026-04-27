import { ChannelType } from 'discord.js';
import { buildJailSetupProgressUI } from '@/commands/security/jail/ui/setup/ProgressUI';
import { buildJailSetupCompleteUI } from '@/commands/security/jail/ui/setup/CompleteUI';

import { db } from '@/db';
import { jailSettings } from '@/db/schema';

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

async function applyJailPermissions(guild: any, role: any, jailChannelId: string) {
  const channels = guild.channels.cache;

  for (const [, ch] of channels) {
    try {
      if (ch.id === jailChannelId) continue;
      if (ch.type === ChannelType.GuildCategory) continue;
      if (!ch.permissionOverwrites) continue;

      const everyonePerms = ch.permissionOverwrites.cache.get(guild.roles.everyone.id);
      const isPublic = !everyonePerms || everyonePerms.allow.has('ViewChannel');

      if (!isPublic) continue;

      await ch.permissionOverwrites.edit(role.id, {
        ViewChannel: false,
        SendMessages: false,
      });
    } catch (err) {
      console.error(`Failed to update channel ${ch.id}`, err);
    }
  }
}

/**
 * MAIN FLOW
 */
export async function handleJailSetupFlow(interaction: any, i: any) {
  /**
   * STEP 1 → ROLE
   */
  await i.update({
    components: [buildJailSetupProgressUI(i.client, 1, i.user)],
  });

  const role = await interaction.guild.roles.create({
    name: 'Quarantine',
    reason: 'Jail system setup',
  });

  await delay(1000);

  /**
   * STEP 2 → CHANNEL
   */
  await i.editReply({
    components: [buildJailSetupProgressUI(i.client, 2, i.user)],
  });

  const channel = await interaction.guild.channels.create({
    name: 'jail',
    type: 0,
    permissionOverwrites: [
      { id: interaction.guild.roles.everyone.id, deny: ['ViewChannel'] },
      { id: role.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] },
      {
        id: interaction.guild.members.me.id,
        allow: ['ViewChannel', 'SendMessages', 'ManageChannels', 'ManageRoles'],
      },
    ],
  });

  await delay(1000);

  /**
   * STEP 3 → PERMISSIONS
   */
  await i.editReply({
    components: [buildJailSetupProgressUI(i.client, 3, i.user)],
  });

  await applyJailPermissions(interaction.guild, role, channel.id);

  await delay(1500);

  /**
   * 🔥 SAVE TO DATABASE
   */
  await db
    .insert(jailSettings)
    .values({
      guildId: interaction.guild.id,
      enabled: false,
      jailRoleId: role.id,
      jailChannelId: channel.id,
    })
    .onConflictDoUpdate({
      target: jailSettings.guildId,
      set: {
        jailRoleId: role.id,
        jailChannelId: channel.id,
        updatedAt: new Date(),
      },
    });

  /**
   * COMPLETE UI
   */
  await i.editReply({
    components: [buildJailSetupCompleteUI(i.client, role.id, channel.id)],
  });

  return { role, channel };
}
