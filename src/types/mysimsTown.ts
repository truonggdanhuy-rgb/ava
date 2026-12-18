import { MySimConfig } from './mysims';

export type TownLotId = 'lot-a1' | 'lot-b1' | 'lot-b2';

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
    id: 'lot-a1',
    code: 'LÔ A1',
    title: 'Khu Đất Trống A1',
    locationNote: 'Tây Bắc · Cạnh Nhà hàng Ý',
    x: -6.45,
    z: -3.25,
    width: 2.6,
    depth: 2.6,
    signOffsetX: 0,
    signOffsetZ: 1.52,
    signRotY: 0,
  },
  {
    id: 'lot-b1',
    code: 'LÔ B1',
    title: 'Khu Đất Trống B1',
    locationNote: 'Tây Nam · Cạnh Công viên Cây Táo',
    x: -6.2,
    z: 1.75,
    width: 2.6,
    depth: 2.6,
    signOffsetX: 0,
    signOffsetZ: -1.52,
    signRotY: Math.PI,
  },
  {
    id: 'lot-b2',
    code: 'LÔ B2',
    title: 'Khu Đất Trống B2',
    locationNote: 'Đông Nam · Cạnh Đường Dạo Phố',
    x: 5.75,
    z: 1.75,
    width: 2.6,
    depth: 2.6,
    signOffsetX: 0,
    signOffsetZ: -1.52,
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

// Outdoor bistro patio chairs in front of Bella Italian Cafe (walkable patio z: -2.62..-1.72)
export const TOWN_BISTRO_SEATS: TownBistroSeat[] = [
  {
    id: 'bistro-seat-1',
    title: 'Bàn Quán Ý Ngoài Trời',
    subtitle: 'Ngồi thư giãn bên hiên quán Ý ngắm phố thị trấn',
    x: -4.22,
    z: -2.18,
    seatY: 0.252,
    yaw: Math.PI / 2,
    approachX: -4.22,
    approachZ: -1.66,
  },
  {
    id: 'bistro-seat-2',
    title: 'Bàn Quán Ý Ngoài Trời',
    subtitle: 'Ngồi thư giãn bên hiên quán Ý ngắm phố thị trấn',
    x: -3.52,
    z: -2.18,
    seatY: 0.252,
    yaw: -Math.PI / 2,
    approachX: -3.52,
    approachZ: -1.66,
  },
  {
    id: 'bistro-seat-3',
    title: 'Bàn Quán Ý Ngoài Trời',
    subtitle: 'Ngồi thư giãn bên hiên quán Ý ngắm phố thị trấn',
    x: -2.38,
    z: -2.18,
    seatY: 0.252,
    yaw: Math.PI / 2,
    approachX: -2.38,
    approachZ: -1.66,
  },
  {
    id: 'bistro-seat-4',
    title: 'Bàn Quán Ý Ngoài Trời',
    subtitle: 'Ngồi thư giãn bên hiên quán Ý ngắm phố thị trấn',
    x: -1.68,
    z: -2.18,
    seatY: 0.252,
    yaw: -Math.PI / 2,
    approachX: -1.68,
    approachZ: -1.66,
  },
];

export const TOWN_OBSTACLES: TownObstacleBox[] = [
  // Italian Bistro building core (leaving front terracotta terrace z: -2.62..-1.72 walkable for outdoor seating!)
  { id: 'italian-bistro', label: 'Nhà hàng Ý Bella', minX: -4.68, maxX: -1.24, minZ: -5.05, maxZ: -2.64 },
  // Left & Right outdoor bistro tables (keep chairs approachable around them)
  { id: 'bistro-table-left', label: 'Bàn Quán Ý Trái', minX: -3.96, maxX: -3.78, minZ: -2.27, maxZ: -2.09 },
  { id: 'bistro-table-right', label: 'Bàn Quán Ý Phải', minX: -2.12, maxX: -1.94, minZ: -2.27, maxZ: -2.09 },
  // Shopping Center (Coming Soon - North-East corner)
  { id: 'shopping-mall', label: 'Trung Tâm Shopping (Coming Soon)', minX: 1.25, maxX: 4.8, minZ: -4.95, maxZ: -2.05 },
  // Dance Club "Vũ Đạo" (Shifted East Lot A2)
  { id: 'dance-club', label: 'Phòng Nhảy Vũ Đạo', minX: 5.9, maxX: 8.8, minZ: -4.9, maxZ: -1.95 },
  // Giant Apple Tree Terracotta Ring (South-West park)
  { id: 'apple-tree', label: 'Cây Táo Quảng Trường', minX: -4.65, maxX: -2.25, minZ: 1.05, maxZ: 3.45 },
  // Left & Right Symmetrical Flowerbed Streetlamp Plinths
  { id: 'lamp-left', label: 'Đèn Đường Trái', minX: -2.4, maxX: -0.9, minZ: -0.05, maxZ: 0.55 },
  { id: 'lamp-right', label: 'Đèn Đường Phải', minX: 0.9, maxX: 2.4, minZ: -0.05, maxZ: 0.55 },
  // Curved Park Hedge & Bench (South-East lawn)
  { id: 'park-hedge-bench', label: 'Ghế Gỗ & Hàng Rào Cây', minX: 1.35, maxX: 2.75, minZ: 1.35, maxZ: 3.35 },
  // Empty lot pads
  { id: 'lot-a1-pad', label: 'Lô A1', minX: -7.85, maxX: -5.05, minZ: -4.65, maxZ: -1.85 },
  { id: 'lot-b1-pad', label: 'Lô B1', minX: -7.6, maxX: -4.8, minZ: 0.35, maxZ: 3.15 },
  { id: 'lot-b2-pad', label: 'Lô B2', minX: 4.35, maxX: 7.15, minZ: 0.35, maxZ: 3.15 },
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
    x: -1.95,
    z: 2.25,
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
    x: -1.82,
    z: 1.25,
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
    x: -1.08,
    z: 1.25,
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
    role: 'Cư dân quảng trường',
    x: -0.35,
    z: -1.05,
    yaw: 1.4,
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
    role: 'Cư dân quảng trường',
    x: 0.35,
    z: -1.05,
    yaw: -1.4,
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
    role: 'Cậu bé đi dạo phố',
    x: 0.25,
    z: 2.35,
    yaw: Math.PI,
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
];

export interface TownLandmarkInfo {
  id: string;
  title: string;
  subtitle: string;
}
