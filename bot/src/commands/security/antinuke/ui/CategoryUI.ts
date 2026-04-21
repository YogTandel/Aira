import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  EmbedBuilder,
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

  /**
   * EMBED
   */
  const embed = new EmbedBuilder()
    .setTitle(`${icons.shield} Antinuke Setup - ${staticData.label}`)
    .setDescription(`Configure settings for **${staticData.label}** protection`)
    .setColor('#673ED7')
    .addFields(
      {
        name: 'Status',
        value: enabled ? `${icons.tick} Enabled` : `${icons.cross} Disabled`,
        inline: true,
      },
      { name: 'Action Limit', value: `${limit}`, inline: true },
      { name: 'Punishment', value: punishment, inline: true },
      { name: 'Whitelisted Users/Roles', value: `${icons.users} 0 entries`, inline: true },
      {
        name: 'Protection Description',
        value: `Protects against unauthorized ${staticData.description}`,
      },
      {
        name: `${icons.clipboard} Limit System`,
        value:
          '- **Limit = 0**: Whitelist users have unlimited actions (no punishment)\n' +
          '- **Limit = 1-5**: All users (including whitelist) can perform that many actions before punishment\n',
      },
      {
        name: `${icons.example} Examples:`,
        value:
          '- **Limit 0**: Whitelist users can ban unlimited members, non-whitelist get punished immediately\n' +
          '- **Limit 2**: Everyone can ban 2 members, 3rd ban triggers punishment\n' +
          '- **Limit 1**: Everyone can ban 1 member, 2nd ban triggers punishment',
      },
    )
    .setFooter({
      text: `Requested by ${user.username}`,
      iconURL: user.displayAvatarURL(),
    })
    .setTimestamp();

  /**
   * BUTTONS (TOP)
   */
  const buttonsTop = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`antinuke_disable_${key}`)
      .setLabel(enabled ? 'Disable' : 'Enable')
      .setStyle(enabled ? ButtonStyle.Danger : ButtonStyle.Success),

    new ButtonBuilder()
      .setCustomId(`antinuke_limit_${key}`)
      .setLabel('Edit Limit')
      .setStyle(ButtonStyle.Secondary),
  );

  /**
   * PUNISHMENT DROPDOWN
   */
  const punishmentRow = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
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
  );

  /**
   * BACK BUTTON
   */
  const back = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId('antinuke_back')
      .setLabel('Back to Main Menu')
      .setStyle(ButtonStyle.Secondary),
  );

  return {
    embeds: [embed],
    components: [buttonsTop, punishmentRow, back],
  };
}
