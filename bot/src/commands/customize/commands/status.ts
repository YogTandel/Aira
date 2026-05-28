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

function buildStatusUI(client: any, title: string, description: string) {
  const icon = client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [`## ${title}`, ``, description].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}

function isDeveloper(userId: string) {
  return env.DEVS_IDS.includes(userId);
}

function normalizeStatus(text: string | null | undefined) {
  return text?.trim().slice(0, 128) || null;
}

async function setBotStatus(client: any, text: string) {
  client.user.setPresence({
    status: 'online',
    activities: [
      {
        name: text,
        state: text,
        type: ActivityType.Custom,
      },
    ],
  });
}

export async function execute(interaction: any) {
  if (!isDeveloper(interaction.user.id)) {
    return interaction.reply({
      components: [
        buildStatusUI(
          interaction.client,
          `${icons.cross} Developer Only`,
          `> Only bot developers can update the bot status.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const text = normalizeStatus(interaction.options.getString('text', true));

  if (!text) {
    return interaction.reply({
      components: [
        buildStatusUI(
          interaction.client,
          `${icons.cross} Invalid Status`,
          `> Status text cannot be empty.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  await setBotStatus(interaction.client, text);

  return interaction.reply({
    components: [
      buildStatusUI(
        interaction.client,
        `${icons.tick} Status Updated`,
        `> New bot status:\n> **${text}**`,
      ),
    ],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });
}

export async function executePrefix(message: any, args: string[]) {
  if (!isDeveloper(message.author.id)) {
    return message.reply({
      components: [
        buildStatusUI(
          message.client,
          `${icons.cross} Developer Only`,
          `> Only bot developers can update the bot status.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const text = normalizeStatus(args.join(' '));

  if (!text) {
    return message.reply({
      components: [
        buildStatusUI(
          message.client,
          `${icons.cross} Invalid Usage`,
          `> Usage: \`${env.PREFIX}customize status <status text>\``,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await setBotStatus(message.client, text);

  return message.reply({
    components: [
      buildStatusUI(
        message.client,
        `${icons.tick} Status Updated`,
        `> New bot status:\n> **${text}**`,
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
