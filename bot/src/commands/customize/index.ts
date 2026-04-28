import { SlashCommandBuilder } from 'discord.js';

import * as set from '@/commands/customize/commands/set';
import * as edit from '@/commands/customize/commands/edit';
import * as remove from '@/commands/customize/commands/remove';
import * as refresh from '@/commands/customize/commands/refresh';
import { checkAccessAndReply } from '@/commands/customize/utils/checkAccessAndReply';

export const data = new SlashCommandBuilder()
  .setName('customize')
  .setDescription('Customize bot for this server')

  .addSubcommand((sub) =>
    sub
      .setName('set')
      .setDescription('Set full profile for this server')
      .addStringOption((opt) => opt.setName('name').setDescription('Name'))
      .addAttachmentOption((opt) => opt.setName('avatar').setDescription('Avatar'))
      .addStringOption((opt) => opt.setName('avatar_url').setDescription('Avatar URL'))
      .addStringOption((opt) => opt.setName('banner_url').setDescription('Banner URL')),
  )

  .addSubcommand((sub) =>
    sub
      .setName('edit')
      .setDescription('Edit profile for this server')
      .addStringOption((opt) => opt.setName('name').setDescription('New bot name'))
      .addAttachmentOption((opt) => opt.setName('avatar').setDescription('New avatar'))
      .addStringOption((opt) => opt.setName('avatar_url').setDescription('New avatar URL'))
      .addStringOption((opt) => opt.setName('banner_url').setDescription('New banner URL')),
  )

  .addSubcommand((sub) => sub.setName('remove').setDescription('Remove profile for this server'))
  .addSubcommand((sub) => sub.setName('refresh').setDescription('Refresh profile for this server'));

export async function execute(interaction: any) {
  if (!(await checkAccessAndReply(interaction))) return;

  const sub = interaction.options.getSubcommand();

  if (sub === 'set') return set.execute(interaction);
  if (sub === 'edit') return edit.execute(interaction);
  if (sub === 'remove') return remove.execute(interaction);
  if (sub === 'refresh') return refresh.execute(interaction);
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  if (!(await checkAccessAndReply(message, true))) return;

  const sub = args.shift()?.toLowerCase();

  if (sub === 'set') return set.executePrefix(message, args);
  if (sub === 'edit') return edit.executePrefix(message, args);
  if (sub === 'remove') return remove.executePrefix(message);
  if (sub === 'refresh') return refresh.executePrefix(message);
}
