export type MountId = 'vespa-pink' | 'vespa-blue' | 'persian-carpet';
export type MountTier = 'A' | 'S';
export type MountKind = 'scooter' | 'carpet';

export interface MountSpec {
  id: MountId;
  kind: MountKind;
  name: string;
  shortName: string;
  tier: MountTier;
  price: number;
  speedMultiplier: number;
  hoverHeight: number;
  bodyColor: string;
  creamColor: string;
  accentColor: string;
  seatColor: string;
  seatStitchColor: string;
  plateText: string;
  swatchHex: string;
  swatchGradient?: string;
}

export const MOUNT_CATALOG: MountSpec[] = [
  {
    id: 'vespa-pink',
    kind: 'scooter',
    name: 'Vespa Hồng',
    shortName: 'Vespa Hồng',
    tier: 'A',
    price: 4800,
    speedMultiplier: 2.35,
    hoverHeight: 0,
    bodyColor: '#F29CB8',
    creamColor: '#FFF7F9',
    accentColor: '#E56E96',
    seatColor: '#8B4D2B',
    seatStitchColor: '#D6A480',
    plateText: 'AVA-01',
    swatchHex: '#F29CB8',
  },
  {
    id: 'vespa-blue',
    kind: 'scooter',
    name: 'Vespa Xanh',
    shortName: 'Vespa Xanh',
    tier: 'A',
    price: 4800,
    speedMultiplier: 2.35,
    hoverHeight: 0,
    bodyColor: '#56AEE6',
    creamColor: '#F4FAFF',
    accentColor: '#2F88C7',
    seatColor: '#854A27',
    seatStitchColor: '#D6A480',
    plateText: 'AVA-02',
    swatchHex: '#56AEE6',
  },
  {
    id: 'persian-carpet',
    kind: 'carpet',
    name: 'Thảm bay Ba Tư',
    shortName: 'Thảm Ba Tư',
    tier: 'S',
    price: 9000,
    speedMultiplier: 3.15,
    hoverHeight: 0.44,
    bodyColor: '#8C152B',
    creamColor: '#FFF6E2',
    accentColor: '#E6B84C',
    seatColor: '#16346B',
    seatStitchColor: '#F5D076',
    plateText: 'ROYAL',
    swatchHex: '#8C152B',
    swatchGradient: 'linear-gradient(135deg, #7E1326 0%, #16346B 52%, #E6B84C 100%)',
  },
];

export const MOUNT_BY_ID: Record<MountId, MountSpec> = {
  'vespa-pink': MOUNT_CATALOG[0],
  'vespa-blue': MOUNT_CATALOG[1],
  'persian-carpet': MOUNT_CATALOG[2],
};

export const DEFAULT_OWNED_MOUNTS: MountId[] = [];

export function normalizeOwnedMounts(raw: unknown): MountId[] {
  if (!Array.isArray(raw)) return [];
  const valid = new Set<string>(MOUNT_CATALOG.map((m) => m.id));
  const out: MountId[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && valid.has(item) && !out.includes(item as MountId)) {
      out.push(item as MountId);
    }
  }
  return out;
}

export function normalizeActiveMount(raw: unknown, owned: MountId[]): MountId | null {
  if (typeof raw === 'string' && owned.includes(raw as MountId)) {
    return raw as MountId;
  }
  return null;
}

export function getMountSpec(id: MountId): MountSpec {
  return MOUNT_BY_ID[id];
}
