import {
  InteractionContextType,
  SlashCommandBuilder,
  SlashCommandSubcommandBuilder,
} from 'discord.js';

import * as help from '@/commands/image/handlers/help';
import { FILTER_HANDLERS, type FilterName } from '@/commands/image/handlers/filters';
import { MEME_HANDLERS, type MemeName } from '@/commands/image/handlers/memes';
import { OVERLAY_HANDLERS } from '@/commands/image/handlers/overlays';
import { buildImageHelpUI, imageV2 } from '@/commands/image/ui/HelpUI';
import {
  runImagePrefix,
  runImageSlash,
  type ImageRunParams,
} from '@/commands/image/utils/runImage';
import { buildPrefixErrorReply } from '@/ui/SimpleUI';

export const aliases = ['img'];

const FILTER_SUBS: { name: FilterName; description: string }[] = [
  { name: 'blur', description: 'Blur the image' },
  { name: 'sharpen', description: 'Sharpen the image' },
  { name: 'flip', description: 'Flip the image vertically' },
  { name: 'flop', description: 'Flip the image horizontally' },
  { name: 'invert', description: 'Invert image colors' },
  { name: 'grayscale', description: 'Convert to grayscale' },
  { name: 'sepia', description: 'Apply a sepia tone' },
  { name: 'hue', description: 'Shift image hue' },
  { name: 'crop', description: 'Center square crop' },
  { name: 'jpeg', description: 'Re-encode as low-quality JPEG' },
  { name: 'pixelate', description: 'Pixelate the image' },
  { name: 'stretch', description: 'Stretch to a 512×512 square' },
  { name: 'wide', description: 'Stretch the image horizontally' },
  { name: 'deepfry', description: 'Deep-fry the image' },
  { name: 'rotate', description: 'Rotate the image' },
];

const MEME_SUBS: { name: MemeName; description: string }[] = [
  { name: 'meme', description: 'Impact meme text (top,bottom)' },
  { name: 'caption', description: 'White caption bar above the image' },
  { name: 'caption2', description: 'Dark caption (optional tags after |)' },
  { name: 'motivate', description: 'Demotivational poster (title,subtitle)' },
  { name: 'snapchat', description: 'Snapchat-style text bar' },
  { name: 'reddit', description: 'Reddit-style subreddit bar' },
];

function addImageSourceOptions(sub: SlashCommandSubcommandBuilder) {
  return sub
    .addAttachmentOption((opt) =>
      opt.setName('image').setDescription('Image attachment').setRequired(false),
    )
    .addStringOption((opt) =>
      opt.setName('link').setDescription('Image URL').setRequired(false),
    );
}

function addTextOption(sub: SlashCommandSubcommandBuilder, required = true) {
  return sub.addStringOption((opt) =>
    opt.setName('text').setDescription('Text for this effect').setRequired(required),
  );
}

function buildData() {
  const builder = new SlashCommandBuilder()
    .setName('image')
    .setDescription('Edit images with filters, meme text, and overlays')
    .setContexts(InteractionContextType.Guild);

  builder.addSubcommand((sub) => sub.setName('help').setDescription('Show image help'));

  for (const f of FILTER_SUBS) {
    builder.addSubcommand((sub) => {
      let s = addImageSourceOptions(sub.setName(f.name).setDescription(f.description));
      if (f.name === 'hue') {
        s = s.addIntegerOption((opt) =>
          opt
            .setName('shift')
            .setDescription('Hue shift in degrees (default 90)')
            .setMinValue(-360)
            .setMaxValue(360),
        );
      }
      if (f.name === 'rotate') {
        s = s.addIntegerOption((opt) =>
          opt
            .setName('degrees')
            .setDescription('Rotation angle in degrees (default 90)')
            .setMinValue(0)
            .setMaxValue(360),
        );
      }
      if (f.name === 'jpeg') {
        s = s.addIntegerOption((opt) =>
          opt
            .setName('quality')
            .setDescription('JPEG quality 1–100 (default 5)')
            .setMinValue(1)
            .setMaxValue(100),
        );
      }
      return s;
    });
  }

  for (const m of MEME_SUBS) {
    builder.addSubcommand((sub) =>
      addImageSourceOptions(addTextOption(sub.setName(m.name).setDescription(m.description))),
    );
  }

  builder.addSubcommand((sub) =>
    addImageSourceOptions(
      addTextOption(sub.setName('speechbubble').setDescription('Add a speech bubble'), false),
    ),
  );
  builder.addSubcommand((sub) =>
    addImageSourceOptions(sub.setName('vignette').setDescription('Apply a vignette overlay')),
  );
  builder.addSubcommand((sub) =>
    addImageSourceOptions(
      sub
        .setName('watermark')
        .setDescription('Add a watermark banner')
        .addStringOption((opt) =>
          opt
            .setName('type')
            .setDescription('Watermark style')
            .setRequired(true)
            .addChoices(
              { name: 'ifunny', value: 'ifunny' },
              { name: '9gag', value: '9gag' },
              { name: 'hypercam', value: 'hypercam' },
            ),
        ),
    ),
  );

  return builder;
}

export const data = buildData();

function slashParams(interaction: any): ImageRunParams {
  return {
    attachment: interaction.options.getAttachment('image'),
    link: interaction.options.getString('link'),
    text: interaction.options.getString('text'),
    degrees: interaction.options.getInteger('degrees'),
    shift: interaction.options.getInteger('shift'),
    quality: interaction.options.getInteger('quality'),
    watermarkType: interaction.options.getString('type') as ImageRunParams['watermarkType'],
  };
}

function processForSub(sub: string) {
  if (sub in FILTER_HANDLERS) {
    const name = sub as FilterName;
    return async (input: Buffer, params: ImageRunParams) => {
      switch (name) {
        case 'hue':
          return FILTER_HANDLERS.hue(input, params.shift ?? 90);
        case 'rotate':
          return FILTER_HANDLERS.rotate(input, params.degrees ?? 90);
        case 'jpeg':
          return FILTER_HANDLERS.jpeg(input, params.quality ?? 5);
        default:
          return FILTER_HANDLERS[name](input);
      }
    };
  }
  if (sub in MEME_HANDLERS) {
    const name = sub as MemeName;
    return async (input: Buffer, params: ImageRunParams) => {
      const text = params.text?.trim();
      if (!text) throw new Error('Text is required for this command.');
      return MEME_HANDLERS[name](input, text);
    };
  }
  if (sub === 'speechbubble') {
    return async (input: Buffer, params: ImageRunParams) =>
      OVERLAY_HANDLERS.speechbubble(input, params.text ?? undefined);
  }
  if (sub === 'vignette') {
    return async (input: Buffer) => OVERLAY_HANDLERS.vignette(input);
  }
  if (sub === 'watermark') {
    return async (input: Buffer, params: ImageRunParams) => {
      const type = params.watermarkType ?? 'ifunny';
      return OVERLAY_HANDLERS.watermark(input, type);
    };
  }
  return null;
}

export async function execute(interaction: any) {
  const sub = interaction.options.getSubcommand();
  if (sub === 'help') return help.execute(interaction);

  const process = processForSub(sub);
  if (!process) {
    return interaction.reply(imageV2(buildImageHelpUI(interaction.client, interaction.guild), true));
  }
  return runImageSlash(interaction, process, slashParams(interaction));
}

/** Prefix: `image blur`, `img meme top,bottom`, `image watermark ifunny`, etc. */
export async function executePrefix(message: any, args: string[]) {
  const sub = args[0]?.toLowerCase();
  if (!sub || sub === 'help') return help.executePrefix(message);

  const process = processForSub(sub);
  if (!process) {
    return message.reply(imageV2(buildImageHelpUI(message.client, message.guild)));
  }

  const rest = args.slice(1);
  const params: ImageRunParams = {
    attachment: null,
    link: null,
    text: null,
    degrees: null,
    shift: null,
    quality: null,
    watermarkType: null,
  };

  // Pull URL out of remaining args if present
  const urlIdx = rest.findIndex((a) => /^https?:\/\//i.test(a));
  if (urlIdx >= 0) {
    params.link = rest[urlIdx]!;
    rest.splice(urlIdx, 1);
  }

  if (sub === 'rotate') {
    const n = Number.parseInt(rest[0] ?? '', 10);
    if (!Number.isNaN(n)) {
      params.degrees = n;
      rest.shift();
    }
  } else if (sub === 'hue') {
    const n = Number.parseInt(rest[0] ?? '', 10);
    if (!Number.isNaN(n)) {
      params.shift = n;
      rest.shift();
    }
  } else if (sub === 'jpeg') {
    const n = Number.parseInt(rest[0] ?? '', 10);
    if (!Number.isNaN(n)) {
      params.quality = n;
      rest.shift();
    }
  } else if (sub === 'watermark') {
    const t = (rest[0] ?? '').toLowerCase();
    if (t === 'ifunny' || t === '9gag' || t === 'hypercam') {
      params.watermarkType = t;
      rest.shift();
    } else {
      params.watermarkType = 'ifunny';
    }
  }

  if (rest.length) params.text = rest.join(' ');

  // Meme/text commands require text
  if (sub in MEME_HANDLERS && !params.text?.trim()) {
    return message.reply(
      buildPrefixErrorReply(
        message.author,
        `Usage: \`image ${sub} <text>\` (and attach/reply to an image).`,
      ),
    );
  }

  return runImagePrefix(message, process, params);
}
