import {
  ActionRowBuilder,
  ContainerBuilder,
  SectionBuilder,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

const RULE_ORDER = ['spam', 'mention_spam', 'keyword_preset', 'keyword'] as const;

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

export function buildAutomodPunishmentUI(client: any, guild: any, user: any, rules: RuleRow[]) {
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

  return container;
}
