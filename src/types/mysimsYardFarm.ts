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
  | 'yard-hedge-arch'
  // --- Yard Decor Pack (Bàn ghế, Dù, Xích đu, Cắm trại, BBQ, Quầy nước, Cây cối, Lối đi, Đèn dây, Decor) ---
  | 'yard-stone-table-set'
  | 'yard-parasol-cream'
  | 'yard-parasol-beach'
  | 'yard-parasol-floral'
  | 'yard-wood-swing'
  | 'yard-love-swing'
  | 'yard-glamping-tent'
  | 'yard-park-bench-iron'
  | 'yard-picnic-table'
  | 'yard-fire-pit'
  | 'yard-bbq-grill'
  | 'yard-lemonade-stand'
  | 'yard-pottery-easel'
  | 'yard-sakura-tree'
  | 'yard-flamboyant-tree'
  | 'yard-crape-myrtle-tree'
  | 'yard-coconut-palm'
  | 'yard-banana-plant'
  | 'yard-bed-tulip'
  | 'yard-bed-sunflower'
  | 'yard-bed-lavender'
  | 'yard-step-stone'
  | 'yard-step-brick'
  | 'yard-step-wood'
  | 'yard-fairy-mushrooms'
  | 'yard-flower-wheelbarrow'
  | 'yard-string-lights-warm'
  | 'yard-string-lights-pastel'
  | 'yard-string-lights-star'
  | 'yard-hedge-cube'
  | 'yard-hedge-corner'
  | 'yard-toro-lantern'
  | 'yard-path-lantern-paper'
  | 'yard-path-mushroom-lamp'
  | 'yard-mailbox-red'
  | 'yard-birdhouse'
  | 'yard-vintage-bicycle'
  | 'yard-statue-gnome'
  | 'yard-statue-frog'
  | 'yard-windmill'
  | 'yard-lantern-palace'
  | 'yard-lantern-silk-pair'
  | 'yard-lantern-jade'
  | 'yard-picnic-blanket'
  | 'yard-garden-bar'
  | 'yard-bar-stool'
  | 'yard-butterfly-bush'
  | 'yard-hydrangea-bush'
  // --- Lễ Hội Tết Việt Nam (6 món) ---
  | 'yard-tet-peach-blossom'
  | 'yard-tet-apricot-blossom'
  | 'yard-tet-banh-chung-table'
  | 'yard-tet-welcome-arch'
  | 'yard-tet-firecracker-stand'
  | 'yard-tet-calligraphy-booth'
  // --- Giáng Sinh / Noel (6 món) ---
  | 'yard-xmas-tree-grand'
  | 'yard-xmas-snowman'
  | 'yard-xmas-sleigh'
  | 'yard-xmas-reindeer-glow'
  | 'yard-xmas-arch-wreath'
  | 'yard-xmas-hot-cocoa-cart'
  // --- Lễ Hội Quốc Tế (6 món) ---
  | 'yard-intl-torii-gate'
  | 'yard-intl-sakura-lantern-set'
  | 'yard-intl-halloween-pumpkin-set'
  | 'yard-intl-diwali-rangoli'
  | 'yard-intl-eiffel-mini'
  | 'yard-intl-carnival-balloon-arch'
  // --- Cây thông Noel đèn đổi màu (không hộp quà) ---
  | 'yard-xmas-tree-regular'
  | 'yard-xmas-tree-giant'
  // --- Bàn ghế gỗ đơn / đôi sân vườn ---
  | 'yard-wood-chair-single'
  | 'yard-wood-loveseat-double'
  | 'yard-wood-garden-set'
  // --- Decor sinh động: Trạm chờ xe buýt Hoa Đào ---
  | 'yard-bus-stop-shelter'
  // --- Tiệc ngoài trời (4 món) ---
  | 'yard-party-buffet-table'
  | 'yard-party-cocktail-table'
  | 'yard-party-bunting-poles'
  | 'yard-party-champagne-stand'
  // --- Thiên nhiên sân vườn (4 món) ---
  | 'yard-nature-lotus-basin'
  | 'yard-nature-wisteria-arch'
  | 'yard-nature-herb-bed'
  | 'yard-nature-moss-stream-rocks';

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
    usageNote: 'Trứng chiên, bánh mì, xôi',
    growMs: 10 * MIN_MS,
    seedPrice: 12,
    sellPrice: 16,
  },
  {
    kind: 'wheat',
    name: 'Lúa mì',
    unit: 'bó',
    usageNote: 'Bánh mì, mì Ý, bánh kem',
    growMs: 20 * MIN_MS,
    seedPrice: 20,
    sellPrice: 28,
  },
  {
    kind: 'sticky-rice',
    name: 'Lúa nếp',
    unit: 'bó',
    usageNote: 'Xôi, bánh chưng, chè sen',
    growMs: 45 * MIN_MS,
    seedPrice: 36,
    sellPrice: 52,
  },
  {
    kind: 'tomato',
    name: 'Cà chua',
    unit: 'quả',
    usageNote: 'Súp cà chua, mì sốt cà',
    growMs: 1 * HOUR_MS,
    seedPrice: 44,
    sellPrice: 65,
  },
  {
    kind: 'strawberry',
    name: 'Dâu tây',
    unit: 'quả',
    usageNote: 'Sữa dâu, bánh kem dâu',
    growMs: 2 * HOUR_MS,
    seedPrice: 72,
    sellPrice: 112,
  },
  {
    kind: 'sugarcane',
    name: 'Mía đường',
    unit: 'cây',
    usageNote: 'Trà sen, sữa dâu, chè sen',
    growMs: 3 * HOUR_MS,
    seedPrice: 96,
    sellPrice: 158,
  },
  {
    kind: 'dong-leaf',
    name: 'Lá dong',
    unit: 'tàu',
    usageNote: 'Bánh chưng, bánh tét ngọt',
    growMs: 4 * HOUR_MS,
    seedPrice: 120,
    sellPrice: 205,
  },
  {
    kind: 'lotus',
    name: 'Hoa sen',
    unit: 'bông',
    usageNote: 'Trà sen, bánh sen, chè sen',
    growMs: 8 * HOUR_MS,
    seedPrice: 200,
    sellPrice: 355,
  },
];

export type DishKind =
  | 'trung-chien-hanh'
  | 'banh-mi-trung'
  | 'sup-ca-chua'
  | 'xoi-nep-hanh'
  | 'mi-y-sot-ca'
  | 'sua-tuoi-dau'
  | 'nuoc-mia-sen'
  | 'banh-crepe-sen'
  | 'banh-kem-dau'
  | 'banh-chung'
  | 'che-hat-sen'
  | 'banh-tet-sua';

export interface DishIngredient {
  kind: SellableProductKind;
  qty: number;
}

export interface DishSpec {
  kind: DishKind;
  name: string;
  cookMs: number;
  sellPrice: number;
  ingredients: readonly DishIngredient[];
}

export const DISH_CATALOG: readonly DishSpec[] = [
  {
    kind: 'trung-chien-hanh',
    name: 'Trứng chiên hành',
    cookMs: 4 * MIN_MS,
    sellPrice: 125,
    ingredients: [
      { kind: 'egg', qty: 1 },
      { kind: 'scallion', qty: 1 },
    ],
  },
  {
    kind: 'banh-mi-trung',
    name: 'Bánh mì ốp la',
    cookMs: 6 * MIN_MS,
    sellPrice: 165,
    ingredients: [
      { kind: 'wheat', qty: 1 },
      { kind: 'egg', qty: 1 },
      { kind: 'scallion', qty: 1 },
    ],
  },
  {
    kind: 'sup-ca-chua',
    name: 'Súp cà chua trứng',
    cookMs: 8 * MIN_MS,
    sellPrice: 310,
    ingredients: [
      { kind: 'tomato', qty: 2 },
      { kind: 'egg', qty: 1 },
      { kind: 'scallion', qty: 1 },
    ],
  },
  {
    kind: 'xoi-nep-hanh',
    name: 'Xôi hành lá',
    cookMs: 10 * MIN_MS,
    sellPrice: 170,
    ingredients: [
      { kind: 'sticky-rice', qty: 2 },
      { kind: 'scallion', qty: 1 },
    ],
  },
  {
    kind: 'mi-y-sot-ca',
    name: 'Mì sốt cà chua',
    cookMs: 12 * MIN_MS,
    sellPrice: 260,
    ingredients: [
      { kind: 'wheat', qty: 2 },
      { kind: 'tomato', qty: 2 },
    ],
  },
  {
    kind: 'sua-tuoi-dau',
    name: 'Sữa dâu tươi',
    cookMs: 10 * MIN_MS,
    sellPrice: 785,
    ingredients: [
      { kind: 'milk', qty: 1 },
      { kind: 'strawberry', qty: 2 },
      { kind: 'sugarcane', qty: 1 },
    ],
  },
  {
    kind: 'nuoc-mia-sen',
    name: 'Trà sen mía',
    cookMs: 12 * MIN_MS,
    sellPrice: 720,
    ingredients: [
      { kind: 'sugarcane', qty: 1 },
      { kind: 'lotus', qty: 1 },
    ],
  },
  {
    kind: 'banh-crepe-sen',
    name: 'Bánh sữa hoa sen',
    cookMs: 16 * MIN_MS,
    sellPrice: 1145,
    ingredients: [
      { kind: 'wheat', qty: 1 },
      { kind: 'milk', qty: 2 },
      { kind: 'lotus', qty: 1 },
      { kind: 'egg', qty: 1 },
    ],
  },
  {
    kind: 'banh-kem-dau',
    name: 'Bánh kem dâu',
    cookMs: 18 * MIN_MS,
    sellPrice: 865,
    ingredients: [
      { kind: 'wheat', qty: 2 },
      { kind: 'milk', qty: 1 },
      { kind: 'strawberry', qty: 2 },
      { kind: 'sugarcane', qty: 1 },
    ],
  },
  {
    kind: 'banh-chung',
    name: 'Bánh chưng',
    cookMs: 20 * MIN_MS,
    sellPrice: 740,
    ingredients: [
      { kind: 'sticky-rice', qty: 2 },
      { kind: 'dong-leaf', qty: 2 },
      { kind: 'scallion', qty: 1 },
    ],
  },
  {
    kind: 'che-hat-sen',
    name: 'Chè hạt sen',
    cookMs: 22 * MIN_MS,
    sellPrice: 1510,
    ingredients: [
      { kind: 'lotus', qty: 2 },
      { kind: 'sugarcane', qty: 2 },
      { kind: 'sticky-rice', qty: 1 },
    ],
  },
  {
    kind: 'banh-tet-sua',
    name: 'Bánh tét ngọt',
    cookMs: 24 * MIN_MS,
    sellPrice: 905,
    ingredients: [
      { kind: 'sticky-rice', qty: 2 },
      { kind: 'dong-leaf', qty: 1 },
      { kind: 'milk', qty: 1 },
      { kind: 'sugarcane', qty: 1 },
    ],
  },
];

export const DISH_CATALOG_MAP: Record<DishKind, DishSpec> = DISH_CATALOG.reduce(
  (acc, dish) => {
    acc[dish.kind] = dish;
    return acc;
  },
  {} as Record<DishKind, DishSpec>
);

export function isDishKind(value: unknown): value is DishKind {
  return typeof value === 'string' && value in DISH_CATALOG_MAP;
}

export function getDishSpec(kind: DishKind): DishSpec {
  return DISH_CATALOG_MAP[kind];
}

export const MAX_STOVE_SLOTS = 3;
export const INITIAL_DISH_BAG_CAPACITY = 10;
export const MAX_DISH_BAG_CAPACITY = 60;
export const DISH_BAG_STEP = 5;
export const DISH_BAG_UPGRADE_PRICES: readonly number[] = [
  100, 180, 280, 400, 550, 750, 980, 1250, 1550, 1900,
];

export const ORDER_WAIT_MS = 12 * HOUR_MS;
export const ORDER_COOLDOWN_MS = 10 * MIN_MS;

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
  /** True for flat paving / stepping stones that players can walk smoothly across */
  isFlatWalkable?: boolean;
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
  dishes: Partial<Record<DishKind, number>>;
}

export interface StoveQueueSlot {
  id: string;
  dishKind: DishKind;
  startedAt: number;
  readyAt: number;
}

export interface DeliveryOrderItem {
  dishKind: DishKind;
  qty: number;
}

export interface DeliveryOrderState {
  id: string;
  status: 'active' | 'cooldown';
  requirements: DeliveryOrderItem[];
  rewardCoins: number;
  /** Epoch ms when active order expires (12h) */
  expiresAt: number;
  /** Epoch ms when cooldown ends and a new order arrives (10m) */
  cooldownUntil: number;
}

export type FenceStyleId =
  | 'classic-white'
  | 'royal-iron'
  | 'cottage-stone'
  | 'sakura-garden';

export type GateStyleId =
  | 'classic-picket'
  | 'rose-arch'
  | 'royal-wrought'
  | 'torii-sakura';

export type SignStyleId =
  | 'wood-classic'
  | 'vintage-enamel'
  | 'marble-brass'
  | 'sakura-crest';

export interface YardExteriorStyle {
  fence: FenceStyleId;
  gate: GateStyleId;
  sign: SignStyleId;
}

export interface OwnedExteriorStyles {
  fences: FenceStyleId[];
  gates: GateStyleId[];
  signs: SignStyleId[];
}

export interface ExteriorCatalogEntry<T extends string> {
  id: T;
  name: string;
  price: number;
  accent: string;
  secondary: string;
}

export const FENCE_STYLE_CATALOG: ExteriorCatalogEntry<FenceStyleId>[] = [
  { id: 'classic-white', name: 'Gỗ Trắng', price: 0, accent: '#FAF6EC', secondary: '#E5DCC8' },
  { id: 'royal-iron', name: 'Sắt Hoàng Gia', price: 1200, accent: '#2D343C', secondary: '#E8C152' },
  { id: 'cottage-stone', name: 'Vách Cây Xanh', price: 1800, accent: '#4E9D4D', secondary: '#88C973' },
  { id: 'sakura-garden', name: 'Anh Đào', price: 2600, accent: '#F7C6D4', secondary: '#D99B72' },
];

export const GATE_STYLE_CATALOG: ExteriorCatalogEntry<GateStyleId>[] = [
  { id: 'classic-picket', name: 'Vòm Gỗ Trắng', price: 0, accent: '#FAF6EC', secondary: '#DDD2BC' },
  { id: 'rose-arch', name: 'Vòm Hồng Anh', price: 900, accent: '#F47EA6', secondary: '#45A049' },
  { id: 'royal-wrought', name: 'Vòm Hoàng Gia', price: 1600, accent: '#2A3138', secondary: '#F2C94C' },
  { id: 'torii-sakura', name: 'Vòm Anh Đào', price: 2200, accent: '#DF6550', secondary: '#FAD2DF' },
];

export const SIGN_STYLE_CATALOG: ExteriorCatalogEntry<SignStyleId>[] = [
  { id: 'wood-classic', name: 'Gỗ Mộc', price: 0, accent: '#9E6E42', secondary: '#FAF2DE' },
  { id: 'vintage-enamel', name: 'Men Cổ Điển', price: 600, accent: '#4FA58B', secondary: '#E8C152' },
  { id: 'marble-brass', name: 'Cẩm Thạch Vàng', price: 1100, accent: '#21473C', secondary: '#F5CB4E' },
  { id: 'sakura-crest', name: 'Hoa Anh Đào', price: 1500, accent: '#E87C9E', secondary: '#FFF7E8' },
];

export const DEFAULT_EXTERIOR_STYLE: YardExteriorStyle = {
  fence: 'classic-white',
  gate: 'classic-picket',
  sign: 'wood-classic',
};

export const DEFAULT_OWNED_EXTERIOR: OwnedExteriorStyles = {
  fences: ['classic-white'],
  gates: ['classic-picket'],
  signs: ['wood-classic'],
};

export function isFenceStyleId(v: unknown): v is FenceStyleId {
  return FENCE_STYLE_CATALOG.some((x) => x.id === v);
}
export function isGateStyleId(v: unknown): v is GateStyleId {
  return GATE_STYLE_CATALOG.some((x) => x.id === v);
}
export function isSignStyleId(v: unknown): v is SignStyleId {
  return SIGN_STYLE_CATALOG.some((x) => x.id === v);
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
  dishBagCapacity: number;
  stoveQueue: StoveQueueSlot[];
  deliveryOrder: DeliveryOrderState;
  exterior?: YardExteriorStyle;
  ownedExterior?: OwnedExteriorStyles;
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
export const ADULT_SICK_CHANCE = 0.12;

export const MAX_TERRACOTTA_POTS = 24;

/**
 * Giá mua chậu đất nung theo tổng số chậu hiện có (đặt trên sân + trong túi).
 * Chậu #1 có sẵn ngoài sân. 12 chậu đầu tăng dần ổn định, 12 chậu sau tăng cao nhiều.
 */
export const TERRACOTTA_POT_PRICES: readonly number[] = [
  0, 60, 80, 100, 120, 150, 180, 210, 250, 290, 340, 400,
  500, 620, 760, 920, 1100, 1300, 1520, 1760, 2000, 2250, 2500, 2800,
];

/** Giá vật tư nông trại đã cân bằng so với phần thưởng Vũ đạo */
export const SUPPLY_PRICES: Record<FarmSupplyKind, number> = {
  chickenFeed: 5,
  cowFeed: 10,
  medicine: 25,
};

/** Giá bán sản phẩm vật nuôi (đảm bảo luôn lời ngay cả khi phải chữa bệnh kịp) */
export const ANIMAL_PRODUCT_SELL_PRICES: Record<FarmProductKind, number> = {
  egg: 75,
  milk: 180,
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

export function getProductCount(products: YardFarmProducts, kind: SellableProductKind): number {
  if (kind === 'egg') return products.egg;
  if (kind === 'milk') return products.milk;
  return products.crops[kind] ?? 0;
}

export function getDishRawValue(dish: DishSpec): number {
  let sum = 0;
  for (const ing of dish.ingredients) {
    sum += getProductSellPrice(ing.kind) * ing.qty;
  }
  return sum;
}

export function getTotalDishCount(products: YardFarmProducts): number {
  let total = 0;
  for (const dish of DISH_CATALOG) {
    total += products.dishes?.[dish.kind] ?? 0;
  }
  return total;
}

export function getTotalRawProductCount(products: YardFarmProducts): number {
  let total = products.egg + products.milk;
  for (const crop of CROP_CATALOG) {
    total += products.crops[crop.kind] ?? 0;
  }
  return total;
}

export function getTotalProductCount(products: YardFarmProducts): number {
  return getTotalRawProductCount(products) + getTotalDishCount(products);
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

export function getAllDishesSellValue(products: YardFarmProducts): number {
  let total = 0;
  for (const dish of DISH_CATALOG) {
    total += (products.dishes?.[dish.kind] ?? 0) * dish.sellPrice;
  }
  return total;
}

export function hasIngredientsForDish(products: YardFarmProducts, dishKind: DishKind): boolean {
  const dish = DISH_CATALOG_MAP[dishKind];
  return dish.ingredients.every((ing) => getProductCount(products, ing.kind) >= ing.qty);
}

export function consumeIngredientsForDish(
  products: YardFarmProducts,
  dishKind: DishKind
): YardFarmProducts {
  const dish = DISH_CATALOG_MAP[dishKind];
  let egg = products.egg;
  let milk = products.milk;
  const crops = { ...products.crops };
  for (const ing of dish.ingredients) {
    if (ing.kind === 'egg') egg = Math.max(0, egg - ing.qty);
    else if (ing.kind === 'milk') milk = Math.max(0, milk - ing.qty);
    else crops[ing.kind] = Math.max(0, (crops[ing.kind] ?? 0) - ing.qty);
  }
  return { ...products, egg, milk, crops };
}

export function refundIngredientsForDish(
  products: YardFarmProducts,
  dishKind: DishKind
): YardFarmProducts {
  const dish = DISH_CATALOG_MAP[dishKind];
  let egg = products.egg;
  let milk = products.milk;
  const crops = { ...products.crops };
  for (const ing of dish.ingredients) {
    if (ing.kind === 'egg') egg += ing.qty;
    else if (ing.kind === 'milk') milk += ing.qty;
    else crops[ing.kind] = (crops[ing.kind] ?? 0) + ing.qty;
  }
  return { ...products, egg, milk, crops };
}

export function getNextDishBagUpgradePrice(currentCapacity: number): number | null {
  if (currentCapacity >= MAX_DISH_BAG_CAPACITY) return null;
  const level = Math.max(
    0,
    Math.floor((currentCapacity - INITIAL_DISH_BAG_CAPACITY) / DISH_BAG_STEP)
  );
  return (
    DISH_BAG_UPGRADE_PRICES[level] ??
    DISH_BAG_UPGRADE_PRICES[DISH_BAG_UPGRADE_PRICES.length - 1]
  );
}

export function generateDeliveryOrder(nowMs: number = Date.now()): DeliveryOrderState {
  const pool = [...DISH_CATALOG];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = pool[i];
    pool[i] = pool[j];
    pool[j] = tmp;
  }
  const count = 3 + Math.floor(Math.random() * 3); // 3 to 5 distinct dishes
  const picked = pool.slice(0, count);
  const requirements: DeliveryOrderItem[] = picked.map((dish) => ({
    dishKind: dish.kind,
    qty: dish.sellPrice >= 700 ? 1 : Math.random() < 0.55 ? 1 : 2,
  }));
  const rewardCoins = requirements.reduce(
    (sum, item) => sum + DISH_CATALOG_MAP[item.dishKind].sellPrice * item.qty,
    0
  );
  return {
    id: `ord-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
    status: 'active',
    requirements,
    rewardCoins,
    expiresAt: nowMs + ORDER_WAIT_MS,
    cooldownUntil: 0,
  };
}

export function canFulfillDeliveryOrder(
  products: YardFarmProducts,
  order: DeliveryOrderState
): boolean {
  if (order.status !== 'active') return false;
  return order.requirements.every(
    (req) => (products.dishes?.[req.dishKind] ?? 0) >= req.qty
  );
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
    shortDesc: 'Bàn đá tròn & hai ghế uốn ngồi được',
    width: 1.56,
    depth: 1.18,
    shopPrice: 240,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-hedge-arch',
    name: 'Cổng vòm hoa lá',
    shortDesc: 'Vòm giàn gỗ leo hồng pastel dày lá',
    width: 1.72,
    depth: 0.62,
    shopPrice: 280,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-well',
    name: 'Giếng đá mini',
    shortDesc: 'Giếng xây đá cuội mái ngói có gầu',
    width: 1.24,
    depth: 1.24,
    shopPrice: 320,
    inYardShopDecor: true,
  },
  // --- Đèn lồng kiểu Trung Hoa / Á Đông (trụ mảnh, đèn to nổi bật) ---
  {
    kind: 'yard-lantern-palace',
    name: 'Đèn cung đình lục giác',
    shortDesc: 'Đèn đỏ son khung vàng tua rua',
    width: 0.56,
    depth: 0.56,
    shopPrice: 150,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-lantern-silk-pair',
    name: 'Đèn lồng đỏ đôi',
    shortDesc: 'Cặp đèn lụa tròn rủ duyên dáng',
    width: 0.62,
    depth: 0.52,
    shopPrice: 175,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-lantern-jade',
    name: 'Đèn lồng men ngọc',
    shortDesc: 'Đèn đồng thanh mảnh lồng ngọc bích',
    width: 0.56,
    depth: 0.56,
    shopPrice: 165,
    inYardShopDecor: true,
  },
  // --- 126: Lối đi giá rẻ (1 tảng đá / 1 tấm ván gỗ / gạch cổ — đi xuyên qua được) ---
  {
    kind: 'yard-step-stone',
    name: 'Đá bước dặm tròn',
    shortDesc: 'Một tảng đá tự nhiên viền rêu mỏng',
    width: 0.58,
    depth: 0.58,
    shopPrice: 10,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  {
    kind: 'yard-step-wood',
    name: 'Lối đi ván gỗ',
    shortDesc: 'Tấm lát gỗ sồi ghép nối dài',
    width: 0.72,
    depth: 0.72,
    shopPrice: 12,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  {
    kind: 'yard-step-brick',
    name: 'Gạch cổ hình quạt',
    shortDesc: 'Lối đi lát gạch cổ châu Âu',
    width: 0.84,
    depth: 0.84,
    shopPrice: 15,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  // --- 137: Hàng rào cây cắt tỉa vuông vức ---
  {
    kind: 'yard-hedge-corner',
    name: 'Chậu cây cắt vuông',
    shortDesc: 'Cây xanh cắt tỉa khối lập phương',
    width: 0.72,
    depth: 0.72,
    shopPrice: 65,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-hedge-cube',
    name: 'Hàng rào cây cắt vuông',
    shortDesc: 'Hàng rào xanh tỉa phẳng gọn đẹp',
    width: 1.56,
    depth: 0.52,
    shopPrice: 95,
    inYardShopDecor: true,
  },
  // --- 122: Luống hoa sẵn có (Tulip, Hướng dương, Lavender) ---
  {
    kind: 'yard-bed-tulip',
    name: 'Luống hoa tulip',
    shortDesc: 'Khay đá trồng hoa tulip rực rỡ',
    width: 1.32,
    depth: 0.68,
    shopPrice: 110,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-bed-lavender',
    name: 'Luống hoa oải hương',
    shortDesc: 'Bụi lavender tím dịu mắt',
    width: 1.32,
    depth: 0.68,
    shopPrice: 115,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-bed-sunflower',
    name: 'Luống hướng dương',
    shortDesc: 'Hoa hướng dương vàng rực nắng',
    width: 1.32,
    depth: 0.68,
    shopPrice: 120,
    inYardShopDecor: true,
  },
  // --- 142 & 141: Đèn lối đi & đèn đá Nhật Bản ---
  {
    kind: 'yard-path-lantern-paper',
    name: 'Đèn lồng giấy lối đi',
    shortDesc: 'Đèn washi treo móc cong ấm áp',
    width: 0.54,
    depth: 0.54,
    shopPrice: 95,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-path-mushroom-lamp',
    name: 'Đèn nấm phát sáng',
    shortDesc: 'Bộ 3 đèn nấm nhỏ dọc lối đi',
    width: 0.58,
    depth: 0.58,
    shopPrice: 105,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-toro-lantern',
    name: 'Đèn đá Nhật Toro',
    shortDesc: 'Đèn đá chạm khắc ánh vàng dịu',
    width: 0.76,
    depth: 0.76,
    shopPrice: 240,
    inYardShopDecor: true,
  },
  // --- 139: Dây đèn treo ngoài trời (3 kiểu — dài hơn, trụ mảnh cắm thẳng đất) ---
  {
    kind: 'yard-string-lights-warm',
    name: 'Dây đèn bistro vàng',
    shortDesc: 'Trụ sắt mảnh giăng dài bóng Edison ấm',
    width: 3.12,
    depth: 0.34,
    shopPrice: 160,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-string-lights-pastel',
    name: 'Dây đèn lồng pastel',
    shortDesc: 'Dây đèn lồng tròn dài nhiều sắc màu',
    width: 3.12,
    depth: 0.34,
    shopPrice: 190,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-string-lights-star',
    name: 'Dây đèn sao lung linh',
    shortDesc: 'Cọc uốn mảnh treo dây đèn sao vàng',
    width: 3.04,
    depth: 0.34,
    shopPrice: 210,
    inYardShopDecor: true,
  },
  // --- 102: Dù che nắng ngoài trời (3 mẫu) ---
  {
    kind: 'yard-parasol-cream',
    name: 'Dù kem sọc cam đất',
    shortDesc: 'Dù gỗ xếp múi sang trọng',
    width: 0.88,
    depth: 0.88,
    shopPrice: 180,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-parasol-beach',
    name: 'Dù sọc xanh biển',
    shortDesc: 'Dù nghỉ dưỡng mát mắt có diềm',
    width: 0.88,
    depth: 0.88,
    shopPrice: 180,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-parasol-floral',
    name: 'Dù cổ điển hồng phấn',
    shortDesc: 'Dù vườn viền lượn sóng tua rua',
    width: 0.88,
    depth: 0.88,
    shopPrice: 200,
    inYardShopDecor: true,
  },
  // --- 147, 150, 157, 151, 153, 132: Chi tiết sân vườn dễ thương ---
  {
    kind: 'yard-mailbox-red',
    name: 'Hộp thư đỏ cờ gạt',
    shortDesc: 'Hộp thư gỗ trắng điểm hoa nhỏ',
    width: 0.62,
    depth: 0.62,
    shopPrice: 135,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-statue-frog',
    name: 'Tượng ếch gốm vườn',
    shortDesc: 'Chú ếch đội vương miện trên lá sen',
    width: 0.58,
    depth: 0.58,
    shopPrice: 125,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-statue-gnome',
    name: 'Tượng chú lùn vườn',
    shortDesc: 'Chú lùn mũ đỏ cầm đèn nhỏ',
    width: 0.58,
    depth: 0.58,
    shopPrice: 145,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-birdhouse',
    name: 'Nhà chim cột gỗ cao',
    shortDesc: 'Ngôi nhà chim nhỏ kèm 2 chim đậu',
    width: 0.66,
    depth: 0.66,
    shopPrice: 175,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-fairy-mushrooms',
    name: 'Bãi nấm đỏ cổ tích',
    shortDesc: 'Cụm nấm đỏ chấm bi phát sáng nhẹ',
    width: 1.16,
    depth: 1.16,
    shopPrice: 220,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-flower-wheelbarrow',
    name: 'Xe đẩy gỗ chở hoa',
    shortDesc: 'Xe cút kít đầy hoa tươi & túi đất',
    width: 1.24,
    depth: 0.68,
    shopPrice: 250,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-vintage-bicycle',
    name: 'Xe đạp cổ giỏ hoa',
    shortDesc: 'Xe đạp xanh bạc hà chở hoa trước hiên',
    width: 1.38,
    depth: 0.56,
    shopPrice: 280,
    inYardShopDecor: true,
  },
  // --- 101, 109, 110, 111, 112, 113, 115, 103, love-swing, 108, 158 ---
  {
    kind: 'yard-park-bench-iron',
    name: 'Ghế băng chân sắt uốn',
    shortDesc: 'Ghế công viên nan gỗ ấm tay uốn',
    width: 1.48,
    depth: 0.62,
    shopPrice: 190,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-picnic-table',
    name: 'Bàn picnic gỗ băng liền',
    shortDesc: 'Bàn dài kèm khăn caro và đĩa quả',
    width: 1.76,
    depth: 1.46,
    shopPrice: 260,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-stone-table-set',
    name: 'Bộ bàn ghế đá vườn',
    shortDesc: 'Bàn đá tròn & 4 đôn kèm bộ trà',
    width: 1.78,
    depth: 1.78,
    shopPrice: 280,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-pottery-easel',
    name: 'Xưởng vẽ & làm gốm',
    shortDesc: 'Giá vẽ tranh phong cảnh & kệ gốm',
    width: 1.62,
    depth: 1.02,
    shopPrice: 290,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-bbq-grill',
    name: 'Lò nướng BBQ có nắp',
    shortDesc: 'Bếp than nướng xiên thịt ngoài sân',
    width: 1.12,
    depth: 0.74,
    shopPrice: 300,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-lemonade-stand',
    name: 'Quầy nước ép chanh tươi',
    shortDesc: 'Xe đẩy mái vòm bán nước mát',
    width: 1.68,
    depth: 1.04,
    shopPrice: 340,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-fire-pit',
    name: 'Hố lửa trại xếp đá',
    shortDesc: 'Bếp lửa bập bùng kèm 3 đôn gỗ',
    width: 2.04,
    depth: 2.04,
    shopPrice: 360,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-windmill',
    name: 'Cối xay gió gỗ mini',
    shortDesc: 'Cối xay 4 cánh buồm quay êm ái',
    width: 1.24,
    depth: 1.24,
    shopPrice: 390,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-wood-swing',
    name: 'Xích đu gỗ có mái',
    shortDesc: 'Xích đu đôi gỗ sồi có gối êm',
    width: 1.92,
    depth: 1.14,
    shopPrice: 420,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-love-swing',
    name: 'Xích đu tình yêu đôi',
    shortDesc: 'Vòm hoa hồng & ghế trái tim đèn dây',
    width: 1.92,
    depth: 1.18,
    shopPrice: 480,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-glamping-tent',
    name: 'Lều cắm trại glamping',
    shortDesc: 'Lều vải kem kèm thảm & dây đèn',
    width: 2.28,
    depth: 2.48,
    shopPrice: 520,
    inYardShopDecor: true,
  },
  // --- 118, 119, 120: Cây cảnh & cây bóng mát sân vườn ---
  {
    kind: 'yard-banana-plant',
    name: 'Cây chuối cảnh xanh',
    shortDesc: 'Tàu lá chuối xòe xanh mướt nhiệt đới',
    width: 1.12,
    depth: 1.12,
    shopPrice: 240,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-picnic-blanket',
    name: 'Thảm picnic cổ tích',
    shortDesc: 'Thảm caro kèm 4 đệm ngồi, giỏ bánh & trái cây',
    width: 2.38,
    depth: 2.04,
    shopPrice: 220,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  {
    kind: 'yard-garden-bar',
    name: 'Quầy bar sân vườn sang',
    shortDesc: 'Bàn bar dài mặt đá cẩm thạch, đèn thả & đồ uống',
    width: 2.28,
    depth: 0.88,
    shopPrice: 460,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-bar-stool',
    name: 'Ghế quầy bar sân vườn',
    shortDesc: 'Ghế bar chân thép mảnh tựa gỗ ngồi được',
    width: 0.56,
    depth: 0.56,
    shopPrice: 110,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-butterfly-bush',
    name: 'Bụi hoa bướm bay',
    shortDesc: 'Bụi hoa tím hồng sắc nét có bướm bay lượn',
    width: 1.04,
    depth: 1.04,
    shopPrice: 165,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-hydrangea-bush',
    name: 'Bụi cẩm tú cầu bướm bay',
    shortDesc: 'Bụi cẩm tú cầu xanh tím kèm đàn bướm bay',
    width: 1.08,
    depth: 1.08,
    shopPrice: 180,
    inYardShopDecor: true,
  },
  // --- LỄ HỘI TẾT VIỆT NAM (6 món) ---
  {
    kind: 'yard-tet-peach-blossom',
    name: 'Cây đào Nhật Tân đại thụ',
    shortDesc: 'Chậu sứ hoa đào rực rỡ treo bao lì xì & lồng đèn',
    width: 1.48,
    depth: 1.48,
    shopPrice: 320,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-tet-apricot-blossom',
    name: 'Cây mai vàng cổ thụ',
    shortDesc: 'Chậu đỏ mai vàng 5 cánh treo dây nơ & nén vàng',
    width: 1.48,
    depth: 1.48,
    shopPrice: 320,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-tet-banh-chung-table',
    name: 'Bàn trà Tết & mâm ngũ quả',
    shortDesc: 'Bánh chưng xanh, mâm ngũ quả, ấm trà & hoa cúc',
    width: 1.38,
    depth: 0.96,
    shopPrice: 260,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-tet-welcome-arch',
    name: 'Cổng chào Tết hoa mai đào',
    shortDesc: 'Cổng đỏ treo câu đối, đèn lồng & biển chúc Tết',
    width: 2.26,
    depth: 0.66,
    shopPrice: 390,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  {
    kind: 'yard-tet-firecracker-stand',
    name: 'Trống múa lân & dây pháo đỏ',
    shortDesc: 'Trống lân đỏ nạm đồng & trụ treo dây pháo may mắn',
    width: 1.12,
    depth: 0.86,
    shopPrice: 240,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-tet-calligraphy-booth',
    name: 'Chiếu ông đồ cho chữ',
    shortDesc: 'Chiếu cói, bàn nghiên mực & câu đối Phúc Lộc Thọ',
    width: 1.56,
    depth: 1.24,
    shopPrice: 290,
    inYardShopDecor: true,
  },
  // --- GIÁNG SINH / NOEL (6 món) ---
  {
    kind: 'yard-xmas-tree-grand',
    name: 'Cây thông Noel sân vườn',
    shortDesc: 'Phiên bản ngoài trời lớn kèm đèn nháy, quả châu & hộp quà',
    width: 1.62,
    depth: 1.62,
    shopPrice: 360,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-xmas-snowman',
    name: 'Người tuyết khăn đỏ',
    shortDesc: 'Mũ chóp đen, khăn sọc len & tay cầm đèn bão ấm',
    width: 0.96,
    depth: 0.96,
    shopPrice: 180,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-xmas-sleigh',
    name: 'Xe trượt tuyết Santa',
    shortDesc: 'Xe đỏ viền vàng chở túi quà lớn, bấm vào ngồi được',
    width: 1.88,
    depth: 1.12,
    shopPrice: 380,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-xmas-reindeer-glow',
    name: 'Tuần lộc đèn vàng Noel',
    shortDesc: 'Tuần lộc phát sáng lung linh đeo nơ đỏ chuông vàng',
    width: 1.18,
    depth: 0.66,
    shopPrice: 250,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-xmas-arch-wreath',
    name: 'Cổng vòm vòng nguyệt quế',
    shortDesc: 'Vòm thông xanh nơ nhung đỏ, quả châu & đèn dây',
    width: 2.22,
    depth: 0.64,
    shopPrice: 340,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  {
    kind: 'yard-xmas-hot-cocoa-cart',
    name: 'Xe đẩy ca cao nóng & bánh gừng',
    shortDesc: 'Xe cổ điển mái sọc đỏ trắng, ấm đồng & bánh Noel',
    width: 1.44,
    depth: 0.86,
    shopPrice: 270,
    inYardShopDecor: true,
  },
  // --- LỄ HỘI QUỐC TẾ (6 món) ---
  {
    kind: 'yard-intl-torii-gate',
    name: 'Cổng Torii Nhật Bản',
    shortDesc: 'Cổng gỗ son uốn cong treo đèn lồng giấy Nhật',
    width: 2.18,
    depth: 0.76,
    shopPrice: 360,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  {
    kind: 'yard-intl-sakura-lantern-set',
    name: 'Bàn trà Hanami Nhật',
    shortDesc: 'Chiếu rộng anh đào, ấm gang, bánh dango & 2 đệm ngồi',
    width: 2.04,
    depth: 1.62,
    shopPrice: 260,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-intl-halloween-pumpkin-set',
    name: 'Cụm bí ngô Halloween',
    shortDesc: '3 bí ngô khắc mặt phát sáng, mũ phù thủy & đèn lồng',
    width: 1.24,
    depth: 1.02,
    shopPrice: 210,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-intl-diwali-rangoli',
    name: 'Thảm Rangoli & đèn Diya',
    shortDesc: 'Hoa văn mandala Ấn Độ rực rỡ & 8 đèn dầu lấp lánh',
    width: 1.44,
    depth: 1.44,
    shopPrice: 195,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  {
    kind: 'yard-intl-eiffel-mini',
    name: 'Giàn hoa tháp Paris',
    shortDesc: 'Giàn hoa sắt nghệ thuật leo hồng phấn & thường xuân',
    width: 1.18,
    depth: 1.18,
    shopPrice: 320,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-intl-carnival-balloon-arch',
    name: 'Cổng bóng bay lễ hội đa sắc',
    shortDesc: 'Vòm bóng pastel ánh kim kèm dây cờ tam giác',
    width: 2.28,
    depth: 0.76,
    shopPrice: 290,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  {
    kind: 'yard-coconut-palm',
    name: 'Cây dừa cảnh nhiệt đới',
    shortDesc: 'Thân cong vút tán lá xanh có buồng dừa',
    width: 1.38,
    depth: 1.38,
    shopPrice: 360,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-crape-myrtle-tree',
    name: 'Cây bằng lăng tím',
    shortDesc: 'Tán hoa tím mộng mơ rợp bóng',
    width: 1.78,
    depth: 1.78,
    shopPrice: 430,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-flamboyant-tree',
    name: 'Cây phượng vĩ đỏ',
    shortDesc: 'Tán hoa phượng rực đỏ mùa hè',
    width: 1.96,
    depth: 1.96,
    shopPrice: 450,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-sakura-tree',
    name: 'Cây hoa anh đào',
    shortDesc: 'Hoa sakura hồng phấn cánh rơi',
    width: 1.88,
    depth: 1.88,
    shopPrice: 460,
    inYardShopDecor: true,
  },
  // --- CÂY THÔNG NOEL ĐÈN ĐỔI MÀU (không hộp quà bên dưới) ---
  {
    kind: 'yard-xmas-tree-regular',
    name: 'Cây thông Noel đổi màu',
    shortDesc: 'Dây kim tuyến & trái châu sáng đổi màu rực rỡ',
    width: 1.56,
    depth: 1.56,
    shopPrice: 380,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-xmas-tree-giant',
    name: 'Cây thông Noel khổng lồ',
    shortDesc: 'Cây thông quảng trường cao lớn, đèn châu đổi màu lung linh',
    width: 2.38,
    depth: 2.38,
    shopPrice: 1800,
    inYardShopDecor: true,
  },
  // --- BÀN GHẾ GỖ ĐƠN / ĐÔI SÂN VƯỜN (ngồi được) ---
  {
    kind: 'yard-wood-chair-single',
    name: 'Ghế gỗ đơn sân vườn',
    shortDesc: 'Ghế tựa gỗ sồi nan thoáng kèm đệm kem êm',
    width: 0.72,
    depth: 0.68,
    shopPrice: 110,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-wood-loveseat-double',
    name: 'Ghế gỗ đôi sân vườn',
    shortDesc: 'Ghế đôi gỗ ấm áp kèm gối sọc ngồi 2 người',
    width: 1.48,
    depth: 0.72,
    shopPrice: 185,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-wood-garden-set',
    name: 'Bộ bàn ghế gỗ sân vườn',
    shortDesc: 'Bàn tròn nan gỗ & 2 ghế đơn uống trà ngoài trời',
    width: 1.92,
    depth: 1.62,
    shopPrice: 320,
    inYardShopDecor: true,
  },
  // --- DECOR SINH ĐỘNG: TRẠM XE BUS (màu xanh dương — bên thị trấn giữ nguyên) ---
  {
    kind: 'yard-bus-stop-shelter',
    name: 'Trạm xe bus',
    shortDesc: 'Nhà chờ xe bus mái ngói xanh có đèn ấm & băng ghế ngồi được',
    width: 3.04,
    depth: 1.68,
    shopPrice: 520,
    inYardShopDecor: true,
  },
  // --- TIỆC NGOÀI TRỜI (4 món) ---
  {
    kind: 'yard-party-buffet-table',
    name: 'Bàn tiệc buffet ngoài trời',
    shortDesc: 'Khăn phủ ren, tháp cupcake, bánh kem & bình nước trái cây',
    width: 2.08,
    depth: 0.92,
    shopPrice: 340,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-party-cocktail-table',
    name: 'Bàn cocktail tiệc đứng',
    shortDesc: 'Bàn cao thắt nơ lụa kèm ly sâm panh & nến thơm',
    width: 0.72,
    depth: 0.72,
    shopPrice: 145,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-party-bunting-poles',
    name: 'Dây cờ lễ hội sân vườn',
    shortDesc: 'Cọc sắt treo dây cờ tam giác pastel & đèn vàng',
    width: 2.92,
    depth: 0.36,
    shopPrice: 165,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  {
    kind: 'yard-party-champagne-stand',
    name: 'Xe xô đá & bóng bay tiệc',
    shortDesc: 'Bàn đá cẩm thạch, tháp ly sâm panh & chùm bóng pastel',
    width: 0.88,
    depth: 0.88,
    shopPrice: 230,
    inYardShopDecor: true,
  },
  // --- THIÊN NHIÊN SÂN VƯỜN (4 món) ---
  {
    kind: 'yard-nature-lotus-basin',
    name: 'Hồ đá hoa sen mini',
    shortDesc: 'Hồ đá cuội hoa sen hồng, máng tre & cá koi bơi lội',
    width: 1.44,
    depth: 1.44,
    shopPrice: 310,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-nature-wisteria-arch',
    name: 'Giàn hoa tử đằng tím',
    shortDesc: 'Giàn gỗ pergola rủ chùm hoa tử đằng tím pastel dịu mát',
    width: 2.28,
    depth: 0.92,
    shopPrice: 440,
    inYardShopDecor: true,
    isFlatWalkable: true,
  },
  {
    kind: 'yard-nature-herb-bed',
    name: 'Luống thảo mộc gỗ thơm',
    shortDesc: 'Hương thảo, húng quế, lavender & bình tưới đồng xinh xắn',
    width: 1.56,
    depth: 0.78,
    shopPrice: 175,
    inYardShopDecor: true,
  },
  {
    kind: 'yard-nature-moss-stream-rocks',
    name: 'Tiểu cảnh đá rêu dương xỉ',
    shortDesc: 'Đá phủ rêu xanh, dương xỉ, hoa dại & bướm bay lượn',
    width: 1.38,
    depth: 1.12,
    shopPrice: 210,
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

/** Open front meadow across the highway extending all the way out to the foothills (decorable!) */
export const YARD_FRONT_MEADOW = {
  minX: -24.0,
  maxX: 24.0,
  minZ: 14.48,
  maxZ: 32.8,
} as const;

/** Keep the two existing roadside pine trees across the highway safe from decor overlap */
const YARD_FRONT_TREE_KEEP_OUT: AabbObstacle[] = [
  { minX: -16.6, maxX: -14.6, minZ: 15.5, maxZ: 17.5 },
  { minX: 14.6, maxX: 16.6, minZ: 15.8, maxZ: 17.8 },
];

/** Fixed zones inside the fence where player items cannot be placed */
export const YARD_BUILD_BLOCKED_ZONES: AabbObstacle[] = [
  // Main 2-story house footprint + front flower beds + porch pad + back garden terrace
  { minX: -4.65, maxX: 4.65, minZ: -7.05, maxZ: 0.92 },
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

  const inFence =
    minX >= YARD_FENCE_INTERIOR.minX &&
    maxX <= YARD_FENCE_INTERIOR.maxX &&
    minZ >= YARD_FENCE_INTERIOR.minZ &&
    maxZ <= YARD_FENCE_INTERIOR.maxZ;
  const inFrontMeadow =
    minX >= YARD_FRONT_MEADOW.minX &&
    maxX <= YARD_FRONT_MEADOW.maxX &&
    minZ >= YARD_FRONT_MEADOW.minZ &&
    maxZ <= YARD_FRONT_MEADOW.maxZ;

  if (!inFence && !inFrontMeadow) {
    return false;
  }

  if (inFence) {
    for (const zone of YARD_BUILD_BLOCKED_ZONES) {
      if (maxX > zone.minX && minX < zone.maxX && maxZ > zone.minZ && minZ < zone.maxZ) {
        return false;
      }
    }
  } else {
    for (const treeZone of YARD_FRONT_TREE_KEEP_OUT) {
      if (maxX > treeZone.minX && minX < treeZone.maxX && maxZ > treeZone.minZ && minZ < treeZone.maxZ) {
        return false;
      }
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

export function makeDefaultYardFarmState(nowMs: number = Date.now()): YardFarmState {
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
    products: { egg: 0, milk: 0, crops: {}, dishes: {} },
    dishBagCapacity: INITIAL_DISH_BAG_CAPACITY,
    stoveQueue: [],
    deliveryOrder: generateDeliveryOrder(nowMs),
    exterior: { ...DEFAULT_EXTERIOR_STYLE },
    ownedExterior: {
      fences: ['classic-white'],
      gates: ['classic-picket'],
      signs: ['wood-classic'],
    },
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

  const dishes: Partial<Record<DishKind, number>> = {};
  if (productsRaw.dishes && typeof productsRaw.dishes === 'object') {
    for (const [k, v] of Object.entries(productsRaw.dishes as Record<string, unknown>)) {
      if (!isDishKind(k)) continue;
      const count = Math.max(0, Math.floor(Number(v) || 0));
      if (count > 0) dishes[k] = count;
    }
  }

  const rawCap = Number(r.dishBagCapacity);
  const dishBagCapacity =
    Number.isFinite(rawCap) && rawCap >= INITIAL_DISH_BAG_CAPACITY
      ? Math.min(MAX_DISH_BAG_CAPACITY, Math.floor(rawCap))
      : INITIAL_DISH_BAG_CAPACITY;

  const stoveQueue: StoveQueueSlot[] = [];
  if (Array.isArray(r.stoveQueue)) {
    r.stoveQueue.forEach((entry, idx) => {
      if (stoveQueue.length >= MAX_STOVE_SLOTS) return;
      if (!entry || typeof entry !== 'object') return;
      const e = entry as Record<string, unknown>;
      if (!isDishKind(e.dishKind)) return;
      const startedAt = Number(e.startedAt);
      const readyAt = Number(e.readyAt);
      if (!Number.isFinite(startedAt) || !Number.isFinite(readyAt) || startedAt <= 0) return;
      stoveQueue.push({
        id: typeof e.id === 'string' && e.id ? e.id : `st-${Date.now()}-${idx}`,
        dishKind: e.dishKind,
        startedAt,
        readyAt: Math.max(startedAt, readyAt),
      });
    });
  }

  let deliveryOrder: DeliveryOrderState;
  if (r.deliveryOrder && typeof r.deliveryOrder === 'object') {
    const o = r.deliveryOrder as Record<string, unknown>;
    const status = o.status === 'cooldown' ? 'cooldown' : 'active';
    const rawReqs = Array.isArray(o.requirements) ? o.requirements : [];
    const seen = new Set<DishKind>();
    const requirements: DeliveryOrderItem[] = [];
    for (const entry of rawReqs) {
      if (!entry || typeof entry !== 'object') continue;
      const re = entry as Record<string, unknown>;
      if (!isDishKind(re.dishKind) || seen.has(re.dishKind)) continue;
      seen.add(re.dishKind);
      const qty = Math.max(1, Math.min(3, Math.floor(Number(re.qty) || 1)));
      requirements.push({ dishKind: re.dishKind, qty });
    }
    if (status === 'cooldown') {
      const cd = Number(o.cooldownUntil);
      deliveryOrder = {
        id: typeof o.id === 'string' && o.id ? o.id : `ord-cd-${Date.now()}`,
        status: 'cooldown',
        requirements: [],
        rewardCoins: 0,
        expiresAt: 0,
        cooldownUntil: Number.isFinite(cd) && cd > 0 ? cd : Date.now() + ORDER_COOLDOWN_MS,
      };
    } else if (requirements.length >= 3) {
      const rewardCoins = requirements.reduce(
        (sum, item) => sum + DISH_CATALOG_MAP[item.dishKind].sellPrice * item.qty,
        0
      );
      const exp = Number(o.expiresAt);
      deliveryOrder = {
        id: typeof o.id === 'string' && o.id ? o.id : `ord-${Date.now()}`,
        status: 'active',
        requirements,
        rewardCoins,
        expiresAt: Number.isFinite(exp) && exp > 0 ? exp : Date.now() + ORDER_WAIT_MS,
        cooldownUntil: 0,
      };
    } else {
      deliveryOrder = generateDeliveryOrder(Date.now());
    }
  } else {
    deliveryOrder = generateDeliveryOrder(Date.now());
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
      dishes,
    },
    dishBagCapacity,
    stoveQueue,
    deliveryOrder,
    exterior: (() => {
      const ex = (r.exterior && typeof r.exterior === 'object'
        ? r.exterior
        : {}) as Record<string, unknown>;
      return {
        fence: isFenceStyleId(ex.fence) ? ex.fence : 'classic-white',
        gate: isGateStyleId(ex.gate) ? ex.gate : 'classic-picket',
        sign: isSignStyleId(ex.sign) ? ex.sign : 'wood-classic',
      };
    })(),
    ownedExterior: (() => {
      const oe = (r.ownedExterior && typeof r.ownedExterior === 'object'
        ? r.ownedExterior
        : {}) as Record<string, unknown>;
      const fences = Array.isArray(oe.fences)
        ? Array.from(new Set<FenceStyleId>(['classic-white', ...oe.fences.filter(isFenceStyleId)]))
        : (['classic-white'] as FenceStyleId[]);
      const gates = Array.isArray(oe.gates)
        ? Array.from(new Set<GateStyleId>(['classic-picket', ...oe.gates.filter(isGateStyleId)]))
        : (['classic-picket'] as GateStyleId[]);
      const signs = Array.isArray(oe.signs)
        ? Array.from(new Set<SignStyleId>(['wood-classic', ...oe.signs.filter(isSignStyleId)]))
        : (['wood-classic'] as SignStyleId[]);
      return { fences, gates, signs };
    })(),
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

/**
 * Advances sequential wood-fire stove cooking queue.
 * Slot 1 finishes before Slot 2 begins. Completed dishes auto-move to the dish bag
 * when space permits; otherwise slot 1 stays completed on the stove until space frees up.
 */
export function advanceYardCooking(
  state: YardFarmState,
  nowMs: number
): { state: YardFarmState; completedDishes: DishKind[] } {
  if (!state.stoveQueue || state.stoveQueue.length === 0) {
    return { state, completedDishes: [] };
  }

  const queue = state.stoveQueue.slice();
  const dishes = { ...state.products.dishes };
  let dishCount = getTotalDishCount(state.products);
  const completedDishes: DishKind[] = [];
  let changed = false;

  while (queue.length > 0) {
    const head = queue[0];
    if (nowMs < head.readyAt) break;
    if (dishCount >= state.dishBagCapacity) {
      // Bag full: keep finished dish waiting on stove so nothing is lost
      break;
    }
    queue.shift();
    dishes[head.dishKind] = (dishes[head.dishKind] ?? 0) + 1;
    dishCount += 1;
    completedDishes.push(head.dishKind);
    changed = true;
  }

  // Re-chain queued slots sequentially so if bag was full and later freed up, timers stay valid
  if (changed && queue.length > 0) {
    let cursor = Math.max(queue[0].startedAt, Math.min(nowMs, queue[0].startedAt));
    if (queue[0].startedAt > nowMs) {
      cursor = nowMs;
    }
    for (let i = 0; i < queue.length; i++) {
      const slot = queue[i];
      const dur = DISH_CATALOG_MAP[slot.dishKind].cookMs;
      if (i === 0) {
        if (slot.startedAt > nowMs) {
          queue[i] = { ...slot, startedAt: nowMs, readyAt: nowMs + dur };
        }
        cursor = queue[i].readyAt;
      } else {
        if (slot.startedAt !== cursor || slot.readyAt !== cursor + dur) {
          queue[i] = { ...slot, startedAt: cursor, readyAt: cursor + dur };
        }
        cursor = queue[i].readyAt;
      }
    }
  }

  if (!changed) return { state, completedDishes: [] };
  return {
    state: {
      ...state,
      stoveQueue: queue,
      products: {
        ...state.products,
        dishes,
      },
    },
    completedDishes,
  };
}

/**
 * Advances the 12-hour order countdown and 10-minute refresh cooldown.
 */
export function advanceDeliveryOrder(
  state: YardFarmState,
  nowMs: number
): { state: YardFarmState; event: 'none' | 'expired' | 'refreshed' } {
  const order = state.deliveryOrder;
  if (order.status === 'active' && nowMs >= order.expiresAt) {
    return {
      state: {
        ...state,
        deliveryOrder: {
          id: `ord-cd-${nowMs}`,
          status: 'cooldown',
          requirements: [],
          rewardCoins: 0,
          expiresAt: 0,
          cooldownUntil: nowMs + ORDER_COOLDOWN_MS,
        },
      },
      event: 'expired',
    };
  }
  if (order.status === 'cooldown' && nowMs >= order.cooldownUntil) {
    return {
      state: {
        ...state,
        deliveryOrder: generateDeliveryOrder(nowMs),
      },
      event: 'refreshed',
    };
  }
  return { state, event: 'none' };
}

/** Helper to check if the stove currently has a cooked dish stuck waiting for bag space */
export function isStoveBlockedByFullBag(state: YardFarmState, nowMs: number): boolean {
  if (!state.stoveQueue.length) return false;
  return nowMs >= state.stoveQueue[0].readyAt && getTotalDishCount(state.products) >= state.dishBagCapacity;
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
