import { describe, it, expect } from 'vitest';
import { stripJpegExif, hasJpegExif, validatePhoto, MAX_PHOTO_BYTES } from './exif.js';

/** Builds a marker segment: 0xFF <marker> <2-byte length> <payload>. */
function segment(marker: number, payload: Buffer): Buffer {
  const len = Buffer.alloc(2);
  len.writeUInt16BE(payload.length + 2, 0);
  return Buffer.concat([Buffer.from([0xff, marker]), len, payload]);
}

/** A tiny synthetic JPEG: SOI, APP0(JFIF), APP1(Exif+GPS), SOS+data, EOI. */
function buildJpegWithExif(): Buffer {
  const soi = Buffer.from([0xff, 0xd8]);
  const app0 = segment(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0'));
  // APP1 payload begins with the Exif identifier and contains fake GPS bytes.
  const app1 = segment(0xe1, Buffer.from('Exif\0\0GPS_LAT_37.78_LON_-122.40'));
  const sos = Buffer.concat([Buffer.from([0xff, 0xda]), Buffer.from([0x00, 0x03, 0x01])]);
  const scanData = Buffer.from([0x12, 0x34, 0x56, 0x78]);
  const eoi = Buffer.from([0xff, 0xd9]);
  return Buffer.concat([soi, app0, app1, sos, scanData, eoi]);
}

describe('EXIF/GPS stripping', () => {
  it('detects EXIF in a JPEG that has an APP1 segment', () => {
    expect(hasJpegExif(buildJpegWithExif())).toBe(true);
  });

  it('removes the APP1 (Exif/GPS) segment', () => {
    const stripped = stripJpegExif(buildJpegWithExif());
    expect(hasJpegExif(stripped)).toBe(false);
    // The GPS bytes are gone from the output entirely.
    expect(stripped.includes(Buffer.from('GPS_LAT'))).toBe(false);
  });

  it('preserves the SOI marker and the image scan data', () => {
    const stripped = stripJpegExif(buildJpegWithExif());
    expect(stripped[0]).toBe(0xff);
    expect(stripped[1]).toBe(0xd8); // SOI intact
    expect(stripped.includes(Buffer.from([0x12, 0x34, 0x56, 0x78]))).toBe(true); // scan data intact
  });

  it('leaves a non-JPEG buffer unchanged', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02]);
    expect(stripJpegExif(png).equals(png)).toBe(true);
  });
});

describe('Photo validation', () => {
  it('accepts a supported type within the size limit', () => {
    expect(validatePhoto('image/jpeg', 1024)).toEqual({ ok: true });
  });

  it('rejects an unsupported type', () => {
    expect(validatePhoto('image/gif', 1024).ok).toBe(false);
  });

  it('rejects an oversized file', () => {
    expect(validatePhoto('image/png', MAX_PHOTO_BYTES + 1).ok).toBe(false);
  });
});
