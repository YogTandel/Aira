import { icons } from '@/utils/icons';
import { ActionRowBuilder, StringSelectMenuBuilder, EmbedBuilder } from 'discord.js';

export function buildAntinukeFixUI(user: any) {
  const embed = new EmbedBuilder()
    .setTitle(`${icons.utility} Security Dashboard`)
    .setDescription('Use the dashboard to fix security issues:')
    .setColor('#673ED7');

  const dropdown = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId('antinuke_fix_select')
      .setPlaceholder('Select an action to fix issues...')
      .addOptions([
        {
          label: 'Setup Verification',
          value: 'setup_verification',
          description: 'Create an Unverified role and setup verification',
        },
        {
          label: 'Fix Admin Roles',
          value: 'fix_admin_roles',
          description: 'Remove administrator permission from roles',
        },
        {
          label: 'Fix Bot Permissions',
          value: 'fix_bot_perms',
          description: 'Restrict dangerous bot permissions',
        },
        {
          label: 'Enable Antinuke',
          value: 'enable_antinuke',
          description: 'Enable Aira Antinuke system for protection',
        },
      ]),
  );

  return {
    embeds: [embed],
    components: [dropdown],
  };
}
