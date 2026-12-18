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

export function getComboMultiplier(combo: number): number {
  if (combo >= 100) return 2.5;
  if (combo >= 50) return 2.0;
  if (combo >= 20) return 1.5;
  if (combo >= 10) return 1.25;
  return 1.0;
}

const PUBLIC_ASSET_BASE =
  typeof import.meta !== 'undefined' && import.meta.env?.BASE_URL
    ? import.meta.env.BASE_URL
    : '/';

/**
 * Default downloadable catalog list (All songs >= 148 BPM; songs > 90s include a 6s mid-song break + 3-2-1 countdown).
 */
export const DEFAULT_DANCE_SONGS: DanceSong[] = [
  {
    id: 'dangrangto-de-danh-cho-em',
    title: 'Để Dành Cho Em (184 BPM)',
    artist: 'Dangrangto · Cloud Pack',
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
    id: 'ava-sunset-lounge',
    title: 'Mưa Nhẹ Phố Xanh',
    artist: 'AVA Ballad',
    genre: 'Pop Ballad',
    bpm: 148,
    durationSec: 96,
    accentColor: '#38BDF8',
    synthRootMidi: 60,
    synthStyle: 'ballad',
  },
  {
    id: 'ava-bubble-tea-pop',
    title: 'Trà Sữa Ngày Hè',
    artist: 'Mimi & Friends',
    genre: 'K-Pop Cute',
    bpm: 152,
    durationSec: 84,
    accentColor: '#EC4899',
    synthRootMidi: 65,
    synthStyle: 'pop',
  },
  {
    id: 'ava-neon-arcade',
    title: 'Đêm Đèn Biển Xanh',
    artist: 'Club Starlight',
    genre: 'Synth Disco',
    bpm: 158,
    durationSec: 104,
    accentColor: '#0EA5E9',
    synthRootMidi: 62,
    synthStyle: 'disco',
  },
  {
    id: 'ava-sugar-rush',
    title: 'Nhịp Điệu Ngọt Ngào',
    artist: 'Pink Ribbon',
    genre: 'V-Pop Dance',
    bpm: 164,
    durationSec: 88,
    accentColor: '#8B5CF6',
    synthRootMidi: 67,
    synthStyle: 'kpop',
  },
  {
    id: 'ava-sky-festival',
    title: 'Lễ Hội Bầu Trời',
    artist: 'DJ Horizon',
    genre: 'EDM Festival',
    bpm: 170,
    durationSec: 108,
    accentColor: '#2563EB',
    synthRootMidi: 64,
    synthStyle: 'edm',
  },
  {
    id: 'ava-supernova-remix',
    title: 'Siêu Tân Tinh (Remix)',
    artist: 'Hyperbeat',
    genre: 'Speed Remix',
    bpm: 178,
    durationSec: 112,
    accentColor: '#F59E0B',
    synthRootMidi: 69,
    synthStyle: 'edm',
  },
];
