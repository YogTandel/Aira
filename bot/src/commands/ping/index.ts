import {
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
  ThumbnailBuilder,
  SlashCommandBuilder,
  MessageFlags,
} from 'discord.js';
import { icons } from '@/utils/icons';
import { getMetrics } from '@/services/getMetrics';
import { getBotAvatar, getBotProfile } from '@/utils/getBotProfile';
import { buildSimpleUI } from '@/ui/SimpleUI';

/**
 *  UI BUILDER
 */
function buildPingUI(client: any, metrics: any, profile?: any) {
  const avatar = getBotAvatar(client, profile);

  return (
    new ContainerBuilder()

      /**
       *  STATUS
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`- **System Status: ${metrics.status}**`),
            new TextDisplayBuilder().setContent(
              `> **Average Response Time:** \`${metrics.response}ms\``,
            ),
          )
          .setThumbnailAccessory(new ThumbnailBuilder().setURL(avatar)),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       *  DETAILS
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`- **Detailed Metrics:**`),

        new TextDisplayBuilder().setContent(
          [
            `> ${icons.tick} **Bot Latency:** \`${metrics.ws}ms\``,
            `> ${icons.tick} **DB Latency:** \`${metrics.db === -1 ? 'DOWN' : metrics.db + 'ms'}\``,
            `> ${icons.tick} **API Latency:** \`${metrics.api === -1 ? 'DOWN' : metrics.api + 'ms'}\``,
            `> ${icons.tick} **WS (Dashboard):** \`${metrics.wsInternal === -1 ? 'N/A' : metrics.wsInternal + 'ms'}\``,
          ].join('\n'),
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       *  FOOTER
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `-# Last Updated: <t:${Math.floor(Date.now() / 1000)}:F>`,
        ),
      )
  );
}

/**
 *  COMMAND DATA
 */
export const data = new SlashCommandBuilder()
  .setName('ping')
  .setDescription('Check system latencies and connection status');

/**
 * ⚡ SLASH
 */
export async function execute(interaction: any) {
  const start = Date.now();

  await interaction.reply({
    components: [buildSimpleUI(`${icons.loading} Calculating...`)],
    flags: MessageFlags.IsComponentsV2,
  });

  const metrics = await getMetrics(interaction.client, start);

  const profile = await getBotProfile(interaction.guildId);

  await interaction.editReply({
    components: [buildPingUI(interaction.client, metrics, profile)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * ⚡ PREFIX
 */
export async function executePrefix(message: any) {
  const start = Date.now();

  const msg = await message.reply({
    components: [buildSimpleUI(`${icons.loading} Calculating...`)],
    flags: MessageFlags.IsComponentsV2,
  });

  const metrics = await getMetrics(message.client, start);

  const profile = await getBotProfile(message.guildId);

  await msg.edit({
    components: [buildPingUI(message.client, metrics, profile)],
    flags: MessageFlags.IsComponentsV2,
  });
}
