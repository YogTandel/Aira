import {
  ActivityType,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { env } from '@/config/env';
import { icons } from '@/utils/icons';

const ACTIVITY_TYPES: Record<string, ActivityType.Playing | ActivityType.Watching | ActivityType.Listening | ActivityType.Competing> = {
  playing: ActivityType.Playing,
  watching: ActivityType.Watching,
  listening: ActivityType.Listening,
  competing: ActivityType.Competing,
};

function buildActivityTypeUI(client: any, title: string, description: string) {
  const icon = client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent([`## ${title}`, ``, description].join('\n')),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}

function isDeveloper(userId: string) {
  return env.DEVS_IDS.includes(userId);
}

function normalizeText(text: string | null | undefined) {
  return text?.trim().slice(0, 128) || null;
}

function normalizeType(type: string | null | undefined) {
  return type?.trim().toLowerCase() || null;
}

function getTypeLabel(type: string) {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

async function setBotActivity(client: any, type: keyof typeof ACTIVITY_TYPES, text: string) {
  client.user.setPresence({
    status: 'online',
    activities: [
      {
        name: text,
        type: ACTIVITY_TYPES[type],
      },
    ],
  });
}

export async function execute(interaction: any) {
  if (!isDeveloper(interaction.user.id)) {
    return interaction.reply({
      components: [
        buildActivityTypeUI(
          interaction.client,
          `${icons.cross} Developer Only`,
          `> Only bot developers can update the bot activity type.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const type = normalizeType(interaction.options.getString('type', true));
  const text = normalizeText(interaction.options.getString('text', true));

  if (!type || !(type in ACTIVITY_TYPES) || !text) {
    return interaction.reply({
      components: [
        buildActivityTypeUI(
          interaction.client,
          `${icons.cross} Invalid Activity`,
          `> Choose a valid type and provide activity text.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  await setBotActivity(interaction.client, type as keyof typeof ACTIVITY_TYPES, text);

  return interaction.reply({
    components: [
      buildActivityTypeUI(
        interaction.client,
        `${icons.tick} Activity Updated`,
        [`> **Type:** ${getTypeLabel(type)}`, `> **Text:** ${text}`].join('\n'),
      ),
    ],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });
}

export async function executePrefix(message: any, args: string[]) {
  if (!isDeveloper(message.author.id)) {
    return message.reply({
      components: [
        buildActivityTypeUI(
          message.client,
          `${icons.cross} Developer Only`,
          `> Only bot developers can update the bot activity type.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const type = normalizeType(args.shift());
  const text = normalizeText(args.join(' '));

  if (!type || !(type in ACTIVITY_TYPES) || !text) {
    return message.reply({
      components: [
        buildActivityTypeUI(
          message.client,
          `${icons.cross} Invalid Usage`,
          [
            `> Usage: \`${env.PREFIX}customize activitytype <playing|watching|listening|competing> <text>\``,
            `> Example: \`${env.PREFIX}customize activitytype watching over servers\``,
          ].join('\n'),
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await setBotActivity(message.client, type as keyof typeof ACTIVITY_TYPES, text);

  return message.reply({
    components: [
      buildActivityTypeUI(
        message.client,
        `${icons.tick} Activity Updated`,
        [`> **Type:** ${getTypeLabel(type)}`, `> **Text:** ${text}`].join('\n'),
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
