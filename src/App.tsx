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
import {
  LoadingDestination,
  MAP_LOADING_TIPS,
  MapLoadingOverlay,
  MapLoadingState,
} from './components/MapLoadingOverlay';
import { MountBagModal } from './components/MountBagModal';
import { MountShowroomModal } from './components/MountShowroomModal';
import { MySimsDanceViewport3D } from './components/MySimsDanceViewport3D';
import { MySimsTownViewport3D } from './components/MySimsTownViewport3D';
import { MySimsViewport3D } from './components/MySimsViewport3D';
import { MySimsYardViewport3D } from './components/MySimsYardViewport3D';
import { TownFurnitureShopModal } from './components/TownFurnitureShopModal';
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
  getShopSetPurchaseInfo,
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
  ROOM_HALF_SIZES,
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
const MYSIMS_WARDROBE_OWNED_KEY = 'chibi_island_mysims_wardrobe_owned_v1';
const MYSIMS_MOUNTS_OWNED_KEY = 'chibi_island_mysims_mounts_v1';
const MYSIMS_ACTIVE_MOUNT_KEY = 'chibi_island_mysims_active_mount_v1';
const MYSIMS_HOUSEHOLD_KEY = 'chibi_island_mysims_household_v1';
const MYSIMS_YARD_FARM_KEY = 'chibi_island_mysims_yard_farm_v1';

const DEFAULT_STARTING_COINS = 500;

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
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : DEFAULT_STARTING_COINS;
  } catch {
    return DEFAULT_STARTING_COINS;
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
      const migrateRoomWalls = (
        roomState: MySimsHouseState,
        roomId: HouseRoomId
      ): MySimsHouseState => {
        const targetHalf = ROOM_HALF_SIZES[roomId];
        const oldHalf = 2.05;
        if (targetHalf <= oldHalf + 0.01) return roomState;
        const delta = -(targetHalf - oldHalf);
        const shiftByUid = new Map<string, { dx: number; dz: number }>();

        const itemsAfterWalls = roomState.items.map((item) => {
          const cat = getCatalogItem(item.kind);
          if (cat.placementType !== 'wall') return item;
          const onBack = Math.abs(item.z + oldHalf) < 0.08 && Math.abs(Math.sin(item.rotY)) < 0.25;
          const onLeft = Math.abs(item.x + oldHalf) < 0.08 && Math.abs(Math.cos(item.rotY)) < 0.25;
          if (onBack) {
            shiftByUid.set(item.uid, { dx: 0, dz: delta });
            return { ...item, z: Number((item.z + delta).toFixed(3)) };
          }
          if (onLeft) {
            shiftByUid.set(item.uid, { dx: delta, dz: 0 });
            return { ...item, x: Number((item.x + delta).toFixed(3)) };
          }
          return item;
        });

        if (shiftByUid.size === 0) return roomState;
        const finalItems = itemsAfterWalls.map((item) => {
          if (!item.supportUid) return item;
          const shift = shiftByUid.get(item.supportUid);
          if (!shift) return item;
          return {
            ...item,
            x: Number((item.x + shift.dx).toFixed(3)),
            z: Number((item.z + shift.dz).toFixed(3)),
          };
        });
        return { ...roomState, items: finalItems };
      };

      const livingState = migrateRoomWalls(
        rooms.living?.items ? rooms.living : DEFAULT_ROOMS_STATE.living,
        'living'
      );
      const bedroomMigrated = migrateRoomWalls(
        { ...bedroomState, items: migratedBedroomItems },
        'bedroom'
      );
      return {
        activeRoom:
          parsed.activeRoom && parsed.activeRoom in DEFAULT_ROOMS_STATE
            ? parsed.activeRoom
            : 'living',
        rooms: {
          living: livingState,
          bedroom: bedroomMigrated,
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

  // Cozy map loading overlay state (paints BEFORE heavy Three.js scene mount!)
  const [mapLoading, setMapLoading] = useState<MapLoadingState | null>(null);
  const mySimScreenRef = useRef<MySimScreen>(mySimScreen);
  mySimScreenRef.current = mySimScreen;
  const loadingTokenRef = useRef<number>(0);
  const loadingTipIdxRef = useRef<number>(0);
  const loadingTimersRef = useRef<{
    raf1: number | null;
    raf2: number | null;
    tick: number | null;
    hide: number | null;
    fade: number | null;
    safety: number | null;
  }>({ raf1: null, raf2: null, tick: null, hide: null, fade: null, safety: null });

  const clearLoadingTimers = useCallback(() => {
    const t = loadingTimersRef.current;
    if (t.raf1 !== null) window.cancelAnimationFrame(t.raf1);
    if (t.raf2 !== null) window.cancelAnimationFrame(t.raf2);
    if (t.tick !== null) window.clearInterval(t.tick);
    if (t.hide !== null) window.clearTimeout(t.hide);
    if (t.fade !== null) window.clearTimeout(t.fade);
    if (t.safety !== null) window.clearTimeout(t.safety);
    t.raf1 = null;
    t.raf2 = null;
    t.tick = null;
    t.hide = null;
    t.fade = null;
    t.safety = null;
  }, []);

  useEffect(() => {
    return () => {
      clearLoadingTimers();
    };
  }, [clearLoadingTimers]);

  const finishMapLoading = useCallback(
    (token: number, delayMs = 110) => {
      if (token !== loadingTokenRef.current) return;
      const t = loadingTimersRef.current;
      if (t.tick !== null) {
        window.clearInterval(t.tick);
        t.tick = null;
      }
      if (t.safety !== null) {
        window.clearTimeout(t.safety);
        t.safety = null;
      }
      setMapLoading((prev) => (prev ? { ...prev, progress: 100 } : null));
      if (t.hide !== null) window.clearTimeout(t.hide);
      t.hide = window.setTimeout(() => {
        t.hide = null;
        if (token !== loadingTokenRef.current) return;
        setMapLoading((prev) => (prev ? { ...prev, closing: true } : null));
        if (t.fade !== null) window.clearTimeout(t.fade);
        t.fade = window.setTimeout(() => {
          t.fade = null;
          if (token !== loadingTokenRef.current) return;
          setMapLoading(null);
        }, 280);
      }, delayMs);
    },
    []
  );

  const handleViewportSceneReady = useCallback(() => {
    finishMapLoading(loadingTokenRef.current, 110);
  }, [finishMapLoading]);

  const transitionToScreen = useCallback(
    (
      nextScreen: MySimScreen,
      options?: {
        destination?: LoadingDestination;
        isSameMapShrineWarp?: boolean;
        beforeSwitch?: () => void;
      }
    ) => {
      const sameScreen = mySimScreenRef.current === nextScreen;
      const isSameMapWarp = Boolean(options?.isSameMapShrineWarp && sameScreen);

      if (sameScreen && !isSameMapWarp) {
        options?.beforeSwitch?.();
        return;
      }

      clearLoadingTimers();
      const token = ++loadingTokenRef.current;
      const tip = MAP_LOADING_TIPS[loadingTipIdxRef.current % MAP_LOADING_TIPS.length];
      loadingTipIdxRef.current += 1;
      const destination: LoadingDestination = options?.destination ?? nextScreen;

      setMapLoading({
        destination,
        progress: isSameMapWarp ? 40 : 16,
        closing: false,
        tip,
      });

      const t = loadingTimersRef.current;
      t.raf1 = window.requestAnimationFrame(() => {
        t.raf1 = null;
        t.raf2 = window.requestAnimationFrame(() => {
          t.raf2 = null;
          if (token !== loadingTokenRef.current) return;

          if (isSameMapWarp) {
            // Maneki-Neko Shrine is inside the same Town map — fast warp without rebuilding!
            options?.beforeSwitch?.();
            setMapLoading((prev) => (prev ? { ...prev, progress: 82 } : null));
            finishMapLoading(token, 260);
            return;
          }

          setMapLoading((prev) => (prev ? { ...prev, progress: 44 } : null));
          // Gentle progress drift while Three.js finishes building geometries/textures
          t.tick = window.setInterval(() => {
            if (token !== loadingTokenRef.current) return;
            setMapLoading((prev) =>
              prev && !prev.closing && prev.progress < 88
                ? { ...prev, progress: prev.progress + 7 }
                : prev
            );
          }, 260);

          // Safety guard so loading screen can never stay stuck
          t.safety = window.setTimeout(() => {
            finishMapLoading(token, 60);
          }, 6500);

          options?.beforeSwitch?.();
          setMySimScreen(nextScreen);
        });
      });
    },
    [clearLoadingTimers, finishMapLoading]
  );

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
  const [simActivity, setSimActivity] = useState<SimActivityKind | null>(null);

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
  const [townFurnitureShopOpen, setTownFurnitureShopOpen] = useState<boolean>(false);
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

  // Synchronous refs to guard rapid double-clicks on economy/farm transactions
  const coinsRef = useRef(coins);
  coinsRef.current = coins;
  const yardFarmRef = useRef(yardFarm);
  yardFarmRef.current = yardFarm;
  const ownedWardrobeRef = useRef(ownedWardrobe);
  ownedWardrobeRef.current = ownedWardrobe;
  const ownedMountsRef = useRef(ownedMounts);
  ownedMountsRef.current = ownedMounts;
  const householdRef = useRef(household);
  householdRef.current = household;

  const spendCoinsSync = useCallback((amount: number): boolean => {
    if (amount <= 0) return true;
    if (coinsRef.current < amount) return false;
    const next = Math.max(0, coinsRef.current - amount);
    coinsRef.current = next;
    setCoins(next);
    return true;
  }, []);

  const addCoinsSync = useCallback((amount: number) => {
    if (amount <= 0) return;
    const next = coinsRef.current + amount;
    coinsRef.current = next;
    setCoins(next);
  }, []);

  const commitYardFarmSync = useCallback((next: YardFarmState) => {
    yardFarmRef.current = next;
    setYardFarm(next);
  }, []);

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

  // Debounce household persistence so the 1s game clock does not JSON.stringify every second
  const householdSaveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (householdSaveTimerRef.current !== null) {
      window.clearTimeout(householdSaveTimerRef.current);
    }
    householdSaveTimerRef.current = window.setTimeout(() => {
      householdSaveTimerRef.current = null;
      try {
        localStorage.setItem(MYSIMS_HOUSEHOLD_KEY, JSON.stringify(householdRef.current));
        localStorage.setItem(MYSIMS_STORAGE_KEY, JSON.stringify(householdRef.current.player));
      } catch {
        // Ignore storage errors
      }
    }, 5000);
    return () => {
      if (householdSaveTimerRef.current !== null) {
        window.clearTimeout(householdSaveTimerRef.current);
        householdSaveTimerRef.current = null;
      }
    };
  }, [household]);

  useEffect(() => {
    const flushHousehold = () => {
      if (householdSaveTimerRef.current !== null) {
        window.clearTimeout(householdSaveTimerRef.current);
        householdSaveTimerRef.current = null;
      }
      try {
        localStorage.setItem(MYSIMS_HOUSEHOLD_KEY, JSON.stringify(householdRef.current));
        localStorage.setItem(MYSIMS_STORAGE_KEY, JSON.stringify(householdRef.current.player));
      } catch {
        // Ignore storage errors
      }
    };
    const onVisChange = () => {
      if (document.visibilityState === 'hidden') flushHousehold();
    };
    window.addEventListener('beforeunload', flushHousehold);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.removeEventListener('beforeunload', flushHousehold);
      document.removeEventListener('visibilitychange', onVisChange);
      flushHousehold();
    };
  }, []);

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
      const currentOwned = ownedWardrobeRef.current;
      const info = getShopSetPurchaseInfo(listing, currentOwned);
      if (info.fullyOwned) return false;
      if (!spendCoinsSync(info.effectivePrice)) return false;
      const nextOwned = unlockShopSet(currentOwned, listing);
      ownedWardrobeRef.current = nextOwned;
      setOwnedWardrobe(nextOwned);
      showYardToast(
        info.hasDiscount
          ? `Đã mua phần còn lại của ${listing.label} (${info.effectivePrice.toLocaleString('vi-VN')} xu)!`
          : `Đã mua ${listing.label}! Đã mở khóa từng món trong Tủ đồ.`,
        'good'
      );
      showBubble('player', 'star', 2600);
      playSimSound('happy', household.soundOn);
      return true;
    },
    [household.soundOn, showBubble, showYardToast, spendCoinsSync]
  );

  const handleBuyShopTop = useCallback(
    (listing: ShopTopListing): boolean => {
      const currentOwned = ownedWardrobeRef.current;
      if (currentOwned.tops.includes(listing.id)) return false;
      if (!spendCoinsSync(listing.price)) return false;
      const nextOwned: OwnedWardrobe = {
        ...currentOwned,
        tops: Array.from(new Set([...currentOwned.tops, listing.id])),
      };
      ownedWardrobeRef.current = nextOwned;
      setOwnedWardrobe(nextOwned);
      showYardToast(`Đã mua ${listing.label}! Mở Tủ đồ → Áo để mặc.`, 'good');
      showBubble('player', 'star', 2400);
      playSimSound('happy', household.soundOn);
      return true;
    },
    [household.soundOn, showBubble, showYardToast, spendCoinsSync]
  );

  const handleBuyShopBottom = useCallback(
    (listing: ShopBottomListing): boolean => {
      const currentOwned = ownedWardrobeRef.current;
      if (currentOwned.bottoms.includes(listing.id)) return false;
      if (!spendCoinsSync(listing.price)) return false;
      const nextOwned: OwnedWardrobe = {
        ...currentOwned,
        bottoms: Array.from(new Set([...currentOwned.bottoms, listing.id])),
      };
      ownedWardrobeRef.current = nextOwned;
      setOwnedWardrobe(nextOwned);
      showYardToast(`Đã mua ${listing.label}! Mở Tủ đồ → Quần/Váy để mặc.`, 'good');
      showBubble('player', 'star', 2400);
      playSimSound('happy', household.soundOn);
      return true;
    },
    [household.soundOn, showBubble, showYardToast, spendCoinsSync]
  );

  const handleBuyShopHat = useCallback(
    (listing: ShopHatListing): boolean => {
      const currentOwned = ownedWardrobeRef.current;
      if ((currentOwned.hats ?? []).includes(listing.id)) return false;
      if (!spendCoinsSync(listing.price)) return false;
      const nextOwned: OwnedWardrobe = {
        ...currentOwned,
        hats: Array.from(new Set([...(currentOwned.hats ?? []), listing.id])),
      };
      ownedWardrobeRef.current = nextOwned;
      setOwnedWardrobe(nextOwned);
      showYardToast(`Đã mua ${listing.label}! Mở Tủ đồ → Đầu để đội.`, 'good');
      showBubble('player', 'star', 2400);
      playSimSound('happy', household.soundOn);
      return true;
    },
    [household.soundOn, showBubble, showYardToast, spendCoinsSync]
  );

  const handleBuyShopShoe = useCallback(
    (listing: ShopShoeListing): boolean => {
      const currentOwned = ownedWardrobeRef.current;
      if (currentOwned.shoes.includes(listing.id)) return false;
      if (!spendCoinsSync(listing.price)) return false;
      const nextOwned: OwnedWardrobe = {
        ...currentOwned,
        shoes: Array.from(new Set([...currentOwned.shoes, listing.id])),
      };
      ownedWardrobeRef.current = nextOwned;
      setOwnedWardrobe(nextOwned);
      showYardToast(`Đã mua ${listing.label}! Mở Tủ đồ → Chân để mang.`, 'good');
      showBubble('player', 'star', 2400);
      playSimSound('happy', household.soundOn);
      return true;
    },
    [household.soundOn, showBubble, showYardToast, spendCoinsSync]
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
    (kind: FurnitureKind): boolean => {
      const authoritativePrice = getCatalogItem(kind).price;
      if (!spendCoinsSync(authoritativePrice)) return false;
      setOwnedFurniture((prev) => ({
        ...prev,
        [kind]: (prev[kind] ?? 0) + 1,
      }));
      handleStartPlaceNew(kind);
      return true;
    },
    [handleStartPlaceNew, spendCoinsSync]
  );

  const handleBuyHouseFurnitureOnly = useCallback(
    (kind: FurnitureKind): boolean => {
      const cat = getCatalogItem(kind);
      if (!spendCoinsSync(cat.price)) return false;
      setOwnedFurniture((prev) => ({
        ...prev,
        [kind]: (prev[kind] ?? 0) + 1,
      }));
      playSimSound('happy', household.soundOn);
      showYardToast(`Đã mua ${cat.name} · Về nhà vào Túi nội thất để đặt.`);
      return true;
    },
    [household.soundOn, showYardToast, spendCoinsSync]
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
          // Paint buckets apply the wallpaper/floor without leaving a bucket object blocking the floor
          if (cat.isPaintBucket && cat.paintTarget) {
            return {
              ...prev,
              wallpaper:
                cat.paintTarget.kind === 'wallpaper'
                  ? cat.paintTarget.value
                  : prev.wallpaper,
              floor:
                cat.paintTarget.kind === 'floor'
                  ? cat.paintTarget.value
                  : prev.floor,
            };
          }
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
        setSelectedUid(cat.isPaintBucket && cat.paintTarget ? null : newUid);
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
    playSimSound('sleep', household.soundOn);
    transitionToScreen('house', {
      beforeSwitch: () => {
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
        window.setTimeout(() => {
          setSleepSignal((prev) => ({ nonce: (prev?.nonce ?? 0) + 1 }));
          showBubble('player', 'sleep', 3500);
        }, 120);
      },
    });
  }, [activeRoom, household.soundOn, showBubble, transitionToScreen]);

  const handleEnterHouseRoom1 = useCallback(() => {
    playSimSound('click', household.soundOn);
    transitionToScreen('house', {
      beforeSwitch: () => {
        setPlacingItem(null);
        setSelectedUid(null);
        setNearTv(null);
        setNearWallSwitch(false);
        setNearLamp(null);
        setTownSelectedLandmark(null);
        setSimActivity(null);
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
      },
    });
  }, [household.soundOn, transitionToScreen]);

  const resetYardSession = useCallback(() => {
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
  }, []);

  const selectedYardItem = yardFarm.items.find((i) => i.uid === selectedYardUid) ?? null;
  const openCoopItem = yardFarm.items.find((i) => i.uid === openCoopUid) ?? null;
  const activePotItem = activePotMenu
    ? yardFarm.items.find(
        (i) => i.uid === activePotMenu.uid && i.kind === 'terracotta-pot'
      ) ?? null
    : null;
  const yardProductTotal = getTotalProductCount(yardFarm.products);

  const handleCancelYardPlacement = useCallback(() => {
    if (placingYardItem?.movingFromUid) {
      setSelectedYardUid(placingYardItem.movingFromUid);
    }
    setPlacingYardItem(null);
  }, [placingYardItem]);

  const handleStartPlaceYardFromBag = useCallback(
    (kind: YardItemKind) => {
      if ((yardFarmRef.current.bag[kind] ?? 0) <= 0) return;
      setSelectedYardUid(null);
      setYardMode('build');
      setPlacingYardItem({ kind, rotY: 0 });
    },
    []
  );

  const handleStartPlaceStoredCoop = useCallback((coop: StoredYardCoop) => {
    setSelectedYardUid(null);
    setYardMode('build');
    setPlacingYardItem({
      kind: coop.kind,
      rotY: 0,
      storedCoopUid: coop.uid,
      storedAnimals: coop.animals,
    });
  }, []);

  const handleStartPlaceStoredPot = useCallback((pot: StoredYardPot) => {
    setSelectedYardUid(null);
    setYardMode('build');
    setPlacingYardItem({
      kind: 'terracotta-pot',
      rotY: 0,
      storedPotUid: pot.uid,
      storedCrop: pot.crop,
    });
  }, []);

  const handleStartMoveSelectedYard = useCallback(() => {
    if (!selectedYardItem) return;
    // Keep the item inside yardFarm.items until commit so refreshing mid-move never loses coops/pots/animals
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
      const curYard = yardFarmRef.current;
      const rx = Number(x.toFixed(2));
      const rz = Number(z.toFixed(2));
      if (
        !isYardSpotValid(
          placingYardItem.kind,
          rx,
          rz,
          rotY,
          curYard.items,
          placingYardItem.movingFromUid
        )
      ) {
        return;
      }

      if (placingYardItem.movingFromUid) {
        const targetUid = placingYardItem.movingFromUid;
        const exists = curYard.items.some((i) => i.uid === targetUid);
        const nextItems = exists
          ? curYard.items.map((i) =>
              i.uid === targetUid ? { ...i, x: rx, z: rz, rotY } : i
            )
          : placingYardItem.movingSnapshot
          ? [...curYard.items, { ...placingYardItem.movingSnapshot, x: rx, z: rz, rotY }]
          : curYard.items;
        commitYardFarmSync({ ...curYard, items: nextItems });
        setPlacingYardItem(null);
        setSelectedYardUid(targetUid);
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
        if (!curYard.storedCoops.some((c) => c.uid === placingYardItem.storedCoopUid)) {
          setPlacingYardItem(null);
          return;
        }
        commitYardFarmSync({
          ...curYard,
          items: [...curYard.items, restored],
          storedCoops: curYard.storedCoops.filter((c) => c.uid !== placingYardItem.storedCoopUid),
        });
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
        if (!curYard.storedPots.some((p) => p.uid === placingYardItem.storedPotUid)) {
          setPlacingYardItem(null);
          return;
        }
        commitYardFarmSync({
          ...curYard,
          items: [...curYard.items, restored],
          storedPots: curYard.storedPots.filter((p) => p.uid !== placingYardItem.storedPotUid),
        });
        setPlacingYardItem(null);
        setSelectedYardUid(restored.uid);
        playSimSound('click', household.soundOn);
        return;
      }

      const kind = placingYardItem.kind;
      const currentCount = curYard.bag[kind] ?? 0;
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
      const nextBag = { ...curYard.bag };
      if (nextCount <= 0) {
        delete nextBag[kind];
      } else {
        nextBag[kind] = nextCount;
      }
      commitYardFarmSync({ ...curYard, items: [...curYard.items, placed], bag: nextBag });
      playSimSound('click', household.soundOn);
      if (nextCount <= 0) {
        setPlacingYardItem(null);
        setSelectedYardUid(placed.uid);
      }
    },
    [placingYardItem, commitYardFarmSync, household.soundOn]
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
    const cur = yardFarmRef.current;
    const price = getNextPotPrice(cur);
    if (price === null || !spendCoinsSync(price)) return;
    const nextTotal = getTotalPotCount(cur) + 1;
    commitYardFarmSync({
      ...cur,
      bag: {
        ...cur.bag,
        'terracotta-pot': (cur.bag['terracotta-pot'] ?? 0) + 1,
      },
    });
    playSimSound('happy', household.soundOn);
    showYardToast(`Đã mua Chậu đất nung (${nextTotal}/24) · Vào Nội thất sân để đặt.`);
  }, [commitYardFarmSync, household.soundOn, showYardToast, spendCoinsSync]);

  const handleBuySupply = useCallback(
    (kind: FarmSupplyKind, qty: number) => {
      if (qty <= 0) return;
      const cost = SUPPLY_PRICES[kind] * qty;
      if (!spendCoinsSync(cost)) return;
      const cur = yardFarmRef.current;
      commitYardFarmSync({
        ...cur,
        supplies: {
          ...cur.supplies,
          [kind]: cur.supplies[kind] + qty,
        },
      });
      playSimSound('happy', household.soundOn);
      showYardToast(
        kind === 'chickenFeed'
          ? `Đã mua +${qty} túi thức ăn gà.`
          : kind === 'cowFeed'
          ? `Đã mua +${qty} túi thức ăn bò sữa.`
          : `Đã mua +${qty} lọ thuốc thú y.`
      );
    },
    [commitYardFarmSync, household.soundOn, showYardToast, spendCoinsSync]
  );

  const handleBuyYardDecor = useCallback(
    (kind: YardItemKind) => {
      const cat = getYardCatalogItem(kind);
      const price = cat.shopPrice;
      if (price === null || !spendCoinsSync(price)) return;
      const cur = yardFarmRef.current;
      commitYardFarmSync({
        ...cur,
        bag: {
          ...cur.bag,
          [kind]: (cur.bag[kind] ?? 0) + 1,
        },
      });
      playSimSound('happy', household.soundOn);
      showYardToast(`Đã mua ${cat.name} · Vào Nội thất sân để đặt.`);
    },
    [commitYardFarmSync, household.soundOn, showYardToast, spendCoinsSync]
  );

  const handleBuyAnimal = useCallback(
    (coopUid: string, species: FarmAnimalSpecies) => {
      const spec = ANIMAL_SPECS[species];
      const cur = yardFarmRef.current;
      const coop = cur.items.find((i) => i.uid === coopUid);
      if (!coop || !isCoopKind(coop.kind)) return;
      const list = coop.animals ?? [];
      if (list.length >= spec.coopCapacity || !spendCoinsSync(spec.babyPrice)) return;
      const baby = createBabyAnimal(species);
      commitYardFarmSync({
        ...cur,
        items: cur.items.map((i) =>
          i.uid === coopUid ? { ...i, animals: [...(i.animals ?? []), baby] } : i
        ),
      });
      playSimSound('happy', household.soundOn);
      showYardToast(`Đã mua 1 ${spec.babyName.toLowerCase()}!`);
    },
    [commitYardFarmSync, household.soundOn, showYardToast, spendCoinsSync]
  );

  const handleFeedAnimal = useCallback(
    (coopUid: string, animalId: string) => {
      const now = Date.now();
      const cur = yardFarmRef.current;
      const coop = cur.items.find((i) => i.uid === coopUid);
      const animal = coop?.animals?.find((a) => a.id === animalId);
      if (!coop || !animal || animal.productReady) return;
      if (animal.fedUntil !== null && now < animal.fedUntil) return;

      const feedKind = getFeedKindForSpecies(animal.species);
      if (cur.supplies[feedKind] <= 0) {
        showYardToast('Hết túi thức ăn! Mua thêm ở Shop Sân Vườn.', 'warn');
        return;
      }

      const becomesSick =
        animal.stage === 'adult' && !animal.isSick && Math.random() < ADULT_SICK_CHANCE;

      commitYardFarmSync({
        ...cur,
        supplies: {
          ...cur.supplies,
          [feedKind]: Math.max(0, cur.supplies[feedKind] - 1),
        },
        items: cur.items.map((i) =>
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
      });
      playSimSound('click', household.soundOn);
      if (becomesSick) {
        showYardToast('Ôi! Vật nuôi vừa bị bệnh và chuyển tím, hãy chữa sớm nhé.', 'sick');
      }
    },
    [commitYardFarmSync, household.soundOn, showYardToast]
  );

  const handleFeedAll = useCallback(
    (coopUid: string) => {
      const now = Date.now();
      const cur = yardFarmRef.current;
      const coop = cur.items.find((i) => i.uid === coopUid);
      if (!coop || !isCoopKind(coop.kind) || !coop.animals) return;
      const species = getCoopSpecies(coop.kind);
      const feedKind = getFeedKindForSpecies(species);
      const hungryIds = coop.animals
        .filter((a) => !a.productReady && (a.fedUntil === null || now >= a.fedUntil))
        .map((a) => a.id);
      if (hungryIds.length === 0) return;

      let bagsLeft = cur.supplies[feedKind];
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

      commitYardFarmSync({
        ...cur,
        supplies: { ...cur.supplies, [feedKind]: bagsLeft },
        items: cur.items.map((i) =>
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
      });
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
    [commitYardFarmSync, household.soundOn, showYardToast]
  );

  const handleCureAnimal = useCallback(
    (coopUid: string, animalId: string) => {
      const cur = yardFarmRef.current;
      const coop = cur.items.find((i) => i.uid === coopUid);
      const animal = coop?.animals?.find((a) => a.id === animalId);
      if (!coop || !animal || !animal.isSick) return;
      if (cur.supplies.medicine <= 0) {
        showYardToast('Hết thuốc thú y! Mua thêm ở Shop Sân Vườn.', 'warn');
        return;
      }

      commitYardFarmSync({
        ...cur,
        supplies: {
          ...cur.supplies,
          medicine: Math.max(0, cur.supplies.medicine - 1),
        },
        items: cur.items.map((i) =>
          i.uid === coopUid
            ? {
                ...i,
                animals: (i.animals ?? []).map((a) =>
                  a.id === animalId ? { ...a, isSick: false } : a
                ),
              }
            : i
        ),
      });
      playSimSound('happy', household.soundOn);
      showYardToast('Đã chữa khỏi bệnh cho vật nuôi!');
    },
    [commitYardFarmSync, household.soundOn, showYardToast]
  );

  const handleHarvestAnimal = useCallback(
    (coopUid: string, animalId: string) => {
      const cur = yardFarmRef.current;
      const coop = cur.items.find((i) => i.uid === coopUid);
      if (!coop || !isCoopKind(coop.kind)) return;
      const animal = coop.animals?.find((a) => a.id === animalId);
      if (!animal || !animal.productReady) return;
      const spec = ANIMAL_SPECS[getCoopSpecies(coop.kind)];
      const spoiled = animal.productSpoiled;

      commitYardFarmSync({
        ...cur,
        products: spoiled
          ? cur.products
          : {
              ...cur.products,
              [spec.productKind]: cur.products[spec.productKind] + 1,
            },
        items: cur.items.map((i) =>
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
      });

      if (spoiled) {
        setSpoiledNoticeAnimalId(animalId);
        if (spoiledTimerRef.current !== null) window.clearTimeout(spoiledTimerRef.current);
        spoiledTimerRef.current = window.setTimeout(() => setSpoiledNoticeAnimalId(null), 4200);
        showYardToast('Vật nuôi bị bệnh nên sản phẩm đã hỏng.', 'sick');
        playSimSound('click', household.soundOn);
      } else {
        showYardToast(`+1 ${spec.productName} đã vào Túi nông trại.`);
        playSimSound('happy', household.soundOn);
      }
    },
    [commitYardFarmSync, household.soundOn, showYardToast]
  );

  const handleHarvestAll = useCallback(
    (coopUid: string) => {
      const cur = yardFarmRef.current;
      const coop = cur.items.find((i) => i.uid === coopUid);
      if (!coop || !isCoopKind(coop.kind) || !coop.animals) return;
      const ready = coop.animals.filter((a) => a.productReady);
      if (ready.length === 0) return;
      const spec = ANIMAL_SPECS[getCoopSpecies(coop.kind)];
      const good = ready.filter((a) => !a.productSpoiled).length;
      const spoiled = ready.length - good;

      commitYardFarmSync({
        ...cur,
        products: {
          ...cur.products,
          [spec.productKind]: cur.products[spec.productKind] + good,
        },
        items: cur.items.map((i) =>
          i.uid === coopUid
            ? {
                ...i,
                animals: (i.animals ?? []).map((a) =>
                  a.productReady ? { ...a, productReady: false, productSpoiled: false } : a
                ),
              }
            : i
        ),
      });

      if (spoiled > 0 && good === 0) {
        showYardToast('Vật nuôi bị bệnh nên sản phẩm đã hỏng.', 'sick');
        playSimSound('click', household.soundOn);
      } else if (spoiled > 0) {
        showYardToast(
          `+${good} ${spec.productName} · ${spoiled} sản phẩm bị hỏng do vật nuôi bị bệnh.`,
          'sick'
        );
        playSimSound('happy', household.soundOn);
      } else {
        showYardToast(`+${good} ${spec.productName} đã vào Túi nông trại.`);
        playSimSound('happy', household.soundOn);
      }
    },
    [commitYardFarmSync, household.soundOn, showYardToast]
  );

  const handleHarvestPot = useCallback(
    (potUid: string) => {
      const cur = yardFarmRef.current;
      const pot = cur.items.find(
        (i) => i.uid === potUid && i.kind === 'terracotta-pot'
      );
      if (!pot || !pot.crop) return;
      if (getCropStage(pot.crop, Date.now()) !== 'mature') return;
      const cropKind = pot.crop.kind;
      const spec = getCropSpec(cropKind);

      commitYardFarmSync({
        ...cur,
        products: {
          ...cur.products,
          crops: {
            ...cur.products.crops,
            [cropKind]: (cur.products.crops[cropKind] ?? 0) + CROP_HARVEST_YIELD,
          },
        },
        items: cur.items.map((i) => {
          if (i.uid !== potUid) return i;
          const rest = { ...i };
          delete rest.crop;
          return rest;
        }),
      });
      setActivePotMenu(null);
      playSimSound('happy', household.soundOn);
      showYardToast(`Đã thu hoạch ${spec.name} vào Túi nông trại!`);
    },
    [commitYardFarmSync, household.soundOn, showYardToast]
  );

  const handlePotClick = useCallback(
    (potUid: string, screenX: number, screenY: number) => {
      const pot = yardFarmRef.current.items.find(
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
    [handleHarvestPot, household.soundOn]
  );

  const handlePlantCrop = useCallback(
    (potUid: string, cropKind: CropKind) => {
      const cur = yardFarmRef.current;
      const pot = cur.items.find(
        (i) => i.uid === potUid && i.kind === 'terracotta-pot'
      );
      if (!pot || pot.crop) return;
      const spec = getCropSpec(cropKind);
      if (!spendCoinsSync(spec.seedPrice)) {
        showYardToast('Không đủ xu để gieo giống cây này.', 'warn');
        return;
      }
      const now = Date.now();
      commitYardFarmSync({
        ...cur,
        items: cur.items.map((i) =>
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
      });
      setActivePotMenu(null);
      playSimSound('happy', household.soundOn);
      showYardToast(`Đã gieo ${spec.name} (${formatShortDuration(spec.growMs)}).`);
    },
    [commitYardFarmSync, household.soundOn, showYardToast, spendCoinsSync]
  );

  const handleSellProduct = useCallback(
    (kind: SellableProductKind, qty: number) => {
      if (qty <= 0) return;
      const cur = yardFarmRef.current;
      const owned =
        kind === 'egg' || kind === 'milk'
          ? cur.products[kind]
          : cur.products.crops[kind] ?? 0;
      const actual = Math.min(owned, qty);
      if (actual <= 0) return;
      const earned = actual * getProductSellPrice(kind);

      if (kind === 'egg' || kind === 'milk') {
        commitYardFarmSync({
          ...cur,
          products: {
            ...cur.products,
            [kind]: Math.max(0, cur.products[kind] - actual),
          },
        });
      } else {
        const nextCrops = { ...cur.products.crops };
        const remain = Math.max(0, (nextCrops[kind] ?? 0) - actual);
        if (remain <= 0) delete nextCrops[kind];
        else nextCrops[kind] = remain;
        commitYardFarmSync({
          ...cur,
          products: {
            ...cur.products,
            crops: nextCrops,
          },
        });
      }
      addCoinsSync(earned);
      playSimSound('happy', household.soundOn);
      showYardToast(
        `Đã bán ${actual} ${getProductLabel(kind)} (+${earned.toLocaleString('vi-VN')} xu).`
      );
    },
    [addCoinsSync, commitYardFarmSync, household.soundOn, showYardToast]
  );

  const handleSellAllProducts = useCallback(() => {
    const cur = yardFarmRef.current;
    const earned = getAllProductsSellValue(cur.products);
    if (earned <= 0) return;
    commitYardFarmSync({
      ...cur,
      products: { ...cur.products, egg: 0, milk: 0, crops: {} },
    });
    addCoinsSync(earned);
    playSimSound('happy', household.soundOn);
    showYardToast(`Đã bán toàn bộ nông sản (+${earned.toLocaleString('vi-VN')} xu).`);
  }, [addCoinsSync, commitYardFarmSync, household.soundOn, showYardToast]);

  const handleQueueDish = useCallback(
    (dishKind: DishKind) => {
      const now = Date.now();
      const cur = yardFarmRef.current;
      if (cur.stoveQueue.length >= MAX_STOVE_SLOTS) return;
      if (!hasIngredientsForDish(cur.products, dishKind)) return;
      const dish = DISH_CATALOG_MAP[dishKind];
      const nextProducts = consumeIngredientsForDish(cur.products, dishKind);
      const startAt =
        cur.stoveQueue.length === 0
          ? now
          : Math.max(now, cur.stoveQueue[cur.stoveQueue.length - 1].readyAt);
      const nextQueue = [
        ...cur.stoveQueue,
        {
          id: `st-${now}-${Math.random().toString(36).slice(2, 6)}`,
          dishKind,
          startedAt: startAt,
          readyAt: startAt + dish.cookMs,
        },
      ];
      commitYardFarmSync({
        ...cur,
        products: nextProducts,
        stoveQueue: nextQueue,
      });
      playSimSound('click', household.soundOn);
    },
    [commitYardFarmSync, household.soundOn]
  );

  const handleCancelQueuedDish = useCallback(
    (slotId: string) => {
      const cur = yardFarmRef.current;
      const idx = cur.stoveQueue.findIndex((s) => s.id === slotId);
      if (idx <= 0) return; // Only queued slots (2 & 3) can be canceled
      const removed = cur.stoveQueue[idx];
      const remaining = cur.stoveQueue.filter((_, i) => i !== idx);
      const rechained = [...remaining];
      for (let i = 1; i < rechained.length; i++) {
        const prevSlot = rechained[i - 1];
        const dur = DISH_CATALOG_MAP[rechained[i].dishKind].cookMs;
        rechained[i] = { ...rechained[i], startedAt: prevSlot.readyAt, readyAt: prevSlot.readyAt + dur };
      }
      commitYardFarmSync({
        ...cur,
        products: refundIngredientsForDish(cur.products, removed.dishKind),
        stoveQueue: rechained,
      });
      playSimSound('click', household.soundOn);
    },
    [commitYardFarmSync, household.soundOn]
  );

  const handleSellDish = useCallback(
    (kind: DishKind, qty: number) => {
      if (qty <= 0) return;
      const cur = yardFarmRef.current;
      const owned = cur.products.dishes?.[kind] ?? 0;
      const actual = Math.min(owned, qty);
      if (actual <= 0) return;
      const dish = DISH_CATALOG_MAP[kind];
      const earned = actual * dish.sellPrice;
      const nextDishes = { ...cur.products.dishes };
      const remain = Math.max(0, (nextDishes[kind] ?? 0) - actual);
      if (remain <= 0) delete nextDishes[kind];
      else nextDishes[kind] = remain;
      const updated = { ...cur, products: { ...cur.products, dishes: nextDishes } };
      commitYardFarmSync(advanceYardCooking(updated, Date.now()).state);
      addCoinsSync(earned);
      playSimSound('happy', household.soundOn);
      showYardToast(`+${earned.toLocaleString('vi-VN')} xu`);
    },
    [addCoinsSync, commitYardFarmSync, household.soundOn, showYardToast]
  );

  const handleSellAllDishes = useCallback(() => {
    const cur = yardFarmRef.current;
    const earned = getAllDishesSellValue(cur.products);
    if (earned <= 0) return;
    const updated = { ...cur, products: { ...cur.products, dishes: {} } };
    commitYardFarmSync(advanceYardCooking(updated, Date.now()).state);
    addCoinsSync(earned);
    playSimSound('happy', household.soundOn);
    showYardToast(`+${earned.toLocaleString('vi-VN')} xu`);
  }, [addCoinsSync, commitYardFarmSync, household.soundOn, showYardToast]);

  const handleUpgradeDishBag = useCallback(() => {
    const cur = yardFarmRef.current;
    const price = getNextDishBagUpgradePrice(cur.dishBagCapacity);
    if (price === null || !spendCoinsSync(price)) return;
    const nextCap = cur.dishBagCapacity + DISH_BAG_STEP;
    const updated = { ...cur, dishBagCapacity: nextCap };
    commitYardFarmSync(advanceYardCooking(updated, Date.now()).state);
    playSimSound('happy', household.soundOn);
    showYardToast(`+${DISH_BAG_STEP} ô món ăn`);
  }, [commitYardFarmSync, household.soundOn, showYardToast, spendCoinsSync]);

  const handleDeliverOrder = useCallback(() => {
    const cur = yardFarmRef.current;
    const order = cur.deliveryOrder;
    if (!canFulfillDeliveryOrder(cur.products, order)) return;
    const now = Date.now();
    const reward = order.rewardCoins;
    const nextDishes = { ...cur.products.dishes };
    for (const req of order.requirements) {
      const remain = Math.max(0, (nextDishes[req.dishKind] ?? 0) - req.qty);
      if (remain <= 0) delete nextDishes[req.dishKind];
      else nextDishes[req.dishKind] = remain;
    }
    const updated: YardFarmState = {
      ...cur,
      products: { ...cur.products, dishes: nextDishes },
      deliveryOrder: {
        id: `ord-cd-${now}`,
        status: 'cooldown',
        requirements: [],
        rewardCoins: 0,
        expiresAt: 0,
        cooldownUntil: now + ORDER_COOLDOWN_MS,
      },
    };
    commitYardFarmSync(advanceYardCooking(updated, now).state);
    addCoinsSync(reward);
    setCartLeaveNonce((n) => n + 1);
    setOrderOpen(false);
    playSimSound('happy', household.soundOn);
    showYardToast(`+${reward.toLocaleString('vi-VN')} xu`);
  }, [addCoinsSync, commitYardFarmSync, household.soundOn, showYardToast]);

  const handleRefreshOrder = useCallback(() => {
    const now = Date.now();
    const cur = yardFarmRef.current;
    commitYardFarmSync({
      ...cur,
      deliveryOrder: {
        id: `ord-cd-${now}`,
        status: 'cooldown',
        requirements: [],
        rewardCoins: 0,
        expiresAt: 0,
        cooldownUntil: now + ORDER_COOLDOWN_MS,
      },
    });
    playSimSound('click', household.soundOn);
  }, [commitYardFarmSync, household.soundOn]);

  const handleSelectFence = useCallback(
    (id: FenceStyleId) => {
      const entry = FENCE_STYLE_CATALOG.find((x) => x.id === id);
      if (!entry) return;
      const cur = yardFarmRef.current;
      const curExt = cur.exterior ?? DEFAULT_EXTERIOR_STYLE;
      const curOwned = cur.ownedExterior ?? DEFAULT_OWNED_EXTERIOR;
      const alreadyOwned = curOwned.fences.includes(id) || entry.price === 0;
      if (!alreadyOwned && !spendCoinsSync(entry.price)) {
        showYardToast('Không đủ xu', 'warn');
        playSimSound('click', household.soundOn);
        return;
      }
      const nextFences = curOwned.fences.includes(id)
        ? curOwned.fences
        : [...curOwned.fences, id];
      commitYardFarmSync({
        ...cur,
        exterior: { ...curExt, fence: id },
        ownedExterior: { ...curOwned, fences: nextFences },
      });
      playSimSound(alreadyOwned ? 'click' : 'happy', household.soundOn);
      showYardToast(entry.name);
    },
    [commitYardFarmSync, household.soundOn, showYardToast, spendCoinsSync]
  );

  const handleSelectGate = useCallback(
    (id: GateStyleId) => {
      const entry = GATE_STYLE_CATALOG.find((x) => x.id === id);
      if (!entry) return;
      const cur = yardFarmRef.current;
      const curExt = cur.exterior ?? DEFAULT_EXTERIOR_STYLE;
      const curOwned = cur.ownedExterior ?? DEFAULT_OWNED_EXTERIOR;
      const alreadyOwned = curOwned.gates.includes(id) || entry.price === 0;
      if (!alreadyOwned && !spendCoinsSync(entry.price)) {
        showYardToast('Không đủ xu', 'warn');
        playSimSound('click', household.soundOn);
        return;
      }
      const nextGates = curOwned.gates.includes(id)
        ? curOwned.gates
        : [...curOwned.gates, id];
      commitYardFarmSync({
        ...cur,
        exterior: { ...curExt, gate: id },
        ownedExterior: { ...curOwned, gates: nextGates },
      });
      playSimSound(alreadyOwned ? 'click' : 'happy', household.soundOn);
      showYardToast(entry.name);
    },
    [commitYardFarmSync, household.soundOn, showYardToast, spendCoinsSync]
  );

  const handleSelectSign = useCallback(
    (id: SignStyleId) => {
      const entry = SIGN_STYLE_CATALOG.find((x) => x.id === id);
      if (!entry) return;
      const cur = yardFarmRef.current;
      const curExt = cur.exterior ?? DEFAULT_EXTERIOR_STYLE;
      const curOwned = cur.ownedExterior ?? DEFAULT_OWNED_EXTERIOR;
      const alreadyOwned = curOwned.signs.includes(id) || entry.price === 0;
      if (!alreadyOwned && !spendCoinsSync(entry.price)) {
        showYardToast('Không đủ xu', 'warn');
        playSimSound('click', household.soundOn);
        return;
      }
      const nextSigns = curOwned.signs.includes(id)
        ? curOwned.signs
        : [...curOwned.signs, id];
      commitYardFarmSync({
        ...cur,
        exterior: { ...curExt, sign: id },
        ownedExterior: { ...curOwned, signs: nextSigns },
      });
      playSimSound(alreadyOwned ? 'click' : 'happy', household.soundOn);
      showYardToast(entry.name);
    },
    [commitYardFarmSync, household.soundOn, showYardToast, spendCoinsSync]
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
          onCookingAreaClick={() => {}}
          onSimActivityChange={setSimActivity}
          onItemConsumed={handleItemConsumed}
          onSceneReady={handleViewportSceneReady}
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
          onSceneReady={handleViewportSceneReady}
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
          onSpendCoins={spendCoinsSync}
          onEnterDanceRoom={() => {
            transitionToScreen('dance', {
              beforeSwitch: () => {
                setTownSelectedLandmark(null);
                setSimActivity(null);
              },
            });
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
            setShowroomOpen(true);
          }}
          onEnterFurnitureShop={() => {
            setTownSelectedLandmark(null);
            setPhoneOpen(false);
            setTownFurnitureShopOpen(true);
          }}
          activeMount={activeMount}
          isRidingMount={isRidingMount}
          onNpcGreet={(npcName) => {
            showBubble('player', 'smile', 2800);
            playSimSound('happy', household.soundOn);
            void npcName;
          }}
          onSceneReady={handleViewportSceneReady}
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
            onSceneReady={handleViewportSceneReady}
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
            onExitDanceRoom={() => {
              transitionToScreen('town', {
                beforeSwitch: () => {
                  setSimActivity(null);
                },
              });
            }}
            onEarnCoins={addCoinsSync}
            onPlayingStateChange={setDanceStageState}
          />
        </>
      ) : (
        <MySimsViewport3D
          config={household.player}
          action={wardrobeAction}
          cameraView="full"
          panelOpen={phoneOpen}
          onSceneReady={handleViewportSceneReady}
        />
      )}

      <MySimsHouseHUD
        screen={mySimScreen}
        activeRoom={activeRoom}
        houseState={houseState}
        household={household}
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
          transitionToScreen(nextScreen, {
            beforeSwitch: () => {
              setPlacingItem(null);
              setSelectedUid(null);
              setNearTv(null);
              setNearWallSwitch(false);
              setNearLamp(null);
              setSimActivity(null);
              if (nextScreen !== 'town') {
                setTownSelectedLandmark(null);
              } else {
                setTownWarpRequest(null);
              }
              if (nextScreen !== 'yard') {
                resetYardSession();
              }
            },
          });
        }}
        qualityPref={qualityPref}
        onChangeQualityPref={handleChangeQualityPref}
        onTeleportToShrine={() => {
          setPhoneOpen(false);
          transitionToScreen('town', {
            destination: 'shrine',
            isSameMapShrineWarp: true,
            beforeSwitch: () => {
              setPlacingItem(null);
              setSelectedUid(null);
              setNearTv(null);
              setNearWallSwitch(false);
              setNearLamp(null);
              setSimActivity(null);
              resetYardSession();
              setTownSelectedLandmark(null);
              setTownWarpRequest((prev) => ({ dest: 'shrine', nonce: (prev?.nonce ?? 0) + 1 }));
            },
          });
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
        onAddBonusCoins={addCoinsSync}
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
          const curOwned = ownedMountsRef.current;
          if (curOwned.includes(spec.id) || !spendCoinsSync(spec.price)) return false;
          const nextOwned = [...curOwned, spec.id];
          ownedMountsRef.current = nextOwned;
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
          if (!ownedMountsRef.current.includes(id)) return;
          setActiveMount(id);
          try {
            localStorage.setItem(MYSIMS_ACTIVE_MOUNT_KEY, id);
          } catch {
            // ignore
          }
          playSimSound('click', household.soundOn);
        }}
        onRideNow={(id: MountId) => {
          if (!ownedMountsRef.current.includes(id)) return;
          setActiveMount(id);
          try {
            localStorage.setItem(MYSIMS_ACTIVE_MOUNT_KEY, id);
          } catch {
            // ignore
          }
          if (mySimScreen === 'house' || mySimScreen === 'dance') {
            showYardToast(
              mySimScreen === 'dance'
                ? 'Không thể cưỡi thú trong phòng nhảy. Hãy ra sân hoặc thị trấn!'
                : 'Không thể cưỡi thú trong nhà. Hãy ra sân hoặc thị trấn!',
              'warn'
            );
            playSimSound('click', household.soundOn);
            return;
          }
          setIsRidingMount(true);
          showBubble('player', 'heart', 2400);
          playSimSound('happy', household.soundOn);
        }}
      />

      <TownFurnitureShopModal
        open={townFurnitureShopOpen && mySimScreen === 'town'}
        coins={coins}
        gems={gems}
        ownedFurniture={ownedFurniture}
        yardFarm={yardFarm}
        onClose={() => setTownFurnitureShopOpen(false)}
        onBuyHouseFurniture={handleBuyHouseFurnitureOnly}
        onBuyYardDecor={handleBuyYardDecor}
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
          if (mySimScreen === 'house' || mySimScreen === 'dance') {
            setMountBagOpen(false);
            showYardToast(
              mySimScreen === 'dance'
                ? 'Không thể cưỡi thú trong phòng nhảy. Hãy ra sân hoặc thị trấn!'
                : 'Không thể cưỡi thú trong nhà. Hãy ra sân hoặc thị trấn!',
              'warn'
            );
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

      <MapLoadingOverlay state={mapLoading} />
    </main>
  );
}
