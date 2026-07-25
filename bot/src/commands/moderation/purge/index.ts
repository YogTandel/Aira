import { logger } from '@/utils/logger';
import {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  SlashCommandSubcommandBuilder,
} from 'discord.js';

import { buildNoPermissionUI } from '@/commands/moderation/clear/ui/NoPermissionUI';
import { buildPurgeErrorUI, buildPurgeSuccessUI } from '@/commands/moderation/purge/ui/PurgeUI';
import { type PurgeType } from '@/commands/moderation/purge/utils/filters';
import { canBotManageMessages, canManageMessages } from '@/commands/moderation/purge/utils/permissions';
import { purgeMessages } from '@/commands/moderation/purge/utils/purgeMessages';

const MAX_COUNT = 100;

function addCountOption(sub: SlashCommandSubcommandBuilder) {
  return sub.addIntegerOption((opt) =>
    opt
      .setName('count')
      .setDescription('Number of messages to delete')
      .setRequired(true)
      .setMinValue(1)
      .setMaxValue(MAX_COUNT),
  );
}

function addAfterOption(sub: SlashCommandSubcommandBuilder) {
  return sub.addStringOption((opt) =>
    opt
      .setName('after')
      .setDescription('Only delete messages after this message ID')
      .setRequired(false),
  );
}

function addUserOption(sub: SlashCommandSubcommandBuilder) {
  return sub.addUserOption((opt) =>
    opt.setName('user').setDescription('Only delete messages from this user').setRequired(false),
  );
}

function buildPurgeCommand() {
  const builder = new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Delete messages matching filters')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages);

  builder.addSubcommand((sub) =>
    addCountOption(
      sub.setName('bots').setDescription('Delete messages sent by bots'),
    ),
  );

  builder.addSubcommand((sub) =>
    addCountOption(
      sub.setName('embeds').setDescription('Delete messages that contain embeds'),
    ),
  );

  builder.addSubcommand((sub) =>
    addCountOption(
      sub.setName('humans').setDescription('Delete messages sent by humans'),
    ),
  );

  builder.addSubcommand((sub) =>
    addUserOption(
      addAfterOption(
        addCountOption(
          sub.setName('images').setDescription('Delete messages that contain images'),
        ),
      ),
    ),
  );

  builder.addSubcommand((sub) =>
    addCountOption(
      sub.setName('invites').setDescription('Delete messages that contain invites'),
    ),
  );

  builder.addSubcommand((sub) =>
    addCountOption(
      sub.setName('links').setDescription('Delete messages that contain links'),
    ),
  );

  builder.addSubcommand((sub) =>
    addCountOption(
      sub.setName('mentions').setDescription('Delete messages that contain mentions'),
    ),
  );

  builder.addSubcommand((sub) => {
    let cmd = sub.setName('normal').setDescription('Delete messages with advanced filters');
    cmd = addCountOption(cmd);
    cmd = addAfterOption(cmd);
    cmd = addUserOption(cmd);
    cmd.addStringOption((opt) =>
      opt.setName('match').setDescription('Message must contain this text').setRequired(false),
    );
    cmd.addStringOption((opt) =>
      opt
        .setName('starts_with')
        .setDescription('Message must start with this text')
        .setRequired(false),
    );
    cmd.addStringOption((opt) =>
      opt
        .setName('ends_with')
        .setDescription('Message must end with this text')
        .setRequired(false),
    );
    cmd.addStringOption((opt) =>
      opt.setName('not').setDescription('Message must not contain this text').setRequired(false),
    );
    return cmd;
  });

  return builder;
}

export const data = buildPurgeCommand();

type PurgeRunOptions = {
  type: PurgeType;
  count: number;
  after?: string | null;
  user?: any;
  match?: string | null;
  startsWith?: string | null;
  endsWith?: string | null;
  not?: string | null;
};

async function runPurge(source: any, options: PurgeRunOptions) {
  const guild = source.guild;
  const member = await guild.members.fetch(source.user?.id ?? source.author.id);
  const channel = source.channel;
  const isSlash = Boolean(source.editReply);

  if (!canManageMessages(guild, member)) {
    const payload = {
      components: [buildNoPermissionUI(source.client, guild)],
      flags: isSlash ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral : MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] as const },
    };
    return source.reply ? source.reply(payload) : channel.send(payload);
  }

  if (!channel?.isTextBased?.()) {
    const payload = {
      components: [
        buildPurgeErrorUI(
          source.client,
          guild,
          'Invalid Channel',
          'This command can only be used in a text channel.',
        ),
      ],
      flags: isSlash ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral : MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] as const },
    };
    return source.reply ? source.reply(payload) : channel.send(payload);
  }

  if (!canBotManageMessages(channel, guild)) {
    const payload = {
      components: [
        buildPurgeErrorUI(
          source.client,
          guild,
          'Permission Error',
          'I need **Manage Messages** permission in this channel.',
        ),
      ],
      flags: isSlash ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral : MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] as const },
    };
    return source.reply ? source.reply(payload) : channel.send(payload);
  }

  if (isSlash) {
    await source.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });
  }

  try {
    const deleted = await purgeMessages(channel, {
      type: options.type,
      count: options.count,
      after: options.after ?? undefined,
      userId: options.user?.id,
      match: options.match ?? undefined,
      startsWith: options.startsWith ?? undefined,
      endsWith: options.endsWith ?? undefined,
      not: options.not ?? undefined,
    });

    const payload = {
      components: [
        buildPurgeSuccessUI(
          source.client,
          guild,
          options.type,
          deleted,
          options.count,
          channel,
          options.user,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
      allowedMentions: isSlash ? { parse: [] as const } : { users: options.user ? [options.user.id] : [] },
    };

    if (isSlash) return source.editReply(payload);
    return channel.send(payload);
  } catch (err) {
    logger.error('[Purge] failed:', err);

    const payload = {
      components: [
        buildPurgeErrorUI(
          source.client,
          guild,
          'Purge Failed',
          'Something went wrong while deleting messages.',
        ),
      ],
      flags: isSlash ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral : MessageFlags.IsComponentsV2,
      allowedMentions: { parse: [] as const },
    };

    if (isSlash) return source.editReply(payload);
    return channel.send(payload);
  }
}

function parsePrefixFlags(args: string[]) {
  const flags: Record<string, string> = {};
  const positional: string[] = [];

  for (const arg of args) {
    const match = arg.match(/^([\w_]+):(.+)$/);
    if (match) {
      flags[match[1].toLowerCase()] = match[2];
    } else {
      positional.push(arg);
    }
  }

  return { flags, positional };
}

const VALID_TYPES = new Set<PurgeType>([
  'bots',
  'embeds',
  'humans',
  'images',
  'invites',
  'links',
  'mentions',
  'normal',
]);

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand() as PurgeType;
  const count = interaction.options.getInteger('count', true);
  const after = interaction.options.getString('after');
  const user = interaction.options.getUser('user');
  const match = interaction.options.getString('match');
  const startsWith = interaction.options.getString('starts_with');
  const endsWith = interaction.options.getString('ends_with');
  const not = interaction.options.getString('not');

  return runPurge(interaction, {
    type: sub,
    count,
    after,
    user,
    match,
    startsWith,
    endsWith,
    not,
  });
}

export async function executePrefix(message: any, args: string[]) {
  const type = args.shift()?.toLowerCase() as PurgeType;

  if (!type || !VALID_TYPES.has(type)) {
    return message.reply({
      components: [
        buildPurgeErrorUI(
          message.client,
          message.guild,
          'Invalid Usage',
          'Use `purge <bots|embeds|humans|images|invites|links|mentions|normal> <count>`',
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const { flags, positional } = parsePrefixFlags(args);

  const count = parseInt(positional[0] ?? flags.count ?? '', 10);
  if (!count || count < 1 || count > MAX_COUNT) {
    return message.reply({
      components: [
        buildPurgeErrorUI(
          message.client,
          message.guild,
          'Invalid Count',
          `Provide a count between 1 and ${MAX_COUNT}.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const user =
    message.mentions.users.first() ??
    (flags.user ? await message.client.users.fetch(flags.user).catch(() => null) : null);

  return runPurge(message, {
    type,
    count,
    after: flags.after ?? null,
    user,
    match: flags.match ?? null,
    startsWith: flags.starts_with ?? flags.startswith ?? null,
    endsWith: flags.ends_with ?? flags.endswith ?? null,
    not: flags.not ?? null,
  });
}
