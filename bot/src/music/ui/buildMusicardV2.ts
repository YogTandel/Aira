import {
  AttachmentBuilder,
  ContainerBuilder,
  MediaGalleryBuilder,
  MediaGalleryItemBuilder,
  MessageFlags,
  type ActionRowBuilder,
  type MessageActionRowComponentBuilder,
} from 'discord.js';

export const MUSICARD_FILENAME = 'nowplaying.png';

export type MusicardFile = {
  name: string;
  buffer: Buffer;
};

export type MusicardActionRows = ActionRowBuilder<MessageActionRowComponentBuilder>[];

/** One gallery item per container so Discord stacks cards vertically (not a side-by-side grid). */
function galleryContainersFromNames(fileNames: string[]) {
  return fileNames.map((name) =>
    new ContainerBuilder().addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems(
        new MediaGalleryItemBuilder().setURL(`attachment://${name}`),
      ),
    ),
  );
}

function attachmentFiles(files: MusicardFile[]) {
  return files.map((file) => new AttachmentBuilder(file.buffer, { name: file.name }));
}

/** Full Components V2 musicard message: stacked MediaGalleries + control rows below. */
export function buildMusicardV2Payload(options: {
  files: MusicardFile[];
  components?: MusicardActionRows;
  replaceAttachments?: boolean;
}) {
  const fileNames = options.files.map((file) => file.name);
  const rows = options.components ?? [];
  const replace = options.replaceAttachments !== false;

  return {
    components: [...galleryContainersFromNames(fileNames), ...rows],
    ...(replace
      ? {
          files: attachmentFiles(options.files),
          attachments: [] as [],
        }
      : {}),
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] as const },
  };
}

/** Single-card helper (standard panel, VC card, play reply). */
export function buildSingleMusicardV2Payload(
  musicard: Buffer,
  components: MusicardActionRows = [],
  fileName = MUSICARD_FILENAME,
) {
  return buildMusicardV2Payload({
    files: [{ name: fileName, buffer: musicard }],
    components,
  });
}

/**
 * Controls-only edit for V2: keep existing attachment:// gallery items, swap rows.
 * Do not clear attachments or re-upload files.
 */
export function buildMusicardV2ControlsOnly(options: {
  fileNames: string[];
  components: MusicardActionRows;
}) {
  return {
    components: [...galleryContainersFromNames(options.fileNames), ...options.components],
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] as const },
  };
}

/** Keep card image, drop all control rows (ended / stopped VC cards). */
export function buildMusicardV2StripControls(fileNames: string[] = [MUSICARD_FILENAME]) {
  return {
    components: galleryContainersFromNames(fileNames),
    flags: MessageFlags.IsComponentsV2,
    allowedMentions: { parse: [] as const },
  };
}

export function musicardFileNamesFromMessage(
  message: any,
  fallback: string[] = [MUSICARD_FILENAME],
) {
  try {
    const names = [...(message?.attachments?.values?.() ?? [])]
      .map((attachment: { name?: string | null }) => attachment?.name)
      .filter((name): name is string => Boolean(name));
    return names.length ? names : fallback;
  } catch {
    return fallback;
  }
}
