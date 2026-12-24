import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ArrowLeft,
  Coffee,
  Droplets,
  Heart,
  Laugh,
  MessageCircle,
  Music,
  PawPrint,
  Smile,
  Sparkles,
  Star,
  Ticket,
  Utensils,
} from 'lucide-react';
import { buildMySim3D, MySimRig3D } from '../three/mysimsBuilder';
import { createPlumbobMesh } from '../three/mysimsFurniture';
import {
  applyCarpetRiderPose,
  applyStagRiderPose,
  applyVespaRiderPose,
  buildMount3D,
  MountRig3D,
} from '../three/mysimsMounts';
import { animatePuppyRig, buildPuppy3D, PuppyRig3D } from '../three/mysimsPuppy';
import { buildMySimsTownScene, TownPortalDef, TownSceneHandle } from '../three/mysimsTown';
import { createSafeWebGLRenderer } from '../three/rendererSetup';
import { TownQualityPreference } from '../three/townOptimizer';

// Keep the built 7k-line procedural Town scene warm in memory across screen switches
// so returning from House/Yard/Dance Room is nearly instant instead of freezing for ~5s.
let _cachedTownScene: TownSceneHandle | null = null;
let _cachedTownKey = '';
import { getMountSpec, MountId } from '../types/mounts';
import { MySimConfig } from '../types/mysims';
import {
  getTownWalkSurfaceY,
  isPointInWalkableLakeZone,
  MANEKI_SHRINE_WARP,
  TOWN_BOUNDS,
  TOWN_EMPTY_LOTS,
  TOWN_NPC_PRESETS,
  TOWN_OBSTACLES,
  TownBistroSeat,
  TownLandmarkInfo,
} from '../types/mysimsTown';
import {
  ControlledSim,
  PuppyConfig,
  SimBubbleIconId,
  SpeechBubbleState,
} from '../types/simsLife';
import { findSmartTownPath, NavWaypoint } from '../utils/roomPathfinding';
import type { SocialPulseType } from './MySimsHouseViewport3D';

interface MySimsTownViewport3DProps {
  simConfig: MySimConfig;
  partnerConfig: MySimConfig;
  puppyConfig: PuppyConfig;
  controlledSim: ControlledSim;
  speechBubbles?: SpeechBubbleState;
  socialPulse?: { nonce: number; type: SocialPulseType } | null;
  selectedLandmark: TownLandmarkInfo | null;
  onSelectLandmark: (info: TownLandmarkInfo | null) => void;
  onPartnerClick?: () => void;
  onPuppyClick?: () => void;
  onNpcGreet?: (npcName: string) => void;
  onEnterDanceRoom?: () => void;
  onEnterShoppingMall?: () => void;
  onEnterMountShowroom?: () => void;
  onEnterFurnitureShop?: () => void;
  activeMount?: MountId | null;
  isRidingMount?: boolean;
  coins?: number;
  onSpendCoins?: (amount: number) => boolean;
  qualityPref?: TownQualityPreference;
  warpRequest?: { dest: 'shrine'; nonce: number } | null;
  onSceneReady?: () => void;
}

type TownPose =
  | 'stand'
  | 'walk'
  | 'sit-bench'
  | 'sit-picnic'
  | 'chat'
  | 'hug'
  | 'kiss'
  | 'hold-hands-left'
  | 'hold-hands-right'
  | 'slow-dance'
  | 'whisper'
  | 'pet-sit';

const _townVec3 = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _camRight = new THREE.Vector3();
const TOWN_SIM_START_X = 0.0;
const TOWN_SIM_START_Z = 3.15;
const TOWN_SIM_FOCUS_Y = 0.58;
const TOWN_CAM_MIN_DIST = 2.2;
const TOWN_CAM_MAX_DIST = 18.5;
const TOWN_CAM_DEFAULT_OFFSET = new THREE.Vector3(0.4, 5.2, 8.6);

// Smooth closed cobblestone loop for the rideable Sakura Tram (Outer Ring ↔ Sakura Bus Stop!)
const TOWN_TRAM_LOOP: Array<{ x: number; z: number; pauseSec?: number }> = [
  { x: 22.6, z: 0.0, pauseSec: 7.0 },
  { x: 16.9, z: 0.0 },
  { x: 16.9, z: -14.5 },
  { x: -17.7, z: -14.5 },
  { x: -17.7, z: 13.5 },
  { x: 16.9, z: 13.5 },
  { x: 16.9, z: 0.0 },
];
const _camFrustum = new THREE.Frustum();
const _camProjMatrix = new THREE.Matrix4();

// Walkable destinations across the expanded Town Square + Outskirts
const TOWN_ROAM_DESTINATIONS: Array<{ x: number; z: number; label: string }> = [
  { x: -4.8, z: -1.6, label: 'bistro' },
  { x: 4.8, z: -1.55, label: 'coffee' },
  { x: -4.75, z: -6.4, label: 'game-center' },
  { x: 4.75, z: -6.4, label: 'dance-club' },
  { x: 12.9, z: -6.4, label: 'showroom' },
  { x: -12.75, z: 1.5, label: 'accessory' },
  { x: -12.7, z: -1.5, label: 'pet-shop' },
  { x: 12.7, z: -1.5, label: 'egg-hatchery' },
  { x: -5.0, z: 6.4, label: 'furniture' },
  { x: 0.0, z: 3.1, label: 'south-walk' },
  { x: -4.8, z: 0.0, label: 'west-avenue' },
  { x: 4.8, z: 0.0, label: 'east-avenue' },
  { x: 12.8, z: 0.0, label: 'east-approach' },
  { x: 24.0, z: 0.5, label: 'sakura-lane' },
  { x: 35.4, z: 1.5, label: 'lake-shore' },
  { x: -4.8, z: -23.4, label: 'japanese-hill-base' },
];

function clampTownX(x: number): number {
  return THREE.MathUtils.clamp(x, TOWN_BOUNDS.minX, TOWN_BOUNDS.maxX);
}
function clampTownZ(z: number): number {
  return THREE.MathUtils.clamp(z, TOWN_BOUNDS.minZ, TOWN_BOUNDS.maxZ);
}
function getWalkSurfaceY(x: number, z: number): number {
  return getTownWalkSurfaceY(x, z);
}

function shortestAngleDiff(target: number, current: number): number {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

/**
 * Turn smoothly toward the movement vector first, then step strictly forward (+Z in local Sim space)
 * so characters NEVER walk backwards.
 */
function advanceAgentForward(
  pos: THREE.Vector3,
  currentYaw: number,
  targetX: number,
  targetZ: number,
  speed: number,
  dt: number
): { yaw: number; arrived: boolean } {
  const dx = targetX - pos.x;
  const dz = targetZ - pos.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 0.12) {
    return { yaw: currentYaw, arrived: true };
  }

  const desiredYaw = Math.atan2(dx, dz);
  const diff = shortestAngleDiff(desiredYaw, currentYaw);
  const maxTurn = 12.5 * dt;
  const nextYaw =
    Math.abs(diff) <= maxTurn ? desiredYaw : currentYaw + Math.sign(diff) * maxTurn;

  if (Math.abs(diff) < Math.PI * 0.78) {
    const alignScale = Math.max(0.45, Math.cos(diff * 0.65));
    const step = Math.min(dist, speed * alignScale * dt);
    pos.x += (dx / dist) * step;
    pos.z += (dz / dist) * step;
  }

  return { yaw: nextYaw, arrived: false };
}

function buildWateringCanWithSpout(): { group: THREE.Group; dropsGroup: THREE.Group } {
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: '#D73B34', roughness: 0.4 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: '#F3CF42', roughness: 0.45 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.14, 12), redMat);
  g.add(body);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.032, 0.18, 8), redMat);
  spout.position.set(0, 0.04, 0.11);
  spout.rotation.x = Math.PI * 0.36;
  g.add(spout);
  const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.02, 0.04, 10), yellowMat);
  rose.position.set(0, 0.09, 0.19);
  rose.rotation.x = Math.PI * 0.36;
  g.add(rose);
  const flowerDot = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), yellowMat);
  flowerDot.position.set(0.075, 0, 0);
  g.add(flowerDot);

  const dropsGroup = new THREE.Group();
  dropsGroup.position.set(0, 0.1, 0.21);
  const dropMat = new THREE.MeshStandardMaterial({
    color: '#7DD4F6',
    emissive: '#3B9AC7',
    emissiveIntensity: 0.25,
    roughness: 0.18,
  });
  for (let i = 0; i < 6; i++) {
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 6), dropMat);
    dropsGroup.add(drop);
  }
  g.add(dropsGroup);

  return { group: g, dropsGroup };
}

function animateTownSim(rig: MySimRig3D, elapsed: number, pose: TownPose | 'water') {
  const blinkCycle = elapsed % 3.8;
  rig.setBlinking(pose === 'kiss' || blinkCycle > 3.65);

  const sway = Math.sin(elapsed * 2.4) * 0.03;
  if (rig.pigtailLeft) rig.pigtailLeft.rotation.z = sway;
  if (rig.pigtailRight) rig.pigtailRight.rotation.z = -sway;

  if (pose === 'walk') {
    const stride = elapsed * 8.2;
    rig.hipPivot.position.set(0, Math.abs(Math.sin(stride)) * 0.028, 0);
    rig.hipPivot.rotation.set(0.04, Math.sin(stride) * 0.05, 0);
    rig.headPivot.rotation.set(0.02, Math.sin(stride * 0.5) * 0.04, 0);
    rig.leftLegPivot.rotation.set(Math.sin(stride) * 0.55, 0, 0);
    rig.rightLegPivot.rotation.set(-Math.sin(stride) * 0.55, 0, 0);
    const itemOut = rig.hasHandItem ? 0.22 : 0;
    rig.leftArmPivot.rotation.set(-Math.sin(stride) * 0.45, 0, -0.2);
    rig.rightArmPivot.rotation.set(Math.sin(stride) * (rig.hasHandItem ? 0.28 : 0.45) - (rig.hasHandItem ? 0.12 : 0), 0, 0.2 + itemOut);
    return;
  }

  if (pose === 'sit-bench') {
    const breath = Math.sin(elapsed * 2.0);
    rig.hipPivot.position.set(0, -0.276 + Math.abs(breath) * 0.003, -0.028);
    rig.hipPivot.rotation.set(-0.04, 0, 0);
    rig.headPivot.rotation.set(0.04, Math.sin(elapsed * 1.1) * 0.12, 0);
    rig.leftLegPivot.rotation.set(-Math.PI * 0.46, 0, -0.04);
    rig.rightLegPivot.rotation.set(-Math.PI * 0.46, 0, 0.04);
    rig.leftArmPivot.rotation.set(-0.32, 0, -0.22);
    rig.rightArmPivot.rotation.set(-0.32, 0, rig.hasHandItem ? 0.40 : 0.22);
    return;
  }

  if (pose === 'sit-picnic') {
    rig.hipPivot.position.set(0, -0.276, -0.02);
    rig.hipPivot.rotation.set(0.08, 0, 0);
    rig.headPivot.rotation.set(0.14, Math.sin(elapsed * 1.5) * 0.12, 0);
    rig.leftLegPivot.rotation.set(-Math.PI * 0.48, 0.26, -0.20);
    rig.rightLegPivot.rotation.set(-Math.PI * 0.48, -0.26, 0.20);
    rig.leftArmPivot.rotation.set(-0.48 + Math.sin(elapsed * 2.2) * 0.08, 0, -0.24);
    rig.rightArmPivot.rotation.set(-0.56 + Math.cos(elapsed * 2.1) * 0.08, 0, 0.24);
    return;
  }

  if (pose === 'pet-sit') {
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

  if (pose === 'hug') {
    const hugSway = Math.sin(elapsed * 2.4);
    rig.hipPivot.position.set(0, Math.abs(hugSway) * 0.01, 0);
    rig.hipPivot.rotation.set(0.08, 0, hugSway * 0.035);
    rig.headPivot.rotation.set(0.10, 0.12, 0.14 + hugSway * 0.02);
    rig.leftLegPivot.rotation.set(0, 0, -0.03);
    rig.rightLegPivot.rotation.set(0, 0, 0.03);
    rig.leftArmPivot.rotation.set(-1.12, 0, 0.34);
    rig.rightArmPivot.rotation.set(-1.12, 0, -0.34);
    return;
  }

  if (pose === 'kiss') {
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

  if (pose === 'slow-dance') {
    const waltz = Math.sin(elapsed * 2.1);
    const cosSway = Math.cos(elapsed * 2.1);
    rig.hipPivot.position.set(0, Math.abs(waltz) * 0.014, 0);
    rig.hipPivot.rotation.set(0.05, waltz * 0.16, cosSway * 0.055);
    rig.headPivot.rotation.set(0.06, -waltz * 0.08, 0.10 + cosSway * 0.03);
    rig.leftLegPivot.rotation.set(waltz * 0.12, 0, -0.04);
    rig.rightLegPivot.rotation.set(-waltz * 0.12, 0, 0.04);
    rig.leftArmPivot.rotation.set(-0.96, 0, 0.28 + cosSway * 0.04);
    rig.rightArmPivot.rotation.set(-0.96, 0, -0.28 - cosSway * 0.04);
    return;
  }

  if (pose === 'whisper') {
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

  if (pose === 'hold-hands-left' || pose === 'hold-hands-right') {
    const hhSway = Math.sin(elapsed * 2.8);
    const bounce = Math.abs(Math.sin(elapsed * 2.2)) * 0.012;
    rig.hipPivot.position.set(0, bounce, 0);
    rig.hipPivot.rotation.set(0, pose === 'hold-hands-left' ? 0.14 : -0.14, hhSway * 0.025);
    rig.headPivot.rotation.set(
      0.03,
      pose === 'hold-hands-left' ? 0.18 : -0.18,
      pose === 'hold-hands-left' ? -0.05 : 0.05
    );
    rig.leftLegPivot.rotation.set(0, 0, -0.02);
    rig.rightLegPivot.rotation.set(0, 0, 0.02);
    if (pose === 'hold-hands-left') {
      rig.leftArmPivot.rotation.set(0.05, 0, -0.24 - hhSway * 0.02);
      rig.rightArmPivot.rotation.set(-0.22, 0, 0.46 + hhSway * 0.03);
    } else {
      rig.leftArmPivot.rotation.set(-0.22, 0, -0.46 - hhSway * 0.03);
      rig.rightArmPivot.rotation.set(0.05, 0, 0.24 + hhSway * 0.02);
    }
    return;
  }

  if (pose === 'water') {
    const tilt = Math.sin(elapsed * 2.6) * 0.08;
    rig.hipPivot.position.set(0, -0.02, 0);
    rig.hipPivot.rotation.set(0.2, 0, 0);
    rig.headPivot.rotation.set(0.16, Math.sin(elapsed * 1.1) * 0.06, 0);
    rig.leftLegPivot.rotation.set(-0.08, 0, -0.03);
    rig.rightLegPivot.rotation.set(0.1, 0, 0.03);
    rig.leftArmPivot.rotation.set(-0.32, 0, -0.22);
    rig.rightArmPivot.rotation.set(-1.12 + tilt, 0, 0.14);
    return;
  }

  if (pose === 'chat') {
    const g = Math.sin(elapsed * 4.8);
    rig.hipPivot.position.set(0, Math.abs(Math.sin(elapsed * 2.2)) * 0.01, 0);
    rig.hipPivot.rotation.set(0.02, g * 0.08, 0);
    rig.headPivot.rotation.set(0.05, g * 0.09, Math.sin(elapsed * 2.8) * 0.04);
    rig.leftLegPivot.rotation.set(0, 0, -0.02);
    rig.rightLegPivot.rotation.set(0, 0, 0.02);
    rig.leftArmPivot.rotation.set(-0.52 + g * 0.24, 0, -0.24);
    rig.rightArmPivot.rotation.set(-0.62 - g * 0.24, 0, 0.24);
    return;
  }

  const breath = Math.sin(elapsed * 2.1);
  rig.hipPivot.position.set(0, breath * 0.008, 0);
  rig.hipPivot.rotation.set(0, 0, 0);
  rig.headPivot.rotation.set(breath * 0.02, Math.sin(elapsed * 0.9) * 0.12, 0);
  rig.leftLegPivot.rotation.set(0, 0, -0.02);
  rig.rightLegPivot.rotation.set(0, 0, 0.02);
  const itemOut = rig.hasHandItem ? 0.22 : 0;
  const itemFwd = rig.hasHandItem ? -0.10 : 0;
  rig.leftArmPivot.rotation.set(0.05, 0, -0.22);
  rig.rightArmPivot.rotation.set(0.05 + itemFwd, 0, 0.22 + itemOut);
}

function renderTownBubbleGlyph(icon: SimBubbleIconId) {
  const cls = 'h-4 w-4 shrink-0';
  switch (icon) {
    case 'heart':
    case 'double-heart':
      return <Heart className={`${cls} fill-[#E3568D] text-[#E3568D]`} />;
    case 'chat':
      return <MessageCircle className={`${cls} fill-[#E9F5FD] text-[#2996CE]`} />;
    case 'smile':
      return <Smile className={`${cls} text-[#E39B1D]`} />;
    case 'laugh':
      return <Laugh className={`${cls} text-[#E39B1D]`} />;
    case 'music':
      return <Music className={`${cls} text-[#885CE0]`} />;
    case 'coffee':
      return <Coffee className={`${cls} text-[#8E5933]`} />;
    case 'food':
    case 'cook':
      return <Utensils className={`${cls} text-[#DE7431]`} />;
    case 'pet':
      return <PawPrint className={`${cls} text-[#D87D36]`} />;
    case 'bath':
      return <Droplets className={`${cls} text-[#2D9BD8]`} />;
    case 'star':
      return <Star className={`${cls} fill-[#F2C338] text-[#D89D16]`} />;
    default:
      return <Sparkles className={`${cls} text-[#36A652]`} />;
  }
}

export function MySimsTownViewport3D({
  simConfig,
  partnerConfig,
  puppyConfig,
  controlledSim,
  speechBubbles,
  socialPulse,
  selectedLandmark,
  onSelectLandmark,
  onPartnerClick,
  onPuppyClick,
  onNpcGreet,
  onEnterDanceRoom,
  onEnterShoppingMall,
  onEnterMountShowroom,
  onEnterFurnitureShop,
  activeMount = null,
  isRidingMount = false,
  coins,
  onSpendCoins,
  qualityPref = 'auto',
  warpRequest = null,
  onSceneReady,
}: MySimsTownViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerBubbleElRef = useRef<HTMLDivElement | null>(null);
  const partnerBubbleElRef = useRef<HTMLDivElement | null>(null);
  const puppyBubbleElRef = useRef<HTMLDivElement | null>(null);
  const npcBubbleElRef = useRef<HTMLDivElement | null>(null);

  const [npcBubble, setNpcBubble] = useState<{
    npcId: string;
    icon: SimBubbleIconId;
    until: number;
  } | null>(null);
  const npcBubbleRef = useRef(npcBubble);
  npcBubbleRef.current = npcBubble;

  const speechBubblesRef = useRef(speechBubbles);
  speechBubblesRef.current = speechBubbles;

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isRidingTram, setIsRidingTram] = useState(false);
  const [ticketModal, setTicketModal] = useState<null | 'confirm' | 'already-owned' | 'no-coins'>(null);
  const isRidingTramRef = useRef(false);
  const dismountTramRef = useRef<(() => void) | null>(null);
  const confirmBuyTicketRef = useRef<(() => boolean) | null>(null);
  const teleportToShrineRef = useRef<(() => void) | null>(null);
  const warpRequestRef = useRef(warpRequest);
  warpRequestRef.current = warpRequest;
  const lastHandledWarpNonceRef = useRef<number>(0);

  const coinsRef = useRef(coins);
  coinsRef.current = coins;

  const callbacksRef = useRef({
    onSelectLandmark,
    onPartnerClick,
    onPuppyClick,
    onNpcGreet,
    onEnterDanceRoom,
    onEnterShoppingMall,
    onEnterMountShowroom,
    onEnterFurnitureShop,
    onSpendCoins,
    onSceneReady,
  });
  callbacksRef.current = {
    onSelectLandmark,
    onPartnerClick,
    onPuppyClick,
    onNpcGreet,
    onEnterDanceRoom,
    onEnterShoppingMall,
    onEnterMountShowroom,
    onEnterFurnitureShop,
    onSpendCoins,
    onSceneReady,
  };

  const activeMountRef = useRef<MountId | null>(activeMount);
  activeMountRef.current = activeMount;
  const isRidingMountRef = useRef<boolean>(isRidingMount);
  isRidingMountRef.current = isRidingMount;
  const syncMountRef = useRef<(() => void) | null>(null);

  const simConfigRef = useRef(simConfig);
  simConfigRef.current = simConfig;
  const partnerConfigRef = useRef(partnerConfig);
  partnerConfigRef.current = partnerConfig;
  const puppyConfigRef = useRef(puppyConfig);
  puppyConfigRef.current = puppyConfig;
  const controlledSimRef = useRef(controlledSim);
  controlledSimRef.current = controlledSim;
  const selectedLandmarkRef = useRef(selectedLandmark);
  selectedLandmarkRef.current = selectedLandmark;

  const syncLotsHighlightRef = useRef<((selectedId: string | null) => void) | null>(null);
  const syncCharactersRef = useRef<(() => void) | null>(null);
  const triggerSocialPulseRef = useRef<((type: SocialPulseType) => void) | null>(null);
  const lastPulseNonceRef = useRef<number>(socialPulse?.nonce ?? 0);

  useEffect(() => {
    syncLotsHighlightRef.current?.(selectedLandmark?.id || null);
  }, [selectedLandmark]);

  useEffect(() => {
    syncCharactersRef.current?.();
  }, [simConfig, partnerConfig, puppyConfig, controlledSim]);

  useEffect(() => {
    syncMountRef.current?.();
  }, [activeMount, isRidingMount]);

  useEffect(() => {
    if (!socialPulse) return;
    if (socialPulse.nonce === lastPulseNonceRef.current) return;
    lastPulseNonceRef.current = socialPulse.nonce;
    triggerSocialPulseRef.current?.(socialPulse.type);
  }, [socialPulse]);

  useEffect(() => {
    if (!warpRequest || warpRequest.nonce === lastHandledWarpNonceRef.current) return;
    if (warpRequest.dest === 'shrine' && teleportToShrineRef.current) {
      lastHandledWarpNonceRef.current = warpRequest.nonce;
      teleportToShrineRef.current();
    }
  }, [warpRequest]);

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
        err instanceof Error ? err.message : 'Thiết bị chưa bật WebGL cho bản đồ Thị trấn 3D.'
      );
      return;
    }

    const { renderer, isWebGL2, isSoftwareGl, isLowEnd, isMobile, afterDraw } = setup;
    const enableShadows = renderer.shadowMap.enabled;
    const baseDeviceDpr = window.devicePixelRatio || 1;
    const townPixelRatio = isSoftwareGl
      ? 1
      : qualityPref === 'low'
        ? 1
        : qualityPref === 'high'
          ? Math.min(baseDeviceDpr, 2)
          : Math.min(baseDeviceDpr, isMobile ? 1.25 : 1.5);
    if (renderer.getPixelRatio() !== townPixelRatio) {
      renderer.setPixelRatio(townPixelRatio);
      renderer.setSize(width, height, false);
    }
    if (enableShadows && qualityPref !== 'high') {
      renderer.shadowMap.type = THREE.PCFShadowMap;
    }
    const maxAnisotropy = isWebGL2 && !isLowEnd && !isMobile ? renderer.capabilities.getMaxAnisotropy() : 1;
    const canvasEl = renderer.domElement;
    container.innerHTML = '';
    container.appendChild(canvasEl);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setErrorMsg('Kết nối đồ họa 3D tạm gián đoạn.');
    };
    const handleContextRestored = () => setErrorMsg(null);
    canvasEl.addEventListener('webglcontextlost', handleContextLost);
    canvasEl.addEventListener('webglcontextrestored', handleContextRestored);

    renderer.toneMappingExposure = 1.02;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#78D6FA');
    scene.fog = new THREE.Fog('#78D6FA', isLowEnd ? 26 : 34, isLowEnd ? 56 : 78);

    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    // Skip heavy RoomEnvironment PMREM cubemap (~20-32MB VRAM + shader cost!) on low-RAM / mobile / software GPUs
    if (!isLowEnd && !isMobile && !isSoftwareGl) {
      try {
        pmrem = new THREE.PMREMGenerator(renderer);
        const roomEnv = new RoomEnvironment();
        envTarget = pmrem.fromScene(roomEnv, 0.04);
        scene.environment = envTarget.texture;
        roomEnv.dispose();
      } catch {
        // Safe WebGL1 fallback
      }
    }

    // Extended far plane with tighter near plane (0.65..175) for sharper depth precision & zero Z-fighting
    const initTargetY = getWalkSurfaceY(TOWN_SIM_START_X, TOWN_SIM_START_Z) + TOWN_SIM_FOCUS_Y;
    const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.65, 175);
    camera.position.set(
      TOWN_SIM_START_X + TOWN_CAM_DEFAULT_OFFSET.x,
      initTargetY + TOWN_CAM_DEFAULT_OFFSET.y,
      TOWN_SIM_START_Z + TOWN_CAM_DEFAULT_OFFSET.z
    );

    const controls = new OrbitControls(camera, canvasEl);
    controls.target.set(TOWN_SIM_START_X, initTargetY, TOWN_SIM_START_Z);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.screenSpacePanning = false;
    controls.zoomSpeed = 0.85;
    controls.rotateSpeed = 0.85;
    controls.minDistance = TOWN_CAM_MIN_DIST;
    controls.maxDistance = TOWN_CAM_MAX_DIST;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI * 0.488;
    controls.update();

    const hemiLight = new THREE.HemisphereLight('#FFF9EB', '#4E8F36', isLowEnd ? 1.18 : 0.9);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFF5DE', isLowEnd ? 1.08 : 1.18);
    sunLight.position.set(6.5, 13.5, 8.5);
    scene.add(sunLight.target);
    if (enableShadows) {
      sunLight.castShadow = true;
      const res = isWebGL2 && !isSoftwareGl && !isMobile ? 1024 : 512;
      sunLight.shadow.mapSize.set(res, res);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 32;
      sunLight.shadow.camera.left = -12;
      sunLight.shadow.camera.right = 12;
      sunLight.shadow.camera.top = 12;
      sunLight.shadow.camera.bottom = -12;
      sunLight.shadow.bias = -0.0009;
      sunLight.shadow.normalBias = 0.036;
      // Disable per-frame full shadow redraw; refresh cleanly on 2.0m snapped grid
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
    }
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight('#FFF4E0', isLowEnd ? 0.56 : 0.36);
    fillLight.position.set(-7, 5, 6);
    scene.add(fillLight);

    const townKey = `${enableShadows ? 1 : 0}:${isLowEnd ? 1 : 0}`;
    let town: TownSceneHandle;
    if (_cachedTownScene && _cachedTownKey === townKey) {
      town = _cachedTownScene;
    } else {
      if (_cachedTownScene) {
        _cachedTownScene.dispose();
      }
      town = buildMySimsTownScene(maxAnisotropy, enableShadows, isLowEnd);
      _cachedTownScene = town;
      _cachedTownKey = townKey;
    }
    scene.add(town.group);
    scene.background = new THREE.Color('#78D6FA');

    syncLotsHighlightRef.current = (selectedId: string | null) => {
      town.lotHighlightRings.forEach((ring, lotId) => {
        ring.visible = lotId === selectedId;
      });
    };
    syncLotsHighlightRef.current(selectedLandmarkRef.current?.id || null);

    // Complete expanded Town + Outskirts obstacle map
    const townObstacles = [
      ...TOWN_OBSTACLES,
      ...TOWN_EMPTY_LOTS.map((lot) => ({
        minX: lot.x + lot.signOffsetX - 0.66,
        maxX: lot.x + lot.signOffsetX + 0.66,
        minZ: lot.z + lot.signOffsetZ - 0.3,
        maxZ: lot.z + lot.signOffsetZ + 0.3,
      })),
    ];

    const isWalkablePoint = (gx: number, gz: number, pad = 0.24) =>
      gx >= TOWN_BOUNDS.minX &&
      gx <= TOWN_BOUNDS.maxX &&
      gz >= TOWN_BOUNDS.minZ &&
      gz <= TOWN_BOUNDS.maxZ &&
      isPointInWalkableLakeZone(gx, gz) &&
      !townObstacles.some(
        (b) =>
          gx > b.minX - pad &&
          gx < b.maxX + pad &&
          gz > b.minZ - pad &&
          gz < b.maxZ + pad
      );

    // Smart multi-zone A* pathfinder that guarantees cell spacing <= 0.42m around the Grand Lake
    // so both narrow wooden footbridges are always navigated lengthwise instead of wading water!
    const WEST_BRIDGE_STAGE_X = 36.4;
    const WEST_BRIDGE_STAGE_Z = -0.2;
    const computeSingleWindowPath = (
      sx: number,
      sz: number,
      gx: number,
      gz: number
    ): NavWaypoint[] => {
      const margin = Math.min(sx, gx) >= 32 || Math.max(sx, gx) >= 36 ? 4.5 : 7.5;
      const minX = Math.max(TOWN_BOUNDS.minX, Math.min(sx, gx) - margin);
      const maxX = Math.min(TOWN_BOUNDS.maxX, Math.max(sx, gx) + margin);
      const minZ = Math.max(TOWN_BOUNDS.minZ, Math.min(sz, gz) - margin);
      const maxZ = Math.min(TOWN_BOUNDS.maxZ, Math.max(sz, gz) + margin);
      const maxSpan = Math.max(maxX - minX, maxZ - minZ);
      const lakeActive = maxX > 36.0;
      const desiredCell = lakeActive ? (isLowEnd ? 0.56 : 0.38) : isLowEnd ? 0.72 : 0.5;
      const gridCap = isLowEnd ? 49 : 81;
      const gridSize = Math.min(gridCap, Math.max(31, Math.ceil(maxSpan / desiredCell) + 1));
      return findSmartTownPath(
        sx,
        sz,
        gx,
        gz,
        townObstacles,
        12,
        0.22,
        gridSize,
        {
          bounds: { minX, maxX, minZ, maxZ },
          isWalkable: isPointInWalkableLakeZone,
        }
      );
    };

    const computeSmartTownRoute = (
      sxRaw: number,
      szRaw: number,
      gxRaw: number,
      gzRaw: number
    ): NavWaypoint[] => {
      const sx = clampTownX(sxRaw);
      const sz = clampTownZ(szRaw);
      const gx = clampTownX(gxRaw);
      const gz = clampTownZ(gzRaw);
      const startInLake = sx >= 36.2;
      const goalInLake = gx >= 36.2;
      const span = Math.abs(gx - sx);

      // Crossing long distance between Town/Sakura and Lake/Island/East Bank:
      // route cleanly through the dry-land West Bridge staging approach!
      if (startInLake !== goalInLake && span > 18) {
        const legA = computeSingleWindowPath(sx, sz, WEST_BRIDGE_STAGE_X, WEST_BRIDGE_STAGE_Z);
        const legB = computeSingleWindowPath(WEST_BRIDGE_STAGE_X, WEST_BRIDGE_STAGE_Z, gx, gz);
        return [...legA, ...legB].filter((wp) => isPointInWalkableLakeZone(wp.x, wp.z));
      }

      // Crossing between lower town and elevated Japanese Hill plateau:
      // route cleanly straight through the granite staircase opening!
      const onStairs =
        sx >= -6.45 && sx <= -3.15 && sz >= -30.2 && sz <= -25.4;
      const goalOnStairs =
        gx >= -6.45 && gx <= -3.15 && gz >= -30.2 && gz <= -25.4;
      const startOnHill = sz <= -29.8;
      const goalOnHill = gz <= -29.8;
      if (onStairs && !goalOnStairs) {
        const exitZ = goalOnHill ? -30.5 : -24.6;
        const leg2 = computeSingleWindowPath(-4.8, exitZ, gx, gz);
        return [{ x: -4.8, z: exitZ }, ...leg2].filter((wp) =>
          isPointInWalkableLakeZone(wp.x, wp.z)
        );
      }
      if (startOnHill !== goalOnHill) {
        const entryZ = startOnHill ? -30.5 : -24.6;
        const exitZ = startOnHill ? -24.6 : -30.5;
        const leg1 = computeSingleWindowPath(sx, sz, -4.8, entryZ);
        const leg2 = computeSingleWindowPath(-4.8, exitZ, gx, gz);
        return [...leg1, { x: -4.8, z: exitZ }, ...leg2].filter((wp) =>
          isPointInWalkableLakeZone(wp.x, wp.z)
        );
      }

      return computeSingleWindowPath(sx, sz, gx, gz).filter((wp) =>
        isPointInWalkableLakeZone(wp.x, wp.z)
      );
    };

    // Cozy proportional MySims character scale relative to shops & park bench
    const SIM_SCALE = 0.84;
    let mountedControlSlot: ControlledSim = controlledSimRef.current;

    const getActivePlayerCfg = () =>
      controlledSimRef.current === 'partner' ? partnerConfigRef.current : simConfigRef.current;
    const getActivePartnerCfg = () =>
      controlledSimRef.current === 'partner' ? simConfigRef.current : partnerConfigRef.current;

    const plumbob = createPlumbobMesh();
    plumbob.mesh.visible = false;

    // Lightweight contact-shadow discs shared across Player & NPCs (used when shadow maps are off or adaptively lowered)
    const contactShadowGeo = new THREE.CircleGeometry(0.32, 12);
    contactShadowGeo.rotateX(-Math.PI / 2);
    const contactShadowMat = new THREE.MeshBasicMaterial({
      color: '#1E2918',
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    const contactShadowDiscs: THREE.Mesh[] = [];
    const attachContactShadow = (rigGroup: THREE.Group) => {
      const disc = new THREE.Mesh(contactShadowGeo, contactShadowMat);
      disc.position.y = 0.025;
      disc.visible = !enableShadows;
      contactShadowDiscs.push(disc);
      rigGroup.add(disc);
    };

    // Controlled Sim starting on Central Cobblestone Promenade
    let playerRig = buildMySim3D(getActivePlayerCfg(), maxAnisotropy, enableShadows);
    playerRig.group.scale.setScalar(SIM_SCALE);
    attachContactShadow(playerRig.group);
    const playerPos = new THREE.Vector3(TOWN_SIM_START_X, getWalkSurfaceY(TOWN_SIM_START_X, TOWN_SIM_START_Z), TOWN_SIM_START_Z);
    let playerYaw = Math.PI;
    let playerPose: TownPose = 'stand';
    let playerPath: NavWaypoint[] = [];
    let playerTarget: THREE.Vector3 | null = null;
    let playerStuckTimer = 0;
    let playerProgressX = playerPos.x;
    let playerProgressZ = playerPos.z;
    let pendingArrivalPose: { pose: TownPose; x: number; y: number; z: number; yaw: number } | null =
      null;
    let pendingNpcTalk: string | null = null;
    let pendingPortalId: TownPortalDef['id'] | null = null;
    let activeInsidePortalId: TownPortalDef['id'] | null = null;
    let enteredDanceRoom = false;
    playerRig.group.position.copy(playerPos);
    playerRig.group.rotation.y = playerYaw;
    scene.add(playerRig.group);

    // Rideable Mount Rig (Vespa Tier A OR Persian Flying Carpet Tier S!) + soft exhaust puffs for scooters
    let playerMountRig: MountRig3D | null = null;
    let mountedId: MountId | null = null;
    let vespaWheelSpin = 0;
    let vespaSteerTilt = 0;
    const exhaustPool: Array<{ mesh: THREE.Mesh; life: number; vx: number; vy: number; vz: number }> = [];
    const exhaustGeo = new THREE.SphereGeometry(0.036, 8, 6);
    const exhaustMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i++) {
      const puff = new THREE.Mesh(exhaustGeo, exhaustMat.clone());
      puff.visible = false;
      scene.add(puff);
      exhaustPool.push({ mesh: puff, life: 0, vx: 0, vy: 0, vz: 0 });
    }
    let exhaustSpawnTimer = 0;
    const rebuildMountIfNeeded = () => {
      const targetId = activeMountRef.current;
      if (targetId === mountedId) {
        if (playerMountRig) {
          playerMountRig.group.visible = Boolean(targetId && isRidingMountRef.current && !isRidingTramRef.current);
        }
        return;
      }
      if (playerMountRig) {
        scene.remove(playerMountRig.group);
        playerMountRig.dispose();
        playerMountRig = null;
      }
      mountedId = targetId;
      if (targetId) {
        playerMountRig = buildMount3D(getMountSpec(targetId), maxAnisotropy, enableShadows);
        playerMountRig.group.scale.setScalar(SIM_SCALE);
        playerMountRig.group.position.copy(playerPos);
        playerMountRig.group.rotation.y = playerYaw;
        playerMountRig.group.visible = Boolean(isRidingMountRef.current && !isRidingTramRef.current);
        scene.add(playerMountRig.group);
      }
    };
    syncMountRef.current = rebuildMountIfNeeded;
    rebuildMountIfNeeded();

    // Partner & Pet temporarily hidden in solo mode
    let partnerRig = buildMySim3D(getActivePartnerCfg(), maxAnisotropy, enableShadows);
    partnerRig.group.visible = false;
    const partnerPos = new THREE.Vector3(3.0, getWalkSurfaceY(3.0, -1.55), -1.55);
    let partnerYaw = -0.65;
    let partnerMode: 'free' | 'called-walk' | 'called-pose' = 'free';
    let partnerPose: TownPose = 'stand';
    let partnerPath: NavWaypoint[] = [];
    let partnerTarget: THREE.Vector3 | null = null;
    let partnerFreeTimer = 2.6;
    let pairedPoseUntil = 0;
    let calledActionType: SocialPulseType | null = null;

    let petRig: PuppyRig3D = buildPuppy3D(puppyConfigRef.current, enableShadows);
    petRig.group.visible = false;
    const petPos = new THREE.Vector3(-0.55, getWalkSurfaceY(-0.55, 1.85), 1.85);
    let petYaw = 0.25;
    let petTarget: THREE.Vector3 | null = null;
    let nextPetMoveAt = 2.5;

    syncCharactersRef.current = () => {
      if (controlledSimRef.current !== mountedControlSlot) {
        mountedControlSlot = controlledSimRef.current;
        const oldPlayerPos = playerPos.clone();
        const oldPlayerYaw = playerYaw;
        playerPos.copy(partnerPos);
        playerYaw = partnerYaw;
        partnerPos.copy(oldPlayerPos);
        partnerYaw = oldPlayerYaw;
        playerTarget = null;
        playerPath = [];
        partnerTarget = null;
        partnerPath = [];
        pendingArrivalPose = null;
        partnerMode = 'free';
        playerPose = 'stand';
        partnerPose = 'stand';
      }

      scene.remove(playerRig.group);
      playerRig.dispose();
      playerRig = buildMySim3D(getActivePlayerCfg(), maxAnisotropy, enableShadows);
      playerRig.group.scale.setScalar(SIM_SCALE);
      playerRig.group.position.copy(playerPos);
      playerRig.group.rotation.y = playerYaw;
      playerRig.group.add(plumbob.mesh);
      scene.add(playerRig.group);

      scene.remove(partnerRig.group);
      partnerRig.dispose();
      partnerRig = buildMySim3D(getActivePartnerCfg(), maxAnisotropy, enableShadows);
      partnerRig.group.scale.setScalar(SIM_SCALE);
      partnerRig.group.position.copy(partnerPos);
      partnerRig.group.rotation.y = partnerYaw;
      scene.add(partnerRig.group);

      scene.remove(petRig.group);
      petRig.dispose();
      petRig = buildPuppy3D(puppyConfigRef.current, enableShadows);
      petRig.group.scale.setScalar(0.58);
      petRig.group.position.copy(petPos);
      petRig.group.rotation.y = petYaw;
      scene.add(petRig.group);
    };

    const clock = new THREE.Clock();

    const mapPulseToPose = (pulse: SocialPulseType): TownPose => {
      switch (pulse) {
        case 'hug':
          return 'hug';
        case 'kiss':
          return 'kiss';
        case 'slow-dance':
          return 'slow-dance';
        case 'whisper':
          return 'whisper';
        case 'pet-together':
        case 'sit-beside':
          return 'pet-sit';
        case 'hold-hands':
          return 'hold-hands-right';
        default:
          return 'chat';
      }
    };

    const findMeetingSpotNearPlayer = (pulse: SocialPulseType): { x: number; z: number } => {
      const sideOffset =
        pulse === 'hold-hands'
          ? { dx: Math.cos(playerYaw) * 0.42, dz: -Math.sin(playerYaw) * 0.42 }
          : {
              dx: Math.sin(playerYaw) * (pulse === 'chat' || pulse === 'pet-together' ? 0.68 : 0.48),
              dz: Math.cos(playerYaw) * (pulse === 'chat' || pulse === 'pet-together' ? 0.68 : 0.48),
            };
      const candX = clampTownX(playerPos.x + sideOffset.dx);
      const candZ = clampTownZ(playerPos.z + sideOffset.dz);
      if (isWalkablePoint(candX, candZ, 0.22)) {
        return { x: candX, z: candZ };
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const fx = clampTownX(playerPos.x + Math.cos(a) * 0.68);
        const fz = clampTownZ(playerPos.z + Math.sin(a) * 0.68);
        if (isWalkablePoint(fx, fz, 0.22)) return { x: fx, z: fz };
      }
      return { x: playerPos.x, z: playerPos.z };
    };

    const activatePairedPose = (pulse: SocialPulseType, nowSec: number) => {
      partnerMode = 'called-pose';
      pairedPoseUntil = nowSec + 4.8;
      calledActionType = pulse;

      if (pulse === 'hold-hands') {
        partnerYaw = playerYaw;
        if (playerPose !== 'sit-bench' && playerPose !== 'sit-picnic' && !playerTarget) {
          playerPose = 'hold-hands-left';
        }
        partnerPose = 'hold-hands-right';
        return;
      }

      const lookAtPartner = Math.atan2(partnerPos.x - playerPos.x, partnerPos.z - playerPos.z);
      const lookAtPlayer = Math.atan2(playerPos.x - partnerPos.x, playerPos.z - partnerPos.z);
      partnerYaw = lookAtPlayer;
      if (playerPose !== 'sit-bench' && playerPose !== 'sit-picnic' && !playerTarget) {
        playerYaw = lookAtPartner;
        playerPose = mapPulseToPose(pulse);
      }
      partnerPose = mapPulseToPose(pulse);
    };

    triggerSocialPulseRef.current = (pulseType: SocialPulseType) => {
      const nowSec = clock.elapsedTime;
      // Puppy-only interactions keep Partner independent
      if (pulseType === 'puppy' || pulseType === 'sit-beside') {
        const px = clampTownX(playerPos.x + Math.sin(playerYaw) * 0.52);
        const pz = clampTownZ(playerPos.z + Math.cos(playerYaw) * 0.52);
        if (isWalkablePoint(px, pz, 0.18)) {
          petTarget = new THREE.Vector3(px, getWalkSurfaceY(px, pz), pz);
        }
        if (pulseType === 'sit-beside' && playerPose === 'stand' && !playerTarget) {
          playerPose = 'pet-sit';
        }
        return;
      }

      if (pulseType === 'pet-together') {
        const px = clampTownX(playerPos.x + Math.sin(playerYaw) * 0.45);
        const pz = clampTownZ(playerPos.z + Math.cos(playerYaw) * 0.45);
        if (isWalkablePoint(px, pz, 0.18)) {
          petTarget = new THREE.Vector3(px, getWalkSurfaceY(px, pz), pz);
        }
      }

      const spot = findMeetingSpotNearPlayer(pulseType);
      const dist = Math.hypot(spot.x - partnerPos.x, spot.z - partnerPos.z);
      calledActionType = pulseType;

      if (dist < 0.35) {
        partnerPath = [];
        partnerTarget = null;
        activatePairedPose(pulseType, nowSec);
        return;
      }

      partnerMode = 'called-walk';
      partnerPose = 'stand';
      partnerPos.y = getWalkSurfaceY(partnerPos.x, partnerPos.z);
      const path = computeSmartTownRoute(partnerPos.x, partnerPos.z, spot.x, spot.z);
      partnerPath = path;
      partnerTarget = path[0]
        ? new THREE.Vector3(path[0].x, getWalkSurfaceY(path[0].x, path[0].z), path[0].z)
        : new THREE.Vector3(spot.x, getWalkSurfaceY(spot.x, spot.z), spot.z);
    };

    // 6 Smart Town NPCs
    interface MountedNpc {
      id: string;
      name: string;
      role: string;
      rig: MySimRig3D;
      pos: THREE.Vector3;
      baseX: number;
      baseZ: number;
      homeYaw: number;
      yaw: number;
      homePose: 'water' | 'sit' | 'chat' | 'walk';
      mode: 'roam' | 'water' | 'sit' | 'chat';
      path: NavWaypoint[];
      target: THREE.Vector3 | null;
      stateTimer: number;
      greetUntil: number;
      waterDropsGroup?: THREE.Group;
    }

    const townNpcs: MountedNpc[] = TOWN_NPC_PRESETS.map((preset, idx) => {
      const rig = buildMySim3D(preset.config, maxAnisotropy, enableShadows);
      rig.group.scale.setScalar(SIM_SCALE);
      attachContactShadow(rig.group);
      const initY = preset.pose === 'sit' ? 0.048 : getWalkSurfaceY(preset.x, preset.z);
      rig.group.position.set(preset.x, initY, preset.z);
      rig.group.rotation.y = preset.yaw;

      let waterDropsGroup: THREE.Group | undefined;
      if (preset.pose === 'water') {
        const wc = buildWateringCanWithSpout();
        wc.group.position.set(0.02, -0.34, 0.14);
        wc.group.rotation.x = 1.32;
        rig.rightArmPivot.add(wc.group);
        waterDropsGroup = wc.dropsGroup;
      }

      scene.add(rig.group);
      return {
        id: preset.id,
        name: preset.name,
        role: preset.role,
        rig,
        pos: rig.group.position,
        baseX: preset.x,
        baseZ: preset.z,
        homeYaw: preset.yaw,
        yaw: preset.yaw,
        homePose: preset.pose,
        mode: preset.pose === 'walk' ? 'roam' : preset.pose,
        path: [],
        target: null,
        stateTimer: 1.5 + idx * 1.4,
        greetUntil: 0,
        waterDropsGroup,
      };
    });

    const targetRing = new THREE.Mesh(
      new THREE.RingGeometry(0.14, 0.22, 24),
      new THREE.MeshBasicMaterial({
        color: '#46D46C',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      })
    );
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.07;
    targetRing.visible = false;
    scene.add(targetRing);

    const setPlayerWalkTo = (gxRaw: number, gzRaw: number) => {
      const gx = clampTownX(gxRaw);
      const gz = clampTownZ(gzRaw);
      playerPose = 'stand';
      playerPos.y = getWalkSurfaceY(playerPos.x, playerPos.z);
      if (partnerMode === 'called-pose') {
        partnerMode = 'free';
        partnerPose = 'stand';
        partnerFreeTimer = 3.0;
      }
      const path = computeSmartTownRoute(playerPos.x, playerPos.z, gx, gz);
      playerPath = path;
      const first = path[0];
      playerTarget = first
        ? new THREE.Vector3(first.x, getWalkSurfaceY(first.x, first.z), first.z)
        : null;
      if (playerTarget) {
        const last = path[path.length - 1];
        targetRing.position.set(last.x, getWalkSurfaceY(last.x, last.z) + 0.02, last.z);
        targetRing.visible = true;
      }
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const groundHit = new THREE.Vector3();
    let downX = 0;
    let downY = 0;
    const activePointers = new Set<number>();
    let suppressNextTap = false;

    const handlePointerDown = (e: PointerEvent) => {
      activePointers.add(e.pointerId);
      if (activePointers.size >= 2) {
        suppressNextTap = true;
      }
      downX = e.clientX;
      downY = e.clientY;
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
      if (e.button === 2) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;

      const rect = canvasEl.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      // Click visible Town NPC -> NPC pauses & turns to greet Player, Player walks up to talk
      for (const npc of townNpcs) {
        if (!npc.rig.group.visible) continue;
        if (raycaster.intersectObject(npc.rig.group, true).length > 0) {
          const standDist = 0.68;
          const destX = clampTownX(npc.pos.x + Math.sin(npc.yaw) * standDist);
          const destZ = clampTownZ(npc.pos.z + Math.cos(npc.yaw) * standDist);
          pendingArrivalPose = {
            pose: 'chat',
            x: destX,
            y: getWalkSurfaceY(destX, destZ),
            z: destZ,
            yaw: Math.atan2(npc.pos.x - destX, npc.pos.z - destZ),
          };
          pendingNpcTalk = npc.id;
          npc.greetUntil = clock.elapsedTime + 5.5;
          npc.target = null;
          npc.path = [];
          setPlayerWalkTo(destX, destZ);
          callbacksRef.current.onNpcGreet?.(npc.name);
          return;
        }
      }

      // 4. Click ONLY actionable Town interactables (entry triangle portals, seats, tram).
      //    Ignore all building/landmark/lot boxes so tapping near walls or roofs walks smoothly to the ground!
      const objHits = raycaster.intersectObjects(town.interactables, true);
      if (objHits.length > 0) {
        type TownInteractMeta = {
          kind: 'lot' | 'bench' | 'picnic' | 'landmark' | 'portal';
          id: string;
          title: string;
          subtitle: string;
        };
        const isActionable = (meta: TownInteractMeta | undefined) =>
          !!meta &&
          (meta.kind === 'portal' ||
            meta.kind === 'bench' ||
            meta.kind === 'picnic' ||
            meta.id === 'tram-ticket-sign' ||
            meta.id === 'sakura-bus-stop' ||
            meta.id === 'sakura-tram');

        // Prioritize clicking a bouncing entry triangle even if another prop is nearby
        const portalHit = objHits.find(
          (h) => (h.object.userData.townInteract as TownInteractMeta | undefined)?.kind === 'portal'
        );
        const chosenHit =
          portalHit ??
          objHits.find((h) => isActionable(h.object.userData.townInteract as TownInteractMeta | undefined));
        const meta = chosenHit?.object.userData.townInteract as TownInteractMeta | undefined;
        if (chosenHit && meta) {
          if (meta.kind === 'portal') {
            if (isRidingTramRef.current) dismountTram();
            pendingNpcTalk = null;
            pendingArrivalPose = null;
            const portal = town.portals.find((p) => p.id === meta.id);
            if (portal) {
              const dist = Math.hypot(playerPos.x - portal.x, playerPos.z - portal.z);
              if (dist <= 0.68) {
                if (portal.id === 'dance-club') {
                  if (!enteredDanceRoom) {
                    enteredDanceRoom = true;
                    callbacksRef.current.onEnterDanceRoom?.();
                  }
                } else if (portal.id === 'shopping-mall') {
                  callbacksRef.current.onEnterShoppingMall?.();
                } else if (portal.id === 'mount-showroom') {
                  callbacksRef.current.onEnterMountShowroom?.();
                } else if (portal.id === 'furniture-shop') {
                  callbacksRef.current.onEnterFurnitureShop?.();
                }
              } else {
                // Must walk close and touch the bouncing triangle marker to enter
                pendingPortalId = portal.id;
                setPlayerWalkTo(portal.x, portal.z);
              }
              callbacksRef.current.onSelectLandmark(null);
            }
            return;
          }
          pendingPortalId = null;
          if (meta.kind === 'bench') {
            if (isRidingTramRef.current) dismountTram();
            pendingNpcTalk = null;
            const bistroSeat = chosenHit.object.userData.benchSeat as TownBistroSeat | undefined;
            if (bistroSeat) {
              pendingArrivalPose = {
                pose: 'sit-bench',
                x: bistroSeat.x,
                y: bistroSeat.seatY,
                z: bistroSeat.z,
                yaw: bistroSeat.yaw,
              };
              setPlayerWalkTo(bistroSeat.approachX, bistroSeat.approachZ);
            } else {
              pendingArrivalPose = {
                pose: 'sit-bench',
                x: -2.75,
                y: 0.252,
                z: 4.48,
                yaw: Math.PI,
              };
              setPlayerWalkTo(-2.75, 3.85);
            }
            callbacksRef.current.onSelectLandmark(null);
            return;
          }
          if (meta.kind === 'picnic') {
            if (isRidingTramRef.current) dismountTram();
            pendingNpcTalk = null;
            pendingArrivalPose = {
              pose: 'sit-picnic',
              x: -2.92,
              y: 0.05,
              z: 3.45,
              yaw: Math.PI,
            };
            setPlayerWalkTo(-2.92, 3.92);
            callbacksRef.current.onSelectLandmark(null);
            return;
          }
          // Clicking the station ticket signboard opens confirmation modal (or already-owned notice)
          if (meta.id === 'tram-ticket-sign') {
            setTicketModal(hasTramTicket ? 'already-owned' : 'confirm');
            callbacksRef.current.onSelectLandmark(null);
            return;
          }
          // Only board when a ticket has been purchased AND the tram is stopped at the station!
          // If already riding, clicking the tram dismounts immediately and ends the ticket ride.
          if (meta.id === 'sakura-bus-stop' || meta.id === 'sakura-tram') {
            if (isRidingTramRef.current) {
              dismountTram();
            } else if (hasTramTicket && tramPauseTimer > 0 && tramWpIdx === 0) {
              hasTramTicket = false;
              town.ticketGlow.visible = false;
              pendingNpcTalk = null;
              pendingArrivalPose = null;
              playerTarget = null;
              playerPath = [];
              targetRing.visible = false;
              isRidingTramRef.current = true;
              setIsRidingTram(true);
              tramPauseTimer = Math.min(tramPauseTimer, 0.7);
              playerPose = 'stand';
              playerPos.set(tramPos.x, 0.442, tramPos.z);
              playerYaw = tramYaw;
              playerRig.group.visible = true;
              plumbob.mesh.visible = true;
            }
            callbacksRef.current.onSelectLandmark(null);
            return;
          }
        }
      }

      // 5. Raycast elevated arched wooden bridge decks & Japanese Hill decks
      //    (stairs, plateau & walkable Maneki-Neko Shrine interior floor!) BEFORE flat ground plane.
      const elevatedTargets = [...town.bridgeDeckMeshes, ...town.hillWalkDeckMeshes];
      const deckHits = raycaster.intersectObjects(elevatedTargets, false);
      if (deckHits.length > 0) {
        if (isRidingTramRef.current) dismountTram();
        const dh = deckHits[0].point;
        pendingArrivalPose = null;
        pendingNpcTalk = null;
        pendingPortalId = null;
        callbacksRef.current.onSelectLandmark(null);
        setPlayerWalkTo(dh.x, dh.z);
        return;
      }

      // 6. Click Ground / Cobblestone path -> Smart A* Forward Walk (also dismounts from tram!)
      if (raycaster.ray.intersectPlane(groundPlane, groundHit)) {
        if (isRidingTramRef.current) dismountTram();
        pendingArrivalPose = null;
        pendingNpcTalk = null;
        pendingPortalId = null;
        callbacksRef.current.onSelectLandmark(null);
        setPlayerWalkTo(groundHit.x, groundHit.z);
      }
    };

    const keysDown = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keysDown.add(k);
        pendingArrivalPose = null;
        pendingNpcTalk = null;
        pendingPortalId = null;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysDown.delete(e.key.toLowerCase());

    canvasEl.addEventListener('pointerdown', handlePointerDown);
    canvasEl.addEventListener('pointerup', handlePointerUp);
    canvasEl.addEventListener('pointercancel', handlePointerCancel);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const handleResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / Math.max(1, nh);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh, false);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    const bubbleStyleCache = new WeakMap<HTMLDivElement, { vis: boolean; tx: string }>();
    const projectBubble = (el: HTMLDivElement | null, worldPos: THREE.Vector3, visible: boolean) => {
      if (!el) return;
      const prev = bubbleStyleCache.get(el);
      if (!visible) {
        if (!prev || prev.vis) {
          el.style.opacity = '0';
          bubbleStyleCache.set(el, { vis: false, tx: '' });
        }
        return;
      }
      _townVec3.copy(worldPos);
      _townVec3.y += 1.28;
      _townVec3.project(camera);
      if (_townVec3.z > 1 || _townVec3.z < -1) {
        if (!prev || prev.vis) {
          el.style.opacity = '0';
          bubbleStyleCache.set(el, { vis: false, tx: '' });
        }
        return;
      }
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const sx = (_townVec3.x * 0.5 + 0.5) * w;
      const sy = (-_townVec3.y * 0.5 + 0.5) * h;
      const tx = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      if (!prev || !prev.vis) {
        el.style.opacity = '1';
      }
      if (!prev || prev.tx !== tx) {
        el.style.transform = tx;
        bubbleStyleCache.set(el, { vis: true, tx });
      }
    };

    let frameId = 0;
    let disposed = false;
    let isTabHidden = document.hidden;
    let frameCounter = 0;
    let lastShadowSnapX = Number.NaN;
    let lastShadowSnapZ = Number.NaN;

    const handleVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (!isTabHidden && !disposed) {
        clock.getDelta();
        frameId = isSoftwareGl ? afterDraw(tick) : requestAnimationFrame(tick);
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // Rideable Sakura Tram kinematic state + silent 1-xu ticket state
    let hasTramTicket = false;
    town.ticketGlow.visible = false;
    let tramWpIdx = 0;
    let tramPauseTimer = TOWN_TRAM_LOOP[0].pauseSec ?? 7.0;
    let tramYaw = Math.PI / 2;
    const tramPos = new THREE.Vector3(TOWN_TRAM_LOOP[0].x, 0.032, TOWN_TRAM_LOOP[0].z);
    town.tram.position.copy(tramPos);
    town.tram.rotation.y = tramYaw;

    const dismountTram = (atStation = false) => {
      if (!isRidingTramRef.current) return;
      isRidingTramRef.current = false;
      setIsRidingTram(false);
      // Ticket is consumed whenever a ride ends (loop complete or early hop-off)
      hasTramTicket = false;
      town.ticketGlow.visible = false;
      playerTarget = null;
      playerPath = [];
      targetRing.visible = false;
      playerRig.group.visible = true;
      plumbob.mesh.visible = true;
      const sideX = Math.cos(tramYaw);
      const sideZ = -Math.sin(tramYaw);
      const fwdX = Math.sin(tramYaw);
      const fwdZ = Math.cos(tramYaw);
      const candidates: Array<[number, number]> = atStation
        ? [
            [20.9, -1.35],
            [tramPos.x + sideX * 1.45, tramPos.z + sideZ * 1.45],
            [tramPos.x - sideX * 1.45, tramPos.z - sideZ * 1.45],
          ]
        : [
            [tramPos.x + sideX * 1.35, tramPos.z + sideZ * 1.35],
            [tramPos.x - sideX * 1.35, tramPos.z - sideZ * 1.35],
            [tramPos.x + sideX * 0.9, tramPos.z + sideZ * 0.9],
            [tramPos.x - sideX * 0.9, tramPos.z - sideZ * 0.9],
            [tramPos.x - fwdX * 1.5, tramPos.z - fwdZ * 1.5],
            [tramPos.x, tramPos.z],
          ];
      let found = false;
      for (const [cx, cz] of candidates) {
        const px = clampTownX(cx);
        const pz = clampTownZ(cz);
        if (isWalkablePoint(px, pz, 0.22)) {
          playerPos.set(px, getWalkSurfaceY(px, pz), pz);
          found = true;
          break;
        }
      }
      if (!found) {
        const px = clampTownX(tramPos.x);
        const pz = clampTownZ(tramPos.z);
        playerPos.set(px, getWalkSurfaceY(px, pz), pz);
      }
      playerPose = 'stand';
    };
    confirmBuyTicketRef.current = () => {
      if (hasTramTicket) {
        setTicketModal('already-owned');
        return false;
      }
      const spend = callbacksRef.current.onSpendCoins;
      const ok = spend ? spend(1) : true;
      if (ok) {
        hasTramTicket = true;
        town.ticketGlow.visible = true;
        setTicketModal(null);
        return true;
      }
      setTicketModal('no-coins');
      return false;
    };
    dismountTramRef.current = dismountTram;

    teleportToShrineRef.current = () => {
      if (isRidingTramRef.current) dismountTram();
      pendingNpcTalk = null;
      pendingArrivalPose = null;
      pendingPortalId = null;
      playerPath = [];
      playerTarget = null;
      targetRing.visible = false;
      playerPose = 'stand';
      const wy = getWalkSurfaceY(MANEKI_SHRINE_WARP.x, MANEKI_SHRINE_WARP.z);
      playerPos.set(MANEKI_SHRINE_WARP.x, wy, MANEKI_SHRINE_WARP.z);
      playerYaw = MANEKI_SHRINE_WARP.yaw;
      playerRig.group.position.copy(playerPos);
      playerRig.group.rotation.y = playerYaw;
      controls.target.set(MANEKI_SHRINE_WARP.x, wy + TOWN_SIM_FOCUS_Y + 0.9, -45.5);
      camera.position.set(MANEKI_SHRINE_WARP.x, wy + TOWN_SIM_FOCUS_Y + 3.8, -31.8);
      controls.update();
    };

    if (
      warpRequestRef.current?.dest === 'shrine' &&
      warpRequestRef.current.nonce !== lastHandledWarpNonceRef.current
    ) {
      lastHandledWarpNonceRef.current = warpRequestRef.current.nonce;
      teleportToShrineRef.current();
    }

    let lastRenderMs = 0;
    let lastNpcPathMs = 0;
    const minFrameMs = isLowEnd ? 30 : isMobile ? 25 : 0; // Smooth cool pacing on 2GB RAM / mobile
    let adaptiveLevel = 0; // 0 = default, 1 = lighter DPR & cull, 2 = ultra-smooth (no live shadow redraws)
    let adaptiveMaxDrawDist: number | undefined = undefined;
    let adaptiveShadowsOff = false;
    let slowFrameAccumMs = 0;
    let warmUpMs = 0;
    let smoothedFrameMs = 16.6;

    // Pre-compile WebGL shaders once on real GPUs to prevent stutter while first walking around Town
    if (!isSoftwareGl) {
      try {
        renderer.compile(scene, camera);
      } catch {
        // Non-fatal on older WebGL drivers
      }
    }

    const applyAdaptiveLevel = (level: number) => {
      if (level <= adaptiveLevel) return;
      adaptiveLevel = level;
      if (level === 1) {
        const nextDpr = Math.min(renderer.getPixelRatio(), 1.0);
        if (nextDpr < renderer.getPixelRatio()) {
          renderer.setPixelRatio(nextDpr);
          renderer.setSize(
            container.clientWidth || window.innerWidth,
            container.clientHeight || window.innerHeight,
            false
          );
        }
        adaptiveMaxDrawDist = isLowEnd ? 28 : 34;
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.near = 28;
          scene.fog.far = 62;
        }
      } else if (level >= 2) {
        const nextDpr = Math.min(renderer.getPixelRatio(), isMobile ? 0.85 : 0.9);
        if (nextDpr < renderer.getPixelRatio()) {
          renderer.setPixelRatio(nextDpr);
          renderer.setSize(
            container.clientWidth || window.innerWidth,
            container.clientHeight || window.innerHeight,
            false
          );
        }
        adaptiveMaxDrawDist = 28;
        if (scene.fog instanceof THREE.Fog) {
          scene.fog.near = 24;
          scene.fog.far = 52;
        }
        if (enableShadows && !adaptiveShadowsOff) {
          adaptiveShadowsOff = true;
          sunLight.castShadow = false;
          renderer.shadowMap.enabled = false;
          for (let i = 0; i < contactShadowDiscs.length; i++) {
            contactShadowDiscs[i].visible = true;
          }
        }
      }
    };

    const tick = () => {
      if (disposed || isTabHidden) return;
      const perfNow = performance.now();
      const rawFrameMs = lastRenderMs > 0 ? perfNow - lastRenderMs : 16;
      if (minFrameMs > 0 && lastRenderMs > 0 && rawFrameMs < minFrameMs) {
        frameId = requestAnimationFrame(tick);
        return;
      }
      lastRenderMs = perfNow;
      frameCounter += 1;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const nowMs = Date.now();

      // Automatic Adaptive Quality Governor: step down smoothly if sustained FPS < 28 in 'auto' mode
      if (qualityPref === 'auto' && !isSoftwareGl && adaptiveLevel < 2) {
        if (warmUpMs < 1500) {
          warmUpMs += Math.min(rawFrameMs, 100);
        } else if (rawFrameMs < 250) {
          smoothedFrameMs = smoothedFrameMs * 0.9 + rawFrameMs * 0.1;
          if (smoothedFrameMs > 36) {
            slowFrameAccumMs += rawFrameMs;
            if (slowFrameAccumMs >= 1600) {
              slowFrameAccumMs = 0;
              smoothedFrameMs = 20;
              applyAdaptiveLevel(adaptiveLevel + 1);
            }
          } else {
            slowFrameAccumMs = Math.max(0, slowFrameAccumMs - rawFrameMs * 0.5);
          }
        }
      }

      // 0. Smooth calm loop driving for the Sakura Tram (slowed down & hidden when far/off-screen!)
      let tramMoving = false;
      if (tramPauseTimer > 0) {
        tramPauseTimer = Math.max(0, tramPauseTimer - dt);
      } else {
        const nextIdx = (tramWpIdx + 1) % TOWN_TRAM_LOOP.length;
        const dst = TOWN_TRAM_LOOP[nextIdx];
        const tdx = dst.x - tramPos.x;
        const tdz = dst.z - tramPos.z;
        const tDist = Math.hypot(tdx, tdz);
        const tramSpeed = isRidingTramRef.current ? 2.5 : 1.7;
        if (tDist <= tramSpeed * dt + 0.05) {
          tramPos.x = dst.x;
          tramPos.z = dst.z;
          tramWpIdx = nextIdx;
          if (dst.pauseSec) tramPauseTimer = dst.pauseSec;
          // Auto-dismount when the Sakura Tram completes 1 full loop back at the station!
          if (nextIdx === 0 && isRidingTramRef.current) {
            dismountTram(true);
          }
        } else {
          tramPos.x += (tdx / tDist) * tramSpeed * dt;
          tramPos.z += (tdz / tDist) * tramSpeed * dt;
          const tgtYaw = Math.atan2(tdx, tdz);
          const yd = shortestAngleDiff(tgtYaw, tramYaw);
          tramYaw += Math.sign(yd) * Math.min(Math.abs(yd), 5.0 * dt);
          tramMoving = true;
        }
        town.tram.position.set(tramPos.x, 0.032, tramPos.z);
        town.tram.rotation.y = tramYaw;
      }

      // 1. Player Sim Movement (Always forward!)
      let moveX = 0;
      let moveZ = 0;
      if (keysDown.has('w') || keysDown.has('arrowup')) moveZ -= 1;
      if (keysDown.has('s') || keysDown.has('arrowdown')) moveZ += 1;
      if (keysDown.has('a') || keysDown.has('arrowleft')) moveX -= 1;
      if (keysDown.has('d') || keysDown.has('arrowright')) moveX += 1;

      if (isRidingTramRef.current) {
        if (moveX !== 0 || moveZ !== 0) {
          dismountTram();
        } else {
          playerPos.set(tramPos.x, 0.442, tramPos.z);
          playerYaw = tramYaw;
          playerPose = 'stand';
        }
      }

      const activelyRidingMount = Boolean(
        playerMountRig &&
        activeMountRef.current &&
        isRidingMountRef.current &&
        !isRidingTramRef.current &&
        playerPose !== 'sit-bench' &&
        playerPose !== 'sit-picnic'
      );
      const activeMountSpec = activeMountRef.current ? getMountSpec(activeMountRef.current) : null;
      const speedMult = activelyRidingMount && activeMountSpec ? activeMountSpec.speedMultiplier : 1.0;

      const prevPlayerX = playerPos.x;
      const prevPlayerZ = playerPos.z;
      const prevPlayerYaw = playerYaw;

      let playerWalking = false;
      if (!isRidingTramRef.current && (moveX !== 0 || moveZ !== 0)) {
        playerTarget = null;
        playerPath = [];
        targetRing.visible = false;
        playerPose = 'stand';
        if (partnerMode === 'called-pose') {
          partnerMode = 'free';
          partnerPose = 'stand';
          partnerFreeTimer = 3.0;
        }

        camera.getWorldDirection(_camDir);
        _camDir.y = 0;
        _camDir.normalize();
        _camRight.set(-_camDir.z, 0, _camDir.x);

        const wx = _camRight.x * moveX - _camDir.x * moveZ;
        const wz = _camRight.z * moveX - _camDir.z * moveZ;
        const len = Math.hypot(wx, wz) || 1;
        const moveSpeed = 2.25 * speedMult;
        const nx = clampTownX(playerPos.x + (wx / len) * moveSpeed * dt);
        const nz = clampTownZ(playerPos.z + (wz / len) * moveSpeed * dt);
        if (isWalkablePoint(nx, nz, 0.22)) {
          playerPos.x = nx;
          playerPos.z = nz;
        } else if (isWalkablePoint(nx, playerPos.z, 0.22)) {
          playerPos.x = nx;
        } else if (isWalkablePoint(playerPos.x, nz, 0.22)) {
          playerPos.z = nz;
        }
        playerPos.y = getWalkSurfaceY(playerPos.x, playerPos.z);
        const targetYaw = Math.atan2(wx, wz);
        const diff = shortestAngleDiff(targetYaw, playerYaw);
        playerYaw += Math.sign(diff) * Math.min(Math.abs(diff), (activelyRidingMount ? 8.5 : 10) * dt);
        playerWalking = true;
      } else if (playerTarget) {
        const prevX = playerPos.x;
        const prevZ = playerPos.z;
        const res = advanceAgentForward(
          playerPos,
          playerYaw,
          playerTarget.x,
          playerTarget.z,
          1.92 * speedMult,
          dt
        );
        playerYaw = res.yaw;
        if (!isPointInWalkableLakeZone(playerPos.x, playerPos.z)) {
          // Try sliding along X or Z before aborting so character glides smoothly along lake shoreline
          const slideX = isPointInWalkableLakeZone(playerPos.x, prevZ);
          const slideZ = isPointInWalkableLakeZone(prevX, playerPos.z);
          if (slideX) {
            playerPos.z = prevZ;
          } else if (slideZ) {
            playerPos.x = prevX;
          } else {
            playerPos.x = prevX;
            playerPos.z = prevZ;
            playerTarget = null;
            playerPath = [];
            playerStuckTimer = 0;
            targetRing.visible = false;
          }
        }
        if (playerTarget) {
          playerPos.y = getWalkSurfaceY(playerPos.x, playerPos.z);
          if (Math.hypot(playerPos.x - playerProgressX, playerPos.z - playerProgressZ) > 0.04) {
            playerProgressX = playerPos.x;
            playerProgressZ = playerPos.z;
            playerStuckTimer = 0;
          } else {
            playerStuckTimer += dt;
            if (playerStuckTimer > 0.6) {
              playerStuckTimer = 0;
              if (playerPath.length > 1) {
                playerPath.shift();
                const nxt = playerPath[0];
                playerTarget.set(nxt.x, getWalkSurfaceY(nxt.x, nxt.z), nxt.z);
              } else {
                res.arrived = true;
              }
            }
          }
          if (res.arrived) {
            playerStuckTimer = 0;
            if (playerPath.length > 0) playerPath.shift();
            const nxt = playerPath[0];
            if (nxt) {
              playerTarget.set(nxt.x, getWalkSurfaceY(nxt.x, nxt.z), nxt.z);
            } else {
              playerTarget = null;
              targetRing.visible = false;
              if (pendingArrivalPose) {
                playerPose = pendingArrivalPose.pose;
                playerPos.set(pendingArrivalPose.x, pendingArrivalPose.y, pendingArrivalPose.z);
                playerYaw = pendingArrivalPose.yaw;
                pendingArrivalPose = null;
                if (pendingNpcTalk) {
                  setNpcBubble({
                    npcId: pendingNpcTalk,
                    icon: Math.random() < 0.5 ? 'smile' : 'heart',
                    until: nowMs + 4000,
                  });
                  pendingNpcTalk = null;
                }
              }
            }
          } else {
            playerWalking = true;
          }
        }
      }

      const movedDist = Math.hypot(playerPos.x - prevPlayerX, playerPos.z - prevPlayerZ);
      const yawDelta = shortestAngleDiff(playerYaw, prevPlayerYaw);
      const desiredTilt = activelyRidingMount && playerWalking
        ? THREE.MathUtils.clamp(-yawDelta / Math.max(dt, 0.01) * 0.032, -0.14, 0.14)
        : 0;
      vespaSteerTilt = THREE.MathUtils.lerp(vespaSteerTilt, desiredTilt, Math.min(1, dt * 9));

      playerRig.group.position.copy(playerPos);
      playerRig.group.rotation.y = playerYaw;
      playerRig.group.rotation.z =
        activelyRidingMount && activeMountSpec?.kind === 'scooter' ? vespaSteerTilt : 0;

      if (playerMountRig) {
        playerMountRig.group.visible = activelyRidingMount;
        if (activelyRidingMount && activeMountSpec) {
          playerMountRig.group.position.copy(playerPos);
          if (activeMountSpec.kind === 'carpet') {
            playerMountRig.group.rotation.set(0, playerYaw, 0);
            playerMountRig.updateAnimation?.(elapsed, playerWalking ? 1.0 : 0.0, vespaSteerTilt);
            applyCarpetRiderPose(
              playerRig,
              elapsed,
              activeMountSpec.hoverHeight,
              playerWalking ? 1.0 : 0.0,
              vespaSteerTilt
            );
          } else if (activeMountSpec.kind === 'stag') {
            playerMountRig.group.rotation.set(0, playerYaw, 0);
            playerMountRig.updateAnimation?.(elapsed, playerWalking ? 1.0 : 0.0, vespaSteerTilt);
            applyStagRiderPose(
              playerRig,
              elapsed,
              playerWalking ? 1.0 : 0.0,
              vespaSteerTilt
            );
          } else {
            playerMountRig.group.rotation.set(0, playerYaw, vespaSteerTilt);
            if (movedDist > 0.0005) {
              vespaWheelSpin += movedDist / (0.158 * SIM_SCALE);
            }
            if (playerMountRig.frontWheel) playerMountRig.frontWheel.rotation.x = vespaWheelSpin;
            if (playerMountRig.rearWheel) playerMountRig.rearWheel.rotation.x = vespaWheelSpin;
            if (playerMountRig.steeringGroup) {
              playerMountRig.steeringGroup.rotation.y = THREE.MathUtils.clamp(-vespaSteerTilt * 0.9, -0.22, 0.22);
            }

            if (playerWalking && movedDist > 0.005) {
              exhaustSpawnTimer -= dt;
              if (exhaustSpawnTimer <= 0) {
                exhaustSpawnTimer = 0.095;
                const slot = exhaustPool.find((p) => p.life <= 0);
                if (slot) {
                  slot.life = 0.55;
                  const sinY = Math.sin(playerYaw);
                  const cosY = Math.cos(playerYaw);
                  const ex = playerPos.x + (0.14 * cosY - 0.50 * sinY) * SIM_SCALE;
                  const ez = playerPos.z + (-0.14 * sinY - 0.50 * cosY) * SIM_SCALE;
                  slot.mesh.position.set(ex, playerPos.y + 0.18 * SIM_SCALE, ez);
                  slot.mesh.scale.setScalar(0.6);
                  slot.mesh.visible = true;
                  slot.vx = -sinY * 0.35 + (Math.random() - 0.5) * 0.12;
                  slot.vy = 0.35 + Math.random() * 0.15;
                  slot.vz = -cosY * 0.35 + (Math.random() - 0.5) * 0.12;
                }
              }
            }
            applyVespaRiderPose(playerRig, elapsed, playerWalking ? 1.0 : 0.0, vespaSteerTilt);
          }
        } else {
          animateTownSim(
            playerRig,
            elapsed,
            isRidingTramRef.current ? 'stand' : playerWalking ? 'walk' : playerPose
          );
        }
      } else {
        animateTownSim(
          playerRig,
          elapsed,
          isRidingTramRef.current ? 'stand' : playerWalking ? 'walk' : playerPose
        );
      }

      // Advance exhaust puff particles
      for (const p of exhaustPool) {
        if (p.life <= 0) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.mesh.visible = false;
        } else {
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          const t = 1 - p.life / 0.55;
          p.mesh.scale.setScalar(0.6 + t * 1.45);
          (p.mesh.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.42;
        }
      }

      // Compute tight viewport frustum so off-screen animations, tram, NPCs & petals shut off automatically!
      camera.updateMatrixWorld();
      _camProjMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      _camFrustum.setFromProjectionMatrix(_camProjMatrix);

      // Hide Sakura Tram when far away or off-screen (always visible while player is riding!)
      if (isRidingTramRef.current) {
        town.tram.visible = true;
      } else {
        const tramDistPlayerSq = (tramPos.x - playerPos.x) ** 2 + (tramPos.z - playerPos.z) ** 2;
        const tramDistCamSq = (tramPos.x - camera.position.x) ** 2 + (tramPos.z - camera.position.z) ** 2;
        if (tramDistPlayerSq < 18.5 * 18.5 || tramDistCamSq < 18.5 * 18.5) {
          _townVec3.set(tramPos.x, 1.0, tramPos.z);
          town.tram.visible = _camFrustum.containsPoint(_townVec3) || tramDistPlayerSq < 10 * 10;
        } else {
          town.tram.visible = false;
        }
      }

      // Animate bouncing entry triangle markers, petals & distance/frustum-culled effects seamlessly
      town.updateFrame(
        elapsed,
        dt,
        playerPos.x,
        playerPos.z,
        camera.position.x,
        camera.position.z,
        _camFrustum,
        adaptiveMaxDrawDist
      );
      if (!isRidingTramRef.current && !enteredDanceRoom && playerPose !== 'sit-bench' && playerPose !== 'sit-picnic') {
        let closestPortal: TownPortalDef | null = null;
        let closestDist = Infinity;
        for (const p of town.portals) {
          const d = Math.hypot(playerPos.x - p.x, playerPos.z - p.z);
          if (d < closestDist) {
            closestDist = d;
            closestPortal = p;
          }
        }
        if (activeInsidePortalId && closestDist > 0.92) {
          activeInsidePortalId = null;
        }
        if (closestPortal) {
          const isTargeted = pendingPortalId === closestPortal.id;
          const triggerRadius = isTargeted ? 0.56 : 0.44;
          const canEnter = isTargeted || (playerWalking && activeInsidePortalId !== closestPortal.id);
          if (closestDist <= triggerRadius && canEnter) {
            if (closestPortal.id === 'dance-club') {
              enteredDanceRoom = true;
              pendingPortalId = null;
              playerTarget = null;
              playerPath = [];
              targetRing.visible = false;
              callbacksRef.current.onEnterDanceRoom?.();
            } else if (closestPortal.id === 'shopping-mall') {
              activeInsidePortalId = closestPortal.id;
              pendingPortalId = null;
              playerTarget = null;
              playerPath = [];
              targetRing.visible = false;
              callbacksRef.current.onEnterShoppingMall?.();
            } else if (closestPortal.id === 'mount-showroom') {
              activeInsidePortalId = closestPortal.id;
              pendingPortalId = null;
              playerTarget = null;
              playerPath = [];
              targetRing.visible = false;
              callbacksRef.current.onEnterMountShowroom?.();
            } else if (closestPortal.id === 'furniture-shop') {
              activeInsidePortalId = closestPortal.id;
              pendingPortalId = null;
              playerTarget = null;
              playerPath = [];
              targetRing.visible = false;
              callbacksRef.current.onEnterFurnitureShop?.();
            }
          }
        }
      }

      // 4. Smart Town NPC AI (HIDE meshes & pause ALL animations/AI when far or off-screen!)
      const activeBubbleNpcId = npcBubbleRef.current?.npcId;
      for (const npc of townNpcs) {
        const isGreeting = elapsed < npc.greetUntil;
        const hasBubble = npc.id === activeBubbleNpcId;
        const npcDistSq =
          (npc.pos.x - playerPos.x) ** 2 + (npc.pos.z - playerPos.z) ** 2;
        const npcCamDistSq =
          (npc.pos.x - camera.position.x) ** 2 + (npc.pos.z - camera.position.z) ** 2;
        const npcNear = npcDistSq < 16.5 * 16.5 || npcCamDistSq < 16.5 * 16.5;
        let npcVisible = isGreeting || hasBubble || npcNear;
        if (npcVisible && !isGreeting && !hasBubble && npcDistSq >= 9 * 9) {
          _townVec3.set(npc.pos.x, npc.pos.y + 0.6, npc.pos.z);
          npcVisible = _camFrustum.containsPoint(_townVec3);
        }
        npc.rig.group.visible = npcVisible;
        if (!npcVisible) {
          if (npc.waterDropsGroup) npc.waterDropsGroup.visible = false;
          continue;
        }
        const npcAnimNear = npcVisible;

        if (npc.waterDropsGroup) {
          const pouring = !isGreeting && npc.mode === 'water' && npcDistSq < 15 * 15;
          npc.waterDropsGroup.visible = pouring;
          if (pouring) {
            const drops = npc.waterDropsGroup.children;
            for (let idx = 0; idx < drops.length; idx++) {
              const t = (elapsed * 1.65 + idx * 0.17) % 1;
              drops[idx].position.set(
                ((idx % 3) - 1) * 0.025,
                -t * t * 0.36,
                t * 0.56
              );
            }
          }
        }

        if (isGreeting) {
          const faceYaw = Math.atan2(playerPos.x - npc.pos.x, playerPos.z - npc.pos.z);
          const diff = shortestAngleDiff(faceYaw, npc.yaw);
          npc.yaw += Math.sign(diff) * Math.min(Math.abs(diff), 6.5 * dt);
          npc.rig.group.rotation.y = npc.yaw;
          animateTownSim(npc.rig, elapsed, npc.homePose === 'sit' ? 'sit-picnic' : 'chat');
          continue;
        }

        if (npc.homePose === 'water') {
          const diff = shortestAngleDiff(npc.homeYaw, npc.yaw);
          npc.yaw += Math.sign(diff) * Math.min(Math.abs(diff), 4.0 * dt);
          npc.rig.group.rotation.y = npc.yaw;
          npc.stateTimer -= dt;
          if (npc.stateTimer <= 0) {
            npc.mode = npc.mode === 'water' ? 'chat' : 'water';
            npc.stateTimer = npc.mode === 'water' ? 8.5 : 3.2;
          }
          if (npcAnimNear) {
            animateTownSim(npc.rig, elapsed + 0.5, npc.mode === 'water' ? 'water' : 'stand');
          }
          continue;
        }

        if (npc.homePose === 'sit') {
          const diff = shortestAngleDiff(npc.homeYaw, npc.yaw);
          npc.yaw += Math.sign(diff) * Math.min(Math.abs(diff), 4.0 * dt);
          npc.rig.group.rotation.y = npc.yaw;
          if (npcAnimNear) {
            animateTownSim(npc.rig, elapsed + (npc.id.endsWith('left') ? 0 : 1.7), 'sit-picnic');
          }
          continue;
        }

        if (npc.target) {
          const res = advanceAgentForward(
            npc.pos,
            npc.yaw,
            npc.target.x,
            npc.target.z,
            1.32,
            dt
          );
          npc.yaw = res.yaw;
          npc.pos.y = getWalkSurfaceY(npc.pos.x, npc.pos.z);
          npc.rig.group.rotation.y = npc.yaw;

          if (res.arrived) {
            if (npc.path.length > 0) npc.path.shift();
            const nxt = npc.path[0];
            if (nxt) {
              npc.target.set(nxt.x, getWalkSurfaceY(nxt.x, nxt.z), nxt.z);
            } else {
              npc.target = null;
              npc.mode = 'chat';
              npc.stateTimer = 4.2 + Math.random() * 4.5;

              const peer = townNpcs.find(
                (other) =>
                  other.id !== npc.id &&
                  Math.hypot(other.pos.x - npc.pos.x, other.pos.z - npc.pos.z) < 1.8
              );
              if (peer && !npcBubbleRef.current && Math.random() < 0.55) {
                const icons: SimBubbleIconId[] = ['chat', 'smile', 'laugh', 'music', 'coffee'];
                setNpcBubble({
                  npcId: npc.id,
                  icon: icons[Math.floor(Math.random() * icons.length)],
                  until: nowMs + 3200,
                });
              }
            }
          } else if (npcAnimNear) {
            animateTownSim(npc.rig, elapsed + 1.4, 'walk');
          }
        } else {
          npc.stateTimer -= dt;
          let peer: MountedNpc | undefined;
          for (let oi = 0; oi < townNpcs.length; oi++) {
            const other = townNpcs[oi];
            if (
              other.id !== npc.id &&
              !other.target &&
              Math.hypot(other.pos.x - npc.pos.x, other.pos.z - npc.pos.z) < 1.7
            ) {
              peer = other;
              break;
            }
          }
          const desiredYaw = peer
            ? Math.atan2(peer.pos.x - npc.pos.x, peer.pos.z - npc.pos.z)
            : npc.homeYaw;
          const diff = shortestAngleDiff(desiredYaw, npc.yaw);
          npc.yaw += Math.sign(diff) * Math.min(Math.abs(diff), 4.0 * dt);
          npc.rig.group.rotation.y = npc.yaw;
          if (npcAnimNear) {
            animateTownSim(
              npc.rig,
              elapsed + (npc.id.endsWith('afro') ? 0.3 : 1.9),
              peer ? 'chat' : 'stand'
            );
          }

          if (npc.stateTimer <= 0 && perfNow - lastNpcPathMs > 650) {
            lastNpcPathMs = perfNow;
            const dest =
              TOWN_ROAM_DESTINATIONS[Math.floor(Math.random() * TOWN_ROAM_DESTINATIONS.length)];
            const jx = dest.x + (npc.id.endsWith('afro') ? -0.35 : npc.id.endsWith('blonde') ? 0.35 : 0);
            const jz = dest.z + (npc.id.endsWith('stroller') ? 0.2 : 0);
            const path = computeSmartTownRoute(npc.pos.x, npc.pos.z, jx, jz);
            if (path.length > 0) {
              npc.path = path;
              npc.target = new THREE.Vector3(
                path[0].x,
                getWalkSurfaceY(path[0].x, path[0].z),
                path[0].z
              );
              npc.mode = 'roam';
            } else {
              npc.stateTimer = 3.0;
            }
          }
        }
      }

      if (targetRing.visible) {
        const s = 0.85 + Math.sin(elapsed * 6) * 0.12;
        targetRing.scale.setScalar(s);
      }

      // Smoothly follow the player so zooming in/out always stays centered on the character
      const followAlpha = 1 - Math.exp(-9.5 * dt);
      const dx = (playerPos.x - controls.target.x) * followAlpha;
      const dy = (playerPos.y + TOWN_SIM_FOCUS_Y - controls.target.y) * followAlpha;
      const dz = (playerPos.z - controls.target.z) * followAlpha;
      controls.target.x += dx;
      controls.target.y += dy;
      controls.target.z += dz;
      camera.position.x += dx;
      camera.position.y += dy;
      camera.position.z += dz;
      // Snap sun shadow camera to 2.0m grid (4x fewer full-map shadow re-renders!) & throttle while moving
      if (enableShadows && !adaptiveShadowsOff) {
        const snapX = Math.round(playerPos.x * 0.5) * 2.0;
        const snapZ = Math.round(playerPos.z * 0.5) * 2.0;
        const snappedChanged = snapX !== lastShadowSnapX || snapZ !== lastShadowSnapZ;
        if (snappedChanged) {
          lastShadowSnapX = snapX;
          lastShadowSnapZ = snapZ;
          sunLight.position.set(snapX + 8.0, 14.0, snapZ + 9.0);
          sunLight.target.position.set(snapX, 0, snapZ);
          renderer.shadowMap.needsUpdate = true;
        } else if (playerWalking && frameCounter % 24 === 0) {
          renderer.shadowMap.needsUpdate = true;
        } else if (tramMoving && town.tram.visible && frameCounter % 60 === 0) {
          renderer.shadowMap.needsUpdate = true;
        }
      }

      controls.update();
      const minCamY = getWalkSurfaceY(camera.position.x, camera.position.z) + 0.72;
      if (camera.position.y < minCamY) camera.position.y = minCamY;
      renderer.render(scene, camera);
      if (!(renderer.domElement as HTMLCanvasElement & { __readyFired?: boolean }).__readyFired) {
        (renderer.domElement as HTMLCanvasElement & { __readyFired?: boolean }).__readyFired = true;
        callbacksRef.current.onSceneReady?.();
      }

      // Project Pure-Icon Overhead Speech Bubble after camera update
      const sb = speechBubblesRef.current;
      const pActive = Boolean(sb?.playerIcon && nowMs <= (sb?.playerUntil || 0));
      projectBubble(playerBubbleElRef.current, playerPos, pActive);
      projectBubble(partnerBubbleElRef.current, playerPos, false);
      projectBubble(puppyBubbleElRef.current, playerPos, false);

      const nb = npcBubbleRef.current;
      if (nb && nowMs > nb.until) {
        setNpcBubble(null);
      } else if (nb) {
        const targetNpc = townNpcs.find((n) => n.id === nb.npcId);
        projectBubble(npcBubbleElRef.current, targetNpc ? targetNpc.pos : playerPos, Boolean(targetNpc));
      } else if (npcBubbleElRef.current) {
        npcBubbleElRef.current.style.opacity = '0';
      }

      if (isSoftwareGl) {
        frameId = afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      canvasEl.removeEventListener('pointerdown', handlePointerDown);
      canvasEl.removeEventListener('pointerup', handlePointerUp);
      canvasEl.removeEventListener('pointercancel', handlePointerCancel);
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);
      canvasEl.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      controls.dispose();
      contactShadowGeo.dispose();
      contactShadowMat.dispose();
      town.lotHighlightRings.forEach((ring) => {
        ring.visible = false;
      });
      scene.remove(town.group);
      plumbob.dispose();
      playerRig.dispose();
      if (playerMountRig) playerMountRig.dispose();
      exhaustGeo.dispose();
      exhaustMat.dispose();
      exhaustPool.forEach((p) => (p.mesh.material as THREE.Material).dispose());
      partnerRig.dispose();
      petRig.dispose();
      townNpcs.forEach((n) => n.rig.dispose());
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.dispose();
    };
  }, [qualityPref]);

  if (errorMsg) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#D9EEF9] p-6 text-center text-sm font-bold text-[#3D2E1E]">
        {errorMsg}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full cursor-pointer touch-none select-none" />

      {/* Pure-Icon Overhead Speech Bubbles */}
      <div
        ref={playerBubbleElRef}
        className="pointer-events-none absolute top-0 left-0 z-10 flex items-center justify-center opacity-0 transition-opacity duration-150"
      >
        {speechBubbles?.playerIcon && (
          <div className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#36A652] bg-[#FFFDF8] shadow-md">
            {renderTownBubbleGlyph(speechBubbles.playerIcon)}
            <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-[#36A652] bg-[#FFFDF8]" />
          </div>
        )}
      </div>

      <div
        ref={partnerBubbleElRef}
        className="pointer-events-none absolute top-0 left-0 z-10 flex items-center justify-center opacity-0 transition-opacity duration-150"
      >
        {speechBubbles?.partnerIcon && (
          <div className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#E36596] bg-[#FFFDF8] shadow-md">
            {renderTownBubbleGlyph(speechBubbles.partnerIcon)}
            <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-[#E36596] bg-[#FFFDF8]" />
          </div>
        )}
      </div>

      <div
        ref={puppyBubbleElRef}
        className="pointer-events-none absolute top-0 left-0 z-10 flex items-center justify-center opacity-0 transition-opacity duration-150"
      >
        {speechBubbles?.puppyIcon && (
          <div className="relative flex h-8 w-8 items-center justify-center rounded-full border-2 border-[#D87D36] bg-[#FFFDF8] shadow-md">
            {renderTownBubbleGlyph(speechBubbles.puppyIcon)}
            <span className="absolute -bottom-1.5 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-[#D87D36] bg-[#FFFDF8]" />
          </div>
        )}
      </div>

      <div
        ref={npcBubbleElRef}
        className="pointer-events-none absolute top-0 left-0 z-10 flex items-center justify-center opacity-0 transition-opacity duration-150"
      >
        {npcBubble && (
          <div className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#2996CE] bg-[#FFFDF8] shadow-md">
            {renderTownBubbleGlyph(npcBubble.icon)}
            <span className="absolute -bottom-1.5 left-1/2 h-2.5 w-2.5 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-[#2996CE] bg-[#FFFDF8]" />
          </div>
        )}
      </div>

      {/* Ticket confirmation / already-owned modal panel */}
      {ticketModal && (
        <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-[270px] rounded-2xl border-2 border-[#EC4899]/80 bg-[#FFFDF8] p-4 text-center shadow-2xl">
            <div className="mx-auto mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-[#FCE7F3] text-[#DB2777]">
              <Ticket className="h-5 w-5" />
            </div>
            {ticketModal === 'confirm' && (
              <>
                <h3 className="text-base font-extrabold text-[#831843]">Mua vé tàu</h3>
                <p className="mt-1 text-sm font-bold text-[#B45309]">1 xu</p>
                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setTicketModal(null)}
                    className="flex-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] py-2 text-sm font-bold text-[#475569] transition active:scale-95 hover:bg-[#F1F5F9]"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={() => confirmBuyTicketRef.current?.()}
                    className="flex-1 rounded-xl bg-[#EC4899] py-2 text-sm font-bold text-white shadow-sm transition active:scale-95 hover:bg-[#DB2777]"
                  >
                    Mua vé
                  </button>
                </div>
              </>
            )}
            {ticketModal === 'already-owned' && (
              <>
                <p className="text-sm font-extrabold text-[#831843]">Bạn đã có vé rồi</p>
                <button
                  type="button"
                  onClick={() => setTicketModal(null)}
                  className="mt-4 w-full rounded-xl bg-[#EC4899] py-2 text-sm font-bold text-white shadow-sm transition active:scale-95 hover:bg-[#DB2777]"
                >
                  Đóng
                </button>
              </>
            )}
            {ticketModal === 'no-coins' && (
              <>
                <p className="text-sm font-extrabold text-[#9A3412]">Không đủ xu</p>
                <button
                  type="button"
                  onClick={() => setTicketModal(null)}
                  className="mt-4 w-full rounded-xl bg-[#F59E0B] py-2 text-sm font-bold text-white shadow-sm transition active:scale-95 hover:bg-[#D97706]"
                >
                  Đóng
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Left-corner arrow dismount button shown ONLY while riding the Sakura Tram */}
      {isRidingTram && (
        <button
          type="button"
          onClick={() => dismountTramRef.current?.()}
          aria-label="Rời tàu"
          className="absolute bottom-24 left-4 z-30 flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#EC4899] bg-[#FFFDF8]/95 text-[#BE185D] shadow-lg transition active:scale-95 hover:bg-[#FCE7F3]"
        >
          <ArrowLeft className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}
