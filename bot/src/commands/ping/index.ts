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

/**
 * 🎨 UI BUILDER
 */
function buildPingUI(client: any, metrics: any) {
  return (
    new ContainerBuilder()

      /**
       * 🟢 STATUS
       */
      .addSectionComponents(
        new SectionBuilder()
          .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(`- **System Status: ${metrics.status}**`),
            new TextDisplayBuilder().setContent(
              `> **Average Response Time:** \`${metrics.response}ms\``,
            ),
          )
          .setThumbnailAccessory(
            new ThumbnailBuilder().setURL(client.user.displayAvatarURL({ size: 512 })),
          ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       * 📊 DETAILS
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`- **Detailed Metrics:**`),

        new TextDisplayBuilder().setContent(
          [
            `> ✅ **Bot Latency:** \`${metrics.ws}ms\``,
            `> ✅ **DB Latency:** \`${metrics.db === -1 ? 'DOWN' : metrics.db + 'ms'}\``,
            `> ✅ **API Latency:** \`${metrics.api === -1 ? 'DOWN' : metrics.api + 'ms'}\``,
            `> ✅ **WS (Dashboard):** \`${metrics.wsInternal === -1 ? 'N/A' : metrics.wsInternal + 'ms'}\``,
          ].join('\n'),
        ),
      )

      .addSeparatorComponents(
        new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
      )

      /**
       * 🕒 FOOTER
       */
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `-# Last Updated: <t:${Math.floor(Date.now() / 1000)}:F>`,
        ),
      )
  );
}

/**
 * 📌 COMMAND DATA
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
    content: `${icons.loading} Calculating...`,
  });

  const metrics = await getMetrics(interaction.client, start);

  await interaction.editReply({
    content: '',
    components: [buildPingUI(interaction.client, metrics)],
    flags: MessageFlags.IsComponentsV2,
  });
}

/**
 * ⚡ PREFIX
 */
export async function executePrefix(message: any) {
  const start = Date.now();

  const msg = await message.reply(`${icons.loading} Calculating...`);

  const metrics = await getMetrics(message.client, start);

  await msg.edit({
    content: '',
    components: [buildPingUI(message.client, metrics)],
    flags: MessageFlags.IsComponentsV2,
  });
}
