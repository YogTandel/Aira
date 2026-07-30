import {
  AttachmentBuilder,
  MessageFlags,
  PermissionFlagsBits,
  type ChatInputCommandInteraction,
  type Message,
} from 'discord.js';
import { ImageLoadError, loadImageBuffer } from '@/commands/image/utils/loadImage';
import { setChainImage } from '@/commands/image/utils/imageChainCache';
import { buildSimpleReply, buildPrefixErrorReply } from '@/ui/SimpleUI';

export type ImageRunParams = {
  text?: string | null;
  degrees?: number | null;
  shift?: number | null;
  quality?: number | null;
  watermarkType?: 'ifunny' | '9gag' | 'hypercam' | null;
  attachment?: any | null;
  link?: string | null;
};

type ProcessFn = (input: Buffer, params: ImageRunParams) => Promise<Buffer>;

async function canAttach(channel: any, me: any): Promise<boolean> {
  try {
    if (!channel?.permissionsFor) return true;
    const perms = channel.permissionsFor(me);
    if (!perms) return true;
    return perms.has(PermissionFlagsBits.AttachFiles);
  } catch {
    return true;
  }
}

function fileNameFor(buf: Buffer) {
  return buf[0] === 0xff && buf[1] === 0xd8 ? 'image.jpg' : 'image.png';
}

async function resolveSlashBuffer(
  interaction: ChatInputCommandInteraction,
  params: ImageRunParams,
): Promise<Buffer> {
  if (params.attachment || params.link?.trim()) {
    return loadImageBuffer({
      attachment: params.attachment,
      link: params.link,
      userId: interaction.user.id,
    });
  }

  const fakeMsg = {
    id: interaction.id,
    content: '',
    attachments: { values: () => [] as any },
    embeds: [],
    reference: null,
    channel: interaction.channel,
  };
  return loadImageBuffer({
    message: fakeMsg as any,
    userId: interaction.user.id,
  });
}

export async function runImageSlash(
  interaction: ChatInputCommandInteraction,
  process: ProcessFn,
  params: ImageRunParams,
) {
  await interaction.deferReply();

  const me = interaction.guild?.members?.me ?? interaction.client.user;
  if (!(await canAttach(interaction.channel, me))) {
    return interaction.editReply(
      buildSimpleReply('I need the **Attach Files** permission in this channel.'),
    );
  }

  try {
    const buffer = await resolveSlashBuffer(interaction, params);
    const out = await process(buffer, params);
    setChainImage(interaction.user.id, out);
    const attachment = new AttachmentBuilder(out, { name: fileNameFor(out) });
    return interaction.editReply({ files: [attachment] });
  } catch (err: unknown) {
    const msg =
      err instanceof ImageLoadError
        ? err.message
        : 'Something went wrong while editing that image.';
    return interaction.editReply({
      ...buildSimpleReply(msg),
      flags: MessageFlags.IsComponentsV2,
    });
  }
}

export async function runImagePrefix(
  message: Message,
  process: ProcessFn,
  params: ImageRunParams,
) {
  const me = message.guild?.members?.me ?? message.client.user;
  if (!(await canAttach(message.channel, me))) {
    return message.reply(
      buildPrefixErrorReply(
        message.author,
        'I need the **Attach Files** permission in this channel.',
      ) as any,
    );
  }

  try {
    const buffer = await loadImageBuffer({
      attachment: params.attachment,
      link: params.link,
      message,
      userId: message.author.id,
    });
    const out = await process(buffer, params);
    setChainImage(message.author.id, out);
    const attachment = new AttachmentBuilder(out, { name: fileNameFor(out) });
    return message.reply({ files: [attachment] });
  } catch (err: unknown) {
    const msg =
      err instanceof ImageLoadError
        ? err.message
        : 'Something went wrong while editing that image.';
    return message.reply(buildPrefixErrorReply(message.author, msg) as any);
  }
}
