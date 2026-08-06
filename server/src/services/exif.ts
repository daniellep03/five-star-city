/**
 * Photo metadata safety (Privacy & Safety by Design).
 *
 * Before any user photo is stored, its EXIF metadata — which can include GPS
 * coordinates, the capture timestamp, and device details — must be removed. This
 * module strips that metadata from a JPEG buffer by dropping the APP1 (Exif)
 * marker segments, and validates that an upload is actually a supported image of
 * a reasonable size.
 *
 * JPEG structure recap: the file is a series of segments, each starting with a
 * marker 0xFF<code>. APP1 (0xFFE1) holds Exif/XMP. Most markers are followed by
 * a 2-byte big-endian length. Stripping every APP1 segment removes GPS and other
 * embedded metadata while leaving the image itself intact.
 */

export const MAX_PHOTO_BYTES = 8 * 1024 * 1024; // 8 MB
const SUPPORTED = ['image/jpeg', 'image/png', 'image/webp'] as const;
export type SupportedImageType = (typeof SUPPORTED)[number];

export function isSupportedImageType(type: string): type is SupportedImageType {
  return (SUPPORTED as readonly string[]).includes(type);
}

export interface PhotoValidation {
  ok: boolean;
  reason?: string;
}

/** Validates declared type and size before we ever process the bytes. */
export function validatePhoto(type: string, byteLength: number): PhotoValidation {
  if (!isSupportedImageType(type)) {
    return { ok: false, reason: 'Only JPEG, PNG, or WebP images are allowed.' };
  }
  if (byteLength <= 0) return { ok: false, reason: 'The file is empty.' };
  if (byteLength > MAX_PHOTO_BYTES) {
    return { ok: false, reason: 'Images must be 8 MB or smaller.' };
  }
  return { ok: true };
}

/** True if the buffer starts with the JPEG SOI marker (0xFFD8). */
export function isJpeg(buffer: Buffer): boolean {
  return buffer.length >= 2 && buffer[0] === 0xff && buffer[1] === 0xd8;
}

/**
 * Returns a copy of a JPEG buffer with all APP1 (Exif/XMP) segments removed —
 * this is where GPS coordinates live. Non-JPEG buffers are returned unchanged
 * (PNG/WebP are re-encoded by an image pipeline in a later phase); callers
 * should still run them through that pipeline before storage.
 */
export function stripJpegExif(buffer: Buffer): Buffer {
  if (!isJpeg(buffer)) return buffer;

  const out: Buffer[] = [Buffer.from([0xff, 0xd8])]; // keep SOI
  let i = 2;

  while (i < buffer.length) {
    // Every marker begins with 0xFF. Bail out safely if the stream is malformed.
    if (buffer[i] !== 0xff) break;
    const marker = buffer[i + 1];

    // Start of Scan (0xDA): the compressed image data follows to EOF — copy the
    // rest verbatim and stop.
    if (marker === 0xda) {
      out.push(buffer.subarray(i));
      break;
    }

    // Standalone markers with no length payload (RSTn, TEM) — copy the 2 bytes.
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      out.push(buffer.subarray(i, i + 2));
      i += 2;
      continue;
    }

    const segmentLength = buffer.readUInt16BE(i + 2); // includes the 2 length bytes
    const segmentEnd = i + 2 + segmentLength;

    if (marker === 0xe1) {
      // APP1 = Exif/XMP → drop it entirely (this removes GPS + timestamps).
      i = segmentEnd;
      continue;
    }

    out.push(buffer.subarray(i, segmentEnd));
    i = segmentEnd;
  }

  return Buffer.concat(out);
}

/** True if a JPEG buffer still contains an APP1 (Exif) segment. */
export function hasJpegExif(buffer: Buffer): boolean {
  if (!isJpeg(buffer)) return false;
  let i = 2;
  while (i + 3 < buffer.length) {
    if (buffer[i] !== 0xff) break;
    const marker = buffer[i + 1];
    if (marker === 0xda) break;
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      i += 2;
      continue;
    }
    if (marker === 0xe1) return true;
    i += 2 + buffer.readUInt16BE(i + 2);
  }
  return false;
}
