import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import { isBotDeveloper } from '@/commands/customize/utils/isBotDeveloper';
import {
  ACTIVITY_TYPE_VALUES,
  applyStoredPresence,
  savePresenceSettings,
  type StoredActivityType,
} from '@/commands/customize/utils/presenceSettings';

const ACTIVITY_TYPES = ACTIVITY_TYPE_VALUES;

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

function normalizeText(text: string | null | undefined) {
  return text?.trim().slice(0, 128) || null;
}

function normalizeType(type: string | null | undefined) {
  return type?.trim().toLowerCase() || null;
}

function getTypeLabel(type: string) {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

async function setBotActivity(client: any, type: StoredActivityType, text: string) {
  // Custom status and rich activity conflict — clear custom when setting activity
  await savePresenceSettings({
    activityType: type,
    activityText: text,
    customStatus: null,
  });
  await applyStoredPresence(client);
}

export async function execute(interaction: any) {
  if (!isBotDeveloper(interaction.user.id)) {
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

  await setBotActivity(interaction.client, type as StoredActivityType, text);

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
  if (!isBotDeveloper(message.author.id)) {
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
  const prefix = await getGuildPrefix(message.guildId);

  if (!type || !(type in ACTIVITY_TYPES) || !text) {
    return message.reply({
      components: [
        buildActivityTypeUI(
          message.client,
          `${icons.cross} Invalid Usage`,
          [
            `> Usage: \`${prefix}customize activitytype <playing|watching|listening|competing> <text>\``,
            `> Example: \`${prefix}customize activitytype watching over servers\``,
          ].join('\n'),
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await setBotActivity(message.client, type as StoredActivityType, text);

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
