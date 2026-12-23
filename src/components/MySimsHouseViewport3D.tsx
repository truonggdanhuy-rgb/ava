import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Coffee,
  Droplets,
  Flame,
  Heart,
  Laugh,
  MessageCircle,
  Moon,
  Music,
  PawPrint,
  Smile,
  Sparkles,
  Star,
  Tv,
  Utensils,
} from 'lucide-react';
import { createSafeWebGLRenderer } from '../three/rendererSetup';
import { buildMySim3D, MySimRig3D } from '../three/mysimsBuilder';
import {
  buildFurnitureMesh,
  buildMySimsHouseShell,
  createPlumbobMesh,
  FurnitureMeshHandle,
  HouseShellHandle,
} from '../three/mysimsFurniture';
import { animatePuppyRig, buildPuppy3D, PuppyAnimState, PuppyRig3D } from '../three/mysimsPuppy';
import { MySimAction, MySimConfig } from '../types/mysims';
import {
  FurnitureKind,
  getCatalogItem,
  getRoomHalfSize,
  HouseRoomId,
  isFanKind,
  isLampKind,
  isSittableKind,
  MySimsHouseState,
  PlacedItem,
  ROOM_HALF_SIZE,
  ROOM_OPTIONS,
} from '../types/mysimsHouse';
import {
  CompanionMode,
  ControlledSim,
  DEFAULT_SIM_NEEDS,
  PuppyConfig,
  SimBubbleIconId,
  SimNeeds,
  SimRoomsMap,
  SpeechBubbleState,
} from '../types/simsLife';
import { findSmartPath, NavWaypoint } from '../utils/roomPathfinding';

export type HouseMode = 'play' | 'build';

const HOUSE_CAM_MIN_DIST = 1.55;
const HOUSE_CAM_MAX_DIST = 5.9;
const HOUSE_CAM_DEFAULT_OFFSET = new THREE.Vector3(3.2, 2.17, 3.75);
const HOUSE_CAM_CENTER_X = -0.05;
const HOUSE_CAM_CENTER_Y = 0.58;
const HOUSE_CAM_CENTER_Z = -0.1;
const _houseCamDesired = new THREE.Vector3();

function getHouseCamMaxDist(halfSize: number): number {
  return halfSize >= 2.6 ? 7.8 : HOUSE_CAM_MAX_DIST;
}

function getHouseCamDefaultOffset(halfSize: number, out: THREE.Vector3): THREE.Vector3 {
  const scale = halfSize >= 2.6 ? 1.28 : 1.0;
  return out.copy(HOUSE_CAM_DEFAULT_OFFSET).multiplyScalar(scale);
}

function computeHousePlayTarget(
  simPos: THREE.Vector3,
  camDist: number,
  out: THREE.Vector3,
  halfSize = ROOM_HALF_SIZE
): THREE.Vector3 {
  const playLimit = halfSize - 0.32;
  const followWeight = THREE.MathUtils.clamp(
    THREE.MathUtils.mapLinear(camDist, 1.9, getHouseCamMaxDist(halfSize) - 0.7, 1.0, 0.38),
    0.38,
    1.0
  );
  const tx = THREE.MathUtils.clamp(
    THREE.MathUtils.lerp(HOUSE_CAM_CENTER_X, simPos.x, followWeight),
    -playLimit,
    playLimit
  );
  const tz = THREE.MathUtils.clamp(
    THREE.MathUtils.lerp(HOUSE_CAM_CENTER_Z, simPos.z, followWeight),
    -playLimit,
    playLimit
  );
  const ty = THREE.MathUtils.lerp(HOUSE_CAM_CENTER_Y, simPos.y + 0.56, followWeight);
  return out.set(tx, ty, tz);
}

export type SocialPulseType =
  | 'chat'
  | 'hug'
  | 'kiss'
  | 'hold-hands'
  | 'sofa-lean'
  | 'slow-dance'
  | 'whisper'
  | 'puppy'
  | 'sit-beside'
  | 'pet-together';

export type SimActivityKind =
  | 'seat'
  | 'bathtub'
  | 'shower'
  | 'bed'
  | 'toilet'
  | 'cook'
  | 'tv'
  | 'pc'
  | 'piano'
  | 'eat'
  | 'pet-sit';

export interface PlacingItemDraft {
  mode: 'new' | 'move';
  uid?: string;
  kind: FurnitureKind;
  color: string;
  rotY: number;
}

export interface PlacementTarget {
  x: number;
  y: number;
  z: number;
  rotY: number;
  supportUid?: string;
  supportLabel: string;
}

interface MySimsHouseViewport3DProps {
  activeRoom: HouseRoomId;
  houseState: MySimsHouseState;
  simConfig: MySimConfig;
  partnerConfig: MySimConfig;
  puppyConfig: PuppyConfig;
  controlledSim?: ControlledSim;
  companionMode?: CompanionMode;
  simRooms?: SimRoomsMap;
  autonomousDesiredActivity?: SimActivityKind | null;
  playerNeeds?: SimNeeds;
  partnerNeeds?: SimNeeds;
  simAction: MySimAction;
  mode: HouseMode;
  selectedUid: string | null;
  placingItem: PlacingItemDraft | null;
  gridSnap: boolean;
  cookingActive?: boolean;
  cookingSignal?: { nonce: number } | null;
  sleepSignal?: { nonce: number } | null;
  socialPulse?: { nonce: number; type: SocialPulseType } | null;
  speechBubbles?: SpeechBubbleState;
  tvToggleSignal?: { uid: string; nonce: number } | null;
  onSelectItem: (uid: string | null) => void;
  onCommitPlacement: (target: PlacementTarget) => void;
  onCancelPlacement: () => void;
  onHoverSupportChange: (label: string | null) => void;
  onRotatePlacing: () => void;
  onNearTvStateChange?: (info: { uid: string; isOn: boolean } | null) => void;
  onNearSwitchChange?: (isNear: boolean) => void;
  onNearLampChange?: (info: { uid: string; name: string; isOn: boolean } | null) => void;
  onToggleRoomLight?: () => void;
  onToggleItemLamp?: (uid: string) => void;
  onPartnerClick?: () => void;
  onPuppyClick?: () => void;
  onCookingAreaClick?: () => void;
  onSimActivityChange?: (activity: SimActivityKind | null) => void;
  onAutonomousActivityChange?: (who: ControlledSim, activity: SimActivityKind | null) => void;
  onItemConsumed?: (kind: FurnitureKind, uid: string) => void;
  onWebGLReady?: (label: string) => void;
  onSceneReady?: () => void;
}

type InteractionKind =
  | SimActivityKind
  | 'chat'
  | 'hug'
  | 'kiss'
  | 'hold-hands-left'
  | 'hold-hands-right'
  | 'sofa-lean'
  | 'slow-dance'
  | 'whisper';

interface InteractionPose {
  type: InteractionKind;
  uid: string;
  approachX: number;
  approachZ: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  autoEndAt?: number;
}

const EDIBLE_KINDS = new Set<FurnitureKind>([
  'banana-cake',
  'fruit-bowl',
  'tea-mug',
  'dinner-plates',
  'soup-pot',
  'espresso-maker',
]);

const COOKING_STATION_KINDS = new Set<FurnitureKind>([
  'stove-retro',
  'fridge-floral',
  'kitchen-counter',
]);

function computeSeatPose(
  item: PlacedItem,
  hitPoint: THREE.Vector3,
  simPos: THREE.Vector3,
  allItems: PlacedItem[]
): InteractionPose {
  const cos = Math.cos(item.rotY);
  const sin = Math.sin(item.rotY);

  let lx = 0;
  let lz = 0;
  let localY = 0.32;
  let yaw = item.rotY;

  if (item.kind === 'cozy-sofa') {
    const dx = hitPoint.x - item.x;
    const dz = hitPoint.z - item.z;
    const hitLocalX = dx * cos - dz * sin;
    lx = hitLocalX < 0 ? -0.188 : 0.188;
    lz = 0.075;
    localY = 0.30;
  } else if (item.kind === 'cozy-armchair') {
    lx = 0;
    lz = 0.055;
    localY = 0.30;
  } else if (item.kind === 'gaming-chair' || item.kind === 'gaming-chair-blue') {
    lx = 0;
    lz = 0.048;
    localY = 0.36;
  } else if (item.kind === 'dining-chair') {
    lx = 0;
    lz = 0.038;
    localY = 0.34;
  } else if (item.kind === 'octopus-stool') {
    lx = 0;
    lz = 0;
    localY = 0.34;
    const nearTable = allItems.find(
      (other) =>
        other.kind === 'wood-table' &&
        Math.hypot(other.x - item.x, other.z - item.z) < 1.15
    );
    yaw = nearTable
      ? Math.atan2(nearTable.x - item.x, nearTable.z - item.z)
      : Math.atan2(simPos.x - item.x, simPos.z - item.z);
  } else if (item.kind === 'wood-stool') {
    lx = 0;
    lz = 0;
    localY = 0.32;
    const nearTable = allItems.find(
      (other) =>
        (other.kind === 'wood-table' || other.kind === 'upright-piano') &&
        Math.hypot(other.x - item.x, other.z - item.z) < 1.15
    );
    yaw = nearTable
      ? Math.atan2(nearTable.x - item.x, nearTable.z - item.z)
      : Math.atan2(simPos.x - item.x, simPos.z - item.z);
  }

  const wx = item.x + lx * cos + lz * sin;
  const wz = item.z - lx * sin + lz * cos;

  return {
    type: 'seat',
    uid: item.uid,
    approachX: wx,
    approachZ: wz,
    x: wx,
    y: item.y + localY,
    z: wz,
    yaw,
  };
}

function computeBathOrShowerPose(item: PlacedItem): InteractionPose {
  const cos = Math.cos(item.rotY);
  const sin = Math.sin(item.rotY);
  const toWorld = (lx: number, lz: number) => ({
    x: item.x + lx * cos + lz * sin,
    z: item.z - lx * sin + lz * cos,
  });

  if (item.kind === 'cozy-bathtub') {
    const app = toWorld(0.0, 0.72);
    const inside = toWorld(-0.06, 0.0);
    return {
      type: 'bathtub',
      uid: item.uid,
      approachX: app.x,
      approachZ: app.z,
      x: inside.x,
      y: item.y + 0.12,
      z: inside.z,
      yaw: item.rotY + Math.PI * 0.5,
    };
  }

  const app = toWorld(0.24, 0.72);
  const inside = toWorld(-0.02, -0.04);
  return {
    type: 'shower',
    uid: item.uid,
    approachX: app.x,
    approachZ: app.z,
    x: inside.x,
    y: item.y + 0.06,
    z: inside.z,
    yaw: item.rotY,
  };
}

function computeBedPose(item: PlacedItem): InteractionPose {
  const cos = Math.cos(item.rotY);
  const sin = Math.sin(item.rotY);
  const toWorld = (lx: number, lz: number) => ({
    x: item.x + lx * cos + lz * sin,
    z: item.z - lx * sin + lz * cos,
  });
  const app = toWorld(0.72, 0.08);
  // Centered horizontally on bed (lx = 0), head sits comfortably lower down on pillows (clear of headboard), chest up to cuff under puffed duvet
  const lieSpot = toWorld(0, 0.56);
  return {
    type: 'bed',
    uid: item.uid,
    approachX: app.x,
    approachZ: app.z,
    x: lieSpot.x,
    y: item.y + 0.34,
    z: lieSpot.z,
    yaw: item.rotY,
  };
}

function computeToiletPose(item: PlacedItem): InteractionPose {
  const cos = Math.cos(item.rotY);
  const sin = Math.sin(item.rotY);
  const toWorld = (lx: number, lz: number) => ({
    x: item.x + lx * cos + lz * sin,
    z: item.z - lx * sin + lz * cos,
  });
  const app = toWorld(0, 0.56);
  const seat = toWorld(0, 0.09);
  return {
    type: 'toilet',
    uid: item.uid,
    approachX: app.x,
    approachZ: app.z,
    x: seat.x,
    y: item.y + 0.34,
    z: seat.z,
    yaw: item.rotY,
  };
}

function computeFrontWorkPose(
  item: PlacedItem,
  type: InteractionKind,
  dist = 0.58,
  yOff = 0
): InteractionPose {
  const cos = Math.cos(item.rotY);
  const sin = Math.sin(item.rotY);
  const fx = item.x + dist * sin;
  const fz = item.z + dist * cos;
  return {
    type,
    uid: item.uid,
    approachX: fx,
    approachZ: fz,
    x: fx,
    y: yOff,
    z: fz,
    yaw: item.rotY + Math.PI,
  };
}

function isDescendantOf(
  items: PlacedItem[],
  candidateUid: string,
  ancestorUid: string
): boolean {
  let curr: string | undefined = candidateUid;
  let guard = 0;
  while (curr && guard < 32) {
    if (curr === ancestorUid) return true;
    const found = items.find((i) => i.uid === curr);
    curr = found?.supportUid;
    guard++;
  }
  return false;
}

function resolveWallPlacementRay(
  ray: THREE.Ray,
  draft: PlacingItemDraft,
  gridSnap: boolean,
  halfSize = ROOM_HALF_SIZE
): PlacementTarget | null {
  const cat = getCatalogItem(draft.kind);
  const halfW = cat.width * 0.5 + 0.04;
  const maxSpan = halfSize - halfW;
  const minY = 0.14;
  const maxY = Math.max(minY, 2.38 - cat.height);

  interface WallHit {
    t: number;
    wall: 'back' | 'left';
    u: number;
    y: number;
    inBounds: boolean;
  }

  const hits: WallHit[] = [];

  if (ray.direction.z < -0.005) {
    const t = (-halfSize - ray.origin.z) / ray.direction.z;
    if (t > 0.05) {
      const wx = ray.origin.x + ray.direction.x * t;
      const wy = ray.origin.y + ray.direction.y * t;
      hits.push({
        t,
        wall: 'back',
        u: wx,
        y: wy - cat.height * 0.45,
        inBounds: wx >= -halfSize && wx <= halfSize && wy >= 0 && wy <= 2.52,
      });
    }
  }

  if (ray.direction.x < -0.005) {
    const t = (-halfSize - ray.origin.x) / ray.direction.x;
    if (t > 0.05) {
      const wz = ray.origin.z + ray.direction.z * t;
      const wy = ray.origin.y + ray.direction.y * t;
      hits.push({
        t,
        wall: 'left',
        u: wz,
        y: wy - cat.height * 0.45,
        inBounds: wz >= -halfSize && wz <= halfSize && wy >= 0 && wy <= 2.52,
      });
    }
  }

  const valid = hits.filter((h) => h.inBounds);
  const pool = valid.length > 0 ? valid : hits;
  if (pool.length === 0) return null;

  pool.sort((a, b) => a.t - b.t);
  const best = pool[0];

  let clampedU = THREE.MathUtils.clamp(best.u, -maxSpan, maxSpan);
  let clampedY = THREE.MathUtils.clamp(best.y, minY, maxY);
  if (gridSnap) {
    clampedU = Math.round(clampedU / 0.14) * 0.14;
    clampedY = Math.round(clampedY / 0.14) * 0.14;
  }

  if (best.wall === 'back') {
    return {
      x: Number(clampedU.toFixed(3)),
      y: Number(clampedY.toFixed(3)),
      z: -halfSize,
      rotY: 0,
      supportUid: undefined,
      supportLabel: 'Tường sau (tự do kéo mọi vị trí)',
    };
  }

  return {
    x: -halfSize,
    y: Number(clampedY.toFixed(3)),
    z: Number(clampedU.toFixed(3)),
    rotY: Math.PI / 2,
    supportUid: undefined,
    supportLabel: 'Tường trái (tự do kéo mọi vị trí)',
  };
}

function resolvePlacementRay(
  ray: THREE.Ray,
  items: PlacedItem[],
  draft: PlacingItemDraft,
  gridSnap: boolean,
  halfSize = ROOM_HALF_SIZE
): PlacementTarget | null {
  const movingCat = getCatalogItem(draft.kind);
  if (movingCat.placementType === 'wall') {
    return resolveWallPlacementRay(ray, draft, gridSnap, halfSize);
  }

  if (ray.direction.y >= -0.005) return null;

  const excludeUid = draft.mode === 'move' ? draft.uid : undefined;

  interface CandidateHit {
    t: number;
    x: number;
    y: number;
    z: number;
    supportUid?: string;
    supportLabel: string;
  }

  const candidates: CandidateHit[] = [];

  if (!movingCat.isRug && !movingCat.isPaintBucket) {
    for (const host of items) {
      if (excludeUid && isDescendantOf(items, host.uid, excludeUid)) continue;
      const hostCat = getCatalogItem(host.kind);
      if (hostCat.supportZones.length === 0) continue;

      const cos = Math.cos(host.rotY);
      const sin = Math.sin(host.rotY);

      for (const zone of hostCat.supportZones) {
        const planeY = host.y + zone.topY;
        const t = (planeY - ray.origin.y) / ray.direction.y;
        if (t <= 0.05) continue;

        const wx = ray.origin.x + ray.direction.x * t;
        const wz = ray.origin.z + ray.direction.z * t;

        const dx = wx - host.x;
        const dz = wz - host.z;
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;

        const pad = movingCat.category === 'decor' ? 0.03 : 0.01;
        if (
          lx >= zone.minX - pad &&
          lx <= zone.maxX + pad &&
          lz >= zone.minZ - pad &&
          lz <= zone.maxZ + pad
        ) {
          const clampedLx = THREE.MathUtils.clamp(lx, zone.minX, zone.maxX);
          const clampedLz = THREE.MathUtils.clamp(lz, zone.minZ, zone.maxZ);
          const finalWx = host.x + clampedLx * cos + clampedLz * sin;
          const finalWz = host.z - clampedLx * sin + clampedLz * cos;

          candidates.push({
            t,
            x: finalWx,
            y: planeY,
            z: finalWz,
            supportUid: host.uid,
            supportLabel: zone.label,
          });
        }
      }
    }
  }

  const floorT = (0 - ray.origin.y) / ray.direction.y;
  if (floorT > 0.05) {
    const fx = ray.origin.x + ray.direction.x * floorT;
    const fz = ray.origin.z + ray.direction.z * floorT;
    const halfMargin = Math.min(0.68, Math.max(movingCat.width, movingCat.depth) * 0.38);
    const limit = halfSize - halfMargin;
    candidates.push({
      t: floorT,
      x: THREE.MathUtils.clamp(fx, -limit, limit),
      y: 0,
      z: THREE.MathUtils.clamp(fz, -limit, limit),
      supportUid: undefined,
      supportLabel: 'Sàn nhà ấm áp',
    });
  }

  if (candidates.length === 0) return null;

  candidates.sort((a, b) => a.t - b.t);
  const best = candidates[0];

  let px = best.x;
  let pz = best.z;
  if (gridSnap) {
    px = Math.round(px / 0.14) * 0.14;
    pz = Math.round(pz / 0.14) * 0.14;
  }

  return {
    x: Number(px.toFixed(3)),
    y: Number(best.y.toFixed(3)),
    z: Number(pz.toFixed(3)),
    rotY: draft.rotY,
    supportUid: best.supportUid,
    supportLabel: best.supportLabel,
  };
}

function resolveSimObstaclePushForSize(
  sx: number,
  sz: number,
  items: PlacedItem[],
  radius = 0.145,
  halfSize = ROOM_HALF_SIZE
): { x: number; z: number } {
  const limit = halfSize - 0.19;
  let x = THREE.MathUtils.clamp(sx, -limit, limit);
  let z = THREE.MathUtils.clamp(sz, -limit, limit);

  for (let pass = 0; pass < 3; pass++) {
    let anyPush = false;
    for (const item of items) {
      if (item.y > 0.25) continue;
      const cat = getCatalogItem(item.kind);
      if (cat.isRug || cat.isPaintBucket || cat.placementType === 'wall') continue;

      const cos = Math.cos(item.rotY);
      const sin = Math.sin(item.rotY);
      const dx = x - item.x;
      const dz = z - item.z;

      const lx = dx * cos - dz * sin;
      const lz = dx * sin + dz * cos;

      const hw = cat.width * 0.5 + radius;
      const hd = cat.depth * 0.5 + radius;

      if (Math.abs(lx) < hw && Math.abs(lz) < hd) {
        anyPush = true;
        const penX = hw - Math.abs(lx);
        const penZ = hd - Math.abs(lz);
        let pushedLx = lx;
        let pushedLz = lz;
        if (penX < penZ) {
          pushedLx = lx >= 0 ? hw : -hw;
        } else {
          pushedLz = lz >= 0 ? hd : -hd;
        }
        x = THREE.MathUtils.clamp(item.x + pushedLx * cos + pushedLz * sin, -limit, limit);
        z = THREE.MathUtils.clamp(item.z - pushedLx * sin + pushedLz * cos, -limit, limit);
      }
    }
    if (!anyPush) break;
  }
  return { x, z };
}

function findBestApproachSpotForSize(
  item: PlacedItem,
  localOffsets: Array<[number, number]>,
  fromPos: THREE.Vector3,
  items: PlacedItem[],
  halfSize = ROOM_HALF_SIZE
): { x: number; z: number } {
  const cos = Math.cos(item.rotY);
  const sin = Math.sin(item.rotY);
  let bestSpot = resolveSimObstaclePushForSize(
    item.x + localOffsets[0][0] * cos + localOffsets[0][1] * sin,
    item.z - localOffsets[0][0] * sin + localOffsets[0][1] * cos,
    items,
    0.145,
    halfSize
  );
  let bestScore = Infinity;

  for (const [lx, lz] of localOffsets) {
    const rx = item.x + lx * cos + lz * sin;
    const rz = item.z - lx * sin + lz * cos;
    const pushed = resolveSimObstaclePushForSize(rx, rz, items, 0.145, halfSize);
    const pushPenalty = Math.hypot(pushed.x - rx, pushed.z - rz);
    if (pushPenalty > 0.42) continue;

    const path = findSmartPath(fromPos.x, fromPos.z, pushed.x, pushed.z, items, 0.145, halfSize);
    let len = pushPenalty * 2.5;
    let px = fromPos.x;
    let pz = fromPos.z;
    for (const wp of path) {
      len += Math.hypot(wp.x - px, wp.z - pz);
      px = wp.x;
      pz = wp.z;
    }
    if (len < bestScore) {
      bestScore = len;
      bestSpot = pushed;
    }
  }

  return bestSpot;
}

function animateHouseSimRig(
  rig: MySimRig3D,
  elapsed: number,
  action: MySimAction,
  interactionType: InteractionKind | null = null
) {
  const blinkCycle = elapsed % 3.7;
  const isBlinking =
    interactionType === 'bed' ||
    interactionType === 'kiss' ||
    (blinkCycle > 3.58 && blinkCycle < 3.69);
  rig.setBlinking(isBlinking);

  const hairSway = Math.sin(elapsed * 2.4) * 0.035;
  if (rig.pigtailLeft) {
    rig.pigtailLeft.rotation.z = hairSway;
    rig.pigtailLeft.rotation.x = Math.cos(elapsed * 1.9) * 0.025;
  }
  if (rig.pigtailRight) {
    rig.pigtailRight.rotation.z = -hairSway;
    rig.pigtailRight.rotation.x = Math.cos(elapsed * 1.9 + 0.5) * 0.025;
  }

  if (interactionType === 'chat' && action !== 'walk') {
    const gesture = Math.sin(elapsed * 5.2);
    const nod = Math.sin(elapsed * 3.1);
    rig.hipPivot.position.set(0, Math.abs(Math.sin(elapsed * 2.4)) * 0.01, 0);
    rig.hipPivot.rotation.set(0.02, gesture * 0.07, Math.sin(elapsed * 2.1) * 0.025);
    rig.headPivot.rotation.set(0.04 + nod * 0.05, gesture * 0.08, nod * 0.04);
    rig.leftLegPivot.rotation.set(0, 0, -0.02);
    rig.rightLegPivot.rotation.set(0, 0, 0.02);
    rig.leftArmPivot.rotation.set(-0.56 + gesture * 0.24, 0, -0.26 - gesture * 0.08);
    rig.rightArmPivot.rotation.set(-0.68 - gesture * 0.28, 0, 0.28 + gesture * 0.08);
    return;
  }

  if (interactionType === 'hug' && action !== 'walk') {
    const sway = Math.sin(elapsed * 2.4);
    rig.hipPivot.position.set(0, Math.abs(sway) * 0.01, 0);
    rig.hipPivot.rotation.set(0.08, 0, sway * 0.035);
    rig.headPivot.rotation.set(0.10, 0.12, 0.14 + sway * 0.02);
    rig.leftLegPivot.rotation.set(0, 0, -0.03);
    rig.rightLegPivot.rotation.set(0, 0, 0.03);
    rig.leftArmPivot.rotation.set(-1.12, 0, 0.34);
    rig.rightArmPivot.rotation.set(-1.12, 0, -0.34);
    return;
  }

  if (interactionType === 'kiss' && action !== 'walk') {
    const breath = Math.sin(elapsed * 1.8);
    rig.hipPivot.position.set(0, breath * 0.005, 0);
    rig.hipPivot.rotation.set(0.10, 0, 0);
    rig.headPivot.rotation.set(-0.04, 0, 0.11);
    rig.leftLegPivot.rotation.set(0, 0, -0.02);
    rig.rightLegPivot.rotation.set(0, 0, 0.02);
    rig.leftArmPivot.rotation.set(-0.74, 0, 0.26);
    rig.rightArmPivot.rotation.set(-0.74, 0, -0.26);
    return;
  }

  if (interactionType === 'slow-dance' && action !== 'walk') {
    const waltz = Math.sin(elapsed * 2.1);
    const sway = Math.cos(elapsed * 2.1);
    rig.hipPivot.position.set(0, Math.abs(waltz) * 0.014, 0);
    rig.hipPivot.rotation.set(0.05, waltz * 0.16, sway * 0.055);
    rig.headPivot.rotation.set(0.06, -waltz * 0.08, 0.10 + sway * 0.03);
    rig.leftLegPivot.rotation.set(waltz * 0.12, 0, -0.04);
    rig.rightLegPivot.rotation.set(-waltz * 0.12, 0, 0.04);
    rig.leftArmPivot.rotation.set(-0.96, 0, 0.28 + sway * 0.04);
    rig.rightArmPivot.rotation.set(-0.96, 0, -0.28 - sway * 0.04);
    return;
  }

  if (interactionType === 'whisper' && action !== 'walk') {
    const breath = Math.sin(elapsed * 1.9);
    rig.hipPivot.position.set(0, breath * 0.006, 0);
    rig.hipPivot.rotation.set(0.06, 0.12, 0.04);
    rig.headPivot.rotation.set(0.08, 0.14, 0.16);
    rig.leftLegPivot.rotation.set(0, 0, -0.02);
    rig.rightLegPivot.rotation.set(0, 0, 0.02);
    rig.leftArmPivot.rotation.set(-0.62, 0, 0.22);
    rig.rightArmPivot.rotation.set(-0.84, 0, -0.26);
    return;
  }

  if (
    (interactionType === 'hold-hands-left' || interactionType === 'hold-hands-right') &&
    action !== 'walk'
  ) {
    const sway = Math.sin(elapsed * 2.8);
    const bounce = Math.abs(Math.sin(elapsed * 2.2)) * 0.012;
    rig.hipPivot.position.set(0, bounce, 0);
    rig.hipPivot.rotation.set(0, interactionType === 'hold-hands-left' ? 0.14 : -0.14, sway * 0.025);
    rig.headPivot.rotation.set(
      0.03,
      interactionType === 'hold-hands-left' ? 0.18 : -0.18,
      interactionType === 'hold-hands-left' ? -0.05 : 0.05
    );
    rig.leftLegPivot.rotation.set(0, 0, -0.02);
    rig.rightLegPivot.rotation.set(0, 0, 0.02);
    if (interactionType === 'hold-hands-left') {
      rig.leftArmPivot.rotation.set(0.05, 0, -0.24 - sway * 0.02);
      rig.rightArmPivot.rotation.set(-0.22, 0, 0.46 + sway * 0.03);
    } else {
      rig.leftArmPivot.rotation.set(-0.22, 0, -0.46 - sway * 0.03);
      rig.rightArmPivot.rotation.set(0.05, 0, 0.24 + sway * 0.02);
    }
    return;
  }

  if (interactionType === 'pet-sit' && action !== 'walk') {
    const stroke = Math.sin(elapsed * 4.5);
    rig.hipPivot.position.set(0, -0.265, -0.02);
    rig.hipPivot.rotation.set(0.14, 0, Math.sin(elapsed * 1.4) * 0.02);
    rig.headPivot.rotation.set(0.24, Math.sin(elapsed * 1.6) * 0.06, 0.06);
    rig.leftLegPivot.rotation.set(-Math.PI * 0.46, 0.12, -0.14);
    rig.rightLegPivot.rotation.set(-Math.PI * 0.46, -0.12, 0.14);
    rig.leftArmPivot.rotation.set(-0.34, 0, -0.24);
    rig.rightArmPivot.rotation.set(-0.92 + stroke * 0.16, 0, -0.16);
    return;
  }

  if (interactionType === 'bed' && action !== 'walk') {
    const breath = Math.sin(elapsed * 1.65);
    rig.hipPivot.position.set(0, 0.042 + breath * 0.003, 0);
    rig.hipPivot.rotation.set(-Math.PI * 0.482, 0, Math.sin(elapsed * 0.7) * 0.010);
    rig.headPivot.rotation.set(0.14, Math.sin(elapsed * 0.75) * 0.04, 0.02);
    rig.leftArmPivot.rotation.set(0.06, 0, -0.14 - breath * 0.012);
    rig.rightArmPivot.rotation.set(0.06, 0, 0.14 + breath * 0.012);
    return;
  }

  if (interactionType === 'bathtub' && action !== 'walk') {
    const bob = Math.sin(elapsed * 2.1);
    rig.hipPivot.position.set(0, -0.145 + bob * 0.008, 0.06);
    rig.hipPivot.rotation.set(
      -0.34 + Math.sin(elapsed * 1.4) * 0.02,
      Math.sin(elapsed * 0.9) * 0.03,
      0
    );
    rig.headPivot.rotation.set(
      0.22 + Math.sin(elapsed * 1.6) * 0.035,
      Math.sin(elapsed * 1.1) * 0.1,
      Math.sin(elapsed * 1.3) * 0.03
    );
    rig.leftLegPivot.rotation.set(-0.92 + Math.sin(elapsed * 2.2) * 0.04, 0, -0.06);
    rig.rightLegPivot.rotation.set(-0.92 - Math.sin(elapsed * 2.2) * 0.04, 0, 0.06);
    rig.leftArmPivot.rotation.set(0.26 + Math.sin(elapsed * 2.0) * 0.05, 0, -0.46);
    rig.rightArmPivot.rotation.set(0.26 - Math.sin(elapsed * 2.0) * 0.05, 0, 0.46);
    return;
  }

  if (interactionType === 'shower' && action !== 'walk') {
    const wash = Math.sin(elapsed * 4.4);
    rig.hipPivot.position.set(0, Math.abs(Math.sin(elapsed * 2.2)) * 0.012, 0);
    rig.hipPivot.rotation.set(0, Math.sin(elapsed * 1.3) * 0.08, Math.sin(elapsed * 2.1) * 0.025);
    rig.headPivot.rotation.set(-0.08 + Math.sin(elapsed * 2.5) * 0.04, Math.sin(elapsed * 1.7) * 0.10, 0);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
    rig.leftArmPivot.rotation.set(-0.85 + wash * 0.22, 0, -0.58 + wash * 0.15);
    rig.rightArmPivot.rotation.set(-0.85 - wash * 0.22, 0, 0.58 - wash * 0.15);
    return;
  }

  if (interactionType === 'cook' && action !== 'walk') {
    const stir = Math.sin(elapsed * 6.5);
    rig.hipPivot.position.set(0, Math.abs(Math.sin(elapsed * 3.2)) * 0.012, 0);
    rig.hipPivot.rotation.set(0.05, Math.sin(elapsed * 2.5) * 0.04, 0);
    rig.headPivot.rotation.set(0.14, Math.sin(elapsed * 2.1) * 0.06, 0);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
    rig.leftArmPivot.rotation.set(-0.92 + stir * 0.12, 0, -0.22);
    rig.rightArmPivot.rotation.set(-1.05 - stir * 0.28, stir * 0.18, 0.22);
    return;
  }

  if (interactionType === 'eat' && action !== 'walk') {
    const bite = Math.sin(elapsed * 5.2);
    rig.hipPivot.position.set(0, Math.abs(Math.sin(elapsed * 2.6)) * 0.01, 0);
    rig.hipPivot.rotation.set(0, 0, 0);
    rig.headPivot.rotation.set(0.08 + Math.max(0, bite) * 0.10, 0, 0);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
    rig.leftArmPivot.rotation.set(-0.42, 0, -0.22);
    rig.rightArmPivot.rotation.set(-1.12 + bite * 0.28, 0, 0.24);
    return;
  }

  if (interactionType === 'piano' && action !== 'walk') {
    const play = Math.sin(elapsed * 9.5);
    rig.hipPivot.position.set(0, Math.abs(Math.sin(elapsed * 3.0)) * 0.012, 0);
    rig.hipPivot.rotation.set(0.06, Math.sin(elapsed * 2.0) * 0.05, Math.sin(elapsed * 2.2) * 0.03);
    rig.headPivot.rotation.set(0.10, Math.sin(elapsed * 2.2) * 0.10, Math.sin(elapsed * 3.0) * 0.04);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
    rig.leftArmPivot.rotation.set(-0.95 + play * 0.18, 0, -0.28);
    rig.rightArmPivot.rotation.set(-0.95 - play * 0.18, 0, 0.28);
    return;
  }

  if (
    (interactionType === 'seat' ||
      interactionType === 'toilet' ||
      interactionType === 'sofa-lean') &&
    action !== 'walk'
  ) {
    const breath = Math.sin(elapsed * 2.1);
    const wave = Math.sin(elapsed * 7.2);
    const isLeaning = interactionType === 'sofa-lean';
    rig.hipPivot.position.set(0, -0.276 + Math.abs(breath) * 0.004, -0.028);
    rig.hipPivot.rotation.set(
      -0.04,
      isLeaning ? -0.08 : Math.sin(elapsed * 0.8) * 0.03,
      isLeaning ? 0.24 : 0
    );
    rig.headPivot.rotation.set(
      0.04 + Math.sin(elapsed * 1.3) * 0.025,
      isLeaning ? -0.14 : Math.sin(elapsed * 0.9) * 0.06,
      isLeaning ? 0.18 : Math.sin(elapsed * 1.1) * 0.025
    );
    rig.leftLegPivot.rotation.set(-Math.PI * 0.46, 0, -0.05);
    rig.rightLegPivot.rotation.set(-Math.PI * 0.46, 0, 0.05);
    if (action === 'wave') {
      rig.leftArmPivot.rotation.set(-0.32, 0, -0.22);
      rig.rightArmPivot.rotation.set(-0.22, 0, 2.35 + wave * 0.25);
    } else if (action === 'cheer') {
      rig.leftArmPivot.rotation.set(0.12, 0, -2.35 + Math.sin(elapsed * 5.6) * 0.22);
      rig.rightArmPivot.rotation.set(0.12, 0, 2.35 + Math.sin(elapsed * 5.6) * 0.22);
    } else if (isLeaning) {
      rig.leftArmPivot.rotation.set(-0.42, 0, 0.12);
      rig.rightArmPivot.rotation.set(-0.32, 0, 0.18);
    } else {
      rig.leftArmPivot.rotation.set(-0.36, 0, -0.22 - breath * 0.015);
      rig.rightArmPivot.rotation.set(-0.36, 0, 0.22 + breath * 0.015);
    }
    return;
  }

  rig.hipPivot.position.z = 0;

  if (action === 'walk') {
    const stride = elapsed * 8.2;
    const swing = Math.sin(stride);
    const hop = Math.abs(Math.cos(stride));
    rig.hipPivot.position.y = hop * 0.035;
    rig.hipPivot.rotation.set(0.04, swing * 0.06, 0);
    rig.headPivot.rotation.set(-0.02, 0, swing * 0.03);
    const itemOut = rig.hasHandItem ? 0.20 : 0;
    rig.leftArmPivot.rotation.set(swing * 0.58, 0, -0.34);
    rig.rightArmPivot.rotation.set(-swing * (rig.hasHandItem ? 0.34 : 0.58) - (rig.hasHandItem ? 0.12 : 0), 0, 0.34 + itemOut);
    rig.leftLegPivot.rotation.set(-swing * 0.54, 0, 0);
    rig.rightLegPivot.rotation.set(swing * 0.54, 0, 0);
  } else if (action === 'wave') {
    const wave = Math.sin(elapsed * 7.2);
    rig.hipPivot.position.y = Math.abs(Math.sin(elapsed * 3.6)) * 0.015;
    rig.hipPivot.rotation.set(0, 0.06, Math.sin(elapsed * 3.6) * 0.02);
    rig.headPivot.rotation.set(-0.04, 0.06, -0.05 + wave * 0.03);
    rig.leftArmPivot.rotation.set(0.06, 0, -0.34);
    rig.rightArmPivot.rotation.set(-0.22, 0, 2.35 + wave * 0.25);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
  } else if (action === 'cheer') {
    const bounce = Math.abs(Math.sin(elapsed * 5.6));
    const sway = Math.sin(elapsed * 2.8);
    rig.hipPivot.position.y = bounce * 0.085;
    rig.hipPivot.rotation.set(0, sway * 0.14, sway * 0.05);
    rig.headPivot.rotation.set(bounce * 0.05, -sway * 0.08, -sway * 0.06);
    rig.leftArmPivot.rotation.set(0.12, 0, -2.35 + Math.sin(elapsed * 5.6) * 0.22);
    rig.rightArmPivot.rotation.set(0.12, 0, 2.35 + Math.sin(elapsed * 5.6) * 0.22);
    rig.leftLegPivot.rotation.set(Math.max(0, sway) * 0.24, 0, -0.04);
    rig.rightLegPivot.rotation.set(Math.max(0, -sway) * 0.24, 0, 0.04);
  } else {
    const breath = Math.sin(elapsed * 2.2);
    rig.hipPivot.position.y = Math.abs(breath) * 0.010;
    rig.hipPivot.rotation.set(0, Math.sin(elapsed * 0.85) * 0.04, 0);
    rig.headPivot.rotation.set(
      Math.sin(elapsed * 1.4) * 0.025,
      Math.sin(elapsed * 0.9) * 0.055,
      Math.sin(elapsed * 1.1) * 0.025
    );
    const itemOut = rig.hasHandItem ? 0.22 : 0;
    const itemFwd = rig.hasHandItem ? -0.10 : 0;
    rig.leftArmPivot.rotation.set(0.05, 0, -0.26 - breath * 0.02);
    rig.rightArmPivot.rotation.set(0.05 + itemFwd, 0, 0.26 + itemOut + breath * 0.02);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
  }
}

export function MySimsHouseViewport3D({
  activeRoom,
  houseState,
  simConfig,
  partnerConfig,
  puppyConfig,
  controlledSim = 'player',
  companionMode = 'free',
  simRooms = { player: 'living', partner: 'dining', pet: 'living' },
  autonomousDesiredActivity = null,
  playerNeeds = DEFAULT_SIM_NEEDS,
  partnerNeeds = DEFAULT_SIM_NEEDS,
  simAction,
  mode,
  selectedUid,
  placingItem,
  gridSnap,
  cookingActive = false,
  cookingSignal,
  sleepSignal,
  socialPulse,
  speechBubbles,
  tvToggleSignal,
  onSelectItem,
  onCommitPlacement,
  onCancelPlacement,
  onHoverSupportChange,
  onRotatePlacing,
  onNearTvStateChange,
  onNearSwitchChange,
  onNearLampChange,
  onToggleRoomLight,
  onToggleItemLamp,
  onPartnerClick,
  onPuppyClick,
  onCookingAreaClick,
  onSimActivityChange,
  onAutonomousActivityChange,
  onItemConsumed,
  onWebGLReady,
  onSceneReady,
}: MySimsHouseViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const playerBubbleRef = useRef<HTMLDivElement | null>(null);
  const partnerBubbleRef = useRef<HTMLDivElement | null>(null);
  const puppyBubbleRef = useRef<HTMLDivElement | null>(null);

  const activeRoomRef = useRef(activeRoom);
  activeRoomRef.current = activeRoom;

  const houseStateRef = useRef(houseState);
  houseStateRef.current = houseState;

  const simConfigRef = useRef(simConfig);
  simConfigRef.current = simConfig;

  const partnerConfigRef = useRef(partnerConfig);
  partnerConfigRef.current = partnerConfig;

  const puppyConfigRef = useRef(puppyConfig);
  puppyConfigRef.current = puppyConfig;

  const controlledSimRef = useRef<ControlledSim>(controlledSim);
  controlledSimRef.current = controlledSim;

  const companionModeRef = useRef<CompanionMode>(companionMode);
  companionModeRef.current = companionMode;

  const simRoomsRef = useRef<SimRoomsMap>(simRooms);
  simRoomsRef.current = simRooms;

  const autonomousDesiredActivityRef = useRef<SimActivityKind | null>(autonomousDesiredActivity);
  autonomousDesiredActivityRef.current = autonomousDesiredActivity;

  const playerNeedsRef = useRef<SimNeeds>(playerNeeds);
  playerNeedsRef.current = playerNeeds;

  const partnerNeedsRef = useRef<SimNeeds>(partnerNeeds);
  partnerNeedsRef.current = partnerNeeds;

  const simActionRef = useRef(simAction);
  simActionRef.current = simAction;

  const modeRef = useRef(mode);
  modeRef.current = mode;

  const selectedUidRef = useRef(selectedUid);
  selectedUidRef.current = selectedUid;

  const placingItemRef = useRef(placingItem);
  placingItemRef.current = placingItem;

  const gridSnapRef = useRef(gridSnap);
  gridSnapRef.current = gridSnap;

  const cookingActiveRef = useRef(cookingActive);
  cookingActiveRef.current = cookingActive;

  const speechBubblesRef = useRef(speechBubbles);
  speechBubblesRef.current = speechBubbles;

  const callbacksRef = useRef({
    onSelectItem,
    onCommitPlacement,
    onCancelPlacement,
    onHoverSupportChange,
    onRotatePlacing,
    onNearTvStateChange,
    onNearSwitchChange,
    onNearLampChange,
    onToggleRoomLight,
    onToggleItemLamp,
    onPartnerClick,
    onPuppyClick,
    onCookingAreaClick,
    onSimActivityChange,
    onAutonomousActivityChange,
    onItemConsumed,
    onWebGLReady,
    onSceneReady,
  });
  callbacksRef.current = {
    onSelectItem,
    onCommitPlacement,
    onCancelPlacement,
    onHoverSupportChange,
    onRotatePlacing,
    onNearTvStateChange,
    onNearSwitchChange,
    onNearLampChange,
    onToggleRoomLight,
    onToggleItemLamp,
    onPartnerClick,
    onPuppyClick,
    onCookingAreaClick,
    onSimActivityChange,
    onAutonomousActivityChange,
    onItemConsumed,
    onWebGLReady,
    onSceneReady,
  };

  const syncRoomRef = useRef<(() => void) | null>(null);
  const syncSimRef = useRef<(() => void) | null>(null);
  const syncPartnerRef = useRef<(() => void) | null>(null);
  const syncPuppyRef = useRef<(() => void) | null>(null);
  const syncPlumbobOwnerRef = useRef<(() => void) | null>(null);
  const syncPreviewRef = useRef<(() => void) | null>(null);
  const resetSimSpawnRef = useRef<((roomId: HouseRoomId) => void) | null>(null);
  const syncPresenceRef = useRef<(() => void) | null>(null);
  const toggleTvByUidRef = useRef<((uid: string) => void) | null>(null);
  const triggerCookWalkRef = useRef<(() => void) | null>(null);
  const triggerSleepWalkRef = useRef<(() => void) | null>(null);
  const triggerSocialPulseRef = useRef<((type: SocialPulseType) => void) | null>(null);
  const lastPreviewTargetRef = useRef<PlacementTarget | null>(null);

  useEffect(() => {
    syncRoomRef.current?.();
  }, [houseState, selectedUid, mode]);

  useEffect(() => {
    resetSimSpawnRef.current?.(activeRoom);
  }, [activeRoom]);

  useEffect(() => {
    syncPresenceRef.current?.();
  }, [simRooms, autonomousDesiredActivity, controlledSim]);

  useEffect(() => {
    syncSimRef.current?.();
  }, [simConfig]);

  useEffect(() => {
    syncPartnerRef.current?.();
  }, [partnerConfig]);

  useEffect(() => {
    syncPlumbobOwnerRef.current?.();
  }, [controlledSim]);

  useEffect(() => {
    syncPuppyRef.current?.();
  }, [puppyConfig]);

  useEffect(() => {
    syncPreviewRef.current?.();
  }, [placingItem, mode]);

  useEffect(() => {
    if (tvToggleSignal?.uid) {
      toggleTvByUidRef.current?.(tvToggleSignal.uid);
    }
  }, [tvToggleSignal]);

  useEffect(() => {
    if (cookingSignal) {
      triggerCookWalkRef.current?.();
    }
  }, [cookingSignal]);

  useEffect(() => {
    if (sleepSignal) {
      triggerSleepWalkRef.current?.();
    }
  }, [sleepSignal]);

  useEffect(() => {
    if (socialPulse) {
      triggerSocialPulseRef.current?.(socialPulse.type);
    }
  }, [socialPulse]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    let setup: ReturnType<typeof createSafeWebGLRenderer>;
    try {
      setup = createSafeWebGLRenderer(width, height);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Thiết bị không hỗ trợ WebGL để hiển thị căn nhà MySims 3D.'
      );
      return;
    }

    const { renderer, isWebGL2, isSoftwareGl, modeLabel, afterDraw } = setup;
    const enableShadows = renderer.shadowMap.enabled;
    const maxAnisotropy = isWebGL2 ? renderer.capabilities.getMaxAnisotropy() : 2;
    const canvasEl = renderer.domElement;
    container.innerHTML = '';
    container.appendChild(canvasEl);
    callbacksRef.current.onWebGLReady?.(modeLabel);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setErrorMsg('Kết nối đồ họa 3D tạm gián đoạn. Vui lòng tải lại trang.');
    };
    const handleContextRestored = () => setErrorMsg(null);
    canvasEl.addEventListener('webglcontextlost', handleContextLost);
    canvasEl.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#2E2219');
    scene.fog = new THREE.Fog('#2E2219', 42.0, 88.0);

    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
    } catch {
      // Safe WebGL1 fallback
    }

    const camera = new THREE.PerspectiveCamera(
      38,
      width / Math.max(1, height),
      0.28,
      26
    );
    camera.position.set(3.15, 2.75, 3.65);

    const controls = new OrbitControls(camera, canvasEl);
    controls.target.set(HOUSE_CAM_CENTER_X, HOUSE_CAM_CENTER_Y, HOUSE_CAM_CENTER_Z);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.screenSpacePanning = false;
    controls.zoomSpeed = 0.82;
    controls.rotateSpeed = 0.85;
    controls.panSpeed = 0.75;
    let currentRoomHalfSize = getRoomHalfSize(activeRoomRef.current);
    const resolveSimObstaclePush = (
      sx: number,
      sz: number,
      items: PlacedItem[],
      radius = 0.145
    ) => resolveSimObstaclePushForSize(sx, sz, items, radius, currentRoomHalfSize);
    const findBestApproachSpot = (
      item: PlacedItem,
      localOffsets: Array<[number, number]>,
      fromPos: THREE.Vector3,
      items: PlacedItem[]
    ) => findBestApproachSpotForSize(item, localOffsets, fromPos, items, currentRoomHalfSize);

    controls.minDistance = HOUSE_CAM_MIN_DIST;
    controls.maxDistance = getHouseCamMaxDist(currentRoomHalfSize);
    controls.minPolarAngle = 0.36;
    controls.maxPolarAngle = Math.PI * 0.445;
    controls.minAzimuthAngle = -0.18;
    controls.maxAzimuthAngle = Math.PI * 0.66;

    const hemiLight = new THREE.HemisphereLight('#FFF5DF', '#9E7454', 1.12);
    scene.add(hemiLight);

    const sunKeyLight = new THREE.DirectionalLight('#FFEED0', 1.15);
    sunKeyLight.position.set(2.4, 4.2, 2.8);
    if (enableShadows) {
      sunKeyLight.castShadow = true;
      const shadowRes = isWebGL2 && !isSoftwareGl ? 1024 : 512;
      sunKeyLight.shadow.mapSize.set(shadowRes, shadowRes);
      sunKeyLight.shadow.camera.near = 0.5;
      sunKeyLight.shadow.camera.far = 13.5;
      sunKeyLight.shadow.camera.left = -3.6;
      sunKeyLight.shadow.camera.right = 3.6;
      sunKeyLight.shadow.camera.top = 3.6;
      sunKeyLight.shadow.camera.bottom = -3.6;
      sunKeyLight.shadow.bias = -0.00055;
      sunKeyLight.shadow.normalBias = 0.045;
    }
    scene.add(sunKeyLight);

    const fillLight = new THREE.DirectionalLight('#FFDFA8', 0.42);
    fillLight.position.set(-1.5, 1.8, 3.0);
    scene.add(fillLight);

    const lampLightA = new THREE.PointLight('#FFCF7D', 1.35, 5.2, 1.55);
    lampLightA.position.set(0.05, 1.0, 0.25);
    scene.add(lampLightA);

    const lampLightB = new THREE.PointLight('#FFCF7D', 0, 4.6, 1.65);
    lampLightB.position.set(-0.6, 1.2, -0.6);
    scene.add(lampLightB);

    let shell: HouseShellHandle = buildMySimsHouseShell(
      houseStateRef.current.wallpaper,
      houseStateRef.current.floor,
      maxAnisotropy,
      enableShadows,
      currentRoomHalfSize
    );
    scene.add(shell.group);

    const ensureShellForRoom = (roomId: HouseRoomId) => {
      const targetHalf = getRoomHalfSize(roomId);
      if (Math.abs(targetHalf - currentRoomHalfSize) < 0.01) return;
      currentRoomHalfSize = targetHalf;
      controls.maxDistance = getHouseCamMaxDist(currentRoomHalfSize);
      scene.remove(shell.group);
      shell.dispose();
      shell = buildMySimsHouseShell(
        houseStateRef.current.wallpaper,
        houseStateRef.current.floor,
        maxAnisotropy,
        enableShadows,
        currentRoomHalfSize
      );
      shell.setSwitchState(
        houseStateRef.current.roomLightOn !== false,
        houseStateRef.current.roomLightColor || '#FFF4DE'
      );
      scene.add(shell.group);
    };
    const _camInitOffset = new THREE.Vector3();

    // Symmetric Dual-Sim Actor State ('player' | 'partner') + 3D Pet
    const initialRoomSpec =
      ROOM_OPTIONS.find((r) => r.id === activeRoomRef.current) || ROOM_OPTIONS[0];
    const safeInitialSpawn = resolveSimObstaclePush(
      initialRoomSpec.simSpawn[0],
      initialRoomSpec.simSpawn[1],
      houseStateRef.current.items
    );
    const partnerSpawn = resolveSimObstaclePush(
      initialRoomSpec.simSpawn[0] - 0.72,
      initialRoomSpec.simSpawn[1] - 0.45,
      houseStateRef.current.items
    );

    interface SimActor {
      slot: ControlledSim;
      pos: THREE.Vector3;
      yaw: number;
      walkTarget: THREE.Vector3 | null;
      pathQueue: NavWaypoint[];
      pendingInteraction: InteractionPose | null;
      activeInteraction: InteractionPose | null;
      pendingTvToggleUid: string | null;
      pendingLampToggleUid: string | null;
      pendingSwitchToggle: boolean;
      pendingConsumeItem: { kind: FurnitureKind; uid: string } | null;
      nextDecisionAt: number;
      stuckTimer: number;
      tempPose: MySimAction | null;
      tempPoseUntil: number;
      lastReportedActivity: SimActivityKind | null;
      rig: MySimRig3D | null;
    }

    const actors: Record<ControlledSim, SimActor> = {
      player: {
        slot: 'player',
        pos: new THREE.Vector3(safeInitialSpawn.x, 0, safeInitialSpawn.z),
        yaw: -0.35,
        walkTarget: null,
        pathQueue: [],
        pendingInteraction: null,
        activeInteraction: null,
        pendingTvToggleUid: null,
        pendingLampToggleUid: null,
        pendingSwitchToggle: false,
        pendingConsumeItem: null,
        nextDecisionAt: 2.8,
        stuckTimer: 0,
        tempPose: null,
        tempPoseUntil: 0,
        lastReportedActivity: null,
        rig: null,
      },
      partner: {
        slot: 'partner',
        pos: new THREE.Vector3(partnerSpawn.x, 0, partnerSpawn.z),
        yaw: 0.45,
        walkTarget: null,
        pathQueue: [],
        pendingInteraction: null,
        activeInteraction: null,
        pendingTvToggleUid: null,
        pendingLampToggleUid: null,
        pendingSwitchToggle: false,
        pendingConsumeItem: null,
        nextDecisionAt: 2.0,
        stuckTimer: 0,
        tempPose: null,
        tempPoseUntil: 0,
        lastReportedActivity: null,
        rig: null,
      },
    };

    const getControlledActor = () => actors.player;
    const getAutonomousActor = () => actors.partner;

    getHouseCamDefaultOffset(currentRoomHalfSize, _camInitOffset);
    computeHousePlayTarget(
      actors.player.pos,
      _camInitOffset.length(),
      _houseCamDesired,
      currentRoomHalfSize
    );
    controls.target.copy(_houseCamDesired);
    camera.position.copy(_houseCamDesired).add(_camInitOffset);
    controls.update();

    const tvOnMap = new Map<string, boolean>();
    const washingOnMap = new Map<string, boolean>();
    let lastNearTvKey = '';
    let lastNearSwitchVal: boolean | null = null;
    let lastNearLampKey = '';
    const keysDown = new Set<string>();

    // Pet autonomous state
    const puppySpawn = resolveSimObstaclePush(
      initialRoomSpec.simSpawn[0] + 0.52,
      initialRoomSpec.simSpawn[1] - 0.18,
      houseStateRef.current.items,
      0.16
    );
    const puppyPos = new THREE.Vector3(puppySpawn.x, 0, puppySpawn.z);
    let puppyYaw = -0.7;
    let puppyTarget: THREE.Vector3 | null = null;
    let puppyPathQueue: NavWaypoint[] = [];
    let puppyNextDecisionAt = 1.6;
    let puppyAnimState: PuppyAnimState = 'idle';
    let puppyStateUntil = 0;

    const clearActorWalk = (actor: SimActor) => {
      actor.walkTarget = null;
      actor.pathQueue = [];
      actor.stuckTimer = 0;
    };

    const setActorPath = (actor: SimActor, gx: number, gz: number) => {
      const path = findSmartPath(
        actor.pos.x,
        actor.pos.z,
        gx,
        gz,
        houseStateRef.current.items,
        0.145,
        currentRoomHalfSize
      );
      actor.pathQueue = path;
      actor.stuckTimer = 0;
      const first = path[0];
      actor.walkTarget = first ? new THREE.Vector3(first.x, 0, first.z) : null;
    };

    const setPuppyPath = (gx: number, gz: number) => {
      const path = findSmartPath(
        puppyPos.x,
        puppyPos.z,
        gx,
        gz,
        houseStateRef.current.items,
        0.16,
        currentRoomHalfSize
      );
      puppyPathQueue = path;
      const first = path[0];
      puppyTarget = first ? new THREE.Vector3(first.x, 0, first.z) : null;
    };

    const toPublicActivity = (kind: InteractionKind | null): SimActivityKind | null => {
      if (!kind) return null;
      if (
        kind === 'chat' ||
        kind === 'hug' ||
        kind === 'kiss' ||
        kind === 'hold-hands-left' ||
        kind === 'hold-hands-right' ||
        kind === 'slow-dance' ||
        kind === 'whisper'
      ) {
        return null;
      }
      if (kind === 'sofa-lean') return 'seat';
      return kind;
    };

    const reportActorActivity = (actor: SimActor, kind: InteractionKind | null) => {
      const pub = toPublicActivity(kind);
      if (actor.lastReportedActivity !== pub) {
        actor.lastReportedActivity = pub;
        if (actor.slot === controlledSimRef.current) {
          callbacksRef.current.onSimActivityChange?.(pub);
        } else {
          callbacksRef.current.onAutonomousActivityChange?.(actor.slot, pub);
        }
      }
    };

    const exitActorInteraction = (actor: SimActor) => {
      if (!actor.activeInteraction) return;
      const cur = actor.activeInteraction;
      if (cur.type === 'bathtub' || cur.type === 'shower') {
        actor.rig?.setBathing(false);
        const h = mountedMap.get(cur.uid)?.handle;
        h?.setBathtubActive?.(false);
        h?.setShowerActive?.(false);
      } else if (cur.type === 'bed') {
        actor.rig?.setSleeping(false);
        mountedMap.get(cur.uid)?.handle.setBedOccupied?.(false);
      }
      const keepSpot =
        cur.type === 'seat' ||
        cur.type === 'sofa-lean' ||
        cur.type === 'pet-sit' ||
        cur.type === 'chat' ||
        cur.type === 'hug' ||
        cur.type === 'kiss' ||
        cur.type === 'slow-dance' ||
        cur.type === 'whisper' ||
        cur.type === 'hold-hands-left' ||
        cur.type === 'hold-hands-right';
      const exitX = keepSpot ? actor.pos.x : cur.approachX;
      const exitZ = keepSpot ? actor.pos.z : cur.approachZ;
      const safe = resolveSimObstaclePush(exitX, exitZ, houseStateRef.current.items);
      actor.pos.set(safe.x, 0, safe.z);
      actor.activeInteraction = null;
      reportActorActivity(actor, null);
    };

    const enterActorInteraction = (actor: SimActor, pose: InteractionPose) => {
      actor.activeInteraction = pose;
      actor.pos.set(pose.x, pose.y, pose.z);
      actor.yaw = pose.yaw;
      if (pose.type === 'bathtub') {
        actor.rig?.setSleeping(false);
        actor.rig?.setBathing(true);
        mountedMap.get(pose.uid)?.handle.setBathtubActive?.(true);
      } else if (pose.type === 'shower') {
        actor.rig?.setSleeping(false);
        actor.rig?.setBathing(true);
        mountedMap.get(pose.uid)?.handle.setShowerActive?.(true);
      } else if (pose.type === 'bed') {
        actor.rig?.setBathing(false);
        actor.rig?.setSleeping(true);
        mountedMap.get(pose.uid)?.handle.setBedOccupied?.(true);
      } else {
        actor.rig?.setBathing(false);
        actor.rig?.setSleeping(false);
      }
      reportActorActivity(actor, pose.type);
    };

    const buildSnapshotPoseForActivity = (
      desired: SimActivityKind | null,
      items: PlacedItem[],
      refPos: THREE.Vector3
    ): InteractionPose | null => {
      if (desired === 'toilet') {
        const t = items.find((i) => i.kind === 'toilet-cute');
        if (t) return computeToiletPose(t);
      }
      if (desired === 'bathtub' || desired === 'shower') {
        const b =
          items.find((i) => i.kind === 'cozy-bathtub') ||
          items.find((i) => i.kind === 'glass-shower');
        if (b) return computeBathOrShowerPose(b);
      }
      if (desired === 'bed') {
        const bed = items.find((i) => i.kind === 'cozy-bed');
        if (bed) return computeBedPose(bed);
      }
      if (desired === 'cook') {
        const st =
          items.find((i) => i.kind === 'stove-retro') ||
          items.find((i) => i.kind === 'kitchen-counter') ||
          items.find((i) => i.kind === 'coffee-bar');
        if (st) {
          const p = computeFrontWorkPose(st, 'cook', 0.58, 0);
          const safe = resolveSimObstaclePush(p.x, p.z, items);
          return { ...p, approachX: safe.x, approachZ: safe.z, x: safe.x, z: safe.z };
        }
      }
      if (desired === 'eat') {
        const ed = items.find((i) => EDIBLE_KINDS.has(i.kind));
        if (ed) {
          const p = computeFrontWorkPose(ed, 'eat', 0.56, 0);
          const safe = resolveSimObstaclePush(p.x, p.z, items);
          return { ...p, approachX: safe.x, approachZ: safe.z, x: safe.x, z: safe.z };
        }
      }
      if (desired === 'piano' || desired === 'pc') {
        const obj =
          desired === 'pc'
            ? items.find((i) => i.kind === 'desktop-pc')
            : items.find((i) => i.kind === 'upright-piano') ||
              items.find((i) => i.kind === 'guitar-stand');
        if (obj) {
          const p = computeFrontWorkPose(obj, desired, 0.58, 0);
          const safe = resolveSimObstaclePush(p.x, p.z, items);
          return { ...p, approachX: safe.x, approachZ: safe.z, x: safe.x, z: safe.z };
        }
      }
      if (desired === 'seat') {
        const seat =
          items.find((i) => i.kind === 'cozy-sofa') || items.find((i) => isSittableKind(i.kind));
        if (seat) {
          return computeSeatPose(seat, new THREE.Vector3(seat.x + 0.16, seat.y, seat.z), refPos, items);
        }
      }
      if (desired === 'pet-sit' && simRoomsRef.current.pet === activeRoomRef.current) {
        const spot = resolveSimObstaclePush(puppyPos.x - 0.34, puppyPos.z + 0.18, items, 0.2);
        return {
          type: 'pet-sit',
          uid: 'auto-pet-sit',
          approachX: spot.x,
          approachZ: spot.z,
          x: spot.x,
          y: 0,
          z: spot.z,
          yaw: Math.atan2(puppyPos.x - spot.x, puppyPos.z - spot.z),
        };
      }
      return null;
    };

    const stageState = {
      lastActiveRoom: activeRoomRef.current,
      lastOtherPresent:
        simRoomsRef.current[controlledSimRef.current === 'player' ? 'partner' : 'player'] ===
        activeRoomRef.current,
      lastPetPresent: simRoomsRef.current.pet === activeRoomRef.current,
    };

    const snapAutonomousSnapshot = (roomId: HouseRoomId) => {
      const other = getAutonomousActor();
      const items = houseStateRef.current.items;
      const spec = ROOM_OPTIONS.find((r) => r.id === roomId) || ROOM_OPTIONS[0];
      exitActorInteraction(other);
      clearActorWalk(other);
      other.pendingInteraction = null;
      const snapPose = buildSnapshotPoseForActivity(
        autonomousDesiredActivityRef.current,
        items,
        other.pos
      );
      if (snapPose) {
        snapPose.autoEndAt = clock.elapsedTime + 12 + Math.random() * 8;
        enterActorInteraction(other, snapPose);
        other.nextDecisionAt = snapPose.autoEndAt + 2.0;
      } else {
        const fallback = resolveSimObstaclePush(
          spec.simSpawn[0] - 0.72,
          spec.simSpawn[1] - 0.55,
          items
        );
        other.pos.set(fallback.x, 0, fallback.z);
        other.yaw = 0.25;
        other.nextDecisionAt = clock.elapsedTime + 3.5;
      }
    };

    resetSimSpawnRef.current = (roomId: HouseRoomId) => {
      ensureShellForRoom(roomId);
      const ctrl = getControlledActor();
      const other = getAutonomousActor();
      const rooms = simRoomsRef.current;
      const otherPresent = rooms[other.slot] === roomId;
      const petPresent = rooms.pet === roomId;
      const items = houseStateRef.current.items;
      const spec = ROOM_OPTIONS.find((r) => r.id === roomId) || ROOM_OPTIONS[0];

      // Only the controlled Sim enters from the doorway when switching rooms!
      exitActorInteraction(ctrl);
      ctrl.pendingInteraction = null;
      ctrl.pendingTvToggleUid = null;
      ctrl.pendingLampToggleUid = null;
      ctrl.pendingSwitchToggle = false;
      ctrl.pendingConsumeItem = null;
      clearActorWalk(ctrl);
      ctrl.tempPose = null;
      walkMarker.visible = false;

      const p1 = resolveSimObstaclePush(spec.simSpawn[0], spec.simSpawn[1], items);
      ctrl.pos.set(p1.x, 0, p1.z);
      ctrl.yaw = -0.35;
      ctrl.nextDecisionAt = clock.elapsedTime + 2.4;

      // Adorable Home style: if the Pet happens to live in this room right now, snapshot it onto rug/cozy spot
      if (petPresent) {
        const rug = items.find((i) => i.kind === 'cozy-rug');
        const pupSafe = resolveSimObstaclePush(
          rug ? rug.x + 0.12 : spec.simSpawn[0] + 0.52,
          rug ? rug.z + 0.08 : spec.simSpawn[1] - 0.32,
          items,
          0.16
        );
        puppyPos.set(pupSafe.x, 0, pupSafe.z);
        puppyYaw = Math.atan2(p1.x - pupSafe.x, p1.z - pupSafe.z);
        puppyTarget = null;
        puppyPathQueue = [];
        puppyAnimState = Math.random() < 0.4 ? 'sleep' : 'sit';
        puppyNextDecisionAt = clock.elapsedTime + 3.2;
      }

      // Adorable Home style: if Partner happens to be in this room, snapshot them into what they were ALREADY doing!
      if (otherPresent) {
        snapAutonomousSnapshot(roomId);
      } else {
        exitActorInteraction(other);
        clearActorWalk(other);
        other.pendingInteraction = null;
      }

      stageState.lastActiveRoom = roomId;
      stageState.lastOtherPresent = otherPresent;
      stageState.lastPetPresent = petPresent;

      getHouseCamDefaultOffset(currentRoomHalfSize, _camInitOffset);
      computeHousePlayTarget(
        ctrl.pos,
        _camInitOffset.length(),
        _houseCamDesired,
        currentRoomHalfSize
      );
      controls.target.copy(_houseCamDesired);
      camera.position.copy(_houseCamDesired).add(_camInitOffset);
      controls.update();
    };

    syncPresenceRef.current = () => {
      const roomId = activeRoomRef.current;
      const ctrl = getControlledActor();
      const other = getAutonomousActor();
      const rooms = simRoomsRef.current;
      const items = houseStateRef.current.items;
      const spec = ROOM_OPTIONS.find((r) => r.id === roomId) || ROOM_OPTIONS[0];
      const otherPresent = rooms[other.slot] === roomId;
      const petPresent = rooms.pet === roomId;

      // Partner just walked INTO the player's current room dynamically (not via room tab switch)
      if (otherPresent && !stageState.lastOtherPresent) {
        const doorSpot = resolveSimObstaclePush(spec.simSpawn[0] - 0.36, spec.simSpawn[1] - 0.12, items);
        exitActorInteraction(other);
        other.pos.set(doorSpot.x, 0, doorSpot.z);
        const targetPos = resolveSimObstaclePush(ctrl.pos.x - 0.42, ctrl.pos.z + 0.18, items);
        setActorPath(other, targetPos.x, targetPos.z);
        other.pendingInteraction = null;
        other.tempPose = 'wave';
        other.tempPoseUntil = clock.elapsedTime + 2.6;
        other.nextDecisionAt = clock.elapsedTime + 5.0;
      } else if (!otherPresent && stageState.lastOtherPresent) {
        exitActorInteraction(other);
        clearActorWalk(other);
        other.pendingInteraction = null;
      }

      if (petPresent && !stageState.lastPetPresent) {
        const doorPup = resolveSimObstaclePush(spec.simSpawn[0] + 0.42, spec.simSpawn[1], items, 0.15);
        puppyPos.set(doorPup.x, 0, doorPup.z);
        setPuppyPath(ctrl.pos.x + 0.38, ctrl.pos.z + 0.18);
        puppyNextDecisionAt = clock.elapsedTime + 4.5;
      }

      stageState.lastOtherPresent = otherPresent;
      stageState.lastPetPresent = petPresent;
    };

    triggerCookWalkRef.current = () => {
      const ctrl = getControlledActor();
      exitActorInteraction(ctrl);
      ctrl.pendingTvToggleUid = null;
      ctrl.pendingConsumeItem = null;
      const items = houseStateRef.current.items;
      const station =
        items.find((i) => i.kind === 'stove-retro') ||
        items.find((i) => i.kind === 'kitchen-counter') ||
        items.find((i) => i.kind === 'coffee-bar');
      if (!station) {
        enterActorInteraction(ctrl, {
          type: 'cook',
          uid: 'cook-local',
          approachX: ctrl.pos.x,
          approachZ: ctrl.pos.z,
          x: ctrl.pos.x,
          y: 0,
          z: ctrl.pos.z,
          yaw: ctrl.yaw,
        });
        return;
      }
      const pose = computeFrontWorkPose(station, 'cook', 0.58, 0);
      const safe = resolveSimObstaclePush(pose.x, pose.z, items);
      pose.approachX = safe.x;
      pose.approachZ = safe.z;
      pose.x = safe.x;
      pose.z = safe.z;
      if (Math.hypot(ctrl.pos.x - safe.x, ctrl.pos.z - safe.z) < 0.65) {
        enterActorInteraction(ctrl, pose);
        clearActorWalk(ctrl);
        walkMarker.visible = false;
      } else {
        ctrl.pendingInteraction = pose;
        setActorPath(ctrl, safe.x, safe.z);
        walkMarker.visible = false;
      }
    };

    triggerSleepWalkRef.current = () => {
      const ctrl = getControlledActor();
      const items = houseStateRef.current.items;
      const bed = items.find((i) => i.kind === 'cozy-bed');
      if (!bed) return;
      exitActorInteraction(ctrl);
      const pose = computeBedPose(bed);
      const safeApp = findBestApproachSpot(
        bed,
        [
          [0.72, 0.0],
          [-0.72, 0.0],
          [0.72, 0.28],
          [-0.72, 0.28],
          [0.36, 0.88],
          [-0.36, 0.88],
        ],
        ctrl.pos,
        items
      );
      pose.approachX = safeApp.x;
      pose.approachZ = safeApp.z;
      if (Math.hypot(ctrl.pos.x - safeApp.x, ctrl.pos.z - safeApp.z) < 0.85) {
        enterActorInteraction(ctrl, pose);
        clearActorWalk(ctrl);
        ctrl.pendingInteraction = null;
      } else {
        ctrl.pendingInteraction = pose;
        setActorPath(ctrl, safeApp.x, safeApp.z);
        walkMarker.position.set(safeApp.x, 0.026, safeApp.z);
        walkMarker.visible = true;
      }
    };

    triggerSocialPulseRef.current = (type) => {
      const now = clock.elapsedTime;
      const ctrl = getControlledActor();
      const other = getAutonomousActor();
      const items = houseStateRef.current.items;

      if (type === 'puppy' || type === 'sit-beside' || type === 'pet-together') {
        puppyTarget = null;
        puppyPathQueue = [];
        puppyAnimState = type === 'sit-beside' || type === 'pet-together' ? 'sit' : 'play';
        puppyStateUntil = now + 4.8;
        puppyYaw = Math.atan2(ctrl.pos.x - puppyPos.x, ctrl.pos.z - puppyPos.z);

        if (type === 'sit-beside' || type === 'pet-together') {
          exitActorInteraction(ctrl);
          const sitSpot = resolveSimObstaclePush(
            puppyPos.x + 0.36,
            puppyPos.z + 0.16,
            items,
            0.2
          );
          const poseCtrl: InteractionPose = {
            type: 'pet-sit',
            uid: 'pet-sit-ctrl',
            approachX: sitSpot.x,
            approachZ: sitSpot.z,
            x: sitSpot.x,
            y: 0,
            z: sitSpot.z,
            yaw: Math.atan2(puppyPos.x - sitSpot.x, puppyPos.z - sitSpot.z),
            autoEndAt: now + 5.5,
          };
          ctrl.pendingInteraction = poseCtrl;
          setActorPath(ctrl, sitSpot.x, sitSpot.z);

          if (type === 'pet-together') {
            exitActorInteraction(other);
            const otherSpot = resolveSimObstaclePush(
              puppyPos.x - 0.36,
              puppyPos.z + 0.18,
              items,
              0.2
            );
            other.pendingInteraction = {
              type: 'pet-sit',
              uid: 'pet-sit-other',
              approachX: otherSpot.x,
              approachZ: otherSpot.z,
              x: otherSpot.x,
              y: 0,
              z: otherSpot.z,
              yaw: Math.atan2(puppyPos.x - otherSpot.x, puppyPos.z - otherSpot.z),
              autoEndAt: now + 5.5,
            };
            setActorPath(other, otherSpot.x, otherSpot.z);
          }
        }
        return;
      }

      if (type === 'sofa-lean') {
        const sofa = items.find((i) => i.kind === 'cozy-sofa');
        if (sofa) {
          exitActorInteraction(ctrl);
          exitActorInteraction(other);
          const cos = Math.cos(sofa.rotY);
          const sin = Math.sin(sofa.rotY);
          const toWorld = (lx: number, lz: number) => ({
            x: sofa.x + lx * cos + lz * sin,
            z: sofa.z - lx * sin + lz * cos,
          });
          const s1 = toWorld(-0.182, 0.075);
          const s2 = toWorld(0.182, 0.075);
          ctrl.pendingInteraction = {
            type: 'seat',
            uid: sofa.uid,
            approachX: s1.x,
            approachZ: s1.z,
            x: s1.x,
            y: sofa.y + 0.30,
            z: s1.z,
            yaw: sofa.rotY,
            autoEndAt: now + 9.0,
          };
          setActorPath(ctrl, s1.x, s1.z);

          other.pendingInteraction = {
            type: 'sofa-lean',
            uid: sofa.uid,
            approachX: s2.x,
            approachZ: s2.z,
            x: s2.x,
            y: sofa.y + 0.30,
            z: s2.z,
            yaw: sofa.rotY,
            autoEndAt: now + 9.0,
          };
          setActorPath(other, s2.x, s2.z);
          return;
        }
      }

      if (
        type === 'chat' ||
        type === 'hug' ||
        type === 'kiss' ||
        type === 'slow-dance' ||
        type === 'whisper'
      ) {
        exitActorInteraction(ctrl);
        exitActorInteraction(other);
        const midX = THREE.MathUtils.clamp((ctrl.pos.x + other.pos.x) * 0.5, -1.6, 1.6);
        const midZ = THREE.MathUtils.clamp((ctrl.pos.z + other.pos.z) * 0.5, -1.6, 1.6);
        const sep =
          type === 'kiss'
            ? 0.14
            : type === 'slow-dance'
            ? 0.17
            : type === 'whisper'
            ? 0.15
            : type === 'chat'
            ? 0.28
            : 0.165;
        let dx = other.pos.x - ctrl.pos.x;
        let dz = other.pos.z - ctrl.pos.z;
        const len = Math.hypot(dx, dz);
        if (len < 0.05) {
          dx = 1;
          dz = 0;
        } else {
          dx /= len;
          dz /= len;
        }
        const aSpot = resolveSimObstaclePush(midX - dx * sep, midZ - dz * sep, items, 0.16);
        const bSpot = resolveSimObstaclePush(midX + dx * sep, midZ + dz * sep, items, 0.16);
        const yawA = Math.atan2(bSpot.x - aSpot.x, bSpot.z - aSpot.z);
        const yawB = Math.atan2(aSpot.x - bSpot.x, aSpot.z - bSpot.z);
        const dur = type === 'slow-dance' ? 7.0 : type === 'kiss' ? 4.0 : 4.5;

        ctrl.pendingInteraction = {
          type,
          uid: `couple-${type}-a`,
          approachX: aSpot.x,
          approachZ: aSpot.z,
          x: aSpot.x,
          y: 0,
          z: aSpot.z,
          yaw: yawA,
          autoEndAt: now + dur,
        };
        setActorPath(ctrl, aSpot.x, aSpot.z);

        other.pendingInteraction = {
          type,
          uid: `couple-${type}-b`,
          approachX: bSpot.x,
          approachZ: bSpot.z,
          x: bSpot.x,
          y: 0,
          z: bSpot.z,
          yaw: yawB,
          autoEndAt: now + dur,
        };
        setActorPath(other, bSpot.x, bSpot.z);
        return;
      }

      if (type === 'hold-hands') {
        exitActorInteraction(ctrl);
        exitActorInteraction(other);
        const midX = THREE.MathUtils.clamp((ctrl.pos.x + other.pos.x) * 0.5, -1.6, 1.6);
        const midZ = THREE.MathUtils.clamp((ctrl.pos.z + other.pos.z) * 0.5, -1.6, 1.6);
        const leftSpot = resolveSimObstaclePush(midX - 0.175, midZ, items, 0.16);
        const rightSpot = resolveSimObstaclePush(midX + 0.175, midZ, items, 0.16);
        ctrl.pendingInteraction = {
          type: 'hold-hands-left',
          uid: 'couple-hand-l',
          approachX: leftSpot.x,
          approachZ: leftSpot.z,
          x: leftSpot.x,
          y: 0,
          z: leftSpot.z,
          yaw: 0.12,
          autoEndAt: now + 5.2,
        };
        setActorPath(ctrl, leftSpot.x, leftSpot.z);

        other.pendingInteraction = {
          type: 'hold-hands-right',
          uid: 'couple-hand-r',
          approachX: rightSpot.x,
          approachZ: rightSpot.z,
          x: rightSpot.x,
          y: 0,
          z: rightSpot.z,
          yaw: -0.12,
          autoEndAt: now + 5.2,
        };
        setActorPath(other, rightSpot.x, rightSpot.z);
        return;
      }
    };

    const walkMarkerGeo = new THREE.RingGeometry(0.11, 0.17, 24);
    const walkMarkerMat = new THREE.MeshBasicMaterial({
      color: '#4CE05A',
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const walkMarker = new THREE.Mesh(walkMarkerGeo, walkMarkerMat);
    walkMarker.rotation.x = -Math.PI / 2;
    walkMarker.position.y = 0.026;
    walkMarker.visible = false;
    scene.add(walkMarker);

    const previewRingGeo = new THREE.RingGeometry(0.14, 0.20, 28);
    const previewRingMat = new THREE.MeshBasicMaterial({
      color: '#FFB732',
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const previewRing = new THREE.Mesh(previewRingGeo, previewRingMat);
    previewRing.rotation.x = -Math.PI / 2;
    previewRing.visible = false;
    scene.add(previewRing);

    const plumbob = createPlumbobMesh();
    let puppyRig: PuppyRig3D | null = null;

    const attachPlumbobToControlled = () => {
      // Solo mode removes overhead Sim selector crystal ("nút sims")
      plumbob.mesh.visible = false;
      if (plumbob.mesh.parent) {
        plumbob.mesh.parent.remove(plumbob.mesh);
      }
    };
    syncPlumbobOwnerRef.current = attachPlumbobToControlled;

    const mountActorRig = (slot: ControlledSim) => {
      if (slot === 'partner') return;
      const actor = actors[slot];
      if (actor.rig) {
        scene.remove(actor.rig.group);
        actor.rig.dispose();
        actor.rig = null;
      }
      const cfg = simConfigRef.current;
      const rig = buildMySim3D(cfg, maxAnisotropy, enableShadows);
      rig.setBathing(
        actor.activeInteraction?.type === 'bathtub' ||
          actor.activeInteraction?.type === 'shower'
      );
      rig.setSleeping(actor.activeInteraction?.type === 'bed');
      rig.group.position.copy(actor.pos);
      rig.group.rotation.y = actor.yaw;
      rig.group.traverse((obj) => {
        obj.userData.simSlot = slot;
      });
      actor.rig = rig;
      scene.add(rig.group);
      attachPlumbobToControlled();
    };

    const mountPuppy = () => {
      // Pets temporarily hidden until upcoming pet update
      if (puppyRig) {
        scene.remove(puppyRig.group);
        puppyRig.dispose();
        puppyRig = null;
      }
    };

    syncSimRef.current = () => mountActorRig('player');
    syncPartnerRef.current = () => {};
    syncPuppyRef.current = mountPuppy;
    mountActorRig('player');

    interface MountedItem {
      signature: string;
      item: PlacedItem;
      handle: FurnitureMeshHandle;
    }
    const mountedMap = new Map<string, MountedItem>();
    const robotVacState = new Map<
      string,
      {
        x: number;
        z: number;
        heading: number;
        targetX: number;
        targetZ: number;
        pauseTimer: number;
      }
    >();
    const furnitureRoot = new THREE.Group();
    scene.add(furnitureRoot);

    const syncRoom = () => {
      ensureShellForRoom(activeRoomRef.current);
      const state = houseStateRef.current;
      shell.updateStyle(state.wallpaper, state.floor);

      const activeIds = new Set(state.items.map((i) => i.uid));
      for (const [uid, entry] of mountedMap.entries()) {
        if (!activeIds.has(uid)) {
          furnitureRoot.remove(entry.handle.group);
          entry.handle.dispose();
          mountedMap.delete(uid);
          robotVacState.delete(uid);
        }
      }

      const roomLightOn = state.roomLightOn !== false;
      const lightColorHex = state.roomLightColor || '#FFF4DE';
      shell.setSwitchState(roomLightOn, lightColorHex);

      const activeLamps: Array<{ pos: THREE.Vector3; colorHex: string }> = [];

      for (const item of state.items) {
        const sig = `${item.kind}:${item.color}`;
        let entry = mountedMap.get(item.uid);
        if (!entry || entry.signature !== sig) {
          if (entry) {
            furnitureRoot.remove(entry.handle.group);
            entry.handle.dispose();
          }
          const handle = buildFurnitureMesh(
            item.kind,
            item.color,
            maxAnisotropy,
            enableShadows
          );
          handle.group.userData.itemUid = item.uid;
          handle.group.traverse((obj) => {
            obj.userData.itemUid = item.uid;
          });
          furnitureRoot.add(handle.group);
          entry = { signature: sig, item, handle };
          mountedMap.set(item.uid, entry);
        } else {
          entry.item = item;
        }

        const cat = getCatalogItem(item.kind);
        const isMovingThis =
          modeRef.current === 'build' &&
          placingItemRef.current?.mode === 'move' &&
          placingItemRef.current.uid === item.uid;
        const hiddenPaintInPlay = Boolean(cat.isPaintBucket && modeRef.current !== 'build');

        entry.handle.group.visible = !isMovingThis && !hiddenPaintInPlay;
        entry.handle.group.position.set(item.x, item.y, item.z);
        entry.handle.group.rotation.y = item.rotY;
        const itemLit = isLampKind(item.kind) || isFanKind(item.kind) ? item.lightOn !== false : false;
        entry.handle.setLampLit?.(itemLit);
        const defaultActive =
          item.kind === 'fireplace-cozy' || item.kind === 'desktop-pc';
        entry.handle.setTvOn?.(
          tvOnMap.has(item.uid) ? Boolean(tvOnMap.get(item.uid)) : defaultActive
        );
        entry.handle.setWashingOn?.(Boolean(washingOnMap.get(item.uid)));
        const batUseA =
          actors.player.activeInteraction?.type === 'bathtub' &&
          actors.player.activeInteraction.uid === item.uid;
        const shwUseA =
          actors.player.activeInteraction?.type === 'shower' &&
          actors.player.activeInteraction.uid === item.uid;
        const bedUseA =
          actors.player.activeInteraction?.type === 'bed' &&
          actors.player.activeInteraction.uid === item.uid;
        entry.handle.setBathtubActive?.(batUseA);
        entry.handle.setShowerActive?.(shwUseA);
        entry.handle.setBedOccupied?.(bedUseA);
        entry.handle.setSelected?.(
          modeRef.current === 'build' &&
            selectedUidRef.current === item.uid &&
            !placingItemRef.current
        );

        if (isLampKind(item.kind) && itemLit && !hiddenPaintInPlay && !isMovingThis) {
          activeLamps.push({
            pos: new THREE.Vector3(item.x, item.y + 0.34, item.z),
            colorHex:
              item.kind === 'wall-neon-heart' ||
              item.kind === 'neon-rope-sag' ||
              item.kind === 'neon-rope-straight' ||
              item.kind === 'xmas-snowflake-lights' ||
              item.kind === 'sunset-lamp'
                ? item.color
                : item.kind === 'rect-aquarium'
                ? '#78E0FF'
                : item.kind === 'hoian-silk-lantern'
                ? item.color
                : item.kind === 'midautumn-revolving-lantern'
                ? '#FFBA54'
                : item.kind === 'photo-grid-white' ||
                  item.kind === 'photo-grid-black' ||
                  item.kind === 'photo-grid-heart'
                ? '#FFE5B4'
                : item.kind === 'figure-display-cabinet' ||
                  item.kind === 'bearbrick-display-cabinet'
                ? '#FFF3DC'
                : '#FFD282',
          });
        }
      }

      for (const actor of [actors.player, actors.partner]) {
        if (
          actor.activeInteraction &&
          actor.activeInteraction.uid !== 'cook-local' &&
          !actor.activeInteraction.uid.startsWith('couple-') &&
          !actor.activeInteraction.uid.startsWith('pet-sit')
        ) {
          const stillThere = state.items.find((i) => i.uid === actor.activeInteraction!.uid);
          if (!stillThere) {
            exitActorInteraction(actor);
          }
        }
      }

      const tintColor = new THREE.Color(lightColorHex);
      if (roomLightOn) {
        scene.environment = envTarget ? envTarget.texture : null;
        if (scene.background instanceof THREE.Color) {
          scene.background.set('#2E2219');
        }
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.set('#2E2219');
        }
        hemiLight.color.set('#FFFFFF').lerp(tintColor, 0.72);
        hemiLight.groundColor.set('#9E7454');
        hemiLight.intensity = 1.08;
        sunKeyLight.color.set('#FFFFFF').lerp(tintColor, 0.65);
        sunKeyLight.intensity = 1.12;
        fillLight.color.set('#FFE8BE').lerp(tintColor, 0.5);
        fillLight.intensity = 0.42;

        if (activeLamps[0]) {
          lampLightA.color.set(activeLamps[0].colorHex);
          lampLightA.position.copy(activeLamps[0].pos);
          lampLightA.intensity = 0.65;
        } else {
          lampLightA.intensity = 0;
        }
        lampLightB.intensity = 0;
      } else if (activeLamps.length > 0) {
        scene.environment = null;
        if (scene.background instanceof THREE.Color) {
          scene.background.set('#141826');
        }
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.set('#141826');
        }
        hemiLight.color.set('#5C6C99');
        hemiLight.groundColor.set('#251E2B');
        hemiLight.intensity = 0.24;
        sunKeyLight.color.set('#7386BC');
        sunKeyLight.intensity = 0.14;
        fillLight.color.set('#515E87');
        fillLight.intensity = 0.08;

        lampLightA.color.set(activeLamps[0].colorHex);
        lampLightA.position.copy(activeLamps[0].pos);
        lampLightA.intensity = 1.85;
        if (activeLamps[1]) {
          lampLightB.color.set(activeLamps[1].colorHex);
          lampLightB.position.copy(activeLamps[1].pos);
          lampLightB.intensity = 1.55;
        } else {
          lampLightB.intensity = 0;
        }
      } else {
        scene.environment = null;
        if (scene.background instanceof THREE.Color) {
          scene.background.set('#0E121E');
        }
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.color.set('#0E121E');
        }
        hemiLight.color.set('#3E4C78');
        hemiLight.groundColor.set('#191724');
        hemiLight.intensity = 0.18;
        sunKeyLight.color.set('#57689E');
        sunKeyLight.intensity = 0.11;
        fillLight.color.set('#3D4A75');
        fillLight.intensity = 0.07;

        lampLightA.intensity = 0;
        lampLightB.intensity = 0;
      }
    };

    toggleTvByUidRef.current = (uid: string) => {
      const next = !tvOnMap.get(uid);
      tvOnMap.set(uid, next);
      mountedMap.get(uid)?.handle.setTvOn?.(next);
      if (next) reportActorActivity(getControlledActor(), 'tv');
    };

    syncRoomRef.current = syncRoom;
    syncRoom();

    let previewHandle: FurnitureMeshHandle | null = null;
    let previewSig = '';

    const syncPreview = () => {
      syncRoom();
      const draft = modeRef.current === 'build' ? placingItemRef.current : null;
      if (!draft) {
        if (previewHandle) {
          scene.remove(previewHandle.group);
          previewHandle.dispose();
          previewHandle = null;
          previewSig = '';
        }
        previewRing.visible = false;
        lastPreviewTargetRef.current = null;
        callbacksRef.current.onHoverSupportChange(null);
        return;
      }

      const nextSig = `${draft.kind}:${draft.color}`;
      if (!previewHandle || previewSig !== nextSig) {
        if (previewHandle) {
          scene.remove(previewHandle.group);
          previewHandle.dispose();
        }
        previewHandle = buildFurnitureMesh(
          draft.kind,
          draft.color,
          maxAnisotropy,
          false
        );
        previewSig = nextSig;
        scene.add(previewHandle.group);
      }

      const catDraft = getCatalogItem(draft.kind);
      const isWall = catDraft.placementType === 'wall';

      if (!lastPreviewTargetRef.current) {
        const originItem =
          draft.mode === 'move' && draft.uid
            ? houseStateRef.current.items.find((i) => i.uid === draft.uid)
            : null;
        lastPreviewTargetRef.current = {
          x: originItem ? originItem.x : isWall ? 0 : 0.15,
          y: originItem ? originItem.y : isWall ? 1.1 : 0,
          z: originItem ? originItem.z : isWall ? -currentRoomHalfSize : 0.55,
          rotY: originItem ? originItem.rotY : isWall ? 0 : draft.rotY,
          supportUid: originItem?.supportUid,
          supportLabel: originItem
            ? isWall
              ? 'Trên tường'
              : originItem.supportUid
              ? 'Vị trí hiện tại'
              : 'Sàn nhà ấm áp'
            : isWall
            ? 'Tường sau'
            : 'Sàn nhà ấm áp',
        };
      } else if (!isWall) {
        lastPreviewTargetRef.current.rotY = draft.rotY;
      }

      const tgt = lastPreviewTargetRef.current;
      previewHandle.group.position.set(tgt.x, tgt.y, tgt.z);
      previewHandle.group.rotation.y = tgt.rotY;
      previewHandle.setLampLit?.(houseStateRef.current.lampOn);

      previewRing.visible = true;
      if (isWall) {
        previewRing.rotation.set(0, tgt.rotY, 0);
        const nx = Math.sin(tgt.rotY) * 0.015;
        const nz = Math.cos(tgt.rotY) * 0.015;
        previewRing.position.set(tgt.x + nx, tgt.y + catDraft.height * 0.5, tgt.z + nz);
      } else {
        previewRing.rotation.set(-Math.PI / 2, 0, 0);
        const ringYOff = draft.kind === 'cozy-rug' ? 0.026 : 0.010;
        previewRing.position.set(tgt.x, tgt.y + ringYOff, tgt.z);
      }
      previewRingMat.color.set(tgt.supportUid || isWall ? '#FFB732' : '#4CE05A');
      callbacksRef.current.onHoverSupportChange(tgt.supportLabel);
    };

    syncPreviewRef.current = syncPreview;
    syncPreview();

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let downBtn = 0;

    const updateRayFromClient = (clientX: number, clientY: number) => {
      const rect = canvasEl.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const draft = placingItemRef.current;
      if (modeRef.current !== 'build' || !draft || !previewHandle) return;
      updateRayFromClient(e.clientX, e.clientY);
      const tgt = resolvePlacementRay(
        raycaster.ray,
        houseStateRef.current.items,
        draft,
        gridSnapRef.current,
        currentRoomHalfSize
      );
      if (tgt) {
        const catDraft = getCatalogItem(draft.kind);
        const isWall = catDraft.placementType === 'wall';
        lastPreviewTargetRef.current = tgt;
        previewHandle.group.position.set(tgt.x, tgt.y, tgt.z);
        previewHandle.group.rotation.y = tgt.rotY;
        previewRing.visible = true;
        if (isWall) {
          previewRing.rotation.set(0, tgt.rotY, 0);
          const nx = Math.sin(tgt.rotY) * 0.015;
          const nz = Math.cos(tgt.rotY) * 0.015;
          previewRing.position.set(tgt.x + nx, tgt.y + catDraft.height * 0.5, tgt.z + nz);
        } else {
          previewRing.rotation.set(-Math.PI / 2, 0, 0);
          const ringYOff = draft.kind === 'cozy-rug' ? 0.026 : 0.010;
          previewRing.position.set(tgt.x, tgt.y + ringYOff, tgt.z);
        }
        previewRingMat.color.set(tgt.supportUid || isWall ? '#FFB732' : '#4CE05A');
        callbacksRef.current.onHoverSupportChange(tgt.supportLabel);
      }
    };

    const activePointers = new Set<number>();
    let suppressNextTap = false;

    const handlePointerDown = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      if (activePointers.size >= 2) {
        suppressNextTap = true;
      }
      downX = e.clientX;
      downY = e.clientY;
      downBtn = e.button;
    };

    const handlePointerCancel = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size === 0) suppressNextTap = false;
    };

    const handlePointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      const wasMultiTouch = suppressNextTap;
      if (activePointers.size === 0) suppressNextTap = false;
      if (wasMultiTouch) return;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 7) return;

      if (downBtn === 2 && modeRef.current === 'build' && placingItemRef.current) {
        callbacksRef.current.onCancelPlacement();
        return;
      }
      if (downBtn !== 0) return;

      updateRayFromClient(e.clientX, e.clientY);

      if (modeRef.current === 'build') {
        const draft = placingItemRef.current;
        if (draft) {
          const tgt = resolvePlacementRay(
            raycaster.ray,
            houseStateRef.current.items,
            draft,
            gridSnapRef.current,
            currentRoomHalfSize
          );
          if (tgt) {
            lastPreviewTargetRef.current = null;
            callbacksRef.current.onCommitPlacement(tgt);
          }
          return;
        }

        const hits = raycaster.intersectObjects(furnitureRoot.children, true);
        const visibleHit = hits.find((h) => {
          let obj: THREE.Object3D | null = h.object;
          while (obj) {
            if (!obj.visible) return false;
            obj = obj.parent;
          }
          return Boolean(h.object.userData.itemUid);
        });
        if (visibleHit) {
          const hitUid = visibleHit.object.userData.itemUid as string | undefined;
          if (hitUid) {
            callbacksRef.current.onSelectItem(hitUid);
            return;
          }
        }
        callbacksRef.current.onSelectItem(null);
      } else {
        const ctrl = getControlledActor();

        // Check wall light switch click first
        const switchHits = raycaster.intersectObjects(shell.switchGroup.children, true);
        if (switchHits.length > 0) {
          ctrl.pendingTvToggleUid = null;
          ctrl.pendingLampToggleUid = null;
          ctrl.pendingConsumeItem = null;
          const swX = -currentRoomHalfSize + 0.24;
          const swZ = currentRoomHalfSize - 0.18;
          if (Math.hypot(ctrl.pos.x - swX, ctrl.pos.z - swZ) < 0.85) {
            callbacksRef.current.onToggleRoomLight?.();
            return;
          }
          exitActorInteraction(ctrl);
          ctrl.pendingInteraction = null;
          const safe = resolveSimObstaclePush(swX, swZ, houseStateRef.current.items);
          ctrl.pendingSwitchToggle = true;
          setActorPath(ctrl, safe.x, safe.z);
          walkMarker.position.set(safe.x, 0.026, safe.z);
          walkMarker.visible = true;
          return;
        }

        // Check furniture clicks for the solo Sim
        const hits = raycaster.intersectObjects(furnitureRoot.children, true);
        const visibleHit = hits.find((h) => {
          let obj: THREE.Object3D | null = h.object;
          while (obj) {
            if (!obj.visible) return false;
            obj = obj.parent;
          }
          return Boolean(h.object.userData.itemUid);
        });
        if (visibleHit) {
          const hitUid = visibleHit.object.userData.itemUid as string | undefined;
          const clickedItem = hitUid
            ? houseStateRef.current.items.find((i) => i.uid === hitUid)
            : undefined;

          if (clickedItem && isSittableKind(clickedItem.kind)) {
            ctrl.pendingTvToggleUid = null;
            ctrl.pendingConsumeItem = null;
            if (ctrl.activeInteraction && ctrl.activeInteraction.uid !== clickedItem.uid) {
              exitActorInteraction(ctrl);
            } else if (ctrl.activeInteraction && ctrl.activeInteraction.uid === clickedItem.uid) {
              const nextSeat = computeSeatPose(
                clickedItem,
                visibleHit.point,
                ctrl.pos,
                houseStateRef.current.items
              );
              enterActorInteraction(ctrl, nextSeat);
              clearActorWalk(ctrl);
              ctrl.pendingInteraction = null;
              walkMarker.visible = false;
              return;
            }
            const seat = computeSeatPose(
              clickedItem,
              visibleHit.point,
              ctrl.pos,
              houseStateRef.current.items
            );
            ctrl.pendingInteraction = seat;
            setActorPath(ctrl, seat.approachX, seat.approachZ);
            walkMarker.position.set(seat.x, seat.y + 0.014, seat.z);
            walkMarker.visible = true;
            return;
          }

          if (clickedItem && clickedItem.kind === 'cozy-bed') {
            ctrl.pendingTvToggleUid = null;
            ctrl.pendingConsumeItem = null;
            if (ctrl.activeInteraction && ctrl.activeInteraction.uid === clickedItem.uid) {
              exitActorInteraction(ctrl);
              return;
            }
            exitActorInteraction(ctrl);
            const pose = computeBedPose(clickedItem);
            const safeApp = findBestApproachSpot(
              clickedItem,
              [
                [0.72, 0.0],
                [-0.72, 0.0],
                [0.72, 0.28],
                [-0.72, 0.28],
                [0.36, 0.88],
                [-0.36, 0.88],
              ],
              ctrl.pos,
              houseStateRef.current.items
            );
            pose.approachX = safeApp.x;
            pose.approachZ = safeApp.z;
            if (Math.hypot(ctrl.pos.x - safeApp.x, ctrl.pos.z - safeApp.z) < 0.85) {
              enterActorInteraction(ctrl, pose);
              clearActorWalk(ctrl);
              ctrl.pendingInteraction = null;
              walkMarker.visible = false;
            } else {
              ctrl.pendingInteraction = pose;
              setActorPath(ctrl, safeApp.x, safeApp.z);
              walkMarker.position.set(safeApp.x, 0.026, safeApp.z);
              walkMarker.visible = true;
            }
            return;
          }

          if (clickedItem && clickedItem.kind === 'toilet-cute') {
            ctrl.pendingTvToggleUid = null;
            ctrl.pendingConsumeItem = null;
            if (ctrl.activeInteraction && ctrl.activeInteraction.uid === clickedItem.uid) {
              exitActorInteraction(ctrl);
              return;
            }
            exitActorInteraction(ctrl);
            const pose = computeToiletPose(clickedItem);
            const safeApp = findBestApproachSpot(
              clickedItem,
              [
                [0, 0.56],
                [0.48, 0.2],
                [-0.48, 0.2],
              ],
              ctrl.pos,
              houseStateRef.current.items
            );
            pose.approachX = safeApp.x;
            pose.approachZ = safeApp.z;
            if (Math.hypot(ctrl.pos.x - safeApp.x, ctrl.pos.z - safeApp.z) < 0.78) {
              enterActorInteraction(ctrl, pose);
              clearActorWalk(ctrl);
              ctrl.pendingInteraction = null;
              walkMarker.visible = false;
            } else {
              ctrl.pendingInteraction = pose;
              setActorPath(ctrl, safeApp.x, safeApp.z);
              walkMarker.position.set(safeApp.x, 0.026, safeApp.z);
              walkMarker.visible = true;
            }
            return;
          }

          if (clickedItem && COOKING_STATION_KINDS.has(clickedItem.kind)) {
            callbacksRef.current.onCookingAreaClick?.();
            return;
          }

          if (clickedItem && EDIBLE_KINDS.has(clickedItem.kind)) {
            exitActorInteraction(ctrl);
            ctrl.pendingTvToggleUid = null;
            const pose = computeFrontWorkPose(clickedItem, 'eat', 0.56, 0);
            pose.autoEndAt = clock.elapsedTime + 2.4;
            const safeApp = resolveSimObstaclePush(pose.x, pose.z, houseStateRef.current.items);
            pose.approachX = safeApp.x;
            pose.approachZ = safeApp.z;
            pose.x = safeApp.x;
            pose.z = safeApp.z;
            ctrl.pendingConsumeItem = { kind: clickedItem.kind, uid: clickedItem.uid };
            if (Math.hypot(ctrl.pos.x - safeApp.x, ctrl.pos.z - safeApp.z) < 0.65) {
              enterActorInteraction(ctrl, pose);
              callbacksRef.current.onItemConsumed?.(clickedItem.kind, clickedItem.uid);
              ctrl.pendingConsumeItem = null;
              clearActorWalk(ctrl);
              walkMarker.visible = false;
            } else {
              ctrl.pendingInteraction = pose;
              setActorPath(ctrl, safeApp.x, safeApp.z);
              walkMarker.position.set(safeApp.x, 0.026, safeApp.z);
              walkMarker.visible = true;
            }
            return;
          }

          if (clickedItem && (clickedItem.kind === 'upright-piano' || clickedItem.kind === 'guitar-stand')) {
            exitActorInteraction(ctrl);
            ctrl.pendingTvToggleUid = null;
            ctrl.pendingConsumeItem = null;
            const pose = computeFrontWorkPose(clickedItem, 'piano', 0.58, 0);
            const safeApp = resolveSimObstaclePush(pose.x, pose.z, houseStateRef.current.items);
            pose.approachX = safeApp.x;
            pose.approachZ = safeApp.z;
            pose.x = safeApp.x;
            pose.z = safeApp.z;
            if (Math.hypot(ctrl.pos.x - safeApp.x, ctrl.pos.z - safeApp.z) < 0.65) {
              enterActorInteraction(ctrl, pose);
              clearActorWalk(ctrl);
            } else {
              ctrl.pendingInteraction = pose;
              setActorPath(ctrl, safeApp.x, safeApp.z);
              walkMarker.position.set(safeApp.x, 0.026, safeApp.z);
              walkMarker.visible = true;
            }
            return;
          }

          if (clickedItem && clickedItem.kind === 'cozy-tv') {
            const distToTv = Math.hypot(clickedItem.x - ctrl.pos.x, clickedItem.z - ctrl.pos.z);
            if (distToTv < 0.95) {
              const nextOn = !tvOnMap.get(clickedItem.uid);
              tvOnMap.set(clickedItem.uid, nextOn);
              mountedMap.get(clickedItem.uid)?.handle.setTvOn?.(nextOn);
              if (!ctrl.activeInteraction) {
                ctrl.yaw = Math.atan2(clickedItem.x - ctrl.pos.x, clickedItem.z - ctrl.pos.z);
              }
              if (nextOn) reportActorActivity(ctrl, 'tv');
              return;
            }
            exitActorInteraction(ctrl);
            ctrl.pendingInteraction = null;
            const frontX = clickedItem.x + Math.sin(clickedItem.rotY) * 0.78;
            const frontZ = clickedItem.z + Math.cos(clickedItem.rotY) * 0.78;
            const safe = resolveSimObstaclePush(frontX, frontZ, houseStateRef.current.items);
            ctrl.pendingTvToggleUid = clickedItem.uid;
            setActorPath(ctrl, safe.x, safe.z);
            walkMarker.position.set(safe.x, 0.026, safe.z);
            walkMarker.visible = true;
            return;
          }

          if (clickedItem && clickedItem.kind === 'washing-machine') {
            const nextWash = !washingOnMap.get(clickedItem.uid);
            washingOnMap.set(clickedItem.uid, nextWash);
            mountedMap.get(clickedItem.uid)?.handle.setWashingOn?.(nextWash);
            return;
          }

          if (clickedItem && (isLampKind(clickedItem.kind) || isFanKind(clickedItem.kind))) {
            ctrl.pendingTvToggleUid = null;
            ctrl.pendingSwitchToggle = false;
            ctrl.pendingConsumeItem = null;
            const distToLamp = Math.hypot(clickedItem.x - ctrl.pos.x, clickedItem.z - ctrl.pos.z);
            if (distToLamp < 0.85) {
              callbacksRef.current.onToggleItemLamp?.(clickedItem.uid);
              return;
            }
            exitActorInteraction(ctrl);
            ctrl.pendingInteraction = null;
            const appSpot = resolveSimObstaclePush(
              clickedItem.x + 0.42,
              clickedItem.z + 0.42,
              houseStateRef.current.items
            );
            ctrl.pendingLampToggleUid = clickedItem.uid;
            setActorPath(ctrl, appSpot.x, appSpot.z);
            walkMarker.position.set(appSpot.x, 0.026, appSpot.z);
            walkMarker.visible = true;
            return;
          }

          if (
            clickedItem &&
            (clickedItem.kind === 'fireplace-cozy' || clickedItem.kind === 'desktop-pc')
          ) {
            const cur = tvOnMap.has(clickedItem.uid)
              ? Boolean(tvOnMap.get(clickedItem.uid))
              : true;
            const next = !cur;
            tvOnMap.set(clickedItem.uid, next);
            mountedMap.get(clickedItem.uid)?.handle.setTvOn?.(next);
            if (clickedItem.kind === 'desktop-pc' && next) reportActorActivity(ctrl, 'pc');
            return;
          }

          if (
            clickedItem &&
            (clickedItem.kind === 'cozy-bathtub' || clickedItem.kind === 'glass-shower')
          ) {
            ctrl.pendingTvToggleUid = null;
            ctrl.pendingConsumeItem = null;
            if (ctrl.activeInteraction && ctrl.activeInteraction.uid === clickedItem.uid) {
              exitActorInteraction(ctrl);
              return;
            }
            exitActorInteraction(ctrl);
            const pose = computeBathOrShowerPose(clickedItem);
            const safeApp = findBestApproachSpot(
              clickedItem,
              clickedItem.kind === 'cozy-bathtub'
                ? [
                    [0, 0.72],
                    [0, -0.72],
                    [1.02, 0],
                    [-1.02, 0],
                  ]
                : [
                    [0.24, 0.72],
                    [-0.24, 0.72],
                    [0.72, 0.2],
                    [-0.72, 0.2],
                  ],
              ctrl.pos,
              houseStateRef.current.items
            );
            pose.approachX = safeApp.x;
            pose.approachZ = safeApp.z;
            if (Math.hypot(ctrl.pos.x - safeApp.x, ctrl.pos.z - safeApp.z) < 0.8) {
              enterActorInteraction(ctrl, pose);
              clearActorWalk(ctrl);
              ctrl.pendingInteraction = null;
              walkMarker.visible = false;
            } else {
              ctrl.pendingInteraction = pose;
              setActorPath(ctrl, safeApp.x, safeApp.z);
              walkMarker.position.set(safeApp.x, 0.026, safeApp.z);
              walkMarker.visible = true;
            }
            return;
          }
        }

        if (raycaster.ray.direction.y < -0.01) {
          const tFloor = (0 - raycaster.ray.origin.y) / raycaster.ray.direction.y;
          if (tFloor > 0.1) {
            exitActorInteraction(ctrl);
            ctrl.pendingInteraction = null;
            ctrl.pendingTvToggleUid = null;
            ctrl.pendingLampToggleUid = null;
            ctrl.pendingSwitchToggle = false;
            ctrl.pendingConsumeItem = null;
            const tx = raycaster.ray.origin.x + raycaster.ray.direction.x * tFloor;
            const tz = raycaster.ray.origin.z + raycaster.ray.direction.z * tFloor;
            const safe = resolveSimObstaclePush(tx, tz, houseStateRef.current.items);
            setActorPath(ctrl, safe.x, safe.z);
            walkMarker.position.set(safe.x, 0.026, safe.z);
            walkMarker.visible = true;
          }
        }
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (modeRef.current === 'build' && placingItemRef.current) {
        e.preventDefault();
        callbacksRef.current.onCancelPlacement();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement &&
        (document.activeElement.tagName === 'INPUT' ||
          document.activeElement.tagName === 'TEXTAREA')
      ) {
        return;
      }
      const k = e.key.toLowerCase();
      keysDown.add(k);
      if (modeRef.current === 'build') {
        if (k === 'r' && placingItemRef.current) {
          callbacksRef.current.onRotatePlacing();
        } else if (k === 'escape') {
          if (placingItemRef.current) callbacksRef.current.onCancelPlacement();
          else callbacksRef.current.onSelectItem(null);
        }
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysDown.delete(e.key.toLowerCase());
    };

    canvasEl.addEventListener('pointermove', handlePointerMove);
    canvasEl.addEventListener('pointerdown', handlePointerDown);
    canvasEl.addEventListener('pointerup', handlePointerUp);
    canvasEl.addEventListener('pointercancel', handlePointerCancel);
    canvasEl.addEventListener('contextmenu', handleContextMenu);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let disposed = false;

    const moveVec = new THREE.Vector3();
    const camForward = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const projVec = new THREE.Vector3();

    const positionBubbleEl = (
      el: HTMLDivElement | null,
      worldX: number,
      worldY: number,
      worldZ: number,
      icon: SimBubbleIconId | null | undefined,
      until: number,
      viewportW: number,
      viewportH: number
    ) => {
      if (!el) return;
      if (!icon || Date.now() > until) {
        if (el.style.display !== 'none') el.style.display = 'none';
        return;
      }
      projVec.set(worldX, worldY, worldZ).project(camera);
      if (projVec.z > 1) {
        el.style.display = 'none';
        return;
      }
      const sx = (projVec.x * 0.5 + 0.5) * viewportW;
      const sy = (-projVec.y * 0.5 + 0.5) * viewportH;
      el.style.display = 'block';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    };

    const pickAutonomousDecision = (
      autoActor: SimActor,
      ctrlActor: SimActor,
      elapsed: number
    ) => {
      const items = houseStateRef.current.items;
      const needs =
        autoActor.slot === 'player' ? playerNeedsRef.current : partnerNeedsRef.current;

      const schedulePose = (pose: InteractionPose, durationSec: number) => {
        pose.autoEndAt = elapsed + durationSec;
        const safeApp = resolveSimObstaclePush(pose.approachX, pose.approachZ, items);
        pose.approachX = safeApp.x;
        pose.approachZ = safeApp.z;
        autoActor.pendingInteraction = pose;
        setActorPath(autoActor, safeApp.x, safeApp.z);
        autoActor.nextDecisionAt = elapsed + durationSec + 2.5 + Math.random() * 2.5;
      };

      // 1. Needs-driven autonomy (Sims genuinely take care of themselves!)
      if (needs.bladder < 40) {
        const toilet = items.find((i) => i.kind === 'toilet-cute');
        if (toilet) {
          schedulePose(computeToiletPose(toilet), 5.0);
          return;
        }
      }
      if (needs.hygiene < 44) {
        const bath =
          items.find((i) => i.kind === 'cozy-bathtub') ||
          items.find((i) => i.kind === 'glass-shower');
        if (bath) {
          schedulePose(computeBathOrShowerPose(bath), 7.5);
          return;
        }
      }
      if (needs.hunger < 48) {
        const edible = items.find((i) => EDIBLE_KINDS.has(i.kind));
        if (edible) {
          const p = computeFrontWorkPose(edible, 'eat', 0.56, 0);
          const safe = resolveSimObstaclePush(p.x, p.z, items);
          p.approachX = safe.x;
          p.approachZ = safe.z;
          p.x = safe.x;
          p.z = safe.z;
          schedulePose(p, 4.5);
          return;
        }
        const stove =
          items.find((i) => i.kind === 'stove-retro') ||
          items.find((i) => i.kind === 'kitchen-counter');
        if (stove) {
          const p = computeFrontWorkPose(stove, 'cook', 0.58, 0);
          const safe = resolveSimObstaclePush(p.x, p.z, items);
          p.approachX = safe.x;
          p.approachZ = safe.z;
          p.x = safe.x;
          p.z = safe.z;
          schedulePose(p, 5.5);
          return;
        }
      }
      if (needs.energy < 38) {
        const bed = items.find((i) => i.kind === 'cozy-bed');
        if (bed) {
          schedulePose(computeBedPose(bed), 8.5);
          return;
        }
        const sofa = items.find((i) => i.kind === 'cozy-sofa');
        if (sofa) {
          const p = computeSeatPose(
            sofa,
            new THREE.Vector3(sofa.x + 0.18, sofa.y, sofa.z),
            autoActor.pos,
            items
          );
          schedulePose(p, 8.0);
          return;
        }
      }
      if (needs.fun < 55) {
        const funObj =
          items.find((i) => i.kind === 'upright-piano') ||
          items.find((i) => i.kind === 'guitar-stand') ||
          items.find((i) => i.kind === 'desktop-pc');
        if (funObj) {
          const p = computeFrontWorkPose(
            funObj,
            funObj.kind === 'desktop-pc' ? 'pc' : 'piano',
            0.58,
            0
          );
          const safe = resolveSimObstaclePush(p.x, p.z, items);
          p.approachX = safe.x;
          p.approachZ = safe.z;
          p.x = safe.x;
          p.z = safe.z;
          schedulePose(p, 6.5);
          return;
        }
      }

      // 2. Social/Lover & Hobby Mode behavior within the current room
      const isTogether = companionModeRef.current === 'together';
      const petInSameRoom = simRoomsRef.current.pet === activeRoomRef.current;
      const roll = Math.random();

      if (ctrlActor.activeInteraction?.type === 'seat' && (isTogether || roll < 0.42)) {
        const sofa = items.find(
          (i) => i.uid === ctrlActor.activeInteraction?.uid && i.kind === 'cozy-sofa'
        );
        if (sofa) {
          const p = computeSeatPose(
            sofa,
            new THREE.Vector3(sofa.x + 0.25, sofa.y, sofa.z),
            autoActor.pos,
            items
          );
          p.type = 'sofa-lean';
          schedulePose(p, 8.5);
          return;
        }
      }

      if (isTogether) {
        if (petInSameRoom && roll < 0.26) {
          const spot = resolveSimObstaclePush(
            puppyPos.x - 0.34,
            puppyPos.z + 0.2,
            items,
            0.2
          );
          schedulePose(
            {
              type: 'pet-sit',
              uid: 'auto-pet-sit',
              approachX: spot.x,
              approachZ: spot.z,
              x: spot.x,
              y: 0,
              z: spot.z,
              yaw: Math.atan2(puppyPos.x - spot.x, puppyPos.z - spot.z),
            },
            5.5
          );
          return;
        }
        const ang = Math.random() * Math.PI * 2;
        const safe = resolveSimObstaclePush(
          ctrlActor.pos.x + Math.cos(ang) * 0.72,
          ctrlActor.pos.z + Math.sin(ang) * 0.72,
          items
        );
        setActorPath(autoActor, safe.x, safe.z);
        autoActor.nextDecisionAt = elapsed + 6.5 + Math.random() * 3.0;
        return;
      }

      // Free mode: explore furniture, sit, play music, or sit with pet (only if pet is in this room!)
      const seats = items.filter((it) => isSittableKind(it.kind));
      const hobbies = items.filter(
        (it) =>
          it.kind === 'upright-piano' ||
          it.kind === 'guitar-stand' ||
          it.kind === 'desktop-pc' ||
          it.kind === 'stove-retro'
      );

      if (roll < 0.34 && seats.length > 0) {
        const chosen = seats[Math.floor(Math.random() * seats.length)];
        const p = computeSeatPose(
          chosen,
          new THREE.Vector3(chosen.x - 0.18, chosen.y, chosen.z),
          autoActor.pos,
          items
        );
        schedulePose(p, 7.5);
      } else if (roll < 0.62 && hobbies.length > 0) {
        const chosen = hobbies[Math.floor(Math.random() * hobbies.length)];
        const p = computeFrontWorkPose(
          chosen,
          chosen.kind === 'stove-retro'
            ? 'cook'
            : chosen.kind === 'desktop-pc'
            ? 'pc'
            : 'piano',
          0.58,
          0
        );
        const safe = resolveSimObstaclePush(p.x, p.z, items);
        p.approachX = safe.x;
        p.approachZ = safe.z;
        p.x = safe.x;
        p.z = safe.z;
        schedulePose(p, 6.5);
      } else if (petInSameRoom && roll < 0.82) {
        const spot = resolveSimObstaclePush(
          puppyPos.x + 0.35,
          puppyPos.z + 0.18,
          items,
          0.2
        );
        schedulePose(
          {
            type: 'pet-sit',
            uid: 'auto-pet-sit',
            approachX: spot.x,
            approachZ: spot.z,
            x: spot.x,
            y: 0,
            z: spot.z,
            yaw: Math.atan2(puppyPos.x - spot.x, puppyPos.z - spot.z),
          },
          5.5
        );
      } else {
        const rawX = (Math.random() - 0.5) * 3.0;
        const rawZ = (Math.random() - 0.5) * 3.0;
        const safe = resolveSimObstaclePush(rawX, rawZ, items);
        setActorPath(autoActor, safe.x, safe.z);
        autoActor.nextDecisionAt = elapsed + 6.5 + Math.random() * 3.5;
      }
    };

    const renderTick = () => {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      const ctrl = getControlledActor();
      const auto = getAutonomousActor();

      // Auto-end timed interactions for both Sims
      for (const actor of [actors.player, actors.partner]) {
        if (actor.activeInteraction?.autoEndAt && elapsed >= actor.activeInteraction.autoEndAt) {
          exitActorInteraction(actor);
        }
      }
      if (ctrl.activeInteraction?.type === 'cook' && !cookingActiveRef.current) {
        exitActorInteraction(ctrl);
      }

      // 1. Controlled Sim locomotion (WASD / click walk)
      let ctrlMoving = false;
      if (modeRef.current === 'play') {
        let kx = 0;
        let kz = 0;
        if (keysDown.has('w') || keysDown.has('arrowup')) kz += 1;
        if (keysDown.has('s') || keysDown.has('arrowdown')) kz -= 1;
        if (keysDown.has('a') || keysDown.has('arrowleft')) kx -= 1;
        if (keysDown.has('d') || keysDown.has('arrowright')) kx += 1;

        if (kx !== 0 || kz !== 0) {
          exitActorInteraction(ctrl);
          ctrl.pendingInteraction = null;
          ctrl.pendingTvToggleUid = null;
          ctrl.pendingLampToggleUid = null;
          ctrl.pendingSwitchToggle = false;
          ctrl.pendingConsumeItem = null;
          clearActorWalk(ctrl);
          walkMarker.visible = false;
          camera.getWorldDirection(camForward);
          camForward.y = 0;
          camForward.normalize();
          camRight.crossVectors(camForward, THREE.Object3D.DEFAULT_UP).normalize();

          moveVec
            .set(0, 0, 0)
            .addScaledVector(camForward, kz)
            .addScaledVector(camRight, kx)
            .normalize();

          const speed = 1.45;
          const next = resolveSimObstaclePush(
            ctrl.pos.x + moveVec.x * speed * dt,
            ctrl.pos.z + moveVec.z * speed * dt,
            houseStateRef.current.items
          );
          ctrl.pos.set(next.x, 0, next.z);
          const targetYaw = Math.atan2(moveVec.x, moveVec.z);
          const diff = Math.atan2(
            Math.sin(targetYaw - ctrl.yaw),
            Math.cos(targetYaw - ctrl.yaw)
          );
          ctrl.yaw += diff * Math.min(1, dt * 12);
          ctrlMoving = true;
        } else if (ctrl.walkTarget) {
          const dx = ctrl.walkTarget.x - ctrl.pos.x;
          const dz = ctrl.walkTarget.z - ctrl.pos.z;
          const dist = Math.hypot(dx, dz);
          const atFinalWp = ctrl.pathQueue.length <= 1;

          const snapThreshold = 0.62;

          if (!atFinalWp && dist < 0.18) {
            ctrl.pathQueue.shift();
            ctrl.stuckTimer = 0;
            const nextWp = ctrl.pathQueue[0];
            ctrl.walkTarget = nextWp ? new THREE.Vector3(nextWp.x, 0, nextWp.z) : null;
          } else if (atFinalWp && ctrl.pendingInteraction && dist < snapThreshold) {
            enterActorInteraction(ctrl, ctrl.pendingInteraction);
            if (ctrl.pendingConsumeItem) {
              callbacksRef.current.onItemConsumed?.(
                ctrl.pendingConsumeItem.kind,
                ctrl.pendingConsumeItem.uid
              );
              ctrl.pendingConsumeItem = null;
            }
            ctrl.pendingInteraction = null;
            clearActorWalk(ctrl);
            walkMarker.visible = false;
          } else if (atFinalWp && dist < 0.09) {
            if (ctrl.pendingTvToggleUid) {
              const tvItem = houseStateRef.current.items.find(
                (i) => i.uid === ctrl.pendingTvToggleUid
              );
              const nextOn = !tvOnMap.get(ctrl.pendingTvToggleUid);
              tvOnMap.set(ctrl.pendingTvToggleUid, nextOn);
              mountedMap.get(ctrl.pendingTvToggleUid)?.handle.setTvOn?.(nextOn);
              if (tvItem) {
                ctrl.yaw = Math.atan2(tvItem.x - ctrl.pos.x, tvItem.z - ctrl.pos.z);
              }
              if (nextOn) reportActorActivity(ctrl, 'tv');
              ctrl.pendingTvToggleUid = null;
            } else if (ctrl.pendingLampToggleUid) {
              callbacksRef.current.onToggleItemLamp?.(ctrl.pendingLampToggleUid);
              ctrl.pendingLampToggleUid = null;
            } else if (ctrl.pendingSwitchToggle) {
              callbacksRef.current.onToggleRoomLight?.();
              ctrl.pendingSwitchToggle = false;
            }
            clearActorWalk(ctrl);
            walkMarker.visible = false;
          } else {
            const step = Math.min(dist, 1.42 * dt);
            const ux = dx / Math.max(0.0001, dist);
            const uz = dz / Math.max(0.0001, dist);
            const itemsNow = houseStateRef.current.items;
            let chosen = resolveSimObstaclePush(
              ctrl.pos.x + ux * step,
              ctrl.pos.z + uz * step,
              itemsNow
            );
            let movedDist = Math.hypot(chosen.x - ctrl.pos.x, chosen.z - ctrl.pos.z);

            // Smarter tangential / axis-slide steering around tight corners so Sim never gets stuck
            if (movedDist < step * 0.25) {
              const steerAngles = [0.65, -0.65, 1.15, -1.15];
              let bestAdvance = -1;
              let bestCand = chosen;
              const axisCands: Array<[number, number]> = [
                [ux >= 0 ? step : -step, 0],
                [0, uz >= 0 ? step : -step],
              ];
              for (const ang of steerAngles) {
                const ca = Math.cos(ang);
                const sa = Math.sin(ang);
                axisCands.push([(ux * ca - uz * sa) * step, (ux * sa + uz * ca) * step]);
              }
              for (const [sx, sz] of axisCands) {
                const cand = resolveSimObstaclePush(ctrl.pos.x + sx, ctrl.pos.z + sz, itemsNow);
                const md = Math.hypot(cand.x - ctrl.pos.x, cand.z - ctrl.pos.z);
                const proj = (cand.x - ctrl.pos.x) * ux + (cand.z - ctrl.pos.z) * uz;
                if (md > 0.0018 && proj > bestAdvance) {
                  bestAdvance = proj;
                  bestCand = cand;
                }
              }
              if (bestAdvance > 0.0008) {
                chosen = bestCand;
                movedDist = Math.hypot(chosen.x - ctrl.pos.x, chosen.z - ctrl.pos.z);
              }
            }

            ctrl.pos.set(chosen.x, 0, chosen.z);
            const targetYaw = Math.atan2(dx, dz);
            const diff = Math.atan2(
              Math.sin(targetYaw - ctrl.yaw),
              Math.cos(targetYaw - ctrl.yaw)
            );
            ctrl.yaw += diff * Math.min(1, dt * 12);
            ctrlMoving = movedDist > 0.0015;
            if (ctrlMoving) {
              ctrl.stuckTimer = 0;
            } else {
              ctrl.stuckTimer += dt;
              if (!atFinalWp && ctrl.stuckTimer > 0.25) {
                ctrl.pathQueue.shift();
                ctrl.stuckTimer = 0;
                const nextWp = ctrl.pathQueue[0];
                ctrl.walkTarget = nextWp ? new THREE.Vector3(nextWp.x, 0, nextWp.z) : null;
              } else if (atFinalWp && ctrl.stuckTimer > 0.40) {
                if (ctrl.pendingInteraction && dist < 1.25) {
                  enterActorInteraction(ctrl, ctrl.pendingInteraction);
                  if (ctrl.pendingConsumeItem) {
                    callbacksRef.current.onItemConsumed?.(
                      ctrl.pendingConsumeItem.kind,
                      ctrl.pendingConsumeItem.uid
                    );
                    ctrl.pendingConsumeItem = null;
                  }
                  ctrl.pendingInteraction = null;
                } else if (ctrl.pendingTvToggleUid) {
                  const tvItem = houseStateRef.current.items.find(
                    (i) => i.uid === ctrl.pendingTvToggleUid
                  );
                  if (tvItem && Math.hypot(tvItem.x - ctrl.pos.x, tvItem.z - ctrl.pos.z) < 1.05) {
                    const nextOn = !tvOnMap.get(ctrl.pendingTvToggleUid);
                    tvOnMap.set(ctrl.pendingTvToggleUid, nextOn);
                    mountedMap.get(ctrl.pendingTvToggleUid)?.handle.setTvOn?.(nextOn);
                    ctrl.yaw = Math.atan2(tvItem.x - ctrl.pos.x, tvItem.z - ctrl.pos.z);
                    if (nextOn) reportActorActivity(ctrl, 'tv');
                  }
                  ctrl.pendingTvToggleUid = null;
                } else if (ctrl.pendingLampToggleUid) {
                  const lampItem = houseStateRef.current.items.find(
                    (i) => i.uid === ctrl.pendingLampToggleUid
                  );
                  if (lampItem && Math.hypot(lampItem.x - ctrl.pos.x, lampItem.z - ctrl.pos.z) < 0.95) {
                    callbacksRef.current.onToggleItemLamp?.(ctrl.pendingLampToggleUid);
                  }
                  ctrl.pendingLampToggleUid = null;
                } else if (ctrl.pendingSwitchToggle) {
                  if (
                    Math.hypot(
                      ctrl.pos.x - (-currentRoomHalfSize + 0.16),
                      ctrl.pos.z - (currentRoomHalfSize - 0.16)
                    ) < 0.9
                  ) {
                    callbacksRef.current.onToggleRoomLight?.();
                  }
                  ctrl.pendingSwitchToggle = false;
                }
                clearActorWalk(ctrl);
                walkMarker.visible = false;
              }
            }
          }
        }
      } else {
        exitActorInteraction(ctrl);
        ctrl.pendingInteraction = null;
        ctrl.pendingTvToggleUid = null;
        ctrl.pendingLampToggleUid = null;
        ctrl.pendingSwitchToggle = false;
        ctrl.pendingConsumeItem = null;
        clearActorWalk(ctrl);
        walkMarker.visible = false;
      }

      // 2. Solo mode: partner & pet AI disabled
      exitActorInteraction(auto);
      clearActorWalk(auto);
      auto.pendingInteraction = null;

      // Animate Solo Player Sim rig
      if (actors.player.rig) {
        actors.player.rig.group.visible = true;
        actors.player.rig.group.position.copy(actors.player.pos);
        actors.player.rig.group.rotation.y = actors.player.yaw;
        const baseAction = simActionRef.current;
        const act: MySimAction = ctrlMoving
          ? 'walk'
          : actors.player.activeInteraction
          ? baseAction === 'walk'
            ? 'sit'
            : baseAction
          : baseAction;
        animateHouseSimRig(
          actors.player.rig,
          elapsed,
          act,
          actors.player.activeInteraction ? actors.player.activeInteraction.type : null
        );
      }

      plumbob.mesh.visible = false;

      for (const entry of mountedMap.values()) {
        if (!entry.handle.group.visible) continue;
        entry.handle.tickInteractive?.(elapsed);
        if (entry.item.kind === 'robot-vacuum') {
          const puck = entry.handle.group.getObjectByName('robot-vacuum-puck');
          if (!puck) continue;
          const uid = entry.item.uid;
          if (modeRef.current !== 'play' || entry.item.uid === selectedUidRef.current) {
            puck.position.set(0, 0, 0.085);
            puck.rotation.y = 0;
            robotVacState.delete(uid);
            continue;
          }
          const bound = currentRoomHalfSize - 0.32;
          const isVacSpotFree = (wx: number, wz: number): boolean => {
            if (Math.abs(wx) > bound || Math.abs(wz) > bound) return false;
            const items = houseStateRef.current.items;
            for (let i = 0; i < items.length; i++) {
              const other = items[i];
              if (other.uid === uid || other.kind === 'cozy-rug') continue;
              if (other.supportUid) continue;
              const cat = getCatalogItem(other.kind);
              if (cat.placementType === 'wall' || cat.isPaintBucket) continue;
              const ox = wx - other.x;
              const oz = wz - other.z;
              const cr = Math.cos(-other.rotY);
              const sr = Math.sin(-other.rotY);
              const lx = ox * cr - oz * sr;
              const lz = ox * sr + oz * cr;
              const pad = 0.21;
              if (Math.abs(lx) < cat.width * 0.5 + pad && Math.abs(lz) < cat.depth * 0.5 + pad) {
                return false;
              }
            }
            return true;
          };
          const pickNextTarget = (curX: number, curZ: number) => {
            for (let tries = 0; tries < 22; tries++) {
              const tx = (Math.random() * 2 - 1) * (bound - 0.08);
              const tz = (Math.random() * 2 - 1) * (bound - 0.08);
              if (Math.hypot(tx - curX, tz - curZ) < 0.75) continue;
              if (isVacSpotFree(tx, tz)) return { tx, tz };
            }
            return { tx: curX, tz: curZ };
          };
          let st = robotVacState.get(uid);
          const dockCos = Math.cos(entry.item.rotY);
          const dockSin = Math.sin(entry.item.rotY);
          if (!st) {
            const startX = entry.item.x + dockSin * 0.24;
            const startZ = entry.item.z + dockCos * 0.24;
            const nxt = pickNextTarget(startX, startZ);
            st = {
              x: startX,
              z: startZ,
              heading: entry.item.rotY,
              targetX: nxt.tx,
              targetZ: nxt.tz,
              pauseTimer: 0.4,
            };
            robotVacState.set(uid, st);
          }
          if (st.pauseTimer > 0) {
            st.pauseTimer -= dt;
          } else {
            const dx = st.targetX - st.x;
            const dz = st.targetZ - st.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.14) {
              const nxt = pickNextTarget(st.x, st.z);
              st.targetX = nxt.tx;
              st.targetZ = nxt.tz;
              st.pauseTimer = 0.65 + Math.random() * 0.9;
            } else {
              const desiredYaw = Math.atan2(dx, dz);
              let diff = desiredYaw - st.heading;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              st.heading += diff * Math.min(1, dt * 4.5);
              const speed = 0.42;
              const nx = st.x + Math.sin(st.heading) * speed * dt;
              const nz = st.z + Math.cos(st.heading) * speed * dt;
              if (isVacSpotFree(nx, nz)) {
                st.x = nx;
                st.z = nz;
              } else {
                const nxt = pickNextTarget(st.x, st.z);
                st.targetX = nxt.tx;
                st.targetZ = nxt.tz;
                st.pauseTimer = 0.25;
              }
            }
          }
          // Check if riding over a rug so the puck lifts smoothly on top
          let onRug = false;
          const itemsAll = houseStateRef.current.items;
          for (let i = 0; i < itemsAll.length; i++) {
            const rug = itemsAll[i];
            if (rug.kind !== 'cozy-rug') continue;
            const rx = st.x - rug.x;
            const rz = st.z - rug.z;
            if (Math.abs(rx) < 0.85 && Math.abs(rz) < 0.85) {
              onRug = true;
              break;
            }
          }
          const relX = st.x - entry.item.x;
          const relZ = st.z - entry.item.z;
          const invCos = Math.cos(-entry.item.rotY);
          const invSin = Math.sin(-entry.item.rotY);
          const localX = relX * invCos - relZ * invSin;
          const localZ = relX * invSin + relZ * invCos;
          puck.position.set(localX, onRug ? 0.022 : 0, localZ);
          puck.rotation.y = st.heading - entry.item.rotY;
        }
      }

      let nearTvInfo: { uid: string; isOn: boolean } | null = null;
      if (modeRef.current === 'play') {
        let bestDist = 0.95;
        for (const item of houseStateRef.current.items) {
          if (item.kind !== 'cozy-tv') continue;
          const d = Math.hypot(item.x - ctrl.pos.x, item.z - ctrl.pos.z);
          if (d < bestDist) {
            bestDist = d;
            nearTvInfo = { uid: item.uid, isOn: Boolean(tvOnMap.get(item.uid)) };
          }
        }
      }
      const nextTvKey = nearTvInfo ? `${nearTvInfo.uid}:${nearTvInfo.isOn}` : '';
      if (nextTvKey !== lastNearTvKey) {
        lastNearTvKey = nextTvKey;
        callbacksRef.current.onNearTvStateChange?.(nearTvInfo);
      }

      const nearSwitch =
        modeRef.current === 'play' &&
        Math.hypot(
          ctrl.pos.x - (-currentRoomHalfSize + 0.16),
          ctrl.pos.z - (currentRoomHalfSize - 0.16)
        ) < 0.8;
      if (nearSwitch !== lastNearSwitchVal) {
        lastNearSwitchVal = nearSwitch;
        callbacksRef.current.onNearSwitchChange?.(nearSwitch);
      }

      let nearLampInfo: { uid: string; name: string; isOn: boolean } | null = null;
      if (modeRef.current === 'play') {
        let bestLampDist = 0.85;
        for (const item of houseStateRef.current.items) {
          if (!isLampKind(item.kind) && !isFanKind(item.kind)) continue;
          const d = Math.hypot(item.x - ctrl.pos.x, item.z - ctrl.pos.z);
          if (d < bestLampDist) {
            bestLampDist = d;
            nearLampInfo = {
              uid: item.uid,
              name: getCatalogItem(item.kind).name,
              isOn: item.lightOn !== false,
            };
          }
        }
      }
      const nextLampKey = nearLampInfo ? `${nearLampInfo.uid}:${nearLampInfo.isOn}` : '';
      if (nextLampKey !== lastNearLampKey) {
        lastNearLampKey = nextLampKey;
        callbacksRef.current.onNearLampChange?.(nearLampInfo);
      }

      if (modeRef.current === 'build') {
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 4.5);
        for (const entry of mountedMap.values()) {
          if (entry.handle.group.visible) {
            entry.handle.setPaintHighlightPulse?.(pulse);
          }
        }
        previewHandle?.setPaintHighlightPulse?.(pulse);
      }

      const isBuildMode = modeRef.current === 'build';
      controls.enablePan = isBuildMode;

      if (!isBuildMode) {
        const camDist = camera.position.distanceTo(controls.target);
        computeHousePlayTarget(ctrl.pos, camDist, _houseCamDesired, currentRoomHalfSize);
        const followAlpha = 1 - Math.exp(-9.0 * dt);
        const dx = (_houseCamDesired.x - controls.target.x) * followAlpha;
        const dy = (_houseCamDesired.y - controls.target.y) * followAlpha;
        const dz = (_houseCamDesired.z - controls.target.z) * followAlpha;
        controls.target.x += dx;
        controls.target.y += dy;
        controls.target.z += dz;
        camera.position.x += dx;
        camera.position.y += dy;
        camera.position.z += dz;
      }

      controls.update();

      if (isBuildMode) {
        const buildTargetLimit = currentRoomHalfSize - 0.25;
        const cx = THREE.MathUtils.clamp(
          controls.target.x,
          -buildTargetLimit,
          buildTargetLimit
        );
        const cy = HOUSE_CAM_CENTER_Y;
        const cz = THREE.MathUtils.clamp(
          controls.target.z,
          -buildTargetLimit,
          buildTargetLimit
        );
        const dx = cx - controls.target.x;
        const dy = cy - controls.target.y;
        const dz = cz - controls.target.z;
        if (dx !== 0 || dy !== 0 || dz !== 0) {
          controls.target.set(cx, cy, cz);
          camera.position.x += dx;
          camera.position.y += dy;
          camera.position.z += dz;
        }
      }

      renderer.render(scene, camera);
      if (!(renderer.domElement as HTMLCanvasElement & { __readyFired?: boolean }).__readyFired) {
        (renderer.domElement as HTMLCanvasElement & { __readyFired?: boolean }).__readyFired = true;
        callbacksRef.current.onSceneReady?.();
      }

      // Zero-re-render 2D projection for pure-icon Sim overhead bubble
      const bubbles = speechBubblesRef.current;
      if (bubbles) {
        const vw = container.clientWidth || window.innerWidth;
        const vh = container.clientHeight || window.innerHeight;
        positionBubbleEl(
          playerBubbleRef.current,
          actors.player.pos.x,
          actors.player.pos.y + 1.42,
          actors.player.pos.z,
          actors.player.rig?.group.visible ? bubbles.playerIcon : null,
          bubbles.playerUntil,
          vw,
          vh
        );
        if (partnerBubbleRef.current) partnerBubbleRef.current.style.display = 'none';
        if (puppyBubbleRef.current) puppyBubbleRef.current.style.display = 'none';
      }

      if (isSoftwareGl) {
        rafId = afterDraw(renderTick);
      } else {
        rafId = requestAnimationFrame(renderTick);
      }
    };

    rafId = requestAnimationFrame(renderTick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      canvasEl.removeEventListener('pointermove', handlePointerMove);
      canvasEl.removeEventListener('pointerdown', handlePointerDown);
      canvasEl.removeEventListener('pointerup', handlePointerUp);
      canvasEl.removeEventListener('pointercancel', handlePointerCancel);
      canvasEl.removeEventListener('contextmenu', handleContextMenu);
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);
      canvasEl.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      for (const actor of [actors.player, actors.partner]) {
        if (actor.rig) {
          scene.remove(actor.rig.group);
          actor.rig.dispose();
        }
      }
      if (puppyRig) {
        scene.remove(puppyRig.group);
        puppyRig.dispose();
      }
      plumbob.dispose();
      if (previewHandle) {
        scene.remove(previewHandle.group);
        previewHandle.dispose();
      }
      for (const entry of mountedMap.values()) {
        furnitureRoot.remove(entry.handle.group);
        entry.handle.dispose();
      }
      mountedMap.clear();
      shell.dispose();
      walkMarkerGeo.dispose();
      walkMarkerMat.dispose();
      previewRingGeo.dispose();
      previewRingMat.dispose();
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.dispose();
    };
  }, []);

  if (errorMsg) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#2E2219] p-6 text-center text-[#FBF5E6]">
        <div className="max-w-sm rounded-2xl border border-[#8A7355] bg-[#3C2D20] p-6">
          <h2 className="font-display text-lg font-bold">Không thể khởi tạo 3D</h2>
          <p className="mt-2 text-sm text-[#DDD1BE]">{errorMsg}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full touch-none select-none" />

      {/* Projected 3D->2D Pure-Icon Sims Overhead Bubbles (zero text) */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        <div
          ref={playerBubbleRef}
          style={{ display: 'none' }}
          className="absolute left-0 top-0"
        >
          {speechBubbles?.playerIcon && (
            <SimIconBubble icon={speechBubbles.playerIcon} ringColor="#36A652" />
          )}
        </div>
        <div
          ref={partnerBubbleRef}
          style={{ display: 'none' }}
          className="absolute left-0 top-0"
        >
          {speechBubbles?.partnerIcon && (
            <SimIconBubble icon={speechBubbles.partnerIcon} ringColor="#D6638E" />
          )}
        </div>
        <div
          ref={puppyBubbleRef}
          style={{ display: 'none' }}
          className="absolute left-0 top-0"
        >
          {speechBubbles?.puppyIcon && (
            <SimIconBubble icon={speechBubbles.puppyIcon} ringColor="#D87D36" compact />
          )}
        </div>
      </div>
    </div>
  );
}

function renderBubbleGlyph(icon: SimBubbleIconId) {
  switch (icon) {
    case 'heart':
      return <Heart className="h-5 w-5 fill-[#EB5486] text-[#EB5486]" />;
    case 'double-heart':
      return (
        <span className="relative flex items-center justify-center">
          <Heart className="h-4 w-4 fill-[#EB5486] text-[#EB5486]" />
          <Heart className="-ml-1.5 -mt-2 h-3 w-3 fill-[#FF85AD] text-[#EB5486]" />
        </span>
      );
    case 'chat':
      return <MessageCircle className="h-5 w-5 fill-[#E8F5FE] text-[#2996CE]" />;
    case 'smile':
      return <Smile className="h-5 w-5 text-[#E59528]" />;
    case 'laugh':
      return <Laugh className="h-5 w-5 text-[#E59528]" />;
    case 'music':
      return <Music className="h-5 w-5 text-[#8A56D9]" />;
    case 'dance':
      return (
        <span className="flex items-center gap-0.5">
          <Music className="h-4 w-4 text-[#8A56D9]" />
          <Sparkles className="h-3.5 w-3.5 text-[#E59528]" />
        </span>
      );
    case 'coffee':
      return <Coffee className="h-5 w-5 text-[#7A4B2A]" />;
    case 'food':
      return <Utensils className="h-5 w-5 text-[#D8742B]" />;
    case 'cook':
      return <Flame className="h-5 w-5 fill-[#F3963E] text-[#DC5A26]" />;
    case 'pet':
      return <PawPrint className="h-5 w-5 fill-[#E08A3C] text-[#B85E1E]" />;
    case 'sleep':
      return <Moon className="h-5 w-5 fill-[#5F7CE0] text-[#455EC2]" />;
    case 'bath':
      return <Droplets className="h-5 w-5 fill-[#5EC8F2] text-[#228BC2]" />;
    case 'sparkles':
      return <Sparkles className="h-5 w-5 text-[#E2A128]" />;
    case 'star':
      return <Star className="h-5 w-5 fill-[#F2B935] text-[#D89319]" />;
    case 'tv':
      return <Tv className="h-5 w-5 text-[#3F7BC9]" />;
  }
}

function SimIconBubble({
  icon,
  ringColor,
  compact = false,
}: {
  icon: SimBubbleIconId;
  ringColor: string;
  compact?: boolean;
}) {
  return (
    <div className="relative flex flex-col items-center">
      <div
        className={`flex items-center justify-center rounded-2xl border-2 bg-[#FFFDF8]/95 shadow-[0_6px_14px_rgba(24,15,8,0.28)] ${
          compact ? 'h-8 min-w-[36px] px-2' : 'h-10 min-w-[44px] px-2.5'
        }`}
        style={{ borderColor: ringColor }}
      >
        {renderBubbleGlyph(icon)}
      </div>
      <span
        className="-mt-1 h-2.5 w-2.5 rotate-45 border-b-2 border-r-2 bg-[#FFFDF8]"
        style={{ borderColor: ringColor }}
      />
    </div>
  );
}
