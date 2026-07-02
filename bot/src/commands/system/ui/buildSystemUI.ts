import {
  ContainerBuilder,
  MessageFlags,
  SeparatorBuilder,
  SeparatorSpacingSize,
  TextDisplayBuilder,
} from 'discord.js';

import type { SystemInfo } from '@/commands/system/getSystemInfo';
import { icons } from '@/utils/icons';

export function buildSystemUI(info: SystemInfo, requesterTag: string) {
  const now = Math.floor(Date.now() / 1000);
  const arrow = icons.arrow;

  return {
    components: [
      new ContainerBuilder()
        .setAccentColor(0x2b2d31)
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [`${icons.system} **System Information**`, ``, `${icons.utility} **${info.distro}**`].join(
              '\n',
            ),
          ),
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            [
              `**${icons.sysCpu} CPU**`,
              `${icons.sysCpuFill} **Cores ${arrow}** \`${info.cpuCores}\``,
              `${icons.sysPercent} **Usage ${arrow}** \`${info.cpuUsage}%\``,
              `${icons.sysArch} **Arch ${arrow}** \`${info.arch}\``,
              ``,
              `**${icons.sysRam} Memory (RAM)**`,
              `${icons.sysProgress3} **Used ${arrow}** \`${info.memUsedGb} GB\``,
              `${icons.sysProgress8} **Available ${arrow}** \`${info.memAvailableGb} GB\``,
              `${icons.sysProgress8} **Total ${arrow}** \`${info.memTotalGb} GB\``,
              `${icons.sysPercent} **Usage ${arrow}** \`${info.memUsage}%\``,
              ``,
              `**${icons.sysDisk} Disk**`,
              `${icons.sysProgress3} **Used ${arrow}** \`${info.diskUsedGb} GB\``,
              `${icons.sysProgress8} **Total ${arrow}** \`${info.diskTotalGb} GB\``,
              `${icons.sysPercent} **Usage ${arrow}** \`${info.diskUsage}%\``,
            ].join('\n'),
          ),
        )
        .addSeparatorComponents(
          new SeparatorBuilder().setDivider(true).setSpacing(SeparatorSpacingSize.Small),
        )
        .addTextDisplayComponents(
          new TextDisplayBuilder().setContent(`-# Requested by ${requesterTag} • <t:${now}:R>`),
        ),
    ],
    flags: MessageFlags.IsComponentsV2,
  };
}
