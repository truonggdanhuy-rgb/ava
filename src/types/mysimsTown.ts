import { MySimConfig } from './mysims';

export type TownLotId = 'lot-a1' | 'lot-b1' | 'lot-b2';

export type TownZoneId =
  | 'plaza'
  | 'game-center'
  | 'coffee-snack'
  | 'shops-west'
  | 'sakura-lane'
  | 'grand-lake';

export type TownSkyMood = 'day' | 'sunset';

export interface TownEmptyLot {
  id: TownLotId;
  code: string;
  title: string;
  locationNote: string;
  x: number;
  z: number;
  width: number;
  depth: number;
  signOffsetX: number;
  signOffsetZ: number;
  signRotY: number;
}

export const TOWN_EMPTY_LOTS: TownEmptyLot[] = [
  {
    id: 'lot-b1',
    code: 'LÔ B1',
    title: 'Khu Đất Trống B1',
    locationNote: 'Đông Nam · Cạnh Dãy Nhà Phố Gạch',
    x: 12.6,
    z: 10.2,
    width: 3.1,
    depth: 2.8,
    signOffsetX: 0,
    signOffsetZ: -1.62,
    signRotY: Math.PI,
  },
];

export interface TownObstacleBox {
  id: string;
  label: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface TownBistroSeat {
  id: string;
  title: string;
  subtitle: string;
  x: number;
  z: number;
  seatY: number;
  yaw: number;
  approachX: number;
  approachZ: number;
}

// Outdoor seating at Tiệm Bánh (center x = -4.8, terrace z: -2.62..-1.65)
export const TOWN_BISTRO_SEATS: TownBistroSeat[] = [
  {
    id: 'bistro-seat-1',
    title: 'Bàn Tiệm Bánh Ngoài Trời',
    subtitle: 'Ngồi thưởng bánh & ngắm đại lộ bên hiên Tiệm Bánh',
    x: -6.07,
    z: -2.14,
    seatY: 0.253,
    yaw: Math.PI / 2,
    approachX: -6.07,
    approachZ: -1.64,
  },
  {
    id: 'bistro-seat-2',
    title: 'Bàn Tiệm Bánh Ngoài Trời',
    subtitle: 'Ngồi thưởng bánh & ngắm đại lộ bên hiên Tiệm Bánh',
    x: -5.37,
    z: -2.14,
    seatY: 0.253,
    yaw: -Math.PI / 2,
    approachX: -5.37,
    approachZ: -1.64,
  },
  {
    id: 'bistro-seat-3',
    title: 'Bàn Tiệm Bánh Ngoài Trời',
    subtitle: 'Ngồi thưởng bánh & ngắm đại lộ bên hiên Tiệm Bánh',
    x: -4.23,
    z: -2.14,
    seatY: 0.253,
    yaw: Math.PI / 2,
    approachX: -4.23,
    approachZ: -1.64,
  },
  {
    id: 'bistro-seat-4',
    title: 'Bàn Tiệm Bánh Ngoài Trời',
    subtitle: 'Ngồi thưởng bánh & ngắm đại lộ bên hiên Tiệm Bánh',
    x: -3.53,
    z: -2.14,
    seatY: 0.253,
    yaw: -Math.PI / 2,
    approachX: -3.53,
    approachZ: -1.64,
  },
];

// Walkable sit-able seats across Quán Cà Phê, Xe Ăn Vặt & Hồ Lớn
export const TOWN_EXTRA_SEATS: TownBistroSeat[] = [
  // Quán Cà Phê 3 bar stools along open counter (center x=4.8, z=-2.12)
  {
    id: 'cafe-stool-1',
    title: 'Quầy Bar Quán Cà Phê',
    subtitle: 'Ngồi nhâm nhi ly cà phê sữa nóng bên quầy gỗ',
    x: 3.72,
    z: -2.12,
    seatY: 0.407,
    yaw: Math.PI,
    approachX: 3.72,
    approachZ: -1.62,
  },
  {
    id: 'cafe-stool-2',
    title: 'Quầy Bar Quán Cà Phê',
    subtitle: 'Ngồi nhâm nhi ly cà phê sữa nóng bên quầy gỗ',
    x: 4.52,
    z: -2.12,
    seatY: 0.407,
    yaw: Math.PI,
    approachX: 4.52,
    approachZ: -1.62,
  },
  {
    id: 'cafe-stool-3',
    title: 'Quầy Bar Quán Cà Phê',
    subtitle: 'Ngồi nhâm nhi ly cà phê sữa nóng bên quầy gỗ',
    x: 5.32,
    z: -2.12,
    seatY: 0.407,
    yaw: Math.PI,
    approachX: 5.32,
    approachZ: -1.62,
  },
  // Xe Ăn Vặt pastel chairs facing table (center x=4.8, z=3.2)
  {
    id: 'snack-chair-1',
    title: 'Bàn Ngọt Xe Ăn Vặt',
    subtitle: 'Ngồi thưởng bánh kem & trà dâu dưới dãy đèn lấp lánh',
    x: 3.12,
    z: 2.38,
    seatY: 0.28,
    yaw: 0.45,
    approachX: 2.95,
    approachZ: 1.88,
  },
  {
    id: 'snack-chair-2',
    title: 'Bàn Ngọt Xe Ăn Vặt',
    subtitle: 'Ngồi thưởng bánh kem & trà dâu dưới dãy đèn lấp lánh',
    x: 3.74,
    z: 2.32,
    seatY: 0.28,
    yaw: -0.4,
    approachX: 3.85,
    approachZ: 1.84,
  },
  // Grand Lake scenic wooden park benches (ALL strictly verified on dry land outside lake ellipse!)
  {
    id: 'lake-bench-west',
    title: 'Ghế Gỗ Bờ Hồ Lớn',
    subtitle: 'Ngồi hóng gió ngắm cầu gỗ & mặt hồ xanh biếc',
    x: 36.2,
    z: 3.35,
    seatY: 0.245,
    yaw: Math.PI * 0.65,
    approachX: 35.35,
    approachZ: 3.75,
  },
  {
    id: 'lake-bench-north',
    title: 'Ghế Gỗ Bờ Hồ Bắc',
    subtitle: 'Góc yên bình ngắm đảo giữa hồ và hàng cây xanh',
    x: 42.2,
    z: -12.6,
    seatY: 0.245,
    yaw: -0.35,
    approachX: 41.75,
    approachZ: -11.7,
  },
  {
    id: 'lake-bench-east',
    title: 'Ghế Gỗ Bến Đông Hồ Lớn',
    subtitle: 'Nghỉ chân ngắm hoàng hôn trên cầu ván gỗ bên bờ Đông',
    x: 61.6,
    z: 2.35,
    seatY: 0.275,
    yaw: -Math.PI * 0.68,
    approachX: 60.8,
    approachZ: 1.75,
  },
  // Island pergola seat (on solid white stone deck at center of island)
  {
    id: 'island-bench',
    title: 'Chòi Nghỉ Giữa Hồ',
    subtitle: 'Ngồi thư giãn giữa ốc đảo xanh mát giữa lòng hồ lớn',
    x: 48.5,
    z: -1.2,
    seatY: 0.39,
    yaw: 0,
    approachX: 48.5,
    approachZ: -0.35,
  },
];

// Zone metadata retained for reference/helpers
export interface TownZoneDef {
  id: TownZoneId;
  label: string;
  spawnX: number;
  spawnZ: number;
  spawnYaw: number;
  camOffset: [number, number, number];
}

export const TOWN_ZONES: TownZoneDef[] = [
  {
    id: 'plaza',
    label: 'Quảng Trường',
    spawnX: 0.0,
    spawnZ: 3.15,
    spawnYaw: Math.PI,
    camOffset: [0.4, 5.2, 8.6],
  },
  {
    id: 'game-center',
    label: 'Game Center & Vũ Đạo',
    spawnX: 0.0,
    spawnZ: -6.2,
    spawnYaw: Math.PI,
    camOffset: [0.6, 5.2, 9.8],
  },
  {
    id: 'coffee-snack',
    label: 'Cà Phê & Ăn Vặt',
    spawnX: 4.8,
    spawnZ: 0.15,
    spawnYaw: Math.PI,
    camOffset: [1.6, 4.5, 7.6],
  },
  {
    id: 'shops-west',
    label: 'Phố Cửa Tiệm',
    spawnX: -9.8,
    spawnZ: 0.1,
    spawnYaw: -Math.PI / 2,
    camOffset: [2.2, 5.1, 8.6],
  },
  {
    id: 'sakura-lane',
    label: 'Đường Hoa Đào',
    spawnX: 19.2,
    spawnZ: 0.15,
    spawnYaw: Math.PI / 2,
    camOffset: [-6.4, 2.35, 0.35],
  },
  {
    id: 'grand-lake',
    label: 'Hồ Lớn',
    spawnX: 35.4,
    spawnZ: 2.0,
    spawnYaw: Math.PI * 0.58,
    camOffset: [-6.6, 2.75, 4.8],
  },
];

// World bounds for player & camera clamping (expanded airy Tomodachi Life island town + Tulip & Lake parks!)
export const TOWN_BOUNDS = {
  minX: -26.8,
  maxX: 66.0,
  minZ: -23.0,
  maxZ: 22.8,
};

// Lake & Island geometry constants (single source of truth for cutout hole, bank, bridges & collision)
export const LAKE_CENTER_X = 48.5;
export const LAKE_CENTER_Z = -0.2;
export const LAKE_RX = 10.6;
export const LAKE_RZ = 11.2;
export const ISLAND_RADIUS = 3.95;
export const WEST_BRIDGE_X0 = 37.35;
export const WEST_BRIDGE_X1 = 44.85;
export const EAST_BRIDGE_X0 = 52.15;
export const EAST_BRIDGE_X1 = 59.65;
export const BRIDGE_Z = -0.2;
export const BRIDGE_HALF_WIDTH = 1.08;
export const LAKE_WATER_Y = -0.26;

export function isPointInLakeWater(x: number, z: number, margin = 0): boolean {
  const di = Math.hypot(x - LAKE_CENTER_X, z - LAKE_CENTER_Z);
  if (di <= ISLAND_RADIUS + margin) return false;
  const nx = (x - LAKE_CENTER_X) / (LAKE_RX - margin);
  const nz = (z - LAKE_CENTER_Z) / (LAKE_RZ - margin);
  return nx * nx + nz * nz < 1.0;
}

export function isPointInWalkableLakeZone(x: number, z: number): boolean {
  // Inside central island deck/lawn
  const di = Math.hypot(x - LAKE_CENTER_X, z - LAKE_CENTER_Z);
  if (di <= ISLAND_RADIUS - 0.16) return true;
  // On West arched wooden bridge
  if (
    x >= WEST_BRIDGE_X0 - 0.3 &&
    x <= WEST_BRIDGE_X1 + 0.3 &&
    Math.abs(z - BRIDGE_Z) <= BRIDGE_HALF_WIDTH - 0.1
  ) {
    return true;
  }
  // On East arched wooden bridge
  if (
    x >= EAST_BRIDGE_X0 - 0.3 &&
    x <= EAST_BRIDGE_X1 + 0.3 &&
    Math.abs(z - BRIDGE_Z) <= BRIDGE_HALF_WIDTH - 0.1
  ) {
    return true;
  }
  // Strictly outside sunken lake water ellipse
  const nx = (x - LAKE_CENTER_X) / (LAKE_RX + 0.18);
  const nz = (z - LAKE_CENTER_Z) / (LAKE_RZ + 0.18);
  if (nx * nx + nz * nz >= 1.0) return true;
  return false;
}

export function getTownWalkSurfaceY(x: number, z: number): number {
  // West arched wooden bridge height curve
  if (
    x >= WEST_BRIDGE_X0 &&
    x <= WEST_BRIDGE_X1 &&
    Math.abs(z - BRIDGE_Z) <= BRIDGE_HALF_WIDTH + 0.08
  ) {
    const t = (x - WEST_BRIDGE_X0) / (WEST_BRIDGE_X1 - WEST_BRIDGE_X0);
    return 0.04 + Math.sin(t * Math.PI) * 0.92;
  }
  // East arched wooden bridge height curve
  if (
    x >= EAST_BRIDGE_X0 &&
    x <= EAST_BRIDGE_X1 &&
    Math.abs(z - BRIDGE_Z) <= BRIDGE_HALF_WIDTH + 0.08
  ) {
    const t = (x - EAST_BRIDGE_X0) / (EAST_BRIDGE_X1 - EAST_BRIDGE_X0);
    return 0.04 + Math.sin(t * Math.PI) * 0.92;
  }
  // Central Lake Island lawn & raised white pergola deck
  const distIsland = Math.hypot(x - LAKE_CENTER_X, z - LAKE_CENTER_Z);
  if (distIsland <= ISLAND_RADIUS + 0.12) {
    return distIsland <= 2.45 ? 0.14 : 0.06;
  }
  // East shoreline stone overlook terrace at the end of Bridge 2
  if (x >= 59.5 && x <= 63.4 && z >= -3.1 && z <= 2.7) {
    return 0.032;
  }
  // Lakeside Sandpit Playground (Image 7)
  if (x >= 42.8 && x <= 54.2 && z >= 12.4 && z <= 18.2) {
    return 0.028;
  }
  // Outskirts sandy Sakura path & lake meadow
  if (x > 18.1) {
    return 0.012;
  }
  // Tiệm Bánh raised terracotta patio
  if (x >= -6.65 && x <= -2.95 && z >= -2.95 && z <= -1.6) {
    return 0.072;
  }
  // Quán Cà Phê raised stone patio
  if (x >= 2.75 && x <= 6.85 && z >= -2.55 && z <= -1.56) {
    return 0.082;
  }
  // Xe Ăn Vặt tiled pad
  if (x >= 2.65 && x <= 6.95 && z >= 1.72 && z <= 4.65) {
    return 0.052;
  }
  // Relocated Flower Shop (Tiệm Hoa Nắng Mai) stone terrace on Lot B2
  if (x >= 10.3 && x <= 15.1 && z >= 1.65 && z <= 4.98) {
    return 0.032;
  }
  // North Park Gazebo Plaza & radial walkways
  const distGazebo = Math.hypot(x + 4.8, z + 19.2);
  if (distGazebo <= 2.35) {
    return 0.14;
  }
  if (x >= -10.8 && x <= 1.2 && z >= -20.0 && z <= -18.4) {
    return 0.03;
  }
  if (x >= -5.65 && x <= -3.95 && z >= -22.2 && z <= -15.2) {
    return 0.03;
  }
  // Swing Set connected terrace
  if (x >= -22.8 && x <= -19.0 && z >= -11.6 && z <= -8.7) {
    return 0.03;
  }
  // Town cobblestone road surfaces + full walkable outer ring boulevards
  const onMainEW = x >= -20.5 && x <= 18.2 && Math.abs(z) <= 1.55;
  const onNorthEW = x >= -19.2 && x <= 18.2 && z >= -7.45 && z <= -4.95;
  const onSouthEW = x >= -19.2 && x <= 18.2 && z >= 5.35 && z <= 7.65;
  const onOuterNorth = x >= -22.5 && x <= 18.2 && z >= -15.4 && z <= -13.6;
  const onOuterSouth = x >= -22.5 && x <= 18.2 && z >= 12.6 && z <= 14.4;
  const onCenterNS =
    (Math.abs(x) <= 1.75 && z >= -8.8 && z <= 14.4) ||
    (Math.abs(x) <= 1.52 && z >= -15.4 && z < -8.8);
  const onWestNS = x >= -9.85 && x <= -7.75 && z >= -15.4 && z <= 14.4;
  const onEastNS = x >= 7.75 && x <= 9.85 && z >= -15.4 && z <= 14.4;
  const onWestRing = x >= -19.2 && x <= -16.2 && z >= -15.4 && z <= 14.4;
  const onEastRing = x >= 15.8 && x <= 18.0 && z >= -15.4 && z <= 14.4;
  const onPlaza = Math.hypot(x, z) <= 2.86;
  if (onPlaza) {
    return 0.07;
  }
  if (
    onMainEW ||
    onNorthEW ||
    onSouthEW ||
    onOuterNorth ||
    onOuterSouth ||
    onCenterNS ||
    onWestNS ||
    onEastNS ||
    onWestRing ||
    onEastRing
  ) {
    return 0.032;
  }
  return 0.004;
}

export const TOWN_OBSTACLES: TownObstacleBox[] = [
  // Central Fountain Roundabout basin only (tightened so player can walk right onto the plaza ring & next to flowers!)
  { id: 'central-fountain', label: 'Đài Phun Nước Quảng Trường', minX: -0.74, maxX: 0.74, minZ: -0.74, maxZ: 0.74 },

  // Row 1 — North Grand Civic & Entertainment Plaza
  // FLAGSHIP #1 (GAME CENTER) & FLAGSHIP #2 (PHÒNG NHẢY VŨ ĐẠO) side-by-side!
  { id: 'game-center', label: 'Game Center', minX: -7.75, maxX: -1.65, minZ: -13.05, maxZ: -8.95 },
  { id: 'dance-club', label: 'Phòng Nhảy Vũ Đạo', minX: 1.65, maxX: 7.75, minZ: -13.05, maxZ: -8.85 },
  { id: 'led-billboard', label: 'Biển Quảng Cáo LED', minX: -1.25, maxX: 1.25, minZ: -11.95, maxZ: -11.1 },
  { id: 'park-swing-set', label: 'Xích Đu Công Viên', minX: -22.25, maxX: -20.15, minZ: -10.75, maxZ: -9.55 },
  { id: 'shopping-mall', label: 'Trung Tâm Shopping', minX: -14.88, maxX: -10.62, minZ: -11.68, maxZ: -9.05 },
  { id: 'mount-showroom', label: 'Showroom Tọa Kỵ', minX: 10.65, maxX: 15.2, minZ: -11.85, maxZ: -8.55 },

  // Row 2 — Cozy Middle Boulevard Shops (leaving front patios walkable!)
  { id: 'italian-bistro', label: 'Tiệm Bánh', minX: -6.58, maxX: -3.02, minZ: -4.92, maxZ: -2.62 },
  { id: 'bistro-table-left', label: 'Bàn Tiệm Bánh Trái', minX: -5.81, maxX: -5.63, minZ: -2.23, maxZ: -2.05 },
  { id: 'bistro-table-right', label: 'Bàn Tiệm Bánh Phải', minX: -3.97, maxX: -3.79, minZ: -2.23, maxZ: -2.05 },
  { id: 'coffee-shop', label: 'Quán Cà Phê', minX: 2.75, maxX: 6.9, minZ: -4.88, maxZ: -2.42 },
  { id: 'pet-shop', label: 'Tiệm Thú Cưng', minX: -14.7, maxX: -10.8, minZ: -4.85, maxZ: -2.08 },
  { id: 'egg-hatchery', label: 'Tiệm Ấp Trứng', minX: 10.8, maxX: 14.7, minZ: -4.85, maxZ: -2.08 },

  // Row 3 — South Boulevard
  { id: 'accessory-shop', label: 'Tiệm Phụ Kiện', minX: -14.85, maxX: -10.65, minZ: 2.02, maxZ: 4.82 },
  { id: 'snack-truck', label: 'Xe Ăn Vặt', minX: 3.15, maxX: 6.75, minZ: 2.75, maxZ: 4.55 },
  { id: 'snack-table', label: 'Bàn Xe Ăn Vặt', minX: 3.22, maxX: 3.68, minZ: 2.15, maxZ: 2.55 },

  // Town Square Park (South-West block)
  { id: 'apple-tree', label: 'Cây Táo Quảng Trường', minX: -6.05, maxX: -3.65, minZ: 2.38, maxZ: 4.65 },
  { id: 'park-hedge-bench', label: 'Ghế Gỗ & Hàng Rào Cây', minX: -3.35, maxX: -2.15, minZ: 4.2, maxZ: 4.95 },

  // Row 4 — South Atelier & Outer-Edge Townhouses (all facing walkable boulevards!)
  { id: 'furniture-shop', label: 'Tiệm Trang Trí Nội Thất', minX: -7.1, maxX: -3.0, minZ: 8.65, maxZ: 11.75 },
  { id: 'house-se', label: 'Nhà Phố Đông Nam', minX: 3.2, maxX: 7.1, minZ: 8.65, maxZ: 11.75 },
  { id: 'house-west-n', label: 'Nhà Phố Tây Bắc', minX: -23.85, maxX: -20.65, minZ: -5.1, maxZ: -2.0 },
  { id: 'house-west-s', label: 'Nhà Phố Tây Nam Ngoài', minX: -23.85, maxX: -20.65, minZ: 2.0, maxZ: 5.1 },

  // North Garden District — Neighborhood Health Clinic, Park Gazebo Plaza & Enlarged Basketball Court!
  { id: 'health-clinic', label: 'Trạm Y Tế Thị Trấn', minX: -16.25, maxX: -11.05, minZ: -20.55, maxZ: -16.95 },
  { id: 'basketball-court', label: 'Sân Bóng Rổ Thị Trấn', minX: 8.5, maxX: 16.9, minZ: -21.9, maxZ: -16.1 },
  { id: 'park-gazebo-stand-w', label: 'Quầy Nước Công Viên Tây', minX: -10.55, maxX: -8.85, minZ: -17.95, maxZ: -16.55 },
  { id: 'park-gazebo-stand-e', label: 'Quầy Nước Công Viên Đông', minX: -0.75, maxX: 0.95, minZ: -17.95, maxZ: -16.55 },

  // Relocated 7-Eleven Convenience Store onto Lot A1 (facing North toward South Park Street!)
  { id: 'seven-eleven', label: 'Cửa Hàng 7-Eleven', minX: -15.1, maxX: -10.1, minZ: 8.2, maxZ: 12.15 },

  // Flower Shop relocated cleanly onto Lot B2 (facing Main Avenue toward the Sakura Road!)
  { id: 'flower-shop', label: 'Tiệm Hoa Nắng Mai', minX: 10.35, maxX: 15.08, minZ: 1.78, maxZ: 4.96 },

  // Sakura Bus/Tram Stop shelter pulled forward right beside Sakura Avenue (clear of trees!)
  { id: 'sakura-bus-stop', label: 'Trạm Tàu Hoa Đào', minX: 19.5, maxX: 22.3, minZ: -3.40, maxZ: -1.90 },

  // Solid street furniture: 2 Phone Booths (one beside Shopping Mall!), 2 ATM Kiosks & 6 Fire Hydrants
  { id: 'phone-booth-shopping', label: 'Bốt Điện Thoại Shopping', minX: -15.86, maxX: -15.10, minZ: -8.63, maxZ: -7.87 },
  { id: 'phone-booth-sakura', label: 'Bốt Điện Thoại Hoa Đào', minX: 18.27, maxX: 19.03, minZ: 1.97, maxZ: 2.73 },
  { id: 'atm-7eleven', label: 'Cây ATM 7-Eleven', minX: -15.89, maxX: -15.21, minZ: 8.36, maxZ: 9.04 },
  { id: 'atm-lot-b1', label: 'Cây ATM Lô B1', minX: 10.08, maxX: 10.76, minZ: 8.61, maxZ: 9.29 },
  { id: 'hydrant-1', label: 'Trụ Cứu Hỏa', minX: -7.53, maxX: -7.17, minZ: 1.74, maxZ: 2.10 },
  { id: 'hydrant-2', label: 'Trụ Cứu Hỏa', minX: 7.17, maxX: 7.53, minZ: -2.10, maxZ: -1.74 },
  { id: 'hydrant-3', label: 'Trụ Cứu Hỏa', minX: -10.40, maxX: -10.04, minZ: 7.80, maxZ: 8.16 },
  { id: 'hydrant-4', label: 'Trụ Cứu Hỏa', minX: -10.53, maxX: -10.17, minZ: -16.33, maxZ: -15.97 },
  { id: 'hydrant-5', label: 'Trụ Cứu Hỏa', minX: 9.94, maxX: 10.30, minZ: 1.80, maxZ: 2.16 },
  { id: 'hydrant-6', label: 'Trụ Cứu Hỏa', minX: 19.67, maxX: 20.03, minZ: 1.74, maxZ: 2.10 },

  // Empty Lot Pads
  { id: 'lot-b1-pad', label: 'Lô B1', minX: 11.0, maxX: 14.2, minZ: 8.75, maxZ: 11.65 },

  // Solid wooden bridge side railings (force players & A* to enter/exit strictly via bridge ends!)
  { id: 'west-bridge-rail-n', label: 'Lan Can Cầu Tây Bắc', minX: WEST_BRIDGE_X0 + 0.05, maxX: WEST_BRIDGE_X1 - 0.05, minZ: BRIDGE_Z - BRIDGE_HALF_WIDTH - 0.14, maxZ: BRIDGE_Z - BRIDGE_HALF_WIDTH + 0.08 },
  { id: 'west-bridge-rail-s', label: 'Lan Can Cầu Tây Nam', minX: WEST_BRIDGE_X0 + 0.05, maxX: WEST_BRIDGE_X1 - 0.05, minZ: BRIDGE_Z + BRIDGE_HALF_WIDTH - 0.08, maxZ: BRIDGE_Z + BRIDGE_HALF_WIDTH + 0.14 },
  { id: 'east-bridge-rail-n', label: 'Lan Can Cầu Đông Bắc', minX: EAST_BRIDGE_X0 + 0.05, maxX: EAST_BRIDGE_X1 - 0.05, minZ: BRIDGE_Z - BRIDGE_HALF_WIDTH - 0.14, maxZ: BRIDGE_Z - BRIDGE_HALF_WIDTH + 0.08 },
  { id: 'east-bridge-rail-s', label: 'Lan Can Cầu Đông Nam', minX: EAST_BRIDGE_X0 + 0.05, maxX: EAST_BRIDGE_X1 - 0.05, minZ: BRIDGE_Z + BRIDGE_HALF_WIDTH - 0.08, maxZ: BRIDGE_Z + BRIDGE_HALF_WIDTH + 0.14 },

  // Lake shore seating / trampoline / cafe table footprints (strictly on dry grass!)
  { id: 'lake-bench-west-box', label: 'Ghế Gỗ Bờ Hồ', minX: 35.65, maxX: 36.75, minZ: 2.85, maxZ: 3.85 },
  { id: 'lake-bench-north-box', label: 'Ghế Gỗ Bờ Hồ Bắc', minX: 41.55, maxX: 42.85, minZ: -13.05, maxZ: -12.15 },
  { id: 'lake-bench-east-box', label: 'Ghế Gỗ Bến Đông', minX: 61.05, maxX: 62.15, minZ: 1.85, maxZ: 2.85 },
  { id: 'lake-trampoline', label: 'Bạt Nhún Mini', minX: 38.2, maxX: 40.4, minZ: 7.45, maxZ: 9.65 },
  { id: 'lake-cafe-table', label: 'Bàn Trà Bờ Hồ', minX: 34.4, maxX: 35.8, minZ: 4.95, maxZ: 6.35 },

  // Lakeside Playground equipment (inside sandpit x=42.8..54.2, z=12.4..18.2)
  { id: 'playground-bars', label: 'Khung Leo Đỏ', minX: 44.3, maxX: 46.6, minZ: 13.7, maxZ: 15.1 },
  { id: 'playground-seesaw', label: 'Bập Bênh Sân Chơi', minX: 48.8, maxX: 51.3, minZ: 15.8, maxZ: 16.5 },

  // Sakura Avenue valley cliff walls North & South (pushed East cleanly clear of East Ring Blvd!)
  { id: 'sakura-cliff-n', label: 'Vách Núi Hoa Đào Bắc', minX: 20.5, maxX: 36.5, minZ: -14.5, maxZ: -9.8 },
  { id: 'sakura-cliff-s', label: 'Vách Núi Hoa Đào Nam', minX: 20.5, maxX: 36.5, minZ: 9.8, maxZ: 14.5 },
];

export interface TownNpcPreset {
  id: string;
  name: string;
  role: string;
  x: number;
  z: number;
  yaw: number;
  pose: 'water' | 'sit' | 'chat' | 'walk';
  config: MySimConfig;
}

export const TOWN_NPC_PRESETS: TownNpcPreset[] = [
  {
    id: 'npc-gardener',
    name: 'Mina',
    role: 'Người chăm cây táo',
    x: -3.55,
    z: 3.55,
    yaw: -Math.PI / 2,
    pose: 'water',
    config: {
      id: 'girl-slot',
      displayName: 'Mina',
      bodyType: 'girl',
      hairStyle: 'bob',
      hairColor: '#6D4B2B',
      hairTieColor: '#E884AD',
      skinColor: '#F6CCA8',
      eyeColor: '#488855',
      cheekDecal: 'none',
      freckles: true,
      expression: 'happy',
      outfit: 'cafe-vest',
      topColor: '#5B8F45',
      bottomColor: '#B57B3E',
      shoeColor: '#5B3F2E',
      bowColor: '#E55A3C',
    },
  },
  {
    id: 'npc-picnic-left',
    name: 'Sora',
    role: 'Thưởng trà trên thảm',
    x: -3.28,
    z: 2.95,
    yaw: 1.15,
    pose: 'sit',
    config: {
      id: 'girl-slot',
      displayName: 'Sora',
      bodyType: 'girl',
      hairStyle: 'pigtails',
      hairColor: '#252126',
      hairTieColor: '#F2627C',
      skinColor: '#F8D4B4',
      eyeColor: '#3B2C28',
      cheekDecal: 'heart',
      freckles: false,
      expression: 'happy',
      outfit: 'preppy-bow',
      topColor: '#69A8E8',
      bottomColor: '#E884AD',
      shoeColor: '#F3EEE6',
      bowColor: '#F2627C',
    },
  },
  {
    id: 'npc-picnic-right',
    name: 'Hana',
    role: 'Thưởng trà trên thảm',
    x: -2.55,
    z: 2.95,
    yaw: -1.15,
    pose: 'sit',
    config: {
      id: 'girl-slot',
      displayName: 'Hana',
      bodyType: 'girl',
      hairStyle: 'long-part',
      hairColor: '#7A5438',
      hairTieColor: '#D95350',
      skinColor: '#EAC098',
      eyeColor: '#4C3323',
      cheekDecal: 'none',
      freckles: false,
      expression: 'wink',
      outfit: 'preppy-bow',
      topColor: '#D95350',
      bottomColor: '#4A474E',
      shoeColor: '#3B2F2F',
      bowColor: '#D95350',
    },
  },
  {
    id: 'npc-chat-afro',
    name: 'Leo',
    role: 'Cư dân trước Game Center',
    x: -0.65,
    z: -6.45,
    yaw: 1.35,
    pose: 'chat',
    config: {
      id: 'boy-slot',
      displayName: 'Leo',
      bodyType: 'boy',
      hairStyle: 'afro',
      hairColor: '#262124',
      hairTieColor: '#407A74',
      skinColor: '#9C6846',
      eyeColor: '#2F2118',
      cheekDecal: 'none',
      freckles: false,
      expression: 'happy',
      outfit: 'cafe-vest',
      topColor: '#34363D',
      bottomColor: '#3A3A40',
      shoeColor: '#2A2729',
      bowColor: '#2B7CD3',
    },
  },
  {
    id: 'npc-chat-blonde',
    name: 'Kai',
    role: 'Cư dân trước Phòng Nhảy Vũ Đạo',
    x: 0.45,
    z: -6.45,
    yaw: -1.35,
    pose: 'chat',
    config: {
      id: 'boy-slot',
      displayName: 'Kai',
      bodyType: 'boy',
      hairStyle: 'union-spiky',
      hairColor: '#E0BA45',
      hairTieColor: '#407A74',
      skinColor: '#F3C7A2',
      eyeColor: '#4379B8',
      cheekDecal: 'none',
      freckles: false,
      expression: 'smirk',
      outfit: 'union-jack',
      topColor: '#283A5D',
      bottomColor: '#5B402E',
      shoeColor: '#8B4A21',
      bowColor: '#2B7CD3',
    },
  },
  {
    id: 'npc-stroller',
    name: 'Toby',
    role: 'Cậu bé dạo phố hoa đào',
    x: 24.5,
    z: 0.35,
    yaw: Math.PI / 2,
    pose: 'walk',
    config: {
      id: 'boy-slot',
      displayName: 'Toby',
      bodyType: 'boy',
      hairStyle: 'side-part',
      hairColor: '#A94127',
      hairTieColor: '#E0BA45',
      skinColor: '#F6CCA7',
      eyeColor: '#43A355',
      cheekDecal: 'none',
      freckles: true,
      expression: 'happy',
      outfit: 'sporty-tee',
      topColor: '#2498D9',
      bottomColor: '#376CA8',
      shoeColor: '#D9433E',
      bowColor: '#2498D9',
    },
  },
  {
    id: 'npc-lake-visitor',
    name: 'Yumi',
    role: 'Khách ngắm cảnh hồ lớn',
    x: 47.2,
    z: 1.4,
    yaw: -0.6,
    pose: 'chat',
    config: {
      id: 'girl-slot',
      displayName: 'Yumi',
      bodyType: 'girl',
      hairStyle: 'bob',
      hairColor: '#4A3122',
      hairTieColor: '#69A8E8',
      skinColor: '#F7D2B6',
      eyeColor: '#4B74B8',
      cheekDecal: 'heart',
      freckles: false,
      expression: 'happy',
      outfit: 'preppy-bow',
      topColor: '#FFFFFF',
      bottomColor: '#5EA2D6',
      shoeColor: '#F5B8C8',
      bowColor: '#5EA2D6',
    },
  },
];

export interface TownLandmarkInfo {
  id: string;
  title: string;
  subtitle: string;
}
