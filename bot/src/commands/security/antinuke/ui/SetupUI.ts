import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  StringSelectMenuBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { db } from '@/db';
import { eq } from 'drizzle-orm';
import { icons } from '@/utils/icons';
import { antinukeProtections } from '@/db/schema';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';

export async function buildAntinukeSetupUI(
  client: any,
  user: any,
  guildId: string,
  disabled = false,
) {
  const dbData = await db
    .select()
    .from(antinukeProtections)
    .where(eq(antinukeProtections.guildId, guildId));

  const map = new Map(dbData.map((d) => [d.key, d]));

  const overview = PROTECTIONS.map((p) => {
    const config = map.get(p.key);

    const limit = config?.limit ?? p.limit;
    const punishment = config?.punishment ?? p.punishment.toLowerCase();

    return `${icons.tick} **${p.label}** - Limit: ${limit}, Punishment: ${punishment}`;
  }).join('\n');

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`${icons.shield} **Antinuke Interactive Setup**`),
          new TextDisplayBuilder().setContent(
            `> Configure your server's antinuke protection settings using the menu below.`,
          ),
        )
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(user.displayAvatarURL({ size: 512 })),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `- **System Status:** ${icons.tick} Enabled`,
          `- **Active Protections:** ${PROTECTIONS.length}/13 categories`,
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(`- **Category Overview:**\n${overview}`),
      new TextDisplayBuilder().setContent(
        [
          '- **Instructions:**',
          '• Select a category from the dropdown to configure its settings',
          '• Use the buttons below for quick actions',
          '• Each category has its own limit and punishment setting',
          '• **Limit 0**: Unlimited actions for whitelist users only',
          '• **Limit 1-5**: Action limit applies to all users (including whitelist)',
        ].join('\n'),
      ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`-# Requested by <@${user.id}>`),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId('antinuke_category')
          .setPlaceholder('Select a category to configure...')
          .setDisabled(disabled)
          .addOptions(
            PROTECTIONS.map((p) => ({
              label: `${p.label} Protection`,
              value: p.key,
              description: p.description,
            })),
          ),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('antinuke_disable')
          .setLabel('Disable Antinuke')
          .setStyle(ButtonStyle.Danger)
          .setDisabled(disabled),

        new ButtonBuilder()
          .setCustomId('antinuke_save')
          .setLabel('Save Settings')
          .setStyle(ButtonStyle.Success)
          .setDisabled(disabled),

        new ButtonBuilder()
          .setCustomId('antinuke_reset')
          .setLabel('Reset Settings')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(disabled),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
