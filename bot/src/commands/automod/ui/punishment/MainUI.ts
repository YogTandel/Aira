import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  RoleSelectMenuBuilder,
  SectionBuilder,
  StringSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ChannelType,
} from 'discord.js';
import { icons } from '@/utils/icons';

const RULE_ORDER = ['spam', 'mention_spam', 'keyword_preset', 'keyword'] as const;
const INACTIVITY_TIMEOUT = 60000; // 1 minute in milliseconds

const RULE_LABELS: Record<string, string> = {
  spam: 'Anti Spam',
  mention_spam: 'Mention Spam',
  keyword_preset: 'Bad Words Filter',
  keyword: 'Anti Links',
};

const PUNISHMENT_LABELS: Record<string, string> = {
  warn: 'Warn (Block Message)',
  timeout: 'Timeout',
  kick: 'Kick',
  ban: 'Ban',
};

type RuleRow = {
  triggerType: string;
  punishment: string | null;
  enabled: boolean | null;
};

export function buildAutomodPunishmentUI(
  client: any,
  guild: any,
  user: any,
  rules: RuleRow[],
  isTimedOut: boolean = false,
) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL();

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.shield} Automod Punishment**`,
              ``,
              `> Set the punishment for each automod rule individually.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addSeparatorComponents();

  if (rules.length === 0) {
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `> ${icons.warn} No automod rules configured yet. Run \`/automod config\` first.`,
      ),
    );
    return container;
  }

  const sorted = [...rules].sort(
    (a, b) =>
      RULE_ORDER.indexOf(a.triggerType as (typeof RULE_ORDER)[number]) -
      RULE_ORDER.indexOf(b.triggerType as (typeof RULE_ORDER)[number]),
  );

  for (const rule of sorted) {
    const label = RULE_LABELS[rule.triggerType] ?? rule.triggerType;
    const punishment = rule.punishment ?? 'warn';
    const currentLabel = PUNISHMENT_LABELS[punishment] ?? punishment;
    const status = rule.enabled ? `${icons.tick} Enabled` : `${icons.cross} Disabled`;

    container
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `**${label}** — ${status} — Punishment: **${currentLabel}**`,
        ),
      )
      .addActionRowComponents(
        new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId(`automod_punishment_${rule.triggerType}`)
            .setPlaceholder(`${label}: ${currentLabel}`)
            .setDisabled(isTimedOut)
            .addOptions([
              {
                label: 'Warn (Block Message)',
                value: 'warn',
                description: 'Block the triggering message only',
                default: punishment === 'warn',
              },
              {
                label: 'Timeout',
                value: 'timeout',
                description: 'Temporarily mute the user',
                default: punishment === 'timeout',
              },
              {
                label: 'Kick',
                value: 'kick',
                description: 'Kick the user from the server',
                default: punishment === 'kick',
              },
              {
                label: 'Ban',
                value: 'ban',
                description: 'Permanently ban the user',
                default: punishment === 'ban',
              },
            ]),
        ),
      );
  }

  // Add exempt roles & channels section
  container
    .addSeparatorComponents()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**${icons.shield} Exclude Roles & Channels**`,
              ``,
              `> Select roles and channels to exclude from AutoMod.`,
            ].join('\n'),
          ),
        ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(
        new RoleSelectMenuBuilder()
          .setCustomId('automod_exclude_roles')
          .setPlaceholder('Select roles to exclude')
          .setMaxValues(25)
          .setDisabled(isTimedOut),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ChannelSelectMenuBuilder>().addComponents(
        new ChannelSelectMenuBuilder()
          .setCustomId('automod_exclude_channels')
          .setPlaceholder('Select channels to exclude')
          .addChannelTypes(ChannelType.GuildText, ChannelType.GuildVoice)
          .setMaxValues(25)
          .setDisabled(isTimedOut),
      ),
    );

  // Add inactivity timeout warning if timed out
  if (isTimedOut) {
    container
      .addSeparatorComponents()
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
              [
                `**${icons.warn} Session Inactive**`,
                ``,
                `> Your session has been inactive for 1 minute. Dropdowns are now disabled.`,
                `> Please use \`/automod punishment\` to make new changes.`,
              ].join('\n'),
            ),
          )
          .setButtonAccessory(
            new ButtonBuilder()
              .setCustomId('automod_punishment_refresh')
              .setLabel('Refresh Session')
              .setStyle(ButtonStyle.Primary),
          ),
      );
  }

  return container;
}

export function createInactivityManager(onTimeout?: (messageId: string) => Promise<void>, messageId?: string) {
  let inactivityTimer: NodeJS.Timeout | null = null;
  let isTimedOut = false;

  const resetInactivityTimer = () => {
    if (inactivityTimer) clearTimeout(inactivityTimer);

    isTimedOut = false;

    inactivityTimer = setTimeout(async () => {
      isTimedOut = true;
      if (onTimeout && messageId) {
        await onTimeout(messageId);
      }
    }, INACTIVITY_TIMEOUT);
  };

  const isSessionTimedOut = () => isTimedOut;

  const refreshSession = () => {
    isTimedOut = false;
    resetInactivityTimer();
  };

  const cleanup = () => {
    if (inactivityTimer) clearTimeout(inactivityTimer);
  };

  resetInactivityTimer();

  return {
    resetInactivityTimer,
    isSessionTimedOut,
    refreshSession,
    cleanup,
  };
}
