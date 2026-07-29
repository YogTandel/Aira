import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelSelectMenuBuilder,
  ChannelType,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

import { icons } from '@/utils/icons';
import {
  actionLabel,
  CUSTOM_IDS,
  HONEYPOT_ACCENT,
  HONEYPOT_THUMBNAIL,
  type HoneypotAction,
} from './constants';
import { getHoneypotSettings, type HoneypotSettings } from './settings';

export async function buildHoneypotSetupUI(
  client: any,
  user: any,
  guild: any,
  disabled = false,
  settings?: HoneypotSettings,
) {
  const cfg = settings ?? (await getHoneypotSettings(guild.id));
  const icon =
    guild?.iconURL?.({ size: 1024 }) ||
    user?.displayAvatarURL?.({ size: 512 }) ||
    client?.user?.displayAvatarURL?.() ||
    HONEYPOT_THUMBNAIL;

  const trapLabel = cfg.channelId ? `<#${cfg.channelId}>` : '*Not set*';
  const logLabel = cfg.logChannelId ? `<#${cfg.logChannelId}>` : '*Not set*';
  const statusLabel = cfg.enabled ? `${icons.tick} Enabled` : `${icons.cross} Disabled`;

  const container = new ContainerBuilder()
    .setAccentColor(HONEYPOT_ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.antinuke} **Honeypot**`),
          new TextDisplayBuilder().setContent(
            `> Trap spam bots in a decoy channel. Anyone who posts there gets a **softban** (ban + unban to purge messages) or a permanent **ban**.`,
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `- **Trap channel:** ${trapLabel}`,
          `- **Logs channel:** ${logLabel}`,
          `- **Action:** **${actionLabel(cfg.action)}**`,
          `- **Status:** ${statusLabel}`,
          `- **Triggers:** **${cfg.triggerCount.toLocaleString()}**`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('**Trap channel**'),
      new TextDisplayBuilder().setContent(
        '> Select an existing channel, or leave unset — one named `honeypot` will be created when you enable.',
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(CUSTOM_IDS.trapChannel)
          .setPlaceholder(
            cfg.channelId
              ? `Trap: #${guild.channels.cache.get(cfg.channelId)?.name ?? 'channel'}`
              : 'Select trap channel',
          )
          .setMinValues(1)
          .setMaxValues(1)
          .setChannelTypes(ChannelType.GuildText)
          .setDisabled(disabled),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('**Logs channel**'),
      new TextDisplayBuilder().setContent(
        '> Optional — every honeypot trigger is reported here (ban logs include an Unban button).',
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(CUSTOM_IDS.logChannel)
          .setPlaceholder(
            cfg.logChannelId
              ? `Logs: #${guild.channels.cache.get(cfg.logChannelId)?.name ?? 'channel'}`
              : 'Select logs channel (optional)',
          )
          .setMinValues(1)
          .setMaxValues(1)
          .setChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
          .setDisabled(disabled),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('**Action**'),
      new TextDisplayBuilder().setContent(
        '> Softban = ban then unban (purges their recent messages). Ban = permanent.',
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(CUSTOM_IDS.action)
          .setPlaceholder(`Action: ${actionLabel(cfg.action)}`)
          .setDisabled(disabled)
          .addOptions(
            {
              label: 'Softban',
              value: 'softban' satisfies HoneypotAction,
              description: 'Ban + unban to purge messages (recommended).',
              default: cfg.action === 'softban',
            },
            {
              label: 'Ban',
              value: 'ban' satisfies HoneypotAction,
              description: 'Permanently ban the member.',
              default: cfg.action === 'ban',
            },
            {
              label: 'Disabled (track only)',
              value: 'disabled' satisfies HoneypotAction,
              description: 'React / count triggers only — no kick or ban.',
              default: cfg.action === 'disabled',
            },
          ),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(CUSTOM_IDS.toggle)
          .setLabel(cfg.enabled ? 'Disable Honeypot' : 'Enable Honeypot')
          .setStyle(cfg.enabled ? ButtonStyle.Danger : ButtonStyle.Success)
          .setDisabled(disabled),
        new ButtonBuilder()
          .setCustomId(CUSTOM_IDS.preview)
          .setLabel('Preview trap message')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabled),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    allowedMentions: { parse: [] as const },
  };
}
