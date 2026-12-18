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
];
