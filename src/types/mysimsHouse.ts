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
  // Wall-Mounted Furniture (freely movable on Back & Left walls)
  | 'sunny-window'
  | 'wall-curtain'
  | 'wall-painting'
  | 'wall-clock'
  | 'wall-plant-hanging'
  | 'wall-neon-heart'
  | 'wall-kitchen-hood'
  | 'upper-cabinet'
  | 'wall-shelf'
  | 'kitchen-utensil-rack'
  | 'wall-spice-rack'
  | 'bath-mirror-wall'
  | 'towel-rack'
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
  // Wall & Floor Paint Buckets (visible & prominent in Build Mode, hidden in Play Mode)
  | 'paint-wall-floral-mint'
  | 'paint-wall-cozy-duo'
  | 'paint-wall-warm-wood'
  | 'paint-wall-butter-check'
  | 'paint-wall-aqua-tile'
  | 'paint-floor-dark-slate'
  | 'paint-floor-warm-terracotta'
  | 'paint-floor-honey-plank'
  | 'paint-floor-aqua-mosaic';

export type RoomWallpaper = 'floral-mint' | 'cozy-duo' | 'warm-wood' | 'butter-check' | 'aqua-tile';
export type RoomFloor = 'dark-slate' | 'warm-terracotta' | 'honey-plank' | 'aqua-mosaic';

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

export const ROOM_OPTIONS: Array<{
  id: HouseRoomId;
  shortLabel: string;
  label: string;
  simSpawn: [number, number];
}> = [
  { id: 'living', shortLabel: 'P1', label: 'P1 • Phòng khách', simSpawn: [0.35, 1.25] },
  { id: 'bedroom', shortLabel: 'P2', label: 'P2 • Phòng ngủ', simSpawn: [0.65, 1.15] },
  { id: 'dining', shortLabel: 'P3', label: 'P3 • Phòng ăn & Bếp', simSpawn: [-0.35, 1.25] },
  { id: 'bathroom', shortLabel: 'P4', label: 'P4 • Phòng tắm', simSpawn: [0.30, 1.22] },
  { id: 'studio', shortLabel: 'P5', label: 'P5 • Phòng Giải Trí & Thư Giãn', simSpawn: [0.35, 1.25] },
];

export const WALLPAPER_OPTIONS: Array<{ id: RoomWallpaper; label: string; preview: string }> = [
  { id: 'floral-mint', label: 'Hoa hồng bạc hà', preview: '#DCEEE2' },
  { id: 'cozy-duo', label: 'Xanh bơ & Đất ấm', preview: '#8AA76E' },
  { id: 'warm-wood', label: 'Gỗ ấm cabin', preview: '#A8784D' },
  { id: 'butter-check', label: 'Kem bơ ấm áp', preview: '#EFE2BA' },
  { id: 'aqua-tile', label: 'Gạch men xanh mát', preview: '#B8E0E3' },
];

export const FLOOR_OPTIONS: Array<{ id: RoomFloor; label: string; preview: string }> = [
  { id: 'dark-slate', label: 'Gạch xám đậm', preview: '#48545A' },
  { id: 'warm-terracotta', label: 'Đất nung ấm', preview: '#7D4B37' },
  { id: 'honey-plank', label: 'Gỗ mật ong', preview: '#B58352' },
  { id: 'aqua-mosaic', label: 'Gạch mosaic phòng tắm', preview: '#7BB6BE' },
];

export const MYSIMS_FURNITURE_CATALOG: FurnitureCatalogItem[] = [
  // ---------------- FLOOR FURNITURE ----------------
  {
    kind: 'cozy-sofa',
    name: 'Ghế sofa nệm ấm',
    category: 'furniture',
    rooms: ['living', 'bedroom', 'studio'],
    price: 180,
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
    price: 140,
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
    price: 220,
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
    price: 95,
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
    price: 200,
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
    price: 165,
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
    price: 175,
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
    name: 'Tủ lạnh hoa hồng',
    category: 'furniture',
    rooms: ['dining'],
    price: 210,
    width: 0.60,
    depth: 0.56,
    height: 1.24,
    defaultColor: '#DF77B8',
    colorSwatches: ['#DF77B8', '#75B78E', '#74BEE6', '#E9C45C', '#F2EDE2'],
    supportZones: [
      { minX: -0.26, maxX: 0.26, minZ: -0.22, maxZ: 0.22, topY: 1.24, label: 'Nóc tủ lạnh' },
    ],
  },
  {
    kind: 'cup-collection-cabinet',
    name: 'Tủ sưu tập cốc',
    category: 'furniture',
    rooms: ['dining', 'living'],
    price: 170,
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
    price: 185,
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
    price: 240,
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
    price: 220,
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
    price: 190,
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
    price: 230,
    width: 1.32,
    depth: 0.68,
    height: 0.50,
    defaultColor: '#F3F6FA',
    colorSwatches: ['#F3F6FA', '#BCE6EA', '#F6D8E4', '#E6E1C8'],
    supportZones: [
      { minX: 0.36, maxX: 0.62, minZ: -0.28, maxZ: 0.28, topY: 0.46, label: 'Thành bồn tắm' },
    ],
  },
  {
    kind: 'glass-shower',
    name: 'Phòng tắm đứng kính',
    category: 'furniture',
    rooms: ['bathroom'],
    price: 260,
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
    price: 120,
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
    price: 75,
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
    price: 125,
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
    price: 85,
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
    price: 95,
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
    price: 65,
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
    price: 80,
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
    price: 135,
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
    price: 195,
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
    price: 165,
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
    price: 275,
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
    price: 320,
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
    price: 185,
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
    price: 175,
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
    price: 130,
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
    price: 110,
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
    price: 75,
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
    price: 90,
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
    price: 135,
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
    price: 70,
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
    price: 95,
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
    price: 55,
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
    price: 65,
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
    price: 60,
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
    price: 85,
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
    price: 65,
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
    price: 90,
    width: 0.38,
    depth: 0.08,
    height: 0.36,
    defaultColor: '#FF7FA8',
    colorSwatches: ['#FF7FA8', '#FFD45E', '#6AD6F4', '#A688F0'],
    supportZones: [],
  },
  {
    kind: 'wall-kitchen-hood',
    name: 'Máy hút mùi nhà bếp',
    category: 'wall',
    placementType: 'wall',
    rooms: ['dining'],
    price: 120,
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
    price: 55,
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
    price: 50,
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
    price: 55,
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
    price: 65,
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
    price: 40,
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
    price: 60,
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
    price: 45,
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
    price: 40,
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
    price: 50,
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
    price: 45,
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
    price: 45,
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
    price: 55,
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
    price: 50,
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
    price: 50,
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
    price: 60,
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
    price: 45,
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
    price: 30,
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
    price: 35,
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
    price: 45,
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
    price: 75,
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
    price: 55,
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
    price: 45,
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
    price: 95,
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
    price: 60,
    width: 0.24,
    depth: 0.16,
    height: 0.16,
    defaultColor: '#76C1CF',
    colorSwatches: ['#76C1CF', '#F098AE', '#F2C652', '#82C292', '#F3ECD8'],
    supportZones: [],
  },
  {
    kind: 'desktop-pc',
    name: 'Máy tính để bàn MySims',
    category: 'decor',
    rooms: ['bedroom', 'living', 'studio'],
    price: 160,
    width: 0.44,
    depth: 0.30,
    height: 0.34,
    defaultColor: '#4B5566',
    colorSwatches: ['#4B5566', '#F3ECD8', '#E595AD', '#75B78E'],
    supportZones: [],
  },
  {
    kind: 'console-gamepad',
    name: 'Máy chơi game & Tay cầm',
    category: 'decor',
    rooms: ['living', 'bedroom', 'studio'],
    price: 120,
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
    price: 115,
    width: 0.34,
    depth: 0.28,
    height: 0.72,
    defaultColor: '#D68E49',
    colorSwatches: ['#D68E49', '#8A482B', '#6FAAD1', '#E47E96'],
    supportZones: [],
  },

  // ---------------- WALL & FLOOR PAINT BUCKETS ----------------
  {
    kind: 'paint-wall-floral-mint',
    name: 'Thùng sơn tường Hoa bạc hà',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 60,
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
    price: 60,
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
    price: 60,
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
    price: 60,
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
    price: 60,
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
    kind: 'paint-floor-dark-slate',
    name: 'Thùng sơn gạch Xám đậm',
    category: 'paint',
    rooms: ['living', 'bedroom', 'dining', 'bathroom', 'studio'],
    price: 65,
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
    price: 65,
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
    price: 65,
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
    price: 65,
    isPaintBucket: true,
    paintTarget: { kind: 'floor', value: 'aqua-mosaic' },
    width: 0.24,
    depth: 0.24,
    height: 0.26,
    defaultColor: '#7BB6BE',
    colorSwatches: ['#7BB6BE'],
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
  return kind === 'table-lamp' || kind === 'wall-neon-heart';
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
      { uid: 'liv-win', kind: 'sunny-window', x: -1.15, y: 0.90, z: -ROOM_HALF_SIZE, rotY: 0, color: '#EAE5F1' },
      { uid: 'liv-pic', kind: 'wall-painting', x: -ROOM_HALF_SIZE, y: 1.36, z: -0.35, rotY: Math.PI / 2, color: '#6E4C31' },
      { uid: 'liv-clk', kind: 'wall-clock', x: -ROOM_HALF_SIZE, y: 1.62, z: 0.55, rotY: Math.PI / 2, color: '#6E4C31' },
      { uid: 'liv-wplant', kind: 'wall-plant-hanging', x: -ROOM_HALF_SIZE, y: 1.46, z: 1.32, rotY: Math.PI / 2, color: '#D98664' },
      { uid: 'liv-wshelf', kind: 'wall-shelf', x: 1.32, y: 1.46, z: -ROOM_HALF_SIZE, rotY: 0, color: '#A87642' },
      // Stacked decor
      { uid: 'liv-flw', kind: 'flower-pot', x: -0.95, y: 0.34, z: -1.62, rotY: 0.1, color: '#EB809E', supportUid: 'liv-octo' },
      { uid: 'liv-lamp', kind: 'table-lamp', x: -0.22, y: 0.502, z: 0.12, rotY: 0, color: '#F6CF6B', supportUid: 'liv-table' },
      { uid: 'liv-console', kind: 'console-gamepad', x: 0.04, y: 0.502, z: 0.36, rotY: 0.1, color: '#4E8CD4', supportUid: 'liv-table' },
      { uid: 'liv-books', kind: 'stack-books', x: 0.32, y: 0.502, z: 0.16, rotY: -0.2, color: '#69A8D6', supportUid: 'liv-table' },
      { uid: 'liv-mug', kind: 'tea-mug', x: 0.32, y: 0.632, z: 0.16, rotY: 0.4, color: '#F38CA4', supportUid: 'liv-books' },
      { uid: 'liv-drop', kind: 'teardrop-figurine', x: 0.24, y: 1.36, z: -1.78, rotY: 0.1, color: '#7898D0', supportUid: 'liv-vanity' },
      { uid: 'liv-fish', kind: 'fish-figurine', x: 0.44, y: 1.36, z: -1.78, rotY: -0.15, color: '#E5974E', supportUid: 'liv-vanity' },
      { uid: 'liv-vase', kind: 'vase-tulip', x: 1.24, y: 1.64, z: -1.94, rotY: 0, color: '#7691D1', supportUid: 'liv-wshelf' },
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
      { uid: 'bed-win', kind: 'sunny-window', x: 0.48, y: 0.96, z: -ROOM_HALF_SIZE, rotY: 0, color: '#EAE5F1' },
      { uid: 'bed-pic', kind: 'wall-painting', x: -ROOM_HALF_SIZE, y: 1.38, z: -0.95, rotY: Math.PI / 2, color: '#6E4C31' },
      { uid: 'bed-heart', kind: 'wall-neon-heart', x: 1.38, y: 1.56, z: -ROOM_HALF_SIZE, rotY: 0, color: '#FF7FA8' },
      { uid: 'bed-clk', kind: 'wall-clock', x: -ROOM_HALF_SIZE, y: 1.56, z: 0.72, rotY: Math.PI / 2, color: '#E598AC' },
      { uid: 'bed-wshelf', kind: 'wall-shelf', x: -0.32, y: 1.38, z: -ROOM_HALF_SIZE, rotY: 0, color: '#A87642' },
      // Stacked decor
      { uid: 'bed-bear', kind: 'plushie-bear', x: -0.58, y: 0.022, z: -0.22, rotY: 0.35, color: '#C98F5B', supportUid: 'bed-rug' },
      { uid: 'bed-pc', kind: 'desktop-pc', x: 1.50, y: 0.52, z: 0.36, rotY: -Math.PI / 2, color: '#4B5566', supportUid: 'bed-desk' },
      { uid: 'bed-lamp', kind: 'table-lamp', x: -0.34, y: 0.46, z: -1.66, rotY: 0, color: '#F6CF6B', supportUid: 'bed-night' },
      { uid: 'bed-flw', kind: 'flower-pot', x: 0.02, y: 0.362, z: 0.14, rotY: 0, color: '#EB809E', supportUid: 'bed-octo' },
      { uid: 'bed-vase', kind: 'vase-tulip', x: 1.36, y: 1.36, z: -1.68, rotY: 0, color: '#E27E98', supportUid: 'bed-closet' },
      { uid: 'bed-drop', kind: 'teardrop-figurine', x: -0.45, y: 1.56, z: -1.94, rotY: 0, color: '#7898D0', supportUid: 'bed-wshelf' },
      { uid: 'bed-fish', kind: 'fish-figurine', x: -0.18, y: 1.56, z: -1.94, rotY: 0, color: '#E5974E', supportUid: 'bed-wshelf' },
    ],
  },

  dining: {
    wallpaper: 'floral-mint',
    floor: 'dark-slate',
    lampOn: true,
    items: [
      // Clean L-shaped Kitchen Zone (Left Wall + Back Wall) & Dining Nook
      { uid: 'din-fridge', kind: 'fridge-floral', x: -1.70, y: 0, z: -1.64, rotY: Math.PI / 2, color: '#DF77B8' },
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
      { uid: 'bth-tub', kind: 'cozy-bathtub', x: -1.56, y: 0, z: -0.86, rotY: Math.PI / 2, color: '#F3F6FA' },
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
