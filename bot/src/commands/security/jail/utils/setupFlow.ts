import { ChannelType } from 'discord.js';
import { buildJailSetupProgressUI } from '@/commands/security/jail/ui/setup/ProgressUI';
import { buildJailSetupCompleteUI } from '@/commands/security/jail/ui/setup/CompleteUI';

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

async function applyJailPermissions(guild: any, role: any, jailChannelId: string) {
  const channels = guild.channels.cache;

  for (const [, ch] of channels) {
    try {
      // Skip jail channel
      if (ch.id === jailChannelId) continue;

      // Skip categories
      if (ch.type === ChannelType.GuildCategory) continue;

      // Skip threads (optional safety)
      if (!ch.permissionOverwrites) continue;

      /**
       * 🔍 Check if channel is PUBLIC
       */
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
   * STEP 2 → JAIL CHANNEL
   */
  await i.editReply({
    components: [buildJailSetupProgressUI(i.client, 2, i.user)],
  });

  const channel = await interaction.guild.channels.create({
    name: 'jail',
    type: 0,
    permissionOverwrites: [
      {
        id: interaction.guild.roles.everyone.id,
        deny: ['ViewChannel'],
      },
      {
        id: role.id,
        allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'],
      },
      {
        id: interaction.guild.members.me.id,
        allow: ['ViewChannel', 'SendMessages', 'ManageChannels', 'ManageRoles'],
      },
    ],
  });

  await delay(1000);

  /**
   * STEP 3 → LOCK PUBLIC CHANNELS ONLY
   */
  await i.editReply({
    components: [buildJailSetupProgressUI(i.client, 3, i.user)],
  });

  await applyJailPermissions(interaction.guild, role, channel.id);

  await delay(1500);

  /**
   * COMPLETE
   */
  await i.editReply({
    components: [buildJailSetupCompleteUI(i.client, role.id, channel.id)],
  });

  return { role, channel };
}
