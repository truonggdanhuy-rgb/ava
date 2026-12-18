#!/usr/bin/env node
/**
 * AVA Audio Packager CLI (.avapack)
 * Usage:
 *   node scripts/pack-audio.mjs <input-audio-file> <track-number> [--keep-source]
 * Example:
 *   node scripts/pack-audio.mjs public/assets/aistudio/song.mp3 02
 *
 * Outputs:
 *   public/assets/packs/ava_track_02.avapack
 * By default, deletes the raw input audio file afterward so raw MP3s never stay in the repo.
 */

import fs from 'node:fs';
import path from 'node:path';

const MAGIC = [0x41, 0x56, 0x41, 0x50, 0x31]; // "AVAP1"
const KEY_STREAM = [
  0x5a, 0xc3, 0x91, 0x2e, 0x77, 0xd4, 0x3b, 0xa8,
  0x1f, 0x6c, 0xe5, 0x49, 0x82, 0x0d, 0xb6, 0xf3,
  0x37, 0x9e, 0x54, 0xc9, 0x21, 0x7a, 0x8d, 0x16,
  0xe0, 0x65, 0xab, 0x33, 0xd8, 0x4f, 0x92, 0x5e,
];

function stripId3Tags(bytes) {
  let start = 0;
  let end = bytes.length;

  // Strip ID3v2 header ("ID3")
  if (bytes.length >= 10 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    const tagSize =
      ((bytes[6] & 0x7f) << 21) |
      ((bytes[7] & 0x7f) << 14) |
      ((bytes[8] & 0x7f) << 7) |
      (bytes[9] & 0x7f);
    const hasFooter = (bytes[5] & 0x10) !== 0 ? 10 : 0;
    const totalSkip = 10 + tagSize + hasFooter;
    if (totalSkip < end - 128) {
      start = totalSkip;
    }
  }

  // Strip ID3v1 footer ("TAG")
  if (
    end - start > 256 &&
    bytes[end - 128] === 0x54 &&
    bytes[end - 127] === 0x41 &&
    bytes[end - 126] === 0x47
  ) {
    end -= 128;
  }

  return bytes.subarray(start, end);
}

function applyMask(buf, seedOffset) {
  const out = new Uint8Array(buf.length);
  const kLen = KEY_STREAM.length;
  for (let i = 0; i < buf.length; i++) {
    const k = KEY_STREAM[(i + seedOffset) % kLen] ^ ((i * 31 + seedOffset) & 0xff);
    out[i] = buf[i] ^ k;
  }
  return out;
}

function inferMime(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.ogg') return 'audio/ogg';
  if (ext === '.m4a') return 'audio/mp4';
  if (ext === '.wav') return 'audio/wav';
  if (ext === '.webm') return 'audio/webm';
  return 'audio/mpeg';
}

const args = process.argv.slice(2);
const keepSource = args.includes('--keep-source');
const positional = args.filter((a) => !a.startsWith('--'));

if (positional.length < 2) {
  console.error('Usage: node scripts/pack-audio.mjs <input-audio-file> <track-number> [--keep-source]');
  process.exit(1);
}

const [inputPath, rawTrackNum] = positional;
const trackNum = String(rawTrackNum).padStart(2, '0');
const outDir = path.resolve('public/assets/packs');
const outPath = path.join(outDir, `ava_track_${trackNum}.avapack`);

const raw = new Uint8Array(fs.readFileSync(inputPath));
const cleanAudio = stripId3Tags(raw);
const mimeBytes = new TextEncoder().encode(inferMime(inputPath).slice(0, 64));
const maskedAudio = applyMask(cleanAudio, 7);

const out = new Uint8Array(MAGIC.length + 1 + mimeBytes.length + maskedAudio.length);
out.set(MAGIC, 0);
out[MAGIC.length] = mimeBytes.length;
out.set(mimeBytes, MAGIC.length + 1);
out.set(maskedAudio, MAGIC.length + 1 + mimeBytes.length);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, out);

if (!keepSource) {
  fs.unlinkSync(inputPath);
}

console.log(`Packed ${(out.length / 1024 / 1024).toFixed(2)} MB -> ${outPath}`);
