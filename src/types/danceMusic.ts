export type DanceMode = 'bubble' | '4k';
export type DanceDifficulty = 'normal' | 'hard';
export type DanceJudgment = 'PERFECT' | 'GREAT' | 'COOL' | 'GOOD' | 'BAD' | 'MISS';
export type DanceStageTheme = 'sky-club' | 'neon-city' | 'sunset-beach';
export type DancePartnerOption = 'random' | 'boy' | 'girl' | 'off';
export type DanceSongStyle = 'ballad' | 'pop' | 'kpop' | 'disco' | 'edm';

export interface DanceSong {
  id: string;
  title: string;
  artist: string;
  genre: string;
  bpm: number;
  durationSec: number;
  accentColor: string;
  /**
   * Optional direct .avapack (obfuscated) or MP3/OGG/M4A URL.
   * Downloaded on-demand & saved privately inside the player's IndexedDB.
   */
  audioUrl?: string;
  /** Optional timestamp (in seconds) of Beat 1 / kick phase so bubbles & 4K lock cleanly to the song grid */
  beatOffsetSec?: number;
  /** Optional timestamp (in seconds) when the main beat drop kicks in (gentle intro before drop) */
  dropAtSec?: number;
  /** Musical root note MIDI (used by the built-in synth dance engine when no external audio is attached) */
  synthRootMidi?: number;
  /** Groove & choreography style */
  synthStyle?: DanceSongStyle;
  isCustomLocal?: boolean;
}

export interface DownloadedSongRecord {
  songId: string;
  downloadedAt: number;
  sizeBytes: number;
  hasRealAudioBlob: boolean;
  audioBlob?: Blob;
  customSong?: DanceSong;
}

export interface DanceRoundResult {
  song: DanceSong;
  mode: DanceMode;
  difficulty: DanceDifficulty;
  score: number;
  maxCombo: number;
  perfectCount: number;
  greatCount: number;
  coolCount: number;
  goodCount: number;
  badCount: number;
  missCount: number;
  coinsFromScore: number;
  coinsFromCombo: number;
  coinsFromRank: number;
  coinsEarned: number;
  rank: 'S' | 'A' | 'B' | 'C';
  bpmRate?: number;
  effectiveBpm?: number;
}

export const DANCE_MODE_OPTIONS: Array<{
  id: DanceMode;
  label: string;
}> = [
  { id: 'bubble', label: 'Bong bóng' },
  { id: '4k', label: '4K' },
];

export const DANCE_DIFFICULTY_OPTIONS: Array<{
  id: DanceDifficulty;
  label: string;
  color: string;
}> = [
  { id: 'normal', label: 'Thường', color: '#0EA5E9' },
  { id: 'hard', label: 'Khó', color: '#EC4899' },
];

export const DANCE_STAGE_THEMES: Array<{
  id: DanceStageTheme;
  label: string;
  preview: string;
}> = [
  { id: 'sky-club', label: 'Ánh Dương', preview: '#38BDF8' },
  { id: 'neon-city', label: 'Phố Neon', preview: '#6366F1' },
  { id: 'sunset-beach', label: 'Hoàng Hôn', preview: '#F59E0B' },
];

export const DANCE_PARTNER_OPTIONS: Array<{
  id: DancePartnerOption;
  label: string;
}> = [
  { id: 'random', label: 'Ngẫu nhiên' },
  { id: 'boy', label: 'Nam' },
  { id: 'girl', label: 'Nữ' },
  { id: 'off', label: 'Tắt' },
];

export const DANCE_SPEED_OPTIONS: Array<{
  rate: number;
  label: string;
}> = [
  { rate: 1, label: 'Chuẩn' },
  { rate: 1.15, label: '+15%' },
  { rate: 1.3, label: '+30%' },
];

export function getComboMultiplier(combo: number): number {
  if (combo >= 100) return 2.5;
  if (combo >= 50) return 2.0;
  if (combo >= 20) return 1.5;
  if (combo >= 10) return 1.25;
  return 1.0;
}

const PUBLIC_ASSET_BASE = (() => {
  const base =
    typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
      ? import.meta.env.BASE_URL
      : './';
  return base === '/' ? './' : base.endsWith('/') ? base : `${base}/`;
})();

/**
 * Default downloadable catalog list (All songs brisk & beat-synced; songs > 90s include a 6s mid-song break + 3-2-1 countdown).
 * IMPORTANT (Copyright Safety - see AGENTS.md):
 * - NEVER put raw .mp3/.wav/.m4a/.ogg files in public/ or src/.
 * - Always convert new audio via `node scripts/pack-audio.mjs <file> <trackNumber>` into `public/assets/packs/ava_track_XX.avapack`
 *   and delete the raw source audio immediately.
 */
export const DEFAULT_DANCE_SONGS: DanceSong[] = [
  {
    id: 'dangrangto-de-danh-cho-em',
    title: 'Để Dành Cho Em',
    artist: 'AVA Studio Pack',
    genre: 'V-Pop High BPM',
    bpm: 184,
    durationSec: 86,
    dropAtSec: 20.5,
    accentColor: '#EC4899',
    audioUrl: `${PUBLIC_ASSET_BASE}assets/packs/ava_track_01.avapack`,
    synthRootMidi: 64,
    synthStyle: 'kpop',
  },
  {
    id: 'ava-track-02-bare-minimum',
    title: 'Bare Minimum',
    artist: 'AVA Studio Pack',
    genre: 'Dance Pop',
    bpm: 171,
    durationSec: 77,
    beatOffsetSec: 0.27,
    dropAtSec: 10.1,
    accentColor: '#8B5CF6',
    audioUrl: `${PUBLIC_ASSET_BASE}assets/packs/ava_track_02.avapack`,
    synthRootMidi: 61,
    synthStyle: 'pop',
  },
  {
    id: 'ava-track-03-build-a-btch-remix',
    title: 'Build a B*tch (Remix)',
    artist: 'AVA Studio Pack',
    genre: 'Electro Remix',
    bpm: 206,
    durationSec: 122,
    beatOffsetSec: 0.10,
    dropAtSec: 20.5,
    accentColor: '#F43F5E',
    audioUrl: `${PUBLIC_ASSET_BASE}assets/packs/ava_track_03.avapack`,
    synthRootMidi: 60,
    synthStyle: 'edm',
  },
  {
    id: 'ava-track-04-hate-that-i-made-you-love-me',
    title: 'Hate That I Made You Love Me',
    artist: 'AVA Studio Pack',
    genre: 'Synth Pop',
    bpm: 192,
    durationSec: 70,
    beatOffsetSec: 0.06,
    dropAtSec: 9.1,
    accentColor: '#0EA5E9',
    audioUrl: `${PUBLIC_ASSET_BASE}assets/packs/ava_track_04.avapack`,
    synthRootMidi: 65,
    synthStyle: 'disco',
  },
  {
    id: 'ava-track-05-be-oi-tu-tu-chay-ngay-di',
    title: 'Bé Ơi Từ Từ x Chạy Ngay Đi (Remix)',
    artist: 'AVA Studio Pack',
    genre: 'Vinahouse Mashup',
    bpm: 128,
    durationSec: 133,
    beatOffsetSec: 0.18,
    dropAtSec: 0,
    accentColor: '#10B981',
    audioUrl: `${PUBLIC_ASSET_BASE}assets/packs/ava_track_05.avapack`,
    synthRootMidi: 62,
    synthStyle: 'edm',
  },
  {
    id: 'ava-track-06-chuyen-tinh-tu',
    title: 'Chuyện Tình Tứ Cứ Từ Từ Tính',
    artist: 'AVA Studio Pack',
    genre: 'V-Pop Remix',
    bpm: 124,
    durationSec: 77,
    beatOffsetSec: 0.31,
    dropAtSec: 4.0,
    accentColor: '#F97316',
    audioUrl: `${PUBLIC_ASSET_BASE}assets/packs/ava_track_06.avapack`,
    synthRootMidi: 64,
    synthStyle: 'pop',
  },
  {
    id: 'ava-track-07-tren-tinh-ban-duoi-tinh-yeu',
    title: 'Trên Tình Bạn Dưới Tình Yêu',
    artist: 'AVA Studio Pack',
    genre: 'Electro Pop',
    bpm: 109,
    durationSec: 64,
    beatOffsetSec: 0.48,
    dropAtSec: 12.0,
    accentColor: '#A855F7',
    audioUrl: `${PUBLIC_ASSET_BASE}assets/packs/ava_track_07.avapack`,
    synthRootMidi: 60,
    synthStyle: 'disco',
  },
  {
    id: 'ava-track-08-dancin',
    title: 'Dancin',
    artist: 'AVA Studio Pack',
    genre: 'House Remix',
    bpm: 120,
    durationSec: 64,
    beatOffsetSec: 0.28,
    dropAtSec: 32.0,
    accentColor: '#06B6D4',
    audioUrl: `${PUBLIC_ASSET_BASE}assets/packs/ava_track_08.avapack`,
    synthRootMidi: 59,
    synthStyle: 'edm',
  },
  {
    id: 'ava-track-09-tomboy',
    title: 'TOMBOY',
    artist: 'AVA Studio Pack',
    genre: 'Pop Rock',
    bpm: 124,
    durationSec: 63,
    beatOffsetSec: 0.45,
    dropAtSec: 15.0,
    accentColor: '#EF4444',
    audioUrl: `${PUBLIC_ASSET_BASE}assets/packs/ava_track_09.avapack`,
    synthRootMidi: 64,
    synthStyle: 'kpop',
  },
];
