import { DanceJudgment, DanceSong, DownloadedSongRecord } from '../types/danceMusic';
import { decodeAvaPackBytes, isAvaPackBytes } from './dancePackCodec';

const DB_NAME = 'ava_dance_music_db';
const DB_VERSION = 1;
const STORE_SONGS = 'downloaded_songs';
const REMOTE_CATALOG_KEY = 'ava_dance_remote_catalog_url_v1';

function openDanceDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB không khả dụng trên trình duyệt này.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_SONGS)) {
        db.createObjectStore(STORE_SONGS, { keyPath: 'songId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Không mở được IndexedDB.'));
  });
}

// In-memory fallback so songs still download & play if iPad Safari Private Mode blocks IndexedDB
const memorySongCache = new Map<string, DownloadedSongRecord>();

export async function listDownloadedSongs(): Promise<Record<string, DownloadedSongRecord>> {
  const map: Record<string, DownloadedSongRecord> = {};
  memorySongCache.forEach((rec, id) => {
    map[id] = rec;
  });
  try {
    const db = await openDanceDb();
    const dbMap = await new Promise<Record<string, DownloadedSongRecord>>((resolve, reject) => {
      const tx = db.transaction(STORE_SONGS, 'readonly');
      const store = tx.objectStore(STORE_SONGS);
      const req = store.getAll();
      req.onsuccess = () => {
        const out: Record<string, DownloadedSongRecord> = {};
        const brokenIds: string[] = [];
        const items = (req.result || []) as Array<
          DownloadedSongRecord & { audioBytes?: ArrayBuffer; audioMime?: string }
        >;
        for (const item of items) {
          let restoredBlob = item.audioBlob;
          if (!restoredBlob && item.audioBytes && item.audioBytes.byteLength >= 1024) {
            restoredBlob = new Blob([item.audioBytes], { type: item.audioMime || 'audio/mpeg' });
          }
          const mime = restoredBlob?.type?.toLowerCase() ?? '';
          const isCorruptedBlob =
            item.hasRealAudioBlob &&
            (!restoredBlob ||
              restoredBlob.size < 1024 ||
              mime.startsWith('text/') ||
              mime.includes('json') ||
              mime.includes('xml'));
          if (isCorruptedBlob) {
            brokenIds.push(item.songId);
            continue;
          }
          out[item.songId] = {
            songId: item.songId,
            downloadedAt: item.downloadedAt,
            sizeBytes: item.sizeBytes,
            hasRealAudioBlob: item.hasRealAudioBlob,
            audioBlob: restoredBlob,
            customSong: item.customSong,
          };
        }
        if (brokenIds.length > 0) {
          try {
            const delTx = db.transaction(STORE_SONGS, 'readwrite');
            const delStore = delTx.objectStore(STORE_SONGS);
            for (const id of brokenIds) {
              delStore.delete(id);
            }
          } catch {
            // ignore cleanup errors
          }
        }
        resolve(out);
      };
      req.onerror = () => reject(req.error);
    });
    return { ...dbMap, ...map };
  } catch {
    return map;
  }
}

export async function saveDownloadedRecord(record: DownloadedSongRecord): Promise<void> {
  memorySongCache.set(record.songId, record);
  try {
    const db = await openDanceDb();
    try {
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE_SONGS, 'readwrite');
        tx.objectStore(STORE_SONGS).put(record);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error || new Error('Lỗi lưu bài hát vào IndexedDB.'));
      });
      return;
    } catch {
      // iPad Safari sometimes fails to clone Blobs into IndexedDB -> retry using raw ArrayBuffer
      if (record.audioBlob) {
        const buf = await record.audioBlob.arrayBuffer();
        const fallbackPayload = {
          songId: record.songId,
          downloadedAt: record.downloadedAt,
          sizeBytes: record.sizeBytes,
          hasRealAudioBlob: record.hasRealAudioBlob,
          audioBytes: buf,
          audioMime: record.audioBlob.type || 'audio/mpeg',
          customSong: record.customSong,
        };
        await new Promise<void>((resolve, reject) => {
          const tx = db.transaction(STORE_SONGS, 'readwrite');
          tx.objectStore(STORE_SONGS).put(fallbackPayload);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error || new Error('Lỗi lưu bài hát vào IndexedDB.'));
        });
      }
    }
  } catch {
    // Keep record safely in memorySongCache so playback still works immediately on iPad
  }
}

export async function deleteDownloadedSong(songId: string): Promise<void> {
  memorySongCache.delete(songId);
  try {
    const db = await openDanceDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SONGS, 'readwrite');
      tx.objectStore(STORE_SONGS).delete(songId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Lỗi xóa bài hát khỏi cache.'));
    });
  } catch {
    // ignore storage errors
  }
}

function concatUint8Chunks(chunks: Uint8Array[], totalLen: number): Uint8Array {
  const merged = new Uint8Array(totalLen);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

function buildAudioFetchCandidates(rawUrl: string): string[] {
  const urls: string[] = [];
  const pushUnique = (u: string) => {
    if (u && !urls.includes(u)) urls.push(u);
  };
  pushUnique(rawUrl);

  // Extract relative "assets/packs/..." segment to handle both "/" and "/ava/" hosts safely
  const idx = rawUrl.indexOf('assets/packs/');
  if (idx >= 0) {
    const rel = rawUrl.slice(idx);
    try {
      if (typeof document !== 'undefined' && document.baseURI) {
        pushUnique(new URL(rel, document.baseURI).href);
      }
      if (typeof window !== 'undefined' && window.location?.href) {
        pushUnique(new URL(rel, window.location.href).href);
      }
    } catch {
      // ignore URL errors
    }
    pushUnique(`./${rel}`);
    pushUnique(`/${rel}`);
  }
  return urls;
}

/**
 * Downloads a song from its cloud .avapack or audioUrl (with streaming progress),
 * decodes .avapack in-memory if masked, and saves privately into the player's IndexedDB.
 */
export async function downloadDanceSongPack(
  song: DanceSong,
  onProgress: (pct: number) => void
): Promise<DownloadedSongRecord> {
  onProgress(8);

  if (song.audioUrl) {
    const candidates = buildAudioFetchCandidates(song.audioUrl);
    const fileLabel = song.audioUrl.split('/').pop() || song.title;
    let lastStatus = 0;
    let lastErrorText = '';
    let resolvedResponse: Response | null = null;

    for (const candidateUrl of candidates) {
      try {
        const res = await fetch(candidateUrl, { cache: 'no-cache' });
        if (res.ok) {
          resolvedResponse = res;
          break;
        }
        lastStatus = res.status;
      } catch (e) {
        lastErrorText = e instanceof Error ? e.message : String(e);
      }
    }

    if (!resolvedResponse) {
      if (lastStatus > 0) {
        throw new Error(
          `Không tìm thấy ${fileLabel} (HTTP ${lastStatus}). Kiểm tra đã tải file này lên GitHub chưa.`
        );
      }
      throw new Error(
        `Lỗi kết nối khi tải ${fileLabel}${lastErrorText ? ` (${lastErrorText})` : ''}.`
      );
    }

    const totalHeader = Number(resolvedResponse.headers.get('content-length') || 0);
    let rawBytes: Uint8Array;

    try {
      if (resolvedResponse.body && typeof resolvedResponse.body.getReader === 'function') {
        const reader = resolvedResponse.body.getReader();
        const chunks: Uint8Array[] = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(value);
            received += value.byteLength;
            if (totalHeader > 0) {
              onProgress(Math.min(94, Math.max(12, Math.round((received / totalHeader) * 94))));
            } else {
              onProgress(Math.min(90, 20 + Math.round((received / (1024 * 1024)) * 35)));
            }
          }
        }
        rawBytes = concatUint8Chunks(chunks, received);
      } else {
        rawBytes = new Uint8Array(await resolvedResponse.arrayBuffer());
        onProgress(92);
      }
    } catch {
      // iPad Safari fallback if ReadableStream fails mid-read
      const fallbackRes = await fetch(resolvedResponse.url || candidates[0], { cache: 'no-cache' });
      if (!fallbackRes.ok) {
        throw new Error(`Không tải được ${fileLabel} (HTTP ${fallbackRes.status}).`);
      }
      rawBytes = new Uint8Array(await fallbackRes.arrayBuffer());
      onProgress(92);
    }

    let finalBlob: Blob;
    if (isAvaPackBytes(rawBytes)) {
      finalBlob = decodeAvaPackBytes(rawBytes).blob;
    } else {
      const mime = (resolvedResponse.headers.get('content-type') || '').toLowerCase();
      if (!mime.startsWith('audio/') || rawBytes.length < 1024) {
        throw new Error(
          `Tệp ${fileLabel} chưa đúng định dạng .avapack. Hãy kiểm tra thư mục public/assets/packs/.`
        );
      }
      const copy = new Uint8Array(rawBytes.length);
      copy.set(rawBytes);
      finalBlob = new Blob([copy], { type: mime });
    }

    const record: DownloadedSongRecord = {
      songId: song.id,
      downloadedAt: Date.now(),
      sizeBytes: finalBlob.size,
      hasRealAudioBlob: true,
      audioBlob: finalBlob,
    };
    await saveDownloadedRecord(record);
    onProgress(100);
    return record;
  }

  for (const step of [28, 56, 82, 95]) {
    await new Promise((r) => window.setTimeout(r, 95));
    onProgress(step);
  }

  const record: DownloadedSongRecord = {
    songId: song.id,
    downloadedAt: Date.now(),
    sizeBytes: Math.round(song.durationSec * 16500),
    hasRealAudioBlob: false,
  };
  await saveDownloadedRecord(record);
  onProgress(100);
  return record;
}

export async function importLocalAudioSong(
  file: File,
  bpm: number,
  customTitle?: string
): Promise<DownloadedSongRecord> {
  const cleanTitle =
    (customTitle || '').trim() ||
    file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 42) ||
    'Bài hát của tôi';

  const rawBytes = new Uint8Array(await file.arrayBuffer());
  const audioBlob: Blob = isAvaPackBytes(rawBytes)
    ? decodeAvaPackBytes(rawBytes).blob
    : file;

  const durationSec = await new Promise<number>((resolve) => {
    const url = URL.createObjectURL(audioBlob);
    const audio = new Audio();
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      const d = Number.isFinite(audio.duration) && audio.duration > 10 ? Math.round(audio.duration) : 96;
      URL.revokeObjectURL(url);
      resolve(Math.min(240, Math.max(30, d)));
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(96);
    };
    audio.src = url;
  });

  const safeBpm = Math.max(148, Math.min(210, Math.round(bpm) || 152));
  const song: DanceSong = {
    id: `local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    title: cleanTitle,
    artist: 'Nhạc từ máy',
    genre: 'Tự tải lên',
    bpm: safeBpm,
    durationSec,
    accentColor: '#0EA5E9',
    isCustomLocal: true,
    synthStyle: 'pop',
  };

  const record: DownloadedSongRecord = {
    songId: song.id,
    downloadedAt: Date.now(),
    sizeBytes: audioBlob.size,
    hasRealAudioBlob: true,
    audioBlob,
    customSong: song,
  };
  await saveDownloadedRecord(record);
  return record;
}

export function loadSavedRemoteCatalogUrl(): string {
  try {
    return localStorage.getItem(REMOTE_CATALOG_KEY) || '';
  } catch {
    return '';
  }
}

export async function fetchRemoteSongCatalog(url: string): Promise<DanceSong[]> {
  const trimmed = url.trim();
  if (!trimmed) return [];
  const res = await fetch(trimmed, { mode: 'cors' });
  if (!res.ok) {
    throw new Error(`Không tải được danh sách nhạc (HTTP ${res.status}).`);
  }
  const json = (await res.json()) as unknown;
  const list = Array.isArray(json)
    ? json
    : json && typeof json === 'object' && Array.isArray((json as { songs?: unknown }).songs)
    ? (json as { songs: unknown[] }).songs
    : [];

  const valid: DanceSong[] = [];
  for (const raw of list) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    if (typeof r.id !== 'string' || typeof r.title !== 'string') continue;
    valid.push({
      id: r.id,
      title: r.title,
      artist: typeof r.artist === 'string' ? r.artist : 'Cloud Artist',
      genre: typeof r.genre === 'string' ? r.genre : 'Dance',
      bpm: typeof r.bpm === 'number' && r.bpm >= 148 && r.bpm <= 220 ? Math.round(r.bpm) : 152,
      durationSec:
        typeof r.durationSec === 'number' && r.durationSec >= 20 ? Math.round(r.durationSec) : 96,
      accentColor: typeof r.accentColor === 'string' ? r.accentColor : '#0EA5E9',
      audioUrl: typeof r.audioUrl === 'string' ? r.audioUrl : undefined,
      dropAtSec: typeof r.dropAtSec === 'number' && r.dropAtSec >= 0 ? r.dropAtSec : undefined,
      synthRootMidi: typeof r.synthRootMidi === 'number' ? r.synthRootMidi : 62,
      synthStyle:
        r.synthStyle === 'pop' ||
        r.synthStyle === 'edm' ||
        r.synthStyle === 'disco' ||
        r.synthStyle === 'kpop' ||
        r.synthStyle === 'ballad'
          ? r.synthStyle
          : 'pop',
    });
  }
  try {
    localStorage.setItem(REMOTE_CATALOG_KEY, trimmed);
  } catch {
    // ignore
  }
  return valid;
}

export function formatBytesCompact(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

/**
 * Sample-accurate dual audio engine:
 * - Plays real Blob MP3/OGG via HTMLAudioElement when attached.
 * - Or generates a BPM-synced Web Audio dance backing track (ballad electric-piano vs upbeat pop/EDM).
 */
export class DanceAudioEngine {
  private ctx: AudioContext | null = null;
  private audioEl: HTMLAudioElement | null = null;
  private objectUrl: string | null = null;
  private soundEnabled = true;
  private useSynth = false;
  private song: DanceSong | null = null;
  private startedWallMs = 0;
  private pausedElapsedSec = 0;
  private playbackRate = 1;
  private running = false;
  private synthTimer: number | null = null;
  private nextStepIdx = 0;

  constructor(soundEnabled: boolean) {
    this.soundEnabled = soundEnabled;
  }

  public setSoundEnabled(enabled: boolean): void {
    this.soundEnabled = enabled;
    if (this.audioEl) {
      this.audioEl.muted = !enabled;
    }
  }

  private ensureCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public async start(
    song: DanceSong,
    record?: DownloadedSongRecord,
    playbackRate = 1
  ): Promise<void> {
    this.stop();
    this.song = song;
    this.pausedElapsedSec = 0;
    this.playbackRate = Math.max(0.75, Math.min(1.6, Number.isFinite(playbackRate) ? playbackRate : 1));
    this.nextStepIdx = 0;

    if (record?.audioBlob) {
      try {
        this.objectUrl = URL.createObjectURL(record.audioBlob);
        const audio = new Audio(this.objectUrl);
        audio.preload = 'auto';
        audio.muted = !this.soundEnabled;
        audio.volume = 0.78;
        audio.defaultPlaybackRate = this.playbackRate;
        audio.playbackRate = this.playbackRate;
        const pitchedAudio = audio as HTMLAudioElement & {
          preservesPitch?: boolean;
          mozPreservesPitch?: boolean;
          webkitPreservesPitch?: boolean;
        };
        if ('preservesPitch' in pitchedAudio) pitchedAudio.preservesPitch = true;
        if ('mozPreservesPitch' in pitchedAudio) pitchedAudio.mozPreservesPitch = true;
        if ('webkitPreservesPitch' in pitchedAudio) pitchedAudio.webkitPreservesPitch = true;
        this.audioEl = audio;
        await this.audioEl.play();
        this.audioEl.playbackRate = this.playbackRate;
        this.useSynth = false;
        this.startedWallMs = performance.now();
        this.running = true;
        return;
      } catch {
        this.cleanupAudioEl();
      }
    }

    this.useSynth = true;
    this.ensureCtx();
    this.startedWallMs = performance.now();
    this.running = true;
    this.startSynthLoop();
  }

  public getElapsedSec(): number {
    if (!this.running) return this.pausedElapsedSec;
    if (!this.useSynth && this.audioEl && !this.audioEl.paused) {
      return this.audioEl.currentTime;
    }
    return ((performance.now() - this.startedWallMs) / 1000) * this.playbackRate;
  }

  public getDurationSec(fallbackSec: number): number {
    if (!this.useSynth && this.audioEl && Number.isFinite(this.audioEl.duration) && this.audioEl.duration > 5) {
      return this.audioEl.duration;
    }
    return fallbackSec;
  }

  public isRealAudioEnded(): boolean {
    return Boolean(!this.useSynth && this.audioEl && this.audioEl.ended);
  }

  public pause(): void {
    if (!this.running) return;
    this.pausedElapsedSec = this.getElapsedSec();
    this.running = false;
    if (this.audioEl) {
      this.audioEl.pause();
    }
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  public resume(): void {
    if (this.running || !this.song) return;
    if (!this.useSynth && this.audioEl) {
      this.audioEl.playbackRate = this.playbackRate;
      void this.audioEl.play();
      this.startedWallMs = performance.now() - (this.pausedElapsedSec / this.playbackRate) * 1000;
      this.running = true;
      return;
    }
    this.ensureCtx();
    this.startedWallMs = performance.now() - (this.pausedElapsedSec / this.playbackRate) * 1000;
    this.running = true;
    this.startSynthLoop();
  }

  public stop(): void {
    this.running = false;
    this.pausedElapsedSec = 0;
    this.cleanupAudioEl();
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  private cleanupAudioEl(): void {
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.src = '';
      this.audioEl = null;
    }
    if (this.objectUrl) {
      URL.revokeObjectURL(this.objectUrl);
      this.objectUrl = null;
    }
  }

  private startSynthLoop(): void {
    if (!this.song) return;
    const stepDurSec = 60 / (this.song.bpm * this.playbackRate) / 2; // 8th-note steps
    this.nextStepIdx = Math.floor(this.getElapsedSec() / this.playbackRate / stepDurSec);

    const scheduleStep = (step: number, when: number) => {
      if (!this.soundEnabled || !this.ctx || !this.song) return;
      const ctx = this.ctx;
      const root = this.song.synthRootMidi ?? 62;
      const style = this.song.synthStyle ?? 'pop';
      const isBallad = style === 'ballad';
      const barStep = step % 16;
      const chordProgression = isBallad
        ? [0, 7, 9, 5]
        : style === 'disco'
        ? [0, 3, 7, 5]
        : [0, 7, 9, 5];
      const chordIdx = Math.floor(step / 16) % 4;
      const chordOffset = chordProgression[chordIdx];

      // 1. Kick (Ballad uses half-time gentle pulse; EDM/Pop hits every beat)
      const kickHit = isBallad ? barStep === 0 || barStep === 6 || barStep === 8 : barStep % 2 === 0;
      if (kickHit) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(isBallad ? 105 : style === 'edm' ? 142 : 124, when);
        osc.frequency.exponentialRampToValueAtTime(42, when + 0.11);
        gain.gain.setValueAtTime(isBallad ? 0.12 : 0.15, when);
        gain.gain.exponentialRampToValueAtTime(0.001, when + 0.14);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(when);
        osc.stop(when + 0.15);
      }

      // 2. Clap/Snare
      const snareHit = isBallad ? barStep === 4 || barStep === 12 : barStep % 4 === 2;
      if (snareHit) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(isBallad ? 260 : 320, when);
        osc.frequency.exponentialRampToValueAtTime(140, when + 0.08);
        gain.gain.setValueAtTime(isBallad ? 0.05 : 0.07, when);
        gain.gain.exponentialRampToValueAtTime(0.001, when + 0.09);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(when);
        osc.stop(when + 0.1);
      }

      // 3. Soft Hi-hat
      if (barStep % 2 === 1 && (!isBallad || barStep % 4 === 3)) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(isBallad ? 3800 : 6200, when);
        gain.gain.setValueAtTime(0.012, when);
        gain.gain.exponentialRampToValueAtTime(0.0008, when + 0.032);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(when);
        osc.stop(when + 0.038);
      }

      // 4. Bassline
      if (barStep % 2 === 0 && (!isBallad || barStep % 4 === 0)) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isBallad ? 'sine' : 'sawtooth';
        const bassMidi = root - 24 + chordOffset;
        osc.frequency.setValueAtTime(midiToFreq(bassMidi), when);
        gain.gain.setValueAtTime(isBallad ? 0.05 : 0.038, when);
        gain.gain.exponentialRampToValueAtTime(0.001, when + stepDurSec * (isBallad ? 1.6 : 0.85));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(when);
        osc.stop(when + stepDurSec * (isBallad ? 1.7 : 0.9));
      }

      // 5. Melody / Electric Piano Arp
      const arpPattern = isBallad ? [0, 4, 7, 11, 7, 4, 9, 7] : [0, 4, 7, 12, 7, 4, 9, 7];
      const arpInterval = arpPattern[barStep % arpPattern.length];
      if (barStep % 2 === 0 || style === 'edm' || style === 'kpop') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isBallad ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(midiToFreq(root + chordOffset + arpInterval), when);
        gain.gain.setValueAtTime(isBallad ? 0.042 : 0.034, when);
        gain.gain.exponentialRampToValueAtTime(0.001, when + stepDurSec * (isBallad ? 1.5 : 0.78));
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(when);
        osc.stop(when + stepDurSec * (isBallad ? 1.6 : 0.82));
      }
    };

    const tick = () => {
      if (!this.running || !this.song) return;
      const ctx = this.ctx;
      if (!ctx) return;
      const elapsed = this.getElapsedSec();
      const targetStep = Math.floor((elapsed + 0.16) / stepDurSec);
      while (this.nextStepIdx <= targetStep) {
        const deltaSec = this.nextStepIdx * stepDurSec - elapsed;
        const when = Math.max(ctx.currentTime, ctx.currentTime + deltaSec);
        scheduleStep(this.nextStepIdx, when);
        this.nextStepIdx += 1;
      }
    };

    tick();
    this.synthTimer = window.setInterval(tick, 40);
  }

  public playSfx(kind: 'arrow' | 'wrong' | DanceJudgment): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    if (kind === 'arrow') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(760, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.045);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
      return;
    }

    if (kind === 'wrong' || kind === 'MISS' || kind === 'BAD') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(kind === 'BAD' ? 280 : 210, now);
      osc.frequency.exponentialRampToValueAtTime(120, now + 0.13);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    const freq =
      kind === 'PERFECT'
        ? 1046.5
        : kind === 'GREAT'
        ? 880
        : kind === 'COOL'
        ? 783.99
        : 659.25;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.065, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  /** Plays celebratory clapping applause + bright chime at Combo 20 / 50 / 100 */
  public playApplause(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Filtered noise claps
    const bufferSize = Math.floor(ctx.sampleRate * 0.065);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }

    for (let c = 0; c < 9; c++) {
      const start = now + c * 0.075 + (Math.random() * 0.02 - 0.01);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400 + (c % 3) * 380;
      filter.Q.value = 1.4;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.085, start);
      gain.gain.exponentialRampToValueAtTime(0.002, start + 0.065);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(start);
    }

    // 2. Cheer chime chord
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.05;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.04, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }

  public playCountdownTick(finalGo = false): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const freqs = finalGo ? [1046.5, 1318.5, 1567.98] : [740];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + idx * 0.025;
      osc.type = finalGo ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(f, t0);
      gain.gain.setValueAtTime(finalGo ? 0.068 : 0.085, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + (finalGo ? 0.28 : 0.14));
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + (finalGo ? 0.3 : 0.16));
    });
  }

  /** Plays triumphant fanfare, cheering applause, and staggered firework pops on round completion */
  public playCelebrationFanfare(): void {
    if (!this.soundEnabled) return;
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 1. Bright celebratory brass/chime arpeggio (C5 -> E5 -> G5 -> C6 -> E6 + warm sustained chord)
    const melody: Array<{ f: number; t: number; d: number; v: number }> = [
      { f: 523.25, t: 0.0, d: 0.18, v: 0.07 },
      { f: 659.25, t: 0.1, d: 0.18, v: 0.07 },
      { f: 783.99, t: 0.2, d: 0.18, v: 0.075 },
      { f: 1046.5, t: 0.32, d: 0.45, v: 0.085 },
      { f: 987.77, t: 0.56, d: 0.12, v: 0.055 },
      { f: 1046.5, t: 0.68, d: 0.65, v: 0.09 },
      { f: 1318.51, t: 0.72, d: 0.65, v: 0.07 },
      { f: 1567.98, t: 0.76, d: 0.7, v: 0.055 },
    ];
    for (const note of melody) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t0 = now + note.t;
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(note.f, t0);
      gain.gain.setValueAtTime(note.v, t0);
      gain.gain.exponentialRampToValueAtTime(0.0008, t0 + note.d);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + note.d + 0.02);
    }

    // 2. Shared noise buffer for warm applause & firework bursts
    const burstLen = Math.floor(ctx.sampleRate * 0.24);
    const noiseBuf = ctx.createBuffer(1, burstLen, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < burstLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (burstLen * 0.32));
    }

    // Applause claps
    for (let c = 0; c < 14; c++) {
      const t0 = now + 0.35 + c * 0.11 + (Math.random() * 0.03 - 0.015);
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1350 + (c % 4) * 340;
      filter.Q.value = 1.3;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.07, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.085);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + 0.09);
    }

    // Staggered firework booms + crackle sparkles
    const fireworkTimes = [0.28, 0.86, 1.48, 2.15, 2.75];
    fireworkTimes.forEach((offset, idx) => {
      const t0 = now + offset;
      // Soft low pop thump
      const popOsc = ctx.createOscillator();
      const popGain = ctx.createGain();
      popOsc.type = 'sine';
      popOsc.frequency.setValueAtTime(160 - (idx % 3) * 18, t0);
      popOsc.frequency.exponentialRampToValueAtTime(38, t0 + 0.18);
      popGain.gain.setValueAtTime(0.09, t0);
      popGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
      popOsc.connect(popGain);
      popGain.connect(ctx.destination);
      popOsc.start(t0);
      popOsc.stop(t0 + 0.22);

      // Airy burst crackle
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 950 + (idx % 3) * 400;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.065, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.24);
      src.connect(hp);
      hp.connect(g);
      g.connect(ctx.destination);
      src.start(t0);
      src.stop(t0 + 0.25);
    });
  }
}
