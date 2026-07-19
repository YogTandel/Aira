import {
  ActionRowBuilder,
  ChannelSelectMenuBuilder,
  ChannelType,
  ContainerBuilder,
  MessageFlags,
  PermissionFlagsBits,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';
import {
  CUSTOM_IDS,
  SCAM_ACCENT,
  TIMEOUT_OPTIONS,
  formatTimeoutLabel,
} from './constants';
import { getScamSettings, type ScamSettings } from './settings';

export async function buildScamSetupUI(
  client: any,
  user: any,
  guild: any,
  disabled = false,
  settings?: ScamSettings,
) {
  const cfg = settings ?? (await getScamSettings(guild.id));
  const icon =
    guild?.iconURL?.({ size: 1024 }) ||
    user?.displayAvatarURL?.({ size: 512 }) ||
    client?.user?.displayAvatarURL?.();

  const me = guild.members.me;
  const canBan = me?.permissions?.has?.(PermissionFlagsBits.BanMembers);
  const canTimeout = me?.permissions?.has?.(PermissionFlagsBits.ModerateMembers);
  const permWarns: string[] = [];
  if (!canBan) permWarns.push('Ban Members (needed for Softban)');
  if (!canTimeout) permWarns.push('Moderate Members (needed for Timeout)');

  const actionLabel = cfg.action === 'timeout' ? 'Timeout' : 'Softban';
  const flaggingLabel = cfg.flagging === 'hash_only' ? 'Hashing only' : 'Hashing & OCR';
  const logLabel = cfg.logChannelId ? `<#${cfg.logChannelId}>` : '*Not set (shield off)*';

  const container = new ContainerBuilder()
    .setAccentColor(SCAM_ACCENT)
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Scam Image Shield**`),
          new TextDisplayBuilder().setContent(
            `> Configure logging, punishment, and flagging for scam images.`,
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
          `- **Logging:** ${logLabel}`,
          `- **Action:** **${actionLabel}**${cfg.action === 'timeout' ? ` (${formatTimeoutLabel(cfg.timeoutMs)})` : ''}`,
          `- **Flagging:** **${flaggingLabel}**`,
          `- **Status:** ${cfg.logChannelId ? `${icons.tick} Enabled` : `${icons.cross} Disabled (set a log channel)`}`,
        ].join('\n'),
      ),
    );

  if (permWarns.length > 0) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `> ${icons.warn} Missing bot permissions: ${permWarns.join('; ')}`,
      ),
    );
  }

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('**Logging**'),
      new TextDisplayBuilder().setContent(
        '> Select a chat to enable logging when a message is flagged as a scam and deleted.',
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId(CUSTOM_IDS.logChannel)
          .setPlaceholder(
            cfg.logChannelId ? `Log: #${guild.channels.cache.get(cfg.logChannelId)?.name ?? 'channel'}` : 'Select log channel',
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
        '> Choose what actions should be taken against users sending flagged messages. Without an action, you may experience delays when deleting messages due to Discord rate limits.',
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(CUSTOM_IDS.action)
          .setPlaceholder(`Action: ${actionLabel}`)
          .setDisabled(disabled)
          .addOptions(
            {
              label: 'Softban',
              value: 'softban',
              description: 'This bans and immediately unbans the user again.',
              default: cfg.action === 'softban',
            },
            {
              label: 'Timeout',
              value: 'timeout',
              description: 'Timeouts the user for the specified duration.',
              default: cfg.action === 'timeout',
            },
          ),
      ),
    );

  if (cfg.action === 'timeout') {
    container.addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(CUSTOM_IDS.timeoutDuration)
          .setPlaceholder(`Timeout: ${formatTimeoutLabel(cfg.timeoutMs)}`)
          .setDisabled(disabled)
          .addOptions(
            TIMEOUT_OPTIONS.map((o) => ({
              label: o.label,
              value: o.value,
              default: cfg.timeoutMs === o.ms,
            })),
          ),
      ),
    );
  }

  container
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent('**Flagging**'),
      new TextDisplayBuilder().setContent(
        '> You can opt out of flagging scam images in this community using OCR here. Please note that scam images that are not yet hashed will not be deleted.',
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(CUSTOM_IDS.flagging)
          .setPlaceholder(`Flagging: ${flaggingLabel}`)
          .setDisabled(disabled)
          .addOptions(
            {
              label: 'Hashing & OCR',
              value: 'hash_ocr',
              description: 'New scam variants will be flagged by OCR.',
              default: cfg.flagging === 'hash_ocr',
            },
            {
              label: 'Hashing only',
              value: 'hash_only',
              description: 'No OCR will run on images sent in this community.',
              default: cfg.flagging === 'hash_only',
            },
          ),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
    allowedMentions: { parse: [] as const },
  };
}
