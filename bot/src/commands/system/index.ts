import { MessageFlags, SlashCommandBuilder } from 'discord.js';

import { getSystemInfo } from '@/commands/system/getSystemInfo';
import { buildSystemUI } from '@/commands/system/ui/buildSystemUI';
import { canViewNpStats } from '@/commands/np/utils/canViewNpStats';
import { icons } from '@/utils/icons';
import { buildSimpleReply } from '@/ui/SimpleUI';

export const data = new SlashCommandBuilder()
  .setName('system')
  .setDescription('View live host system information (CPU, RAM, disk)');

export async function execute(interaction: any) {
  const allowed = await canViewNpStats(
    interaction.guild,
    interaction.member,
    interaction.user.id,
  );

  if (!allowed) {
    return interaction.reply(
      buildSimpleReply(
        `${icons.cross} Only the **server owner**, **administrators** (above bot role), or **bot developers** can use this.`,
        true,
      ),
    );
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 });

  const info = await getSystemInfo();
  const payload = buildSystemUI(info, interaction.user.username);

  return interaction.editReply(payload);
}

export async function executePrefix(message: any) {
  const allowed = await canViewNpStats(message.guild, message.member, message.author.id);

  if (!allowed) {
    return message.reply(
      buildSimpleReply(
        `${icons.cross} Only the **server owner**, **administrators** (above bot role), or **bot developers** can use this.`,
        false,
      ),
    );
  }

  const loading = await message.reply({
    ...buildSimpleReply(`${icons.loading} Fetching system info…`, false),
  });

  const info = await getSystemInfo();
  const payload = buildSystemUI(info, message.author.username);

  return loading.edit(payload);
}
