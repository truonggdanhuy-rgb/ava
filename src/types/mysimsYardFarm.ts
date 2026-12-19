import { AabbObstacle } from '../utils/roomPathfinding';

export type YardItemKind =
  | 'terracotta-pot'
  | 'chicken-coop'
  | 'cow-pen'
  | 'yard-lantern'
  | 'yard-flower-box'
  | 'yard-bench'
  | 'yard-tea-table'
  | 'yard-well'
  | 'yard-hedge-arch';

export type CoopItemKind = 'chicken-coop' | 'cow-pen';
export type FarmAnimalSpecies = 'chicken' | 'cow';
export type FarmAnimalStage = 'baby' | 'adult';
export type FarmProductKind = 'egg' | 'milk';
export type FarmSupplyKind = 'chickenFeed' | 'cowFeed' | 'medicine';

export type CropKind =
  | 'scallion'
  | 'wheat'
  | 'sticky-rice'
  | 'tomato'
  | 'strawberry'
  | 'sugarcane'
  | 'dong-leaf'
  | 'lotus';

export type CropStage = 'seedling' | 'growing' | 'mature';
export type SellableProductKind = FarmProductKind | CropKind;

export interface CropSpec {
  kind: CropKind;
  name: string;
  unit: string;
  usageNote: string;
  growMs: number;
  seedPrice: number;
  /** Sell price per single harvested unit (each harvest yields 2 units silently) */
  sellPrice: number;
}

export const CROP_HARVEST_YIELD = 2;

const MIN_MS = 60 * 1000;
const HOUR_MS = 60 * MIN_MS;

export const CROP_CATALOG: readonly CropSpec[] = [
  {
    kind: 'scallion',
    name: 'Hành lá',
    unit: 'bó',
    usageNote: 'Nấu phở, cháo, trứng chiên',
    growMs: 10 * MIN_MS,
    seedPrice: 6,
    sellPrice: 8,
  },
  {
    kind: 'wheat',
    name: 'Lúa mì',
    unit: 'bó',
    usageNote: 'Làm bánh kem, bánh mì, bánh ngọt',
    growMs: 20 * MIN_MS,
    seedPrice: 10,
    sellPrice: 14,
  },
  {
    kind: 'sticky-rice',
    name: 'Lúa nếp',
    unit: 'bó',
    usageNote: 'Nấu xôi, bánh chưng, bánh tét, chè',
    growMs: 45 * MIN_MS,
    seedPrice: 18,
    sellPrice: 24,
  },
  {
    kind: 'tomato',
    name: 'Cà chua',
    unit: 'quả',
    usageNote: 'Mì Ý, súp, salad, bánh mặn',
    growMs: 1 * HOUR_MS,
    seedPrice: 22,
    sellPrice: 30,
  },
  {
    kind: 'strawberry',
    name: 'Dâu tây',
    unit: 'quả',
    usageNote: 'Bánh kem dâu, mứt, trà sữa',
    growMs: 2 * HOUR_MS,
    seedPrice: 36,
    sellPrice: 50,
  },
  {
    kind: 'sugarcane',
    name: 'Mía đường',
    unit: 'cây',
    usageNote: 'Làm đường nấu bánh kem, chè',
    growMs: 3 * HOUR_MS,
    seedPrice: 48,
    sellPrice: 66,
  },
  {
    kind: 'dong-leaf',
    name: 'Lá dong',
    unit: 'tàu',
    usageNote: 'Gói bánh chưng, bánh tét, bánh nếp',
    growMs: 4 * HOUR_MS,
    seedPrice: 60,
    sellPrice: 84,
  },
  {
    kind: 'lotus',
    name: 'Hoa sen',
    unit: 'bông',
    usageNote: 'Chè hạt sen, trà sen, xôi sen',
    growMs: 8 * HOUR_MS,
    seedPrice: 100,
    sellPrice: 150,
  },
];

export const CROP_CATALOG_MAP: Record<CropKind, CropSpec> = CROP_CATALOG.reduce(
  (acc, crop) => {
    acc[crop.kind] = crop;
    return acc;
  },
  {} as Record<CropKind, CropSpec>
);

export function isCropKind(value: unknown): value is CropKind {
  return typeof value === 'string' && value in CROP_CATALOG_MAP;
}

export function getCropSpec(kind: CropKind): CropSpec {
  return CROP_CATALOG_MAP[kind];
}

export interface PlantedCrop {
  kind: CropKind;
  plantedAt: number;
  readyAt: number;
}

export function getCropStage(crop: PlantedCrop, nowMs: number): CropStage {
  if (nowMs >= crop.readyAt) return 'mature';
  const duration = Math.max(1, crop.readyAt - crop.plantedAt);
  const progress = Math.max(0, Math.min(1, (nowMs - crop.plantedAt) / duration));
  return progress < 0.35 ? 'seedling' : 'growing';
}

export function formatShortDuration(ms: number): string {
  const totalMin = Math.max(1, Math.round(ms / MIN_MS));
  if (totalMin < 60) return `${totalMin}p`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `${h}g` : `${h}g${m}p`;
}

export interface YardCatalogItem {
  kind: YardItemKind;
  name: string;
  shortDesc: string;
  /** World-space footprint width (X) in meters */
  width: number;
  /** World-space footprint depth (Z) in meters */
  depth: number;
  /** Base shop price in coins (null = not sold directly in Yard Shop or escalating) */
  shopPrice: number | null;
  /** True for decor items displayed in the Yard Shop */
  inYardShopDecor?: boolean;
  /** True if this item houses livestock */
  isCoop?: boolean;
  species?: FarmAnimalSpecies;
}

export interface FarmAnimal {
  id: string;
  species: FarmAnimalSpecies;
  stage: FarmAnimalStage;
  /** Completed 2-hour feeds while a baby (chicken: 2 = 4h, cow: 3 = 6h) */
  babyFeedsDone: number;
  /** Epoch ms when the current 2-hour feed completes, or null if hungry */
  fedUntil: number | null;
  /** Only adult animals can become sick; renders tinted purple on the yard */
  isSick: boolean;
  /** Adult finished a 2-hour feed cycle and can be harvested */
  productReady: boolean;
  /** Animal was still sick when the harvest cycle finished -> yields nothing */
  productSpoiled: boolean;
  /** Deterministic seed for idle/wander animation inside the coop */
  seed: number;
}

export interface PlacedYardItem {
  uid: string;
  kind: YardItemKind;
  x: number;
  z: number;
  rotY: number;
  animals?: FarmAnimal[];
  crop?: PlantedCrop;
}

export interface StoredYardCoop {
  uid: string;
  kind: CoopItemKind;
  animals: FarmAnimal[];
}

export interface StoredYardPot {
  uid: string;
  crop: PlantedCrop;
}

export interface YardFarmSupplies {
  chickenFeed: number;
  cowFeed: number;
  medicine: number;
}

export interface YardFarmProducts {
  egg: number;
  milk: number;
  crops: Partial<Record<CropKind, number>>;
}

export interface YardFarmState {
  items: PlacedYardItem[];
  /** Counts of empty non-coop items stored in the yard bag (empty pots & yard decor) */
  bag: Partial<Record<YardItemKind, number>>;
  /** Stored coops with their livestock preserved safely */
  storedCoops: StoredYardCoop[];
  /** Stored terracotta pots that still contain a planted crop */
  storedPots: StoredYardPot[];
  supplies: YardFarmSupplies;
  products: YardFarmProducts;
}

export interface PlacingYardDraft {
  kind: YardItemKind;
  rotY: number;
  /** If moving an existing placed item, its original uid & snapshot (for cancel rollback) */
  movingFromUid?: string;
  movingSnapshot?: PlacedYardItem;
  /** If placing a previously stored coop, restore its uid & animals */
  storedCoopUid?: string;
  storedAnimals?: FarmAnimal[];
  /** If placing a previously stored planted pot, restore its uid & crop */
  storedPotUid?: string;
  storedCrop?: PlantedCrop;
}

/** 1 túi thức ăn = no 2 tiếng cho 1 con */
export const FEED_DURATION_MS = 2 * HOUR_MS;

/** Tỉ lệ vật nuôi trưởng thành bị bệnh mỗi lần cho ăn (vật nuôi bé không bao giờ bệnh) */
export const ADULT_SICK_CHANCE = 0.15;

export const MAX_TERRACOTTA_POTS = 24;

/**
 * Giá mua chậu đất nung theo tổng số chậu hiện có (đặt trên sân + trong túi).
 * Chậu #1 có sẵn ngoài sân. 12 chậu đầu tăng dần ổn định, 12 chậu sau tăng cao nhiều.
 */
export const TERRACOTTA_POT_PRICES: readonly number[] = [
  0, 60, 80, 100, 120, 150, 180, 210, 250, 290, 340, 400,
  600, 800, 1050, 1350, 1700, 2100, 2550, 3050, 3650, 4350, 5150, 6000,
];

/** Giá vật tư nông trại đã cân bằng so với phần thưởng Vũ đạo */
export const SUPPLY_PRICES: Record<FarmSupplyKind, number> = {
  chickenFeed: 5,
  cowFeed: 10,
  medicine: 25,
};

/** Giá bán sản phẩm vật nuôi (đảm bảo luôn có lời nhẹ ngay cả khi phải chữa bệnh kịp) */
export const ANIMAL_PRODUCT_SELL_PRICES: Record<FarmProductKind, number> = {
  egg: 32,
  milk: 75,
};

export function getFeedKindForSpecies(species: FarmAnimalSpecies): 'chickenFeed' | 'cowFeed' {
  return species === 'chicken' ? 'chickenFeed' : 'cowFeed';
}

export function getProductSellPrice(kind: SellableProductKind): number {
  if (kind === 'egg' || kind === 'milk') return ANIMAL_PRODUCT_SELL_PRICES[kind];
  return CROP_CATALOG_MAP[kind].sellPrice;
}

export function getProductLabel(kind: SellableProductKind): string {
  if (kind === 'egg') return 'Trứng gà';
  if (kind === 'milk') return 'Sữa bò';
  return CROP_CATALOG_MAP[kind].name;
}

export function getTotalProductCount(products: YardFarmProducts): number {
  let total = products.egg + products.milk;
  for (const crop of CROP_CATALOG) {
    total += products.crops[crop.kind] ?? 0;
  }
  return total;
}

export function getAllProductsSellValue(products: YardFarmProducts): number {
  let total =
    products.egg * ANIMAL_PRODUCT_SELL_PRICES.egg +
    products.milk * ANIMAL_PRODUCT_SELL_PRICES.milk;
  for (const crop of CROP_CATALOG) {
    total += (products.crops[crop.kind] ?? 0) * crop.sellPrice;
  }
  return total;
}

export interface AnimalSpec {
  species: FarmAnimalSpecies;
  name: string;
  babyName: string;
  adultName: string;
  babyPrice: number;
  coopCapacity: number;
  feedsToGrow: number;
  growHours: number;
  productKind: FarmProductKind;
  productName: string;
  feedKind: 'chickenFeed' | 'cowFeed';
  feedName: string;
}

export const ANIMAL_SPECS: Record<FarmAnimalSpecies, AnimalSpec> = {
  chicken: {
    species: 'chicken',
    name: 'Gà',
    babyName: 'Gà con',
    adultName: 'Gà mái',
    babyPrice: 120,
    coopCapacity: 5,
    feedsToGrow: 2,
    growHours: 4,
    productKind: 'egg',
    productName: 'Trứng gà',
    feedKind: 'chickenFeed',
    feedName: 'Thức ăn gà',
  },
  cow: {
    species: 'cow',
    name: 'Bò sữa',
    babyName: 'Bê con',
    adultName: 'Bò sữa',
    babyPrice: 300,
    coopCapacity: 2,
    feedsToGrow: 3,
    growHours: 6,
    productKind: 'milk',
    productName: 'Sữa bò',
    feedKind: 'cowFeed',
    feedName: 'Thức ăn bò sữa',
  },
};

/** Standardized roomy coop footprint (both coops share identical white fence & size) */
export const COOP_FOOTPRINT = { width: 3.1, depth: 2.5 } as const;

export const YARD_CATALOG: YardCatalogItem[] = [
  {
    kind: 'terracotta-pot',
    name: 'Chậu đất nung',
    shortDesc: 'Trồng cây nông sản ngoài sân',
    width: 0.58,
    depth: 0.58,
    shopPrice: null, // Uses escalating TERRACOTTA_POT_PRICES
  },
  {
    kind: 'chicken-coop',
    name: 'Chuồng gà',
    shortDesc: 'Nuôi tối đa 5 con gà',
    width: COOP_FOOTPRINT.width,
    depth: COOP_FOOTPRINT.depth,
    shopPrice: null,
    isCoop: true,
    species: 'chicken',
  },
  {
    kind: 'cow-pen',
    name: 'Chuồng bò sữa',
    shortDesc: 'Nuôi tối đa 2 con bò sữa',
    width: COOP_FOOTPRINT.width,
    depth: COOP_FOOTPRINT.depth,
    shopPrice: null,
    isCoop: true,
    species: 'cow',
  },
  {
    kind: 'yard-lantern',
    name: 'Đèn lồng sân vườn',
    shortDesc: 'Trụ đèn gỗ ấm áp',
    width: 0.56,
    depth: 0.56,
    shopPrice: 120,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-flower-box',
    name: 'Bồn hoa gỗ',
    shortDesc: 'Khay gỗ trồng hoa nhiều màu',
    width: 1.12,
    depth: 0.58,
    shopPrice: 140,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-bench',
    name: 'Ghế gỗ sân vườn',
    shortDesc: 'Ghế băng đặt trang trí sân',
    width: 1.36,
    depth: 0.56,
    shopPrice: 160,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-tea-table',
    name: 'Bàn trà ngoài trời',
    shortDesc: 'Bàn gỗ tròn và hai ghế đẩu',
    width: 1.24,
    depth: 1.0,
    shopPrice: 220,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-hedge-arch',
    name: 'Cổng vòm hoa lá',
    shortDesc: 'Vòm gỗ phủ lá xanh điểm hoa',
    width: 1.65,
    depth: 0.58,
    shopPrice: 280,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-well',
    name: 'Giếng đá mini',
    shortDesc: 'Tiểu cảnh giếng mái gỗ',
    width: 1.16,
    depth: 1.16,
    shopPrice: 320,
    inYardShopDecor: true,
  },
];

export const YARD_CATALOG_MAP: Record<YardItemKind, YardCatalogItem> = YARD_CATALOG.reduce(
  (acc, item) => {
    acc[item.kind] = item;
    return acc;
  },
  {} as Record<YardItemKind, YardCatalogItem>
);

export function getYardCatalogItem(kind: YardItemKind): YardCatalogItem {
  return YARD_CATALOG_MAP[kind];
}

export function isCoopKind(kind: YardItemKind): kind is CoopItemKind {
  return kind === 'chicken-coop' || kind === 'cow-pen';
}

export function getCoopSpecies(kind: CoopItemKind): FarmAnimalSpecies {
  return kind === 'chicken-coop' ? 'chicken' : 'cow';
}

/** Usable grass interior strictly inside the expanded white picket fence */
export const YARD_FENCE_INTERIOR = {
  minX: -9.45,
  maxX: 9.45,
  minZ: -12.25,
  maxZ: 5.1,
} as const;

/** Fixed zones inside the fence where player items cannot be placed */
export const YARD_BUILD_BLOCKED_ZONES: AabbObstacle[] = [
  // Main 2-story house footprint + front flower beds + porch pad
  { minX: -4.55, maxX: 4.55, minZ: -6.45, maxZ: 0.78 },
  // Front door portal & stepping-stone path to gate (keep walkway open!)
  { minX: -1.22, maxX: 1.22, minZ: 0.55, maxZ: 5.15 },
  // Fixed wooden garden bench on the right lawn
  { minX: 4.72, maxX: 6.38, minZ: 0.82, maxZ: 1.88 },
];

export function getRotatedFootprint(
  width: number,
  depth: number,
  rotY: number
): { halfW: number; halfD: number } {
  const c = Math.abs(Math.cos(rotY));
  const s = Math.abs(Math.sin(rotY));
  return {
    halfW: (width * c + depth * s) * 0.5,
    halfD: (width * s + depth * c) * 0.5,
  };
}

export function getYardItemAabb(
  item: Pick<PlacedYardItem, 'kind' | 'x' | 'z' | 'rotY'>
): AabbObstacle {
  const cat = getYardCatalogItem(item.kind);
  const { halfW, halfD } = getRotatedFootprint(cat.width, cat.depth, item.rotY);
  return {
    minX: item.x - halfW,
    maxX: item.x + halfW,
    minZ: item.z - halfD,
    maxZ: item.z + halfD,
  };
}

export function isYardSpotValid(
  kind: YardItemKind,
  x: number,
  z: number,
  rotY: number,
  existingItems: PlacedYardItem[],
  ignoreUid?: string
): boolean {
  const cat = getYardCatalogItem(kind);
  const { halfW, halfD } = getRotatedFootprint(cat.width, cat.depth, rotY);
  const minX = x - halfW;
  const maxX = x + halfW;
  const minZ = z - halfD;
  const maxZ = z + halfD;

  if (
    minX < YARD_FENCE_INTERIOR.minX ||
    maxX > YARD_FENCE_INTERIOR.maxX ||
    minZ < YARD_FENCE_INTERIOR.minZ ||
    maxZ > YARD_FENCE_INTERIOR.maxZ
  ) {
    return false;
  }

  for (const zone of YARD_BUILD_BLOCKED_ZONES) {
    if (maxX > zone.minX && minX < zone.maxX && maxZ > zone.minZ && minZ < zone.maxZ) {
      return false;
    }
  }

  const gap = 0.06;
  for (const other of existingItems) {
    if (ignoreUid && other.uid === ignoreUid) continue;
    const ob = getYardItemAabb(other);
    if (
      maxX > ob.minX - gap &&
      minX < ob.maxX + gap &&
      maxZ > ob.minZ - gap &&
      minZ < ob.maxZ + gap
    ) {
      return false;
    }
  }

  return true;
}

const STARTER_COORDS: Record<string, { x: number; z: number }> = {
  'coop-chicken-1': { x: -7.2, z: 2.75 },
  'coop-chicken-2': { x: -3.45, z: 2.75 },
  'pen-cow-1': { x: 3.35, z: 3.35 },
  'pen-cow-2': { x: 7.1, z: 3.35 },
  'pot-starter-1': { x: 7.15, z: 1.35 },
};

export function makeDefaultYardFarmState(): YardFarmState {
  return {
    items: [
      { uid: 'coop-chicken-1', kind: 'chicken-coop', x: -7.2, z: 2.75, rotY: 0, animals: [] },
      { uid: 'coop-chicken-2', kind: 'chicken-coop', x: -3.45, z: 2.75, rotY: 0, animals: [] },
      { uid: 'pen-cow-1', kind: 'cow-pen', x: 3.35, z: 3.35, rotY: 0, animals: [] },
      { uid: 'pen-cow-2', kind: 'cow-pen', x: 7.1, z: 3.35, rotY: 0, animals: [] },
      { uid: 'pot-starter-1', kind: 'terracotta-pot', x: 7.15, z: 1.35, rotY: 0 },
    ],
    bag: {},
    storedCoops: [],
    storedPots: [],
    supplies: { chickenFeed: 0, cowFeed: 0, medicine: 0 },
    products: { egg: 0, milk: 0, crops: {} },
  };
}

export const DEFAULT_YARD_FARM_STATE: YardFarmState = makeDefaultYardFarmState();

function sanitizeAnimal(
  raw: unknown,
  fallbackSpecies: FarmAnimalSpecies,
  idx: number
): FarmAnimal | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const species: FarmAnimalSpecies =
    r.species === 'chicken' || r.species === 'cow' ? r.species : fallbackSpecies;
  const stage: FarmAnimalStage = r.stage === 'adult' ? 'adult' : 'baby';
  const spec = ANIMAL_SPECS[species];
  const babyFeedsDone =
    stage === 'adult'
      ? spec.feedsToGrow
      : Math.max(0, Math.min(spec.feedsToGrow, Math.floor(Number(r.babyFeedsDone) || 0)));
  const fedUntil =
    typeof r.fedUntil === 'number' && Number.isFinite(r.fedUntil) && r.fedUntil > 0
      ? r.fedUntil
      : null;
  const isSick = stage === 'adult' ? Boolean(r.isSick) : false;
  const productReady = stage === 'adult' ? Boolean(r.productReady) : false;
  const productSpoiled = productReady ? Boolean(r.productSpoiled) : false;
  return {
    id: typeof r.id === 'string' && r.id ? r.id : `an-${species}-${Date.now()}-${idx}`,
    species,
    stage,
    babyFeedsDone,
    fedUntil,
    isSick,
    productReady,
    productSpoiled,
    seed: typeof r.seed === 'number' && Number.isFinite(r.seed) ? r.seed : (idx + 1) * 1.37,
  };
}

function sanitizePlantedCrop(raw: unknown): PlantedCrop | undefined {
  if (!raw || typeof raw !== 'object') return undefined;
  const r = raw as Record<string, unknown>;
  if (!isCropKind(r.kind)) return undefined;
  const spec = CROP_CATALOG_MAP[r.kind];
  const plantedAt = Number(r.plantedAt);
  const readyAt = Number(r.readyAt);
  if (!Number.isFinite(plantedAt) || plantedAt <= 0) return undefined;
  const safeReadyAt =
    Number.isFinite(readyAt) && readyAt >= plantedAt ? readyAt : plantedAt + spec.growMs;
  return {
    kind: r.kind,
    plantedAt,
    readyAt: safeReadyAt,
  };
}

function findFallbackYardSpot(
  item: PlacedYardItem,
  accepted: PlacedYardItem[]
): { x: number; z: number } | null {
  const starter = STARTER_COORDS[item.uid];
  if (starter && isYardSpotValid(item.kind, starter.x, starter.z, item.rotY, accepted)) {
    return starter;
  }
  const cat = getYardCatalogItem(item.kind);
  const { halfW, halfD } = getRotatedFootprint(cat.width, cat.depth, item.rotY);
  const step = isCoopKind(item.kind) ? 0.8 : 0.65;
  for (
    let z = YARD_FENCE_INTERIOR.maxZ - halfD - 0.1;
    z >= YARD_FENCE_INTERIOR.minZ + halfD + 0.1;
    z -= step
  ) {
    for (
      let x = YARD_FENCE_INTERIOR.minX + halfW + 0.1;
      x <= YARD_FENCE_INTERIOR.maxX - halfW - 0.1;
      x += step
    ) {
      const rx = Math.round(x * 100) / 100;
      const rz = Math.round(z * 100) / 100;
      if (isYardSpotValid(item.kind, rx, rz, item.rotY, accepted)) {
        return { x: rx, z: rz };
      }
    }
  }
  return null;
}

export function normalizeYardFarmState(raw: unknown): YardFarmState {
  if (!raw || typeof raw !== 'object') {
    return makeDefaultYardFarmState();
  }
  const r = raw as Record<string, unknown>;
  const validKinds = new Set<string>(YARD_CATALOG.map((c) => c.kind));

  const parsedItems: PlacedYardItem[] = [];
  if (Array.isArray(r.items)) {
    r.items.forEach((entry, idx) => {
      if (!entry || typeof entry !== 'object') return;
      const e = entry as Record<string, unknown>;
      const kind = e.kind as YardItemKind;
      if (typeof kind !== 'string' || !validKinds.has(kind)) return;
      const x = Number(e.x);
      const z = Number(e.z);
      const rotY = Number(e.rotY) || 0;
      if (!Number.isFinite(x) || !Number.isFinite(z)) return;
      const placed: PlacedYardItem = {
        uid: typeof e.uid === 'string' && e.uid ? e.uid : `y-${kind}-${idx}`,
        kind,
        x,
        z,
        rotY,
      };
      if (isCoopKind(kind)) {
        const sp = getCoopSpecies(kind);
        const cap = ANIMAL_SPECS[sp].coopCapacity;
        const arr = Array.isArray(e.animals) ? e.animals : [];
        placed.animals = arr
          .map((a, ai) => sanitizeAnimal(a, sp, ai))
          .filter((a): a is FarmAnimal => a !== null)
          .slice(0, cap);
      } else if (kind === 'terracotta-pot') {
        const crop = sanitizePlantedCrop(e.crop);
        if (crop) placed.crop = crop;
      }
      parsedItems.push(placed);
    });
  }

  // Gently relocate any legacy overlapping coops/items (e.g. after coop size upgrade) without losing data
  const items: PlacedYardItem[] = [];
  const legacyCoopPositions = new Set(['-5.55,2.25', '-2.95,2.25', '2.75,3.55', '5.25,3.55']);
  const ordered = [...parsedItems].sort((a, b) => Number(isCoopKind(b.kind)) - Number(isCoopKind(a.kind)));
  const overflowCoops: StoredYardCoop[] = [];
  const overflowPots: StoredYardPot[] = [];
  const overflowBag: Partial<Record<YardItemKind, number>> = {};

  for (const it of ordered) {
    const posKey = `${it.x},${it.z}`;
    const starter = STARTER_COORDS[it.uid];
    if (isCoopKind(it.kind) && starter && legacyCoopPositions.has(posKey)) {
      if (isYardSpotValid(it.kind, starter.x, starter.z, it.rotY, items)) {
        items.push({ ...it, x: starter.x, z: starter.z });
        continue;
      }
    }
    if (isYardSpotValid(it.kind, it.x, it.z, it.rotY, items)) {
      items.push(it);
      continue;
    }
    const fallback = findFallbackYardSpot(it, items);
    if (fallback) {
      items.push({ ...it, x: fallback.x, z: fallback.z });
    } else if (isCoopKind(it.kind)) {
      overflowCoops.push({ uid: it.uid, kind: it.kind, animals: it.animals ?? [] });
    } else if (it.kind === 'terracotta-pot' && it.crop) {
      overflowPots.push({ uid: it.uid, crop: it.crop });
    } else {
      overflowBag[it.kind] = (overflowBag[it.kind] ?? 0) + 1;
    }
  }

  const bag: Partial<Record<YardItemKind, number>> = { ...overflowBag };
  if (r.bag && typeof r.bag === 'object') {
    for (const [k, v] of Object.entries(r.bag as Record<string, unknown>)) {
      if (!validKinds.has(k) || isCoopKind(k as YardItemKind)) continue;
      const count = Math.max(0, Math.floor(Number(v) || 0));
      if (count > 0) bag[k as YardItemKind] = (bag[k as YardItemKind] ?? 0) + count;
    }
  }

  const storedCoops: StoredYardCoop[] = [...overflowCoops];
  if (Array.isArray(r.storedCoops)) {
    r.storedCoops.forEach((entry, idx) => {
      if (!entry || typeof entry !== 'object') return;
      const e = entry as Record<string, unknown>;
      if (!isCoopKind(e.kind as YardItemKind)) return;
      const kind = e.kind as CoopItemKind;
      const sp = getCoopSpecies(kind);
      const cap = ANIMAL_SPECS[sp].coopCapacity;
      const arr = Array.isArray(e.animals) ? e.animals : [];
      storedCoops.push({
        uid: typeof e.uid === 'string' && e.uid ? e.uid : `sc-${kind}-${idx}`,
        kind,
        animals: arr
          .map((a, ai) => sanitizeAnimal(a, sp, ai))
          .filter((a): a is FarmAnimal => a !== null)
          .slice(0, cap),
      });
    });
  }

  const storedPots: StoredYardPot[] = [...overflowPots];
  if (Array.isArray(r.storedPots)) {
    r.storedPots.forEach((entry, idx) => {
      if (!entry || typeof entry !== 'object') return;
      const e = entry as Record<string, unknown>;
      const crop = sanitizePlantedCrop(e.crop);
      if (!crop) return;
      storedPots.push({
        uid: typeof e.uid === 'string' && e.uid ? e.uid : `sp-${Date.now()}-${idx}`,
        crop,
      });
    });
  }

  const suppliesRaw = (r.supplies && typeof r.supplies === 'object'
    ? r.supplies
    : {}) as Record<string, unknown>;
  const legacyFeed =
    suppliesRaw.chickenFeed === undefined && suppliesRaw.cowFeed === undefined
      ? Math.max(0, Math.floor(Number(suppliesRaw.feed) || 0))
      : 0;
  const chickenFeed = Math.max(
    0,
    Math.floor(Number(suppliesRaw.chickenFeed ?? legacyFeed) || 0)
  );
  const cowFeed = Math.max(0, Math.floor(Number(suppliesRaw.cowFeed ?? legacyFeed) || 0));

  const productsRaw = (r.products && typeof r.products === 'object'
    ? r.products
    : {}) as Record<string, unknown>;
  const crops: Partial<Record<CropKind, number>> = {};
  if (productsRaw.crops && typeof productsRaw.crops === 'object') {
    for (const [k, v] of Object.entries(productsRaw.crops as Record<string, unknown>)) {
      if (!isCropKind(k)) continue;
      const count = Math.max(0, Math.floor(Number(v) || 0));
      if (count > 0) crops[k] = count;
    }
  }

  return {
    items,
    bag,
    storedCoops,
    storedPots,
    supplies: {
      chickenFeed,
      cowFeed,
      medicine: Math.max(0, Math.floor(Number(suppliesRaw.medicine) || 0)),
    },
    products: {
      egg: Math.max(0, Math.floor(Number(productsRaw.egg) || 0)),
      milk: Math.max(0, Math.floor(Number(productsRaw.milk) || 0)),
      crops,
    },
  };
}

function advanceAnimalList(animals: FarmAnimal[] | undefined, nowMs: number): {
  next: FarmAnimal[] | undefined;
  changed: boolean;
} {
  if (!animals || animals.length === 0) return { next: animals, changed: false };
  let changed = false;
  const next = animals.map((an) => {
    if (an.fedUntil === null || nowMs < an.fedUntil) return an;
    changed = true;
    const spec = ANIMAL_SPECS[an.species];
    if (an.stage === 'baby') {
      const done = an.babyFeedsDone + 1;
      if (done >= spec.feedsToGrow) {
        return {
          ...an,
          stage: 'adult' as const,
          babyFeedsDone: spec.feedsToGrow,
          fedUntil: null,
          isSick: false,
          productReady: false,
          productSpoiled: false,
        };
      }
      return {
        ...an,
        babyFeedsDone: done,
        fedUntil: null,
      };
    }
    return {
      ...an,
      fedUntil: null,
      productReady: true,
      productSpoiled: an.isSick,
    };
  });
  return changed ? { next, changed: true } : { next: animals, changed: false };
}

/**
 * Advances all livestock timers against real wall-clock `nowMs`.
 * Returns the exact same object reference when nothing changed (zero wasted renders).
 */
export function advanceYardAnimals(state: YardFarmState, nowMs: number): YardFarmState {
  let anyChanged = false;
  const nextItems = state.items.map((item) => {
    if (!item.animals || item.animals.length === 0) return item;
    const res = advanceAnimalList(item.animals, nowMs);
    if (!res.changed) return item;
    anyChanged = true;
    return { ...item, animals: res.next };
  });

  const nextStored = state.storedCoops.map((coop) => {
    if (!coop.animals || coop.animals.length === 0) return coop;
    const res = advanceAnimalList(coop.animals, nowMs);
    if (!res.changed) return coop;
    anyChanged = true;
    return { ...coop, animals: res.next ?? [] };
  });

  if (!anyChanged) return state;
  return {
    ...state,
    items: nextItems,
    storedCoops: nextStored,
  };
}

export function getTotalPotCount(state: YardFarmState): number {
  const placed = state.items.filter((i) => i.kind === 'terracotta-pot').length;
  const inBag = state.bag['terracotta-pot'] ?? 0;
  const stored = state.storedPots.length;
  return placed + inBag + stored;
}

export function getNextPotPrice(state: YardFarmState): number | null {
  const total = getTotalPotCount(state);
  if (total >= MAX_TERRACOTTA_POTS) return null;
  return TERRACOTTA_POT_PRICES[total] ?? TERRACOTTA_POT_PRICES[TERRACOTTA_POT_PRICES.length - 1];
}

export function formatCountdown(msRemaining: number): string {
  const totalSec = Math.max(0, Math.ceil(msRemaining / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export function createBabyAnimal(species: FarmAnimalSpecies): FarmAnimal {
  return {
    id: `an-${species}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    species,
    stage: 'baby',
    babyFeedsDone: 0,
    fedUntil: null,
    isSick: false,
    productReady: false,
    productSpoiled: false,
    seed: Math.random() * 100,
  };
}

export function getCoopBadgeStatus(
  item: PlacedYardItem
): 'none' | 'sick' | 'ready-egg' | 'ready-milk' {
  if (!isCoopKind(item.kind) || !item.animals || item.animals.length === 0) return 'none';
  if (item.animals.some((a) => a.isSick)) return 'sick';
  if (item.animals.some((a) => a.productReady)) {
    return item.kind === 'chicken-coop' ? 'ready-egg' : 'ready-milk';
  }
  return 'none';
}
