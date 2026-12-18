import { useCallback, useEffect, useRef, useState } from 'react';
import { HouseholdCreatorModal } from './components/HouseholdCreatorModal';
import {
  EntityMenuType,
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
import { MySimsTownViewport3D } from './components/MySimsTownViewport3D';
import { MySimsViewport3D } from './components/MySimsViewport3D';
import { TownLandmarkInfo } from './types/mysimsTown';
import {
  MySimAction,
  MySimCameraView,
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
  ControlledSim,
  DEFAULT_HOUSEHOLD_STATE,
  DEFAULT_PUPPY_NEEDS,
  DEFAULT_SIM_NEEDS,
  DEFAULT_STORY_MEMORY,
  getRoomVietnameseName,
  HouseholdState,
  PuppyActionId,
  PuppyNeeds,
  SimBubbleIconId,
  SimNeeds,
  SOCIAL_ACTIONS,
  SocialActionId,
  SpeechBubbleState,
} from './types/simsLife';
import {
  getSocialActionIcons,
  playSimSound,
} from './utils/simsDialogue';
import {
  evaluateMultiRoomDecision,
  evaluatePetMultiRoomDecision,
} from './utils/simsAutonomyBrain';

const MYSIMS_STORAGE_KEY = 'chibi_island_mysims_side_v1';
const MYSIMS_HOUSES_STORAGE_KEY = 'chibi_island_mysims_houses_v6';
const MYSIMS_COINS_KEY = 'chibi_island_mysims_coins_v1';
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

function loadSavedHousehold(): HouseholdState {
  try {
    const raw = localStorage.getItem(MYSIMS_HOUSEHOLD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<HouseholdState>;
      return {
        ...DEFAULT_HOUSEHOLD_STATE,
        ...parsed,
        controlledSim: parsed.controlledSim === 'partner' ? 'partner' : 'player',
        companionMode: parsed.companionMode === 'together' ? 'together' : 'free',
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
        player: { ...DEFAULT_HOUSEHOLD_STATE.player, ...legacySim },
      };
    }
    return DEFAULT_HOUSEHOLD_STATE;
  } catch {
    return DEFAULT_HOUSEHOLD_STATE;
  }
}

function loadSavedRooms(): SavedRoomsPayload {
  try {
    const rawV5 = localStorage.getItem(MYSIMS_HOUSES_STORAGE_KEY);
    if (rawV5) {
      const parsed = JSON.parse(rawV5) as Partial<SavedRoomsPayload>;
      const rooms = parsed.rooms || ({} as Partial<Record<HouseRoomId, MySimsHouseState>>);
      return {
        activeRoom:
          parsed.activeRoom && parsed.activeRoom in DEFAULT_ROOMS_STATE
            ? parsed.activeRoom
            : 'living',
        rooms: {
          living: rooms.living?.items ? rooms.living : DEFAULT_ROOMS_STATE.living,
          bedroom: rooms.bedroom?.items ? rooms.bedroom : DEFAULT_ROOMS_STATE.bedroom,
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
  const [entityMenu, setEntityMenu] = useState<EntityMenuType>(null);
  const [townSelectedLandmark, setTownSelectedLandmark] =
    useState<TownLandmarkInfo | null>(null);

  // Household & Sims Life state
  const [household, setHousehold] = useState<HouseholdState>(loadSavedHousehold);
  const [showCreator, setShowCreator] = useState<boolean>(
    () => !loadSavedHousehold().initialized
  );
  const [activeCookingJob, setActiveCookingJob] = useState<ActiveCookingJob | null>(null);
  const [cookingProgressPct, setCookingProgressPct] = useState<number>(0);
  const [simActivity, setSimActivity] = useState<SimActivityKind | null>(null);
  const [autonomousDesiredActivity, setAutonomousDesiredActivity] =
    useState<SimActivityKind | null>(null);
  const [autoActivities, setAutoActivities] = useState<Record<ControlledSim, SimActivityKind | null>>({
    player: null,
    partner: null,
  });

  const [cookingSignal, setCookingSignal] = useState<{ nonce: number } | null>(null);
  const [sleepSignal, setSleepSignal] = useState<{ nonce: number } | null>(null);
  const [socialPulse, setSocialPulse] = useState<{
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
  const [wardrobeCamera, setWardrobeCamera] = useState<MySimCameraView>('full');
  const [savedRooms, setSavedRooms] = useState<SavedRoomsPayload>(loadSavedRooms);
  const [houseMode, setHouseMode] = useState<HouseMode>('play');
  const [houseSimAction, setHouseSimAction] = useState<MySimAction>('idle');
  const [selectedUid, setSelectedUid] = useState<string | null>(null);
  const [placingItem, setPlacingItem] = useState<PlacingItemDraft | null>(null);
  const [gridSnap, setGridSnap] = useState<boolean>(false);
  const [coins, setCoins] = useState<number>(loadSavedCoins);
  const [nearTv, setNearTv] = useState<{ uid: string; isOn: boolean } | null>(null);
  const [tvToggleSignal, setTvToggleSignal] = useState<{
    uid: string;
    nonce: number;
  } | null>(null);

  const activeRoom = savedRooms.activeRoom;
  const houseState = savedRooms.rooms[activeRoom];
  const selectedItem =
    selectedUid ? houseState.items.find((i) => i.uid === selectedUid) || null : null;

  const householdRef = useRef(household);
  householdRef.current = household;
  const roomsRef = useRef(savedRooms.rooms);
  roomsRef.current = savedRooms.rooms;
  const activeRoomRef = useRef(activeRoom);
  activeRoomRef.current = activeRoom;
  const nextPartnerDecisionAtRef = useRef<number>(Date.now() + 6500);
  const nextPetDecisionAtRef = useRef<number>(Date.now() + 9500);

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
        current.social + (isPetSit ? 2.5 : -0.09)
      ),
    };
  };

  // 1-second Sims Life simulation loop (Clock + Needs Decay + Autonomous & Active Restoration)
  useEffect(() => {
    if (!household.initialized || showCreator) return;

    const timer = window.setInterval(() => {
      const now = Date.now();

      setSpeechBubbles((prev) => {
        if (
          (prev.playerIcon && now > prev.playerUntil) ||
          (prev.partnerIcon && now > prev.partnerUntil) ||
          (prev.puppyIcon && now > prev.puppyUntil)
        ) {
          return {
            playerIcon: prev.playerIcon && now <= prev.playerUntil ? prev.playerIcon : null,
            playerUntil: prev.playerUntil,
            partnerIcon: prev.partnerIcon && now <= prev.partnerUntil ? prev.partnerIcon : null,
            partnerUntil: prev.partnerUntil,
            puppyIcon: prev.puppyIcon && now <= prev.puppyUntil ? prev.puppyIcon : null,
            puppyUntil: prev.puppyUntil,
          };
        }
        return prev;
      });

      setHousehold((prev) => {
        const ctrlSlot = prev.controlledSim || 'player';
        const playerAct = ctrlSlot === 'player' ? simActivity : autoActivities.player;
        const partnerAct = ctrlSlot === 'partner' ? simActivity : autoActivities.partner;

        const anyoneSleeping = playerAct === 'bed' || partnerAct === 'bed';
        const minuteStep = anyoneSleeping ? 7 : 2.5;
        let nextMinutes = prev.gameMinutes + minuteStep;
        let nextDay = prev.dayCount;
        if (nextMinutes >= 1440) {
          nextMinutes -= 1440;
          nextDay += 1;
        }

        const nextPlayerNeeds = applyActivityToNeeds(
          prev.playerNeeds,
          playerAct,
          ctrlSlot !== 'player'
        );
        const nextPartnerNeeds = applyActivityToNeeds(
          prev.partnerNeeds,
          partnerAct,
          ctrlSlot !== 'partner'
        );

        const nextPuppyNeeds: PuppyNeeds = {
          hunger: clampNeed(prev.puppyNeeds.hunger - 0.11),
          fun: clampNeed(
            prev.puppyNeeds.fun +
              (playerAct === 'pet-sit' || partnerAct === 'pet-sit' ? 3.2 : -0.12)
          ),
          hygiene: clampNeed(prev.puppyNeeds.hygiene - 0.08),
        };

        return {
          ...prev,
          dayCount: nextDay,
          gameMinutes: nextMinutes,
          playerNeeds: nextPlayerNeeds,
          partnerNeeds: nextPartnerNeeds,
          puppyNeeds: nextPuppyNeeds,
        };
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [household.initialized, showCreator, simActivity, autoActivities]);

  // Multi-room independent Sim & Pet autonomy brain (Adorable Home + Sims Mobile)
  useEffect(() => {
    if (!household.initialized || showCreator || houseMode !== 'play') return;

    const timer = window.setInterval(() => {
      const now = Date.now();
      const h = householdRef.current;
      const rooms = roomsRef.current;
      const currentRoom = activeRoomRef.current;
      const ctrlSlot: ControlledSim = h.controlledSim || 'player';
      const otherSlot: ControlledSim = ctrlSlot === 'player' ? 'partner' : 'player';
      const currentSimRooms = h.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms;

      if (now >= nextPartnerDecisionAtRef.current) {
        const selfPerson = otherSlot === 'player' ? h.player : h.partner;
        const loverPerson = ctrlSlot === 'player' ? h.player : h.partner;
        const selfNeeds = otherSlot === 'player' ? h.playerNeeds : h.partnerNeeds;
        const loverNeeds = ctrlSlot === 'player' ? h.playerNeeds : h.partnerNeeds;
        const selfPersonality =
          otherSlot === 'player' ? h.playerPersonality : h.partnerPersonality;

        const plan = evaluateMultiRoomDecision({
          selfName: selfPerson.displayName || 'Tôi',
          loverName: loverPerson.displayName || 'Bạn',
          selfRoom: currentSimRooms[otherSlot],
          loverRoom: currentSimRooms[ctrlSlot],
          petRoom: currentSimRooms.pet,
          pet: h.puppy,
          needs: selfNeeds,
          loverNeeds,
          personality: selfPersonality,
          companionMode: h.companionMode,
          gameMinutes: h.gameMinutes,
          rooms,
        });

        nextPartnerDecisionAtRef.current = now + plan.durationMs;
        setAutonomousDesiredActivity(plan.activity);
        setAutoActivities((prev) =>
          prev[otherSlot] === plan.activity ? prev : { ...prev, [otherSlot]: plan.activity }
        );
        setHousehold((prev) => ({
          ...prev,
          partnerRoom: plan.room,
          partnerActivityLabel: plan.activityLabel,
          simRooms: {
            ...(prev.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms),
            [otherSlot]: plan.room,
          },
        }));

        if (plan.room === currentRoom) {
          const sameRoomNow = currentSimRooms[ctrlSlot] === currentRoom;
          if (
            sameRoomNow &&
            plan.activity !== 'bed' &&
            plan.activity !== 'bathtub' &&
            plan.activity !== 'shower' &&
            Math.random() < 0.34
          ) {
            setSocialPulse((prev) => ({ nonce: (prev?.nonce ?? 0) + 1, type: 'chat' }));
            showBubble(ctrlSlot, 'chat', 3600);
            window.setTimeout(() => {
              showBubble(otherSlot, Math.random() < 0.5 ? 'heart' : 'smile', 4000);
            }, 350);
          } else if (plan.thoughtIcon) {
            showBubble(otherSlot, plan.thoughtIcon, 4200);
          }
        }
      }

      if (now >= nextPetDecisionAtRef.current) {
        const petPlan = evaluatePetMultiRoomDecision({
          pet: h.puppy,
          petRoom: currentSimRooms.pet,
          puppyNeeds: h.puppyNeeds,
          playerRoom: currentSimRooms.player,
          partnerRoom: currentSimRooms.partner,
          gameMinutes: h.gameMinutes,
          rooms,
        });
        nextPetDecisionAtRef.current = now + petPlan.durationMs;
        setHousehold((prev) => ({
          ...prev,
          petActivityLabel: petPlan.activityLabel,
          simRooms: {
            ...(prev.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms),
            pet: petPlan.room,
          },
        }));
        if (petPlan.thoughtIcon && petPlan.room === currentRoom && Math.random() < 0.65) {
          showBubble('puppy', petPlan.thoughtIcon, 3600);
        }
      }
    }, 3500);

    return () => window.clearInterval(timer);
  }, [household.initialized, showCreator, houseMode, showBubble]);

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
        const ctrlSpeaker: ControlledSim = household.controlledSim || 'player';
        const otherSpeaker: ControlledSim = ctrlSpeaker === 'player' ? 'partner' : 'player';
        showBubble(ctrlSpeaker, 'food', 4000);
        if (finishedJob.forBoth) {
          window.setTimeout(() => {
            showBubble(otherSpeaker, 'heart', 4000);
          }, 500);
        }
      }
    }, 150);

    return () => window.clearInterval(timer);
  }, [
    activeCookingJob,
    household.controlledSim,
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

  const handleDuplicateSelected = useCallback(() => {
    if (!selectedItem) return;
    setSelectedUid(null);
    setPlacingItem({
      mode: 'new',
      kind: selectedItem.kind,
      color: selectedItem.color,
      rotY: selectedItem.rotY,
    });
  }, [selectedItem]);

  const handleCallPartnerHere = useCallback(() => {
    const ctrlSlot: ControlledSim = household.controlledSim || 'player';
    const otherSlot: ControlledSim = ctrlSlot === 'player' ? 'partner' : 'player';
    const roomLabel = getRoomVietnameseName(activeRoom);

    setAutonomousDesiredActivity(null);
    nextPartnerDecisionAtRef.current = Date.now() + 20000;
    setHousehold((prev) => ({
      ...prev,
      partnerRoom: activeRoom,
      partnerActivityLabel: `vừa sang ${roomLabel} bên bạn`,
      simRooms: {
        ...(prev.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms),
        [otherSlot]: activeRoom,
      },
    }));

    showBubble(ctrlSlot, 'chat', 3400);
    playSimSound('happy', household.soundOn);

    window.setTimeout(() => {
      setSocialPulse((prev) => ({ nonce: (prev?.nonce ?? 0) + 1, type: 'chat' }));
      showBubble(otherSlot, 'double-heart', 4200);
    }, 180);
  }, [activeRoom, household.controlledSim, household.soundOn, showBubble]);

  const handleSocialAction = useCallback(
    (actionId: SocialActionId) => {
      const def = SOCIAL_ACTIONS.find((a) => a.id === actionId);
      if (!def || household.affection < def.minAffection) return;

      const ctrlSlot: ControlledSim = household.controlledSim || 'player';
      const otherSlot: ControlledSim = ctrlSlot === 'player' ? 'partner' : 'player';

      const needBringLover =
        actionId !== 'cook-together' && household.simRooms?.[otherSlot] !== activeRoom;
      const needBringPet =
        actionId === 'pet-puppy-together' && household.simRooms?.pet !== activeRoom;

      if (needBringLover) {
        setAutonomousDesiredActivity(null);
        nextPartnerDecisionAtRef.current = Date.now() + 20000;
      }

      const icons = getSocialActionIcons(actionId);
      showBubble(ctrlSlot, icons.playerIcon, 4000);

      setHousehold((prev) => ({
        ...prev,
        affection: Math.min(100, prev.affection + def.affectionGain),
        ...(needBringLover || needBringPet
          ? {
              partnerRoom: needBringLover ? activeRoom : prev.partnerRoom,
              partnerActivityLabel: needBringLover
                ? `đang ở bên bạn tại ${getRoomVietnameseName(activeRoom)}`
                : prev.partnerActivityLabel,
              simRooms: {
                ...(prev.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms),
                ...(needBringLover ? { [otherSlot]: activeRoom } : {}),
                ...(needBringPet ? { pet: activeRoom } : {}),
              },
            }
          : {}),
        playerNeeds: {
          ...prev.playerNeeds,
          social: clampNeed(prev.playerNeeds.social + def.socialGain),
          fun: clampNeed(prev.playerNeeds.fun + def.funGain),
        },
        partnerNeeds: {
          ...prev.partnerNeeds,
          social: clampNeed(prev.partnerNeeds.social + def.socialGain),
          fun: clampNeed(prev.partnerNeeds.fun + def.funGain),
        },
        puppyNeeds:
          actionId === 'pet-puppy-together'
            ? {
                ...prev.puppyNeeds,
                fun: clampNeed(prev.puppyNeeds.fun + 28),
              }
            : prev.puppyNeeds,
      }));

      const pulseType: SocialPulseType =
        actionId === 'hug'
          ? 'hug'
          : actionId === 'kiss'
          ? 'kiss'
          : actionId === 'hold-hands'
          ? 'hold-hands'
          : actionId === 'sofa-lean'
          ? 'sofa-lean'
          : actionId === 'slow-dance'
          ? 'slow-dance'
          : actionId === 'whisper'
          ? 'whisper'
          : actionId === 'pet-puppy-together'
          ? 'pet-together'
          : 'chat';

      if (needBringLover || needBringPet) {
        window.setTimeout(() => {
          setSocialPulse((prev) => ({ nonce: (prev?.nonce ?? 0) + 1, type: pulseType }));
        }, 90);
      } else {
        setSocialPulse((prev) => ({ nonce: (prev?.nonce ?? 0) + 1, type: pulseType }));
      }
      playSimSound(actionId === 'pet-puppy-together' ? 'puppy' : 'happy', household.soundOn);

      window.setTimeout(() => {
        showBubble(otherSlot, icons.partnerIcon, 4400);
        if (actionId === 'pet-puppy-together') {
          showBubble('puppy', 'heart', 3600);
        }
      }, 360);

      if (actionId === 'cook-together') {
        setEntityMenu(null);
        setMySimScreen('house');
        setHouseMode('play');
        setPhoneApp('cooking');
        setPhoneOpen(true);
      }
    },
    [activeRoom, household.affection, household.controlledSim, household.simRooms, household.soundOn, showBubble]
  );

  const handleStartCooking = useCallback(
    (recipe: CookingRecipe, forBoth: boolean, serveOnTable: boolean) => {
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
        forBoth,
        serveOnTable,
        startedAt: Date.now(),
        durationMs: recipe.durationSec * 1000,
      });
      setCookingProgressPct(4);
      setCookingSignal((prev) => ({ nonce: (prev?.nonce ?? 0) + 1 }));
      playSimSound('click', household.soundOn);
      showBubble(
        household.controlledSim || 'player',
        'cook',
        recipe.durationSec * 1000
      );
    },
    [
      activeCookingJob,
      coins,
      household.controlledSim,
      household.cookingLevel,
      household.soundOn,
      houseMode,
      mySimScreen,
      showBubble,
    ]
  );

  const handlePuppyAction = useCallback(
    (actionId: PuppyActionId) => {
      const ctrlSlot: ControlledSim = household.controlledSim || 'player';
      const coinBonus = 10;
      setCoins((c) => c + coinBonus);

      setHousehold((prev) => {
        const pn = { ...prev.puppyNeeds };
        let playerFunBoost = 12;
        if (actionId === 'pet' || actionId === 'sit-beside') {
          pn.fun = clampNeed(pn.fun + (actionId === 'sit-beside' ? 26 : 20));
          playerFunBoost = actionId === 'sit-beside' ? 18 : 14;
        } else if (actionId === 'feed') {
          pn.hunger = clampNeed(pn.hunger + 35);
          pn.fun = clampNeed(pn.fun + 8);
          playerFunBoost = 8;
        } else if (actionId === 'play') {
          pn.fun = clampNeed(pn.fun + 32);
          pn.hygiene = clampNeed(pn.hygiene - 6);
          playerFunBoost = 22;
        } else if (actionId === 'bath') {
          pn.hygiene = clampNeed(pn.hygiene + 42);
          pn.fun = clampNeed(pn.fun + 8);
          playerFunBoost = 10;
        }

        const needBringPet = prev.simRooms?.pet !== activeRoom;
        const targetNeedsKey = ctrlSlot === 'partner' ? 'partnerNeeds' : 'playerNeeds';
        return {
          ...prev,
          puppyNeeds: pn,
          ...(needBringPet
            ? {
                petActivityLabel: `đang quấn quýt bên bạn ở ${getRoomVietnameseName(activeRoom)}`,
                simRooms: {
                  ...(prev.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms),
                  pet: activeRoom,
                },
              }
            : {}),
          [targetNeedsKey]: {
            ...prev[targetNeedsKey],
            fun: clampNeed(prev[targetNeedsKey].fun + playerFunBoost),
            social: clampNeed(prev[targetNeedsKey].social + 12),
          },
        };
      });

      const pulseDelay = household.simRooms?.pet !== activeRoom ? 90 : 0;
      window.setTimeout(() => {
        setSocialPulse((prev) => ({
          nonce: (prev?.nonce ?? 0) + 1,
          type: actionId === 'sit-beside' ? 'sit-beside' : 'puppy',
        }));
      }, pulseDelay);
      playSimSound('puppy', household.soundOn);

      const iconMap: Record<PuppyActionId, { player: SimBubbleIconId; pup: SimBubbleIconId }> = {
        pet: { player: 'heart', pup: 'pet' },
        feed: { player: 'food', pup: 'smile' },
        play: { player: 'sparkles', pup: 'star' },
        bath: { player: 'bath', pup: 'sparkles' },
        'sit-beside': { player: 'pet', pup: 'heart' },
      };

      showBubble(ctrlSlot, iconMap[actionId].player, 3600);
      showBubble('puppy', iconMap[actionId].pup, 3800);
    },
    [activeRoom, household.controlledSim, household.simRooms, household.soundOn, showBubble]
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
      const ctrlSlot: ControlledSim = household.controlledSim || 'player';
      const targetKey = ctrlSlot === 'partner' ? 'partnerNeeds' : 'playerNeeds';

      setHousehold((prev) => ({
        ...prev,
        [targetKey]: {
          ...prev[targetKey],
          hunger: clampNeed(prev[targetKey].hunger + effect.hunger),
          fun: clampNeed(prev[targetKey].fun + effect.fun),
          energy: clampNeed(prev[targetKey].energy + effect.energy),
        },
      }));
      playSimSound('happy', household.soundOn);
      showBubble(
        ctrlSlot,
        kind === 'tea-mug' || kind === 'espresso-maker' ? 'coffee' : 'food',
        3600
      );
    },
    [household.controlledSim, household.soundOn, showBubble]
  );

  const handleQuickSleep = useCallback(() => {
    const ctrlSlot: ControlledSim = household.controlledSim || 'player';
    setEntityMenu(null);
    setPhoneOpen(false);
    setTownSelectedLandmark(null);
    setMySimScreen('house');
    setHouseMode('play');
    setPlacingItem(null);
    setSelectedUid(null);
    setSavedRooms((prev) => ({ ...prev, activeRoom: 'bedroom' }));
    setHousehold((prev) => ({
      ...prev,
      simRooms: {
        ...(prev.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms),
        [ctrlSlot]: 'bedroom',
      },
    }));
    playSimSound('sleep', household.soundOn);
    window.setTimeout(() => {
      setSleepSignal((prev) => ({ nonce: (prev?.nonce ?? 0) + 1 }));
      showBubble(ctrlSlot, 'sleep', 3500);
    }, 120);
  }, [household.controlledSim, household.soundOn, showBubble]);

  const controlledSimConfig =
    household.controlledSim === 'partner' ? household.partner : household.player;

  return (
    <main
      className={`relative h-full w-full overflow-hidden ${
        mySimScreen === 'house'
          ? 'bg-[#2E2219]'
          : mySimScreen === 'town'
          ? 'bg-[#73B55C]'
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
          controlledSim={household.controlledSim}
          companionMode={household.companionMode}
          simRooms={household.simRooms}
          autonomousDesiredActivity={autonomousDesiredActivity}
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
          onRotatePlacing={() =>
            setPlacingItem((prev) =>
              prev ? { ...prev, rotY: prev.rotY + Math.PI / 4 } : null
            )
          }
          onPartnerClick={() => {
            if (houseMode !== 'play') return;
            const ctrlSlot: ControlledSim = household.controlledSim || 'player';
            const otherSlot: ControlledSim = ctrlSlot === 'player' ? 'partner' : 'player';
            setSocialPulse((prev) => ({ nonce: (prev?.nonce ?? 0) + 1, type: 'chat' }));
            showBubble(ctrlSlot, 'chat', 2600);
            showBubble(otherSlot, 'heart', 3000);
            setPhoneOpen(false);
            setEntityMenu('partner');
          }}
          onPuppyClick={() => {
            if (houseMode !== 'play') return;
            setPhoneOpen(false);
            setEntityMenu('puppy');
          }}
          onCookingAreaClick={() => {
            setEntityMenu(null);
            setHouseMode('play');
            setPhoneApp('cooking');
            setPhoneOpen(true);
          }}
          onSimActivityChange={setSimActivity}
          onAutonomousActivityChange={(who, act) =>
            setAutoActivities((prev) =>
              prev[who] === act ? prev : { ...prev, [who]: act }
            )
          }
          onItemConsumed={handleItemConsumed}
        />
      ) : mySimScreen === 'town' ? (
        <MySimsTownViewport3D
          simConfig={household.player}
          partnerConfig={household.partner}
          puppyConfig={household.puppy}
          controlledSim={household.controlledSim}
          speechBubbles={speechBubbles}
          socialPulse={socialPulse}
          selectedLandmark={townSelectedLandmark}
          onSelectLandmark={setTownSelectedLandmark}
          onPartnerClick={() => {
            const ctrlSlot: ControlledSim = household.controlledSim || 'player';
            const otherSlot: ControlledSim = ctrlSlot === 'player' ? 'partner' : 'player';
            showBubble(ctrlSlot, 'chat', 2600);
            showBubble(otherSlot, 'heart', 3000);
            setPhoneOpen(false);
            setEntityMenu('partner');
          }}
          onPuppyClick={() => {
            setPhoneOpen(false);
            setEntityMenu('puppy');
          }}
          onNpcGreet={(npcName) => {
            const ctrlSlot: ControlledSim = household.controlledSim || 'player';
            showBubble(ctrlSlot, 'smile', 2800);
            playSimSound('happy', household.soundOn);
            void npcName;
          }}
        />
      ) : (
        <MySimsViewport3D
          config={controlledSimConfig}
          action={wardrobeAction}
          cameraView={wardrobeCamera}
          panelOpen={phoneOpen}
        />
      )}

      {household.initialized && !showCreator && (
        <MySimsHouseHUD
          screen={mySimScreen}
          activeRoom={activeRoom}
          houseState={houseState}
          household={household}
          activeCookingJob={activeCookingJob}
          cookingProgressPct={cookingProgressPct}
          simActivity={simActivity}
          simConfig={controlledSimConfig}
          houseSimAction={houseSimAction}
          wardrobeAction={wardrobeAction}
          wardrobeCamera={wardrobeCamera}
          mode={houseMode}
          selectedItem={selectedItem}
          placingItem={placingItem}
          gridSnap={gridSnap}
          coins={coins}
          phoneOpen={phoneOpen}
          phoneApp={phoneApp}
          entityMenu={entityMenu}
          selectedTownLandmark={townSelectedLandmark}
          nearTv={nearTv}
          onToggleNearTv={(uid) =>
            setTvToggleSignal((prev) => ({ uid, nonce: (prev?.nonce ?? 0) + 1 }))
          }
          onSetPhoneOpen={(open) => {
            if (open) {
              setEntityMenu(null);
            }
            setPhoneOpen(open);
          }}
          onSetPhoneApp={setPhoneApp}
          onSetEntityMenu={(menu) => {
            if (menu) {
              setPhoneOpen(false);
            }
            setEntityMenu(menu);
          }}
          onClearTownLandmark={() => setTownSelectedLandmark(null)}
          onChangeScreen={(nextScreen) => {
            setPlacingItem(null);
            setSelectedUid(null);
            setNearTv(null);
            setEntityMenu(null);
            if (nextScreen !== 'town') {
              setTownSelectedLandmark(null);
            }
            setMySimScreen(nextScreen);
          }}
          onSelectRoom={(nextRoom) => {
            setPlacingItem(null);
            setSelectedUid(null);
            setNearTv(null);
            setEntityMenu(null);
            setSimActivity(null);
            setSavedRooms((prev) => ({ ...prev, activeRoom: nextRoom }));
            setHousehold((prev) => {
              const ctrlSlot: ControlledSim = prev.controlledSim || 'player';
              return {
                ...prev,
                simRooms: {
                  ...(prev.simRooms || DEFAULT_HOUSEHOLD_STATE.simRooms),
                  [ctrlSlot]: nextRoom,
                },
              };
            });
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
          onSetWardrobeCamera={setWardrobeCamera}
          onSwitchWardrobeSim={(who) =>
            setHousehold((prev) => ({
              ...prev,
              controlledSim: who,
            }))
          }
          onUpdateSimConfig={(patch) =>
            setHousehold((prev) => {
              const targetKey = prev.controlledSim === 'partner' ? 'partner' : 'player';
              return {
                ...prev,
                [targetKey]: { ...prev[targetKey], ...patch },
              };
            })
          }
          onLoadSimPreset={(preset) =>
            setHousehold((prev) => {
              const targetKey = prev.controlledSim === 'partner' ? 'partner' : 'player';
              return {
                ...prev,
                [targetKey]: {
                  ...preset,
                  displayName: prev[targetKey].displayName || preset.displayName,
                },
              };
            })
          }
          onToggleLamp={() =>
            updateActiveRoom((prev) => ({ ...prev, lampOn: !prev.lampOn }))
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
          onDuplicateSelected={handleDuplicateSelected}
          onDeleteSelected={() => {
            if (!selectedUid) return;
            const delUid = selectedUid;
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
          onResetHouse={() => {
            setPlacingItem(null);
            setSelectedUid(null);
            updateActiveRoom(() => DEFAULT_ROOMS_STATE[activeRoom]);
          }}
          onSocialAction={handleSocialAction}
          onStartCooking={handleStartCooking}
          onPuppyAction={handlePuppyAction}
          onSwitchControlledSim={(who) => {
            const targetRoom =
              household.simRooms?.[who] ||
              (who === 'partner' ? household.partnerRoom : activeRoom) ||
              activeRoom;
            setHousehold((prev) => ({
              ...prev,
              controlledSim: who,
              partnerRoom: prev.simRooms?.[who === 'partner' ? 'player' : 'partner'] || prev.partnerRoom,
            }));
            setSavedRooms((prev) => ({ ...prev, activeRoom: targetRoom }));
            setSimActivity(null);
            setAutonomousDesiredActivity(null);
            nextPartnerDecisionAtRef.current = Date.now() + 8000;
            showBubble(who, 'sparkles', 2200);
          }}
          onToggleCompanionMode={() =>
            setHousehold((prev) => {
              const nextMode = prev.companionMode === 'together' ? 'free' : 'together';
              showBubble(
                prev.controlledSim === 'partner' ? 'player' : 'partner',
                nextMode === 'together' ? 'double-heart' : 'sparkles',
                2600
              );
              return { ...prev, companionMode: nextMode };
            })
          }
          onCallPartnerHere={handleCallPartnerHere}
          onToggleSound={() =>
            setHousehold((prev) => ({ ...prev, soundOn: !prev.soundOn }))
          }
          onOpenHouseholdCreator={() => {
            setPhoneOpen(false);
            setShowCreator(true);
          }}
          onQuickSleep={handleQuickSleep}
        />
      )}

      {(!household.initialized || showCreator) && (
        <HouseholdCreatorModal
          initialHousehold={household}
          allowCancel={household.initialized}
          onCancel={() => setShowCreator(false)}
          onComplete={(result) => {
            const partnerInitRoom: HouseRoomId =
              activeRoom === 'dining' ? 'living' : 'dining';
            const partnerInitLabel =
              partnerInitRoom === 'dining'
                ? 'đang pha trà ấm trong bếp'
                : 'đang thư giãn ở phòng khách';
            setHousehold((prev) => ({
              ...prev,
              initialized: true,
              player: result.player,
              playerPersonality: result.playerPersonality,
              partner: result.partner,
              partnerPersonality: result.partnerPersonality,
              puppy: result.puppy,
              partnerRoom: partnerInitRoom,
              partnerActivityLabel: partnerInitLabel,
              simRooms: {
                player: activeRoom,
                partner: partnerInitRoom,
                pet: activeRoom,
              },
            }));
            nextPartnerDecisionAtRef.current = Date.now() + 9000;
            nextPetDecisionAtRef.current = Date.now() + 12000;
            setShowCreator(false);
            showBubble('player', 'smile', 3600);
            showBubble('puppy', 'heart', 4200);
            playSimSound('happy', household.soundOn);
          }}
        />
      )}
    </main>
  );
}
