import { icons } from '@/utils/icons';
import { tvIcons } from '@/tempvoice/icons';
import {
  ContainerBuilder,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';

function buttonLine(key: keyof typeof tvIcons, command: string) {
  const icon = tvIcons[key];
  return `> <:${icon.name}:${icon.id}> \`/tempvoice ${command}\``;
}

export function buildTempVoiceHelpUI(client: any, guild: any, prefix: string) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder()
    .addSectionComponents(
      new SectionBuilder()
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**- ${icons.vcroleemoji} Temp Voice**`,
              `> Join the **creator channel** to spawn your own temporary voice channel.`,
              `> You become the **owner** and can control it via the interface or \`/tempvoice\` commands.`,
            ].join('\n'),
          ),
        )
        .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
    )
    .addSeparatorComponents()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- ${icons.info} Getting started**`,
          `> \`/tempvoice setup\` — Set creator + category (requires **Manage Channels**)`,
          `> Join the creator channel → your personal VC is created automatically`,
          `> When everyone leaves, the channel is **deleted** automatically`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- ${icons.others} Interface buttons**`,
          buttonLine('name', 'name'),
          buttonLine('limit', 'limit'),
          buttonLine('privacy', 'privacy'),
          buttonLine('waiting', 'waiting'),
          buttonLine('chat', 'chat'),
          buttonLine('trust', 'trust'),
          buttonLine('untrust', 'untrust'),
          buttonLine('invite', 'invite'),
          buttonLine('kick', 'kick'),
          buttonLine('region', 'region'),
          buttonLine('block', 'block'),
          buttonLine('unblock', 'unblock'),
          buttonLine('claim', 'claim'),
          buttonLine('transfer', 'transfer'),
          buttonLine('delete', 'delete'),
        ].join('\n'),
      ),
    )
    .addSeparatorComponents()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- ${icons.voice} Owner commands**`,
          `> \`/tempvoice name <name>\` · \`/tempvoice limit <0-99>\``,
          `> \`/tempvoice privacy <public|locked|hidden>\``,
          `> \`/tempvoice waiting [toggle|accept|deny] [user]\``,
          `> \`/tempvoice chat\``,
          `> \`/tempvoice trust|untrust|block|unblock <user>\``,
          `> \`/tempvoice invite|kick <user>\` · \`/tempvoice region\``,
          `> \`/tempvoice claim\` · \`/tempvoice transfer <user>\``,
          `> \`/tempvoice delete\` · \`/tempvoice info\` · \`/tempvoice reset\``,
          `> \`/tempvoice password <pass>\` · \`/tempvoice bitrate <kbps>\``,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- ${icons.mod} Admin & global**`,
          `> \`/tempvoice config\` — View or change server settings`,
          `> \`/tempvoice interface\` — Post the control panel`,
          `> \`/tempvoice find <user>\` — Locate a member's VC`,
          `> \`/tempvoice join <password>\` — Join a locked channel`,
          `> Prefix: \`${prefix}tempvoice help\` or \`${prefix}tv help\``,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- ${icons.antinuke} Permissions**`,
          `> **Setup / config / interface** — Manage Channels`,
          `> **Owner controls** — Must be in your temp VC (owner only)`,
          `> **Kick / invite** — Owner + bot needs **Move Members**`,
          `> **Chat** — Bot needs **Manage Threads** + **Send Messages**`,
          `> **All commands** — Use Application Commands (or prefix)`,
        ].join('\n'),
      ),
    )
    .addSeparatorComponents()
    .addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        [
          `**- ${icons.others} Tips**`,
          `> Discord limits channel renames to **2 per 10 minutes**`,
          `> Locked channels can use \`/tempvoice join <password>\``,
          `> If the owner leaves, another member can \`/tempvoice claim\``,
        ].join('\n'),
      ),
    );
}
