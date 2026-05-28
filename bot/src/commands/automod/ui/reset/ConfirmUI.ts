import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import { icons } from '@/utils/icons';
import { getBotAvatar } from '@/utils/getBotProfile';
import { getAutomodRules } from '@/commands/automod/db/automodDb';

export async function buildAutomodResetConfirmUI(client: any, guildId: string, profile?: any) {
  const avatar = getBotAvatar(client, profile);
  const rules = await getAutomodRules(guildId);

  const RULE_NAMES: Record<string, string> = {
    spam: 'Anti Spam',
    mention_spam: 'Mention Spam',
    keyword_preset: 'Bad Words Filter',
    keyword: 'Anti Links',
  };

  const rulesList =
    rules.length > 0
      ? rules.map((r) => `• ${RULE_NAMES[r.triggerType] || r.triggerType}`).join('\n')
      : '• No rules configured';

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.warn} Reset All AutoMod Rules**`,
              ``,
              `> This will permanently remove all automod rules from this server.`,
              ``,
              `> **Rules that will be deleted (${rules.length}):**`,
              rulesList,
              ``,
              `> This action cannot be undone.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('automod_reset_confirm')
          .setLabel('Confirm Reset')
          .setStyle(ButtonStyle.Danger),

        new ButtonBuilder()
          .setCustomId('automod_reset_cancel')
          .setLabel('Cancel')
          .setStyle(ButtonStyle.Secondary),
      ),
    );
}
