import { SlashCommandBuilder } from 'discord.js';

import * as set from '@/commands/customize/commands/set';
import * as edit from '@/commands/customize/commands/edit';
import * as remove from '@/commands/customize/commands/remove';
import * as refresh from '@/commands/customize/commands/refresh';
import * as status from '@/commands/customize/commands/status';
import * as activitytype from '@/commands/customize/commands/activitytype';
import * as onlinestatus from '@/commands/customize/commands/onlinestatus';
import { checkAccessAndReply } from '@/commands/customize/utils/checkAccessAndReply';

export const data = new SlashCommandBuilder()
  .setName('customize')
  .setDescription('Customize bot for this server')

  .addSubcommand((sub) =>
    sub
      .setName('set')
      .setDescription('Set full profile for this server')
      .addStringOption((opt) => opt.setName('name').setDescription('Name'))
      .addAttachmentOption((opt) => opt.setName('avatar').setDescription('Avatar image'))
      .addStringOption((opt) => opt.setName('avatar_url').setDescription('Avatar URL'))
      .addAttachmentOption((opt) => opt.setName('banner').setDescription('Banner image'))
      .addStringOption((opt) => opt.setName('banner_url').setDescription('Banner URL')),
  )

  .addSubcommand((sub) =>
    sub
      .setName('edit')
      .setDescription('Edit profile for this server')
      .addStringOption((opt) => opt.setName('name').setDescription('New bot name'))
      .addAttachmentOption((opt) => opt.setName('avatar').setDescription('New avatar image'))
      .addStringOption((opt) => opt.setName('avatar_url').setDescription('New avatar URL'))
      .addAttachmentOption((opt) => opt.setName('banner').setDescription('New banner image'))
      .addStringOption((opt) => opt.setName('banner_url').setDescription('New banner URL')),
  )

  .addSubcommand((sub) => sub.setName('remove').setDescription('Remove profile for this server'))
  .addSubcommand((sub) => sub.setName('refresh').setDescription('Refresh profile for this server'))
  .addSubcommand((sub) =>
    sub
      .setName('status')
      .setDescription('Set the bot status text (developers only)')
      .addStringOption((opt) =>
        opt
          .setName('text')
          .setDescription('Status text to show under the bot name')
          .setRequired(true)
          .setMaxLength(128),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('activitytype')
      .setDescription('Set the bot activity type (developers only)')
      .addStringOption((opt) =>
        opt
          .setName('type')
          .setDescription('Activity type')
          .setRequired(true)
          .addChoices(
            { name: 'Playing', value: 'playing' },
            { name: 'Watching', value: 'watching' },
            { name: 'Listening', value: 'listening' },
            { name: 'Competing', value: 'competing' },
          ),
      )
      .addStringOption((opt) =>
        opt.setName('text').setDescription('Activity text').setRequired(true).setMaxLength(128),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('onlinestatus')
      .setDescription('Set the bot online status (developers only)')
      .addStringOption((opt) =>
        opt
          .setName('status')
          .setDescription('Online status')
          .setRequired(true)
          .addChoices(
            { name: 'Online', value: 'online' },
            { name: 'Idle', value: 'idle' },
            { name: 'Do Not Disturb', value: 'dnd' },
            { name: 'Invisible', value: 'invisible' },
          ),
      ),
  );

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'status') return status.execute(interaction);
  if (sub === 'activitytype') return activitytype.execute(interaction);
  if (sub === 'onlinestatus') return onlinestatus.execute(interaction);

  if (!(await checkAccessAndReply(interaction))) return;

  if (sub === 'set') return set.execute(interaction);
  if (sub === 'edit') return edit.execute(interaction);
  if (sub === 'remove') return remove.execute(interaction);
  if (sub === 'refresh') return refresh.execute(interaction);
}

/**
 * PREFIX
 */
export async function executePrefix(message: any, args: string[]) {
  const sub = args.shift()?.toLowerCase();

  if (sub === 'status') return status.executePrefix(message, args);
  if (sub === 'activitytype') return activitytype.executePrefix(message, args);
  if (sub === 'onlinestatus') return onlinestatus.executePrefix(message, args);

  if (!(await checkAccessAndReply(message, true))) return;

  if (sub === 'set') return set.executePrefix(message, args);
  if (sub === 'edit') return edit.executePrefix(message, args);
  if (sub === 'remove') return remove.executePrefix(message);
  if (sub === 'refresh') return refresh.executePrefix(message);
}
