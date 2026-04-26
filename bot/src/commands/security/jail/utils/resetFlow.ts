import { buildJailResetProgressUI } from '@/commands/security/jail/ui/reset/ProgressUI';
import { buildJailResetCompleteUI } from '@/commands/security/jail/ui/reset/CompleteUI';

const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

export async function handleJailResetFlow(interaction: any, i: any) {
  const guild = interaction.guild;

  let roleDeleted = false;
  let channelDeleted = false;

  /**
   * STEP 1 → DELETE ROLE
   */
  await i.update({
    components: [buildJailResetProgressUI(i.client, 1, i.user)],
  });

  const role = guild.roles.cache.find((r: any) => r.name === 'Quarantine');

  if (role) {
    try {
      await role.delete('Jail reset');
      roleDeleted = true;
    } catch (err) {
      console.error('Failed to delete role:', err);
    }
  }

  await delay(1000);

  /**
   * STEP 2 → DELETE CHANNEL
   */
  await i.editReply({
    components: [buildJailResetProgressUI(i.client, 2, i.user)],
  });

  const channel = guild.channels.cache.find((c: any) => c.name === 'jail');

  if (channel) {
    try {
      await channel.delete('Jail reset');
      channelDeleted = true;
    } catch (err) {
      console.error('Failed to delete channel:', err);
    }
  }

  await delay(1000);

  /**
   * COMPLETE
   */
  await i.editReply({
    components: [
      buildJailResetCompleteUI(i.client, guild, {
        roleDeleted,
        channelDeleted,
        usersReleased: 0,
      }),
    ],
  });
}
