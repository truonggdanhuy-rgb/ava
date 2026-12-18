import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Check,
  CloudDownload,
  Coins,
  Disc3,
  Download,
  FolderUp,
  Home,
  Link2,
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
} from 'lucide-react';
import {
  DANCE_DIFFICULTY_OPTIONS,
  DANCE_MODE_OPTIONS,
  DANCE_PARTNER_OPTIONS,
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
  importLocalAudioSong,
  listDownloadedSongs,
  loadSavedRemoteCatalogUrl,
} from '../utils/danceSongStore';
import { encodeAudioToAvaPack } from '../utils/dancePackCodec';

type ArrowDir = 'L' | 'D' | 'U' | 'R';

interface ActiveBubble {
  id: number;
  kind: 'tap' | 'hold' | 'double';
  doublePairId?: number;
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

const BUBBLE_COLORS = ['#0EA5E9', '#EC4899', '#3B82F6', '#10B981', '#06B6D4'];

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
  const [cloudUrlInput, setCloudUrlInput] = useState(loadSavedRemoteCatalogUrl);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [customBpmInput, setCustomBpmInput] = useState(184);
  const [showCloudTools, setShowCloudTools] = useState(false);
  const [packSuccessInfo, setPackSuccessInfo] = useState<{
    filename: string;
    jsonSnippet: string;
  } | null>(null);

  // Live Gameplay State
  const [roundPhase, setRoundPhase] = useState<'idle' | 'playing' | 'paused' | 'result'>('idle');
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

  // Bubble Mode State
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const [bubbles, setBubbles] = useState<ActiveBubble[]>([]);
  const [bubblePops, setBubblePops] = useState<FloatingBubblePop[]>([]);
  const bubblesRef = useRef<ActiveBubble[]>([]);
  bubblesRef.current = bubbles;
  const bubblePopsRef = useRef<FloatingBubblePop[]>([]);
  bubblePopsRef.current = bubblePops;

  const nextBubbleIdRef = useRef(1);
  const nextPairIdRef = useRef(1);
  const nextSpawnAtSecRef = useRef(1.0);
  const spawnBeatIndexRef = useRef(0);
  const doublePairsSpawnedRef = useRef(0);
  const lastDoubleWaveIdxRef = useRef(-1);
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
      audioEngineRef.current?.stop();
    };
  }, []);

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

  // Mid-song 6s Break window ONLY for songs > 90s
  const breakWindow = useMemo(() => {
    if (selectedSong.durationSec <= 90) return null;
    const startSec = Math.round(selectedSong.durationSec * 0.45);
    return { startSec, endSec: startSec + 6 };
  }, [selectedSong.durationSec]);

  useEffect(() => {
    onPlayingStateChange({
      bpm: selectedSong.bpm,
      songStyle: selectedSong.synthStyle ?? 'pop',
      accentColor: selectedSong.accentColor,
      isPlaying: roundPhase === 'playing',
      isBreak: breakCountdown.active,
      combo,
      lastJudgmentSignal: judgmentBanner
        ? { judgment: judgmentBanner.judgment, nonce: judgmentBanner.nonce }
        : null,
    });
  }, [
    selectedSong.bpm,
    selectedSong.synthStyle,
    selectedSong.accentColor,
    roundPhase,
    breakCountdown.active,
    combo,
    judgmentBanner,
    onPlayingStateChange,
  ]);

  const registerJudgment = useCallback(
    (j: DanceJudgment) => {
      audioEngineRef.current?.playSfx(j);
      setCounts((prev) => ({ ...prev, [j]: prev[j] + 1 }));
      const nowMs = Date.now();

      if (j === 'MISS' || j === 'BAD') {
        setCombo(0);
        setPerfectStreak(0);
        setJudgmentBanner((prev) => ({
          judgment: j,
          streak: 0,
          nonce: (prev?.nonce ?? 0) + 1,
          expiresAtMs: nowMs + 500,
        }));
        return;
      }

      const nextStreak = j === 'PERFECT' ? perfectStreak + 1 : 0;
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      setMaxCombo((m) => Math.max(m, nextCombo));
      setPerfectStreak(nextStreak);

      const basePts =
        j === 'PERFECT'
          ? 1000
          : j === 'GREAT'
          ? 700
          : j === 'COOL'
          ? 500
          : 380;
      const diffMult = difficulty === 'hard' ? 1.35 : 1.15;
      const comboMult = getComboMultiplier(nextCombo);
      const streakBonus = nextStreak > 1 ? Math.min(600, (nextStreak - 1) * 120) : 0;
      setScore((s) => s + Math.round((basePts + streakBonus) * diffMult * comboMult));

      setJudgmentBanner((prev) => ({
        judgment: j,
        streak: nextStreak,
        nonce: (prev?.nonce ?? 0) + 1,
        expiresAtMs: nowMs + 500,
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
    [combo, perfectStreak, difficulty]
  );

  const statsRef = useRef({ score, maxCombo, counts, selectedSong, danceMode, difficulty });
  statsRef.current = { score, maxCombo, counts, selectedSong, danceMode, difficulty };

  const finishSongRound = useCallback(() => {
    audioEngineRef.current?.stop();
    setBubbles([]);
    setPhrase4k(null);
    setBreakCountdown({ active: false, countdownNum: null });
    const snap = statsRef.current;
    const totalNotes =
      snap.counts.PERFECT +
      snap.counts.GREAT +
      snap.counts.COOL +
      snap.counts.GOOD +
      snap.counts.BAD +
      snap.counts.MISS;
    const hitRate =
      totalNotes > 0
        ? (snap.counts.PERFECT * 1 +
            snap.counts.GREAT * 0.8 +
            snap.counts.COOL * 0.65 +
            snap.counts.GOOD * 0.5 +
            snap.counts.BAD * 0.2) /
          totalNotes
        : 0;
    const rank: 'S' | 'A' | 'B' | 'C' =
      hitRate >= 0.86 && snap.counts.MISS <= 2
        ? 'S'
        : hitRate >= 0.7
        ? 'A'
        : hitRate >= 0.48
        ? 'B'
        : 'C';

    const coinsFromScore = Math.floor(snap.score / 650);
    const milestoneBonus =
      snap.maxCombo >= 100 ? 60 : snap.maxCombo >= 50 ? 30 : snap.maxCombo >= 20 ? 15 : 0;
    const coinsFromCombo = Math.floor(snap.maxCombo * 1.4) + milestoneBonus;
    const coinsFromRank = rank === 'S' ? 50 : rank === 'A' ? 30 : rank === 'B' ? 18 : 10;
    const coinsEarned = Math.max(20, coinsFromScore + coinsFromCombo + coinsFromRank);

    if (coinsEarned > 0) onEarnCoins(coinsEarned);

    setRoundResult({
      song: snap.selectedSong,
      mode: snap.danceMode,
      difficulty: snap.difficulty,
      score: snap.score,
      maxCombo: snap.maxCombo,
      perfectCount: snap.counts.PERFECT,
      greatCount: snap.counts.GREAT,
      coolCount: snap.counts.COOL,
      goodCount: snap.counts.GOOD,
      badCount: snap.counts.BAD,
      missCount: snap.counts.MISS,
      coinsFromScore,
      coinsFromCombo,
      coinsFromRank,
      coinsEarned,
      rank,
    });
    setRoundPhase('result');
  }, [onEarnCoins]);

  const make4KPhrase = useCallback(
    (startSec: number, bpm: number): Phrase4K => {
      const beatSec = 60 / bpm;
      const phraseNum = nextPhraseIdRef.current++;
      // 4K mode strictly runs in Normal difficulty
      const arrowCount = 5 + (phraseNum % 2);
      const barDur = beatSec * 6;
      return {
        id: phraseNum,
        startSec,
        beatSec: startSec + barDur * 0.76,
        endSec: startSec + barDur,
        arrows: buildRandomArrows(arrowCount),
        enteredCount: 0,
        completedBeat: false,
      };
    },
    []
  );

  const handleStartDance = useCallback(async () => {
    const rec = downloadedMap[selectedSong.id];
    if (!rec) {
      setPickerOpen(true);
      return;
    }

    setPickerOpen(false);
    setRoundResult(null);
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
    doublePairsSpawnedRef.current = 0;
    lastDoubleWaveIdxRef.current = -1;
    nextPhraseIdRef.current = 1;
    nextSpawnAtSecRef.current = 0.95;

    if (danceMode === '4k') {
      const firstPhrase = make4KPhrase(0.5, selectedSong.bpm);
      setPhrase4k(firstPhrase);
      setBeatBallPct(0);
    } else {
      setPhrase4k(null);
    }

    await audioEngineRef.current?.start(selectedSong, rec);
    setRoundPhase('playing');
  }, [downloadedMap, selectedSong, danceMode, make4KPhrase]);

  // True BPM-driven Bubble pacing: identical high speed & dense cadence in Thường & Khó
  const songBeatDurSec = 60 / Math.max(120, selectedSong.bpm);
  const bubbleApproachWindowSec = Math.max(0.60, Math.min(1.12, 2.35 * songBeatDurSec));
  const bubbleCadenceBeats = 1.05;

  // Non-overlapping pixel-aware single & pair bubble placement
  const pickNonOverlappingPosition = useCallback(
    (extraObstacles: Array<{ xPct: number; yPct: number }> = []): { xPct: number; yPct: number } | null => {
      const rect = arenaRef.current?.getBoundingClientRect();
      const w = Math.max(320, rect?.width || 800);
      const h = Math.max(260, rect?.height || 420);
      const minSepPx = 102;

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
        const cx = 14 + Math.random() * 72;
        const cy = 22 + Math.random() * 54;
        if (isClear(cx, cy)) {
          return { xPct: cx, yPct: cy };
        }
      }

      for (let gx = 15; gx <= 85; gx += 14) {
        for (let gy = 22; gy <= 76; gy += 16) {
          const cx = gx + (Math.random() * 3 - 1.5);
          const cy = gy + (Math.random() * 3 - 1.5);
          if (isClear(cx, cy)) {
            return { xPct: cx, yPct: cy };
          }
        }
      }
      return null;
    },
    []
  );

  const pickPairPositions = useCallback((): [
    { xPct: number; yPct: number },
    { xPct: number; yPct: number }
  ] | null => {
    const first = pickNonOverlappingPosition();
    if (!first) return null;
    const second = pickNonOverlappingPosition([first]);
    if (!second) return null;
    return [first, second];
  }, [pickNonOverlappingPosition]);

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
          nextSpawnAtSecRef.current = breakWindow.endSec + 0.7;
          setBubbles([]);
          setPhrase4k(null);
        }
        setBreakCountdown({ active: true, countdownNum });
      } else {
        if (breakTriggeredRef.current && breakWindow && t >= breakWindow.endSec) {
          breakTriggeredRef.current = false;
          audioEngineRef.current?.playCountdownTick(true);
          if (danceMode === '4k') {
            setPhrase4k(make4KPhrase(t, selectedSong.bpm));
          }
        }
        setBreakCountdown((prev) =>
          prev.active ? { active: false, countdownNum: null } : prev
        );
      }

      if (danceMode === 'bubble') {
        const lookAheadSec = t + bubbleApproachWindowSec;
        if (
          !nearingBreak &&
          nextSpawnAtSecRef.current <= lookAheadSec &&
          nextSpawnAtSecRef.current < effectiveDuration - 1.2
        ) {
          const spawnIdx = spawnBeatIndexRef.current;
          // Distinct wave rounds (~14 spawns per wave):
          // Even waves = Hold Wave (Tap + Hold only, zero Double!)
          // Odd waves  = Double Wave (Tap + Double only, zero Hold!)
          const waveIdx = spawnIdx < 4 ? 0 : Math.floor((spawnIdx - 4) / 14);
          const posInWave = spawnIdx < 4 ? spawnIdx : (spawnIdx - 4) % 14;
          const waveMode: 'hold' | 'double' = waveIdx % 2 === 1 ? 'double' : 'hold';

          const roll = Math.random();
          let wantDouble = false;
          let wantHold = false;

          if (spawnIdx >= 4) {
            if (waveMode === 'double') {
              if (difficulty === 'normal') {
                // Thường: only 3-5 Double pairs total per round (target 4, max 1 per Double wave)
                const canSpawnNormalDouble =
                  doublePairsSpawnedRef.current < 4 &&
                  lastDoubleWaveIdxRef.current !== waveIdx &&
                  posInWave >= 3;
                if (canSpawnNormalDouble && (roll < 0.28 || posInWave >= 9)) {
                  wantDouble = true;
                }
              } else {
                // Khó: high-energy Double Wave (approx 36% of beats, zero Hold bubbles in this wave)
                wantDouble = roll < 0.36;
              }
            } else {
              // Hold Wave: zero Double bubbles!
              const holdChance = difficulty === 'hard' ? 0.34 : 0.16;
              wantHold = posInWave >= 1 && roll < holdChance;
            }
          }

          const introFactor =
            selectedSong.dropAtSec && nextSpawnAtSecRef.current < selectedSong.dropAtSec - 0.5
              ? 1.32
              : 1.0;

          if (wantDouble) {
            const pairPos = pickPairPositions();
            if (pairPos) {
              const pairId = nextPairIdRef.current++;
              const idA = nextBubbleIdRef.current++;
              const idB = nextBubbleIdRef.current++;
              spawnBeatIndexRef.current += 1;
              doublePairsSpawnedRef.current += 1;
              lastDoubleWaveIdxRef.current = waveIdx;

              const spawnSec = Math.max(0, nextSpawnAtSecRef.current - bubbleApproachWindowSec);
              const targetSec = nextSpawnAtSecRef.current;
              const stepNum = ((pairId - 1) % 8) + 1;

              setBubbles((prev) => [
                ...prev,
                {
                  id: idA,
                  kind: 'double',
                  doublePairId: pairId,
                  xPct: pairPos[0].xPct,
                  yPct: pairPos[0].yPct,
                  spawnSec,
                  targetSec,
                  holdDurationSec: 0,
                  holdingSinceSec: null,
                  stepNum,
                  hue: '#F59E0B',
                },
                {
                  id: idB,
                  kind: 'double',
                  doublePairId: pairId,
                  xPct: pairPos[1].xPct,
                  yPct: pairPos[1].yPct,
                  spawnSec,
                  targetSec,
                  holdDurationSec: 0,
                  holdingSinceSec: null,
                  stepNum,
                  hue: '#F59E0B',
                },
              ]);
              nextSpawnAtSecRef.current += beatDur * (bubbleCadenceBeats + 0.65) * introFactor;
            } else {
              nextSpawnAtSecRef.current += 0.16;
            }
          } else {
            const pos = pickNonOverlappingPosition();
            if (pos) {
              const nextId = nextBubbleIdRef.current++;
              spawnBeatIndexRef.current += 1;
              const spawnSec = Math.max(0, nextSpawnAtSecRef.current - bubbleApproachWindowSec);
              const targetSec = nextSpawnAtSecRef.current;
              const holdDurationSec = wantHold ? beatDur * 1.45 : 0;

              setBubbles((prev) => [
                ...prev,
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
                  hue: BUBBLE_COLORS[(nextId - 1) % BUBBLE_COLORS.length],
                },
              ]);
              nextSpawnAtSecRef.current +=
                beatDur * bubbleCadenceBeats * introFactor + (wantHold ? holdDurationSec : 0);
            } else {
              nextSpawnAtSecRef.current += 0.16;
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
              if (heldDur >= b.holdDurationSec) {
                changed = true;
                registerJudgment('PERFECT');
                setBubblePops((pops) => [
                  ...pops.slice(-2),
                  {
                    id: b.id,
                    xPct: b.xPct,
                    yPct: b.yPct,
                    judgment: 'PERFECT',
                    expiresAtMs: Date.now() + 380,
                  },
                ]);
                continue;
              }
              kept.push(b);
              continue;
            }

            const expireWindow = b.kind === 'hold' ? 0.36 : b.kind === 'double' ? 0.34 : 0.28;
            if (t > b.targetSec + expireWindow) {
              changed = true;
              if (b.kind === 'double' && b.doublePairId !== undefined) {
                if (!missedPairs.has(b.doublePairId)) {
                  missedPairs.add(b.doublePairId);
                  registerJudgment('MISS');
                }
              } else {
                registerJudgment('MISS');
              }
              setBubblePops((pops) => [
                ...pops.slice(-2),
                {
                  id: b.id,
                  xPct: b.xPct,
                  yPct: b.yPct,
                  judgment: 'MISS',
                  expiresAtMs: Date.now() + 380,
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

  // Bubble Pointer Down (Tap resolves immediately; Hold starts hold ring; Double requires 2 simultaneous presses)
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
            ? Boolean(partner.touchHeld)
            : Boolean(partner.touchHeld) ||
              (partner.armedAtMs !== undefined && nowMs - partner.armedAtMs <= 320)
          : true;

        if (!partnerReady) {
          audioEngineRef.current?.playSfx('arrow');
          setBubbles((prev) =>
            prev.map((b) =>
              b.id === bubbleId ? { ...b, touchHeld: true, armedAtMs: nowMs } : b
            )
          );
          return;
        }

        const delta = Math.abs(t - target.targetSec);
        const judgment: DanceJudgment =
          delta <= 0.115 ? 'PERFECT' : delta <= 0.23 ? 'GOOD' : delta <= 0.34 ? 'BAD' : 'MISS';

        setBubbles((prev) => prev.filter((b) => b.doublePairId !== pairId));
        setBubblePops((prev) => [
          ...prev.slice(-2),
          {
            id: bubbleId,
            xPct: target.xPct,
            yPct: target.yPct,
            judgment,
            expiresAtMs: nowMs + 380,
          },
          ...(partner
            ? [
                {
                  id: partner.id,
                  xPct: partner.xPct,
                  yPct: partner.yPct,
                  judgment,
                  expiresAtMs: nowMs + 380,
                },
              ]
            : []),
        ]);
        registerJudgment(judgment);
        return;
      }

      if (target.kind === 'hold') {
        const delta = Math.abs(t - target.targetSec);
        if (delta > 0.34) {
          setBubbles((prev) => prev.filter((b) => b.id !== bubbleId));
          setBubblePops((prev) => [
            ...prev.slice(-2),
            {
              id: bubbleId,
              xPct: target.xPct,
              yPct: target.yPct,
              judgment: 'BAD',
              expiresAtMs: Date.now() + 380,
            },
          ]);
          registerJudgment('BAD');
          return;
        }
        audioEngineRef.current?.playSfx('arrow');
        setBubbles((prev) =>
          prev.map((b) => (b.id === bubbleId ? { ...b, holdingSinceSec: t } : b))
        );
        return;
      }

      // Tap Bubble: Strictly Perfect / Good / Bad / Miss
      const delta = Math.abs(t - target.targetSec);
      const judgment: DanceJudgment =
        delta <= 0.095 ? 'PERFECT' : delta <= 0.205 ? 'GOOD' : delta <= 0.30 ? 'BAD' : 'MISS';

      setBubbles((prev) => prev.filter((b) => b.id !== bubbleId));
      setBubblePops((prev) => [
        ...prev.slice(-2),
        {
          id: bubbleId,
          xPct: target.xPct,
          yPct: target.yPct,
          judgment,
          expiresAtMs: Date.now() + 380,
        },
      ]);
      registerJudgment(judgment);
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
        ratio >= 0.84 ? 'PERFECT' : ratio >= 0.56 ? 'GOOD' : 'BAD';

      setBubbles((prev) => prev.filter((b) => b.id !== bubbleId));
      setBubblePops((prev) => [
        ...prev.slice(-2),
        {
          id: bubbleId,
          xPct: target.xPct,
          yPct: target.yPct,
          judgment,
          expiresAtMs: Date.now() + 380,
        },
      ]);
      registerJudgment(judgment);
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
        delta <= 0.085
          ? 'PERFECT'
          : delta <= 0.165
          ? 'GREAT'
          : delta <= 0.24
          ? 'COOL'
          : delta <= 0.32
          ? 'GOOD'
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

  const handleLoadRemoteCatalog = async () => {
    if (!cloudUrlInput.trim()) return;
    setCloudLoading(true);
    setDownloadErr(null);
    try {
      const list = await fetchRemoteSongCatalog(cloudUrlInput);
      if (list.length === 0) {
        setDownloadErr('Danh sách cloud chưa có bài hát hợp lệ.');
      } else {
        setRemoteSongs(list);
      }
    } catch (err) {
      setDownloadErr(err instanceof Error ? err.message : 'Không kết nối được link danh sách nhạc.');
    } finally {
      setCloudLoading(false);
    }
  };

  const handleImportLocalFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDownloadErr(null);
    try {
      const record = await importLocalAudioSong(file, customBpmInput);
      setDownloadedMap((prev) => ({ ...prev, [record.songId]: record }));
      onSelectSongId(record.songId);
    } catch {
      setDownloadErr('Không đọc được file nhạc này.');
    }
    e.target.value = '';
  };

  const handlePackAvaTrack = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDownloadErr(null);
    try {
      const packedBlob = await encodeAudioToAvaPack(file);
      const trackNum = String(Date.now()).slice(-4);
      const outName = `ava_track_${trackNum}.avapack`;
      const url = URL.createObjectURL(packedBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);

      const safeBpm = Math.max(148, Math.min(210, Math.round(customBpmInput) || 160));
      const cleanTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 36);
      setPackSuccessInfo({
        filename: outName,
        jsonSnippet: JSON.stringify(
          {
            id: `track-${trackNum}`,
            title: cleanTitle || `Bài ${trackNum}`,
            artist: 'AVA Cloud',
            genre: 'Dance',
            bpm: safeBpm,
            durationSec: 90,
            accentColor: '#0EA5E9',
            audioUrl: `https://USER.github.io/ava-music/packs/${outName}`,
          },
          null,
          2
        ),
      });
    } catch {
      setDownloadErr('Không đóng gói được file .avapack.');
    }
    e.target.value = '';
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

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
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
              <Home className="h-4 w-4" />
              <span>Thị trấn</span>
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
                {selectedSong.bpm} BPM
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
          /* ACTIVE SONG SCORE & PROGRESS */
          <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-[#84C8FA]/60 bg-[#0F2B4E]/80 px-3.5 py-2 text-white shadow-lg backdrop-blur-md">
            <div>
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#BAE6FD]">
                <span className="max-w-[130px] truncate text-white">{selectedSong.title}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums text-[#FDE047]">{selectedSong.bpm} BPM</span>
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

            {combo > 0 && (
              <div className="pl-1 text-right">
                <div className="text-[9.5px] font-bold text-[#BAE6FD]">COMBO</div>
                <div className="font-mono text-base font-extrabold tabular-nums leading-none text-[#38BDF8]">
                  x{combo}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Top-Right Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div className="flex h-10 items-center gap-1.5 rounded-xl border border-[#84C8FA]/60 bg-[#0F2B4E]/75 px-2.5 text-xs font-extrabold text-white backdrop-blur-md">
            <Coins className="h-3.5 w-3.5 text-[#FACC15]" />
            <span className="tabular-nums">{coins}</span>
          </div>

          <button
            type="button"
            aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'}
            onClick={onToggleSound}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#84C8FA]/60 bg-[#0F2B4E]/75 text-white backdrop-blur-md hover:bg-[#194070]"
          >
            {soundOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4 text-rose-300" />}
          </button>

          {roundPhase === 'playing' && (
            <button
              type="button"
              aria-label="Tạm dừng"
              onClick={() => {
                audioEngineRef.current?.pause();
                setRoundPhase('paused');
              }}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#84C8FA]/60 bg-[#0F2B4E]/75 text-white backdrop-blur-md hover:bg-[#194070]"
            >
              <Pause className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* CENTER PLAYABLE ARENA */}
      <div ref={arenaRef} className="relative flex-1">
        {/* Short-lived Center Judgment Text (~500ms) */}
        {roundPhase === 'playing' && judgmentBanner && (
          <div
            key={judgmentBanner.nonce}
            className="pointer-events-none absolute left-1/2 top-3 z-10 -translate-x-1/2 text-center"
          >
            <div
              className="text-2xl font-black tracking-wide drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)] sm:text-3xl"
              style={{ color: judgmentColor(judgmentBanner.judgment) }}
            >
              {judgmentBanner.judgment}
              {judgmentBanner.streak > 1 ? ` x${judgmentBanner.streak}` : ''}
            </div>
          </div>
        )}

        {/* Combo 20 / 50 / 100 Milestone Celebration Banner */}
        {roundPhase === 'playing' && milestoneBanner && (
          <div className="pointer-events-none absolute left-1/2 top-14 z-10 -translate-x-1/2 whitespace-nowrap rounded-full border-2 border-[#FDE047] bg-[#0F2B4E]/90 px-4 py-1 text-xs font-black text-[#FDE047] shadow-[0_0_18px_rgba(250,204,21,0.55)]">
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
              <div className="rounded-2xl border border-[#7DD3FC]/60 bg-[#0F2B4E]/80 px-5 py-2.5 text-sm font-extrabold text-[#E0F2FE] shadow-xl backdrop-blur-md">
                Đoạn nghỉ giữa bài · Chuẩn bị nhảy tiếp
              </div>
            )}
          </div>
        )}

        {/* BUBBLE MODE ARENA: Tap + Hold + Double (2-Finger) Bubbles, Zero Overlap */}
        {roundPhase === 'playing' && danceMode === 'bubble' && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            {/* Dashed neon connector line between linked Double Bubble pairs */}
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
                  <line
                    key={`tether-${pairId}`}
                    x1={`${pair[0].xPct}%`}
                    y1={`${pair[0].yPct}%`}
                    x2={`${pair[1].xPct}%`}
                    y2={`${pair[1].yPct}%`}
                    stroke={anyHeld ? '#FEF08A' : '#FACC15'}
                    strokeWidth={anyHeld ? '5' : '4'}
                    strokeDasharray="8 5"
                    strokeOpacity="0.96"
                  />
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
              const ringScale = isHolding
                ? 1.05
                : Math.max(0.86, 2.2 - progress * 1.2);
              const readyGlow = progress >= 0.84 && progress <= 1.16;

              const ringBorderColor = isDouble
                ? b.touchHeld
                  ? '#FEF08A'
                  : '#FACC15'
                : combo >= 100
                ? '#FDE047'
                : combo >= 50
                ? '#F472B6'
                : combo >= 20
                ? '#38BDF8'
                : readyGlow
                ? '#FDE047'
                : b.hue;

              const circumference = 2 * Math.PI * 30;
              const dashOffset = circumference * (1 - holdPct);

              return (
                <button
                  key={b.id}
                  type="button"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    handleBubblePointerDown(b.id, e.pointerType || 'touch');
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    handleBubblePointerUp(b.id, e.pointerType || 'touch');
                  }}
                  onPointerCancel={(e) => {
                    e.stopPropagation();
                    handleBubblePointerUp(b.id, e.pointerType || 'touch');
                  }}
                  style={{
                    left: `${b.xPct}%`,
                    top: `${b.yPct}%`,
                    transform: 'translate(-50%, -50%)',
                    touchAction: 'none',
                  }}
                  className="pointer-events-auto absolute flex h-[78px] w-[78px] items-center justify-center rounded-full focus-visible:outline-none"
                  aria-label={
                    isDouble
                      ? 'Chạm 2 ngón cùng lúc bong bóng đôi'
                      : isHold
                      ? `Nhấn giữ bong bóng ${b.stepNum}`
                      : `Chạm bong bóng ${b.stepNum}`
                  }
                >
                  {(combo >= 20 || isDouble) && !isHolding && (
                    <span
                      className="pointer-events-none absolute inset-[-5px] rounded-full border-[2.5px] border-dashed"
                      style={{
                        borderColor: isDouble
                          ? '#FB923C'
                          : combo >= 100
                          ? '#FDE047'
                          : combo >= 50
                          ? '#F472B6'
                          : '#7DD3FC',
                        transform: `scale(${(ringScale * 1.1).toFixed(3)})`,
                        opacity: isDouble ? 0.9 : 0.72,
                      }}
                    />
                  )}

                  {/* Shrinking approach ring */}
                  <span
                    className={`pointer-events-none absolute inset-0 rounded-full ${
                      isDouble ? 'border-[4px]' : 'border-[3px]'
                    }`}
                    style={{
                      borderColor: ringBorderColor,
                      boxShadow: isDouble
                        ? '0 0 18px rgba(250, 204, 21, 0.95)'
                        : combo >= 50
                        ? `0 0 12px ${ringBorderColor}`
                        : undefined,
                      transform: `scale(${ringScale.toFixed(3)})`,
                      opacity: progress < 0 ? 0 : Math.min(1, 0.45 + progress * 0.55),
                    }}
                  />

                  {/* Hold progress SVG ring */}
                  {isHold && (
                    <svg
                      viewBox="0 0 68 68"
                      className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
                      aria-hidden="true"
                    >
                      <circle
                        cx="34"
                        cy="34"
                        r="30"
                        fill="none"
                        stroke="rgba(255,255,255,0.3)"
                        strokeWidth="4"
                      />
                      <circle
                        cx="34"
                        cy="34"
                        r="30"
                        fill="none"
                        stroke="#FDE047"
                        strokeWidth="4.5"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                      />
                    </svg>
                  )}

                  {/* Inner touch core */}
                  <span
                    className={`flex h-[56px] w-[56px] flex-col items-center justify-center rounded-full text-white shadow-[0_6px_16px_rgba(15,43,78,0.45)] ${
                      isDouble
                        ? 'border-[3px] border-[#FEF08A] ring-2 ring-[#EA580C]/80'
                        : b.touchHeld || isHold
                        ? 'border-2 border-[#FDE047]'
                        : 'border-2 border-white'
                    }`}
                    style={{
                      background: isDouble
                        ? 'radial-gradient(circle at 30% 25%, #FEF08A 0%, #F59E0B 52%, #EA580C 100%)'
                        : isHold
                        ? 'radial-gradient(circle at 30% 28%, #93C5FD, #2563EB)'
                        : `radial-gradient(circle at 32% 30%, rgba(255,255,255,0.42), ${b.hue})`,
                    }}
                  >
                    {isDouble ? (
                      <>
                        <span className="text-[12px] font-black leading-none tracking-tight text-[#451A03] drop-shadow-[0_1px_0_rgba(255,255,255,0.7)]">
                          {b.touchHeld ? 'OK ✓' : 'ĐÔI'}
                        </span>
                        <span className="mt-0.5 rounded bg-[#7C2D12] px-1 py-0.2 text-[8.5px] font-black leading-tight text-[#FEF08A]">
                          2 NGÓN
                        </span>
                      </>
                    ) : isHold ? (
                      <span className="text-[11px] font-black leading-none tracking-tight">
                        {isHolding ? 'GIỮ...' : 'GIỮ'}
                      </span>
                    ) : (
                      <span className="text-lg font-black leading-none">{b.stepNum}</span>
                    )}
                  </span>
                </button>
              );
            })}

            {bubblePops.map((p) => (
              <div
                key={`pop-${p.id}`}
                style={{
                  left: `${p.xPct}%`,
                  top: `${p.yPct}%`,
                  transform: 'translate(-50%, -50%)',
                  color: judgmentColor(p.judgment),
                }}
                className="pointer-events-none absolute text-sm font-black drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
              >
                {p.judgment}
              </div>
            ))}
          </div>
        )}

        {/* 4K MODE CENTER GROOVE BAR */}
        {roundPhase === 'playing' && danceMode === '4k' && phrase4k && !breakCountdown.active && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 flex flex-col items-center px-3">
            <div className="w-full max-w-[460px] rounded-2xl border border-[#7DD3FC]/50 bg-[#0F2B4E]/80 px-3.5 py-2.5 backdrop-blur-md">
              <div className="mb-1.5 flex items-center justify-between text-[11px] font-bold text-[#BAE6FD]">
                <span>Thanh nhịp Beat</span>
                <span className={arrowsCompleted ? 'text-[#FDE047]' : 'text-white/75'}>
                  {arrowsCompleted ? 'Bấm SPACE / BEAT đúng vạch vàng!' : 'Gõ đủ chuỗi mũi tên'}
                </span>
              </div>

              <div className="relative h-5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="absolute inset-y-0 rounded-full bg-[#38BDF8]/40"
                  style={{ left: '66%', width: '20%' }}
                />
                <div
                  className="absolute inset-y-0 w-3 -translate-x-1/2 bg-[#FDE047]/90 shadow-[0_0_12px_#FDE047]"
                  style={{ left: '76%' }}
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
      <div className="flex items-end justify-between gap-2 pb-1">
        {roundPhase === 'playing' && danceMode === '4k' ? (
          <div className="pointer-events-auto flex items-center gap-1.5 rounded-2xl border border-[#7DD3FC]/50 bg-[#0F2B4E]/80 p-2 backdrop-blur-md">
            {ARROW_DIRS.map((dir) => (
              <button
                key={dir}
                type="button"
                aria-label={ARROW_STYLES[dir].label}
                onPointerDown={(e) => {
                  e.preventDefault();
                  handleInput4KArrow(dir);
                }}
                className="flex h-12 w-12 items-center justify-center rounded-xl border-2 text-white shadow-md active:scale-90"
                style={{
                  backgroundColor: ARROW_STYLES[dir].bg,
                  borderColor: ARROW_STYLES[dir].border,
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
            onPointerDown={(e) => {
              e.preventDefault();
              handleTrigger4KBeat();
            }}
            className={`pointer-events-auto flex h-18 w-18 flex-col items-center justify-center rounded-full border-4 text-xs font-black text-white shadow-xl transition-transform active:scale-90 ${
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

      {/* PAUSE MODAL */}
      {roundPhase === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#091E36]/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-xs space-y-3 rounded-2xl border-2 border-[#7DD3FC]/70 bg-[#EFF7FF] p-5 text-center text-[#153E6B] shadow-2xl">
            <div className="text-base font-black">Đang tạm dừng</div>
            <div className="text-xs font-semibold text-[#3E6A94]">
              {selectedSong.title} · {selectedSong.bpm} BPM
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
                onClick={handleStartDance}
                className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#2186D4] font-extrabold text-white hover:bg-[#166FB4]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Nhảy lại từ đầu</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  audioEngineRef.current?.stop();
                  setRoundPhase('idle');
                  setBubbles([]);
                  setPhrase4k(null);
                  setBreakCountdown({ active: false, countdownNum: null });
                }}
                className="flex h-10 items-center justify-center gap-2 rounded-xl bg-[#DCEBFA] font-bold text-[#153E6B] hover:bg-[#C6E0FA]"
              >
                <X className="h-4 w-4" />
                <span>Thoát bài này</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ROUND RESULT MODAL WITH XU BREAKDOWN */}
      {roundPhase === 'result' && roundResult && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#091E36]/65 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-3.5 rounded-3xl border-2 border-[#7DD3FC]/80 bg-[#EFF7FF] p-5 text-[#153E6B] shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[11px] font-bold text-[#3E6A94]">Tổng kết màn nhảy</div>
                <h2 className="text-lg font-black">{roundResult.song.title}</h2>
                <div className="text-xs font-semibold text-[#3E6A94]">
                  {DANCE_MODE_OPTIONS.find((m) => m.id === roundResult.mode)?.label} ·{' '}
                  {DANCE_DIFFICULTY_OPTIONS.find((d) => d.id === roundResult.difficulty)?.label} ·{' '}
                  {roundResult.song.bpm} BPM
                </div>
              </div>
              <div className="flex h-14 w-14 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#FACC15] to-[#F59E0B] text-[#3B2106] shadow-md">
                <span className="text-[10px] font-black leading-none">HẠNG</span>
                <span className="text-2xl font-black leading-none">{roundResult.rank}</span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-2xl border border-[#C6E0FA] bg-white p-3 text-center">
              <div>
                <div className="text-[10.5px] font-semibold text-[#4B749F]">Điểm tổng</div>
                <div className="font-mono text-base font-black tabular-nums text-[#1673BA]">
                  {roundResult.score.toLocaleString('vi-VN')}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] font-semibold text-[#4B749F]">Max Combo</div>
                <div className="font-mono text-base font-black tabular-nums text-[#EC4899]">
                  x{roundResult.maxCombo}
                </div>
              </div>
              <div>
                <div className="text-[10.5px] font-semibold text-[#4B749F]">Tổng Xu</div>
                <div className="flex items-center justify-center gap-1 font-mono text-base font-black tabular-nums text-[#16A34A]">
                  +{roundResult.coinsEarned}
                  <Coins className="h-3.5 w-3.5 text-[#EAB308]" />
                </div>
              </div>
            </div>

            {/* Xu Breakdown Formula */}
            <div className="flex items-center justify-between rounded-xl bg-[#DCEEFF] px-3 py-1.5 text-[11px] font-bold text-[#1E4F82]">
              <span>Quy đổi Xu: Điểm +{roundResult.coinsFromScore}</span>
              <span>Combo +{roundResult.coinsFromCombo}</span>
              <span>Hạng +{roundResult.coinsFromRank}</span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 text-center text-[11px]">
              <div className="rounded-xl border border-[#DCEBFA] bg-white p-1.5">
                <div className="font-extrabold text-[#D97706]">PERFECT</div>
                <div className="tabular-nums font-bold">{roundResult.perfectCount}</div>
              </div>
              <div className="rounded-xl border border-[#DCEBFA] bg-white p-1.5">
                <div className="font-extrabold text-[#0284C7]">GOOD</div>
                <div className="tabular-nums font-bold">
                  {roundResult.goodCount + roundResult.greatCount + roundResult.coolCount}
                </div>
              </div>
              <div className="rounded-xl border border-[#DCEBFA] bg-white p-1.5">
                <div className="font-extrabold text-[#EA580C]">BAD</div>
                <div className="tabular-nums font-bold">{roundResult.badCount}</div>
              </div>
              <div className="rounded-xl border border-[#DCEBFA] bg-white p-1.5">
                <div className="font-extrabold text-[#DC2626]">MISS</div>
                <div className="tabular-nums font-bold">{roundResult.missCount}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-0.5">
              <button
                type="button"
                onClick={handleStartDance}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#2186D4] font-extrabold text-white hover:bg-[#166FB4]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Nhảy lại</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setRoundPhase('idle');
                  setPickerOpen(true);
                }}
                className="flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[#D2E8FF] font-extrabold text-[#153E6B] hover:bg-[#BCDEFF]"
              >
                <Trophy className="h-4 w-4" />
                <span>Chọn bài khác</span>
              </button>
            </div>
          </div>
        </div>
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

              {/* Compact Row 2: Stage Background + Virtual Partner Toggle */}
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
                          <span className="font-extrabold text-[#1673BA] tabular-nums">
                            {song.bpm} BPM
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">
                            {Math.floor(song.durationSec / 60)}:
                            {String(song.durationSec % 60).padStart(2, '0')}
                          </span>
                          {song.durationSec > 90 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#0284C7]">Có nghỉ 6s</span>
                            </>
                          )}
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

              {/* Compact Cloud JSON / Local MP3 + Safe .avapack Packager */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowCloudTools((v) => !v)}
                  className="flex items-center gap-1.5 text-[11px] font-bold text-[#1D73C2] hover:underline"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>
                    {showCloudTools
                      ? 'Ẩn nguồn nhạc mây / Đóng gói .avapack'
                      : 'Nạp link songs.json / Chọn MP3 / Đóng gói .avapack'}
                  </span>
                </button>

                {showCloudTools && (
                  <div className="mt-2 space-y-2.5 rounded-xl border border-[#C5E2FA] bg-white p-3 text-xs">
                    <div className="flex gap-1.5">
                      <input
                        type="url"
                        value={cloudUrlInput}
                        onChange={(e) => setCloudUrlInput(e.target.value)}
                        placeholder="https://USER.github.io/ava-music/songs.json"
                        className="min-w-0 flex-1 rounded-lg border border-[#B6D7F8] bg-[#F5FAFF] px-2.5 py-1.5 text-xs text-[#153E6B]"
                      />
                      <button
                        type="button"
                        disabled={cloudLoading}
                        onClick={() => void handleLoadRemoteCatalog()}
                        className="rounded-lg bg-[#2186D4] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#196DB0] disabled:opacity-50"
                      >
                        {cloudLoading ? 'Nạp...' : 'Nạp kho'}
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-[#E6F2FE] pt-2">
                      <label className="flex items-center gap-1.5 rounded-lg bg-[#E6F2FE] px-2 py-1 text-[11px] font-bold text-[#153E6B]">
                        <span>BPM (≥148):</span>
                        <input
                          type="number"
                          min={148}
                          max={210}
                          value={customBpmInput}
                          onChange={(e) => setCustomBpmInput(Number(e.target.value) || 184)}
                          className="w-12 rounded bg-white px-1 py-0.5 text-center font-mono"
                        />
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0EA5E9] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#0284C7]">
                        <FolderUp className="h-3.5 w-3.5" />
                        <span>Chọn file MP3</span>
                        <input
                          type="file"
                          accept="audio/*,.avapack"
                          onChange={handleImportLocalFile}
                          className="hidden"
                        />
                      </label>
                      <label className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#7C3AED] px-3 py-1.5 text-[11px] font-extrabold text-white hover:bg-[#6D28D9]">
                        <Download className="h-3.5 w-3.5" />
                        <span>Đóng gói .avapack (ẩn MP3)</span>
                        <input
                          type="file"
                          accept="audio/*"
                          onChange={handlePackAvaTrack}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {packSuccessInfo && (
                      <div className="rounded-lg border border-purple-200 bg-purple-50 p-2 text-[10.5px] text-[#3B1D6A]">
                        <div className="font-extrabold">
                          Đã xóa tag bản quyền & tải về: {packSuccessInfo.filename}
                        </div>
                        <pre className="mt-1 overflow-x-auto rounded bg-white/80 p-1.5 font-mono text-[10px] text-[#153E6B]">
                          {packSuccessInfo.jsonSnippet}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Slim Footer */}
            <div className="flex h-11 shrink-0 items-center justify-between border-t border-[#C5E2FA] bg-[#DCEEFF] px-3.5">
              <div className="min-w-0 truncate pr-2 text-xs font-bold text-[#153E6B]">
                {selectedSong.title} · {selectedSong.bpm} BPM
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
