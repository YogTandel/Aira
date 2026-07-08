import { MessageFlags } from 'discord.js';

import { PLATFORM_CONFIGS } from '@/commands/social/platformCommand';
import { subscribeCreator } from '@/social/notify/subscribeCreator';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { icons } from '@/utils/icons';
import { env } from '@/config/env';
import { PermissionFlagsBits } from 'discord.js';

function canManage(interaction: any): boolean {
  const member = interaction.member;
  if (!member) return false;
  if (interaction.guild?.ownerId === interaction.user.id) return true;
  if (env.DEVS_IDS.includes(interaction.user.id)) return true;
  return member.permissions?.has(PermissionFlagsBits.ManageGuild) ?? false;
}

export async function handleSocialNotifyButton(interaction: any): Promise<boolean> {
  if (!interaction.customId?.startsWith('social_pick:')) return false;

  const parts = interaction.customId.split(':');
  if (parts.length < 3) return true;

  const platform = parts[1];
  const target = decodeURIComponent(parts.slice(2).join(':'));
  const config = PLATFORM_CONFIGS.find((c) => c.platform === platform);

  if (!interaction.guild || !config) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} This action only works in a server.`, true),
    );
    return true;
  }

  if (!canManage(interaction)) {
    await interaction.reply(
      buildSimpleReply(`${icons.cross} You need **Manage Server** for this.`, true),
    );
    return true;
  }

  await interaction.deferUpdate();

  const alertChannel = interaction.channel;
  if (!alertChannel || !('id' in alertChannel)) {
    await interaction.editReply(
      buildSimpleReply(`${icons.cross} Could not determine alert channel.`, true),
    );
    return true;
  }

  const result = await subscribeCreator({
    guildId: interaction.guild.id,
    channelId: alertChannel.id,
    platform: config.platform,
    label: config.label,
    target,
    createdBy: interaction.user.id,
  });

  if (!result.ok) {
    await interaction.editReply(buildSimpleReply(`${icons.cross} ${result.message}`, true));
    return true;
  }

  await interaction.editReply(
    buildSimpleReply(
      `${icons.tick} Subscribed <#${alertChannel.id}> to **${config.label}** \`${target}\`.`,
      true,
    ),
  );

  return true;
}
