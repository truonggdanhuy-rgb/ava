import { useCallback, useEffect, useRef, useState } from 'react';
import {
  MySimScreen,
  MySimsHouseHUD,
  PhoneAppId,
} from './components/MySimsHouseHUD';
import {
  HouseMode,
  MySimsHouseViewport3D,
  PlacementTarget,
  PlacingItemDraft,
  SimActivityKind,
  SocialPulseType,
} from './components/MySimsHouseViewport3D';
import { DanceRoomOverlayHUD } from './components/DanceRoomOverlayHUD';
import { MySimsDanceViewport3D } from './components/MySimsDanceViewport3D';
import { MySimsTownViewport3D } from './components/MySimsTownViewport3D';
import { MySimsViewport3D } from './components/MySimsViewport3D';
import { MySimsYardViewport3D } from './components/MySimsYardViewport3D';
import {
  DanceDifficulty,
  DanceJudgment,
  DanceMode,
  DancePartnerOption,
  DanceSongStyle,
  DanceStageTheme,
  DEFAULT_DANCE_SONGS,
} from './types/danceMusic';
import { TownLandmarkInfo } from './types/mysimsTown';
import {
  MySimAction,
  MySimConfig,
} from './types/mysims';
import {
  DEFAULT_ROOMS_STATE,
  FurnitureKind,
  getCatalogItem,
  HouseRoomId,
  MySimsHouseState,
  PlacedItem,
} from './types/mysimsHouse';
import {
  ActiveCookingJob,
  COOKING_RECIPES,
  CookingRecipe,
  DEFAULT_HOUSEHOLD_STATE,
  DEFAULT_PUPPY_NEEDS,
  DEFAULT_SIM_NEEDS,
  DEFAULT_STORY_MEMORY,
  HouseholdState,
  SimBubbleIconId,
  SimNeeds,
  SpeechBubbleState,
} from './types/simsLife';
import { playSimSound } from './utils/simsDialogue';

const MYSIMS_STORAGE_KEY = 'chibi_island_mysims_side_v1';
const MYSIMS_HOUSES_STORAGE_KEY = 'chibi_island_mysims_houses_v6';
const MYSIMS_COINS_KEY = 'chibi_island_mysims_coins_v1';
const MYSIMS_GEMS_KEY = 'chibi_island_mysims_gems_v1';
const MYSIMS_OWNED_BAG_KEY = 'chibi_island_mysims_bag_v1';
const MYSIMS_HOUSEHOLD_KEY = 'chibi_island_mysims_household_v1';

interface SavedRoomsPayload {
  activeRoom: HouseRoomId;
  rooms: Record<HouseRoomId, MySimsHouseState>;
}

function clampNeed(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function loadSavedCoins(): number {
  try {
    const raw = localStorage.getItem(MYSIMS_COINS_KEY);
    if (!raw) return 1500;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : 1500;
  } catch {
    return 1500;
  }
}

function loadSavedGems(): number {
  try {
    const raw = localStorage.getItem(MYSIMS_GEMS_KEY);
    if (!raw) return 30;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : 30;
  } catch {
    return 30;
  }
}

function loadSavedOwnedBag(): Partial<Record<FurnitureKind, number>> {
  try {
    const raw = localStorage.getItem(MYSIMS_OWNED_BAG_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Partial<Record<FurnitureKind, number>>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function loadSavedHousehold(): HouseholdState {
  try {
    const raw = localStorage.getItem(MYSIMS_HOUSEHOLD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HouseholdState>;
      return {
        ...DEFAULT_HOUSEHOLD_STATE,
        ...parsed,
        initialized: true,
        controlledSim: 'player',
        companionMode: 'free',
        player: { ...DEFAULT_HOUSEHOLD_STATE.player, ...(parsed.player || {}) },
        partner: { ...DEFAULT_HOUSEHOLD_STATE.partner, ...(parsed.partner || {}) },
        puppy: { ...DEFAULT_HOUSEHOLD_STATE.puppy, ...(parsed.puppy || {}) },
        playerNeeds: { ...DEFAULT_SIM_NEEDS, ...(parsed.playerNeeds || {}) },
        partnerNeeds: { ...DEFAULT_SIM_NEEDS, ...(parsed.partnerNeeds || {}) },
        puppyNeeds: { ...DEFAULT_PUPPY_NEEDS, ...(parsed.puppyNeeds || {}) },
        simRooms: { ...DEFAULT_HOUSEHOLD_STATE.simRooms, ...(parsed.simRooms || {}) },
        storyMemory: {
          ...DEFAULT_STORY_MEMORY,
          ...(parsed.storyMemory || {}),
          completedArcIds: Array.isArray(parsed.storyMemory?.completedArcIds)
            ? parsed.storyMemory.completedArcIds
            : DEFAULT_STORY_MEMORY.completedArcIds,
          recentReplyIds: Array.isArray(parsed.storyMemory?.recentReplyIds)
            ? parsed.storyMemory.recentReplyIds
            : DEFAULT_STORY_MEMORY.recentReplyIds,
          preferenceTags: Array.isArray(parsed.storyMemory?.preferenceTags)
            ? parsed.storyMemory.preferenceTags
            : DEFAULT_STORY_MEMORY.preferenceTags,
        },
      };
    }
    const legacySimRaw = localStorage.getItem(MYSIMS_STORAGE_KEY);
    if (legacySimRaw) {
      const legacySim = JSON.parse(legacySimRaw) as Partial<MySimConfig>;
      return {
        ...DEFAULT_HOUSEHOLD_STATE,
        initialized: true,
        controlledSim: 'player',
        player: { ...DEFAULT_HOUSEHOLD_STATE.player, ...legacySim },
      };
    }
    return { ...DEFAULT_HOUSEHOLD_STATE, initialized: true, controlledSim: 'player' };
  } catch {
    return { ...DEFAULT_HOUSEHOLD_STATE, initialized: true, controlledSim: 'player' };
  }
}

function loadSavedRooms(): SavedRoomsPayload {
  try {
    const rawV5 = localStorage.getItem(MYSIMS_HOUSES_STORAGE_KEY);
    if (rawV5) {
      const parsed = JSON.parse(rawV5) as Partial<SavedRoomsPayload>;
      const rooms = parsed.rooms || ({} as Partial<Record<HouseRoomId, MySimsHouseState>>);
      const bedroomState = rooms.bedroom?.items ? rooms.bedroom : DEFAULT_ROOMS_STATE.bedroom;
      const migratedBedroomItems = bedroomState.items.map((item) => {
        if (
          item.uid === 'bed-bear' &&
          (item.supportUid === 'bed-bed' ||
            (Math.abs(item.x - -1.25) < 0.45 && Math.abs(item.z - -1.12) < 0.65))
        ) {
          return {
            ...item,
            x: -0.58,
            y: 0.022,
            z: -0.22,
            rotY: 0.35,
            supportUid: 'bed-rug',
          };
        }
        return item;
      });
      return {
        activeRoom:
          parsed.activeRoom && parsed.activeRoom in DEFAULT_ROOMS_STATE
            ? parsed.activeRoom
            : 'living',
        rooms: {
          living: rooms.living?.items ? rooms.living : DEFAULT_ROOMS_STATE.living,
          bedroom: { ...bedroomState, items: migratedBedroomItems },
          dining: rooms.dining?.items ? rooms.dining : DEFAULT_ROOMS_STATE.dining,
          bathroom: rooms.bathroom?.items ? rooms.bathroom : DEFAULT_ROOMS_STATE.bathroom,
          studio: rooms.studio?.items ? rooms.studio : DEFAULT_ROOMS_STATE.studio,
        },
      };
    }
    return { activeRoom: 'living', rooms: DEFAULT_ROOMS_STATE };
  } catch {
    return { activeRoom: 'living', rooms: DEFAULT_ROOMS_STATE };
  }
}

function collectDescendantUids(items: PlacedItem[], rootUid: string): Set<string> {
  const result = new Set<string>();
  const queue = [rootUid];
  while (queue.length > 0) {
    const curr = queue.shift()!;
    for (const item of items) {
      if (item.supportUid === curr && !result.has(item.uid)) {
        result.add(item.uid);
        queue.push(item.uid);
      }
    }
  }
  return result;
}

function transformMovedItemAndChildren(
  items: PlacedItem[],
  movedUid: string,
  target: PlacementTarget
): PlacedItem[] {
  const oldParent = items.find((i) => i.uid === movedUid);
  if (!oldParent) return items;

  const descendants = collectDescendantUids(items, movedUid);
  const dy = target.y - oldParent.y;
  const dRot = target.rotY - oldParent.rotY;
  const cos = Math.cos(dRot);
  const sin = Math.sin(dRot);

  return items.map((item) => {
    if (item.uid === movedUid) {
      return {
        ...item,
        x: target.x,
        y: target.y,
        z: target.z,
        rotY: target.rotY,
        supportUid: target.supportUid,
      };
    }
    if (descendants.has(item.uid)) {
      const rx = item.x - oldParent.x;
      const rz = item.z - oldParent.z;
      const rotatedX = rx * cos + rz * sin;
      const rotatedZ = -rx * sin + rz * cos;
      return {
        ...item,
        x: Number((target.x + rotatedX).toFixed(3)),
        y: Number((item.y + dy).toFixed(3)),
        z: Number((target.z + rotatedZ).toFixed(3)),
        rotY: item.rotY + dRot,
      };
    }
    return item;
  });
}

function removeItemSafely(items: PlacedItem[], uid: string): PlacedItem[] {
  const directChildren = items.filter((i) => i.supportUid === uid);
  const dropOffsets = new Map<string, number>();

  for (const child of directChildren) {
    const dropY = child.y;
    dropOffsets.set(child.uid, dropY);
    const sub = collectDescendantUids(items, child.uid);
    for (const subUid of sub) {
      dropOffsets.set(subUid, dropY);
    }
  }

  return items
    .filter((item) => item.uid !== uid)
    .map((item) => {
      const dropY = dropOffsets.get(item.uid);
      if (dropY !== undefined) {
        return {
          ...item,
          y: Number(Math.max(0, item.y - dropY).toFixed(3)),
          supportUid: item.supportUid === uid ? undefined : item.supportUid,
        };
      }
      return item;
    });
}

function createCookedPlateOnSurface(
  items: PlacedItem[],
  kind: FurnitureKind,
  color: string
): PlacedItem | null {
  const preferredSurfaces: FurnitureKind[] = ['wood-table', 'coffee-bar', 'kitchen-counter'];
  const surface = items.find((it) => preferredSurfaces.includes(it.kind));
  if (!surface) return null;

  const cat = getCatalogItem(surface.kind);
  const zone = cat.supportZones[0];
  if (!zone) return null;

  const children = items.filter((it) => it.supportUid === surface.uid);
  const candidateOffsets: Array<[number, number]> = [
    [0, 0],
    [-0.22, 0.08],
    [0.22, -0.06],
    [-0.18, -0.14],
    [0.20, 0.14],
    [0.34, 0],
    [-0.34, 0],
  ];

  const cos = Math.cos(surface.rotY);
  const sin = Math.sin(surface.rotY);

  for (const [lx, lz] of candidateOffsets) {
    if (lx < zone.minX + 0.08 || lx > zone.maxX - 0.08) continue;
    if (lz < zone.minZ + 0.08 || lz > zone.maxZ - 0.08) continue;

    const wx = Number((surface.x + lx * cos + lz * sin).toFixed(3));
    const wz = Number((surface.z - lx * sin + lz * cos).toFixed(3));
    const wy = Number((surface.y + zone.topY).toFixed(3));

    const blocked = children.some(
      (c) => Math.hypot(c.x - wx, c.z - wz) < 0.24
    );
    if (!blocked) {
      return {
        uid: `cooked-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        kind,
        x: wx,
        y: wy,
        z: wz,
        rotY: surface.rotY,
        color,
        supportUid: surface.uid,
      };
    }
  }
  return null;
}

export default function App() {
  const [mySimScreen, setMySimScreen] = useState<MySimScreen>('house');
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneApp, setPhoneApp] = useState<PhoneAppId>('home');
  const [townSelectedLandmark, setTownSelectedLandmark] =
    useState<TownLandmarkInfo | null>(null);

  // Solo Sims Life state (no creator modal, no partner/pets)
  const [household, setHousehold] = useState<HouseholdState>(loadSavedHousehold);
  const [activeCookingJob, setActiveCookingJob] = useState<ActiveCookingJob | null>(null);
  const [cookingProgressPct, setCookingProgressPct] = useState<number>(0);
  const [simActivity, setSimActivity] = useState<SimActivityKind | null>(null);

  const [cookingSignal, setCookingSignal] = useState<{ nonce: number } | null>(null);
  const [sleepSignal, setSleepSignal] = useState<{ nonce: number } | null>(null);
  const [socialPulse] = useState<{
    nonce: number;
    type: SocialPulseType;
  } | null>(null);
  const [speechBubbles, setSpeechBubbles] = useState<SpeechBubbleState>({
    playerIcon: null,
    playerUntil: 0,
    partnerIcon: null,
    partnerUntil: 0,
    puppyIcon: null,
    puppyUntil: 0,
  });

  // Dressing room & House gameplay state
  const [wardrobeAction, setWardrobeAction] = useState<MySimAction>('idle');
  const [savedRooms, setSavedRooms] = useState<SavedRoomsPayload>(loadSavedRooms);
  const [houseMode, setHouseMode] = useState<HouseMode>('play');
  const [houseSimAction, setHouseSimAction] = useState<MySimAction>('idle');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [placingItem, setPlacingItem] = useState<PlacingItemDraft | null>(null);
  const [gridSnap, setGridSnap] = useState<boolean>(false);
  const [coins, setCoins] = useState<number>(loadSavedCoins);
  const [gems] = useState<number>(loadSavedGems);
  const [ownedFurniture, setOwnedFurniture] =
    useState<Partial<Record<FurnitureKind, number>>>(loadSavedOwnedBag);
  const [nearTv, setNearTv] = useState<{ uid: string; isOn: boolean } | null>(null);
  const [nearWallSwitch, setNearWallSwitch] = useState(false);
  const [nearLamp, setNearLamp] = useState<{ uid: string; name: string; isOn: boolean } | null>(null);
  const [tvToggleSignal, setTvToggleSignal] = useState<{
    uid: string;
    nonce: number;
  } | null>(null);

  // Dance Room (Phòng nhảy) state
  const [danceSongId, setDanceSongId] = useState<string>(DEFAULT_DANCE_SONGS[0].id);
  const [danceMode, setDanceMode] = useState<DanceMode>('bubble');
  const [danceDifficulty, setDanceDifficulty] = useState<DanceDifficulty>('normal');
  const [danceStageTheme, setDanceStageTheme] = useState<DanceStageTheme>('sky-club');
  const [dancePartnerOption, setDancePartnerOption] = useState<DancePartnerOption>('random');
  const [dancePartnerSeed, setDancePartnerSeed] = useState<number>(() =>
    Math.floor(Math.random() * 100)
  );
  const [danceStageState, setDanceStageState] = useState<{
    bpm: number;
    songStyle: DanceSongStyle;
    accentColor: string;
    isPlaying: boolean;
    isBreak: boolean;
    roundPhase?: 'idle' | 'countdown' | 'playing' | 'paused' | 'result';
    combo: number;
    lastJudgmentSignal: { judgment: DanceJudgment; nonce: number } | null;
  }>({
    bpm: DEFAULT_DANCE_SONGS[0].bpm,
    songStyle: DEFAULT_DANCE_SONGS[0].synthStyle || 'kpop',
    accentColor: DEFAULT_DANCE_SONGS[0].accentColor,
    isPlaying: false,
    isBreak: false,
    roundPhase: 'idle',
    combo: 0,
    lastJudgmentSignal: null,
  });

  const activeRoom = savedRooms.activeRoom;
  const houseState = savedRooms.rooms[activeRoom];
  const selectedItem =
    selectedUid ? houseState.items.find((i) => i.uid === selectedUid) || null : null;

  const roomsRef = useRef(savedRooms.rooms);
  roomsRef.current = savedRooms.rooms;

  const updateActiveRoom = useCallback(
    (updater: (prev: MySimsHouseState) => MySimsHouseState) => {
      setSavedRooms((prev) => ({
        ...prev,
        rooms: {
          ...prev.rooms,
          [prev.activeRoom]: updater(prev.rooms[prev.activeRoom]),
        },
      }));
    },
    []
  );

  const showBubble = useCallback(
    (who: 'player' | 'partner' | 'puppy', icon: SimBubbleIconId, durationMs = 4200) => {
      const until = Date.now() + durationMs;
      setSpeechBubbles((prev) => {
        if (who === 'player') {
          return { ...prev, playerIcon: icon, playerUntil: until };
        }
        if (who === 'partner') {
          return { ...prev, partnerIcon: icon, partnerUntil: until };
        }
        return { ...prev, puppyIcon: icon, puppyUntil: until };
      });
    },
    []
  );

  // Persist household, legacy player config, rooms, and coins
  useEffect(() => {
    try {
      localStorage.setItem(MYSIMS_HOUSEHOLD_KEY, JSON.stringify(household));
      localStorage.setItem(MYSIMS_STORAGE_KEY, JSON.stringify(household.player));
    } catch {
      // Ignore storage errors
    }
  }, [household]);

  useEffect(() => {
    try {
      localStorage.setItem(MYSIMS_HOUSES_STORAGE_KEY, JSON.stringify(savedRooms));
    } catch {
      // Ignore storage errors
    }
  }, [savedRooms]);

  useEffect(() => {
    try {
      localStorage.setItem(MYSIMS_COINS_KEY, String(coins));
    } catch {
      // Ignore storage errors
    }
  }, [coins]);

  useEffect(() => {
    try {
      localStorage.setItem(MYSIMS_GEMS_KEY, String(gems));
    } catch {
      // Ignore storage errors
    }
  }, [gems]);

  useEffect(() => {
    try {
      localStorage.setItem(MYSIMS_OWNED_BAG_KEY, JSON.stringify(ownedFurniture));
    } catch {
      // Ignore storage errors
    }
  }, [ownedFurniture]);

  const applyActivityToNeeds = (
    current: SimNeeds,
    act: SimActivityKind | null,
    isAutonomous: boolean
  ): SimNeeds => {
    const isSleeping = act === 'bed';
    const isBathing = act === 'bathtub' || act === 'shower';
    const isToilet = act === 'toilet';
    const isFun = act === 'tv' || act === 'pc' || act === 'piano';
    const isSitting = act === 'seat';
    const isEating = act === 'eat';
    const isPetSit = act === 'pet-sit';

    return {
      hunger: clampNeed(
        current.hunger +
          (isEating ? 12 : isAutonomous && current.hunger < 22 ? 8 : isSleeping ? -0.06 : -0.14)
      ),
      energy: clampNeed(
        current.energy +
          (isSleeping ? 7.5 : isSitting ? 1.8 : isAutonomous && current.energy < 18 ? 6 : -0.12)
      ),
      hygiene: clampNeed(
        current.hygiene +
          (isBathing ? 10.5 : isAutonomous && current.hygiene < 20 ? 9 : -0.10)
      ),
      bladder: clampNeed(
        current.bladder +
          (isToilet ? 20 : isAutonomous && current.bladder < 18 ? 16 : -0.12)
      ),
      fun: clampNeed(
        current.fun +
          (isFun || isPetSit ? 5.2 : isBathing ? 2.2 : isSitting ? 1.0 : -0.10)
      ),
      social: clampNeed(
        current.social + (isFun ? 1.8 : isEating || isSitting ? 0.8 : -0.02)
      ),
    };
  };

  // 1-second Solo Sims Life simulation loop (Clock + Needs Restoration)
  useEffect(() => {
    const timer = window.setInterval(() => {
      const now = Date.now();

      setSpeechBubbles((prev) => {
        if (prev.playerIcon && now > prev.playerUntil) {
          return {
            ...prev,
            playerIcon: null,
          };
        }
        return prev;
      });

      setHousehold((prev) => {
        const isSleeping = simActivity === 'bed';
        const minuteStep = isSleeping ? 7 : 2.5;
        let nextMinutes = prev.gameMinutes + minuteStep;
        let nextDay = prev.dayCount;
        if (nextMinutes >= 1440) {
          nextMinutes -= 1440;
          nextDay += 1;
        }

        const nextPlayerNeeds = applyActivityToNeeds(
          prev.playerNeeds,
          simActivity,
          false
        );

        return {
          ...prev,
          dayCount: nextDay,
          gameMinutes: nextMinutes,
          playerNeeds: nextPlayerNeeds,
        };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [simActivity]);

  // Cooking job progress & completion timer
  useEffect(() => {
    if (!activeCookingJob) {
      setCookingProgressPct(0);
      return;
    }

    const timer = window.setInterval(() => {
      const elapsed = Date.now() - activeCookingJob.startedAt;
      const pct = Math.min(100, Math.round((elapsed / activeCookingJob.durationMs) * 100));
      setCookingProgressPct(pct);

      if (elapsed >= activeCookingJob.durationMs) {
        window.clearInterval(timer);
        const recipe = COOKING_RECIPES.find((r) => r.id === activeCookingJob.recipeId);
        const finishedJob = activeCookingJob;
        setActiveCookingJob(null);
        setCookingProgressPct(0);

        if (!recipe) return;

        let servedOnSurface = false;
        if (finishedJob.serveOnTable) {
          setSavedRooms((prev) => {
            const targetRoomId: HouseRoomId = prev.rooms[prev.activeRoom].items.some((i) =>
              i.kind === 'wood-table' || i.kind === 'kitchen-counter' || i.kind === 'coffee-bar'
            )
              ? prev.activeRoom
              : 'dining';
            const roomState = prev.rooms[targetRoomId];
            const placedPlate = createCookedPlateOnSurface(
              roomState.items,
              recipe.servedKind,
              recipe.servedColor
            );
            if (!placedPlate) return prev;
            servedOnSurface = true;
            return {
              ...prev,
              rooms: {
                ...prev.rooms,
                [targetRoomId]: {
                  ...roomState,
                  items: [...roomState.items, placedPlate],
                },
              },
            };
          });
        }

        setCoins((c) => c + recipe.coinBonus);
        setHousehold((prev) => {
          const totalXp = prev.cookingXp + recipe.xpReward;
          const levelUps = Math.floor(totalXp / 100);
          const nextLevel = Math.min(5, prev.cookingLevel + levelUps);
          const nextXp = nextLevel >= 5 ? 100 : totalXp % 100;
          const hungerGain = servedOnSurface ? 16 : recipe.hungerRestore;
          const funGain = recipe.funRestore;

          const nextPartnerNeeds = finishedJob.forBoth
            ? {
                ...prev.partnerNeeds,
                hunger: clampNeed(prev.partnerNeeds.hunger + recipe.hungerRestore),
                fun: clampNeed(prev.partnerNeeds.fun + funGain),
                social: clampNeed(prev.partnerNeeds.social + 14),
              }
            : prev.partnerNeeds;

          return {
            ...prev,
            cookingLevel: nextLevel,
            cookingXp: nextXp,
            cookedMealsCount: prev.cookedMealsCount + 1,
            affection: finishedJob.forBoth
              ? Math.min(100, prev.affection + 5)
              : prev.affection,
            storyMemory: {
              ...prev.storyMemory,
              lastCookedDish: recipe.name,
            },
            playerNeeds: {
              ...prev.playerNeeds,
              hunger: clampNeed(prev.playerNeeds.hunger + hungerGain),
              fun: clampNeed(prev.playerNeeds.fun + funGain),
              social: clampNeed(
                prev.playerNeeds.social + (finishedJob.forBoth ? 12 : 0)
              ),
            },
            partnerNeeds: nextPartnerNeeds,
          };
        });

        playSimSound('cook', household.soundOn);
        showBubble('player', 'food', 4000);
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [
    activeCookingJob,
    household.soundOn,
    showBubble,
  ]);

  const handleStartPlaceNew = useCallback((kind: FurnitureKind) => {
    const cat = getCatalogItem(kind);
    setSelectedUid(null);
    setPlacingItem({
      mode: 'new',
      kind,
      color: cat.defaultColor,
      rotY: 0,
    });
  }, []);

  const handleBuyAndPlace = useCallback(
    (kind: FurnitureKind, price: number): boolean => {
      if (coins < price) return false;
      setCoins((c) => Math.max(0, c - price));
      setOwnedFurniture((prev) => ({
        ...prev,
        [kind]: (prev[kind] ?? 0) + 1,
      }));
      handleStartPlaceNew(kind);
      return true;
    },
    [coins, handleStartPlaceNew]
  );

  const handleCommitPlacement = useCallback(
    (target: PlacementTarget) => {
      if (!placingItem) return;
      if (placingItem.mode === 'new') {
        const newUid = `item-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 6)}`;
        const created: PlacedItem = {
          uid: newUid,
          kind: placingItem.kind,
          x: target.x,
          y: target.y,
          z: target.z,
          rotY: target.rotY,
          color: placingItem.color,
          supportUid: target.supportUid,
        };
        const cat = getCatalogItem(placingItem.kind);
        updateActiveRoom((prev) => {
          const nextState: MySimsHouseState = {
            ...prev,
            items: [...prev.items, created],
          };
          if (cat.paintTarget?.kind === 'wallpaper') {
            nextState.wallpaper = cat.paintTarget.value;
          } else if (cat.paintTarget?.kind === 'floor') {
            nextState.floor = cat.paintTarget.value;
          }
          return nextState;
        });
        setOwnedFurniture((prev) => {
          const count = prev[placingItem.kind] ?? 0;
          if (count <= 0) return prev;
          const next = { ...prev };
          if (count === 1) {
            delete next[placingItem.kind];
          } else {
            next[placingItem.kind] = count - 1;
          }
          return next;
        });
        setPlacingItem(null);
        setSelectedUid(newUid);
      } else if (placingItem.uid) {
        const movedUid = placingItem.uid;
        updateActiveRoom((prev) => ({
          ...prev,
          items: transformMovedItemAndChildren(prev.items, movedUid, target),
        }));
        setPlacingItem(null);
        setSelectedUid(movedUid);
      }
    },
    [placingItem, updateActiveRoom]
  );

  const handleRotateSelected = useCallback(() => {
    if (!selectedUid) return;
    updateActiveRoom((prev) => {
      const target = prev.items.find((i) => i.uid === selectedUid);
      if (!target) return prev;
      return {
        ...prev,
        items: transformMovedItemAndChildren(prev.items, selectedUid, {
          x: target.x,
          y: target.y,
          z: target.z,
          rotY: target.rotY + Math.PI / 4,
          supportUid: target.supportUid,
          supportLabel: '',
        }),
      };
    });
  }, [selectedUid, updateActiveRoom]);

  const handleToggleRoomLight = useCallback(() => {
    updateActiveRoom((prev) => ({
      ...prev,
      roomLightOn: prev.roomLightOn === false,
    }));
    playSimSound('click', household.soundOn);
  }, [household.soundOn, updateActiveRoom]);

  const handleChangeRoomLightColor = useCallback(
    (hex: string) => {
      updateActiveRoom((prev) => ({
        ...prev,
        roomLightOn: true,
        roomLightColor: hex,
      }));
    },
    [updateActiveRoom]
  );

  const handleToggleItemLamp = useCallback(
    (uid: string) => {
      updateActiveRoom((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.uid === uid
            ? { ...item, lightOn: item.lightOn === false }
            : item
        ),
      }));
      playSimSound('click', household.soundOn);
    },
    [household.soundOn, updateActiveRoom]
  );

  const handleStartCooking = useCallback(
    (recipe: CookingRecipe, _forBoth: boolean, serveOnTable: boolean) => {
      if (activeCookingJob) return;
      if (household.cookingLevel < recipe.minLevel) return;
      if (coins < recipe.cost) return;

      if (recipe.cost > 0) {
        setCoins((c) => Math.max(0, c - recipe.cost));
      }

      if (mySimScreen !== 'house') {
        setMySimScreen('house');
      }
      if (houseMode !== 'play') {
        setHouseMode('play');
      }

      setActiveCookingJob({
        recipeId: recipe.id,
        forBoth: false,
        serveOnTable,
        startedAt: Date.now(),
        durationMs: recipe.durationSec * 1000,
      });
      setCookingProgressPct(4);
      setCookingSignal((prev) => ({ nonce: (prev?.nonce ?? 0) + 1 }));
      playSimSound('click', household.soundOn);
      showBubble('player', 'cook', recipe.durationSec * 1000);
    },
    [
      activeCookingJob,
      coins,
      household.cookingLevel,
      household.soundOn,
      houseMode,
      mySimScreen,
      showBubble,
    ]
  );

  const handleItemConsumed = useCallback(
    (kind: FurnitureKind) => {
      const bonusMap: Partial<Record<FurnitureKind, { hunger: number; fun: number; energy: number }>> = {
        'banana-cake': { hunger: 32, fun: 20, energy: 4 },
        'fruit-bowl': { hunger: 22, fun: 10, energy: 4 },
        'tea-mug': { hunger: 8, fun: 12, energy: 14 },
        'espresso-maker': { hunger: 6, fun: 10, energy: 22 },
        'dinner-plates': { hunger: 38, fun: 14, energy: 2 },
        'soup-pot': { hunger: 42, fun: 14, energy: 6 },
      };
      const effect = bonusMap[kind] || { hunger: 20, fun: 10, energy: 4 };

      setHousehold((prev) => ({
        ...prev,
        playerNeeds: {
          ...prev.playerNeeds,
          hunger: clampNeed(prev.playerNeeds.hunger + effect.hunger),
          fun: clampNeed(prev.playerNeeds.fun + effect.fun),
          energy: clampNeed(prev.playerNeeds.energy + effect.energy),
        },
      }));
      playSimSound('happy', household.soundOn);
      showBubble(
        'player',
        kind === 'tea-mug' || kind === 'espresso-maker' ? 'coffee' : 'food',
        3600
      );
    },
    [household.soundOn, showBubble]
  );

  const handleQuickSleep = useCallback(() => {
    const rooms = roomsRef.current;
    const targetBedRoom: HouseRoomId = rooms[activeRoom]?.items.some(
      (i) => i.kind === 'cozy-bed'
    )
      ? activeRoom
      : (['bedroom', 'living', 'dining', 'bathroom', 'studio'] as HouseRoomId[]).find(
          (rid) => rooms[rid]?.items.some((i) => i.kind === 'cozy-bed')
        ) || 'bedroom';

    setPhoneOpen(false);
    setTownSelectedLandmark(null);
    setMySimScreen('house');
    setHouseMode('play');
    setPlacingItem(null);
    setSelectedUid(null);
    setSavedRooms((prev) => ({ ...prev, activeRoom: targetBedRoom }));
    setHousehold((prev) => ({
      ...prev,
      simRooms: {
        ...(prev.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms),
        player: targetBedRoom,
      },
    }));
    playSimSound('sleep', household.soundOn);
    window.setTimeout(() => {
      setSleepSignal((prev) => ({ nonce: (prev?.nonce ?? 0) + 1 }));
      showBubble('player', 'sleep', 3500);
    }, 120);
  }, [activeRoom, household.soundOn, showBubble]);

  const handleEnterHouseRoom1 = useCallback(() => {
    setPlacingItem(null);
    setSelectedUid(null);
    setNearTv(null);
    setNearWallSwitch(false);
    setNearLamp(null);
    setTownSelectedLandmark(null);
    setSimActivity(null);
    setSavedRooms((prev) => ({ ...prev, activeRoom: 'living' }));
    setHousehold((prev) => ({
      ...prev,
      simRooms: {
        ...(prev.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms),
        player: 'living',
      },
    }));
    setMySimScreen('house');
    playSimSound('click', household.soundOn);
  }, [household.soundOn]);

  return (
    <main
      className={`relative h-full w-full overflow-hidden ${
        mySimScreen === 'house'
          ? 'bg-[#2E2219]'
          : mySimScreen === 'yard'
          ? 'bg-[#CBE8F8]'
          : mySimScreen === 'town'
          ? 'bg-[#73B55C]'
          : mySimScreen === 'dance'
          ? 'bg-[#67B7ED]'
          : 'bg-[#473A2C]'
      }`}
    >
      {mySimScreen === 'house' ? (
        <MySimsHouseViewport3D
          activeRoom={activeRoom}
          houseState={houseState}
          simConfig={household.player}
          partnerConfig={household.partner}
          puppyConfig={household.puppy}
          controlledSim="player"
          companionMode="free"
          simRooms={household.simRooms}
          autonomousDesiredActivity={null}
          playerNeeds={household.playerNeeds}
          partnerNeeds={household.partnerNeeds}
          simAction={houseSimAction}
          mode={houseMode}
          selectedUid={selectedUid}
          placingItem={placingItem}
          gridSnap={gridSnap}
          cookingActive={Boolean(activeCookingJob)}
          cookingSignal={cookingSignal}
          sleepSignal={sleepSignal}
          socialPulse={socialPulse}
          speechBubbles={speechBubbles}
          tvToggleSignal={tvToggleSignal}
          onSelectItem={setSelectedUid}
          onCommitPlacement={handleCommitPlacement}
          onCancelPlacement={() => setPlacingItem(null)}
          onHoverSupportChange={() => {}}
          onNearTvStateChange={setNearTv}
          onNearSwitchChange={setNearWallSwitch}
          onNearLampChange={setNearLamp}
          onToggleRoomLight={handleToggleRoomLight}
          onToggleItemLamp={handleToggleItemLamp}
          onRotatePlacing={() =>
            setPlacingItem((prev) =>
              prev ? { ...prev, rotY: prev.rotY + Math.PI / 4 } : null
            )
          }
          onCookingAreaClick={() => {
            setHouseMode('play');
            setPhoneApp('cooking');
            setPhoneOpen(true);
          }}
          onSimActivityChange={setSimActivity}
          onItemConsumed={handleItemConsumed}
        />
      ) : mySimScreen === 'yard' ? (
        <MySimsYardViewport3D
          simConfig={household.player}
          partnerConfig={household.partner}
          puppyConfig={household.puppy}
          controlledSim="player"
          speechBubbles={speechBubbles}
          socialPulse={socialPulse}
          onEnterHouse={handleEnterHouseRoom1}
          onSignboardClick={() => {
            showBubble('player', 'star', 2600);
            playSimSound('click', household.soundOn);
          }}
        />
      ) : mySimScreen === 'town' ? (
        <MySimsTownViewport3D
          simConfig={household.player}
          partnerConfig={household.partner}
          puppyConfig={household.puppy}
          controlledSim="player"
          speechBubbles={speechBubbles}
          socialPulse={socialPulse}
          selectedLandmark={townSelectedLandmark}
          onSelectLandmark={setTownSelectedLandmark}
          onEnterDanceRoom={() => {
            setTownSelectedLandmark(null);
            setMySimScreen('dance');
          }}
          onNpcGreet={(npcName) => {
            showBubble('player', 'smile', 2800);
            playSimSound('happy', household.soundOn);
            void npcName;
          }}
        />
      ) : mySimScreen === 'dance' ? (
        <>
          <MySimsDanceViewport3D
            simConfig={household.player}
            bpm={danceStageState.bpm}
            songStyle={danceStageState.songStyle}
            accentColor={danceStageState.accentColor}
            stageTheme={danceStageTheme}
            partnerOption={dancePartnerOption}
            partnerSeed={dancePartnerSeed}
            isPlaying={danceStageState.isPlaying}
            isBreak={danceStageState.isBreak}
            roundPhase={danceStageState.roundPhase}
            combo={danceStageState.combo}
            lastJudgmentSignal={danceStageState.lastJudgmentSignal}
          />
          <DanceRoomOverlayHUD
            soundOn={household.soundOn}
            coins={coins}
            selectedSongId={danceSongId}
            danceMode={danceMode}
            difficulty={danceDifficulty}
            stageTheme={danceStageTheme}
            partnerOption={dancePartnerOption}
            onSelectSongId={setDanceSongId}
            onChangeMode={(mode) => {
              setDanceMode(mode);
              if (mode === '4k') {
                setDanceDifficulty('normal');
              }
            }}
            onChangeDifficulty={setDanceDifficulty}
            onChangeStageTheme={setDanceStageTheme}
            onChangePartnerOption={(opt) => {
              setDancePartnerOption(opt);
              if (opt === 'random') {
                setDancePartnerSeed((s) => s + 1);
              }
            }}
            onToggleSound={() =>
              setHousehold((prev) => ({ ...prev, soundOn: !prev.soundOn }))
            }
            onExitDanceRoom={() => setMySimScreen('town')}
            onEarnCoins={(amount) => setCoins((c) => c + amount)}
            onPlayingStateChange={setDanceStageState}
          />
        </>
      ) : (
        <MySimsViewport3D
          config={household.player}
          action={wardrobeAction}
          cameraView="full"
          panelOpen={phoneOpen}
        />
      )}

      <MySimsHouseHUD
        screen={mySimScreen}
        activeRoom={activeRoom}
        houseState={houseState}
        household={household}
        activeCookingJob={activeCookingJob}
        cookingProgressPct={cookingProgressPct}
        simActivity={simActivity}
        simConfig={household.player}
        houseSimAction={houseSimAction}
        wardrobeAction={wardrobeAction}
        mode={houseMode}
        selectedItem={selectedItem}
        placingItem={placingItem}
        gridSnap={gridSnap}
        coins={coins}
        gems={gems}
        ownedFurniture={ownedFurniture}
        phoneOpen={phoneOpen}
        phoneApp={phoneApp}
        selectedTownLandmark={townSelectedLandmark}
        nearTv={nearTv}
        nearWallSwitch={nearWallSwitch}
        nearLamp={nearLamp}
        onToggleRoomLight={handleToggleRoomLight}
        onChangeRoomLightColor={handleChangeRoomLightColor}
        onToggleItemLamp={handleToggleItemLamp}
        onToggleNearTv={(uid) =>
          setTvToggleSignal((prev) => ({ uid, nonce: (prev?.nonce ?? 0) + 1 }))
        }
        onSetPhoneOpen={setPhoneOpen}
        onSetPhoneApp={setPhoneApp}
        onClearTownLandmark={() => setTownSelectedLandmark(null)}
        onChangeScreen={(nextScreen) => {
          setPlacingItem(null);
          setSelectedUid(null);
          setNearTv(null);
          setNearWallSwitch(false);
          setNearLamp(null);
          if (nextScreen !== 'town') {
            setTownSelectedLandmark(null);
          }
          setMySimScreen(nextScreen);
        }}
        onEnterHouseRoom1={handleEnterHouseRoom1}
        onSelectRoom={(nextRoom) => {
          setPlacingItem(null);
          setSelectedUid(null);
          setNearTv(null);
          setNearWallSwitch(false);
          setNearLamp(null);
          setSimActivity(null);
          setSavedRooms((prev) => ({ ...prev, activeRoom: nextRoom }));
          setHousehold((prev) => ({
            ...prev,
            simRooms: {
              ...(prev.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms),
              player: nextRoom,
            },
          }));
        }}
        onChangeMode={(nextMode) => {
          setHouseMode(nextMode);
          if (nextMode === 'play') {
            setPlacingItem(null);
            setSelectedUid(null);
          }
        }}
        onSetHouseSimAction={setHouseSimAction}
        onSetWardrobeAction={setWardrobeAction}
        onUpdateSimConfig={(patch) =>
          setHousehold((prev) => ({
            ...prev,
            player: { ...prev.player, ...patch },
          }))
        }
        onLoadSimPreset={(preset) =>
          setHousehold((prev) => ({
            ...prev,
            player: {
              ...preset,
              displayName: prev.player.displayName || preset.displayName,
            },
          }))
        }
        onToggleGridSnap={() => setGridSnap((v) => !v)}
        onAddBonusCoins={(amount) => setCoins((c) => c + amount)}
        onBuyAndPlace={handleBuyAndPlace}
        onStartPlaceNew={handleStartPlaceNew}
        onStartMoveSelected={() => {
          if (!selectedItem) return;
          setPlacingItem({
            mode: 'move',
            uid: selectedItem.uid,
            kind: selectedItem.kind,
            color: selectedItem.color,
            rotY: selectedItem.rotY,
          });
        }}
        onRotateSelected={handleRotateSelected}
        onRecolorSelected={(color) => {
          if (!selectedUid) return;
          updateActiveRoom((prev) => ({
            ...prev,
            items: prev.items.map((item) =>
              item.uid === selectedUid ? { ...item, color } : item
            ),
          }));
        }}
        onDeleteSelected={() => {
          if (!selectedUid) return;
          const delUid = selectedUid;
          const removedItem = houseState.items.find((i) => i.uid === delUid);
          if (removedItem) {
            setOwnedFurniture((prev) => ({
              ...prev,
              [removedItem.kind]: (prev[removedItem.kind] ?? 0) + 1,
            }));
          }
          const roomId = activeRoom;
          setSelectedUid(null);
          updateActiveRoom((prev) => {
            const removed = prev.items.find((i) => i.uid === delUid);
            const nextItems = removeItemSafely(prev.items, delUid);
            const removedCat = removed ? getCatalogItem(removed.kind) : null;
            if (!removedCat?.paintTarget) {
              return { ...prev, items: nextItems };
            }
            const pKind = removedCat.paintTarget.kind;
            const remainingMatch = [...nextItems]
              .reverse()
              .map((it) => getCatalogItem(it.kind).paintTarget)
              .find((pt) => pt && pt.kind === pKind);
            if (pKind === 'wallpaper') {
              return {
                ...prev,
                items: nextItems,
                wallpaper:
                  remainingMatch && remainingMatch.kind === 'wallpaper'
                    ? remainingMatch.value
                    : DEFAULT_ROOMS_STATE[roomId].wallpaper,
              };
            }
            return {
              ...prev,
              items: nextItems,
              floor:
                remainingMatch && remainingMatch.kind === 'floor'
                  ? remainingMatch.value
                  : DEFAULT_ROOMS_STATE[roomId].floor,
            };
          });
        }}
        onDeselectItem={() => setSelectedUid(null)}
        onRotatePlacing={() =>
          setPlacingItem((prev) =>
            prev ? { ...prev, rotY: prev.rotY + Math.PI / 4 } : null
          )
        }
        onCancelPlacement={() => setPlacingItem(null)}
        onChangeWallpaper={(wallpaper) =>
          updateActiveRoom((prev) => ({ ...prev, wallpaper }))
        }
        onChangeFloor={(floor) =>
          updateActiveRoom((prev) => ({ ...prev, floor }))
        }
        onStartCooking={handleStartCooking}
        onToggleSound={() =>
          setHousehold((prev) => ({ ...prev, soundOn: !prev.soundOn }))
        }
        onQuickSleep={handleQuickSleep}
      />
    </main>
  );
}
