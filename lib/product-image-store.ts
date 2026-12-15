import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

const IMAGE_DIR = path.join('/tmp', 'cadence-product-images');
const MAX_IMAGE_BYTES = 450 * 1024; // 450 KB

const EXT_TO_MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const DATA_URL_RE = /^data:(image\/(?:png|jpe?g|webp|gif));base64,([a-zA-Z0-9+/=]+)$/i;
const IMAGE_KEY_RE = /^(pimg_[a-f0-9]{24})\.(jpg|jpeg|png|webp|gif)$/i;

export async function saveProductImageDataUrl(dataUrl: string): Promise<{
  imageKey: string;
  contentType: string;
  sizeBytes: number;
}> {
  const clean = dataUrl.trim();
  const match = clean.match(DATA_URL_RE);
  if (!match) {
    throw new Error('Invalid image format. Only PNG, JPEG, WebP, and GIF are supported.');
  }

  const mime = match[1].toLowerCase();
  const ext = MIME_TO_EXT[mime];
  if (!ext) {
    throw new Error('Unsupported image MIME type.');
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new Error('Image file must be under 450 KB.');
  }

  const hash = crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 24);
  const imageKey = `pimg_${hash}.${ext}`;
  const filePath = path.join(IMAGE_DIR, imageKey);

  await fs.mkdir(IMAGE_DIR, { recursive: true });
  await fs.writeFile(filePath, buffer);

  return {
    imageKey,
    contentType: EXT_TO_MIME[ext],
    sizeBytes: buffer.length,
  };
}

export async function readProductImageByKey(imageKey: string): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  const cleanKey = imageKey.trim();
  const match = cleanKey.match(IMAGE_KEY_RE);
  if (!match) return null;

  const ext = match[2].toLowerCase();
  const contentType = EXT_TO_MIME[ext];
  if (!contentType) return null;

  const filePath = path.join(IMAGE_DIR, cleanKey);
  try {
    const buffer = await fs.readFile(filePath);
    return { buffer, contentType };
  } catch {
    return null;
  }
}

export async function productImageExists(imageKey: string): Promise<{
  exists: boolean;
  contentType?: string;
  sizeBytes?: number;
}> {
  const cleanKey = imageKey.trim();
  const match = cleanKey.match(IMAGE_KEY_RE);
  if (!match) return { exists: false };

  const ext = match[2].toLowerCase();
  const contentType = EXT_TO_MIME[ext];
  if (!contentType) return { exists: false };

  const filePath = path.join(IMAGE_DIR, cleanKey);
  try {
    const stat = await fs.stat(filePath);
    return { exists: true, contentType, sizeBytes: stat.size };
  } catch {
    return { exists: false };
  }
}
