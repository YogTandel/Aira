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
import { and, eq } from 'drizzle-orm';
import { icons } from '@/utils/icons';
import { antinukeProtections } from '@/db/schema';
import { PROTECTIONS } from '@/commands/security/antinuke/data/protections';

export default async function buildAntinukeCategoryUI(
  client: any,
  user: any,
  guildId: string,
  key: string,
) {
  const staticData = PROTECTIONS.find((p) => p.key === key);
  if (!staticData) return {};

  const dbData = await db
    .select()
    .from(antinukeProtections)
    .where(and(eq(antinukeProtections.guildId, guildId), eq(antinukeProtections.key, key)))
    .limit(1);

  const config = dbData[0];

  const limit = config?.limit ?? staticData.limit;
  const enabled = config?.enabled ?? true;
  const punishment = config?.punishment ?? staticData.punishment.toLowerCase();

  const container = new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `${icons.shield} **Antinuke Setup - ${staticData.label}**`,
          ),
          new TextDisplayBuilder().setContent(
            `> Configure settings for **${staticData.label}** protection`,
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
          `- **Status:** ${enabled ? `${icons.tick} Enabled` : `${icons.cross} Disabled`}`,
          `- **Action Limit:** ${limit}`,
          `- **Punishment:** ${punishment}`,
          `- **Whitelisted Users/Roles:** ${icons.users} 0 entries`,
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        `- **Protection Description:**\nProtects against unauthorized ${staticData.description}`,
      ),
      new TextDisplayBuilder().setContent(
        [
          `- **${icons.clipboard} Limit System:**`,
          '- **Limit = 0**: Whitelist users have unlimited actions (no punishment)',
          '- **Limit = 1-5**: All users (including whitelist) can perform that many actions before punishment',
        ].join('\n'),
      ),
      new TextDisplayBuilder().setContent(
        [
          `- **${icons.example} Examples:**`,
          '- **Limit 0**: Whitelist users can ban unlimited members, non-whitelist get punished immediately',
          '- **Limit 2**: Everyone can ban 2 members, 3rd ban triggers punishment',
          '- **Limit 1**: Everyone can ban 1 member, 2nd ban triggers punishment',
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
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`antinuke_disable_${key}`)
          .setLabel(enabled ? 'Disable' : 'Enable')
          .setStyle(enabled ? ButtonStyle.Danger : ButtonStyle.Success),

        new ButtonBuilder()
          .setCustomId(`antinuke_limit_${key}`)
          .setLabel('Edit Limit')
          .setStyle(ButtonStyle.Secondary),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(`antinuke_punishment_${key}`)
          .setPlaceholder(`Current: ${punishment}`)
          .addOptions([
            {
              label: 'Ban',
              value: 'ban',
              description: 'Ban user',
              default: punishment === 'ban',
            },
            {
              label: 'Kick',
              value: 'kick',
              description: 'Kick user',
              default: punishment === 'kick',
            },
            {
              label: 'Timeout',
              value: 'timeout',
              description: 'Timeout user',
              default: punishment === 'timeout',
            },
          ]),
      ),
    )
    .addActionRowComponents(
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('antinuke_back')
          .setLabel('Back to Main Menu')
          .setStyle(ButtonStyle.Secondary),
      ),
    );

  return {
    components: [container],
    flags: MessageFlags.IsComponentsV2,
  };
}
