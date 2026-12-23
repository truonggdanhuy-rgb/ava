export type HouseRoomId = 'living' | 'bedroom' | 'dining' | 'bathroom' | 'studio';

export type FurnitureCategory = 'furniture' | 'wall' | 'decor' | 'paint';
export type PlacementType = 'floor' | 'wall';

export type FurnitureKind =
  // Floor Furniture (Living / Kitchen / Dining / Bedroom / Bath)
  | 'wood-table'
  | 'kitchen-counter'
  | 'vanity-mirror'
  | 'fridge-floral'
  | 'stove-retro'
  | 'octopus-stool'
  | 'wood-stool'
  | 'dining-chair'
  | 'cozy-sofa'
  | 'cozy-armchair'
  | 'wood-shelf'
  | 'tall-bookshelf'
  | 'cup-collection-cabinet'
  | 'plate-collection-cabinet'
  | 'cozy-tv'
  | 'computer-desk'
  | 'fireplace-cozy'
  | 'upright-piano'
  | 'dresser-mirror'
  | 'coffee-bar'
  | 'washing-machine'
  | 'cozy-rug'
  | 'cozy-bed'
  | 'nightstand'
  | 'wardrobe-closet'
  | 'cozy-bathtub'
  | 'glass-shower'
  | 'toilet-cute'
  | 'laundry-basket'
  | 'bathroom-shelf-tower'
  | 'fan-medium'
  | 'fan-tall'
  | 'water-dispenser'
  | 'plant-shelf-2tier'
  // Wall-Mounted Furniture (freely movable on Back & Left walls)
  | 'sunny-window'
  | 'arch-window'
  | 'bay-window'
  | 'round-window'
  | 'xmas-window'
  | 'wall-curtain'
  | 'wall-curtain-blue'
  | 'wall-curtain-sheer'
  | 'wall-curtain-valance'
  | 'wall-painting'
  | 'wall-clock'
  | 'led-wall-clock'
  | 'vn-wall-calendar'
  | 'vn-wall-calendar-grand'
  | 'air-conditioner'
  | 'wall-plant-hanging'
  | 'wall-neon-heart'
  | 'neon-rope-sag'
  | 'neon-rope-straight'
  | 'wall-kitchen-hood'
  | 'upper-cabinet'
  | 'wall-shelf'
  | 'kitchen-utensil-rack'
  | 'wall-spice-rack'
  | 'bath-mirror-wall'
  | 'towel-rack'
  // Christmas Floor & Wall Decor
  | 'xmas-tree'
  | 'xmas-snowman'
  | 'xmas-gift-pile'
  | 'xmas-candy-lamp'
  | 'xmas-sleigh-deco'
  | 'xmas-lamp-post'
  | 'xmas-wreath'
  | 'xmas-stockings'
  | 'xmas-garland'
  | 'xmas-star-top'
  | 'xmas-fairy-lights'
  | 'xmas-snowflake-lights'
  // Tết & Traditional Vietnamese Altar Furniture/Decor
  | 'viet-altar-cabinet'
  | 'tet-mai-tree'
  | 'tet-dao-tree'
  | 'tet-hoanh-phi-phuc'
  | 'tet-cuon-thu'
  | 'tet-cau-doi-red'
  | 'tet-cau-doi-wood'
  | 'tet-fan-decor'
  | 'tet-five-fruit-tray'
  | 'tet-banh-chung-tray'
  | 'altar-incense-burner'
  | 'altar-candy-plate'
  | 'altar-candle-pair'
  | 'altar-incense-holder'
  | 'altar-vase-lotus'
  | 'altar-vase-chrysanthemum'
  | 'altar-vase-marigold'
  // Stackable Tabletop / Shelf / Wall-Shelf / Stove Decor
  | 'flower-pot'
  | 'potted-monstera'
  | 'vase-tulip'
  | 'teardrop-figurine'
  | 'fish-figurine'
  | 'plushie-bear'
  | 'cutting-board'
  | 'banana-cake'
  | 'fruit-bowl'
  | 'spice-bottles'
  | 'table-lamp'
  | 'stack-books'
  | 'tea-mug'
  | 'dinner-plates'
  | 'soup-pot'
  | 'frying-pan'
  | 'kettle-pot'
  | 'dutch-oven'
  | 'utensil-crock'
  | 'cup-collection'
  | 'espresso-maker'
  | 'toaster-retro'
  | 'desktop-pc'
  | 'console-gamepad'
  | 'guitar-stand'
  | 'rubber-duck'
  | 'bath-caddy'
  | 'xmas-reindeer-fig'
  | 'xmas-snow-globe'
  | 'xmas-santa-plush'
  | 'xmas-candle-set'
  | 'xmas-mini-tree'
  | 'xmas-gingerbread'
  // Approved Decor Pack A.1 / A.2 / A.3
  | 'nested-marble-table'
  | 'tree-bookshelf'
  | 'led-wine-cabinet'
  | 'smart-shoe-cabinet'
  | 'coat-rack-stand'
  | 'wood-room-divider'
  | 'floor-lamp-fabric'
  | 'robot-vacuum'
  | 'arched-led-mirror'
  | 'a-frame-clothes-rack'
  | 'aroma-diffuser'
  | 'sunset-lamp'
  | 'plush-body-pillow'
  | 'gaming-chair'
  | 'gaming-chair-blue'
  | 'wall-pegboard'
  | 'figure-display-cabinet'
  | 'bearbrick-display-cabinet'
  | 'art-easel-stand'
  | 'desk-globe'
  // Wall & Floor Paint Buckets (visible & prominent in Build Mode, hidden in Play Mode)
  | 'paint-wall-floral-mint'
  | 'paint-wall-cozy-duo'
  | 'paint-wall-warm-wood'
  | 'paint-wall-butter-check'
  | 'paint-wall-aqua-tile'
  | 'paint-wall-snow-winter'
  | 'paint-floor-dark-slate'
  | 'paint-floor-warm-terracotta'
  | 'paint-floor-honey-plank'
  | 'paint-floor-aqua-mosaic'
  | 'paint-floor-snow-floor';

export type RoomWallpaper =
  | 'floral-mint'
  | 'cozy-duo'
  | 'warm-wood'
  | 'butter-check'
  | 'aqua-tile'
  | 'snow-winter';
export type RoomFloor =
  | 'dark-slate'
  | 'warm-terracotta'
  | 'honey-plank'
  | 'aqua-mosaic'
  | 'snow-floor';

export interface SupportZone {
  /** Local bounding rectangle relative to item origin (before rotY) */
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  /** Local height above item's base y=0 where stacked objects rest */
  topY: number;
  label: string;
}

export type PaintTarget =
  | { kind: 'wallpaper'; value: RoomWallpaper }
  | { kind: 'floor'; value: RoomFloor };

export interface FurnitureCatalogItem {
  kind: FurnitureKind;
  name: string;
  category: FurnitureCategory;
  placementType?: PlacementType;
  rooms: HouseRoomId[];
  price: number;
  sittable?: boolean;
  isPaintBucket?: boolean;
  paintTarget?: PaintTarget;
  width: number;
  depth: number;
  height: number;
  defaultColor: string;
  colorSwatches: string[];
  /** True for floor rugs so furniture & Sim walk cleanly over them without collision */
  isRug?: boolean;
  /** Support zones on top of this item where other items can be stacked */
  supportZones: SupportZone[];
}

export interface PlacedItem {
  uid: string;
  kind: FurnitureKind;
  x: number;
  y: number;
  z: number;
  rotY: number;
  color: string;
  supportUid?: string;
  lightOn?: boolean;
}

export interface MySimsHouseState {
  wallpaper: RoomWallpaper;
  floor: RoomFloor;
  lampOn: boolean;
  roomLightOn?: boolean;
  roomLightColor?: string;
  items: PlacedItem[];
}

export const ROOM_LIGHT_COLORS: Array<{ id: string; label: string; hex: string }> = [
  { id: 'warm-white', label: 'Trắng ấm', hex: '#FFF4DE' },
  { id: 'soft-gold', label: 'Vàng dịu', hex: '#FFD47A' },
  { id: 'cool-sky', label: 'Xanh mát', hex: '#BCE6FF' },
  { id: 'pastel-pink', label: 'Hồng phấn', hex: '#FFC7DF' },
  { id: 'chill-purple', label: 'Tím chill', hex: '#DBC7FF' },
];

export const ROOM_HALF_SIZE = 2.05;

export const ROOM_HALF_SIZES: Record<HouseRoomId, number> = {
  living: 2.85,
  bedroom: 2.85,
  dining: 2.05,
  bathroom: 2.05,
  studio: 2.05,
};

export function getRoomHalfSize(roomId: HouseRoomId): number {
  return ROOM_HALF_SIZES[roomId] ?? ROOM_HALF_SIZE;
}

export const ROOM_OPTIONS: Array<{
  id: HouseRoomId;
  shortLabel: string;
  label: string;
  simSpawn: [number, number];
}> = [
  { id: 'living', shortLabel: 'P1', label: 'Phòng 1', simSpawn: [0.35, 1.55] },
  { id: 'bedroom', shortLabel: 'P2', label: 'Phòng 2', simSpawn: [0.65, 1.45] },
  { id: 'dining', shortLabel: 'P3', label: 'Phòng 3', simSpawn: [-0.35, 1.25] },
  { id: 'bathroom', shortLabel: 'P4', label: 'Phòng 4', simSpawn: [0.30, 1.22] },
  { id: 'studio', shortLabel: 'P5', label: 'Phòng 5', simSpawn: [0.35, 1.25] },
];

export const WALLPAPER_OPTIONS: Array<{ id: RoomWallpaper; label: string; preview: string }> = [
  { id: 'floral-mint', label: 'Hoa hồng bạc hà', preview: '#DCEEE2' },
  { id: 'cozy-duo', label: 'Xanh bơ & Đất ấm', preview: '#8AA76E' },
  { id: 'warm-wood', label: 'Gỗ ấm cabin', preview: '#A8784D' },
  { id: 'butter-check', label: 'Kem bơ ấm áp', preview: '#EFE2BA' },
  { id: 'aqua-tile', label: 'Gạch men xanh mát', preview: '#B8E0E3' },
  { id: 'snow-winter', label: 'Tuyết rơi Giáng sinh', preview: '#BFDDF5' },
];

export const FLOOR_OPTIONS: Array<{ id: RoomFloor; label: string; preview: string }> = [
  { id: 'dark-slate', label: 'Gạch xám đậm', preview: '#48545A' },
  { id: 'warm-terracotta', label: 'Đất nung ấm', preview: '#7D4B37' },
  { id: 'honey-plank', label: 'Gỗ mật ong', preview: '#B58352' },
  { id: 'aqua-mosaic', label: 'Gạch mosaic phòng tắm', preview: '#7BB6BE' },
  { id: 'snow-floor', label: 'Sàn tuyết trắng', preview: '#EDF5FD' },
];

export const MYSIMS_FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  // ---------------- FLOOR FURNITURE ----------------
  {
    kind: 'cozy-sofa',
    name: 'Ghế sofa nệm ấm',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 3200,
    sittable: true,
    width: 1.06,
    depth: 0.56,
    height: 0.62,
    defaultColor: '#E18868',
    colorSwatches: ['#E18868', '#70AC8A', '#6FA6CC', '#E2BA58', '#C67DA8'],
    supportZones: [
      { minX: -0.34, maxX: 0.34, minZ: -0.12, maxZ: 0.22, topY: 0.30, label: 'Đệm ghế sofa' },
    ],
  },
  {
    kind: 'wood-table',
    name: 'Bàn gỗ ấm áp',
    category: 'furniture',
    rooms: ['living', 'dining', 'bedroom', 'studio'],
    price: 1850,
    width: 0.96,
    depth: 0.68,
    height: 0.48,
    defaultColor: '#A97843',
    colorSwatches: ['#A97843', '#6E4A2E', '#D8B37B', '#7EB58D', '#E490A4'],
    supportZones: [
      { minX: -0.45, maxX: 0.45, minZ: -0.31, maxZ: 0.31, topY: 0.48, label: 'Mặt bàn gỗ' },
    ],
  },
  {
    kind: 'cozy-bed',
    name: 'Giường ngủ êm ái',
    category: 'furniture',
    rooms: ['bedroom'],
    price: 3600,
    width: 1.12,
    depth: 1.48,
    height: 0.68,
    defaultColor: '#E288A1',
    colorSwatches: ['#E288A1', '#74A9D6', '#83B88E', '#E3B85A', '#A583C9'],
    supportZones: [
      { minX: -0.46, maxX: 0.46, minZ: -0.02, maxZ: 0.64, topY: 0.38, label: 'Mặt nệm giường' },
    ],
  },
  {
    kind: 'nightstand',
    name: 'Tủ đầu giường',
    category: 'furniture',
    rooms: ['bedroom', 'living'],
    price: 1150,
    width: 0.44,
    depth: 0.40,
    height: 0.46,
    defaultColor: '#9E6E40',
    colorSwatches: ['#9E6E40', '#F2E7CF', '#79B48B', '#E495AB', '#6FA4CE'],
    supportZones: [
      { minX: -0.19, maxX: 0.19, minZ: -0.17, maxZ: 0.17, topY: 0.46, label: 'Mặt tủ đầu giường' },
    ],
  },
  {
    kind: 'wardrobe-closet',
    name: 'Tủ quần áo gỗ',
    category: 'furniture',
    rooms: ['bedroom'],
    price: 3400,
    width: 0.90,
    depth: 0.50,
    height: 1.36,
    defaultColor: '#8D5E38',
    colorSwatches: ['#8D5E38', '#F2E7CF', '#73B28B', '#729EC8', '#D97E9E'],
    supportZones: [
      { minX: -0.40, maxX: 0.40, minZ: -0.20, maxZ: 0.20, topY: 1.36, label: 'Nóc tủ quần áo' },
    ],
  },
  {
    kind: 'kitchen-counter',
    name: 'Kệ bếp bồn rửa',
    category: 'furniture',
    rooms: ['dining'],
    price: 2400,
    width: 1.18,
    depth: 0.56,
    height: 0.54,
    defaultColor: '#75B78E',
    colorSwatches: ['#75B78E', '#E7B966', '#E58FA9', '#6CB2D8', '#4A3628'],
    supportZones: [
      { minX: -0.56, maxX: 0.56, minZ: -0.24, maxZ: 0.24, topY: 0.54, label: 'Mặt kệ bếp' },
    ],
  },
  {
    kind: 'stove-retro',
    name: 'Bếp lò 4 bếp',
    category: 'furniture',
    rooms: ['dining'],
    price: 2600,
    width: 0.62,
    depth: 0.56,
    height: 0.56,
    defaultColor: '#7682A6',
    colorSwatches: ['#7682A6', '#D4667B', '#68A985', '#E0B556', '#454852'],
    supportZones: [
      { minX: -0.26, maxX: 0.26, minZ: -0.16, maxZ: 0.22, topY: 0.56, label: 'Mặt bếp lò' },
    ],
  },
  {
    kind: 'fridge-floral',
    name: 'Tủ lạnh hiện đại',
    category: 'furniture',
    rooms: ['dining'],
    price: 3600,
    width: 0.60,
    depth: 0.56,
    height: 1.24,
    defaultColor: '#23272F',
    colorSwatches: ['#23272F', '#39414E', '#DF77B8', '#75B78E', '#74BEE6', '#E9C45C', '#F2EDE2'],
    supportZones: [
      { minX: -0.26, maxX: 0.26, minZ: -0.22, maxZ: 0.22, topY: 1.24, label: 'Nóc tủ lạnh' },
    ],
  },
  {
    kind: 'cup-collection-cabinet',
    name: 'Tủ sưu tập cốc',
    category: 'furniture',
    rooms: ['dining', 'living'],
    price: 2200,
    width: 0.86,
    depth: 0.40,
    height: 0.92,
    defaultColor: '#9E6E40',
    colorSwatches: ['#9E6E40', '#75B78E', '#F2E7CF', '#E495AB', '#6EAAD1'],
    supportZones: [
      { minX: -0.40, maxX: 0.40, minZ: -0.18, maxZ: 0.18, topY: 0.92, label: 'Nóc tủ sưu tập cốc' },
    ],
  },
  {
    kind: 'plate-collection-cabinet',
    name: 'Tủ sưu tập đĩa',
    category: 'furniture',
    rooms: ['living', 'dining'],
    price: 2300,
    width: 0.86,
    depth: 0.40,
    height: 0.92,
    defaultColor: '#9E6E40',
    colorSwatches: ['#9E6E40', '#75B78E', '#F2E7CF', '#6EAAD1', '#E495AB'],
    supportZones: [
      { minX: -0.40, maxX: 0.40, minZ: -0.18, maxZ: 0.18, topY: 0.92, label: 'Nóc tủ sưu tập đĩa' },
    ],
  },
  {
    kind: 'cozy-tv',
    name: 'Tivi ấm áp',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 4600,
    width: 0.68,
    depth: 0.28,
    height: 0.62,
    defaultColor: '#6C513B',
    colorSwatches: ['#6C513B', '#485466', '#E490A4', '#75B78E', '#E3B962'],
    supportZones: [],
  },
  {
    kind: 'washing-machine',
    name: 'Máy giặt cửa ngang',
    category: 'furniture',
    rooms: ['bathroom', 'dining'],
    price: 3500,
    width: 0.56,
    depth: 0.54,
    height: 0.68,
    defaultColor: '#F3F5F8',
    colorSwatches: ['#F3F5F8', '#BCE3EA', '#F4D4E0', '#D9EBCE', '#EBD9B2'],
    supportZones: [
      { minX: -0.24, maxX: 0.24, minZ: -0.22, maxZ: 0.22, topY: 0.68, label: 'Nóc máy giặt' },
    ],
  },
  {
    kind: 'vanity-mirror',
    name: 'Bàn gương rửa mặt',
    category: 'furniture',
    rooms: ['bathroom', 'living', 'bedroom'],
    price: 2600,
    width: 1.12,
    depth: 0.54,
    height: 1.36,
    defaultColor: '#3A2319',
    colorSwatches: ['#3A2319', '#75B78E', '#629CC8', '#D87496', '#8E6440'],
    supportZones: [
      { minX: 0.04, maxX: 0.52, minZ: -0.22, maxZ: 0.22, topY: 0.50, label: 'Mặt bàn gương' },
      { minX: 0.06, maxX: 0.50, minZ: -0.20, maxZ: 0.01, topY: 0.86, label: 'Kệ nhỏ giữa' },
      { minX: 0.04, maxX: 0.52, minZ: -0.21, maxZ: 0.06, topY: 1.36, label: 'Nóc tủ gương' },
    ],
  },
  {
    kind: 'cozy-bathtub',
    name: 'Bồn tắm bọt xà phòng',
    category: 'furniture',
    rooms: ['bathroom'],
    price: 3800,
    width: 1.64,
    depth: 0.86,
    height: 0.68,
    defaultColor: '#F3F6FA',
    colorSwatches: ['#F3F6FA', '#BCE6EA', '#F6D8E4', '#E6E1C8'],
    supportZones: [
      { minX: 0.56, maxX: 0.78, minZ: -0.34, maxZ: 0.34, topY: 0.50, label: 'Thành bồn tắm' },
    ],
  },
  {
    kind: 'glass-shower',
    name: 'Phòng tắm đứng kính',
    category: 'furniture',
    rooms: ['bathroom'],
    price: 4200,
    width: 0.96,
    depth: 0.96,
    height: 1.68,
    defaultColor: '#88CBD8',
    colorSwatches: ['#88CBD8', '#90C49E', '#E6A0B8', '#EAE5D8'],
    supportZones: [],
  },
  {
    kind: 'toilet-cute',
    name: 'Bồn cầu sứ tròn',
    category: 'furniture',
    rooms: ['bathroom'],
    price: 1750,
    width: 0.44,
    depth: 0.54,
    height: 0.68,
    defaultColor: '#F4F7FA',
    colorSwatches: ['#F4F7FA', '#CBEBF0', '#F6D7E3', '#EAE2CA'],
    supportZones: [
      { minX: -0.18, maxX: 0.18, minZ: -0.24, maxZ: -0.06, topY: 0.68, label: 'Nắp két nước' },
    ],
  },
  {
    kind: 'laundry-basket',
    name: 'Giỏ mây khăn tắm',
    category: 'furniture',
    rooms: ['bathroom', 'bedroom'],
    price: 680,
    width: 0.38,
    depth: 0.38,
    height: 0.42,
    defaultColor: '#C9965B',
    colorSwatches: ['#C9965B', '#9D6F40', '#E2C38E', '#83B4A4'],
    supportZones: [
      { minX: -0.14, maxX: 0.14, minZ: -0.14, maxZ: 0.14, topY: 0.41, label: 'Đỉnh giỏ khăn' },
    ],
  },
  {
    kind: 'wood-shelf',
    name: 'Kệ gỗ 2 tầng',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining'],
    price: 1450,
    width: 0.86,
    depth: 0.40,
    height: 0.92,
    defaultColor: '#9E6E40',
    colorSwatches: ['#9E6E40', '#5A3A28', '#79B48B', '#E3C376', '#E597B0'],
    supportZones: [
      { minX: -0.35, maxX: 0.35, minZ: -0.14, maxZ: 0.16, topY: 0.50, label: 'Tầng giữa kệ' },
      { minX: -0.40, maxX: 0.40, minZ: -0.18, maxZ: 0.18, topY: 0.92, label: 'Nóc kệ gỗ' },
    ],
  },
  {
    kind: 'dining-chair',
    name: 'Ghế ăn tựa gỗ',
    category: 'furniture',
    rooms: ['dining', 'living', 'bedroom', 'studio'],
    price: 980,
    sittable: true,
    width: 0.42,
    depth: 0.44,
    height: 0.72,
    defaultColor: '#B58149',
    colorSwatches: ['#B58149', '#6B482D', '#75B58E', '#E390A5', '#6DA5D1'],
    supportZones: [
      { minX: -0.16, maxX: 0.16, minZ: -0.12, maxZ: 0.16, topY: 0.34, label: 'Đệm ghế ăn' },
    ],
  },
  {
    kind: 'octopus-stool',
    name: 'Ghế bạch tuộc',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'bathroom', 'studio'],
    price: 1050,
    sittable: true,
    width: 0.42,
    depth: 0.42,
    height: 0.34,
    defaultColor: '#A67AC4',
    colorSwatches: ['#A67AC4', '#65B5CE', '#E47B9A', '#7AB569', '#E6A74A'],
    supportZones: [
      { minX: -0.14, maxX: 0.14, minZ: -0.14, maxZ: 0.14, topY: 0.34, label: 'Ghế bạch tuộc' },
    ],
  },
  {
    kind: 'wood-stool',
    name: 'Ghế đẩu gỗ tròn',
    category: 'furniture',
    rooms: ['dining', 'living', 'bathroom', 'studio'],
    price: 720,
    sittable: true,
    width: 0.36,
    depth: 0.36,
    height: 0.32,
    defaultColor: '#B8844A',
    colorSwatches: ['#B8844A', '#6D4A2E', '#E3B962', '#73B28B', '#DC748E'],
    supportZones: [
      { minX: -0.15, maxX: 0.15, minZ: -0.15, maxZ: 0.15, topY: 0.32, label: 'Mặt ghế đẩu' },
    ],
  },
  {
    kind: 'cozy-rug',
    name: 'Thảm tròn sọc ấm',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 920,
    width: 1.44,
    depth: 1.44,
    height: 0.022,
    defaultColor: '#DE6932',
    colorSwatches: ['#DE6932', '#649F6E', '#67A5CF', '#D87298', '#9D7CE0'],
    isRug: true,
    supportZones: [
      { minX: -0.68, maxX: 0.68, minZ: -0.68, maxZ: 0.68, topY: 0.022, label: 'Mặt thảm tròn' },
    ],
  },
  {
    kind: 'cozy-armchair',
    name: 'Ghế bành đọc sách',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 1800,
    sittable: true,
    width: 0.66,
    depth: 0.58,
    height: 0.64,
    defaultColor: '#70AC8A',
    colorSwatches: ['#70AC8A', '#E18868', '#6FA6CC', '#E2BA58', '#C67DA8'],
    supportZones: [
      { minX: -0.18, maxX: 0.18, minZ: -0.10, maxZ: 0.18, topY: 0.30, label: 'Đệm ghế bành' },
    ],
  },
  {
    kind: 'tall-bookshelf',
    name: 'Tủ sách cao gia đình',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 2400,
    width: 0.86,
    depth: 0.36,
    height: 1.38,
    defaultColor: '#9A6B3F',
    colorSwatches: ['#9A6B3F', '#5E3E29', '#F2E7CF', '#73B28B', '#6EAAD1'],
    supportZones: [
      { minX: -0.38, maxX: 0.38, minZ: -0.15, maxZ: 0.15, topY: 1.38, label: 'Nóc tủ sách cao' },
    ],
  },
  {
    kind: 'computer-desk',
    name: 'Bàn học & làm việc',
    category: 'furniture',
    rooms: ['bedroom', 'living', 'studio'],
    price: 2300,
    width: 1.00,
    depth: 0.54,
    height: 0.52,
    defaultColor: '#B58352',
    colorSwatches: ['#B58352', '#F2E7CF', '#6D4A2E', '#75B78E', '#6EAAD1'],
    supportZones: [
      { minX: -0.46, maxX: 0.46, minZ: -0.24, maxZ: 0.24, topY: 0.52, label: 'Mặt bàn làm việc' },
    ],
  },
  {
    kind: 'fireplace-cozy',
    name: 'Lò sưởi củi ấm áp',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 4400,
    width: 1.04,
    depth: 0.44,
    height: 1.02,
    defaultColor: '#8D5E38',
    colorSwatches: ['#8D5E38', '#E8E0D4', '#6E4C31', '#7A828C'],
    supportZones: [
      { minX: -0.46, maxX: 0.46, minZ: -0.18, maxZ: 0.18, topY: 1.02, label: 'Bệ lò sưởi' },
    ],
  },
  {
    kind: 'upright-piano',
    name: 'Đàn Piano cổ điển',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 6800,
    width: 1.02,
    depth: 0.46,
    height: 0.94,
    defaultColor: '#5B3926',
    colorSwatches: ['#5B3926', '#2A2C34', '#A87642', '#F2E7CF'],
    supportZones: [
      { minX: -0.46, maxX: 0.46, minZ: -0.18, maxZ: 0.06, topY: 0.94, label: 'Nóc đàn Piano' },
    ],
  },
  {
    kind: 'dresser-mirror',
    name: 'Bàn trang điểm phòng ngủ',
    category: 'furniture',
    rooms: ['bedroom'],
    price: 2500,
    width: 0.92,
    depth: 0.44,
    height: 1.24,
    defaultColor: '#F2E7CF',
    colorSwatches: ['#F2E7CF', '#E495AB', '#75B78E', '#9E6E40', '#74A9D6'],
    supportZones: [
      { minX: -0.42, maxX: 0.42, minZ: -0.02, maxZ: 0.19, topY: 0.50, label: 'Mặt bàn trang điểm' },
    ],
  },
  {
    kind: 'coffee-bar',
    name: 'Quầy pha cà phê mini',
    category: 'furniture',
    rooms: ['dining', 'living', 'studio'],
    price: 2200,
    width: 0.84,
    depth: 0.46,
    height: 0.58,
    defaultColor: '#75B78E',
    colorSwatches: ['#75B78E', '#9E6E40', '#E490A4', '#E7B966', '#6CB2D8'],
    supportZones: [
      { minX: -0.39, maxX: 0.39, minZ: -0.20, maxZ: 0.20, topY: 0.58, label: 'Mặt quầy cà phê' },
    ],
  },
  {
    kind: 'bathroom-shelf-tower',
    name: 'Kệ khăn tủ đứng phòng tắm',
    category: 'furniture',
    rooms: ['bathroom'],
    price: 1550,
    width: 0.48,
    depth: 0.36,
    height: 1.22,
    defaultColor: '#F3ECD8',
    colorSwatches: ['#F3ECD8', '#9E6E40', '#7BC1CE', '#86C296'],
    supportZones: [
      { minX: -0.20, maxX: 0.20, minZ: -0.14, maxZ: 0.14, topY: 1.22, label: 'Nóc kệ đứng' },
    ],
  },

  // ---------------- WALL-MOUNTED FURNITURE (MOVABLE ON WALLS!) ----------------
  {
    kind: 'sunny-window',
    name: 'Cửa sổ nắng mây',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 1150,
    width: 0.88,
    depth: 0.10,
    height: 1.04,
    defaultColor: '#EAE5F1',
    colorSwatches: ['#EAE5F1', '#A87642', '#82B996', '#F2C97D', '#E89DB2'],
    supportZones: [
      { minX: -0.36, maxX: 0.36, minZ: 0.01, maxZ: 0.10, topY: 0.085, label: 'Bệ cửa sổ' },
    ],
  },
  {
    kind: 'kitchen-utensil-rack',
    name: 'Giá treo dụng cụ bếp',
    category: 'wall',
    placementType: 'wall',
    rooms: ['dining'],
    price: 600,
    width: 0.72,
    depth: 0.10,
    height: 0.34,
    defaultColor: '#A87642',
    colorSwatches: ['#A87642', '#75B78E', '#E4899D', '#6EAAD1', '#F2E8D2'],
    supportZones: [],
  },
  {
    kind: 'wall-spice-rack',
    name: 'Kệ gia vị treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['dining'],
    price: 720,
    width: 0.74,
    depth: 0.18,
    height: 0.36,
    defaultColor: '#A87642',
    colorSwatches: ['#A87642', '#75B78E', '#F2E8D2', '#E6B966', '#E48FA4'],
    supportZones: [
      { minX: -0.32, maxX: 0.32, minZ: 0.02, maxZ: 0.16, topY: 0.36, label: 'Nóc kệ gia vị tường' },
    ],
  },
  {
    kind: 'upper-cabinet',
    name: 'Tủ bếp treo viền sò',
    category: 'wall',
    placementType: 'wall',
    rooms: ['dining'],
    price: 1190,
    width: 1.12,
    depth: 0.34,
    height: 0.44,
    defaultColor: '#74B88E',
    colorSwatches: ['#74B88E', '#E6B966', '#E58FA9', '#6CB2D8', '#F2E8D2'],
    supportZones: [
      { minX: -0.52, maxX: 0.52, minZ: 0.03, maxZ: 0.31, topY: 0.44, label: 'Nóc tủ treo tường' },
    ],
  },
  {
    kind: 'wall-shelf',
    name: 'Kệ gỗ treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 560,
    width: 0.82,
    depth: 0.24,
    height: 0.18,
    defaultColor: '#A87642',
    colorSwatches: ['#A87642', '#6E4A2E', '#F3ECD8', '#75B78E', '#E490A4'],
    supportZones: [
      { minX: -0.38, maxX: 0.38, minZ: 0.02, maxZ: 0.22, topY: 0.18, label: 'Mặt kệ treo tường' },
    ],
  },
  {
    kind: 'bath-mirror-wall',
    name: 'Gương treo phòng tắm',
    category: 'wall',
    placementType: 'wall',
    rooms: ['bathroom', 'bedroom'],
    price: 760,
    width: 0.60,
    depth: 0.16,
    height: 0.72,
    defaultColor: '#8B5E3C',
    colorSwatches: ['#8B5E3C', '#EAE5F1', '#75B78E', '#6EAAD1', '#E595AD'],
    supportZones: [
      { minX: -0.24, maxX: 0.24, minZ: 0.02, maxZ: 0.15, topY: 0.055, label: 'Kệ dưới gương' },
    ],
  },
  {
    kind: 'towel-rack',
    name: 'Giá treo khăn tắm',
    category: 'wall',
    placementType: 'wall',
    rooms: ['bathroom', 'dining'],
    price: 400,
    width: 0.56,
    depth: 0.12,
    height: 0.38,
    defaultColor: '#6EB5CE',
    colorSwatches: ['#6EB5CE', '#EB93AB', '#86C296', '#F0C76B', '#F2EDE2'],
    supportZones: [],
  },
  {
    kind: 'wall-painting',
    name: 'Tranh hoa treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 470,
    width: 0.42,
    depth: 0.06,
    height: 0.46,
    defaultColor: '#6E4C31',
    colorSwatches: ['#6E4C31', '#EAE5F1', '#D98E4B', '#72AD8A'],
    supportZones: [],
  },
  {
    kind: 'wall-clock',
    name: 'Đồng hồ treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 430,
    width: 0.30,
    depth: 0.06,
    height: 0.30,
    defaultColor: '#6E4C31',
    colorSwatches: ['#6E4C31', '#E598AC', '#6FAAD1', '#77B68E'],
    supportZones: [],
  },
  {
    kind: 'wall-curtain',
    name: 'Rèm cửa vải mềm',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 680,
    width: 1.02,
    depth: 0.10,
    height: 1.08,
    defaultColor: '#E598AC',
    colorSwatches: ['#E598AC', '#82B996', '#F2C97D', '#76A6D4', '#F3ECD8'],
    supportZones: [],
  },
  {
    kind: 'wall-plant-hanging',
    name: 'Chậu cây dây leo treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 470,
    width: 0.44,
    depth: 0.24,
    height: 0.48,
    defaultColor: '#D98664',
    colorSwatches: ['#D98664', '#F3ECD8', '#78B68E', '#6EAAD1'],
    supportZones: [],
  },
  {
    kind: 'wall-neon-heart',
    name: 'Đèn tường Trái Tim ấm',
    category: 'wall',
    placementType: 'wall',
    rooms: ['bedroom', 'living', 'studio'],
    price: 720,
    width: 0.38,
    depth: 0.08,
    height: 0.36,
    defaultColor: '#FF7FA8',
    colorSwatches: ['#FF7FA8', '#FFD45E', '#6AD6F4', '#A688F0'],
    supportZones: [],
  },
  {
    kind: 'neon-rope-sag',
    name: 'Dây đèn bi tròn võng nhẹ',
    category: 'wall',
    placementType: 'wall',
    rooms: ['bedroom', 'living', 'dining', 'studio'],
    price: 680,
    width: 1.48,
    depth: 0.08,
    height: 0.34,
    defaultColor: '#FFE082',
    colorSwatches: ['#FFE082', '#FF9EC2', '#7DE2FF', '#C4A8FF', '#8FF2CC', '#FFFFFF'],
    supportZones: [],
  },
  {
    kind: 'neon-rope-straight',
    name: 'Dây đèn bi tròn thẳng',
    category: 'wall',
    placementType: 'wall',
    rooms: ['bedroom', 'living', 'dining', 'studio'],
    price: 620,
    width: 1.44,
    depth: 0.08,
    height: 0.16,
    defaultColor: '#FFE082',
    colorSwatches: ['#FFE082', '#7DE2FF', '#FF9EC2', '#C4A8FF', '#8FF2CC', '#FFFFFF'],
    supportZones: [],
  },
  {
    kind: 'xmas-snowflake-lights',
    name: 'Dây đèn treo hoa tuyết',
    category: 'wall',
    placementType: 'wall',
    rooms: ['bedroom', 'living', 'dining', 'studio'],
    price: 780,
    width: 1.50,
    depth: 0.09,
    height: 0.52,
    defaultColor: '#D8F3FF',
    colorSwatches: ['#D8F3FF', '#FFF3C4', '#FFD6E8', '#C8E8FF', '#FFFFFF'],
    supportZones: [],
  },
  {
    kind: 'wall-kitchen-hood',
    name: 'Máy hút mùi nhà bếp',
    category: 'wall',
    placementType: 'wall',
    rooms: ['dining'],
    price: 1060,
    width: 0.68,
    depth: 0.38,
    height: 0.52,
    defaultColor: '#C5CFD8',
    colorSwatches: ['#C5CFD8', '#F2E7CF', '#74B88E', '#E490A4'],
    supportZones: [],
  },

  // ---------------- STACKABLE TABLETOP / SHELF / STOVE DECOR ----------------
  {
    kind: 'soup-pot',
    name: 'Nồi súp nóng hổi',
    category: 'decor',
    rooms: ['dining'],
    price: 400,
    width: 0.24,
    depth: 0.22,
    height: 0.18,
    defaultColor: '#E86E5C',
    colorSwatches: ['#E86E5C', '#F2C14B', '#72B893', '#719FD4'],
    supportZones: [],
  },
  {
    kind: 'frying-pan',
    name: 'Chảo rán trứng ốp la',
    category: 'decor',
    rooms: ['dining'],
    price: 360,
    width: 0.30,
    depth: 0.22,
    height: 0.08,
    defaultColor: '#3E4652',
    colorSwatches: ['#3E4652', '#D86A7D', '#62A88B', '#E3AE4B'],
    supportZones: [],
  },
  {
    kind: 'kettle-pot',
    name: 'Ấm đun nước cổ điển',
    category: 'decor',
    rooms: ['dining', 'living'],
    price: 400,
    width: 0.20,
    depth: 0.20,
    height: 0.20,
    defaultColor: '#E97C8F',
    colorSwatches: ['#E97C8F', '#6DB5D4', '#EBC14C', '#74B88E'],
    supportZones: [],
  },
  {
    kind: 'dutch-oven',
    name: 'Nồi hầm pastel có nắp',
    category: 'decor',
    rooms: ['dining'],
    price: 470,
    width: 0.24,
    depth: 0.22,
    height: 0.16,
    defaultColor: '#F0AF52',
    colorSwatches: ['#F0AF52', '#70B2C8', '#DC6C7E', '#7AB689'],
    supportZones: [],
  },
  {
    kind: 'utensil-crock',
    name: 'Hũ cắm muôi thìa gỗ',
    category: 'decor',
    rooms: ['dining'],
    price: 260,
    width: 0.16,
    depth: 0.16,
    height: 0.22,
    defaultColor: '#75B78E',
    colorSwatches: ['#75B78E', '#F2E7CF', '#E490A4', '#71A6CE'],
    supportZones: [],
  },
  {
    kind: 'cup-collection',
    name: 'Bộ sưu tập ly cốc',
    category: 'decor',
    rooms: ['dining', 'living'],
    price: 430,
    width: 0.28,
    depth: 0.18,
    height: 0.14,
    defaultColor: '#E98CA6',
    colorSwatches: ['#E98CA6', '#6DB5D4', '#76B586', '#EBBF52'],
    supportZones: [],
  },
  {
    kind: 'spice-bottles',
    name: 'Kệ lọ gia vị để bàn',
    category: 'decor',
    rooms: ['dining', 'bathroom'],
    price: 320,
    width: 0.26,
    depth: 0.16,
    height: 0.22,
    defaultColor: '#5BA9DA',
    colorSwatches: ['#5BA9DA', '#E47E9E', '#7AC18E', '#E8B452'],
    supportZones: [],
  },
  {
    kind: 'cutting-board',
    name: 'Thớt gỗ & đồ ăn',
    category: 'decor',
    rooms: ['dining'],
    price: 260,
    width: 0.28,
    depth: 0.22,
    height: 0.09,
    defaultColor: '#D6A86E',
    colorSwatches: ['#D6A86E', '#B7854E', '#E8C58E'],
    supportZones: [
      { minX: -0.11, maxX: 0.11, minZ: -0.09, maxZ: 0.09, topY: 0.042, label: 'Mặt thớt gỗ' },
    ],
  },
  {
    kind: 'banana-cake',
    name: 'Đĩa bánh chuối',
    category: 'decor',
    rooms: ['dining', 'living', 'studio'],
    price: 360,
    width: 0.24,
    depth: 0.24,
    height: 0.20,
    defaultColor: '#ECC740',
    colorSwatches: ['#ECC740', '#F091A6', '#8FC986', '#98C4E6'],
    supportZones: [],
  },
  {
    kind: 'dinner-plates',
    name: 'Bộ đĩa ăn ấm áp',
    category: 'decor',
    rooms: ['dining'],
    price: 320,
    width: 0.26,
    depth: 0.22,
    height: 0.10,
    defaultColor: '#6EB5CE',
    colorSwatches: ['#6EB5CE', '#E88DA4', '#86C296', '#F0C76B'],
    supportZones: [],
  },
  {
    kind: 'flower-pot',
    name: 'Chậu hoa MySims',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 320,
    width: 0.24,
    depth: 0.22,
    height: 0.36,
    defaultColor: '#EB809E',
    colorSwatches: ['#EB809E', '#F4C244', '#63B8E8', '#9D7CE0', '#E86C52'],
    supportZones: [],
  },
  {
    kind: 'vase-tulip',
    name: 'Bình hoa tulip gốm',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 400,
    width: 0.24,
    depth: 0.24,
    height: 0.36,
    defaultColor: '#7691D1',
    colorSwatches: ['#7691D1', '#E27E98', '#78B68E', '#E8B84E'],
    supportZones: [],
  },
  {
    kind: 'teardrop-figurine',
    name: 'Tượng Giọt Nước Tí Hon',
    category: 'decor',
    rooms: ['living', 'bedroom', 'bathroom', 'studio'],
    price: 360,
    width: 0.20,
    depth: 0.16,
    height: 0.28,
    defaultColor: '#7898D0',
    colorSwatches: ['#7898D0', '#70C49A', '#E8A85A', '#DF7AA8'],
    supportZones: [],
  },
  {
    kind: 'fish-figurine',
    name: 'Tượng Cá Cam May Mắn',
    category: 'decor',
    rooms: ['living', 'bathroom', 'studio'],
    price: 360,
    width: 0.22,
    depth: 0.14,
    height: 0.24,
    defaultColor: '#E5974E',
    colorSwatches: ['#E5974E', '#5EB2DC', '#E67391', '#88BF5C'],
    supportZones: [],
  },
  {
    kind: 'table-lamp',
    name: 'Đèn bàn ấm áp',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 430,
    width: 0.24,
    depth: 0.24,
    height: 0.34,
    defaultColor: '#F6CF6B',
    colorSwatches: ['#F6CF6B', '#F098AE', '#90D0B0', '#96C5E8'],
    supportZones: [],
  },
  {
    kind: 'stack-books',
    name: 'Chồng sách (xếp đồ lên)',
    category: 'decor',
    rooms: ['living', 'bedroom', 'studio'],
    price: 320,
    width: 0.26,
    depth: 0.20,
    height: 0.13,
    defaultColor: '#69A8D6',
    colorSwatches: ['#69A8D6', '#DC6E7D', '#76B586', '#DFAC4E'],
    supportZones: [
      { minX: -0.11, maxX: 0.11, minZ: -0.08, maxZ: 0.08, topY: 0.13, label: 'Nóc chồng sách' },
    ],
  },
  {
    kind: 'tea-mug',
    name: 'Tách trà ấm',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 200,
    width: 0.16,
    depth: 0.16,
    height: 0.15,
    defaultColor: '#F38CA4',
    colorSwatches: ['#F38CA4', '#F1C64E', '#74C0E0', '#84C28E'],
    supportZones: [],
  },
  {
    kind: 'rubber-duck',
    name: 'Vịt vàng tắm bồn',
    category: 'decor',
    rooms: ['bathroom'],
    price: 230,
    width: 0.16,
    depth: 0.18,
    height: 0.17,
    defaultColor: '#F6CE3E',
    colorSwatches: ['#F6CE3E', '#F394B0', '#7AD1E6', '#FFFFFF'],
    supportZones: [],
  },
  {
    kind: 'bath-caddy',
    name: 'Khay xà phòng & khăn',
    category: 'decor',
    rooms: ['bathroom'],
    price: 320,
    width: 0.26,
    depth: 0.18,
    height: 0.16,
    defaultColor: '#76C1CF',
    colorSwatches: ['#76C1CF', '#EC95AE', '#8BC494', '#ECC45A'],
    supportZones: [],
  },
  {
    kind: 'potted-monstera',
    name: 'Cây xanh chậu gốm lớn',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 600,
    width: 0.36,
    depth: 0.36,
    height: 0.64,
    defaultColor: '#E59066',
    colorSwatches: ['#E59066', '#F3ECD8', '#70AC8A', '#6EAAD1'],
    supportZones: [],
  },
  {
    kind: 'plushie-bear',
    name: 'Gấu bông mềm đáng yêu',
    category: 'decor',
    rooms: ['bedroom', 'living', 'studio'],
    price: 400,
    width: 0.24,
    depth: 0.22,
    height: 0.28,
    defaultColor: '#C98F5B',
    colorSwatches: ['#C98F5B', '#F4D8DE', '#F3ECD8', '#9882B8'],
    supportZones: [],
  },
  {
    kind: 'fruit-bowl',
    name: 'Giỏ trái cây tươi ngon',
    category: 'decor',
    rooms: ['dining', 'living'],
    price: 320,
    width: 0.24,
    depth: 0.24,
    height: 0.14,
    defaultColor: '#F3ECD8',
    colorSwatches: ['#F3ECD8', '#75B78E', '#E690A6', '#6EAAD1'],
    supportZones: [],
  },
  {
    kind: 'espresso-maker',
    name: 'Máy pha cà phê Ý',
    category: 'decor',
    rooms: ['dining', 'living', 'studio'],
    price: 1150,
    width: 0.26,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#E0686E',
    colorSwatches: ['#E0686E', '#6EAAD1', '#75B78E', '#F2C14B', '#454C56'],
    supportZones: [],
  },
  {
    kind: 'toaster-retro',
    name: 'Máy nướng bánh mì',
    category: 'decor',
    rooms: ['dining'],
    price: 680,
    width: 0.24,
    depth: 0.16,
    height: 0.16,
    defaultColor: '#76C1CF',
    colorSwatches: ['#76C1CF', '#F098AE', '#F2C652', '#82C292', '#F3ECD8'],
    supportZones: [],
  },
  {
    kind: 'desktop-pc',
    name: 'Bộ PC gaming & làm việc',
    category: 'decor',
    rooms: ['bedroom', 'living', 'studio'],
    price: 5200,
    width: 0.72,
    depth: 0.36,
    height: 0.44,
    defaultColor: '#2E3442',
    colorSwatches: ['#2E3442', '#F3ECD8', '#E595AD', '#5B8FB9'],
    supportZones: [],
  },
  {
    kind: 'console-gamepad',
    name: 'Máy chơi game & Tay cầm',
    category: 'decor',
    rooms: ['living', 'bedroom', 'studio'],
    price: 1500,
    width: 0.32,
    depth: 0.22,
    height: 0.10,
    defaultColor: '#4E8CD4',
    colorSwatches: ['#4E8CD4', '#E0687C', '#78C294', '#383E4A'],
    supportZones: [],
  },
  {
    kind: 'guitar-stand',
    name: 'Đàn Guitar mộc trên giá',
    category: 'decor',
    rooms: ['living', 'bedroom', 'studio'],
    price: 1350,
    width: 0.36,
    depth: 0.30,
    height: 0.78,
    defaultColor: '#D68E49',
    colorSwatches: ['#D68E49', '#8A482B', '#6FAAD1', '#E47E96'],
    supportZones: [],
  },

  // ---------------- NEW WINDOWS & CURTAINS ----------------
  {
    kind: 'arch-window',
    name: 'Cửa sổ vòm cổ điển',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 1450,
    width: 0.88,
    depth: 0.12,
    height: 1.12,
    defaultColor: '#F4EFE4',
    colorSwatches: ['#F4EFE4', '#A87642', '#7BA9C9', '#88B899', '#D99AB0'],
    supportZones: [
      { minX: -0.36, maxX: 0.36, minZ: 0.01, maxZ: 0.10, topY: 0.085, label: 'Bệ cửa sổ vòm' },
    ],
  },
  {
    kind: 'bay-window',
    name: 'Cửa sổ khung gỗ lớn',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 1850,
    width: 1.24,
    depth: 0.16,
    height: 1.06,
    defaultColor: '#B58352',
    colorSwatches: ['#B58352', '#F4EFE4', '#6E4A2E', '#74A9A6'],
    supportZones: [
      { minX: -0.54, maxX: 0.54, minZ: 0.02, maxZ: 0.14, topY: 0.09, label: 'Bệ cửa sổ lớn' },
    ],
  },
  {
    kind: 'round-window',
    name: 'Cửa sổ tròn ấm áp',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 1250,
    width: 0.72,
    depth: 0.10,
    height: 0.72,
    defaultColor: '#8D5E38',
    colorSwatches: ['#8D5E38', '#EAE5F1', '#6FAAD1', '#E598AC'],
    supportZones: [],
  },
  {
    kind: 'xmas-window',
    name: 'Cửa sổ tuyết Giáng sinh',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 1650,
    width: 0.94,
    depth: 0.12,
    height: 1.08,
    defaultColor: '#9E383C',
    colorSwatches: ['#9E383C', '#2E6B47', '#F4EFE4', '#5A8AC2'],
    supportZones: [
      { minX: -0.38, maxX: 0.38, minZ: 0.01, maxZ: 0.10, topY: 0.085, label: 'Bệ cửa sổ tuyết' },
    ],
  },
  {
    kind: 'wall-curtain-blue',
    name: 'Rèm cửa xanh dương',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 760,
    width: 1.06,
    depth: 0.16,
    height: 1.16,
    defaultColor: '#4B8BD6',
    colorSwatches: ['#4B8BD6', '#6DB7E8', '#2F5DA8', '#86C5E3', '#DCEAF8'],
    supportZones: [],
  },
  {
    kind: 'wall-curtain-sheer',
    name: 'Rèm voan trắng xếp ly',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 920,
    width: 1.12,
    depth: 0.16,
    height: 1.24,
    defaultColor: '#F6FAFF',
    colorSwatches: ['#F6FAFF', '#E2F1FA', '#FAF0F4', '#F4F1DF'],
    supportZones: [],
  },
  {
    kind: 'wall-curtain-valance',
    name: 'Rèm bèo cổ điển',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 970,
    width: 1.10,
    depth: 0.16,
    height: 1.12,
    defaultColor: '#C94C5A',
    colorSwatches: ['#C94C5A', '#4B8BD6', '#2F7A57', '#E598AC', '#E7B966'],
    supportZones: [],
  },

  // ---------------- CHRISTMAS DECOR PACK ----------------
  {
    kind: 'xmas-tree',
    name: 'Cây thông Noel đèn lấp lánh',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 2400,
    width: 0.92,
    depth: 0.92,
    height: 1.72,
    defaultColor: '#2E7D4A',
    colorSwatches: ['#2E7D4A', '#4B9668', '#E9F2FA', '#3D7872'],
    supportZones: [],
  },
  {
    kind: 'xmas-snowman',
    name: 'Người tuyết khăn đỏ',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 1250,
    width: 0.56,
    depth: 0.56,
    height: 1.02,
    defaultColor: '#F4F9FF',
    colorSwatches: ['#F4F9FF', '#E1EFFA', '#FFF4F6'],
    supportZones: [],
  },
  {
    kind: 'xmas-gift-pile',
    name: 'Đống hộp quà Giáng sinh',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 1100,
    width: 0.72,
    depth: 0.58,
    height: 0.44,
    defaultColor: '#D6454B',
    colorSwatches: ['#D6454B', '#2F8A59', '#4A89D1', '#E7B43F'],
    supportZones: [],
  },
  {
    kind: 'xmas-candy-lamp',
    name: 'Đèn cây kẹo gậy Noel',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 920,
    width: 0.30,
    depth: 0.30,
    height: 1.12,
    defaultColor: '#E14953',
    colorSwatches: ['#E14953', '#3D9B69', '#5A9BE3'],
    supportZones: [],
  },
  {
    kind: 'xmas-sleigh-deco',
    name: 'Xe trượt tuyết Noel mini',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 1950,
    width: 0.88,
    depth: 0.48,
    height: 0.54,
    defaultColor: '#B83338',
    colorSwatches: ['#B83338', '#2E6B47', '#3E6FA8', '#8D5E38'],
    supportZones: [
      { minX: -0.26, maxX: 0.22, minZ: -0.18, maxZ: 0.18, topY: 0.22, label: 'Lòng xe trượt tuyết' },
    ],
  },
  {
    kind: 'xmas-lamp-post',
    name: 'Cột đèn đường tuyết rơi',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 1650,
    width: 0.38,
    depth: 0.38,
    height: 1.56,
    defaultColor: '#2B3540',
    colorSwatches: ['#2B3540', '#9E383C', '#2E6B47', '#F2EEE5'],
    supportZones: [],
  },
  {
    kind: 'xmas-wreath',
    name: 'Vòng nguyệt quế treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 600,
    width: 0.48,
    depth: 0.10,
    height: 0.48,
    defaultColor: '#2E7D4A',
    colorSwatches: ['#2E7D4A', '#438F62', '#D8EBF7'],
    supportZones: [],
  },
  {
    kind: 'xmas-stockings',
    name: 'Bộ tất Giáng sinh treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 640,
    width: 0.78,
    depth: 0.10,
    height: 0.42,
    defaultColor: '#D6454B',
    colorSwatches: ['#D6454B', '#2E8052', '#4D8BD6'],
    supportZones: [],
  },
  {
    kind: 'xmas-garland',
    name: 'Dây thông đèn sao treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 720,
    width: 1.24,
    depth: 0.12,
    height: 0.32,
    defaultColor: '#2F7D4C',
    colorSwatches: ['#2F7D4C', '#4A9668', '#E2F0FA'],
    supportZones: [],
  },
  {
    kind: 'xmas-star-top',
    name: 'Đèn tường Ngôi sao Noel',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 760,
    width: 0.42,
    depth: 0.08,
    height: 0.42,
    defaultColor: '#FFD65A',
    colorSwatches: ['#FFD65A', '#7AD8FF', '#FF9CB8', '#FFFFFF'],
    supportZones: [],
  },
  {
    kind: 'xmas-fairy-lights',
    name: 'Dây đèn nháy Giáng sinh',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 560,
    width: 1.32,
    depth: 0.08,
    height: 0.28,
    defaultColor: '#FFE08A',
    colorSwatches: ['#FFE08A', '#80D8FF', '#FF96B8', '#A5F0B0'],
    supportZones: [],
  },
  {
    kind: 'xmas-reindeer-fig',
    name: 'Tượng tuần lộc vàng để bàn',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 560,
    width: 0.26,
    depth: 0.18,
    height: 0.32,
    defaultColor: '#E8B84E',
    colorSwatches: ['#E8B84E', '#B87A4B', '#EDF5FD', '#C94C5A'],
    supportZones: [],
  },
  {
    kind: 'xmas-snow-globe',
    name: 'Quả cầu tuyết Giáng sinh',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 470,
    width: 0.22,
    depth: 0.22,
    height: 0.26,
    defaultColor: '#9ED4F5',
    colorSwatches: ['#9ED4F5', '#D84E57', '#3E8A5E', '#E8B84E'],
    supportZones: [],
  },
  {
    kind: 'xmas-santa-plush',
    name: 'Búp bê ông già Noel',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 600,
    width: 0.26,
    depth: 0.22,
    height: 0.34,
    defaultColor: '#D63D44',
    colorSwatches: ['#D63D44', '#2E7D4A', '#4A89D1'],
    supportZones: [],
  },
  {
    kind: 'xmas-candle-set',
    name: 'Khay nến thơm Noel',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 400,
    width: 0.28,
    depth: 0.18,
    height: 0.22,
    defaultColor: '#C94049',
    colorSwatches: ['#C94049', '#F4EFE4', '#2E7D4A', '#E8B84E'],
    supportZones: [],
  },
  {
    kind: 'xmas-mini-tree',
    name: 'Cây thông mini để bàn',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 430,
    width: 0.24,
    depth: 0.24,
    height: 0.42,
    defaultColor: '#2F824F',
    colorSwatches: ['#2F824F', '#E8F2FA', '#4E996A'],
    supportZones: [],
  },
  {
    kind: 'xmas-gingerbread',
    name: 'Nhà bánh gừng Noel',
    category: 'decor',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 640,
    width: 0.30,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#C27A43',
    colorSwatches: ['#C27A43', '#D9945E', '#A86234'],
    supportZones: [],
  },

  // ---------------- APPLIANCES, PLANT SHELF & VN WALL DECOR ----------------
  {
    kind: 'air-conditioner',
    name: 'Máy lạnh Inverter treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 4800,
    width: 0.96,
    depth: 0.24,
    height: 0.30,
    defaultColor: '#F5F7FA',
    colorSwatches: ['#F5F7FA', '#EAE3D5', '#DCE8F2', '#3B4250'],
    supportZones: [],
  },
  {
    kind: 'fan-medium',
    name: 'Quạt gió cỡ vừa',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 950,
    width: 0.34,
    depth: 0.30,
    height: 0.62,
    defaultColor: '#F2F6F9',
    colorSwatches: ['#F2F6F9', '#A8D8CE', '#F4C2CF', '#C6DAF2', '#3F4652'],
    supportZones: [],
  },
  {
    kind: 'fan-tall',
    name: 'Quạt cây đứng cao',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 1450,
    width: 0.42,
    depth: 0.40,
    height: 1.18,
    defaultColor: '#F4F7FA',
    colorSwatches: ['#F4F7FA', '#9ED1C8', '#F2B8C8', '#424956'],
    supportZones: [],
  },
  {
    kind: 'water-dispenser',
    name: 'Máy nước nóng lạnh',
    category: 'furniture',
    rooms: ['living', 'dining', 'studio'],
    price: 2800,
    width: 0.36,
    depth: 0.36,
    height: 1.24,
    defaultColor: '#F3F6FA',
    colorSwatches: ['#F3F6FA', '#EAE1D2', '#C5D8E8', '#3F4654'],
    supportZones: [],
  },
  {
    kind: 'plant-shelf-2tier',
    name: 'Kệ cây 2 tầng sen đá & xương rồng',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 1950,
    width: 0.80,
    depth: 0.30,
    height: 0.82,
    defaultColor: '#C8A15A',
    colorSwatches: ['#C8A15A', '#2F333A', '#F2ECE0', '#A67A52'],
    supportZones: [],
  },
  {
    kind: 'led-wall-clock',
    name: 'Đồng hồ LED treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 1180,
    width: 0.50,
    depth: 0.06,
    height: 0.22,
    defaultColor: '#1E242E',
    colorSwatches: ['#1E242E', '#F4F6F9', '#2E4052', '#4D3B32'],
    supportZones: [],
  },
  {
    kind: 'vn-wall-calendar',
    name: 'Lịch bloc Việt Nam treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 520,
    width: 0.34,
    depth: 0.06,
    height: 0.52,
    defaultColor: '#C4282E',
    colorSwatches: ['#C4282E', '#9E1F28', '#B83630', '#D4A02E'],
    supportZones: [],
  },
  {
    kind: 'vn-wall-calendar-grand',
    name: 'Lịch Tết đại dát vàng',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 880,
    width: 0.52,
    depth: 0.07,
    height: 0.80,
    defaultColor: '#B81D24',
    colorSwatches: ['#B81D24', '#8B161E', '#C43A2B', '#A67A22'],
    supportZones: [],
  },

  // ---------------- TẾT & TRADITIONAL VIETNAMESE ALTAR ----------------
  {
    kind: 'viet-altar-cabinet',
    name: 'Tủ thờ gỗ Việt chạm khắc',
    category: 'furniture',
    rooms: ['living', 'dining', 'studio'],
    price: 4900,
    width: 1.38,
    depth: 0.58,
    height: 1.06,
    defaultColor: '#4A2517',
    colorSwatches: ['#4A2517', '#5E301D', '#3B1E14', '#6D3A21'],
    supportZones: [
      { minX: -0.66, maxX: 0.66, minZ: -0.26, maxZ: 0.24, topY: 1.06, label: 'Mặt tủ thờ' },
      { minX: -0.50, maxX: 0.50, minZ: 0.22, maxZ: 0.44, topY: 0.72, label: 'Mâm cúng kéo' },
    ],
  },
  {
    kind: 'tet-mai-tree',
    name: 'Cây mai vàng Tết',
    category: 'furniture',
    rooms: ['living', 'dining', 'studio'],
    price: 2800,
    width: 0.76,
    depth: 0.76,
    height: 1.38,
    defaultColor: '#FFD645',
    colorSwatches: ['#FFD645', '#FFCC2E', '#FFE270'],
    supportZones: [],
  },
  {
    kind: 'tet-dao-tree',
    name: 'Cây đào phai Tết',
    category: 'furniture',
    rooms: ['living', 'dining', 'studio'],
    price: 2800,
    width: 0.76,
    depth: 0.76,
    height: 1.38,
    defaultColor: '#F792B8',
    colorSwatches: ['#F792B8', '#FAADC9', '#EC6D9D'],
    supportZones: [],
  },
  {
    kind: 'tet-hoanh-phi-phuc',
    name: 'Hoành phi "An Khang Thịnh Vượng"',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'dining', 'studio'],
    price: 1650,
    width: 1.24,
    depth: 0.08,
    height: 0.46,
    defaultColor: '#9E1F24',
    colorSwatches: ['#9E1F24', '#3D1E14', '#7C1A1E', '#261812'],
    supportZones: [],
  },
  {
    kind: 'tet-cuon-thu',
    name: 'Cuốn thư "Vạn Sự Như Ý"',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'dining', 'studio'],
    price: 1850,
    width: 1.32,
    depth: 0.10,
    height: 0.54,
    defaultColor: '#4A2116',
    colorSwatches: ['#4A2116', '#9E1F24', '#331710', '#B0282C'],
    supportZones: [],
  },
  {
    kind: 'tet-cau-doi-red',
    name: 'Đôi câu đối đỏ Tết',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'dining', 'studio'],
    price: 1150,
    width: 1.46,
    depth: 0.06,
    height: 1.06,
    defaultColor: '#C82228',
    colorSwatches: ['#C82228', '#A21A20', '#D43A2E'],
    supportZones: [],
  },
  {
    kind: 'tet-cau-doi-wood',
    name: 'Đôi câu đối gỗ khảm vàng',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'dining', 'studio'],
    price: 1580,
    width: 1.50,
    depth: 0.07,
    height: 1.12,
    defaultColor: '#462216',
    colorSwatches: ['#462216', '#331810', '#5E2E1D'],
    supportZones: [],
  },
  {
    kind: 'tet-fan-decor',
    name: 'Quạt Tết chữ Phúc treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 780,
    width: 0.72,
    depth: 0.07,
    height: 0.44,
    defaultColor: '#C82228',
    colorSwatches: ['#C82228', '#E5B43C', '#9E1F24'],
    supportZones: [],
  },
  {
    kind: 'tet-five-fruit-tray',
    name: 'Mâm ngũ quả Tết',
    category: 'decor',
    rooms: ['living', 'dining', 'studio'],
    price: 720,
    width: 0.34,
    depth: 0.34,
    height: 0.28,
    defaultColor: '#C82D2B',
    colorSwatches: ['#C82D2B', '#F4EEE2', '#4D2B1B', '#1F5C6E'],
    supportZones: [],
  },
  {
    kind: 'tet-banh-chung-tray',
    name: 'Mâm bánh chưng bánh dày',
    category: 'decor',
    rooms: ['living', 'dining', 'studio'],
    price: 680,
    width: 0.38,
    depth: 0.34,
    height: 0.16,
    defaultColor: '#B82724',
    colorSwatches: ['#B82724', '#8A562C', '#F2ECDF'],
    supportZones: [],
  },
  {
    kind: 'altar-incense-burner',
    name: 'Lư hương cắm nhang',
    category: 'decor',
    rooms: ['living', 'dining', 'studio'],
    price: 640,
    width: 0.22,
    depth: 0.22,
    height: 0.32,
    defaultColor: '#B89042',
    colorSwatches: ['#B89042', '#DCE6ED', '#769BA3', '#8B6830'],
    supportZones: [],
  },
  {
    kind: 'altar-candy-plate',
    name: 'Đĩa bánh kẹo thờ',
    category: 'decor',
    rooms: ['living', 'dining', 'studio'],
    price: 420,
    width: 0.26,
    depth: 0.26,
    height: 0.15,
    defaultColor: '#F4F1E8',
    colorSwatches: ['#F4F1E8', '#C82B2B', '#2F6678'],
    supportZones: [],
  },
  {
    kind: 'altar-candle-pair',
    name: 'Đôi đèn cầy có đế',
    category: 'decor',
    rooms: ['living', 'dining', 'studio'],
    price: 580,
    width: 0.36,
    depth: 0.14,
    height: 0.30,
    defaultColor: '#C9A044',
    colorSwatches: ['#C9A044', '#8A672C', '#B8262A'],
    supportZones: [],
  },
  {
    kind: 'altar-incense-holder',
    name: 'Ống đựng nhang',
    category: 'decor',
    rooms: ['living', 'dining', 'studio'],
    price: 360,
    width: 0.12,
    depth: 0.12,
    height: 0.32,
    defaultColor: '#4A2618',
    colorSwatches: ['#4A2618', '#DCE6ED', '#B89042'],
    supportZones: [],
  },
  {
    kind: 'altar-vase-lotus',
    name: 'Lọ hoa sen',
    category: 'decor',
    rooms: ['living', 'dining', 'studio'],
    price: 520,
    width: 0.22,
    depth: 0.22,
    height: 0.42,
    defaultColor: '#E8F0F4',
    colorSwatches: ['#E8F0F4', '#7EA3A8', '#D8C89E'],
    supportZones: [],
  },
  {
    kind: 'altar-vase-chrysanthemum',
    name: 'Lọ hoa cúc',
    category: 'decor',
    rooms: ['living', 'dining', 'studio'],
    price: 480,
    width: 0.22,
    depth: 0.22,
    height: 0.40,
    defaultColor: '#E8F0F4',
    colorSwatches: ['#E8F0F4', '#7EA3A8', '#B89042'],
    supportZones: [],
  },
  {
    kind: 'altar-vase-marigold',
    name: 'Lọ hoa vạn thọ',
    category: 'decor',
    rooms: ['living', 'dining', 'studio'],
    price: 460,
    width: 0.22,
    depth: 0.22,
    height: 0.38,
    defaultColor: '#E8F0F4',
    colorSwatches: ['#E8F0F4', '#C47E52', '#7EA3A8'],
    supportZones: [],
  },

  // ---------------- APPROVED DECOR PACK A.1 / A.2 / A.3 ----------------
  {
    kind: 'nested-marble-table',
    name: 'Bàn trà tròn mặt đá đôi',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 1680,
    width: 0.96,
    depth: 0.68,
    height: 0.44,
    defaultColor: '#F2EFEA',
    colorSwatches: ['#F2EFEA', '#262A32', '#DDD2C2', '#C5DAD2'],
    supportZones: [
      { minX: -0.34, maxX: 0.14, minZ: -0.24, maxZ: 0.24, topY: 0.42, label: 'Mặt bàn đá lớn' },
      { minX: 0.12, maxX: 0.42, minZ: -0.10, maxZ: 0.26, topY: 0.32, label: 'Mặt bàn đá nhỏ' },
    ],
  },
  {
    kind: 'tree-bookshelf',
    name: 'Kệ sách hình cây',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 1560,
    width: 0.62,
    depth: 0.30,
    height: 1.56,
    defaultColor: '#A97442',
    colorSwatches: ['#A97442', '#5C3D28', '#EFE9DF', '#2E333C'],
    supportZones: [],
  },
  {
    kind: 'led-wine-cabinet',
    name: 'Tủ rượu kính LED',
    category: 'furniture',
    rooms: ['living', 'dining', 'studio'],
    price: 3450,
    width: 0.92,
    depth: 0.42,
    height: 1.78,
    defaultColor: '#2B2420',
    colorSwatches: ['#2B2420', '#5E3D28', '#1F242C', '#DFD6C7'],
    supportZones: [],
  },
  {
    kind: 'smart-shoe-cabinet',
    name: 'Tủ giày thông minh',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining'],
    price: 1480,
    width: 0.88,
    depth: 0.30,
    height: 1.04,
    defaultColor: '#EFECE6',
    colorSwatches: ['#EFECE6', '#B58352', '#2E333C', '#98B4A6'],
    supportZones: [
      { minX: -0.38, maxX: 0.38, minZ: -0.11, maxZ: 0.11, topY: 1.03, label: 'Mặt tủ giày' },
    ],
  },
  {
    kind: 'coat-rack-stand',
    name: 'Cây treo áo khoác gỗ',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 780,
    width: 0.46,
    depth: 0.46,
    height: 1.68,
    defaultColor: '#9B6B3E',
    colorSwatches: ['#9B6B3E', '#5E3D28', '#2A2E36', '#ECE6DB'],
    supportZones: [],
  },
  {
    kind: 'wood-room-divider',
    name: 'Bình phong lam sóng gỗ',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 1380,
    width: 1.18,
    depth: 0.28,
    height: 1.62,
    defaultColor: '#B58352',
    colorSwatches: ['#B58352', '#6E4A2E', '#DFC9A6', '#333842'],
    supportZones: [],
  },
  {
    kind: 'floor-lamp-fabric',
    name: 'Đèn cây đứng chao vải',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 960,
    width: 0.44,
    depth: 0.44,
    height: 1.54,
    defaultColor: '#F4EBDC',
    colorSwatches: ['#F4EBDC', '#F4C9D4', '#C5DCE8', '#D8C7A8'],
    supportZones: [],
  },
  {
    kind: 'robot-vacuum',
    name: 'Robot hút bụi tự động thông minh',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'dining', 'studio'],
    price: 3200,
    width: 0.42,
    depth: 0.48,
    height: 0.44,
    defaultColor: '#F4F6FA',
    colorSwatches: ['#F4F6FA', '#20242C', '#D8CFC4'],
    supportZones: [],
  },
  {
    kind: 'arched-led-mirror',
    name: 'Gương toàn thân vòm LED',
    category: 'furniture',
    rooms: ['bedroom', 'living', 'bathroom', 'studio'],
    price: 1620,
    width: 0.62,
    depth: 0.26,
    height: 1.68,
    defaultColor: '#D4AA52',
    colorSwatches: ['#D4AA52', '#23272F', '#EFEAE2', '#D99BA8'],
    supportZones: [],
  },
  {
    kind: 'a-frame-clothes-rack',
    name: 'Giá treo quần áo chữ A',
    category: 'furniture',
    rooms: ['bedroom', 'living', 'studio'],
    price: 1240,
    width: 0.96,
    depth: 0.46,
    height: 1.52,
    defaultColor: '#BC8C59',
    colorSwatches: ['#BC8C59', '#6E4B2E', '#2A2F38', '#EFEAE0'],
    supportZones: [],
  },
  {
    kind: 'aroma-diffuser',
    name: 'Máy khuếch tán tinh dầu',
    category: 'decor',
    rooms: ['bedroom', 'living', 'bathroom', 'studio'],
    price: 540,
    width: 0.16,
    depth: 0.16,
    height: 0.22,
    defaultColor: '#F4F0E8',
    colorSwatches: ['#F4F0E8', '#D9C2A8', '#B8D4C8', '#2C323B'],
    supportZones: [],
  },
  {
    kind: 'sunset-lamp',
    name: 'Đèn ngủ hoàng hôn',
    category: 'decor',
    rooms: ['bedroom', 'living', 'studio'],
    price: 490,
    width: 0.16,
    depth: 0.16,
    height: 0.28,
    defaultColor: '#FF6B35',
    colorSwatches: ['#FF6B35', '#FF4F8B', '#FFB640', '#8A6CFF'],
    supportZones: [],
  },
  {
    kind: 'plush-body-pillow',
    name: 'Gối ôm thú bông dài',
    category: 'decor',
    rooms: ['bedroom', 'living', 'studio'],
    price: 460,
    width: 0.46,
    depth: 0.20,
    height: 0.18,
    defaultColor: '#D69A64',
    colorSwatches: ['#D69A64', '#6E9CC4', '#F3D7DE', '#EAE3D6', '#888F99'],
    supportZones: [],
  },
  {
    kind: 'gaming-chair',
    name: 'Ghế công thái học gaming',
    category: 'furniture',
    rooms: ['bedroom', 'studio', 'living'],
    price: 2150,
    width: 0.62,
    depth: 0.62,
    height: 1.12,
    defaultColor: '#E54B5D',
    colorSwatches: ['#E54B5D', '#2E333C', '#46C792', '#B27DFF', '#F28FB0'],
    sittable: true,
    supportZones: [],
  },
  {
    kind: 'gaming-chair-blue',
    name: 'Ghế công thái học xanh',
    category: 'furniture',
    rooms: ['bedroom', 'studio', 'living'],
    price: 2180,
    width: 0.62,
    depth: 0.62,
    height: 1.12,
    defaultColor: '#3B82F6',
    colorSwatches: ['#3B82F6', '#0EA5E9', '#2563EB', '#38BDF8', '#1E3A8A', '#14B8A6'],
    sittable: true,
    supportZones: [],
  },
  {
    kind: 'wall-pegboard',
    name: 'Bảng pegboard treo tường',
    category: 'wall',
    placementType: 'wall',
    rooms: ['studio', 'bedroom', 'living'],
    price: 760,
    width: 0.88,
    depth: 0.14,
    height: 0.62,
    defaultColor: '#F2EFEA',
    colorSwatches: ['#F2EFEA', '#2B303A', '#C89F74', '#B9D6D0'],
    supportZones: [],
  },
  {
    kind: 'figure-display-cabinet',
    name: 'Tủ kính Figure LED cao cấp',
    category: 'furniture',
    rooms: ['studio', 'bedroom', 'living'],
    price: 3850,
    width: 0.96,
    depth: 0.42,
    height: 1.88,
    defaultColor: '#232730',
    colorSwatches: ['#232730', '#EDEAE4', '#6E4C32', '#3B4A5E'],
    supportZones: [],
  },
  {
    kind: 'bearbrick-display-cabinet',
    name: 'Tủ kính Bearbrick gallery LED',
    category: 'furniture',
    rooms: ['living', 'studio', 'bedroom'],
    price: 4280,
    width: 1.08,
    depth: 0.44,
    height: 1.92,
    defaultColor: '#1E222A',
    colorSwatches: ['#1E222A', '#E8E2D8', '#5E3E2A', '#2C394A'],
    supportZones: [],
  },
  {
    kind: 'art-easel-stand',
    name: 'Giá vẽ tranh gỗ 3 chân',
    category: 'furniture',
    rooms: ['studio', 'living', 'bedroom'],
    price: 1120,
    width: 0.62,
    depth: 0.56,
    height: 1.54,
    defaultColor: '#A97644',
    colorSwatches: ['#A97644', '#5E3E28', '#EFEAE0', '#2E333C'],
    supportZones: [],
  },
  {
    kind: 'desk-globe',
    name: 'Quả địa cầu để bàn',
    category: 'decor',
    rooms: ['studio', 'living', 'bedroom'],
    price: 590,
    width: 0.22,
    depth: 0.22,
    height: 0.34,
    defaultColor: '#3A79A8',
    colorSwatches: ['#3A79A8', '#D8C89E', '#2A4F6B', '#6A9B8E'],
    supportZones: [],
  },

  // ---------------- WALL & FLOOR PAINT BUCKETS ----------------
  {
    kind: 'paint-wall-floral-mint',
    name: 'Thùng sơn tường Hoa bạc hà',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 350,
    isPaintBucket: true,
    paintTarget: { kind: 'wallpaper', value: 'floral-mint' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#9ED6B5',
    colorSwatches: ['#9ED6B5'],
    supportZones: [],
  },
  {
    kind: 'paint-wall-cozy-duo',
    name: 'Thùng sơn tường Xanh bơ & Đất',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 350,
    isPaintBucket: true,
    paintTarget: { kind: 'wallpaper', value: 'cozy-duo' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#8AA76E',
    colorSwatches: ['#8AA76E'],
    supportZones: [],
  },
  {
    kind: 'paint-wall-warm-wood',
    name: 'Thùng sơn tường Gỗ cabin',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 350,
    isPaintBucket: true,
    paintTarget: { kind: 'wallpaper', value: 'warm-wood' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#A8784D',
    colorSwatches: ['#A8784D'],
    supportZones: [],
  },
  {
    kind: 'paint-wall-butter-check',
    name: 'Thùng sơn tường Kem bơ ấm',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 350,
    isPaintBucket: true,
    paintTarget: { kind: 'wallpaper', value: 'butter-check' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#EFE2BA',
    colorSwatches: ['#EFE2BA'],
    supportZones: [],
  },
  {
    kind: 'paint-wall-aqua-tile',
    name: 'Thùng sơn tường Gạch men xanh',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 350,
    isPaintBucket: true,
    paintTarget: { kind: 'wallpaper', value: 'aqua-tile' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#98D9DD',
    colorSwatches: ['#98D9DD'],
    supportZones: [],
  },
  {
    kind: 'paint-wall-snow-winter',
    name: 'Dán tường Tuyết rơi Giáng sinh',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 440,
    isPaintBucket: true,
    paintTarget: { kind: 'wallpaper', value: 'snow-winter' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#B8DCF7',
    colorSwatches: ['#B8DCF7'],
    supportZones: [],
  },
  {
    kind: 'paint-floor-dark-slate',
    name: 'Thùng sơn gạch Xám đậm',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 380,
    isPaintBucket: true,
    paintTarget: { kind: 'floor', value: 'dark-slate' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#48545A',
    colorSwatches: ['#48545A'],
    supportZones: [],
  },
  {
    kind: 'paint-floor-warm-terracotta',
    name: 'Thùng sơn gạch Đất nung',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 380,
    isPaintBucket: true,
    paintTarget: { kind: 'floor', value: 'warm-terracotta' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#8B543E',
    colorSwatches: ['#8B543E'],
    supportZones: [],
  },
  {
    kind: 'paint-floor-honey-plank',
    name: 'Thùng sơn sàn Gỗ mật ong',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 380,
    isPaintBucket: true,
    paintTarget: { kind: 'floor', value: 'honey-plank' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#B58352',
    colorSwatches: ['#B58352'],
    supportZones: [],
  },
  {
    kind: 'paint-floor-aqua-mosaic',
    name: 'Thùng sơn gạch Mosaic xanh',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 380,
    isPaintBucket: true,
    paintTarget: { kind: 'floor', value: 'aqua-mosaic' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#7BB6BE',
    colorSwatches: ['#7BB6BE'],
    supportZones: [],
  },
  {
    kind: 'paint-floor-snow-floor',
    name: 'Sàn tuyết trắng lấp lánh',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 460,
    isPaintBucket: true,
    paintTarget: { kind: 'floor', value: 'snow-floor' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#EAF4FE',
    colorSwatches: ['#EAF4FE'],
    supportZones: [],
  },
];

export function getCatalogItem(kind: FurnitureKind): FurnitureCatalogItem {
  return (
    MYSIMS_FURNITURE_CATALOG.find((item) => item.kind === kind) ||
    MYSIMS_FURNITURE_CATALOG[0]
  );
}

export function isSittableKind(kind: FurnitureKind): boolean {
  return Boolean(getCatalogItem(kind).sittable);
}

export function isLampKind(kind: FurnitureKind): boolean {
  return (
    kind === 'table-lamp' ||
    kind === 'wall-neon-heart' ||
    kind === 'neon-rope-sag' ||
    kind === 'neon-rope-straight' ||
    kind === 'led-wall-clock' ||
    kind === 'xmas-candy-lamp' ||
    kind === 'xmas-star-top' ||
    kind === 'xmas-fairy-lights' ||
    kind === 'xmas-snowflake-lights' ||
    kind === 'xmas-lamp-post' ||
    kind === 'altar-candle-pair' ||
    kind === 'led-wine-cabinet' ||
    kind === 'floor-lamp-fabric' ||
    kind === 'arched-led-mirror' ||
    kind === 'aroma-diffuser' ||
    kind === 'sunset-lamp' ||
    kind === 'figure-display-cabinet' ||
    kind === 'bearbrick-display-cabinet' ||
    kind === 'desk-globe'
  );
}

export function isFanKind(kind: FurnitureKind): boolean {
  return kind === 'fan-medium' || kind === 'fan-tall';
}

/**
 * Cozy starter layouts for all 4 rooms (Living, Bedroom, Dining/Kitchen, Bathroom).
 * Every wall & floor item is a movable PlacedItem!
 */
export const DEFAULT_ROOMS_STATE: Record<HouseRoomId, MySimsHouseState> = {
  living: {
    wallpaper: 'cozy-duo',
    floor: 'honey-plank',
    lampOn: true,
    items: [
      { uid: 'liv-rug', kind: 'cozy-rug', x: 0.08, y: 0, z: 0.22, rotY: 0, color: '#DE6932' },
      { uid: 'liv-sofa', kind: 'cozy-sofa', x: -1.48, y: 0, z: 0.14, rotY: Math.PI / 2, color: '#E18868' },
      { uid: 'liv-armchair', kind: 'cozy-armchair', x: -0.92, y: 0, z: 1.24, rotY: 2.35, color: '#70AC8A' },
      { uid: 'liv-table', kind: 'wood-table', x: 0.08, y: 0.022, z: 0.22, rotY: 0, color: '#A97843', supportUid: 'liv-rug' },
      { uid: 'liv-stool', kind: 'wood-stool', x: 0.56, y: 0.022, z: 0.78, rotY: 0, color: '#B8844A', supportUid: 'liv-rug' },
      { uid: 'liv-plant', kind: 'potted-monstera', x: -1.68, y: 0, z: -1.66, rotY: 0.2, color: '#E59066' },
      { uid: 'liv-octo', kind: 'octopus-stool', x: -0.95, y: 0, z: -1.62, rotY: 0.24, color: '#A67AC4' },
      { uid: 'liv-shelf', kind: 'plate-collection-cabinet', x: 1.32, y: 0, z: -1.72, rotY: 0, color: '#9E6E40' },
      { uid: 'liv-fire', kind: 'fireplace-cozy', x: 1.56, y: 0, z: -0.78, rotY: -Math.PI / 2, color: '#8D5E38' },
      { uid: 'liv-tv', kind: 'cozy-tv', x: 1.56, y: 0, z: 0.42, rotY: -Math.PI / 2, color: '#6C513B' },
      { uid: 'liv-vanity', kind: 'vanity-mirror', x: 0.12, y: 0, z: -1.70, rotY: 0, color: '#3A2319' },
      // Movable wall items
      { uid: 'liv-win', kind: 'sunny-window', x: -1.15, y: 0.90, z: -ROOM_HALF_SIZES.living, rotY: 0, color: '#EAE5F1' },
      { uid: 'liv-pic', kind: 'wall-painting', x: -ROOM_HALF_SIZES.living, y: 1.36, z: -0.35, rotY: Math.PI / 2, color: '#6E4C31' },
      { uid: 'liv-clk', kind: 'wall-clock', x: -ROOM_HALF_SIZES.living, y: 1.62, z: 0.55, rotY: Math.PI / 2, color: '#6E4C31' },
      { uid: 'liv-wplant', kind: 'wall-plant-hanging', x: -ROOM_HALF_SIZES.living, y: 1.46, z: 1.32, rotY: Math.PI / 2, color: '#D98664' },
      { uid: 'liv-wshelf', kind: 'wall-shelf', x: 1.32, y: 1.46, z: -ROOM_HALF_SIZES.living, rotY: 0, color: '#A87642' },
      // Stacked decor
      { uid: 'liv-flw', kind: 'flower-pot', x: -0.95, y: 0.34, z: -1.62, rotY: 0.1, color: '#EB809E', supportUid: 'liv-octo' },
      { uid: 'liv-lamp', kind: 'table-lamp', x: -0.22, y: 0.502, z: 0.12, rotY: 0, color: '#F6CF6B', supportUid: 'liv-table' },
      { uid: 'liv-console', kind: 'console-gamepad', x: 0.04, y: 0.502, z: 0.36, rotY: 0.1, color: '#4E8CD4', supportUid: 'liv-table' },
      { uid: 'liv-books', kind: 'stack-books', x: 0.32, y: 0.502, z: 0.16, rotY: -0.2, color: '#69A8D6', supportUid: 'liv-table' },
      { uid: 'liv-mug', kind: 'tea-mug', x: 0.32, y: 0.632, z: 0.16, rotY: 0.4, color: '#F38CA4', supportUid: 'liv-books' },
      { uid: 'liv-drop', kind: 'teardrop-figurine', x: 0.24, y: 1.36, z: -1.78, rotY: 0.1, color: '#7898D0', supportUid: 'liv-vanity' },
      { uid: 'liv-fish', kind: 'fish-figurine', x: 0.44, y: 1.36, z: -1.78, rotY: -0.15, color: '#E5974E', supportUid: 'liv-vanity' },
      { uid: 'liv-vase', kind: 'vase-tulip', x: 1.24, y: 1.64, z: -ROOM_HALF_SIZES.living + 0.11, rotY: 0, color: '#7691D1', supportUid: 'liv-wshelf' },
      { uid: 'liv-lamp2', kind: 'table-lamp', x: 1.15, y: 0.92, z: -1.72, rotY: 0, color: '#F098AE', supportUid: 'liv-shelf' },
    ],
  },

  bedroom: {
    wallpaper: 'butter-check',
    floor: 'honey-plank',
    lampOn: true,
    items: [
      { uid: 'bed-rug', kind: 'cozy-rug', x: 0.06, y: 0, z: 0.24, rotY: 0, color: '#D87298' },
      { uid: 'bed-bed', kind: 'cozy-bed', x: -1.25, y: 0, z: -1.12, rotY: 0, color: '#E288A1' },
      { uid: 'bed-night', kind: 'nightstand', x: -0.34, y: 0, z: -1.66, rotY: 0, color: '#9E6E40' },
      { uid: 'bed-closet', kind: 'wardrobe-closet', x: 1.38, y: 0, z: -1.68, rotY: 0, color: '#8D5E38' },
      { uid: 'bed-desk', kind: 'computer-desk', x: 1.48, y: 0, z: 0.36, rotY: -Math.PI / 2, color: '#B58352' },
      { uid: 'bed-chair', kind: 'dining-chair', x: 0.92, y: 0, z: 0.36, rotY: Math.PI / 2, color: '#B58149' },
      { uid: 'bed-sofa', kind: 'cozy-sofa', x: -1.56, y: 0, z: 0.72, rotY: Math.PI / 2, color: '#70AC8A' },
      { uid: 'bed-guitar', kind: 'guitar-stand', x: 0.34, y: 0, z: 1.48, rotY: -0.35, color: '#D68E49' },
      { uid: 'bed-octo', kind: 'octopus-stool', x: 0.02, y: 0.022, z: 0.14, rotY: 0.2, color: '#A67AC4', supportUid: 'bed-rug' },
      // Movable wall items
      { uid: 'bed-win', kind: 'sunny-window', x: 0.48, y: 0.96, z: -ROOM_HALF_SIZES.bedroom, rotY: 0, color: '#EAE5F1' },
      { uid: 'bed-pic', kind: 'wall-painting', x: -ROOM_HALF_SIZES.bedroom, y: 1.38, z: -0.95, rotY: Math.PI / 2, color: '#6E4C31' },
      { uid: 'bed-heart', kind: 'wall-neon-heart', x: 1.38, y: 1.56, z: -ROOM_HALF_SIZES.bedroom, rotY: 0, color: '#FF7FA8' },
      { uid: 'bed-clk', kind: 'wall-clock', x: -ROOM_HALF_SIZES.bedroom, y: 1.56, z: 0.72, rotY: Math.PI / 2, color: '#E598AC' },
      { uid: 'bed-wshelf', kind: 'wall-shelf', x: -0.32, y: 1.38, z: -ROOM_HALF_SIZES.bedroom, rotY: 0, color: '#A87642' },
      // Stacked decor
      { uid: 'bed-bear', kind: 'plushie-bear', x: -0.58, y: 0.022, z: -0.22, rotY: 0.35, color: '#C98F5B', supportUid: 'bed-rug' },
      { uid: 'bed-pc', kind: 'desktop-pc', x: 1.50, y: 0.52, z: 0.36, rotY: -Math.PI / 2, color: '#4B5566', supportUid: 'bed-desk' },
      { uid: 'bed-lamp', kind: 'table-lamp', x: -0.34, y: 0.46, z: -1.66, rotY: 0, color: '#F6CF6B', supportUid: 'bed-night' },
      { uid: 'bed-flw', kind: 'flower-pot', x: 0.02, y: 0.362, z: 0.14, rotY: 0, color: '#EB809E', supportUid: 'bed-octo' },
      { uid: 'bed-vase', kind: 'vase-tulip', x: 1.36, y: 1.36, z: -1.68, rotY: 0, color: '#E27E98', supportUid: 'bed-closet' },
      { uid: 'bed-drop', kind: 'teardrop-figurine', x: -0.45, y: 1.56, z: -ROOM_HALF_SIZES.bedroom + 0.11, rotY: 0, color: '#7898D0', supportUid: 'bed-wshelf' },
      { uid: 'bed-fish', kind: 'fish-figurine', x: -0.18, y: 1.56, z: -ROOM_HALF_SIZES.bedroom + 0.11, rotY: 0, color: '#E5974E', supportUid: 'bed-wshelf' },
    ],
  },

  dining: {
    wallpaper: 'floral-mint',
    floor: 'dark-slate',
    lampOn: true,
    items: [
      // Clean L-shaped Kitchen Zone (Left Wall + Back Wall) & Dining Nook
      { uid: 'din-fridge', kind: 'fridge-floral', x: -1.70, y: 0, z: -1.64, rotY: Math.PI / 2, color: '#23272F' },
      { uid: 'din-stove', kind: 'stove-retro', x: -1.70, y: 0, z: -0.96, rotY: Math.PI / 2, color: '#7682A6' },
      { uid: 'din-cnt', kind: 'kitchen-counter', x: -1.70, y: 0, z: 0.04, rotY: Math.PI / 2, color: '#75B78E' },
      { uid: 'din-cnt2', kind: 'kitchen-counter', x: -0.66, y: 0, z: -1.72, rotY: 0, color: '#75B78E' },
      { uid: 'din-shelf', kind: 'cup-collection-cabinet', x: 1.44, y: 0, z: -1.74, rotY: 0, color: '#9E6E40' },
      // Cozy Dining Rug + Table + Sittable Chairs
      { uid: 'din-rug', kind: 'cozy-rug', x: 0.36, y: 0, z: 0.38, rotY: 0, color: '#649F6E' },
      { uid: 'din-table', kind: 'wood-table', x: 0.36, y: 0.022, z: 0.38, rotY: 0, color: '#A97843', supportUid: 'din-rug' },
      { uid: 'din-ch1', kind: 'dining-chair', x: 0.36, y: 0.022, z: -0.16, rotY: 0, color: '#B58149', supportUid: 'din-rug' },
      { uid: 'din-ch2', kind: 'dining-chair', x: 1.00, y: 0.022, z: 0.38, rotY: -Math.PI / 2, color: '#B58149', supportUid: 'din-rug' },
      { uid: 'din-stool', kind: 'wood-stool', x: 0.36, y: 0.022, z: 0.92, rotY: 0, color: '#B8844A', supportUid: 'din-rug' },
      // Freely Movable Kitchen Wall Racks, Hood, Spice Shelf, Upper Cabinet, Window & Clock
      { uid: 'din-hood', kind: 'wall-kitchen-hood', x: -ROOM_HALF_SIZE, y: 1.48, z: -0.96, rotY: Math.PI / 2, color: '#C5CFD8' },
      { uid: 'din-utensil', kind: 'kitchen-utensil-rack', x: -ROOM_HALF_SIZE, y: 1.02, z: -0.96, rotY: Math.PI / 2, color: '#A87642' },
      { uid: 'din-ucab', kind: 'upper-cabinet', x: -ROOM_HALF_SIZE, y: 1.38, z: 0.04, rotY: Math.PI / 2, color: '#74B88E' },
      { uid: 'din-wshelf', kind: 'wall-spice-rack', x: -0.66, y: 1.34, z: -ROOM_HALF_SIZE, rotY: 0, color: '#A87642' },
      { uid: 'din-win', kind: 'sunny-window', x: 0.50, y: 0.96, z: -ROOM_HALF_SIZE, rotY: 0, color: '#EAE5F1' },
      { uid: 'din-clk', kind: 'wall-clock', x: -ROOM_HALF_SIZE, y: 1.56, z: 1.08, rotY: Math.PI / 2, color: '#6E4C31' },
      // Stacked Pots, Pans, Appliances, Spices, Fruit & Bouquets
      { uid: 'din-pot', kind: 'soup-pot', x: -1.60, y: 0.56, z: -0.82, rotY: 0.2, color: '#E86E5C', supportUid: 'din-stove' },
      { uid: 'din-pan', kind: 'frying-pan', x: -1.58, y: 0.56, z: -1.11, rotY: 0.35, color: '#3E4652', supportUid: 'din-stove' },
      { uid: 'din-crock', kind: 'utensil-crock', x: -1.66, y: 0.54, z: -0.34, rotY: 0.1, color: '#75B78E', supportUid: 'din-cnt' },
      { uid: 'din-toast', kind: 'toaster-retro', x: -1.64, y: 0.54, z: 0.02, rotY: Math.PI / 2, color: '#76C1CF', supportUid: 'din-cnt' },
      { uid: 'din-brd', kind: 'cutting-board', x: -1.64, y: 0.54, z: 0.36, rotY: Math.PI / 2, color: '#D6A86E', supportUid: 'din-cnt' },
      { uid: 'din-spc', kind: 'spice-bottles', x: -1.04, y: 0.54, z: -1.74, rotY: 0, color: '#5BA9DA', supportUid: 'din-cnt2' },
      { uid: 'din-espresso', kind: 'espresso-maker', x: -0.32, y: 0.54, z: -1.68, rotY: 0, color: '#E0686E', supportUid: 'din-cnt2' },
      { uid: 'din-cake', kind: 'banana-cake', x: -0.68, y: 0.54, z: -1.64, rotY: 0.2, color: '#ECC740', supportUid: 'din-cnt2' },
      { uid: 'din-vase', kind: 'vase-tulip', x: -1.68, y: 1.24, z: -1.64, rotY: 0.15, color: '#7691D1', supportUid: 'din-fridge' },
      { uid: 'din-plt1', kind: 'dinner-plates', x: 0.10, y: 0.502, z: 0.24, rotY: 0.1, color: '#6EB5CE', supportUid: 'din-table' },
      { uid: 'din-plt2', kind: 'dinner-plates', x: 0.62, y: 0.502, z: 0.44, rotY: -0.2, color: '#E88DA4', supportUid: 'din-table' },
      { uid: 'din-fruit', kind: 'fruit-bowl', x: 0.34, y: 0.502, z: 0.42, rotY: 0.2, color: '#F3ECD8', supportUid: 'din-table' },
      { uid: 'din-lamp', kind: 'table-lamp', x: 0.56, y: 0.502, z: 0.16, rotY: 0, color: '#F6CF6B', supportUid: 'din-table' },
      { uid: 'din-flw', kind: 'flower-pot', x: 1.32, y: 0.92, z: -1.74, rotY: 0, color: '#EB809E', supportUid: 'din-shelf' },
      { uid: 'din-dutch', kind: 'dutch-oven', x: 1.62, y: 0.92, z: -1.74, rotY: -0.2, color: '#F0AF52', supportUid: 'din-shelf' },
    ],
  },

  bathroom: {
    wallpaper: 'aqua-tile',
    floor: 'aqua-mosaic',
    lampOn: true,
    items: [
      { uid: 'bth-rug', kind: 'cozy-rug', x: 0.06, y: 0, z: 0.38, rotY: 0, color: '#67A5CF' },
      { uid: 'bth-tub', kind: 'cozy-bathtub', x: -1.56, y: 0, z: -0.96, rotY: Math.PI / 2, color: '#F3F6FA' },
      { uid: 'bth-toilet', kind: 'toilet-cute', x: -1.66, y: 0, z: 0.42, rotY: Math.PI / 2, color: '#F4F7FA' },
      { uid: 'bth-vanity', kind: 'vanity-mirror', x: -0.10, y: 0, z: -1.70, rotY: 0, color: '#3A2319' },
      { uid: 'bth-shower', kind: 'glass-shower', x: 1.48, y: 0, z: -1.48, rotY: 0, color: '#88CBD8' },
      { uid: 'bth-washer', kind: 'washing-machine', x: 1.66, y: 0, z: -0.36, rotY: -Math.PI / 2, color: '#F3F5F8' },
      { uid: 'bth-octo', kind: 'octopus-stool', x: -0.96, y: 0, z: -1.66, rotY: 0.25, color: '#A67AC4' },
      { uid: 'bth-basket', kind: 'laundry-basket', x: 1.68, y: 0, z: 0.26, rotY: -0.2, color: '#C9965B' },
      { uid: 'bth-tower', kind: 'bathroom-shelf-tower', x: 1.66, y: 0, z: 1.24, rotY: -Math.PI / 2, color: '#F3ECD8' },
      // Movable wall items
      { uid: 'bth-win', kind: 'sunny-window', x: 0.72, y: 1.00, z: -ROOM_HALF_SIZE, rotY: 0, color: '#EAE5F1' },
      { uid: 'bth-towel', kind: 'towel-rack', x: -ROOM_HALF_SIZE, y: 1.18, z: 0.42, rotY: Math.PI / 2, color: '#6EB5CE' },
      { uid: 'bth-wplant', kind: 'wall-plant-hanging', x: -ROOM_HALF_SIZE, y: 1.46, z: 1.26, rotY: Math.PI / 2, color: '#D98664' },
      { uid: 'bth-mir', kind: 'bath-mirror-wall', x: -ROOM_HALF_SIZE, y: 1.05, z: -0.86, rotY: Math.PI / 2, color: '#8B5E3C' },
      // Stacked bath items
      { uid: 'bth-cad', kind: 'bath-caddy', x: 0.14, y: 0.50, z: -1.60, rotY: 0.1, color: '#76C1CF', supportUid: 'bth-vanity' },
      { uid: 'bth-bot', kind: 'spice-bottles', x: 0.16, y: 0.86, z: -1.79, rotY: 0, color: '#E47E9E', supportUid: 'bth-vanity' },
      { uid: 'bth-drop', kind: 'teardrop-figurine', x: 0.06, y: 1.36, z: -1.78, rotY: 0.1, color: '#7898D0', supportUid: 'bth-vanity' },
      { uid: 'bth-fish', kind: 'fish-figurine', x: 0.28, y: 1.36, z: -1.78, rotY: -0.15, color: '#E5974E', supportUid: 'bth-vanity' },
      { uid: 'bth-flw', kind: 'flower-pot', x: -0.96, y: 0.34, z: -1.66, rotY: 0.15, color: '#EB809E', supportUid: 'bth-octo' },
      { uid: 'bth-lamp', kind: 'table-lamp', x: 1.66, y: 1.22, z: 1.24, rotY: 0, color: '#90D0B0', supportUid: 'bth-tower' },
    ],
  },

  studio: {
    wallpaper: 'warm-wood',
    floor: 'warm-terracotta',
    lampOn: true,
    items: [
      { uid: 'std-rug', kind: 'cozy-rug', x: 0.04, y: 0, z: 0.24, rotY: 0, color: '#9D7CE0' },
      { uid: 'std-piano', kind: 'upright-piano', x: -1.36, y: 0, z: -1.68, rotY: 0, color: '#5B3926' },
      { uid: 'std-stool', kind: 'wood-stool', x: -1.36, y: 0, z: -1.04, rotY: 0, color: '#B8844A' },
      { uid: 'std-cbar', kind: 'coffee-bar', x: 0.12, y: 0, z: -1.70, rotY: 0, color: '#75B78E' },
      { uid: 'std-books', kind: 'tall-bookshelf', x: 1.44, y: 0, z: -1.72, rotY: 0, color: '#9A6B3F' },
      { uid: 'std-arm', kind: 'cozy-armchair', x: -1.48, y: 0, z: 0.56, rotY: Math.PI / 2, color: '#6FA6CC' },
      { uid: 'std-table', kind: 'wood-table', x: 0.04, y: 0.022, z: 0.24, rotY: 0, color: '#D8B37B', supportUid: 'std-rug' },
      { uid: 'std-desk', kind: 'computer-desk', x: 1.54, y: 0, z: 0.36, rotY: -Math.PI / 2, color: '#B58352' },
      { uid: 'std-chair', kind: 'dining-chair', x: 0.96, y: 0, z: 0.36, rotY: Math.PI / 2, color: '#75B58E' },
      { uid: 'std-guitar', kind: 'guitar-stand', x: -1.48, y: 0, z: 1.44, rotY: 0.55, color: '#D68E49' },
      { uid: 'std-monstera', kind: 'potted-monstera', x: 1.64, y: 0, z: 1.48, rotY: -0.35, color: '#70AC8A' },
      // Movable wall items
      { uid: 'std-win', kind: 'sunny-window', x: 0.12, y: 0.96, z: -ROOM_HALF_SIZE, rotY: 0, color: '#A87642' },
      { uid: 'std-heart', kind: 'wall-neon-heart', x: -1.36, y: 1.38, z: -ROOM_HALF_SIZE, rotY: 0, color: '#FF7FA8' },
      { uid: 'std-pic', kind: 'wall-painting', x: -ROOM_HALF_SIZE, y: 1.38, z: -0.58, rotY: Math.PI / 2, color: '#6E4C31' },
      { uid: 'std-wplant', kind: 'wall-plant-hanging', x: -ROOM_HALF_SIZE, y: 1.42, z: 0.56, rotY: Math.PI / 2, color: '#D98664' },
      { uid: 'std-clk', kind: 'wall-clock', x: -ROOM_HALF_SIZE, y: 1.62, z: 1.36, rotY: Math.PI / 2, color: '#6E4C31' },
      // Stacked decor
      { uid: 'std-esp', kind: 'espresso-maker', x: -0.06, y: 0.58, z: -1.68, rotY: 0, color: '#E0686E', supportUid: 'std-cbar' },
      { uid: 'std-cake', kind: 'banana-cake', x: 0.34, y: 0.58, z: -1.68, rotY: 0.2, color: '#ECC740', supportUid: 'std-cbar' },
      { uid: 'std-pc', kind: 'desktop-pc', x: 1.56, y: 0.52, z: 0.36, rotY: -Math.PI / 2, color: '#4B5566', supportUid: 'std-desk' },
      { uid: 'std-mug', kind: 'tea-mug', x: -0.18, y: 0.502, z: 0.18, rotY: 0.2, color: '#74C0E0', supportUid: 'std-table' },
      { uid: 'std-stkbk', kind: 'stack-books', x: 0.24, y: 0.502, z: 0.22, rotY: -0.15, color: '#DC6E7D', supportUid: 'std-table' },
      { uid: 'std-bear', kind: 'plushie-bear', x: -1.36, y: 0.94, z: -1.78, rotY: 0.15, color: '#C98F5B', supportUid: 'std-piano' },
      { uid: 'std-lamp', kind: 'table-lamp', x: 1.44, y: 1.38, z: -1.72, rotY: 0, color: '#96C5E8', supportUid: 'std-books' },
    ],
  },
};
