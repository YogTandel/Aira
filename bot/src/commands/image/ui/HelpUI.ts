import {
  ContainerBuilder,
  MessageFlags,
  SectionBuilder,
  TextDisplayBuilder,
  ThumbnailBuilder,
} from 'discord.js';
import { icons } from '@/utils/icons';

export function buildImageHelpUI(client: any, guild: any) {
  const icon = guild?.iconURL?.({ size: 1024 }) || client.user.displayAvatarURL({ size: 1024 });

  return new ContainerBuilder().addSectionComponents(
    new SectionBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          [
            `${icons.paintbrush} **Image**`,
            ``,
            `> Edit images with filters, meme text, and overlays.`,
            `> Alias: \`img\``,
            ``,
            `**Image source** (any subcommand)`,
            ``,
            `> Attachment, \`link\` option/URL, reply to an image, recent channel image, or your last \`/image\` output (chain).`,
            ``,
            `**Filters**`,
            ``,
            `> \`blur\` \`sharpen\` \`flip\` \`flop\` \`invert\` \`grayscale\` \`sepia\``,
            `> \`hue\` (shift) \`crop\` \`jpeg\` (quality) \`pixelate\` \`stretch\` \`wide\``,
            `> \`deepfry\` \`rotate\` (degrees)`,
            ``,
            `**Meme / text**`,
            ``,
            `> \`meme\` \`caption\` \`caption2\` \`motivate\` \`snapchat\` \`reddit\``,
            `> Use commas for top/bottom (\`meme\`, \`motivate\`). \`caption2\` tags after \`|\`.`,
            ``,
            `**Overlays**`,
            ``,
            `> \`speechbubble\` \`vignette\` \`watermark\` (ifunny / 9gag / hypercam)`,
            ``,
            `**Notes**`,
            ``,
            `> GIF input uses the **first frame** only. Animated effects come later.`,
            `> Max input **8MB**. Output capped at **2048px**.`,
            ``,
            `**Prefix**`,
            ``,
            `> \`image help\` · \`img blur\` · \`image meme top,bottom\``,
          ].join('\n'),
        ),
      )
      .setThumbnailAccessory(new ThumbnailBuilder().setURL(icon)),
  );
}

export function imageV2(container: ContainerBuilder, ephemeral = false) {
  return {
    components: [container],
    flags: ephemeral
      ? MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral
      : MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] as const },
  };
}
