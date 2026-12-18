/**
 * AVA Audio Pack Codec (.avapack)
 * Strips ID3 metadata tags and transforms raw audio bytes into a non-audio binary format
 * (custom AVAP1 container + multi-byte rolling XOR mask) so stored files contain zero MP3/ID3 signatures.
 * Decoded strictly in-memory inside the player's browser before saving privately to IndexedDB.
 */

const MAGIC = [0x41, 0x56, 0x41, 0x50, 0x31]; // "AVAP1"
const KEY_STREAM = [
  0x5a, 0xc3, 0x91, 0x2e, 0x77, 0xd4, 0x3b, 0xa8,
  0x1f, 0x6c, 0xe5, 0x49, 0x82, 0x0d, 0xb6, 0xf3,
  0x37, 0x9e, 0x54, 0xc9, 0x21, 0x7a, 0x8d, 0x16,
  0xe0, 0x65, 0xab, 0x33, 0xd8, 0x4f, 0x92, 0x5e,
];

function stripId3Tags(bytes: Uint8Array): Uint8Array {
  let start = 0;
  let end = bytes.length;

  // Strip ID3v2 header ("ID3") if present
  if (
    bytes.length >= 10 &&
    bytes[0] === 0x49 &&
    bytes[1] === 0x44 &&
    bytes[2] === 0x33
  ) {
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

  // Strip ID3v1 footer ("TAG") if present (last 128 bytes)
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

function applyMask(buf: Uint8Array, seedOffset: number): Uint8Array {
  const out = new Uint8Array(buf.length);
  const kLen = KEY_STREAM.length;
  for (let i = 0; i < buf.length; i++) {
    const k = KEY_STREAM[(i + seedOffset) % kLen] ^ ((i * 31 + seedOffset) & 0xff);
    out[i] = buf[i] ^ k;
  }
  return out;
}

export function isAvaPackBytes(bytes: Uint8Array): boolean {
  if (bytes.length < MAGIC.length + 2) return false;
  for (let i = 0; i < MAGIC.length; i++) {
    if (bytes[i] !== MAGIC[i]) return false;
  }
  return true;
}

export async function encodeAudioToAvaPack(file: File | Blob, mimeType?: string): Promise<Blob> {
  const raw = new Uint8Array(await file.arrayBuffer());
  const cleanAudio = stripId3Tags(raw);
  const mime = (mimeType || file.type || 'audio/mpeg').slice(0, 64);
  const mimeBytes = new TextEncoder().encode(mime);
  const maskedAudio = applyMask(cleanAudio, 7);

  const out = new Uint8Array(MAGIC.length + 1 + mimeBytes.length + maskedAudio.length);
  out.set(MAGIC, 0);
  out[MAGIC.length] = mimeBytes.length;
  out.set(mimeBytes, MAGIC.length + 1);
  out.set(maskedAudio, MAGIC.length + 1 + mimeBytes.length);

  return new Blob([out], { type: 'application/octet-stream' });
}

export function decodeAvaPackBytes(bytes: Uint8Array): { blob: Blob; mime: string } {
  if (!isAvaPackBytes(bytes)) {
    throw new Error('Gói nhạc .avapack không hợp lệ.');
  }
  const mimeLen = bytes[MAGIC.length];
  const headerLen = MAGIC.length + 1 + mimeLen;
  if (mimeLen === 0 || headerLen >= bytes.length) {
    throw new Error('Gói nhạc .avapack bị lỗi cấu trúc.');
  }
  const mime = new TextDecoder().decode(bytes.subarray(MAGIC.length + 1, headerLen)) || 'audio/mpeg';
  const maskedPayload = bytes.subarray(headerLen);
  const audioBytes = applyMask(maskedPayload, 7);
  const copy = new Uint8Array(audioBytes.length);
  copy.set(audioBytes);
  return {
    blob: new Blob([copy], { type: mime }),
    mime,
  };
}
