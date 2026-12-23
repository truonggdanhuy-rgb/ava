import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CloudDownload,
  Coins,
  Disc3,
  Download,
  Music,
  Pause,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  DANCE_DIFFICULTY_OPTIONS,
  DANCE_MODE_OPTIONS,
  DANCE_PARTNER_OPTIONS,
  DANCE_SPEED_OPTIONS,
  DANCE_STAGE_THEMES,
  DanceDifficulty,
  DanceJudgment,
  DanceMode,
  DancePartnerOption,
  DanceRoundResult,
  DanceSong,
  DanceSongStyle,
  DanceStageTheme,
  DEFAULT_DANCE_SONGS,
  DownloadedSongRecord,
  getComboMultiplier,
} from '../types/danceMusic';
import {
  DanceAudioEngine,
  deleteDownloadedSong,
  downloadDanceSongPack,
  fetchRemoteSongCatalog,
  formatBytesCompact,
  listDownloadedSongs,
  loadSavedRemoteCatalogUrl,
} from '../utils/danceSongStore';

type ArrowDir = 'L' | 'D' | 'U' | 'R';

interface ActiveBubble {
  id: number;
  kind: 'tap' | 'hold' | 'double';
  doublePairId?: number;
  pairSide?: 'L' | 'R';
  touchHeld?: boolean;
  armedAtMs?: number;
  xPct: number;
  yPct: number;
  spawnSec: number;
  targetSec: number;
  holdDurationSec: number;
  holdingSinceSec: number | null;
  stepNum: number;
  hue: string;
}

interface FloatingBubblePop {
  id: number;
  xPct: number;
  yPct: number;
  judgment: DanceJudgment;
  color: string;
  sizePx?: number;
  expiresAtMs: number;
}

interface Phrase4K {
  id: number;
  startSec: number;
  beatSec: number;
  endSec: number;
  arrows: ArrowDir[];
  enteredCount: number;
  completedBeat: boolean;
}

type HudRoundPhase = 'idle' | 'countdown' | 'playing' | 'paused' | 'result';

interface DanceRoomOverlayHUDProps {
  soundOn: boolean;
  coins: number;
  selectedSongId: string;
  danceMode: DanceMode;
  difficulty: DanceDifficulty;
  stageTheme: DanceStageTheme;
  partnerOption: DancePartnerOption;
  onSelectSongId: (id: string) => void;
  onChangeMode: (mode: DanceMode) => void;
  onChangeDifficulty: (diff: DanceDifficulty) => void;
  onChangeStageTheme: (theme: DanceStageTheme) => void;
  onChangePartnerOption: (opt: DancePartnerOption) => void;
  onToggleSound: () => void;
  onExitDanceRoom: () => void;
  onEarnCoins: (amount: number) => void;
  onPlayingStateChange: (info: {
    bpm: number;
    songStyle: DanceSongStyle;
    accentColor: string;
    isPlaying: boolean;
    isBreak: boolean;
    roundPhase?: HudRoundPhase;
    combo: number;
    lastJudgmentSignal: { judgment: DanceJudgment; nonce: number } | null;
  }) => void;
}

const ARROW_DIRS: ArrowDir[] = ['L', 'D', 'U', 'R'];

const ARROW_STYLES: Record<ArrowDir, { bg: string; border: string; label: string }> = {
  L: { bg: '#0EA5E9', border: '#BAE6FD', label: 'Trái' },
  D: { bg: '#EC4899', border: '#FBCFE8', label: 'Xuống' },
  U: { bg: '#10B981', border: '#A7F3D0', label: 'Lên' },
  R: { bg: '#F59E0B', border: '#FDE68A', label: 'Phải' },
};

// High-contrast warm/emerald tap colors — completely separated from Hold (royal violet) & Double (gold-amber) & blue stage backdrops
const BUBBLE_COLORS = ['#FF3E81', '#FF6B35', '#00D68F'];
const HOLD_BUBBLE_COLOR = '#9333EA';
const DOUBLE_BUBBLE_COLOR = '#FACC15';

function triggerBubbleHaptic(pattern: number | number[]) {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore unsupported or blocked haptics
  }
}

function renderArrowGlyph(dir: ArrowDir, className = 'h-5 w-5') {
  switch (dir) {
    case 'L':
      return <ArrowLeft className={className} strokeWidth={3} />;
    case 'D':
      return <ArrowDown className={className} strokeWidth={3} />;
    case 'U':
      return <ArrowUp className={className} strokeWidth={3} />;
    case 'R':
      return <ArrowRight className={className} strokeWidth={3} />;
  }
}

function judgmentColor(j: DanceJudgment): string {
  switch (j) {
    case 'PERFECT':
      return '#FACC15';
    case 'GREAT':
      return '#38BDF8';
    case 'COOL':
      return '#34D399';
    case 'GOOD':
      return '#38BDF8';
    case 'BAD':
      return '#FB923C';
    case 'MISS':
      return '#F87171';
  }
}

function buildRandomArrows(count: number): ArrowDir[] {
  const arr: ArrowDir[] = [];
  for (let i = 0; i < count; i++) {
    arr.push(ARROW_DIRS[Math.floor(Math.random() * ARROW_DIRS.length)]);
  }
  return arr;
}

function getComboTierColor(combo: number): { main: string; glow: string } {
  if (combo >= 100) return { main: '#FEF08A', glow: 'rgba(250,204,21,0.9)' };
  if (combo >= 50) return { main: '#F472B6', glow: 'rgba(244,114,182,0.85)' };
  if (combo >= 20) return { main: '#FACC15', glow: 'rgba(250,204,21,0.8)' };
  if (combo >= 10) return { main: '#34D399', glow: 'rgba(52,211,153,0.75)' };
  return { main: '#38BDF8', glow: 'rgba(56,189,248,0.75)' };
}

function useAnimatedNumber(target: number, durationMs = 1050, delayMs = 0): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let rafId = 0;
    let timerId = 0;
    setVal(0);
    timerId = window.setTimeout(() => {
      const start = performance.now();
      const step = (now: number) => {
        const p = Math.min(1, (now - start) / Math.max(1, durationMs));
        const eased = p >= 1 ? 1 : 1 - Math.pow(2, -10 * p);
        setVal(Math.round(target * eased));
        if (p < 1) rafId = window.requestAnimationFrame(step);
      };
      rafId = window.requestAnimationFrame(step);
    }, delayMs);
    return () => {
      window.clearTimeout(timerId);
      window.cancelAnimationFrame(rafId);
    };
  }, [target, durationMs, delayMs]);
  return val;
}

const FIREWORK_PALETTE = ['#FDE047', '#F472B6', '#38BDF8', '#34D399', '#FB923C', '#C084FC', '#FFFFFF'];

/** Lightweight 2D Canvas fireworks overlay with capped particles for crisp, lag-free celebration */
function FireworksCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    interface Spark {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
      size: number;
    }
    const sparks: Spark[] = [];
    const spawnBurst = (cx: number, cy: number, count = 34) => {
      const baseColor = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
      const altColor = FIREWORK_PALETTE[Math.floor(Math.random() * FIREWORK_PALETTE.length)];
      for (let i = 0; i < count; i++) {
        if (sparks.length >= 220) sparks.shift();
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
        const speed = 1.6 + Math.random() * 4.4;
        sparks.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 0.8,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.55,
          color: i % 3 === 0 ? altColor : baseColor,
          size: 2.1 + Math.random() * 1.9,
        });
      }
    };

    // Immediate opening salvo flanking the scorecard
    spawnBurst(width * 0.22, height * 0.26, 36);
    spawnBurst(width * 0.78, height * 0.26, 36);

    let rafId = 0;
    let lastMs = performance.now();
    const startMs = lastMs;
    let nextBurstIn = 0.42;

    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      const elapsed = (now - startMs) / 1000;

      // Soft transparent trail fade (keeps 3D dancers & backdrop crisp underneath!)
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fillStyle = 'rgba(0, 0, 0, 0.22)';
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = 'lighter';

      nextBurstIn -= dt;
      if (nextBurstIn <= 0) {
        const bx = width * (0.14 + Math.random() * 0.72);
        const by = height * (0.14 + Math.random() * 0.42);
        spawnBurst(bx, by, elapsed < 6 ? 34 : 22);
        nextBurstIn = elapsed < 5.5 ? 0.5 + Math.random() * 0.35 : 1.35 + Math.random() * 0.65;
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life += dt;
        if (s.life >= s.maxLife) {
          sparks.splice(i, 1);
          continue;
        }
        const p = s.life / s.maxLife;
        s.vx *= 0.975;
        s.vy = s.vy * 0.975 + 4.8 * dt;
        s.x += s.vx * (dt * 60);
        s.y += s.vy * (dt * 60);
        ctx.globalAlpha = Math.max(0, 1 - p * p);
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.size * (1 - p * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      rafId = window.requestAnimationFrame(loop);
    };
    rafId = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[29] h-full w-full"
    />
  );
}

function DanceResultCard({
  result,
  onReplay,
  onPickOther,
}: {
  result: DanceRoundResult;
  onReplay: () => void;
  onPickOther: () => void;
}) {
  const animScore = useAnimatedNumber(result.score, 1250, 120);
  const animCombo = useAnimatedNumber(result.maxCombo, 900, 260);
  const animCoins = useAnimatedNumber(result.coinsEarned, 1150, 420);
  const animCoinScore = useAnimatedNumber(result.coinsFromScore, 850, 500);
  const animCoinCombo = useAnimatedNumber(result.coinsFromCombo, 850, 560);
  const animCoinRank = useAnimatedNumber(result.coinsFromRank, 850, 620);

  const totalGood = result.goodCount + result.greatCount + result.coolCount;
  const totalNotes = result.perfectCount + totalGood + result.badCount + result.missCount;
  const accuracyPct =
    totalNotes > 0
      ? Math.round(
          ((result.perfectCount * 1 +
            result.greatCount * 0.85 +
            result.coolCount * 0.72 +
            result.goodCount * 0.6 +
            result.badCount * 0.25) /
            totalNotes) *
            100
        )
      : 0;
  const animAcc = useAnimatedNumber(accuracyPct, 950, 220);
  const animPerfect = useAnimatedNumber(result.perfectCount, 800, 320);
  const animGood = useAnimatedNumber(totalGood, 800, 380);
  const animBad = useAnimatedNumber(result.badCount, 700, 440);
  const animMiss = useAnimatedNumber(result.missCount, 700, 500);

  const rankTheme =
    result.rank === 'S'
      ? 'from-[#FEF08A] via-[#FACC15] to-[#F43F5E] text-[#2B0E07] shadow-[0_0_28px_rgba(250,204,21,0.75)]'
      : result.rank === 'A'
      ? 'from-[#7DD3FC] via-[#38BDF8] to-[#2563EB] text-white shadow-[0_0_24px_rgba(56,189,248,0.65)]'
      : result.rank === 'B'
      ? 'from-[#6EE7B7] via-[#10B981] to-[#0D9488] text-white shadow-[0_0_20px_rgba(16,185,129,0.55)]'
      : 'from-[#CBD5E1] via-[#94A3B8] to-[#64748B] text-[#0F172A] shadow-md';

  const modeLabel = DANCE_MODE_OPTIONS.find((m) => m.id === result.mode)?.label;
  const diffLabel =
    result.mode === '4k'
      ? 'Thường (4K)'
      : DANCE_DIFFICULTY_OPTIONS.find((d) => d.id === result.difficulty)?.label;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#061326]/52 p-3 sm:p-4">
      <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-[#7DD3FC]/55 bg-gradient-to-b from-[#0E264C]/95 via-[#0B1F3F]/96 to-[#08162E]/96 p-5 text-white shadow-[0_24px_70px_rgba(4,12,28,0.78)]">
        {/* Top radiant accent bar */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#38BDF8] via-[#FDE047] to-[#F472B6]"
          aria-hidden="true"
        />

        {/* Header + Animated Rank Stamp */}
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1 text-[10.5px] font-black tracking-[0.14em] text-[#7DD3FC]">
              <Sparkles className="h-3 w-3 text-[#FDE047]" />
              <span>HOÀN THÀNH MÀN NHẢY</span>
            </div>
            <h2 className="mt-0.5 truncate text-xl font-black tracking-tight text-white">
              {result.song.title}
            </h2>
            <div className="mt-0.5 text-xs font-bold text-[#93C5FD]">
              {modeLabel} · {diffLabel} · {result.effectiveBpm ?? result.song.bpm} BPM
              {result.bpmRate && result.bpmRate > 1
                ? ` (+${Math.round((result.bpmRate - 1) * 100)}%)`
                : ''}
            </div>
          </div>

          <div
            className={`animate-dance-rank flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl bg-gradient-to-br ${rankTheme}`}
          >
            <span className="text-[9.5px] font-black leading-none tracking-wider opacity-85">
              HẠNG
            </span>
            <span className="text-3xl font-black leading-none">{result.rank}</span>
          </div>
        </div>

        {/* Hero Score + Combo + Accuracy */}
        <div className="mt-4 rounded-2xl border border-white/12 bg-white/[0.06] px-4 py-3.5 text-center">
          <div className="text-[10px] font-extrabold tracking-[0.18em] text-[#BAE6FD]">
            TỔNG ĐIỂM
          </div>
          <div className="mt-0.5 bg-gradient-to-r from-[#FEF08A] via-[#FDE047] to-[#FBBF24] bg-clip-text font-mono text-4xl font-black tabular-nums leading-none text-transparent">
            {animScore.toLocaleString('vi-VN')}
          </div>
          <div className="mt-3 grid grid-cols-2 divide-x divide-white/12 border-t border-white/10 pt-2.5">
            <div>
              <div className="text-[10px] font-bold text-[#93C5FD]">MAX COMBO</div>
              <div className="font-mono text-lg font-black tabular-nums text-[#F472B6]">
                x{animCombo}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-[#93C5FD]">CHÍNH XÁC</div>
              <div className="font-mono text-lg font-black tabular-nums text-[#38BDF8]">
                {animAcc}%
              </div>
            </div>
          </div>
        </div>

        {/* Coins Reward Strip */}
        <div className="mt-3 rounded-2xl border border-[#FACC15]/45 bg-gradient-to-r from-[#F59E0B]/20 via-[#FACC15]/15 to-[#F59E0B]/20 px-3.5 py-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-[#FEF08A]">Xu nhận được</span>
            <div className="flex items-center gap-1.5 font-mono text-2xl font-black tabular-nums leading-none text-[#4ADE80]">
              <span>+{animCoins.toLocaleString('vi-VN')}</span>
              <Coins className="h-5 w-5 text-[#FACC15]" />
            </div>
          </div>
          <div className="mt-1.5 flex items-center justify-between border-t border-[#FDE047]/20 pt-1.5 text-[10.5px] font-bold text-[#FDE68A]/90 tabular-nums">
            <span>Điểm +{animCoinScore}</span>
            <span>Combo +{animCoinCombo}</span>
            <span>Hạng +{animCoinRank}</span>
          </div>
        </div>

        {/* Judgment Breakdown */}
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl border border-[#FACC15]/30 bg-white/[0.05] px-1.5 py-2">
            <div className="text-[10px] font-black text-[#FDE047]">PERFECT</div>
            <div className="mt-0.5 font-mono text-base font-black tabular-nums text-white">
              {animPerfect}
            </div>
          </div>
          <div className="rounded-xl border border-[#38BDF8]/30 bg-white/[0.05] px-1.5 py-2">
            <div className="text-[10px] font-black text-[#38BDF8]">GOOD</div>
            <div className="mt-0.5 font-mono text-base font-black tabular-nums text-white">
              {animGood}
            </div>
          </div>
          <div className="rounded-xl border border-[#FB923C]/30 bg-white/[0.05] px-1.5 py-2">
            <div className="text-[10px] font-black text-[#FB923C]">BAD</div>
            <div className="mt-0.5 font-mono text-base font-black tabular-nums text-white">
              {animBad}
            </div>
          </div>
          <div className="rounded-xl border border-[#F87171]/30 bg-white/[0.05] px-1.5 py-2">
            <div className="text-[10px] font-black text-[#F87171]">MISS</div>
            <div className="mt-0.5 font-mono text-base font-black tabular-nums text-white">
              {animMiss}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={onReplay}
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#2186D4] to-[#0EA5E9] text-xs font-black text-white shadow-lg transition-transform hover:brightness-110 active:scale-95"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Nhảy lại</span>
          </button>
          <button
            type="button"
            onClick={onPickOther}
            className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-white/12 text-xs font-extrabold text-white transition-colors hover:bg-white/20 active:scale-95"
          >
            <Trophy className="h-4 w-4 text-[#FDE047]" />
            <span>Chọn bài khác</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function DanceRoomOverlayHUD({
  soundOn,
  coins,
  selectedSongId,
  danceMode,
  difficulty,
  stageTheme,
  partnerOption,
  onSelectSongId,
  onChangeMode,
  onChangeDifficulty,
  onChangeStageTheme,
  onChangePartnerOption,
  onToggleSound,
  onExitDanceRoom,
  onEarnCoins,
  onPlayingStateChange,
}: DanceRoomOverlayHUDProps) {
  const [downloadedMap, setDownloadedMap] = useState<Record<string, DownloadedSongRecord>>({});
  const [remoteSongs, setRemoteSongs] = useState<DanceSong[]>([]);
  const [downloadPct, setDownloadPct] = useState<Record<string, number>>({});
  const [downloadErr, setDownloadErr] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [bpmRate, setBpmRate] = useState<number>(() => {
    try {
      const raw = Number(localStorage.getItem('ava_dance_bpm_rate_v1'));
      if (DANCE_SPEED_OPTIONS.some((o) => o.rate === raw)) return raw;
    } catch {
      // ignore storage error
    }
    return 1;
  });

  const handleChangeBpmRate = useCallback((rate: number) => {
    setBpmRate(rate);
    try {
      localStorage.setItem('ava_dance_bpm_rate_v1', String(rate));
    } catch {
      // ignore storage error
    }
  }, []);

  // Live Gameplay State
  const [roundPhase, setRoundPhase] = useState<HudRoundPhase>('idle');
  const [startCountdown, setStartCountdown] = useState<3 | 2 | 1 | 'GO' | null>(null);
  const [confirmExitAction, setConfirmExitAction] = useState<'exit-song' | 'restart' | null>(null);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [perfectStreak, setPerfectStreak] = useState(0);
  const [counts, setCounts] = useState({
    PERFECT: 0,
    GREAT: 0,
    COOL: 0,
    GOOD: 0,
    BAD: 0,
    MISS: 0,
  });
  const [judgmentBanner, setJudgmentBanner] = useState<{
    judgment: DanceJudgment;
    streak: number;
    nonce: number;
    expiresAtMs: number;
  } | null>(null);
  const [milestoneBanner, setMilestoneBanner] = useState<{
    text: string;
    expiresAtMs: number;
  } | null>(null);
  const [breakCountdown, setBreakCountdown] = useState<{
    active: boolean;
    countdownNum: number | null;
  }>({ active: false, countdownNum: null });
  const [roundResult, setRoundResult] = useState<DanceRoundResult | null>(null);

  // Synchronous refs keep registerJudgment identity stable so the rAF loop never restarts on hits
  const scoreRef = useRef(0);
  const comboRef = useRef(0);
  const maxComboRef = useRef(0);
  const perfectStreakRef = useRef(0);
  const countsRef = useRef({ PERFECT: 0, GREAT: 0, COOL: 0, GOOD: 0, BAD: 0, MISS: 0 });
  const roundFinishedRef = useRef(false);
  const countdownTimersRef = useRef<number[]>([]);
  const clearCountdownTimers = useCallback(() => {
    for (const id of countdownTimersRef.current) {
      window.clearTimeout(id);
    }
    countdownTimersRef.current = [];
  }, []);

  // Bubble Mode State
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const bottomBarRef = useRef<HTMLDivElement | null>(null);
  const heldPointersRef = useRef<Map<number, number>>(new Map());
  const [bubbles, setBubbles] = useState<ActiveBubble[]>([]);
  const [bubblePops, setBubblePops] = useState<FloatingBubblePop[]>([]);
  const bubblesRef = useRef<ActiveBubble[]>([]);
  bubblesRef.current = bubbles;
  const bubblePopsRef = useRef<FloatingBubblePop[]>([]);
  bubblePopsRef.current = bubblePops;

  const nextBubbleIdRef = useRef(1);
  const nextPairIdRef = useRef(1);
  const nextSpawnAtSecRef = useRef(1.0);
  const halfBeatPendingRef = useRef(false);
  const spawnBeatIndexRef = useRef(0);
  const doublePairsSpawnedRef = useRef(0);
  const lastDoubleWaveIdxRef = useRef(-1);
  const holdsInCurrentWaveRef = useRef(0);
  const lastHoldWaveIdxRef = useRef(-1);
  const lastCountdownBeepRef = useRef<number | null>(null);
  const breakTriggeredRef = useRef(false);

  // 4K Mode State
  const [phrase4k, setPhrase4k] = useState<Phrase4K | null>(null);
  const [beatBallPct, setBeatBallPct] = useState(0);
  const nextPhraseIdRef = useRef(1);

  const audioEngineRef = useRef<DanceAudioEngine | null>(null);
  if (!audioEngineRef.current) {
    audioEngineRef.current = new DanceAudioEngine(soundOn);
  }

  useEffect(() => {
    audioEngineRef.current?.setSoundEnabled(soundOn);
  }, [soundOn]);

  useEffect(() => {
    let alive = true;
    listDownloadedSongs().then((map) => {
      if (alive) setDownloadedMap(map);
    });
    const savedRemote = loadSavedRemoteCatalogUrl();
    if (savedRemote) {
      fetchRemoteSongCatalog(savedRemote)
        .then((list) => {
          if (alive && list.length > 0) setRemoteSongs(list);
        })
        .catch(() => {});
    }
    return () => {
      alive = false;
      clearCountdownTimers();
      audioEngineRef.current?.stop();
    };
  }, [clearCountdownTimers]);

  const allSongs = useMemo(() => {
    const map = new Map<string, DanceSong>();
    for (const s of DEFAULT_DANCE_SONGS) map.set(s.id, s);
    for (const s of remoteSongs) map.set(s.id, s);
    for (const rec of Object.values(downloadedMap)) {
      if (rec.customSong) map.set(rec.customSong.id, rec.customSong);
    }
    return Array.from(map.values());
  }, [remoteSongs, downloadedMap]);

  const selectedSong = useMemo(
    () => allSongs.find((s) => s.id === selectedSongId) || allSongs[0],
    [allSongs, selectedSongId]
  );
  const selectedIsDownloaded = Boolean(downloadedMap[selectedSong.id]);
  const effectiveBpm = Math.round(selectedSong.bpm * bpmRate);

  // Mid-song 6s Break window ONLY for songs > 90s
  const breakWindow = useMemo(() => {
    if (selectedSong.durationSec <= 90) return null;
    const startSec = Math.round(selectedSong.durationSec * 0.45);
    return { startSec, endSec: startSec + 6 };
  }, [selectedSong.durationSec]);

  useEffect(() => {
    onPlayingStateChange({
      bpm: effectiveBpm,
      songStyle: selectedSong.synthStyle ?? 'pop',
      accentColor: selectedSong.accentColor,
      isPlaying: roundPhase === 'playing',
      isBreak: breakCountdown.active,
      roundPhase,
      combo,
      lastJudgmentSignal: judgmentBanner
        ? { judgment: judgmentBanner.judgment, nonce: judgmentBanner.nonce }
        : null,
    });
  }, [
    effectiveBpm,
    selectedSong.synthStyle,
    selectedSong.accentColor,
    roundPhase,
    breakCountdown.active,
    combo,
    judgmentBanner,
    onPlayingStateChange,
  ]);

  const registerJudgment = useCallback(
    (j: DanceJudgment, playHitSfx = true) => {
      if (playHitSfx) {
        audioEngineRef.current?.playSfx(j);
      }
      const nextCounts = { ...countsRef.current, [j]: countsRef.current[j] + 1 };
      countsRef.current = nextCounts;
      setCounts(nextCounts);
      const nowMs = Date.now();

      if (j === 'MISS' || j === 'BAD') {
        comboRef.current = 0;
        perfectStreakRef.current = 0;
        setCombo(0);
        setPerfectStreak(0);
        setJudgmentBanner((prev) => ({
          judgment: j,
          streak: 0,
          nonce: (prev?.nonce ?? 0) + 1,
          expiresAtMs: nowMs + 520,
        }));
        return;
      }

      // Every judgment except BAD & MISS increments combo!
      const nextStreak = j === 'PERFECT' ? perfectStreakRef.current + 1 : 0;
      const nextCombo = comboRef.current + 1;
      const nextMax = Math.max(maxComboRef.current, nextCombo);
      comboRef.current = nextCombo;
      maxComboRef.current = nextMax;
      perfectStreakRef.current = nextStreak;
      setCombo(nextCombo);
      setMaxCombo(nextMax);
      setPerfectStreak(nextStreak);

      const basePts =
        j === 'PERFECT'
          ? 1000
          : j === 'GREAT'
          ? 700
          : j === 'COOL'
          ? 520
          : 400;
      const diffMult = difficulty === 'hard' ? 1.35 : 1.15;
      const comboMult = getComboMultiplier(nextCombo);
      const streakBonus = nextStreak > 1 ? Math.min(600, (nextStreak - 1) * 120) : 0;
      const nextScore = scoreRef.current + Math.round((basePts + streakBonus) * diffMult * comboMult);
      scoreRef.current = nextScore;
      setScore(nextScore);

      setJudgmentBanner((prev) => ({
        judgment: j,
        streak: nextStreak,
        nonce: (prev?.nonce ?? 0) + 1,
        expiresAtMs: nowMs + 540,
      }));

      // Combo Milestones: 20, 50, 100 (+ every 50) -> Applause + celebration
      if (
        nextCombo === 20 ||
        nextCombo === 50 ||
        (nextCombo >= 100 && nextCombo % 50 === 0)
      ) {
        audioEngineRef.current?.playApplause();
        const text =
          nextCombo >= 100
            ? `COMBO ${nextCombo} · HUYỀN THOẠI!`
            : nextCombo === 50
            ? 'COMBO 50 · SIÊU BÙNG NỔ!'
            : 'COMBO 20 · VỖ TAY!';
        setMilestoneBanner({ text, expiresAtMs: nowMs + 1250 });
      }
    },
    [difficulty]
  );

  const metaRef = useRef({ selectedSong, danceMode, difficulty, bpmRate, effectiveBpm });
  metaRef.current = { selectedSong, danceMode, difficulty, bpmRate, effectiveBpm };

  // Keep lint happy if state variables are read cleanly
  void score;
  void maxCombo;
  void perfectStreak;
  void counts;

  const finishSongRound = useCallback(() => {
    if (roundFinishedRef.current) return;
    roundFinishedRef.current = true;
    clearCountdownTimers();
    setStartCountdown(null);
    setConfirmExitAction(null);
    audioEngineRef.current?.stop();
    audioEngineRef.current?.playCelebrationFanfare();
    setBubbles([]);
    setPhrase4k(null);
    setBreakCountdown({ active: false, countdownNum: null });

    const c = countsRef.current;
    const finalScore = scoreRef.current;
    const finalMaxCombo = maxComboRef.current;
    const meta = metaRef.current;
    const totalNotes = c.PERFECT + c.GREAT + c.COOL + c.GOOD + c.BAD + c.MISS;
    const hitRate =
      totalNotes > 0
        ? (c.PERFECT * 1 + c.GREAT * 0.85 + c.COOL * 0.72 + c.GOOD * 0.6 + c.BAD * 0.25) /
          totalNotes
        : 0;
    const rank: 'S' | 'A' | 'B' | 'C' =
      hitRate >= 0.85 && c.MISS <= 3
        ? 'S'
        : hitRate >= 0.68
        ? 'A'
        : hitRate >= 0.45
        ? 'B'
        : 'C';

    // Balanced with Garden income (~600-1,400 xu/hour depending on progress & skill)
    // Require genuine play (hitRate >= 20% and at least 1 note) to prevent AFK farming
    const realMinutes = Math.max(
      0.75,
      meta.selectedSong.durationSec / Math.max(1, meta.bpmRate) / 60
    );
    const diffBonus = meta.difficulty === 'hard' ? 1.15 : 1.0;
    const isGenuinePlay = totalNotes > 0 && hitRate >= 0.2;
    const coinsFromScore = isGenuinePlay
      ? Math.round(realMinutes * 8 * hitRate * diffBonus)
      : 0;
    const milestoneBonus = !isGenuinePlay
      ? 0
      : finalMaxCombo >= 100
      ? 4
      : finalMaxCombo >= 50
      ? 2
      : finalMaxCombo >= 20
      ? 1
      : 0;
    const coinsFromCombo = isGenuinePlay
      ? Math.min(6, Math.floor(finalMaxCombo / 20)) + milestoneBonus
      : 0;
    const coinsFromRank = !isGenuinePlay
      ? 0
      : rank === 'S'
      ? 7
      : rank === 'A'
      ? 5
      : rank === 'B'
      ? 3
      : 1;
    const coinsEarned = isGenuinePlay
      ? Math.max(4, coinsFromScore + coinsFromCombo + coinsFromRank)
      : 0;

    // Coins are strictly awarded ONLY upon finishing the entire song!
    if (coinsEarned > 0) onEarnCoins(coinsEarned);

    setRoundResult({
      song: meta.selectedSong,
      mode: meta.danceMode,
      difficulty: meta.difficulty,
      score: finalScore,
      maxCombo: finalMaxCombo,
      perfectCount: c.PERFECT,
      greatCount: c.GREAT,
      coolCount: c.COOL,
      goodCount: c.GOOD,
      badCount: c.BAD,
      missCount: c.MISS,
      coinsFromScore,
      coinsFromCombo,
      coinsFromRank,
      coinsEarned,
      rank,
      bpmRate: meta.bpmRate,
      effectiveBpm: meta.effectiveBpm,
    });
    setRoundPhase('result');
  }, [onEarnCoins, clearCountdownTimers]);

  const make4KPhrase = useCallback(
    (startSec: number, bpm: number): Phrase4K => {
      const beatSec = 60 / bpm;
      const phraseNum = nextPhraseIdRef.current++;
      // 4K mode strictly runs in Normal difficulty, paced cleanly by BPM
      const arrowCount = 5 + (phraseNum % 2);
      const beatsPerBar = bpm >= 200 ? 8 : bpm <= 145 ? 4 : 6;
      const barDur = beatSec * beatsPerBar;
      return {
        id: phraseNum,
        startSec,
        beatSec: startSec + barDur * 0.75,
        endSec: startSec + barDur,
        arrows: buildRandomArrows(arrowCount),
        enteredCount: 0,
        completedBeat: false,
      };
    },
    []
  );

  const abortRoundToIdle = useCallback(() => {
    clearCountdownTimers();
    audioEngineRef.current?.stop();
    setConfirmExitAction(null);
    setStartCountdown(null);
    setRoundPhase('idle');
    setBubbles([]);
    setBubblePops([]);
    setPhrase4k(null);
    setJudgmentBanner(null);
    setMilestoneBanner(null);
    setBreakCountdown({ active: false, countdownNum: null });
    comboRef.current = 0;
    setCombo(0);
  }, [clearCountdownTimers]);

  const handleStartDance = useCallback(() => {
    const rec = downloadedMap[selectedSong.id];
    if (!rec) {
      setPickerOpen(true);
      return;
    }

    clearCountdownTimers();
    audioEngineRef.current?.stop();
    window.getSelection?.()?.removeAllRanges();
    heldPointersRef.current.clear();
    setConfirmExitAction(null);
    setPickerOpen(false);
    setRoundResult(null);

    roundFinishedRef.current = false;
    scoreRef.current = 0;
    comboRef.current = 0;
    maxComboRef.current = 0;
    perfectStreakRef.current = 0;
    countsRef.current = { PERFECT: 0, GREAT: 0, COOL: 0, GOOD: 0, BAD: 0, MISS: 0 };

    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setPerfectStreak(0);
    setCounts({ PERFECT: 0, GREAT: 0, COOL: 0, GOOD: 0, BAD: 0, MISS: 0 });
    setJudgmentBanner(null);
    setMilestoneBanner(null);
    setBreakCountdown({ active: false, countdownNum: null });
    lastCountdownBeepRef.current = null;
    breakTriggeredRef.current = false;
    setElapsedSec(0);
    setBubbles([]);
    setBubblePops([]);
    nextBubbleIdRef.current = 1;
    nextPairIdRef.current = 1;
    spawnBeatIndexRef.current = 0;
    halfBeatPendingRef.current = false;
    doublePairsSpawnedRef.current = 0;
    lastDoubleWaveIdxRef.current = -1;
    holdsInCurrentWaveRef.current = 0;
    lastHoldWaveIdxRef.current = -1;
    nextPhraseIdRef.current = 1;

    const beatDur = 60 / selectedSong.bpm;
    const beatOffset = selectedSong.beatOffsetSec ?? 0;
    const firstBubbleBeat = Math.max(1, Math.ceil((0.95 - beatOffset) / beatDur));
    nextSpawnAtSecRef.current = beatOffset + firstBubbleBeat * beatDur;

    if (danceMode === '4k') {
      const first4KBeat = Math.max(0, Math.ceil((0.45 - beatOffset) / beatDur));
      const firstPhrase = make4KPhrase(beatOffset + first4KBeat * beatDur, selectedSong.bpm);
      setPhrase4k(firstPhrase);
      setBeatBallPct(0);
    } else {
      setPhrase4k(null);
    }

    // 3-second preparation countdown (3 -> 2 -> 1 -> GO!) before starting audio & notes
    setRoundPhase('countdown');
    setStartCountdown(3);
    audioEngineRef.current?.playCountdownTick(false);

    const songSnap = selectedSong;
    const recSnap = rec;
    const rateSnap = bpmRate;
    const t2 = window.setTimeout(() => {
      setStartCountdown(2);
      audioEngineRef.current?.playCountdownTick(false);
    }, 950);
    const t1 = window.setTimeout(() => {
      setStartCountdown(1);
      audioEngineRef.current?.playCountdownTick(false);
    }, 1900);
    const tGo = window.setTimeout(() => {
      setStartCountdown('GO');
      audioEngineRef.current?.playCountdownTick(true);
      void audioEngineRef.current?.start(songSnap, recSnap, rateSnap);
      setRoundPhase('playing');
    }, 2850);
    const tHideGo = window.setTimeout(() => {
      setStartCountdown((prev) => (prev === 'GO' ? null : prev));
    }, 3450);

    countdownTimersRef.current = [t2, t1, tGo, tHideGo];
  }, [downloadedMap, selectedSong, danceMode, bpmRate, make4KPhrase, clearCountdownTimers]);

  // Fast original BPM-driven Bubble pacing: full 1-beat speed & half-beat bounce, strictly 1 active bubble at a time
  const songBeatDurSec = 60 / Math.max(120, selectedSong.bpm);
  const bubbleApproachWindowSec = Math.max(0.46, Math.min(0.68, 1.35 * songBeatDurSec));
  const bubbleCadenceBeats = 1.0;

  // Non-overlapping pixel-aware single bubble placement inside comfortable phone thumb reach
  const pickNonOverlappingPosition = useCallback(
    (extraObstacles: Array<{ xPct: number; yPct: number }> = []): { xPct: number; yPct: number } | null => {
      const rect = arenaRef.current?.getBoundingClientRect();
      const w = Math.max(320, rect?.width || 800);
      const h = Math.max(260, rect?.height || 420);
      const minSepPx = 136;

      const obstacles = [
        ...bubblesRef.current.map((b) => ({ xPct: b.xPct, yPct: b.yPct })),
        ...bubblePopsRef.current.map((p) => ({ xPct: p.xPct, yPct: p.yPct })),
        ...extraObstacles,
      ];

      const isClear = (cx: number, cy: number) =>
        obstacles.every((ob) => {
          const dx = ((cx - ob.xPct) / 100) * w;
          const dy = ((cy - ob.yPct) / 100) * h;
          return Math.hypot(dx, dy) >= minSepPx;
        });

      for (let attempt = 0; attempt < 36; attempt++) {
        const cx = 16 + Math.random() * 68;
        const cy = 28 + Math.random() * 44;
        if (isClear(cx, cy)) {
          return { xPct: cx, yPct: cy };
        }
      }

      for (let gx = 16; gx <= 84; gx += 17) {
        for (let gy = 28; gy <= 72; gy += 18) {
          const cx = gx + (Math.random() * 2 - 1);
          const cy = gy + (Math.random() * 2 - 1);
          if (isClear(cx, cy)) {
            return { xPct: cx, yPct: cy };
          }
        }
      }
      return null;
    },
    []
  );

  // Double pairs are strictly horizontal Left <-> Right at the exact same Y height for effortless 2-thumb taps!
  const pickPairPositions = useCallback((): [
    { xPct: number; yPct: number },
    { xPct: number; yPct: number }
  ] => {
    const sharedY = 44 + Math.random() * 18;
    const leftX = 18 + Math.random() * 10;
    const rightX = 100 - leftX;
    return [
      { xPct: leftX, yPct: sharedY },
      { xPct: rightX, yPct: sharedY },
    ];
  }, []);

  // Main High-Frequency Gameplay Loop
  useEffect(() => {
    if (roundPhase !== 'playing') return;

    let rafId = 0;
    const beatDur = 60 / selectedSong.bpm;

    const tick = () => {
      const engine = audioEngineRef.current;
      const t = engine?.getElapsedSec() ?? 0;
      const effectiveDuration = engine?.getDurationSec(selectedSong.durationSec) ?? selectedSong.durationSec;
      const nowMs = Date.now();
      setElapsedSec(t);

      // Clean up short-lived feedback text quickly (< 500ms)
      setBubblePops((prev) =>
        prev.some((p) => nowMs >= p.expiresAtMs)
          ? prev.filter((p) => nowMs < p.expiresAtMs)
          : prev
      );
      setJudgmentBanner((prev) =>
        prev && nowMs >= prev.expiresAtMs ? null : prev
      );
      setMilestoneBanner((prev) =>
        prev && nowMs >= prev.expiresAtMs ? null : prev
      );

      if (engine?.isRealAudioEnded() || t >= effectiveDuration) {
        finishSongRound();
        return;
      }

      // Check 6s Mid-Song Break window for >90s songs
      const inBreak =
        breakWindow !== null && t >= breakWindow.startSec && t < breakWindow.endSec;
      const nearingBreak =
        breakWindow !== null && t >= breakWindow.startSec - 1.6 && t < breakWindow.endSec;

      if (inBreak && breakWindow) {
        const rem = breakWindow.endSec - t;
        const countdownNum = rem <= 3.0 ? Math.max(1, Math.min(3, Math.ceil(rem))) : null;
        if (countdownNum !== null && lastCountdownBeepRef.current !== countdownNum) {
          lastCountdownBeepRef.current = countdownNum;
          audioEngineRef.current?.playCountdownTick(false);
        }
        if (!breakTriggeredRef.current) {
          breakTriggeredRef.current = true;
          const beatOffset = selectedSong.beatOffsetSec ?? 0;
          const resumeBeatIdx = Math.ceil((breakWindow.endSec + 0.65 - beatOffset) / beatDur);
          nextSpawnAtSecRef.current = beatOffset + resumeBeatIdx * beatDur;
          halfBeatPendingRef.current = false;
          setBubbles([]);
          setPhrase4k(null);
        }
        setBreakCountdown((prev) =>
          prev.active && prev.countdownNum === countdownNum
            ? prev
            : { active: true, countdownNum }
        );
      } else {
        if (breakTriggeredRef.current && breakWindow && t >= breakWindow.endSec) {
          breakTriggeredRef.current = false;
          audioEngineRef.current?.playCountdownTick(true);
          if (danceMode === '4k') {
            const beatOffset = selectedSong.beatOffsetSec ?? 0;
            const resumeBeatIdx = Math.ceil((t - beatOffset) / beatDur);
            setPhrase4k(make4KPhrase(beatOffset + resumeBeatIdx * beatDur, selectedSong.bpm));
          }
        }
        setBreakCountdown((prev) =>
          prev.active ? { active: false, countdownNum: null } : prev
        );
      }

      if (danceMode === 'bubble') {
        const activeBubblesNow = bubblesRef.current;
        const hasAnyBubbleOnScreen = activeBubblesNow.length > 0;

        // Strictly show at most 1 single bubble (or 1 horizontal Double pair) at a time,
        // while keeping the FULL fast 1-beat rhythm! The instant the current bubble is tapped/cleared,
        // the next bubble spawns immediately locked to the upcoming music beat.
        const lookAheadSec = t + bubbleApproachWindowSec;
        const readyToSpawnNext =
          !nearingBreak &&
          !hasAnyBubbleOnScreen &&
          nextSpawnAtSecRef.current <= lookAheadSec &&
          nextSpawnAtSecRef.current < effectiveDuration - 1.0;

        if (readyToSpawnNext) {
          const spawnIdx = spawnBeatIndexRef.current;
          // Wave cycle (~12 spawns per wave):
          // Normal: Wave 0 = Hold (max 1!), Wave 1 = Double (max 1!), Wave 2 = Pure Tap breather!, Wave 3 = Double (max 1!), repeat
          // Hard:   Even = Hold (max 2-3), Odd = Double
          const waveSize = 12;
          const waveIdx = spawnIdx < 3 ? 0 : Math.floor((spawnIdx - 3) / waveSize);
          const posInWave = spawnIdx < 3 ? spawnIdx : (spawnIdx - 3) % waveSize;
          if (lastHoldWaveIdxRef.current !== waveIdx) {
            lastHoldWaveIdxRef.current = waveIdx;
            holdsInCurrentWaveRef.current = 0;
          }

          const isHoldWave =
            difficulty === 'normal' ? waveIdx % 4 === 0 : waveIdx % 2 === 0;
          const isDoubleWave = waveIdx % 2 === 1;

          const roll = Math.random();
          let wantDouble = false;
          let wantHold = false;

          if (spawnIdx >= 3) {
            if (isDoubleWave) {
              if (difficulty === 'normal') {
                const canSpawnNormalDouble =
                  doublePairsSpawnedRef.current < 4 &&
                  lastDoubleWaveIdxRef.current !== waveIdx &&
                  posInWave >= 3;
                if (canSpawnNormalDouble && (roll < 0.34 || posInWave >= 8)) {
                  wantDouble = true;
                }
              } else {
                wantDouble = roll < 0.32;
              }
            } else if (isHoldWave) {
              if (difficulty === 'normal') {
                // Normal: max 1 Hold bubble per Hold wave, and skip every other hold wave
                const canSpawnNormalHold =
                  holdsInCurrentWaveRef.current < 1 && posInWave >= 4;
                if (canSpawnNormalHold && (roll < 0.35 || posInWave >= 8)) {
                  wantHold = true;
                }
              } else {
                if (holdsInCurrentWaveRef.current < 3 && posInWave >= 2 && roll < 0.28) {
                  wantHold = true;
                }
              }
            }
          }

          const introFactor =
            selectedSong.dropAtSec && nextSpawnAtSecRef.current < selectedSong.dropAtSec - 0.3
              ? 1.5
              : 1;

          if (halfBeatPendingRef.current) {
            wantDouble = false;
            wantHold = false;
          }

          // Snap targetSec forward on the beat grid only if remaining ring time would be impossibly tiny
          const minRingSec = Math.min(difficulty === 'hard' ? 0.26 : 0.31, beatDur * 0.88);
          let targetSec = nextSpawnAtSecRef.current;
          while (targetSec - t < minRingSec) {
            targetSec += beatDur * (halfBeatPendingRef.current ? 0.5 : 1);
          }
          const spawnSec = Math.max(0, t);

          if (wantDouble) {
            const pairPos = pickPairPositions();
            const pairId = nextPairIdRef.current++;
            const idA = nextBubbleIdRef.current++;
            const idB = nextBubbleIdRef.current++;
            spawnBeatIndexRef.current += 1;
            doublePairsSpawnedRef.current += 1;
            lastDoubleWaveIdxRef.current = waveIdx;

            // Give Double pairs a slightly clearer telegraph ring without slowing subsequent taps
            const doubleTargetSec = Math.max(targetSec, t + Math.min(0.46, beatDur * 1.15));
            const stepNum = ((pairId - 1) % 8) + 1;

            setBubbles([
              {
                id: idA,
                kind: 'double',
                doublePairId: pairId,
                pairSide: 'L',
                xPct: pairPos[0].xPct,
                yPct: pairPos[0].yPct,
                spawnSec,
                targetSec: doubleTargetSec,
                holdDurationSec: 0,
                holdingSinceSec: null,
                stepNum,
                hue: DOUBLE_BUBBLE_COLOR,
              },
              {
                id: idB,
                kind: 'double',
                doublePairId: pairId,
                pairSide: 'R',
                xPct: pairPos[1].xPct,
                yPct: pairPos[1].yPct,
                spawnSec,
                targetSec: doubleTargetSec,
                holdDurationSec: 0,
                holdingSinceSec: null,
                stepNum,
                hue: DOUBLE_BUBBLE_COLOR,
              },
            ]);
            nextSpawnAtSecRef.current = doubleTargetSec + beatDur * 1.5 * introFactor;
          } else {
            const pos = pickNonOverlappingPosition();
            if (pos) {
              const nextId = nextBubbleIdRef.current++;
              spawnBeatIndexRef.current += 1;
              const holdDurationSec = wantHold ? Math.max(0.48, Math.min(0.82, beatDur * 1.35)) : 0;
              if (wantHold) {
                holdsInCurrentWaveRef.current += 1;
              }

              setBubbles([
                {
                  id: nextId,
                  kind: wantHold ? 'hold' : 'tap',
                  xPct: pos.xPct,
                  yPct: pos.yPct,
                  spawnSec,
                  targetSec,
                  holdDurationSec,
                  holdingSinceSec: null,
                  stepNum: ((nextId - 1) % 8) + 1,
                  hue: wantHold
                    ? HOLD_BUBBLE_COLOR
                    : BUBBLE_COLORS[(nextId - 1) % BUBBLE_COLORS.length],
                },
              ]);

              if (wantHold) {
                nextSpawnAtSecRef.current = targetSec + holdDurationSec + Math.max(beatDur * 1.1, 0.36);
              } else if (halfBeatPendingRef.current) {
                halfBeatPendingRef.current = false;
                nextSpawnAtSecRef.current = targetSec + beatDur * 0.5;
              } else if (
                selectedSong.bpm <= 145 &&
                introFactor === 1 &&
                spawnIdx >= 4 &&
                spawnIdx % 4 === 1
              ) {
                halfBeatPendingRef.current = true;
                nextSpawnAtSecRef.current = targetSec + beatDur * 0.5;
              } else {
                nextSpawnAtSecRef.current = targetSec + beatDur * bubbleCadenceBeats * introFactor;
              }
            } else {
              nextSpawnAtSecRef.current = t + 0.08;
            }
          }
        }

        // Expire missed bubbles & auto-complete fully held hold-bubbles
        setBubbles((prev) => {
          let changed = false;
          const kept: ActiveBubble[] = [];
          const missedPairs = new Set<number>();

          for (const b of prev) {
            if (b.kind === 'hold' && b.holdingSinceSec !== null) {
              const heldDur = t - b.holdingSinceSec;
              if (heldDur >= b.holdDurationSec * 0.95) {
                changed = true;
                triggerBubbleHaptic([14, 16, 14]);
                registerJudgment('PERFECT', false);
                setBubblePops((pops) => [
                  ...pops.slice(-3),
                  {
                    id: b.id,
                    xPct: b.xPct,
                    yPct: b.yPct,
                    judgment: 'PERFECT',
                    color: '#BEF264',
                    sizePx: 84,
                    expiresAtMs: Date.now() + 380,
                  },
                ]);
                continue;
              }
              kept.push(b);
              continue;
            }

            const expireWindow = b.kind === 'hold' ? 0.44 : b.kind === 'double' ? 0.44 : 0.42;
            if (t > b.targetSec + expireWindow) {
              changed = true;
              if (b.kind === 'double' && b.doublePairId !== undefined) {
                if (!missedPairs.has(b.doublePairId)) {
                  missedPairs.add(b.doublePairId);
                  registerJudgment('MISS', false);
                }
              } else {
                registerJudgment('MISS', false);
              }
              setBubblePops((pops) => [
                ...pops.slice(-3),
                {
                  id: b.id,
                  xPct: b.xPct,
                  yPct: b.yPct,
                  judgment: 'MISS',
                  color: '#F87171',
                  sizePx: b.kind === 'hold' ? 76 : 62,
                  expiresAtMs: Date.now() + 360,
                },
              ]);
            } else {
              kept.push(b);
            }
          }
          return changed ? kept : prev;
        });
      } else if (!inBreak) {
        // 4K mode phrase progression
        setPhrase4k((prev) => {
          if (!prev) {
            if (nearingBreak) return null;
            return make4KPhrase(t, selectedSong.bpm);
          }
          const dur = prev.endSec - prev.startSec;
          const pct = Math.max(0, Math.min(100, ((t - prev.startSec) / dur) * 100));
          setBeatBallPct(pct);

          if (t >= prev.endSec) {
            if (!prev.completedBeat) {
              registerJudgment('MISS');
            }
            if (nearingBreak) return null;
            return make4KPhrase(prev.endSec, selectedSong.bpm);
          }
          return prev;
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    roundPhase,
    selectedSong.bpm,
    selectedSong.durationSec,
    selectedSong.dropAtSec,
    selectedSong.beatOffsetSec,
    danceMode,
    difficulty,
    breakWindow,
    bubbleApproachWindowSec,
    bubbleCadenceBeats,
    pickNonOverlappingPosition,
    pickPairPositions,
    finishSongRound,
    make4KPhrase,
    registerJudgment,
  ]);

  // Bubble Pointer Down (Silent SFX + subtle haptics + generous fair timing windows!)
  const handleBubblePointerDown = useCallback(
    (bubbleId: number, pointerType = 'touch') => {
      if (roundPhase !== 'playing' || danceMode !== 'bubble') return;
      const t = audioEngineRef.current?.getElapsedSec() ?? 0;
      const target = bubblesRef.current.find((b) => b.id === bubbleId);
      if (!target) return;

      if (target.kind === 'double' && target.doublePairId !== undefined) {
        const pairId = target.doublePairId;
        const partner = bubblesRef.current.find(
          (b) => b.doublePairId === pairId && b.id !== bubbleId
        );
        const nowMs = Date.now();
        const partnerReady = partner
          ? pointerType === 'touch'
            ? Boolean(partner.touchHeld) ||
              (partner.armedAtMs !== undefined && nowMs - partner.armedAtMs <= 280)
            : Boolean(partner.touchHeld) ||
              (partner.armedAtMs !== undefined && nowMs - partner.armedAtMs <= 420)
          : true;

        if (!partnerReady) {
          triggerBubbleHaptic(10);
          setBubbles((prev) =>
            prev.map((b) =>
              b.id === bubbleId ? { ...b, touchHeld: true, armedAtMs: nowMs } : b
            )
          );
          return;
        }

        const delta = Math.abs(t - target.targetSec);
        const judgment: DanceJudgment =
          delta <= 0.215 ? 'PERFECT' : delta <= 0.34 ? 'GOOD' : delta <= 0.44 ? 'BAD' : 'MISS';

        if (judgment === 'PERFECT') triggerBubbleHaptic([12, 16, 12]);
        else if (judgment === 'GOOD') triggerBubbleHaptic(10);

        setBubbles((prev) => prev.filter((b) => b.doublePairId !== pairId));
        setBubblePops((prev) => [
          ...prev.slice(-3),
          {
            id: bubbleId,
            xPct: target.xPct,
            yPct: target.yPct,
            judgment,
            color: '#FACC15',
            sizePx: 74,
            expiresAtMs: nowMs + 380,
          },
          ...(partner
            ? [
                {
                  id: partner.id,
                  xPct: partner.xPct,
                  yPct: partner.yPct,
                  judgment,
                  color: '#FACC15',
                  sizePx: 74,
                  expiresAtMs: nowMs + 380,
                },
              ]
            : []),
        ]);
        registerJudgment(judgment, false);
        return;
      }

      if (target.kind === 'hold') {
        const delta = Math.abs(t - target.targetSec);
        if (delta > 0.44) {
          setBubbles((prev) => prev.filter((b) => b.id !== bubbleId));
          setBubblePops((prev) => [
            ...prev.slice(-3),
            {
              id: bubbleId,
              xPct: target.xPct,
              yPct: target.yPct,
              judgment: 'BAD',
              color: '#FB923C',
              sizePx: 78,
              expiresAtMs: Date.now() + 360,
            },
          ]);
          registerJudgment('BAD', false);
          return;
        }
        triggerBubbleHaptic(10);
        setBubbles((prev) =>
          prev.map((b) => (b.id === bubbleId ? { ...b, holdingSinceSec: t } : b))
        );
        return;
      }

      // Tap Bubble: Generous Avatar Musik-style hit window for crisp full-score play
      const delta = Math.abs(t - target.targetSec);
      const judgment: DanceJudgment =
        delta <= 0.185 ? 'PERFECT' : delta <= 0.31 ? 'GOOD' : delta <= 0.42 ? 'BAD' : 'MISS';

      if (judgment === 'PERFECT') triggerBubbleHaptic(12);
      else if (judgment === 'GOOD') triggerBubbleHaptic(8);

      setBubbles((prev) => prev.filter((b) => b.id !== bubbleId));
      setBubblePops((prev) => [
        ...prev.slice(-3),
        {
          id: bubbleId,
          xPct: target.xPct,
          yPct: target.yPct,
          judgment,
          color: target.hue,
          sizePx: 66,
          expiresAtMs: Date.now() + 360,
        },
      ]);
      registerJudgment(judgment, false);
    },
    [roundPhase, danceMode, registerJudgment]
  );

  // Bubble Pointer Release (resolves Hold Bubble, or clears touchHeld on Double Bubble when finger lifts)
  const handleBubblePointerUp = useCallback(
    (bubbleId: number, pointerType = 'touch') => {
      if (roundPhase !== 'playing' || danceMode !== 'bubble') return;
      const target = bubblesRef.current.find((b) => b.id === bubbleId);
      if (!target) return;

      if (target.kind === 'double') {
        if (pointerType === 'touch') {
          setBubbles((prev) =>
            prev.map((b) => (b.id === bubbleId ? { ...b, touchHeld: false } : b))
          );
        }
        return;
      }

      if (target.kind !== 'hold' || target.holdingSinceSec === null) return;

      const t = audioEngineRef.current?.getElapsedSec() ?? 0;
      const ratio = (t - target.holdingSinceSec) / Math.max(0.2, target.holdDurationSec);
      const judgment: DanceJudgment =
        ratio >= 0.68 ? 'PERFECT' : ratio >= 0.42 ? 'GOOD' : 'BAD';

      if (judgment === 'PERFECT') triggerBubbleHaptic([12, 16, 12]);

      setBubbles((prev) => prev.filter((b) => b.id !== bubbleId));
      setBubblePops((prev) => [
        ...prev.slice(-3),
        {
          id: bubbleId,
          xPct: target.xPct,
          yPct: target.yPct,
          judgment,
          color: judgment === 'BAD' ? '#FB923C' : '#BEF264',
          sizePx: 82,
          expiresAtMs: Date.now() + 380,
        },
      ]);
      registerJudgment(judgment, false);
    },
    [roundPhase, danceMode, registerJudgment]
  );

  // 4K Arrow Input
  const handleInput4KArrow = useCallback(
    (dir: ArrowDir) => {
      if (roundPhase !== 'playing' || danceMode !== '4k') return;
      setPhrase4k((prev) => {
        if (!prev || prev.completedBeat || prev.enteredCount >= prev.arrows.length) return prev;
        if (dir === prev.arrows[prev.enteredCount]) {
          audioEngineRef.current?.playSfx('arrow');
          return { ...prev, enteredCount: prev.enteredCount + 1 };
        }
        audioEngineRef.current?.playSfx('wrong');
        return { ...prev, enteredCount: 0 };
      });
    },
    [roundPhase, danceMode]
  );

  // 4K Beat / Space Trigger
  const handleTrigger4KBeat = useCallback(() => {
    if (roundPhase !== 'playing' || danceMode !== '4k') return;
    const t = audioEngineRef.current?.getElapsedSec() ?? 0;
    setPhrase4k((prev) => {
      if (!prev || prev.completedBeat) return prev;
      if (prev.enteredCount < prev.arrows.length) {
        audioEngineRef.current?.playSfx('wrong');
        return prev;
      }
      const delta = Math.abs(t - prev.beatSec);
      const j: DanceJudgment =
        delta <= 0.14
          ? 'PERFECT'
          : delta <= 0.215
          ? 'GREAT'
          : delta <= 0.285
          ? 'COOL'
          : delta <= 0.36
          ? 'GOOD'
          : delta <= 0.46
          ? 'BAD'
          : 'MISS';
      registerJudgment(j);
      return { ...prev, completedBeat: true };
    });
  }, [roundPhase, danceMode, registerJudgment]);

  // Keyboard Controls
  useEffect(() => {
    if (roundPhase !== 'playing') return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (danceMode === '4k') {
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
          e.preventDefault();
          handleInput4KArrow('L');
        } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
          e.preventDefault();
          handleInput4KArrow('D');
        } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
          e.preventDefault();
          handleInput4KArrow('U');
        } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
          e.preventDefault();
          handleInput4KArrow('R');
        } else if (e.code === 'Space' || e.code === 'Enter') {
          e.preventDefault();
          handleTrigger4KBeat();
        }
      } else if (danceMode === 'bubble') {
        if ((e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyK') && bubblesRef.current.length > 0) {
          e.preventDefault();
          const earliest = bubblesRef.current.reduce((a, b) =>
            a.targetSec <= b.targetSec ? a : b
          );
          if (earliest.kind === 'double' && earliest.doublePairId !== undefined) {
            const pair = bubblesRef.current.filter(
              (b) => b.doublePairId === earliest.doublePairId
            );
            const targetHalf =
              e.code === 'KeyK' && pair[1] ? pair[1] : pair[0] || earliest;
            handleBubblePointerDown(targetHalf.id, 'mouse');
          } else {
            handleBubblePointerDown(earliest.id, 'mouse');
          }
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (danceMode === 'bubble' && (e.code === 'Space' || e.code === 'KeyJ' || e.code === 'KeyK')) {
        const held = bubblesRef.current.find((b) => b.kind === 'hold' && b.holdingSinceSec !== null);
        if (held) handleBubblePointerUp(held.id, 'mouse');
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [
    roundPhase,
    danceMode,
    handleInput4KArrow,
    handleTrigger4KBeat,
    handleBubblePointerDown,
    handleBubblePointerUp,
  ]);

  const handleDownloadSong = async (song: DanceSong) => {
    if (downloadPct[song.id] !== undefined) return;
    setDownloadErr(null);
    setDownloadPct((prev) => ({ ...prev, [song.id]: 5 }));
    try {
      const record = await downloadDanceSongPack(song, (pct) => {
        setDownloadPct((prev) => ({ ...prev, [song.id]: pct }));
      });
      setDownloadedMap((prev) => ({ ...prev, [song.id]: record }));
      onSelectSongId(song.id);
    } catch (err) {
      setDownloadErr(err instanceof Error ? err.message : 'Tải bài hát thất bại.');
    } finally {
      setDownloadPct((prev) => {
        const next = { ...prev };
        delete next[song.id];
        return next;
      });
    }
  };

  const handleRemoveCachedSong = async (songId: string) => {
    await deleteDownloadedSong(songId);
    setDownloadedMap((prev) => {
      const next = { ...prev };
      delete next[songId];
      return next;
    });
  };

  const songProgressPct = Math.min(
    100,
    Math.round((elapsedSec / Math.max(1, selectedSong.durationSec)) * 100)
  );
  const currentModeObj =
    DANCE_MODE_OPTIONS.find((m) => m.id === danceMode) || DANCE_MODE_OPTIONS[0];
  const currentDiffObj =
    danceMode === '4k'
      ? DANCE_DIFFICULTY_OPTIONS[0]
      : DANCE_DIFFICULTY_OPTIONS.find((d) => d.id === difficulty) || DANCE_DIFFICULTY_OPTIONS[0];
  const comboMult = getComboMultiplier(combo);
  const arrowsCompleted =
    phrase4k !== null && phrase4k.enteredCount >= phrase4k.arrows.length;

  // Block mobile long-press cursor/callout/selection and double-tap/pinch zoom while actively dancing
  const isTouchLockedPhase = roundPhase === 'playing' || roundPhase === 'countdown';
  useEffect(() => {
    const pointers = heldPointersRef.current;
    if (!isTouchLockedPhase) {
      pointers.clear();
      return;
    }

    const blockTouch = (e: TouchEvent) => {
      if (e.cancelable) e.preventDefault();
      if (e.type === 'touchstart') {
        window.getSelection?.()?.removeAllRanges();
      }
    };
    const blockEvent = (e: Event) => {
      if (e.cancelable) e.preventDefault();
    };

    const arenaEl = arenaRef.current;
    const bottomEl = danceMode === '4k' ? bottomBarRef.current : null;
    if (arenaEl) {
      arenaEl.addEventListener('touchstart', blockTouch, { passive: false });
      arenaEl.addEventListener('touchmove', blockTouch, { passive: false });
    }
    if (bottomEl) {
      bottomEl.addEventListener('touchstart', blockTouch, { passive: false });
      bottomEl.addEventListener('touchmove', blockTouch, { passive: false });
    }

    document.addEventListener('gesturestart', blockEvent, { passive: false });
    document.addEventListener('gesturechange', blockEvent, { passive: false });
    document.addEventListener('gestureend', blockEvent, { passive: false });
    document.addEventListener('contextmenu', blockEvent, { passive: false });
    document.addEventListener('selectstart', blockEvent, { passive: false });
    document.addEventListener('dblclick', blockEvent, { passive: false });

    return () => {
      pointers.clear();
      if (arenaEl) {
        arenaEl.removeEventListener('touchstart', blockTouch);
        arenaEl.removeEventListener('touchmove', blockTouch);
      }
      if (bottomEl) {
        bottomEl.removeEventListener('touchstart', blockTouch);
        bottomEl.removeEventListener('touchmove', blockTouch);
      }
      document.removeEventListener('gesturestart', blockEvent);
      document.removeEventListener('gesturechange', blockEvent);
      document.removeEventListener('gestureend', blockEvent);
      document.removeEventListener('contextmenu', blockEvent);
      document.removeEventListener('selectstart', blockEvent);
      document.removeEventListener('dblclick', blockEvent);
    };
  }, [isTouchLockedPhase, danceMode]);

  return (
    <div
      onContextMenu={(e) => {
        if (roundPhase !== 'idle') e.preventDefault();
      }}
      onDragStart={(e) => e.preventDefault()}
      className={`pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4 ${
        roundPhase !== 'idle' ? 'dance-touch-lock select-none' : ''
      }`}
    >
      {/* TOP BAR */}
      <div className="flex items-start justify-between gap-2">
        {roundPhase === 'idle' ? (
          <div className="pointer-events-auto flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                audioEngineRef.current?.stop();
                onExitDanceRoom();
              }}
              className="flex h-10 items-center gap-1.5 rounded-xl border-2 border-[#16659C] bg-[#2186D4] px-3 text-xs font-extrabold text-white shadow-md transition-transform hover:scale-105 active:scale-95"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Rời phòng</span>
            </button>

            <div className="flex items-center gap-2 rounded-xl border border-[#84C8FA]/60 bg-[#EBF6FF]/92 px-3 py-2 text-xs text-[#153E6B] shadow-md backdrop-blur-md">
              <Disc3
                className="h-4 w-4 shrink-0"
                style={{ color: selectedSong.accentColor }}
              />
              <span className="max-w-[140px] truncate font-extrabold sm:max-w-none">
                {selectedSong.title}
              </span>
              <span className="text-[#6992BA]" aria-hidden="true">
                ·
              </span>
              <span className="tabular-nums font-extrabold text-[#1673BA]">
                {effectiveBpm} BPM
              </span>
              <span className="hidden text-[#6992BA] sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden font-bold text-[#1D4ED8] sm:inline">
                {currentModeObj.label}
              </span>
              <span className="hidden text-[#6992BA] sm:inline" aria-hidden="true">
                ·
              </span>
              <span className="hidden font-bold text-[#0F766E] sm:inline">
                {currentDiffObj.label}
              </span>
            </div>
          </div>
        ) : (
          /* ACTIVE SONG SCORE & PROGRESS (No heavy backdrop-blur during active WebGL play for 60fps!) */
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-[#84C8FA]/60 bg-[#0B2240]/90 px-3.5 py-2 text-white shadow-lg">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#BAE6FD]">
                <span className="max-w-[130px] truncate text-white">{selectedSong.title}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-[#FDE047]">
                  {effectiveBpm} BPM{bpmRate > 1 ? ` ↑` : ''}
                </span>
              </div>
              <div className="mt-1 h-1.5 w-36 overflow-hidden rounded-full bg-white/15 sm:w-44">
                <div
                  className="h-full rounded-full transition-all duration-150"
                  style={{
                    width: `${songProgressPct}%`,
                    backgroundColor: '#38BDF8',
                  }}
                />
              </div>
            </div>

            <div className="h-7 w-px bg-white/20" />

            <div className="text-right">
              <div className="text-[9.5px] font-bold text-[#BAE6FD]">
                ĐIỂM {comboMult > 1 ? `· x${comboMult}` : ''}
              </div>
              <div className="font-mono text-base font-extrabold tabular-nums leading-none text-[#FDE047]">
                {score.toLocaleString('vi-VN')}
              </div>
            </div>

            {combo >= 2 && (
              <div className="pl-1 text-right">
                <div className="text-[9.5px] font-bold text-[#BAE6FD]">COMBO</div>
                <div
                  className="font-mono text-base font-extrabold tabular-nums leading-none"
                  style={{ color: getComboTierColor(combo).main }}
                >
                  x{combo}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Top-Right Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex h-10 items-center gap-1.5 rounded-xl border border-[#84C8FA]/60 bg-[#0B2240]/88 px-2.5 text-xs font-extrabold text-white">
            <Coins className="h-3.5 w-3.5 text-[#FACC15]" />
            <span className="tabular-nums">{coins}</span>
          </div>

          <button
            type="button"
            aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
            onClick={onToggleSound}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#84C8FA]/60 bg-[#0B2240]/88 text-white hover:bg-[#194070]"
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-rose-300" />}
          </button>

          {roundPhase === 'playing' && (
            <button
              type="button"
              aria-label="Tạm dừng"
              onClick={() => {
                audioEngineRef.current?.pause();
                setConfirmExitAction(null);
                setRoundPhase('paused');
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#84C8FA]/60 bg-[#0B2240]/88 text-white hover:bg-[#194070]"
            >
              <Pause className="h-4 w-4" />
            </button>
          )}

          {roundPhase === 'countdown' && (
            <button
              type="button"
              aria-label="Hủy chuẩn bị"
              onClick={abortRoundToIdle}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#84C8FA]/60 bg-[#0B2240]/88 text-white hover:bg-[#194070]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* CENTER PLAYABLE ARENA */}
      <div
        ref={arenaRef}
        className={`relative flex-1 ${isTouchLockedPhase ? 'dance-playfield-lock' : ''}`}
      >
        {/* Transparent playfield catch layer so rapid taps between/after bubbles never trigger browser zoom */}
        {isTouchLockedPhase && (
          <div
            aria-hidden="true"
            onPointerDown={(e) => e.preventDefault()}
            onContextMenu={(e) => e.preventDefault()}
            className="dance-playfield-lock pointer-events-auto absolute inset-0 touch-none"
          />
        )}
        {/* 3-Second Start Countdown Overlay (3 -> 2 -> 1 -> GO!) */}
        {(roundPhase === 'countdown' || startCountdown === 'GO') && startCountdown !== null && (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center">
            <div
              key={`cd-${startCountdown}`}
              className="animate-dance-countdown text-center"
            >
              <div
                className={`font-black tracking-tight drop-shadow-[0_6px_24px_rgba(6,18,38,0.92)] ${
                  startCountdown === 'GO'
                    ? 'text-7xl text-[#4ADE80] sm:text-8xl'
                    : 'text-8xl text-[#FDE047] sm:text-9xl'
                }`}
                style={{
                  WebkitTextStroke: startCountdown === 'GO' ? '3px #14532D' : '3px #78350F',
                }}
              >
                {startCountdown === 'GO' ? 'GO!' : startCountdown}
              </div>
              {startCountdown !== 'GO' && (
                <div className="mt-2 inline-block rounded-full border border-[#7DD3FC]/70 bg-[#0B2240]/90 px-4 py-1 text-xs font-extrabold text-[#E0F2FE] shadow-lg">
                  Chuẩn bị nhảy · {selectedSong.title}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Audition VTC-Style Judgment Text & Persistent Combo Counter (>= 2) */}
        {roundPhase === 'playing' && (judgmentBanner || combo >= 2) && (
          <div className="pointer-events-none absolute left-1/2 top-2 z-10 flex -translate-x-1/2 flex-col items-center text-center">
            {judgmentBanner && (
              <div
                key={`jdg-${judgmentBanner.nonce}`}
                className="animate-dance-pop text-2xl font-black tracking-wide sm:text-4xl"
                style={{
                  color: judgmentColor(judgmentBanner.judgment),
                  textShadow: `0 2px 0 rgba(8,20,40,0.95), 0 0 18px ${judgmentColor(judgmentBanner.judgment)}`,
                }}
              >
                {judgmentBanner.judgment}
                {judgmentBanner.judgment === 'PERFECT' && judgmentBanner.streak > 1
                  ? ` x${judgmentBanner.streak}`
                  : ''}
              </div>
            )}

            {combo >= 2 && (
              <div
                key={`cmb-${combo}`}
                className="animate-dance-combo mt-0.5 flex items-baseline gap-1.5"
                style={{
                  color: getComboTierColor(combo).main,
                  textShadow: `0 2px 0 rgba(8,20,40,0.95), 0 0 16px ${getComboTierColor(combo).glow}`,
                }}
              >
                <span className="font-mono text-2xl font-black tabular-nums leading-none sm:text-3xl">
                  {combo}
                </span>
                <span className="text-xs font-black tracking-[0.18em] sm:text-sm">COMBO</span>
              </div>
            )}
          </div>
        )}

        {/* Combo 20 / 50 / 100 Milestone Celebration Banner */}
        {roundPhase === 'playing' && milestoneBanner && (
          <div className="animate-dance-pop pointer-events-none absolute left-1/2 top-20 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#FDE047] bg-[#0B2240]/92 px-4 py-1 text-xs font-black text-[#FDE047] shadow-[0_0_18px_rgba(250,204,21,0.55)]">
            {milestoneBanner.text}
          </div>
        )}

        {/* 6-Second Mid-Song Break & 3-2-1 Countdown (>90s songs) */}
        {roundPhase === 'playing' && breakCountdown.active && (
          <div className="pointer-events-none absolute left-1/2 top-1/3 z-20 -translate-x-1/2 -translate-y-1/2 text-center">
            {breakCountdown.countdownNum !== null ? (
              <div className="text-6xl font-black text-[#FDE047] drop-shadow-[0_4px_16px_rgba(15,43,78,0.9)]">
                {breakCountdown.countdownNum}
              </div>
            ) : (
              <div className="rounded-2xl border border-[#7DD3FC]/60 bg-[#0B2240]/92 px-5 py-2.5 text-sm font-extrabold text-[#E0F2FE] shadow-xl">
                Đoạn nghỉ giữa bài · Chuẩn bị nhảy tiếp
              </div>
            )}
          </div>
        )}

        {/* BUBBLE MODE ARENA: High-contrast scrim + Tap / Oversized Violet Hold / Horizontal Gold Double */}
        {roundPhase === 'playing' && danceMode === 'bubble' && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {/* Soft dark playfield scrim so bubbles pop instantaneously over ALL 3 bright stage themes (zero backdrop-blur for 2GB RAM speed) */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 50%, rgba(4, 10, 26, 0.38) 0%, rgba(4, 10, 26, 0.62) 100%)',
              }}
              aria-hidden="true"
            />

            {/* Crisp horizontal connector line between Left-Right Double Bubble pairs */}
            <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
              {Array.from(
                bubbles.reduce((acc, b) => {
                  if (b.kind === 'double' && b.doublePairId !== undefined) {
                    const list = acc.get(b.doublePairId) || [];
                    list.push(b);
                    acc.set(b.doublePairId, list);
                  }
                  return acc;
                }, new Map<number, ActiveBubble[]>())
              ).map(([pairId, pair]) => {
                if (pair.length < 2) return null;
                const anyHeld = Boolean(pair[0].touchHeld || pair[1].touchHeld);
                return (
                  <g key={`tether-${pairId}`}>
                    <line
                      x1={`${pair[0].xPct}%`}
                      y1={`${pair[0].yPct}%`}
                      x2={`${pair[1].xPct}%`}
                      y2={`${pair[1].yPct}%`}
                      stroke="rgba(4, 10, 26, 0.85)"
                      strokeWidth={anyHeld ? '11' : '9'}
                      strokeLinecap="round"
                    />
                    <line
                      x1={`${pair[0].xPct}%`}
                      y1={`${pair[0].yPct}%`}
                      x2={`${pair[1].xPct}%`}
                      y2={`${pair[1].yPct}%`}
                      stroke={anyHeld ? '#FEF08A' : '#FACC15'}
                      strokeWidth={anyHeld ? '6' : '4.5'}
                      strokeDasharray="10 6"
                      strokeLinecap="round"
                    />
                  </g>
                );
              })}
            </svg>

            {bubbles.map((b) => {
              const totalWin = Math.max(0.35, b.targetSec - b.spawnSec);
              const progress = (elapsedSec - b.spawnSec) / totalWin;
              const isHold = b.kind === 'hold';
              const isDouble = b.kind === 'double';
              const isHolding = isHold && b.holdingSinceSec !== null;
              const holdPct = isHolding
                ? Math.min(1, (elapsedSec - b.holdingSinceSec!) / Math.max(0.2, b.holdDurationSec))
                : 0;

              // Generous oversized bubbles & touch hitboxes for effortless iPad/mobile tapping
              const hitSizePx = isHold ? 138 : isDouble ? 126 : 118;
              const coreSizePx = isHold ? 96 : isDouble ? 86 : 82;
              const ringScale = isHolding
                ? 1.05
                : Math.max(0.92, 2.25 - progress * 1.25);
              const readyGlow = progress >= 0.78 && progress <= 1.24;

              const ringBorderColor = isDouble
                ? b.touchHeld
                  ? '#FEF08A'
                  : '#FACC15'
                : isHold
                ? '#BEF264'
                : readyGlow
                ? '#FEF08A'
                : '#FFFFFF';

              const circumference = 2 * Math.PI * 41;
              const dashOffset = circumference * (1 - holdPct);

              return (
                <button
                  key={b.id}
                  type="button"
                  draggable={false}
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  onPointerDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    heldPointersRef.current.set(e.pointerId, b.id);
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // Ignore capture errors on synthetic pointers
                    }
                    handleBubblePointerDown(b.id, e.pointerType || 'touch');
                  }}
                  onPointerUp={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (heldPointersRef.current.get(e.pointerId) !== b.id) return;
                    heldPointersRef.current.delete(e.pointerId);
                    handleBubblePointerUp(b.id, e.pointerType || 'touch');
                  }}
                  onPointerCancel={(e) => {
                    e.stopPropagation();
                    if (heldPointersRef.current.get(e.pointerId) !== b.id) return;
                    heldPointersRef.current.delete(e.pointerId);
                    handleBubblePointerUp(b.id, e.pointerType || 'touch');
                  }}
                  onLostPointerCapture={(e) => {
                    if (heldPointersRef.current.get(e.pointerId) !== b.id) return;
                    heldPointersRef.current.delete(e.pointerId);
                    handleBubblePointerUp(b.id, e.pointerType || 'touch');
                  }}
                  style={{
                    left: `${b.xPct}%`,
                    top: `${b.yPct}%`,
                    width: `${hitSizePx}px`,
                    height: `${hitSizePx}px`,
                    transform: 'translate(-50%, -50%)',
                    touchAction: 'none',
                    WebkitUserSelect: 'none',
                    WebkitTouchCallout: 'none',
                  }}
                  className="pointer-events-auto absolute flex select-none touch-none items-center justify-center rounded-full focus-visible:outline-none active:scale-95"
                  aria-label={
                    isDouble
                      ? `Chạm 2 ngón cùng lúc bong bóng đôi ${b.pairSide === 'L' ? 'bên trái' : 'bên phải'}`
                      : isHold
                      ? `Nhấn giữ bong bóng ${b.stepNum}`
                      : `Chạm bong bóng ${b.stepNum}`
                  }
                >
                  {/* Distinct outer dashed halo for Hold & Double */}
                  {(isHold || isDouble) && !isHolding && (
                    <span
                      className="pointer-events-none absolute rounded-full border-[2.5px] border-dashed"
                      style={{
                        width: `${coreSizePx + 10}px`,
                        height: `${coreSizePx + 10}px`,
                        borderColor: isDouble ? '#FDE047' : '#E879F9',
                        transform: `scale(${(ringScale * 1.06).toFixed(3)})`,
                        opacity: 0.9,
                      }}
                    />
                  )}

                  {/* Shrinking approach ring matched accurately to each core diameter */}
                  <span
                    className={`pointer-events-none absolute rounded-full ${
                      isDouble || isHold
                        ? 'border-[4.5px]'
                        : readyGlow
                        ? 'border-[4px]'
                        : 'border-[3.5px]'
                    }`}
                    style={{
                      width: `${coreSizePx}px`,
                      height: `${coreSizePx}px`,
                      borderColor: ringBorderColor,
                      boxShadow: isDouble
                        ? '0 0 18px rgba(250, 204, 21, 0.95), inset 0 0 0 2px rgba(4,10,26,0.65)'
                        : isHold
                        ? '0 0 18px rgba(190, 242, 100, 0.92), inset 0 0 0 2px rgba(4,10,26,0.65)'
                        : readyGlow
                        ? '0 0 16px rgba(254, 240, 138, 0.95), 0 0 0 2px rgba(4,10,26,0.7)'
                        : `0 0 12px ${b.hue}, 0 0 0 2px rgba(4,10,26,0.7)`,
                      transform: `scale(${ringScale.toFixed(3)})`,
                      opacity: progress < 0 ? 0 : Math.min(1, 0.52 + progress * 0.48),
                    }}
                  />

                  {/* Oversized Hold progress SVG ring */}
                  {isHold && (
                    <svg
                      viewBox="0 0 92 92"
                      className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="46"
                        cy="46"
                        r="41"
                        fill="none"
                        stroke="rgba(4,10,26,0.78)"
                        strokeWidth="10"
                      />
                      <circle
                        cx="46"
                        cy="46"
                        r="41"
                        fill="none"
                        stroke="rgba(232,121,249,0.4)"
                        strokeWidth="6.5"
                      />
                      <circle
                        cx="46"
                        cy="46"
                        r="41"
                        fill="none"
                        stroke="#BEF264"
                        strokeWidth="6.5"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                      />
                    </svg>
                  )}

                  {/* High-contrast inner touch core with dark bezel halo */}
                  <span
                    className={`flex flex-col items-center justify-center rounded-full text-white transition-transform duration-75 ${
                      isDouble
                        ? 'border-[3.5px] border-[#FEF08A]'
                        : isHold
                        ? `border-[3.5px] ${isHolding ? 'scale-105 border-[#BEF264]' : 'border-[#F5D0FE]'}`
                        : `border-[3px] ${readyGlow ? 'border-[#FEF08A]' : 'border-white'}`
                    }`}
                    style={{
                      width: `${coreSizePx}px`,
                      height: `${coreSizePx}px`,
                      background: isDouble
                        ? 'radial-gradient(circle at 32% 24%, #FEF9C3 0%, #FACC15 48%, #EA580C 100%)'
                        : isHold
                        ? 'radial-gradient(circle at 30% 24%, #F0ABFC 0%, #9333EA 52%, #581C87 100%)'
                        : `radial-gradient(circle at 32% 26%, rgba(255,255,255,0.48) 0%, ${b.hue} 58%, rgba(12,10,24,0.88) 160%)`,
                      boxShadow: isDouble
                        ? '0 0 0 4px rgba(4,10,26,0.9), 0 8px 22px rgba(234,88,12,0.55)'
                        : isHold
                        ? '0 0 0 4px rgba(4,10,26,0.9), 0 8px 24px rgba(147,51,234,0.68)'
                        : `0 0 0 4px rgba(4,10,26,0.88), 0 8px 20px rgba(0,0,0,0.6)`,
                    }}
                  >
                    {isDouble ? (
                      <>
                        <span className="text-[16px] font-black leading-none tracking-tight text-[#451A03] drop-shadow-[0_1px_0_rgba(255,255,255,0.75)]">
                          {b.touchHeld ? 'OK ✓' : 'ĐÔI'}
                        </span>
                        <span className="mt-0.5 rounded bg-[#451A03] px-1.5 py-0.5 text-[10px] font-black leading-none text-[#FEF08A]">
                          {b.pairSide === 'L' ? 'TRÁI' : 'PHẢI'}
                        </span>
                      </>
                    ) : isHold ? (
                      <>
                        <span className="text-[16px] font-black leading-none tracking-wide text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
                          {isHolding ? `${Math.round(holdPct * 100)}%` : 'GIỮ'}
                        </span>
                        <span className="mt-0.5 rounded-full bg-[#BEF264] px-2 py-0.5 text-[9.5px] font-black leading-none text-[#1A2E05]">
                          {isHolding ? 'ĐANG GIỮ' : 'NHẤN GIỮ'}
                        </span>
                      </>
                    ) : (
                      <span className="text-[28px] font-black leading-none drop-shadow-[0_2px_4px_rgba(0,0,0,0.7)]">
                        {b.stepNum}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}

            {/* Juicy expanding burst rings + judgment text on pop */}
            {bubblePops.map((p) => (
              <div key={`pop-${p.id}`} className="pointer-events-none">
                {p.judgment !== 'MISS' && (
                  <span
                    style={{
                      left: `${p.xPct}%`,
                      top: `${p.yPct}%`,
                      width: `${p.sizePx ?? 64}px`,
                      height: `${p.sizePx ?? 64}px`,
                      borderColor: p.color,
                      boxShadow: `0 0 18px ${p.color}`,
                    }}
                    className="animate-dance-burst pointer-events-none absolute rounded-full border-[5px]"
                  />
                )}
                <div
                  style={{
                    left: `${p.xPct}%`,
                    top: `${p.yPct}%`,
                    color: judgmentColor(p.judgment),
                    textShadow: '0 2px 8px rgba(0,0,0,0.95), 0 0 2px rgba(0,0,0,1)',
                  }}
                  className="animate-dance-float pointer-events-none absolute text-base font-black tracking-wide"
                >
                  {p.judgment}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* 4K MODE CENTER GROOVE BAR */}
        {roundPhase === 'playing' && danceMode === '4k' && phrase4k && !breakCountdown.active && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-col items-center px-3">
            <div className="w-full max-w-[460px] rounded-2xl border border-[#7DD3FC]/55 bg-[#0B2240]/90 px-3.5 py-2.5 shadow-xl">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-[#BAE6FD]">
                <span>Thanh nhịp Beat</span>
                <span className={arrowsCompleted ? 'text-[#FDE047]' : 'text-white/75'}>
                  {arrowsCompleted ? 'Bấm SPACE / BEAT đúng vạch vàng!' : 'Gõ đủ chuỗi mũi tên'}
                </span>
              </div>

              <div className="relative h-5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="absolute inset-y-0 rounded-full bg-[#38BDF8]/40"
                  style={{ left: '65%', width: '20%' }}
                />
                <div
                  className="absolute inset-y-0 w-3 -translate-x-1/2 bg-[#FDE047]/95 shadow-[0_0_12px_#FDE047]"
                  style={{ left: '75%' }}
                />
                <div
                  className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_10px_#FFFFFF]"
                  style={{
                    left: `${beatBallPct.toFixed(1)}%`,
                    backgroundColor: arrowsCompleted ? '#FACC15' : '#38BDF8',
                  }}
                />
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
                {phrase4k.arrows.map((dir, idx) => {
                  const done = idx < phrase4k.enteredCount;
                  const active = idx === phrase4k.enteredCount && !phrase4k.completedBeat;
                  const st = ARROW_STYLES[dir];
                  return (
                    <div
                      key={`${phrase4k.id}-${idx}`}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 text-white transition-transform duration-100 ${
                        done
                          ? 'scale-95 border-[#FDE047] bg-[#F59E0B] shadow-[0_0_10px_rgba(250,204,21,0.7)]'
                          : active
                          ? 'scale-110 border-white shadow-[0_0_12px_rgba(255,255,255,0.65)]'
                          : 'opacity-85'
                      }`}
                      style={
                        done
                          ? undefined
                          : { backgroundColor: st.bg, borderColor: active ? '#FFFFFF' : st.border }
                      }
                    >
                      {renderArrowGlyph(dir, 'h-5 w-5')}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM BAR */}
      <div ref={bottomBarRef} className="flex items-end justify-between gap-2 pb-1">
        {roundPhase === 'playing' && danceMode === '4k' ? (
          <div className="dance-playfield-lock pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-[#7DD3FC]/55 bg-[#0B2240]/90 p-2 shadow-lg">
            {ARROW_DIRS.map((dir) => (
              <button
                key={dir}
                type="button"
                draggable={false}
                aria-label={ARROW_STYLES[dir].label}
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleInput4KArrow(dir);
                }}
                className="flex h-12 w-12 select-none touch-none items-center justify-center rounded-xl border-2 text-white shadow-md active:scale-90"
                style={{
                  backgroundColor: ARROW_STYLES[dir].bg,
                  borderColor: ARROW_STYLES[dir].border,
                  touchAction: 'none',
                  WebkitUserSelect: 'none',
                  WebkitTouchCallout: 'none',
                }}
              >
                {renderArrowGlyph(dir, 'h-6 w-6')}
              </button>
            ))}
          </div>
        ) : (
          <div />
        )}

        {/* Center Start CTA when Idle */}
        {roundPhase === 'idle' && (
          <div className="pointer-events-auto">
            <button
              type="button"
              onClick={handleStartDance}
              className="flex h-11 items-center gap-2 rounded-2xl border-b-4 border-[#16659C] bg-gradient-to-r from-[#2186D4] to-[#0EA5E9] px-5 text-sm font-black text-white shadow-lg transition-transform hover:scale-105 active:scale-95"
            >
              {selectedIsDownloaded ? (
                <>
                  <Play className="h-4 w-4 fill-white" />
                  <span>Bắt đầu nhảy</span>
                </>
              ) : (
                <>
                  <CloudDownload className="h-4 w-4" />
                  <span>Tải bài hát</span>
                </>
              )}
            </button>
          </div>
        )}

        {/* Bottom-Right Icon (Music & Difficulty) or 4K BEAT trigger */}
        {roundPhase === 'idle' ? (
          <button
            type="button"
            aria-label="Chọn nhạc, chế độ và độ dễ khó"
            title="Nhạc & Sàn nhảy"
            onClick={() => setPickerOpen(true)}
            className="pointer-events-auto flex h-12 items-center gap-2 rounded-2xl border-2 border-[#7DD3FC]/80 bg-[#EFF7FF]/95 px-3.5 text-left text-[#153E6B] shadow-lg backdrop-blur-md transition-transform hover:scale-105 active:scale-95"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#2186D4] to-[#0EA5E9] text-white">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <div className="text-xs font-extrabold leading-tight">Nhạc &amp; Độ khó</div>
              <div className="text-[10px] font-bold text-[#3E6A94]">
                {currentModeObj.label} · {currentDiffObj.label}
              </div>
            </div>
          </button>
        ) : roundPhase === 'playing' && danceMode === '4k' ? (
          <button
            type="button"
            draggable={false}
            onContextMenu={(e) => e.preventDefault()}
            onDragStart={(e) => e.preventDefault()}
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleTrigger4KBeat();
            }}
            style={{
              touchAction: 'none',
              WebkitUserSelect: 'none',
              WebkitTouchCallout: 'none',
            }}
            className={`pointer-events-auto flex h-18 w-18 select-none touch-none flex-col items-center justify-center rounded-full border-4 text-xs font-black text-white shadow-xl transition-transform active:scale-90 ${
              arrowsCompleted
                ? 'border-[#FDE047] bg-gradient-to-br from-[#F59E0B] to-[#0EA5E9]'
                : 'border-[#7DD3FC]/60 bg-[#0F2B4E]/80 text-white/80'
            }`}
          >
            <Music className="h-5 w-5" />
            <span className="mt-0.5">BEAT</span>
          </button>
        ) : (
          <div />
        )}
      </div>

      {/* PAUSE MODAL WITH MID-SONG EXIT COIN-FORFEIT WARNING */}
      {roundPhase === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#091E36]/62 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs space-y-3 rounded-2xl border-2 border-[#7DD3FC]/70 bg-[#EFF7FF] p-5 text-center text-[#153E6B] shadow-2xl">
            {confirmExitAction ? (
              <>
                <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                  <AlertTriangle className="h-6 w-6" />
                </div>
                <div className="text-base font-black text-[#0F2B4E]">
                  {confirmExitAction === 'restart' ? 'Nhảy lại từ đầu?' : 'Thoát giữa chừng?'}
                </div>
                <p className="text-xs font-semibold leading-relaxed text-[#355A80]">
                  Bạn phải nhảy trọn vẹn hết bài mới được cộng Xu. Thoát lúc này sẽ{' '}
                  <span className="font-extrabold text-rose-600">không nhận được Xu</span> và mất
                  điểm ván hiện tại!
                </p>
                <div className="grid grid-cols-1 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setConfirmExitAction(null)}
                    className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#22C55E] font-extrabold text-white hover:bg-[#16A34A]"
                  >
                    <Play className="h-4 w-4" />
                    <span>Ở lại nhảy tiếp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const act = confirmExitAction;
                      setConfirmExitAction(null);
                      if (act === 'restart') {
                        handleStartDance();
                      } else {
                        abortRoundToIdle();
                      }
                    }}
                    className="flex h-10 items-center justify-center gap-2 rounded-xl bg-rose-500 font-extrabold text-white hover:bg-rose-600"
                  >
                    <X className="h-4 w-4" />
                    <span>
                      {confirmExitAction === 'restart' ? 'Xác nhận nhảy lại' : 'Xác nhận thoát'}
                    </span>
                  </button>
                </div>
              </>
            ) : (
              <>
                <div className="text-base font-black">Đang tạm dừng</div>
                <div className="text-xs font-semibold text-[#3E6A94]">
                  {selectedSong.title} · {effectiveBpm} BPM
                  {bpmRate > 1 ? ` (+${Math.round((bpmRate - 1) * 100)}%)` : ''}
                </div>
                <div className="grid grid-cols-1 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      audioEngineRef.current?.resume();
                      setRoundPhase('playing');
                    }}
                    className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#22C55E] font-extrabold text-white hover:bg-[#16A34A]"
                  >
                    <Play className="h-4 w-4" />
                    <span>Tiếp tục nhảy</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmExitAction('restart')}
                    className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#2186D4] font-extrabold text-white hover:bg-[#166FB4]"
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>Nhảy lại từ đầu</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmExitAction('exit-song')}
                    className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#DCEBFA] font-bold text-[#153E6B] hover:bg-rose-100 hover:text-rose-700"
                  >
                    <X className="h-4 w-4" />
                    <span>Thoát bài này</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* CELEBRATION FIREWORKS & MODERN ROLLING-NUMBER RESULT SCORECARD */}
      {roundPhase === 'result' && roundResult && (
        <>
          <FireworksCanvas />
          <DanceResultCard
            key={`res-${roundResult.song.id}-${roundResult.score}-${roundResult.coinsEarned}`}
            result={roundResult}
            onReplay={handleStartDance}
            onPickOther={() => {
              setRoundPhase('idle');
              setPickerOpen(true);
            }}
          />
        </>
      )}

      {/* COMPACT SKY-BLUE SONG & STAGE PICKER MODAL (Avatar Musik Style) */}
      {pickerOpen && roundPhase === 'idle' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#091E36]/55 p-2.5 backdrop-blur-sm sm:p-4">
          <div className="flex h-[min(92vh,640px)] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-[#7CC3F7] bg-[#EFF7FF] text-[#153E6B] shadow-2xl">
            {/* Slim Single-Line Header */}
            <div className="flex h-10 shrink-0 items-center justify-between bg-gradient-to-r from-[#1F75C4] to-[#349BE8] px-3.5 text-white">
              <div className="flex items-center gap-2 text-xs font-black sm:text-sm">
                <Music className="h-4 w-4" />
                <span>Phòng Nhảy · Danh sách bài hát</span>
              </div>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setPickerOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/30"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Ultra-Compact Controls Strip (Mode + Diff + Stage Theme + Partner) */}
            <div className="shrink-0 space-y-1.5 border-b border-[#C5E2FA] bg-[#DCEEFF] px-3 py-2">
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                {/* Mode: Bong bóng / 4K */}
                <div className="flex items-center gap-1 rounded-lg bg-[#C3E0FC] p-0.5">
                  {DANCE_MODE_OPTIONS.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeMode(m.id)}
                      className={`flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-extrabold transition-colors ${
                        danceMode === m.id
                          ? 'bg-[#1D73C2] text-white shadow-sm'
                          : 'text-[#245687] hover:bg-white/50'
                      }`}
                    >
                      <Sparkles className="h-3 w-3" />
                      <span>{m.label}</span>
                    </button>
                  ))}
                </div>

                {/* Difficulty: Bubble = Thường / Khó; 4K = Chỉ có Thường */}
                <div className="flex items-center gap-1 rounded-lg bg-[#C3E0FC] p-0.5">
                  {(danceMode === '4k'
                    ? DANCE_DIFFICULTY_OPTIONS.filter((d) => d.id === 'normal')
                    : DANCE_DIFFICULTY_OPTIONS
                  ).map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      onClick={() => onChangeDifficulty(d.id)}
                      className={`h-7 rounded-md px-2.5 text-[11px] font-extrabold transition-colors ${
                        difficulty === d.id || danceMode === '4k'
                          ? 'text-white shadow-sm'
                          : 'text-[#245687] hover:bg-white/50'
                      }`}
                      style={
                        difficulty === d.id || danceMode === '4k'
                          ? { backgroundColor: d.color }
                          : undefined
                      }
                    >
                      {danceMode === '4k' ? 'Thường (4K)' : d.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Compact Row 2: Stage Background + Virtual Partner + BPM Boost */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 text-[10.5px]">
                <div className="flex items-center gap-1">
                  <span className="font-extrabold text-[#2A5D8F]">Nền:</span>
                  {DANCE_STAGE_THEMES.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onChangeStageTheme(st.id)}
                      className={`flex h-6 items-center gap-1 rounded-md border px-2 font-bold transition-colors ${
                        stageTheme === st.id
                          ? 'border-[#1D73C2] bg-[#1D73C2] text-white'
                          : 'border-[#B6D7F8] bg-white/80 text-[#245687] hover:bg-white'
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: st.preview }}
                      />
                      <span>{st.label}</span>
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-[#2A5D8F]" />
                  {DANCE_PARTNER_OPTIONS.map((pt) => (
                    <button
                      key={pt.id}
                      type="button"
                      onClick={() => onChangePartnerOption(pt.id)}
                      className={`h-6 rounded-md border px-2 font-bold transition-colors ${
                        partnerOption === pt.id
                          ? 'border-[#0EA5E9] bg-[#0EA5E9] text-white'
                          : 'border-[#B6D7F8] bg-white/80 text-[#245687] hover:bg-white'
                      }`}
                    >
                      {pt.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1">
                  <Zap className="h-3.5 w-3.5 text-[#D97706]" />
                  <span className="font-extrabold text-[#92400E]">Nâng BPM:</span>
                  {DANCE_SPEED_OPTIONS.map((sp) => (
                    <button
                      key={sp.rate}
                      type="button"
                      onClick={() => handleChangeBpmRate(sp.rate)}
                      className={`h-6 rounded-md border px-2 font-extrabold transition-colors ${
                        bpmRate === sp.rate
                          ? 'border-[#D97706] bg-gradient-to-r from-[#F59E0B] to-[#EA580C] text-white shadow-sm'
                          : 'border-[#FCD34D] bg-[#FFFBEB] text-[#92400E] hover:bg-[#FEF3C7]'
                      }`}
                    >
                      {sp.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Spacious Scrollable Song List */}
            <div className="chat-scrollbar min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
              {downloadErr && (
                <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700">
                  {downloadErr}
                </div>
              )}

              {allSongs.map((song) => {
                const record = downloadedMap[song.id];
                const pct = downloadPct[song.id];
                const isSelected = selectedSong.id === song.id;

                return (
                  <div
                    key={song.id}
                    className={`flex items-center justify-between gap-2.5 rounded-xl border px-3 py-2 transition-colors ${
                      isSelected
                        ? 'border-[#2186D4] bg-[#D9EEFF]'
                        : 'border-[#CFE5FA] bg-white hover:bg-[#F5FAFF]'
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <div
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white shadow-sm"
                        style={{ backgroundColor: song.accentColor }}
                      >
                        <Disc3 className="h-4.5 w-4.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-extrabold text-[#103258] sm:text-sm">
                          {song.title}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold text-[#47719B]">
                          <span className={`font-extrabold tabular-nums ${bpmRate > 1 ? 'text-[#D97706]' : 'text-[#1673BA]'}`}>
                            {bpmRate > 1
                              ? `${song.bpm} → ${Math.round(song.bpm * bpmRate)} BPM`
                              : `${song.bpm} BPM`}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {Math.floor(song.durationSec / 60)}:
                            {String(song.durationSec % 60).padStart(2, '0')}
                          </span>
                          {record && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#16A34A]">
                                {formatBytesCompact(record.sizeBytes)}
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      {pct !== undefined ? (
                        <div className="flex h-8 w-24 items-center justify-center rounded-lg bg-[#DCEEFF] text-[11px] font-extrabold text-[#1673BA]">
                          Tải {pct}%
                        </div>
                      ) : record ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onSelectSongId(song.id);
                              setPickerOpen(false);
                            }}
                            className={`flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-extrabold text-white transition-colors ${
                              isSelected
                                ? 'bg-[#22C55E]'
                                : 'bg-[#2186D4] hover:bg-[#196DB0]'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5" />
                            <span>{isSelected ? 'Đã chọn' : 'Chọn'}</span>
                          </button>
                          <button
                            type="button"
                            aria-label={`Xóa ${song.title}`}
                            onClick={() => void handleRemoveCachedSong(song.id)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F2FE] text-[#47719B] hover:bg-rose-100 hover:text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handleDownloadSong(song)}
                          className="flex h-8 items-center gap-1 rounded-lg bg-[#0EA5E9] px-2.5 text-[11px] font-extrabold text-white shadow-sm hover:bg-[#0284C7]"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Tải</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Slim Footer */}
            <div className="flex h-11 shrink-0 items-center justify-between border-t border-[#C5E2FA] bg-[#DCEEFF] px-3.5">
              <div className="min-w-0 truncate pr-2 text-xs font-bold text-[#153E6B]">
                {selectedSong.title} · {effectiveBpm} BPM
                {bpmRate > 1 ? ` (+${Math.round((bpmRate - 1) * 100)}%)` : ''}
              </div>
              <button
                type="button"
                onClick={handleStartDance}
                disabled={!selectedIsDownloaded}
                className="flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#2186D4] to-[#0EA5E9] px-4 text-xs font-black text-white shadow-sm hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                <span>{selectedIsDownloaded ? 'Vào nhảy' : 'Tải bài trước'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
