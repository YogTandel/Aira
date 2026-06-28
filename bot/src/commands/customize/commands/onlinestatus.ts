import {
  ContainerBuilder,
  MessageFlags,
  PresenceStatusData,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { env } from '@/config/env';
import { icons } from '@/utils/icons';
import { getGuildPrefix } from '@/utils/getGuildPrefix';
import {
  applyStoredPresence,
  savePresenceSettings,
} from '@/commands/customize/utils/presenceSettings';

const ONLINE_STATUSES: Record<string, PresenceStatusData> = {
  online: 'online',
  idle: 'idle',
  dnd: 'dnd',
  invisible: 'invisible',
};

const STATUS_LABELS: Record<string, string> = {
  online: 'Online',
  idle: 'Idle',
  dnd: 'Do Not Disturb',
  invisible: 'Invisible',
};

function buildOnlineStatusUI(client: any, title: string, description: string) {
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

function normalizeStatus(status: string | null | undefined) {
  return status?.trim().toLowerCase() || null;
}

async function setOnlineStatus(client: any, status: PresenceStatusData) {
  await savePresenceSettings({ onlineStatus: status });
  await applyStoredPresence(client);
}

export async function execute(interaction: any) {
  if (!isDeveloper(interaction.user.id)) {
    return interaction.reply({
      components: [
        buildOnlineStatusUI(
          interaction.client,
          `${icons.cross} Developer Only`,
          `> Only bot developers can update the bot online status.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  const status = normalizeStatus(interaction.options.getString('status', true));

  if (!status || !(status in ONLINE_STATUSES)) {
    return interaction.reply({
      components: [
        buildOnlineStatusUI(
          interaction.client,
          `${icons.cross} Invalid Status`,
          `> Choose one of: \`online\`, \`idle\`, \`dnd\`, \`invisible\`.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    });
  }

  await setOnlineStatus(interaction.client, ONLINE_STATUSES[status]);

  return interaction.reply({
    components: [
      buildOnlineStatusUI(
        interaction.client,
        `${icons.tick} Online Status Updated`,
        `> New online status: **${STATUS_LABELS[status]}**`,
      ),
    ],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
  });
}

export async function executePrefix(message: any, args: string[]) {
  if (!isDeveloper(message.author.id)) {
    return message.reply({
      components: [
        buildOnlineStatusUI(
          message.client,
          `${icons.cross} Developer Only`,
          `> Only bot developers can update the bot online status.`,
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  const status = normalizeStatus(args[0]);
  const prefix = await getGuildPrefix(message.guildId);

  if (!status || !(status in ONLINE_STATUSES)) {
    return message.reply({
      components: [
        buildOnlineStatusUI(
          message.client,
          `${icons.cross} Invalid Usage`,
          [
            `> Usage: \`${prefix}customize onlinestatus <online|idle|dnd|invisible>\``,
            `> Example: \`${prefix}customize onlinestatus idle\``,
          ].join('\n'),
        ),
      ],
      flags: MessageFlags.IsComponentsV2,
    });
  }

  await setOnlineStatus(message.client, ONLINE_STATUSES[status]);

  return message.reply({
    components: [
      buildOnlineStatusUI(
        message.client,
        `${icons.tick} Online Status Updated`,
        `> New online status: **${STATUS_LABELS[status]}**`,
      ),
    ],
    flags: MessageFlags.IsComponentsV2,
  });
}
