import streamifier from 'streamifier';
import { v2 as cloudinary } from 'cloudinary';

import { env } from '@/config/env';

// 🔧 config
cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
});

/**
 * Upload buffer (Discord attachment) → Cloudinary
 */
export async function uploadImage(buffer: Buffer) {
  return new Promise<string>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream({ folder: 'aira-bot' }, (error, result) => {
      if (error) return reject(error);
      resolve(result!.secure_url);
    });

    streamifier.createReadStream(buffer).pipe(stream);
  });
}

/**
 * Upload ticket transcript HTML for the website viewer.
 * Stored as raw: aira-transcripts/{guildId}-{shortId}.html
 */
export async function uploadTranscriptHtml(buffer: Buffer, transcriptKey: string) {
  return new Promise<string>((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw',
        folder: 'aira-transcripts',
        public_id: transcriptKey,
        format: 'html',
        overwrite: true,
        invalidate: true,
      },
      (error, result) => {
        if (error) return reject(error);
        resolve(result!.secure_url);
      },
    );

    streamifier.createReadStream(buffer).pipe(stream);
  });
}
