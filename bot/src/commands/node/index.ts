import {
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  SlashCommandBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
  SectionBuilder,
} from 'discord.js';

import { isDev } from '@/commands/np/utils/isDev';
import {
  collectLavalinkNodeStatuses,
  formatDuration,
  type LavalinkNodeStatus,
} from '@/music/nodeStatus';
import { buildSimpleReply } from '@/ui/SimpleUI';
import { getBotAvatar, getBotProfile } from '@/utils/getBotProfile';
import { icons } from '@/utils/icons';

// Developer-only; only ever invoked via prefix, so skip the global slash deploy to save a slot.
export const skipSlashDeploy = true;

export const data = new SlashCommandBuilder()
  .setName('node')
  .setDescription('Developer: audio node status (NodeLink)');

export const aliases = ['nodes', 'lavalink', 'nodelink'];

function pct(value: number): string {
  if (!Number.isFinite(value)) return '0%';
  return `${(value * 100).toFixed(1)}%`;
}

function nodeBlock(node: LavalinkNodeStatus): string {
  const status = node.connected
    ? `${icons.tick} Connected`
    : node.httpOk
      ? `${icons.loading} HTTP up · WS down`
      : `${icons.cross} Offline`;

  const endpoint = `${node.secure ? 'wss' : 'ws'}://${node.host}:${node.port}`;
  const http = node.httpMs == null ? 'n/a' : `${node.httpMs}ms`;

  return [
    `**${node.name}** — ${status}`,
    `> Endpoint: \`${endpoint}\``,
    `> HTTP: \`${http}\`${node.version ? ` · v\`${node.version}\`` : ''}`,
    `> Players: \`${node.playingPlayers}\` playing / \`${node.players}\` total`,
    `> Uptime: \`${formatDuration(node.uptimeMs)}\``,
    `> Memory: \`${node.memoryUsedMb}MB\` / \`${node.memoryAllocatedMb}MB\``,
    `> CPU: \`${pct(node.lavalinkLoad)}\` node · \`${pct(node.systemLoad)}\` system` +
      (node.cpuCores ? ` · \`${node.cpuCores}\` cores` : ''),
  ].join('\n');
}

function buildNodeUI(client: any, nodes: LavalinkNodeStatus[], profile?: any) {
  const connected = nodes.filter((n) => n.connected).length;
  const header = [
    `${icons.music} **Audio nodes** (NodeLink)`,
    `> \`${connected}/${nodes.length}\` connected · WS ping \`${client.ws.ping}ms\``,
  ].join('\n');

  const body = nodes.length
    ? nodes.map(nodeBlock).join('\n\n')
    : `> ${icons.cross} No audio nodes configured.`;

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(header))
        .setThumbnailAccessory(
          new ThumbnailBuilder().setURL(getBotAvatar(client, profile)),
        ),
    )
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(new TextDisplayBuilder().setContent(body))
    .addSeparatorComponents(
      new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
    )
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `-# Updated <t:${Math.floor(Date.now() / 1000)}:R> · developers only`,
      ),
    );
}

async function deny(ephemeral: boolean) {
  return buildSimpleReply(`${icons.cross} Developer only.`, ephemeral);
}

export async function execute(interaction: any) {
  if (!isDev(interaction.user.id)) {
    return interaction.reply(await deny(true));
  }

  await interaction.deferReply({ flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral });

  const nodes = await collectLavalinkNodeStatuses(interaction.client);
  const profile = await getBotProfile(interaction.guildId);

  return interaction.editReply({
    components: [buildNodeUI(interaction.client, nodes, profile)],
    flags: MessageFlags.IsComponentsV2,
  });
}

export async function executePrefix(message: any) {
  if (!isDev(message.author.id)) {
    return message.reply(await deny(false));
  }

  const loading = await message.reply(
    buildSimpleReply(`${icons.loading} Checking Lavalink…`, false),
  );

  const nodes = await collectLavalinkNodeStatuses(message.client);
  const profile = await getBotProfile(message.guildId);

  return loading.edit({
    components: [buildNodeUI(message.client, nodes, profile)],
    flags: MessageFlags.IsComponentsV2,
  });
}
