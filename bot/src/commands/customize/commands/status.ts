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
  applyStoredPresence,
  savePresenceSettings,
} from '@/commands/customize/utils/presenceSettings';

function buildStatusUI(client: any, title: string, description: string) {
  const icon = client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent([`## ${title}`, ``, description].join('\n')),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}

function normalizeStatus(text: string | null | undefined) {
  return text?.trim().slice(0, 128) || null;
}

async function setBotStatus(client: any, text: string) {
  // Prefer custom status — clear rich activity so Discord shows `/help`-style text
  await savePresenceSettings({
    customStatus: text,
    activityType: null,
    activityText: null,
  });
  await applyStoredPresence(client);
}

export async function execute(interaction: any) {
  if (!isBotDeveloper(interaction.user.id)) {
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
  if (!isBotDeveloper(message.author.id)) {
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
  const prefix = await getGuildPrefix(message.guildId);

  if (!text) {
    return message.reply({
      components: [
        buildStatusUI(
          message.client,
          `${icons.cross} Invalid Usage`,
          `> Usage: \`${prefix}customize status <status text>\``,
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
