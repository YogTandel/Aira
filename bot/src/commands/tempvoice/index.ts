import {
  ChannelType,
  InteractionContextType,
  SlashCommandBuilder,
} from 'discord.js';

import { runTempVoicePrefix, runTempVoiceSubcommand } from '@/commands/tempvoice/execute';
import { RTC_REGIONS } from '@/tempvoice/permissions';

export const aliases = ['tv'];

const privacyChoices = [
  { name: 'Public', value: 'public' },
  { name: 'Locked', value: 'locked' },
  { name: 'Hidden', value: 'hidden' },
];

const regionChoices = RTC_REGIONS.map((r) => ({ name: r.label, value: r.value }));

export const data = new SlashCommandBuilder()
  .setName('tempvoice')
  .setDescription('Temporary voice channels — create, control, and manage your own VC')
  .setContexts(InteractionContextType.Guild)
  .addSubcommand((sub) => sub.setName('help').setDescription('Show TempVoice commands and permissions'))
  .addSubcommand((sub) =>
    sub
      .setName('setup')
      .setDescription('Configure creator channel and category (Manage Channels)')
      .addChannelOption((opt) =>
        opt
          .setName('creator')
          .setDescription('Join-to-create voice channel')
          .setRequired(true)
          .addChannelTypes(ChannelType.GuildVoice),
      )
      .addChannelOption((opt) =>
        opt
          .setName('category')
          .setDescription('Category for new temp channels')
          .addChannelTypes(ChannelType.GuildCategory),
      )
      .addChannelOption((opt) =>
        opt
          .setName('panel')
          .setDescription('Text channel for interface fallback (optional)')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('config')
      .setDescription('View or update server TempVoice settings')
      .addStringOption((opt) =>
        opt
          .setName('key')
          .setDescription('Setting key (omit to view all)')
          .setRequired(false)
          .addChoices(
            { name: 'name_template', value: 'name_template' },
            { name: 'default_limit', value: 'default_limit' },
            { name: 'default_privacy', value: 'default_privacy' },
            { name: 'default_bitrate', value: 'default_bitrate' },
            { name: 'interface', value: 'interface' },
            { name: 'greeting', value: 'greeting' },
          ),
      )
      .addStringOption((opt) =>
        opt.setName('value').setDescription('New value for the key').setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('interface')
      .setDescription('Post or refresh the control interface in a temp channel')
      .addChannelOption((opt) =>
        opt
          .setName('channel')
          .setDescription('Temp voice channel (defaults to yours)')
          .addChannelTypes(ChannelType.GuildVoice),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('name')
      .setDescription('Rename your temporary voice channel')
      .addStringOption((opt) =>
        opt.setName('name').setDescription('New channel name').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('limit')
      .setDescription('Set user limit (0 = unlimited)')
      .addIntegerOption((opt) =>
        opt.setName('limit').setDescription('0–99').setRequired(true).setMinValue(0).setMaxValue(99),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('privacy')
      .setDescription('Set channel privacy')
      .addStringOption((opt) =>
        opt
          .setName('mode')
          .setDescription('Privacy mode')
          .setRequired(true)
          .addChoices(...privacyChoices),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('waiting')
      .setDescription('Toggle waiting room or accept/deny requests')
      .addStringOption((opt) =>
        opt
          .setName('action')
          .setDescription('Waiting room action')
          .setRequired(false)
          .addChoices(
            { name: 'toggle', value: 'toggle' },
            { name: 'accept', value: 'accept' },
            { name: 'deny', value: 'deny' },
          ),
      )
      .addUserOption((opt) =>
        opt
          .setName('user')
          .setDescription('User in waiting room (required for accept/deny)')
          .setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub.setName('chat').setDescription('Create a private text thread for your channel'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('trust')
      .setDescription('Trust a user (bypass locked/hidden)')
      .addUserOption((opt) => opt.setName('user').setDescription('User to trust').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('untrust')
      .setDescription('Remove trust from a user')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('block')
      .setDescription('Block a user from joining')
      .addUserOption((opt) => opt.setName('user').setDescription('User to block').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('unblock')
      .setDescription('Unblock a user')
      .addUserOption((opt) => opt.setName('user').setDescription('User').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('invite')
      .setDescription('DM an invite link to a user')
      .addUserOption((opt) => opt.setName('user').setDescription('User to invite').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('kick')
      .setDescription('Disconnect a user from your channel')
      .addUserOption((opt) => opt.setName('user').setDescription('User to kick').setRequired(true)),
  )
  .addSubcommand((sub) =>
    sub
      .setName('region')
      .setDescription('Set voice region')
      .addStringOption((opt) =>
        opt
          .setName('region')
          .setDescription('RTC region')
          .addChoices(...regionChoices),
      ),
  )
  .addSubcommand((sub) =>
    sub.setName('claim').setDescription('Claim ownership when the owner left'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('transfer')
      .setDescription('Transfer ownership to another member in the channel')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('New owner').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub.setName('delete').setDescription('Delete your temporary voice channel'),
  )
  .addSubcommand((sub) =>
    sub.setName('info').setDescription('Show your channel session info'),
  )
  .addSubcommand((sub) =>
    sub.setName('reset').setDescription('Reset channel settings to server defaults'),
  )
  .addSubcommand((sub) =>
    sub
      .setName('password')
      .setDescription('Set or clear join password for locked channels')
      .addStringOption((opt) =>
        opt.setName('password').setDescription('Password (omit to clear)').setRequired(false),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('bitrate')
      .setDescription('Set channel bitrate in kbps')
      .addIntegerOption((opt) =>
        opt
          .setName('kbps')
          .setDescription('Bitrate in kbps')
          .setRequired(true)
          .setMinValue(8)
          .setMaxValue(384),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('find')
      .setDescription('Find which voice channel a user is in')
      .addUserOption((opt) =>
        opt.setName('user').setDescription('User to locate').setRequired(true),
      ),
  )
  .addSubcommand((sub) =>
    sub
      .setName('join')
      .setDescription('Join a locked channel with a password')
      .addStringOption((opt) =>
        opt.setName('password').setDescription('Channel password').setRequired(true),
      ),
  );

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  return runTempVoiceSubcommand(interaction, sub);
}

export async function executePrefix(message: any, args: string[]) {
  return runTempVoicePrefix(message, args);
}
