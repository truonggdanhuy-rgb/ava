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
import { FashionShoppingModal, ShoppingTab } from './components/FashionShoppingModal';
import { MountBagModal } from './components/MountBagModal';
import { MountShowroomModal } from './components/MountShowroomModal';
import { MySimsDanceViewport3D } from './components/MySimsDanceViewport3D';
import { MySimsTownViewport3D } from './components/MySimsTownViewport3D';
import { MySimsViewport3D } from './components/MySimsViewport3D';
import { MySimsYardViewport3D } from './components/MySimsYardViewport3D';
import {
  CoopPanelModal,
  DeliveryOrderModal,
  FarmBagModal,
  PotRadialMenu,
  WoodStoveModal,
  YardExteriorModal,
  YardFurnitureDrawer,
  YardShopModal,
} from './components/YardFarmModals';
import {
  DanceDifficulty,
  DanceJudgment,
  DanceMode,
  DancePartnerOption,
  DanceSongStyle,
  DanceStageTheme,
  DEFAULT_DANCE_SONGS,
} from './types/danceMusic';
import {
  getTownQualityPreference,
  setTownQualityPreference,
  TownQualityPreference,
} from './three/townOptimizer';
import { TownLandmarkInfo } from './types/mysimsTown';
import {
  DEFAULT_OWNED_MOUNTS,
  MountId,
  MountSpec,
  normalizeActiveMount,
  normalizeOwnedMounts,
} from './types/mounts';
import {
  DEFAULT_OWNED_WARDROBE,
  MySimAction,
  MySimConfig,
  normalizeOwnedWardrobe,
  OwnedWardrobe,
  ShopBottomListing,
  ShopHatListing,
  ShopSetListing,
  ShopShoeListing,
  ShopTopListing,
  unlockShopSet,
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
  ADULT_SICK_CHANCE,
  advanceDeliveryOrder,
  advanceYardAnimals,
  advanceYardCooking,
  ANIMAL_SPECS,
  canFulfillDeliveryOrder,
  consumeIngredientsForDish,
  createBabyAnimal,
  CROP_HARVEST_YIELD,
  CropKind,
  DEFAULT_EXTERIOR_STYLE,
  DEFAULT_OWNED_EXTERIOR,
  DISH_BAG_STEP,
  DISH_CATALOG_MAP,
  DishKind,
  FarmAnimalSpecies,
  FarmSupplyKind,
  FEED_DURATION_MS,
  FENCE_STYLE_CATALOG,
  FenceStyleId,
  formatShortDuration,
  GATE_STYLE_CATALOG,
  GateStyleId,
  getAllDishesSellValue,
  getAllProductsSellValue,
  getCoopSpecies,
  getCropSpec,
  getCropStage,
  getFeedKindForSpecies,
  getNextDishBagUpgradePrice,
  getNextPotPrice,
  getProductLabel,
  getProductSellPrice,
  getTotalPotCount,
  getTotalProductCount,
  getYardCatalogItem,
  hasIngredientsForDish,
  isCoopKind,
  isStoveBlockedByFullBag,
  isYardSpotValid,
  makeDefaultYardFarmState,
  MAX_STOVE_SLOTS,
  normalizeYardFarmState,
  ORDER_COOLDOWN_MS,
  PlacingYardDraft,
  refundIngredientsForDish,
  SellableProductKind,
  SIGN_STYLE_CATALOG,
  SignStyleId,
  StoredYardCoop,
  StoredYardPot,
  SUPPLY_PRICES,
  YardFarmState,
  YardItemKind,
} from './types/mysimsYardFarm';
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
const MYSIMS_TEST_COINS_9000_KEY = 'chibi_island_mysims_test_coins_9000_v1';
const MYSIMS_GEMS_KEY = 'chibi_island_mysims_gems_v1';
const MYSIMS_OWNED_BAG_KEY = 'chibi_island_mysims_bag_v1';
const MYSIMS_WARDROBE_OWNED_KEY = 'chibi_island_mysims_wardrobe_owned_v1';
const MYSIMS_MOUNTS_OWNED_KEY = 'chibi_island_mysims_mounts_v1';
const MYSIMS_ACTIVE_MOUNT_KEY = 'chibi_island_mysims_active_mount_v1';
const MYSIMS_HOUSEHOLD_KEY = 'chibi_island_mysims_household_v1';
const MYSIMS_YARD_FARM_KEY = 'chibi_island_mysims_yard_farm_v1';

const DEFAULT_TEST_COINS = 9000;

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
    const parsed = raw !== null ? Number(raw) : NaN;
    const current = Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_TEST_COINS;
    if (localStorage.getItem(MYSIMS_TEST_COINS_9000_KEY) !== '1') {
      localStorage.setItem(MYSIMS_TEST_COINS_9000_KEY, '1');
      return Math.max(current, DEFAULT_TEST_COINS);
    }
    return current;
  } catch {
    return DEFAULT_TEST_COINS;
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

function loadSavedOwnedWardrobe(): OwnedWardrobe {
  try {
    const raw = localStorage.getItem(MYSIMS_WARDROBE_OWNED_KEY);
    if (!raw) return { ...DEFAULT_OWNED_WARDROBE };
    return normalizeOwnedWardrobe(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_OWNED_WARDROBE };
  }
}

function loadSavedOwnedMounts(): MountId[] {
  try {
    const raw = localStorage.getItem(MYSIMS_MOUNTS_OWNED_KEY);
    if (!raw) return [...DEFAULT_OWNED_MOUNTS];
    return normalizeOwnedMounts(JSON.parse(raw));
  } catch {
    return [...DEFAULT_OWNED_MOUNTS];
  }
}

function loadSavedActiveMount(owned: MountId[]): MountId | null {
  try {
    const raw = localStorage.getItem(MYSIMS_ACTIVE_MOUNT_KEY);
    return normalizeActiveMount(raw, owned);
  } catch {
    return null;
  }
}

function loadSavedYardFarm(): YardFarmState {
  try {
    const raw = localStorage.getItem(MYSIMS_YARD_FARM_KEY);
    if (!raw) return makeDefaultYardFarmState();
    const now = Date.now();
    const a = advanceYardAnimals(normalizeYardFarmState(JSON.parse(raw)), now);
    const c = advanceYardCooking(a, now).state;
    return advanceDeliveryOrder(c, now).state;
  } catch {
    return makeDefaultYardFarmState();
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
  const [qualityPref, setQualityPref] = useState<TownQualityPreference>(() =>
    getTownQualityPreference()
  );
  const [townWarpRequest, setTownWarpRequest] = useState<{
    dest: 'shrine';
    nonce: number;
  } | null>(null);

  const handleChangeQualityPref = useCallback((next: TownQualityPreference) => {
    setTownQualityPreference(next);
    setQualityPref(next);
  }, []);

  // Yard farming & livestock economy (persisted in localStorage)
  const [yardFarm, setYardFarm] = useState<YardFarmState>(loadSavedYardFarm);
  const [yardMode, setYardMode] = useState<'play' | 'build'>('play');
  const [selectedYardUid, setSelectedYardUid] = useState<string | null>(null);
  const [placingYardItem, setPlacingYardItem] = useState<PlacingYardDraft | null>(null);
  const [yardGridSnap, setYardGridSnap] = useState<boolean>(true);
  const [yardDrawerOpen, setYardDrawerOpen] = useState<boolean>(false);
  const [yardShopOpen, setYardShopOpen] = useState<boolean>(false);
  const [farmBagOpen, setFarmBagOpen] = useState<boolean>(false);
  const [stoveOpen, setStoveOpen] = useState<boolean>(false);
  const [orderOpen, setOrderOpen] = useState<boolean>(false);
  const [exteriorOpen, setExteriorOpen] = useState<boolean>(false);
  const [cartLeaveNonce, setCartLeaveNonce] = useState<number>(0);
  const [openCoopUid, setOpenCoopUid] = useState<string | null>(null);
  const [activePotMenu, setActivePotMenu] = useState<{
    uid: string;
    x: number;
    y: number;
  } | null>(null);
  const [spoiledNoticeAnimalId, setSpoiledNoticeAnimalId] = useState<string | null>(null);
  const [yardToast, setYardToast] = useState<{
    text: string;
    tone: 'good' | 'warn' | 'sick';
  } | null>(null);
  const yardToastTimerRef = useRef<number | null>(null);
  const spoiledTimerRef = useRef<number | null>(null);

  const showYardToast = useCallback(
    (text: string, tone: 'good' | 'warn' | 'sick' = 'good') => {
      setYardToast({ text, tone });
      if (yardToastTimerRef.current !== null) {
        window.clearTimeout(yardToastTimerRef.current);
      }
      yardToastTimerRef.current = window.setTimeout(() => setYardToast(null), 3200);
    },
    []
  );

  useEffect(() => {
    try {
      localStorage.setItem(MYSIMS_YARD_FARM_KEY, JSON.stringify(yardFarm));
    } catch {
      // Ignore storage quota errors
    }
  }, [yardFarm]);

  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      setYardFarm((prev) => {
        let next = advanceYardAnimals(prev, now);
        const cookRes = advanceYardCooking(next, now);
        next = cookRes.state;
        const ordRes = advanceDeliveryOrder(next, now);
        next = ordRes.state;
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (mySimScreen !== 'yard' || phoneOpen) {
      setActivePotMenu(null);
    }
  }, [mySimScreen, phoneOpen]);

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
  const [ownedWardrobe, setOwnedWardrobe] = useState<OwnedWardrobe>(loadSavedOwnedWardrobe);
  const [shoppingOpen, setShoppingOpen] = useState<boolean>(false);
  const [shoppingTab, setShoppingTab] = useState<ShoppingTab>('set');
  const [ownedMounts, setOwnedMounts] = useState<MountId[]>(loadSavedOwnedMounts);
  const [activeMount, setActiveMount] = useState<MountId | null>(() =>
    loadSavedActiveMount(loadSavedOwnedMounts())
  );
  const [showroomOpen, setShowroomOpen] = useState<boolean>(false);
  const [mountBagOpen, setMountBagOpen] = useState<boolean>(false);
  const [isRidingMount, setIsRidingMount] = useState<boolean>(false);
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

  useEffect(() => {
    try {
      localStorage.setItem(MYSIMS_WARDROBE_OWNED_KEY, JSON.stringify(ownedWardrobe));
    } catch {
      // Ignore storage errors
    }
  }, [ownedWardrobe]);

  const handleBuyShopSet = useCallback(
    (listing: ShopSetListing): boolean => {
      if (ownedWardrobe.sets.includes(listing.id) || coins < listing.price) return false;
      setCoins((c) => Math.max(0, c - listing.price));
      setOwnedWardrobe((prev) => unlockShopSet(prev, listing));
      showYardToast(`Đã mua ${listing.label}! Đã mở khóa từng món trong Tủ đồ.`, 'good');
      showBubble('player', 'star', 2600);
      playSimSound('happy', household.soundOn);
      return true;
    },
    [coins, household.soundOn, ownedWardrobe.sets, showBubble, showYardToast]
  );

  const handleBuyShopTop = useCallback(
    (listing: ShopTopListing): boolean => {
      if (ownedWardrobe.tops.includes(listing.id) || coins < listing.price) return false;
      setCoins((c) => Math.max(0, c - listing.price));
      setOwnedWardrobe((prev) => ({
        ...prev,
        tops: Array.from(new Set([...prev.tops, listing.id])),
      }));
      showYardToast(`Đã mua ${listing.label}! Mở Tủ đồ → Áo để mặc.`, 'good');
      showBubble('player', 'star', 2400);
      playSimSound('happy', household.soundOn);
      return true;
    },
    [coins, household.soundOn, ownedWardrobe.tops, showBubble, showYardToast]
  );

  const handleBuyShopBottom = useCallback(
    (listing: ShopBottomListing): boolean => {
      if (ownedWardrobe.bottoms.includes(listing.id) || coins < listing.price) return false;
      setCoins((c) => Math.max(0, c - listing.price));
      setOwnedWardrobe((prev) => ({
        ...prev,
        bottoms: Array.from(new Set([...prev.bottoms, listing.id])),
      }));
      showYardToast(`Đã mua ${listing.label}! Mở Tủ đồ → Quần/Váy để mặc.`, 'good');
      showBubble('player', 'star', 2400);
      playSimSound('happy', household.soundOn);
      return true;
    },
    [coins, household.soundOn, ownedWardrobe.bottoms, showBubble, showYardToast]
  );

  const handleBuyShopHat = useCallback(
    (listing: ShopHatListing): boolean => {
      if ((ownedWardrobe.hats ?? []).includes(listing.id) || coins < listing.price) return false;
      setCoins((c) => Math.max(0, c - listing.price));
      setOwnedWardrobe((prev) => ({
        ...prev,
        hats: Array.from(new Set([...(prev.hats ?? []), listing.id])),
      }));
      showYardToast(`Đã mua ${listing.label}! Mở Tủ đồ → Đầu để đội.`, 'good');
      showBubble('player', 'star', 2400);
      playSimSound('happy', household.soundOn);
      return true;
    },
    [coins, household.soundOn, ownedWardrobe.hats, showBubble, showYardToast]
  );

  const handleBuyShopShoe = useCallback(
    (listing: ShopShoeListing): boolean => {
      if (ownedWardrobe.shoes.includes(listing.id) || coins < listing.price) return false;
      setCoins((c) => Math.max(0, c - listing.price));
      setOwnedWardrobe((prev) => ({
        ...prev,
        shoes: Array.from(new Set([...prev.shoes, listing.id])),
      }));
      showYardToast(`Đã mua ${listing.label}! Mở Tủ đồ → Chân để mang.`, 'good');
      showBubble('player', 'star', 2400);
      playSimSound('happy', household.soundOn);
      return true;
    },
    [coins, household.soundOn, ownedWardrobe.shoes, showBubble, showYardToast]
  );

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
    if (placingYardItem?.movingSnapshot) {
      const snap = placingYardItem.movingSnapshot;
      setYardFarm((prev) => ({ ...prev, items: [...prev.items, snap] }));
    }
    setPlacingYardItem(null);
    setSelectedYardUid(null);
    setYardMode('play');
    setYardDrawerOpen(false);
    setYardShopOpen(false);
    setFarmBagOpen(false);
    setOpenCoopUid(null);
    setActivePotMenu(null);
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
  }, [household.soundOn, placingYardItem]);

  const resetYardSession = useCallback(() => {
    if (placingYardItem?.movingSnapshot) {
      const snap = placingYardItem.movingSnapshot;
      setYardFarm((prev) => ({ ...prev, items: [...prev.items, snap] }));
    }
    setPlacingYardItem(null);
    setSelectedYardUid(null);
    setYardMode('play');
    setYardDrawerOpen(false);
    setYardShopOpen(false);
    setFarmBagOpen(false);
    setStoveOpen(false);
    setOrderOpen(false);
    setExteriorOpen(false);
    setOpenCoopUid(null);
    setActivePotMenu(null);
  }, [placingYardItem]);

  const selectedYardItem = yardFarm.items.find((i) => i.uid === selectedYardUid) ?? null;
  const openCoopItem = yardFarm.items.find((i) => i.uid === openCoopUid) ?? null;
  const activePotItem = activePotMenu
    ? yardFarm.items.find(
        (i) => i.uid === activePotMenu.uid && i.kind === 'terracotta-pot'
      ) ?? null
    : null;
  const yardProductTotal = getTotalProductCount(yardFarm.products);

  const handleCancelYardPlacement = useCallback(() => {
    if (placingYardItem?.movingSnapshot) {
      const snap = placingYardItem.movingSnapshot;
      setYardFarm((prev) => ({ ...prev, items: [...prev.items, snap] }));
      setSelectedYardUid(snap.uid);
    }
    setPlacingYardItem(null);
  }, [placingYardItem]);

  const handleStartPlaceYardFromBag = useCallback(
    (kind: YardItemKind) => {
      if ((yardFarm.bag[kind] ?? 0) <= 0) return;
      if (placingYardItem?.movingSnapshot) {
        const snap = placingYardItem.movingSnapshot;
        setYardFarm((prev) => ({ ...prev, items: [...prev.items, snap] }));
      }
      setSelectedYardUid(null);
      setYardMode('build');
      setPlacingYardItem({ kind, rotY: 0 });
    },
    [yardFarm.bag, placingYardItem]
  );

  const handleStartPlaceStoredCoop = useCallback(
    (coop: StoredYardCoop) => {
      if (placingYardItem?.movingSnapshot) {
        const snap = placingYardItem.movingSnapshot;
        setYardFarm((prev) => ({ ...prev, items: [...prev.items, snap] }));
      }
      setSelectedYardUid(null);
      setYardMode('build');
      setPlacingYardItem({
        kind: coop.kind,
        rotY: 0,
        storedCoopUid: coop.uid,
        storedAnimals: coop.animals,
      });
    },
    [placingYardItem]
  );

  const handleStartPlaceStoredPot = useCallback(
    (pot: StoredYardPot) => {
      if (placingYardItem?.movingSnapshot) {
        const snap = placingYardItem.movingSnapshot;
        setYardFarm((prev) => ({ ...prev, items: [...prev.items, snap] }));
      }
      setSelectedYardUid(null);
      setYardMode('build');
      setPlacingYardItem({
        kind: 'terracotta-pot',
        rotY: 0,
        storedPotUid: pot.uid,
        storedCrop: pot.crop,
      });
    },
    [placingYardItem]
  );

  const handleStartMoveSelectedYard = useCallback(() => {
    if (!selectedYardItem) return;
    setYardFarm((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.uid !== selectedYardItem.uid),
    }));
    setSelectedYardUid(null);
    setPlacingYardItem({
      kind: selectedYardItem.kind,
      rotY: selectedYardItem.rotY,
      movingFromUid: selectedYardItem.uid,
      movingSnapshot: selectedYardItem,
    });
  }, [selectedYardItem]);

  const handleCommitYardPlacement = useCallback(
    (x: number, z: number, rotY: number) => {
      if (!placingYardItem) return;
      const rx = Number(x.toFixed(2));
      const rz = Number(z.toFixed(2));
      if (!isYardSpotValid(placingYardItem.kind, rx, rz, rotY, yardFarm.items)) return;

      if (placingYardItem.movingSnapshot) {
        const moved = { ...placingYardItem.movingSnapshot, x: rx, z: rz, rotY };
        setYardFarm((prev) => ({ ...prev, items: [...prev.items, moved] }));
        setPlacingYardItem(null);
        setSelectedYardUid(moved.uid);
        playSimSound('click', household.soundOn);
        return;
      }

      if (placingYardItem.storedCoopUid) {
        const restored = {
          uid: placingYardItem.storedCoopUid,
          kind: placingYardItem.kind,
          x: rx,
          z: rz,
          rotY,
          animals: placingYardItem.storedAnimals ?? [],
        };
        setYardFarm((prev) => ({
          ...prev,
          items: [...prev.items, restored],
          storedCoops: prev.storedCoops.filter((c) => c.uid !== placingYardItem.storedCoopUid),
        }));
        setPlacingYardItem(null);
        setSelectedYardUid(restored.uid);
        playSimSound('click', household.soundOn);
        return;
      }

      if (placingYardItem.storedPotUid && placingYardItem.storedCrop) {
        const restored = {
          uid: placingYardItem.storedPotUid,
          kind: 'terracotta-pot' as const,
          x: rx,
          z: rz,
          rotY,
          crop: placingYardItem.storedCrop,
        };
        setYardFarm((prev) => ({
          ...prev,
          items: [...prev.items, restored],
          storedPots: prev.storedPots.filter((p) => p.uid !== placingYardItem.storedPotUid),
        }));
        setPlacingYardItem(null);
        setSelectedYardUid(restored.uid);
        playSimSound('click', household.soundOn);
        return;
      }

      const kind = placingYardItem.kind;
      const currentCount = yardFarm.bag[kind] ?? 0;
      if (currentCount <= 0) {
        setPlacingYardItem(null);
        return;
      }
      const placed = {
        uid: `y-${kind}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
        kind,
        x: rx,
        z: rz,
        rotY,
      };
      const nextCount = currentCount - 1;
      setYardFarm((prev) => {
        const nextBag = { ...prev.bag };
        if (nextCount <= 0) {
          delete nextBag[kind];
        } else {
          nextBag[kind] = nextCount;
        }
        return { ...prev, items: [...prev.items, placed], bag: nextBag };
      });
      playSimSound('click', household.soundOn);
      if (nextCount <= 0) {
        setPlacingYardItem(null);
        setSelectedYardUid(placed.uid);
      }
    },
    [placingYardItem, yardFarm, household.soundOn]
  );

  const handleRotateSelectedYard = useCallback(() => {
    if (!selectedYardItem) return;
    const nextRot = selectedYardItem.rotY + Math.PI / 4;
    if (
      !isYardSpotValid(
        selectedYardItem.kind,
        selectedYardItem.x,
        selectedYardItem.z,
        nextRot,
        yardFarm.items,
        selectedYardItem.uid
      )
    ) {
      showYardToast('Không đủ chỗ xoay ở đây, hãy di chuyển ra chỗ rộng hơn.', 'warn');
      return;
    }
    setYardFarm((prev) => ({
      ...prev,
      items: prev.items.map((i) =>
        i.uid === selectedYardItem.uid ? { ...i, rotY: nextRot } : i
      ),
    }));
    playSimSound('click', household.soundOn);
  }, [selectedYardItem, yardFarm.items, household.soundOn, showYardToast]);

  const handleStoreSelectedYard = useCallback(() => {
    if (!selectedYardItem) return;
    setYardFarm((prev) => {
      const remaining = prev.items.filter((i) => i.uid !== selectedYardItem.uid);
      if (isCoopKind(selectedYardItem.kind)) {
        return {
          ...prev,
          items: remaining,
          storedCoops: [
            ...prev.storedCoops,
            {
              uid: selectedYardItem.uid,
              kind: selectedYardItem.kind,
              animals: selectedYardItem.animals ?? [],
            },
          ],
        };
      }
      if (selectedYardItem.kind === 'terracotta-pot' && selectedYardItem.crop) {
        return {
          ...prev,
          items: remaining,
          storedPots: [
            ...prev.storedPots,
            {
              uid: selectedYardItem.uid,
              crop: selectedYardItem.crop,
            },
          ],
        };
      }
      return {
        ...prev,
        items: remaining,
        bag: {
          ...prev.bag,
          [selectedYardItem.kind]: (prev.bag[selectedYardItem.kind] ?? 0) + 1,
        },
      };
    });
    if (openCoopUid === selectedYardItem.uid) setOpenCoopUid(null);
    if (activePotMenu?.uid === selectedYardItem.uid) setActivePotMenu(null);
    setSelectedYardUid(null);
    playSimSound('click', household.soundOn);
  }, [selectedYardItem, openCoopUid, activePotMenu, household.soundOn]);

  const handleBuyPot = useCallback(() => {
    const price = getNextPotPrice(yardFarm);
    if (price === null || coins < price) return;
    const nextTotal = getTotalPotCount(yardFarm) + 1;
    setCoins((c) => c - price);
    setYardFarm((prev) => ({
      ...prev,
      bag: {
        ...prev.bag,
        'terracotta-pot': (prev.bag['terracotta-pot'] ?? 0) + 1,
      },
    }));
    playSimSound('happy', household.soundOn);
    showYardToast(`Đã mua Chậu đất nung (${nextTotal}/24) · Vào Nội thất sân để đặt.`);
  }, [yardFarm, coins, household.soundOn, showYardToast]);

  const handleBuySupply = useCallback(
    (kind: FarmSupplyKind, qty: number) => {
      const cost = SUPPLY_PRICES[kind] * qty;
      if (coins < cost) return;
      setCoins((c) => c - cost);
      setYardFarm((prev) => ({
        ...prev,
        supplies: {
          ...prev.supplies,
          [kind]: prev.supplies[kind] + qty,
        },
      }));
      playSimSound('happy', household.soundOn);
      showYardToast(
        kind === 'chickenFeed'
          ? `Đã mua +${qty} túi thức ăn gà.`
          : kind === 'cowFeed'
          ? `Đã mua +${qty} túi thức ăn bò sữa.`
          : `Đã mua +${qty} lọ thuốc thú y.`
      );
    },
    [coins, household.soundOn, showYardToast]
  );

  const handleBuyYardDecor = useCallback(
    (kind: YardItemKind) => {
      const cat = getYardCatalogItem(kind);
      const price = cat.shopPrice;
      if (price === null || coins < price) return;
      setCoins((c) => c - price);
      setYardFarm((prev) => ({
        ...prev,
        bag: {
          ...prev.bag,
          [kind]: (prev.bag[kind] ?? 0) + 1,
        },
      }));
      playSimSound('happy', household.soundOn);
      showYardToast(`Đã mua ${cat.name} · Vào Nội thất sân để đặt.`);
    },
    [coins, household.soundOn, showYardToast]
  );

  const handleBuyAnimal = useCallback(
    (coopUid: string, species: FarmAnimalSpecies) => {
      const spec = ANIMAL_SPECS[species];
      const coop = yardFarm.items.find((i) => i.uid === coopUid);
      if (!coop || !isCoopKind(coop.kind)) return;
      const list = coop.animals ?? [];
      if (list.length >= spec.coopCapacity || coins < spec.babyPrice) return;
      const baby = createBabyAnimal(species);
      setCoins((c) => c - spec.babyPrice);
      setYardFarm((prev) => ({
        ...prev,
        items: prev.items.map((i) =>
          i.uid === coopUid ? { ...i, animals: [...(i.animals ?? []), baby] } : i
        ),
      }));
      playSimSound('happy', household.soundOn);
      showYardToast(`Đã mua 1 ${spec.babyName.toLowerCase()}!`);
    },
    [yardFarm.items, coins, household.soundOn, showYardToast]
  );

  const handleFeedAnimal = useCallback(
    (coopUid: string, animalId: string) => {
      const now = Date.now();
      const coop = yardFarm.items.find((i) => i.uid === coopUid);
      const animal = coop?.animals?.find((a) => a.id === animalId);
      if (!coop || !animal || animal.productReady) return;
      if (animal.fedUntil !== null && now < animal.fedUntil) return;

      const feedKind = getFeedKindForSpecies(animal.species);
      if (yardFarm.supplies[feedKind] <= 0) {
        showYardToast('Hết túi thức ăn! Mua thêm ở Shop Sân Vườn.', 'warn');
        return;
      }

      const becomesSick =
        animal.stage === 'adult' && !animal.isSick && Math.random() < ADULT_SICK_CHANCE;

      setYardFarm((prev) => ({
        ...prev,
        supplies: {
          ...prev.supplies,
          [feedKind]: Math.max(0, prev.supplies[feedKind] - 1),
        },
        items: prev.items.map((i) =>
          i.uid === coopUid
            ? {
                ...i,
                animals: (i.animals ?? []).map((a) =>
                  a.id === animalId
                    ? {
                        ...a,
                        fedUntil: now + FEED_DURATION_MS,
                        isSick: a.isSick || becomesSick,
                      }
                    : a
                ),
              }
            : i
        ),
      }));
      playSimSound('click', household.soundOn);
      if (becomesSick) {
        showYardToast('Ôi! Vật nuôi vừa bị bệnh và chuyển tím, hãy chữa sớm nhé.', 'sick');
      }
    },
    [yardFarm, household.soundOn, showYardToast]
  );

  const handleFeedAll = useCallback(
    (coopUid: string) => {
      const now = Date.now();
      const coop = yardFarm.items.find((i) => i.uid === coopUid);
      if (!coop || !isCoopKind(coop.kind) || !coop.animals) return;
      const species = getCoopSpecies(coop.kind);
      const feedKind = getFeedKindForSpecies(species);
      const hungryIds = coop.animals
        .filter((a) => !a.productReady && (a.fedUntil === null || now >= a.fedUntil))
        .map((a) => a.id);
      if (hungryIds.length === 0) return;

      let bagsLeft = yardFarm.supplies[feedKind];
      if (bagsLeft <= 0) {
        showYardToast('Hết túi thức ăn! Mua thêm ở Shop Sân Vườn.', 'warn');
        return;
      }
      const fedIds = new Set<string>();
      for (const id of hungryIds) {
        if (bagsLeft > 0) {
          bagsLeft -= 1;
          fedIds.add(id);
        } else {
          break;
        }
      }

      const sickIds = new Set<string>();
      for (const a of coop.animals) {
        if (fedIds.has(a.id) && a.stage === 'adult' && !a.isSick) {
          if (Math.random() < ADULT_SICK_CHANCE) sickIds.add(a.id);
        }
      }

      setYardFarm((prev) => ({
        ...prev,
        supplies: { ...prev.supplies, [feedKind]: bagsLeft },
        items: prev.items.map((i) =>
          i.uid === coopUid
            ? {
                ...i,
                animals: (i.animals ?? []).map((a) =>
                  fedIds.has(a.id)
                    ? {
                        ...a,
                        fedUntil: now + FEED_DURATION_MS,
                        isSick: a.isSick || sickIds.has(a.id),
                      }
                    : a
                ),
              }
            : i
        ),
      }));
      playSimSound('happy', household.soundOn);
      if (sickIds.size > 0) {
        showYardToast(
          `Đã cho ${fedIds.size} con ăn · ${sickIds.size} con vừa bị bệnh!`,
          'sick'
        );
      } else {
        showYardToast(`Đã cho ${fedIds.size} con ăn no (2 tiếng).`);
      }
    },
    [yardFarm, household.soundOn, showYardToast]
  );

  const handleCureAnimal = useCallback(
    (coopUid: string, animalId: string) => {
      const coop = yardFarm.items.find((i) => i.uid === coopUid);
      const animal = coop?.animals?.find((a) => a.id === animalId);
      if (!coop || !animal || !animal.isSick) return;
      if (yardFarm.supplies.medicine <= 0) {
        showYardToast('Hết thuốc thú y! Mua thêm ở Shop Sân Vườn.', 'warn');
        return;
      }

      setYardFarm((prev) => ({
        ...prev,
        supplies: {
          ...prev.supplies,
          medicine: Math.max(0, prev.supplies.medicine - 1),
        },
        items: prev.items.map((i) =>
          i.uid === coopUid
            ? {
                ...i,
                animals: (i.animals ?? []).map((a) =>
                  a.id === animalId ? { ...a, isSick: false } : a
                ),
              }
            : i
        ),
      }));
      playSimSound('happy', household.soundOn);
      showYardToast('Đã chữa khỏi bệnh cho vật nuôi!');
    },
    [yardFarm, household.soundOn, showYardToast]
  );

  const handleHarvestAnimal = useCallback(
    (coopUid: string, animalId: string) => {
      const coop = yardFarm.items.find((i) => i.uid === coopUid);
      if (!coop || !isCoopKind(coop.kind)) return;
      const animal = coop.animals?.find((a) => a.id === animalId);
      if (!animal || !animal.productReady) return;
      const spec = ANIMAL_SPECS[getCoopSpecies(coop.kind)];
      const spoiled = animal.productSpoiled;

      setYardFarm((prev) => ({
        ...prev,
        products: spoiled
          ? prev.products
          : {
              ...prev.products,
              [spec.productKind]: prev.products[spec.productKind] + 1,
            },
        items: prev.items.map((i) =>
          i.uid === coopUid
            ? {
                ...i,
                animals: (i.animals ?? []).map((a) =>
                  a.id === animalId
                    ? { ...a, productReady: false, productSpoiled: false }
                    : a
                ),
              }
            : i
        ),
      }));

      if (spoiled) {
        setSpoiledNoticeAnimalId(animalId);
        if (spoiledTimerRef.current !== null) window.clearTimeout(spoiledTimerRef.current);
        spoiledTimerRef.current = window.setTimeout(() => setSpoiledNoticeAnimalId(null), 4200);
        showYardToast('thú cưng bệnh nên sản phẩm mất rồi', 'sick');
        playSimSound('click', household.soundOn);
      } else {
        showYardToast(`+1 ${spec.productName} đã vào Túi nông trại.`);
        playSimSound('happy', household.soundOn);
      }
    },
    [yardFarm.items, household.soundOn, showYardToast]
  );

  const handleHarvestAll = useCallback(
    (coopUid: string) => {
      const coop = yardFarm.items.find((i) => i.uid === coopUid);
      if (!coop || !isCoopKind(coop.kind) || !coop.animals) return;
      const ready = coop.animals.filter((a) => a.productReady);
      if (ready.length === 0) return;
      const spec = ANIMAL_SPECS[getCoopSpecies(coop.kind)];
      const good = ready.filter((a) => !a.productSpoiled).length;
      const spoiled = ready.length - good;

      setYardFarm((prev) => ({
        ...prev,
        products: {
          ...prev.products,
          [spec.productKind]: prev.products[spec.productKind] + good,
        },
        items: prev.items.map((i) =>
          i.uid === coopUid
            ? {
                ...i,
                animals: (i.animals ?? []).map((a) =>
                  a.productReady ? { ...a, productReady: false, productSpoiled: false } : a
                ),
              }
            : i
        ),
      }));

      if (spoiled > 0 && good === 0) {
        showYardToast('thú cưng bệnh nên sản phẩm mất rồi', 'sick');
        playSimSound('click', household.soundOn);
      } else if (spoiled > 0) {
        showYardToast(
          `+${good} ${spec.productName} · thú cưng bệnh nên sản phẩm mất rồi (${spoiled}).`,
          'sick'
        );
        playSimSound('happy', household.soundOn);
      } else {
        showYardToast(`+${good} ${spec.productName} đã vào Túi nông trại.`);
        playSimSound('happy', household.soundOn);
      }
    },
    [yardFarm.items, household.soundOn, showYardToast]
  );

  const handleHarvestPot = useCallback(
    (potUid: string) => {
      const pot = yardFarm.items.find(
        (i) => i.uid === potUid && i.kind === 'terracotta-pot'
      );
      if (!pot || !pot.crop) return;
      if (getCropStage(pot.crop, Date.now()) !== 'mature') return;
      const cropKind = pot.crop.kind;
      const spec = getCropSpec(cropKind);

      setYardFarm((prev) => ({
        ...prev,
        products: {
          ...prev.products,
          crops: {
            ...prev.products.crops,
            [cropKind]: (prev.products.crops[cropKind] ?? 0) + CROP_HARVEST_YIELD,
          },
        },
        items: prev.items.map((i) => {
          if (i.uid !== potUid) return i;
          const rest = { ...i };
          delete rest.crop;
          return rest;
        }),
      }));
      setActivePotMenu(null);
      playSimSound('happy', household.soundOn);
      showYardToast(`Đã thu hoạch ${spec.name} vào Túi nông trại!`);
    },
    [yardFarm.items, household.soundOn, showYardToast]
  );

  const handlePotClick = useCallback(
    (potUid: string, screenX: number, screenY: number) => {
      const pot = yardFarm.items.find(
        (i) => i.uid === potUid && i.kind === 'terracotta-pot'
      );
      if (!pot) return;
      if (pot.crop && getCropStage(pot.crop, Date.now()) === 'mature') {
        handleHarvestPot(potUid);
        return;
      }
      setYardDrawerOpen(false);
      setYardShopOpen(false);
      setFarmBagOpen(false);
      setStoveOpen(false);
      setOrderOpen(false);
      setExteriorOpen(false);
      setOpenCoopUid(null);
      setPhoneOpen(false);
      setActivePotMenu({ uid: potUid, x: screenX, y: screenY });
      playSimSound('click', household.soundOn);
    },
    [yardFarm.items, handleHarvestPot, household.soundOn]
  );

  const handlePlantCrop = useCallback(
    (potUid: string, cropKind: CropKind) => {
      const pot = yardFarm.items.find(
        (i) => i.uid === potUid && i.kind === 'terracotta-pot'
      );
      if (!pot || pot.crop) return;
      const spec = getCropSpec(cropKind);
      if (coins < spec.seedPrice) {
        showYardToast('Không đủ xu để gieo giống cây này.', 'warn');
        return;
      }
      const now = Date.now();
      setCoins((c) => c - spec.seedPrice);
      setYardFarm((prev) => ({
        ...prev,
        items: prev.items.map((i) =>
          i.uid === potUid
            ? {
                ...i,
                crop: {
                  kind: cropKind,
                  plantedAt: now,
                  readyAt: now + spec.growMs,
                },
              }
            : i
        ),
      }));
      setActivePotMenu(null);
      playSimSound('happy', household.soundOn);
      showYardToast(`Đã gieo ${spec.name} (${formatShortDuration(spec.growMs)}).`);
    },
    [yardFarm.items, coins, household.soundOn, showYardToast]
  );

  const handleSellProduct = useCallback(
    (kind: SellableProductKind, qty: number) => {
      if (qty <= 0) return;
      const owned =
        kind === 'egg' || kind === 'milk'
          ? yardFarm.products[kind]
          : yardFarm.products.crops[kind] ?? 0;
      const actual = Math.min(owned, qty);
      if (actual <= 0) return;
      const earned = actual * getProductSellPrice(kind);

      setCoins((c) => c + earned);
      setYardFarm((prev) => {
        if (kind === 'egg' || kind === 'milk') {
          return {
            ...prev,
            products: {
              ...prev.products,
              [kind]: Math.max(0, prev.products[kind] - actual),
            },
          };
        }
        const nextCrops = { ...prev.products.crops };
        const remain = Math.max(0, (nextCrops[kind] ?? 0) - actual);
        if (remain <= 0) {
          delete nextCrops[kind];
        } else {
          nextCrops[kind] = remain;
        }
        return {
          ...prev,
          products: {
            ...prev.products,
            crops: nextCrops,
          },
        };
      });
      playSimSound('happy', household.soundOn);
      showYardToast(
        `Đã bán ${actual} ${getProductLabel(kind)} (+${earned.toLocaleString('vi-VN')} xu).`
      );
    },
    [yardFarm.products, household.soundOn, showYardToast]
  );

  const handleSellAllProducts = useCallback(() => {
    const earned = getAllProductsSellValue(yardFarm.products);
    if (earned <= 0) return;
    setCoins((c) => c + earned);
    setYardFarm((prev) => ({
      ...prev,
      products: { ...prev.products, egg: 0, milk: 0, crops: {} },
    }));
    playSimSound('happy', household.soundOn);
    showYardToast(`Đã bán toàn bộ nông sản (+${earned.toLocaleString('vi-VN')} xu).`);
  }, [yardFarm.products, household.soundOn, showYardToast]);

  const handleQueueDish = useCallback(
    (dishKind: DishKind) => {
      const now = Date.now();
      let queued = false;
      setYardFarm((prev) => {
        if (prev.stoveQueue.length >= MAX_STOVE_SLOTS) return prev;
        if (!hasIngredientsForDish(prev.products, dishKind)) return prev;
        const dish = DISH_CATALOG_MAP[dishKind];
        const nextProducts = consumeIngredientsForDish(prev.products, dishKind);
        const startAt =
          prev.stoveQueue.length === 0
            ? now
            : Math.max(now, prev.stoveQueue[prev.stoveQueue.length - 1].readyAt);
        const nextQueue = [
          ...prev.stoveQueue,
          {
            id: `st-${now}-${Math.random().toString(36).slice(2, 6)}`,
            dishKind,
            startedAt: startAt,
            readyAt: startAt + dish.cookMs,
          },
        ];
        queued = true;
        return {
          ...prev,
          products: nextProducts,
          stoveQueue: nextQueue,
        };
      });
      if (queued) {
        playSimSound('click', household.soundOn);
      }
    },
    [household.soundOn]
  );

  const handleCancelQueuedDish = useCallback(
    (slotId: string) => {
      setYardFarm((prev) => {
        const idx = prev.stoveQueue.findIndex((s) => s.id === slotId);
        if (idx <= 0) return prev; // Only queued slots (2 & 3) can be canceled
        const removed = prev.stoveQueue[idx];
        const remaining = prev.stoveQueue.filter((_, i) => i !== idx);
        const rechained = [...remaining];
        for (let i = 1; i < rechained.length; i++) {
          const prevSlot = rechained[i - 1];
          const dur = DISH_CATALOG_MAP[rechained[i].dishKind].cookMs;
          rechained[i] = { ...rechained[i], startedAt: prevSlot.readyAt, readyAt: prevSlot.readyAt + dur };
        }
        return {
          ...prev,
          products: refundIngredientsForDish(prev.products, removed.dishKind),
          stoveQueue: rechained,
        };
      });
      playSimSound('click', household.soundOn);
    },
    [household.soundOn]
  );

  const handleSellDish = useCallback(
    (kind: DishKind, qty: number) => {
      if (qty <= 0) return;
      const owned = yardFarm.products.dishes?.[kind] ?? 0;
      const actual = Math.min(owned, qty);
      if (actual <= 0) return;
      const dish = DISH_CATALOG_MAP[kind];
      const earned = actual * dish.sellPrice;
      setCoins((c) => c + earned);
      setYardFarm((prev) => {
        const nextDishes = { ...prev.products.dishes };
        const remain = Math.max(0, (nextDishes[kind] ?? 0) - actual);
        if (remain <= 0) delete nextDishes[kind];
        else nextDishes[kind] = remain;
        const updated = { ...prev, products: { ...prev.products, dishes: nextDishes } };
        return advanceYardCooking(updated, Date.now()).state;
      });
      playSimSound('happy', household.soundOn);
      showYardToast(`+${earned.toLocaleString('vi-VN')} xu`);
    },
    [yardFarm.products.dishes, household.soundOn, showYardToast]
  );

  const handleSellAllDishes = useCallback(() => {
    const earned = getAllDishesSellValue(yardFarm.products);
    if (earned <= 0) return;
    setCoins((c) => c + earned);
    setYardFarm((prev) => {
      const updated = { ...prev, products: { ...prev.products, dishes: {} } };
      return advanceYardCooking(updated, Date.now()).state;
    });
    playSimSound('happy', household.soundOn);
    showYardToast(`+${earned.toLocaleString('vi-VN')} xu`);
  }, [yardFarm.products, household.soundOn, showYardToast]);

  const handleUpgradeDishBag = useCallback(() => {
    const price = getNextDishBagUpgradePrice(yardFarm.dishBagCapacity);
    if (price === null || coins < price) return;
    setCoins((c) => c - price);
    setYardFarm((prev) => {
      const nextCap = prev.dishBagCapacity + DISH_BAG_STEP;
      const updated = { ...prev, dishBagCapacity: nextCap };
      return advanceYardCooking(updated, Date.now()).state;
    });
    playSimSound('happy', household.soundOn);
    showYardToast(`+${DISH_BAG_STEP} ô món ăn`);
  }, [yardFarm.dishBagCapacity, coins, household.soundOn, showYardToast]);

  const handleDeliverOrder = useCallback(() => {
    const order = yardFarm.deliveryOrder;
    if (!canFulfillDeliveryOrder(yardFarm.products, order)) return;
    const now = Date.now();
    const reward = order.rewardCoins;
    setCoins((c) => c + reward);
    setYardFarm((prev) => {
      const nextDishes = { ...prev.products.dishes };
      for (const req of prev.deliveryOrder.requirements) {
        const remain = Math.max(0, (nextDishes[req.dishKind] ?? 0) - req.qty);
        if (remain <= 0) delete nextDishes[req.dishKind];
        else nextDishes[req.dishKind] = remain;
      }
      const updated: YardFarmState = {
        ...prev,
        products: { ...prev.products, dishes: nextDishes },
        deliveryOrder: {
          id: `ord-cd-${now}`,
          status: 'cooldown',
          requirements: [],
          rewardCoins: 0,
          expiresAt: 0,
          cooldownUntil: now + ORDER_COOLDOWN_MS,
        },
      };
      return advanceYardCooking(updated, now).state;
    });
    setCartLeaveNonce((n) => n + 1);
    setOrderOpen(false);
    playSimSound('happy', household.soundOn);
    showYardToast(`+${reward.toLocaleString('vi-VN')} xu`);
  }, [yardFarm.deliveryOrder, yardFarm.products, household.soundOn, showYardToast]);

  const handleRefreshOrder = useCallback(() => {
    const now = Date.now();
    setYardFarm((prev) => ({
      ...prev,
      deliveryOrder: {
        id: `ord-cd-${now}`,
        status: 'cooldown',
        requirements: [],
        rewardCoins: 0,
        expiresAt: 0,
        cooldownUntil: now + ORDER_COOLDOWN_MS,
      },
    }));
    playSimSound('click', household.soundOn);
  }, [household.soundOn]);

  const handleSelectFence = useCallback(
    (id: FenceStyleId) => {
      const entry = FENCE_STYLE_CATALOG.find((x) => x.id === id);
      if (!entry) return;
      const owned = yardFarm.ownedExterior ?? DEFAULT_OWNED_EXTERIOR;
      const alreadyOwned = owned.fences.includes(id) || entry.price === 0;
      if (!alreadyOwned) {
        if (coins < entry.price) {
          showYardToast('Không đủ xu', 'warn');
          playSimSound('click', household.soundOn);
          return;
        }
        setCoins((c) => Math.max(0, c - entry.price));
      }
      setYardFarm((prev) => {
        const curExt = prev.exterior ?? DEFAULT_EXTERIOR_STYLE;
        const curOwned = prev.ownedExterior ?? DEFAULT_OWNED_EXTERIOR;
        const nextFences = curOwned.fences.includes(id)
          ? curOwned.fences
          : [...curOwned.fences, id];
        return {
          ...prev,
          exterior: { ...curExt, fence: id },
          ownedExterior: { ...curOwned, fences: nextFences },
        };
      });
      playSimSound(alreadyOwned ? 'click' : 'happy', household.soundOn);
      showYardToast(entry.name);
    },
    [coins, household.soundOn, showYardToast, yardFarm.ownedExterior]
  );

  const handleSelectGate = useCallback(
    (id: GateStyleId) => {
      const entry = GATE_STYLE_CATALOG.find((x) => x.id === id);
      if (!entry) return;
      const owned = yardFarm.ownedExterior ?? DEFAULT_OWNED_EXTERIOR;
      const alreadyOwned = owned.gates.includes(id) || entry.price === 0;
      if (!alreadyOwned) {
        if (coins < entry.price) {
          showYardToast('Không đủ xu', 'warn');
          playSimSound('click', household.soundOn);
          return;
        }
        setCoins((c) => Math.max(0, c - entry.price));
      }
      setYardFarm((prev) => {
        const curExt = prev.exterior ?? DEFAULT_EXTERIOR_STYLE;
        const curOwned = prev.ownedExterior ?? DEFAULT_OWNED_EXTERIOR;
        const nextGates = curOwned.gates.includes(id)
          ? curOwned.gates
          : [...curOwned.gates, id];
        return {
          ...prev,
          exterior: { ...curExt, gate: id },
          ownedExterior: { ...curOwned, gates: nextGates },
        };
      });
      playSimSound(alreadyOwned ? 'click' : 'happy', household.soundOn);
      showYardToast(entry.name);
    },
    [coins, household.soundOn, showYardToast, yardFarm.ownedExterior]
  );

  const handleSelectSign = useCallback(
    (id: SignStyleId) => {
      const entry = SIGN_STYLE_CATALOG.find((x) => x.id === id);
      if (!entry) return;
      const owned = yardFarm.ownedExterior ?? DEFAULT_OWNED_EXTERIOR;
      const alreadyOwned = owned.signs.includes(id) || entry.price === 0;
      if (!alreadyOwned) {
        if (coins < entry.price) {
          showYardToast('Không đủ xu', 'warn');
          playSimSound('click', household.soundOn);
          return;
        }
        setCoins((c) => Math.max(0, c - entry.price));
      }
      setYardFarm((prev) => {
        const curExt = prev.exterior ?? DEFAULT_EXTERIOR_STYLE;
        const curOwned = prev.ownedExterior ?? DEFAULT_OWNED_EXTERIOR;
        const nextSigns = curOwned.signs.includes(id)
          ? curOwned.signs
          : [...curOwned.signs, id];
        return {
          ...prev,
          exterior: { ...curExt, sign: id },
          ownedExterior: { ...curOwned, signs: nextSigns },
        };
      });
      playSimSound(alreadyOwned ? 'click' : 'happy', household.soundOn);
      showYardToast(entry.name);
    },
    [coins, household.soundOn, showYardToast, yardFarm.ownedExterior]
  );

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
          activeMount={activeMount}
          isRidingMount={isRidingMount}
          speechBubbles={speechBubbles}
          socialPulse={socialPulse}
          yardItems={yardFarm.items}
          yardMode={yardMode}
          selectedYardUid={selectedYardUid}
          placingYardItem={placingYardItem}
          yardGridSnap={yardGridSnap}
          onSelectYardItem={setSelectedYardUid}
          onCommitYardPlacement={handleCommitYardPlacement}
          onCancelYardPlacement={handleCancelYardPlacement}
          onRotatePlacingYard={() =>
            setPlacingYardItem((prev) =>
              prev ? { ...prev, rotY: prev.rotY + Math.PI / 4 } : null
            )
          }
          onOpenCoop={(uid) => {
            setActivePotMenu(null);
            setYardDrawerOpen(false);
            setYardShopOpen(false);
            setFarmBagOpen(false);
            setStoveOpen(false);
            setOrderOpen(false);
            setExteriorOpen(false);
            setPhoneOpen(false);
            setOpenCoopUid(uid);
            playSimSound('click', household.soundOn);
          }}
          onPotClick={handlePotClick}
          onDismissPotMenu={() => setActivePotMenu(null)}
          onOpenYardShop={() => {
            setActivePotMenu(null);
            setYardDrawerOpen(false);
            setOpenCoopUid(null);
            setFarmBagOpen(false);
            setStoveOpen(false);
            setOrderOpen(false);
            setExteriorOpen(false);
            setPhoneOpen(false);
            setYardShopOpen(true);
            playSimSound('click', household.soundOn);
          }}
          onOpenStove={() => {
            setActivePotMenu(null);
            setYardDrawerOpen(false);
            setOpenCoopUid(null);
            setFarmBagOpen(false);
            setYardShopOpen(false);
            setOrderOpen(false);
            setExteriorOpen(false);
            setPhoneOpen(false);
            setStoveOpen(true);
            playSimSound('click', household.soundOn);
          }}
          onOpenDeliveryOrder={() => {
            setActivePotMenu(null);
            setYardDrawerOpen(false);
            setOpenCoopUid(null);
            setFarmBagOpen(false);
            setYardShopOpen(false);
            setStoveOpen(false);
            setExteriorOpen(false);
            setPhoneOpen(false);
            setOrderOpen(true);
            playSimSound('click', household.soundOn);
          }}
          stoveCooking={yardFarm.stoveQueue.length > 0}
          stoveReady={isStoveBlockedByFullBag(yardFarm, Date.now())}
          cartStatus={yardFarm.deliveryOrder.status}
          cartLeaveNonce={cartLeaveNonce}
          exteriorStyle={yardFarm.exterior ?? DEFAULT_EXTERIOR_STYLE}
          playerName={household.player.displayName}
          onEnterHouse={handleEnterHouseRoom1}
          onSignboardClick={() => {
            setActivePotMenu(null);
            setYardDrawerOpen(false);
            setOpenCoopUid(null);
            setFarmBagOpen(false);
            setYardShopOpen(false);
            setStoveOpen(false);
            setOrderOpen(false);
            setPhoneOpen(false);
            setExteriorOpen(true);
            showBubble('player', 'star', 2000);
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
          qualityPref={qualityPref}
          warpRequest={townWarpRequest}
          coins={coins}
          onSpendCoins={(amt) => {
            if (coins < amt) return false;
            setCoins((c) => Math.max(0, c - amt));
            return true;
          }}
          onEnterDanceRoom={() => {
            setTownSelectedLandmark(null);
            setMySimScreen('dance');
          }}
          onEnterShoppingMall={() => {
            setTownSelectedLandmark(null);
            setPhoneOpen(false);
            setShoppingTab('set');
            setShoppingOpen(true);
          }}
          onEnterMountShowroom={() => {
            setTownSelectedLandmark(null);
            setPhoneOpen(false);
            setIsRidingMount(false);
            setShowroomOpen(true);
          }}
          activeMount={activeMount}
          isRidingMount={isRidingMount}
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
        ownedWardrobe={ownedWardrobe}
        onOpenShoppingMall={(tab) => {
          setPhoneOpen(false);
          setShoppingTab(tab ?? 'set');
          setShoppingOpen(true);
        }}
        onOpenMountBag={() => {
          setPhoneOpen(false);
          setMountBagOpen(true);
        }}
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
          } else {
            setTownWarpRequest(null);
          }
          if (nextScreen !== 'yard') {
            resetYardSession();
          }
          setMySimScreen(nextScreen);
        }}
        qualityPref={qualityPref}
        onChangeQualityPref={handleChangeQualityPref}
        onTeleportToShrine={() => {
          setPlacingItem(null);
          setSelectedUid(null);
          setNearTv(null);
          setNearWallSwitch(false);
          setNearLamp(null);
          resetYardSession();
          setTownSelectedLandmark(null);
          setTownWarpRequest((prev) => ({ dest: 'shrine', nonce: (prev?.nonce ?? 0) + 1 }));
          setMySimScreen('town');
          setPhoneOpen(false);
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
        yardMode={yardMode}
        yardDrawerOpen={yardDrawerOpen}
        yardHasPlacing={Boolean(placingYardItem)}
        yardHasSelected={Boolean(selectedYardItem)}
        yardProductTotal={yardProductTotal}
        onToggleYardDrawer={() => {
          setActivePotMenu(null);
          setYardShopOpen(false);
          setFarmBagOpen(false);
          setStoveOpen(false);
          setOrderOpen(false);
          setExteriorOpen(false);
          setOpenCoopUid(null);
          setYardDrawerOpen((v) => !v);
        }}
        onOpenFarmBag={() => {
          setActivePotMenu(null);
          setYardDrawerOpen(false);
          setYardShopOpen(false);
          setStoveOpen(false);
          setOrderOpen(false);
          setExteriorOpen(false);
          setOpenCoopUid(null);
          setFarmBagOpen(true);
        }}
        onFinishYardBuild={() => {
          handleCancelYardPlacement();
          setSelectedYardUid(null);
          setYardMode('play');
          setYardDrawerOpen(false);
        }}
        onRotatePlacingYard={() =>
          setPlacingYardItem((prev) =>
            prev ? { ...prev, rotY: prev.rotY + Math.PI / 4 } : null
          )
        }
        onCancelYardPlacement={handleCancelYardPlacement}
        onStartMoveSelectedYard={handleStartMoveSelectedYard}
        onRotateSelectedYard={handleRotateSelectedYard}
        onStoreSelectedYard={handleStoreSelectedYard}
        onDeselectYardItem={() => setSelectedYardUid(null)}
      />

      {mySimScreen === 'yard' && (
        <>
          <YardFurnitureDrawer
            open={
              yardDrawerOpen &&
              !phoneOpen &&
              !yardShopOpen &&
              !farmBagOpen &&
              !stoveOpen &&
              !orderOpen &&
              !exteriorOpen &&
              !openCoopUid
            }
            yardFarm={yardFarm}
            yardMode={yardMode}
            selectedItem={selectedYardItem}
            gridSnap={yardGridSnap}
            onClose={() => setYardDrawerOpen(false)}
            onChangeYardMode={(next) => {
              setActivePotMenu(null);
              setYardMode(next);
              if (next === 'play') {
                handleCancelYardPlacement();
                setSelectedYardUid(null);
              }
            }}
            onStartPlaceFromBag={handleStartPlaceYardFromBag}
            onStartPlaceStoredCoop={handleStartPlaceStoredCoop}
            onStartPlaceStoredPot={handleStartPlaceStoredPot}
            onStartMoveSelected={handleStartMoveSelectedYard}
            onRotateSelected={handleRotateSelectedYard}
            onStoreSelected={handleStoreSelectedYard}
            onToggleGridSnap={() => setYardGridSnap((v) => !v)}
          />

          <PotRadialMenu
            pot={
              !phoneOpen &&
              yardMode === 'play' &&
              !yardDrawerOpen &&
              !yardShopOpen &&
              !farmBagOpen &&
              !stoveOpen &&
              !orderOpen &&
              !exteriorOpen &&
              !openCoopUid
                ? activePotItem
                : null
            }
            anchorX={activePotMenu?.x ?? 0}
            anchorY={activePotMenu?.y ?? 0}
            coins={coins}
            onClose={() => setActivePotMenu(null)}
            onPlant={handlePlantCrop}
            onHarvest={handleHarvestPot}
          />

          <YardShopModal
            open={yardShopOpen && !phoneOpen}
            coins={coins}
            yardFarm={yardFarm}
            onClose={() => setYardShopOpen(false)}
            onBuyPot={handleBuyPot}
            onBuySupply={handleBuySupply}
            onBuyDecor={handleBuyYardDecor}
          />

          <CoopPanelModal
            coop={!phoneOpen ? openCoopItem : null}
            coins={coins}
            supplies={yardFarm.supplies}
            spoiledNoticeAnimalId={spoiledNoticeAnimalId}
            onClose={() => setOpenCoopUid(null)}
            onBuyAnimal={handleBuyAnimal}
            onFeedAnimal={handleFeedAnimal}
            onFeedAll={handleFeedAll}
            onCureAnimal={handleCureAnimal}
            onHarvestAnimal={handleHarvestAnimal}
            onHarvestAll={handleHarvestAll}
          />

          <FarmBagModal
            open={farmBagOpen && !phoneOpen}
            coins={coins}
            yardFarm={yardFarm}
            onClose={() => setFarmBagOpen(false)}
            onSellProduct={handleSellProduct}
            onSellAllProducts={handleSellAllProducts}
            onSellDish={handleSellDish}
            onSellAllDishes={handleSellAllDishes}
            onUpgradeDishBag={handleUpgradeDishBag}
          />

          <WoodStoveModal
            open={stoveOpen && !phoneOpen}
            yardFarm={yardFarm}
            onClose={() => setStoveOpen(false)}
            onQueueDish={handleQueueDish}
            onCancelQueuedDish={handleCancelQueuedDish}
          />

          <DeliveryOrderModal
            open={orderOpen && !phoneOpen}
            yardFarm={yardFarm}
            onClose={() => setOrderOpen(false)}
            onDeliverOrder={handleDeliverOrder}
            onRefreshOrder={handleRefreshOrder}
          />

          <YardExteriorModal
            open={exteriorOpen && !phoneOpen}
            coins={coins}
            yardFarm={yardFarm}
            onClose={() => setExteriorOpen(false)}
            onSelectFence={handleSelectFence}
            onSelectGate={handleSelectGate}
            onSelectSign={handleSelectSign}
          />
        </>
      )}

      <FashionShoppingModal
        open={shoppingOpen}
        initialTab={shoppingTab}
        coins={coins}
        gems={gems}
        simConfig={household.player}
        ownedWardrobe={ownedWardrobe}
        onClose={() => setShoppingOpen(false)}
        onBuySet={handleBuyShopSet}
        onBuyTop={handleBuyShopTop}
        onBuyBottom={handleBuyShopBottom}
        onBuyHat={handleBuyShopHat}
        onBuyShoe={handleBuyShopShoe}
        onWearSet={(listing) => {
          setHousehold((prev) => ({
            ...prev,
            player: { ...prev.player, ...listing.patch },
          }));
          showBubble('player', 'heart', 2400);
          playSimSound('happy', household.soundOn);
        }}
        onWearTop={(listing) => {
          setHousehold((prev) => ({
            ...prev,
            player: {
              ...prev.player,
              top: listing.id,
              setOutfit: 'none',
              mascot: 'none',
              topColor: listing.defaultTopColor,
            },
          }));
          showBubble('player', 'smile', 2200);
          playSimSound('click', household.soundOn);
        }}
        onWearBottom={(listing) => {
          setHousehold((prev) => ({
            ...prev,
            player: {
              ...prev.player,
              bottom: listing.id,
              setOutfit: 'none',
              mascot: 'none',
              bottomColor: listing.defaultBottomColor,
            },
          }));
          showBubble('player', 'smile', 2200);
          playSimSound('click', household.soundOn);
        }}
        onWearHat={(listing) => {
          setHousehold((prev) => ({
            ...prev,
            player: {
              ...prev.player,
              hat: listing.id,
              mascot: 'none',
            },
          }));
          showBubble('player', 'smile', 2200);
          playSimSound('click', household.soundOn);
        }}
        onWearShoe={(listing) => {
          setHousehold((prev) => ({
            ...prev,
            player: {
              ...prev.player,
              shoeStyle: listing.id,
              shoeColor: listing.defaultColor,
              mascot: 'none',
            },
          }));
          showBubble('player', 'smile', 2200);
          playSimSound('click', household.soundOn);
        }}
      />

      <MountShowroomModal
        open={showroomOpen}
        coins={coins}
        gems={gems}
        simConfig={household.player}
        ownedMounts={ownedMounts}
        activeMount={activeMount}
        onClose={() => setShowroomOpen(false)}
        onBuyMount={(spec: MountSpec) => {
          if (ownedMounts.includes(spec.id) || coins < spec.price) return false;
          const nextOwned = [...ownedMounts, spec.id];
          setCoins((c) => Math.max(0, c - spec.price));
          setOwnedMounts(nextOwned);
          setActiveMount(spec.id);
          try {
            localStorage.setItem(MYSIMS_MOUNTS_OWNED_KEY, JSON.stringify(nextOwned));
            localStorage.setItem(MYSIMS_ACTIVE_MOUNT_KEY, spec.id);
          } catch {
            // ignore storage errors
          }
          showBubble('player', 'star', 2600);
          playSimSound('happy', household.soundOn);
          showYardToast(`Đã sở hữu ${spec.name} (Bậc ${spec.tier})!`, 'good');
          return true;
        }}
        onEquipMount={(id: MountId) => {
          if (!ownedMounts.includes(id)) return;
          setActiveMount(id);
          try {
            localStorage.setItem(MYSIMS_ACTIVE_MOUNT_KEY, id);
          } catch {
            // ignore
          }
          playSimSound('click', household.soundOn);
        }}
        onRideNow={(id: MountId) => {
          if (!ownedMounts.includes(id)) return;
          setActiveMount(id);
          try {
            localStorage.setItem(MYSIMS_ACTIVE_MOUNT_KEY, id);
          } catch {
            // ignore
          }
          if (mySimScreen === 'house') {
            showYardToast('Không thể cưỡi thú trong nhà. Hãy ra sân hoặc thị trấn!', 'warn');
            playSimSound('click', household.soundOn);
            return;
          }
          setIsRidingMount(true);
          showBubble('player', 'heart', 2400);
          playSimSound('happy', household.soundOn);
        }}
      />

      <MountBagModal
        open={mountBagOpen}
        ownedMounts={ownedMounts}
        activeMount={activeMount}
        isRidingMount={isRidingMount}
        onClose={() => setMountBagOpen(false)}
        onSelectRide={(id: MountId) => {
          setActiveMount(id);
          try {
            localStorage.setItem(MYSIMS_ACTIVE_MOUNT_KEY, id);
          } catch {
            // ignore
          }
          if (mySimScreen === 'house') {
            setMountBagOpen(false);
            showYardToast('Không thể cưỡi thú trong nhà. Hãy ra sân hoặc thị trấn!', 'warn');
            playSimSound('click', household.soundOn);
            return;
          }
          setIsRidingMount(true);
          setMountBagOpen(false);
          playSimSound('happy', household.soundOn);
        }}
        onDismount={() => {
          setIsRidingMount(false);
          setMountBagOpen(false);
          playSimSound('click', household.soundOn);
        }}
      />

      {yardToast && (
        <div
          className={`pointer-events-none fixed top-16 left-1/2 z-40 -translate-x-1/2 rounded-2xl border-2 px-4 py-2 text-xs font-extrabold shadow-lg ${
            yardToast.tone === 'sick'
              ? 'border-[#7E22CE] bg-[#F7F0FF]/96 text-[#6B21A8]'
              : yardToast.tone === 'warn'
              ? 'border-[#C87528] bg-[#FFF8EB]/96 text-[#7A4414]'
              : 'border-[#2E8F46] bg-[#F2FCF4]/96 text-[#1E6330]'
          }`}
        >
          {yardToast.text}
        </div>
      )}
    </main>
  );
}
