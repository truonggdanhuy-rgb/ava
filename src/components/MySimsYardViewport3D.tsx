import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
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
import {
  buildMySimsYardScene,
  getYardSurfaceY,
  YARD_BOUNDS,
  YARD_OBSTACLES,
  YardInteractMeta,
  YardSceneHandle,
} from '../three/mysimsYard';
import {
  animateFarmAnimal,
  buildCropStageMesh,
  buildFarmAnimalMesh,
  buildYardItemMesh,
  FarmAnimalMeshHandle,
  FarmPreviewHandle,
  YardItemMeshHandle,
} from '../three/mysimsYardItems';
import { createSafeWebGLRenderer } from '../three/rendererSetup';
import { getMountSpec, MountId } from '../types/mounts';
import { MySimConfig } from '../types/mysims';
import {
  DEFAULT_EXTERIOR_STYLE,
  getCoopBadgeStatus,
  getCropStage,
  getYardCatalogItem,
  getYardItemAabb,
  isCoopKind,
  isYardSpotValid,
  PlacedYardItem,
  PlacingYardDraft,
  YARD_BUILD_BLOCKED_ZONES,
  YARD_FENCE_INTERIOR,
  YARD_FRONT_MEADOW,
  YardExteriorStyle,
  YardItemKind,
} from '../types/mysimsYardFarm';
import {
  ControlledSim,
  PuppyConfig,
  SimBubbleIconId,
  SpeechBubbleState,
} from '../types/simsLife';
import { AabbObstacle, findSmartTownPath, NavWaypoint } from '../utils/roomPathfinding';
import type { SocialPulseType } from './MySimsHouseViewport3D';

interface MySimsYardViewport3DProps {
  simConfig: MySimConfig;
  partnerConfig: MySimConfig;
  puppyConfig: PuppyConfig;
  controlledSim: ControlledSim;
  activeMount?: MountId | null;
  isRidingMount?: boolean;
  speechBubbles?: SpeechBubbleState;
  socialPulse?: { nonce: number; type: SocialPulseType } | null;
  yardItems: PlacedYardItem[];
  yardMode: 'play' | 'build';
  selectedYardUid: string | null;
  placingYardItem: PlacingYardDraft | null;
  yardGridSnap: boolean;
  onSelectYardItem: (uid: string | null) => void;
  onCommitYardPlacement: (x: number, z: number, rotY: number) => void;
  onCancelYardPlacement: () => void;
  onRotatePlacingYard: () => void;
  onOpenCoop: (uid: string) => void;
  onPotClick?: (uid: string, screenX: number, screenY: number) => void;
  onDismissPotMenu?: () => void;
  onOpenYardShop: () => void;
  onOpenStove?: () => void;
  onOpenDeliveryOrder?: () => void;
  stoveCooking?: boolean;
  stoveReady?: boolean;
  cartStatus?: 'active' | 'cooldown';
  cartLeaveNonce?: number;
  exteriorStyle?: YardExteriorStyle;
  playerName?: string;
  onEnterHouse: () => void;
  onPartnerClick?: () => void;
  onPuppyClick?: () => void;
  onSignboardClick?: () => void;
  onSceneReady?: () => void;
}

type YardPose =
  | 'stand'
  | 'walk'
  | 'sit-bench'
  | 'chat'
  | 'hug'
  | 'kiss'
  | 'hold-hands-left'
  | 'hold-hands-right'
  | 'slow-dance'
  | 'whisper'
  | 'pet-sit';

const _yardVec3 = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _camRight = new THREE.Vector3();

const YARD_SIM_START_X = 0;
const YARD_SIM_START_Z = 2.35;
const YARD_SIM_FOCUS_Y = 0.88;
const YARD_CAM_PLAY_MIN_DIST = 3.2;
const YARD_CAM_PLAY_MAX_DIST = 24.0;
const YARD_CAM_BUILD_MIN_DIST = 4.0;
const YARD_CAM_BUILD_MAX_DIST = 36.0;
const YARD_CAM_DEFAULT_OFFSET = new THREE.Vector3(1.5, 4.9, 10.6);
const YARD_BUILD_TARGET_BOUNDS = {
  minX: -25.0,
  maxX: 25.0,
  minZ: -12.5,
  maxZ: 33.2,
  y: YARD_SIM_FOCUS_Y,
};

const YARD_ROAM_SPOTS: Array<{ x: number; z: number }> = [
  { x: -3.2, z: 2.3 },
  { x: -1.8, z: 3.8 },
  { x: 0.0, z: 4.5 },
  { x: 2.4, z: 3.5 },
  { x: 3.8, z: 2.2 },
  { x: 4.4, z: 4.1 },
  { x: -4.9, z: 3.9 },
  { x: 0.0, z: 6.4 },
];

function shortestAngleDiff(target: number, current: number): number {
  return Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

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

function animateYardSim(rig: MySimRig3D, elapsed: number, pose: YardPose) {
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
    rig.headPivot.rotation.set(0.1, 0.12, 0.14 + hugSway * 0.02);
    rig.leftLegPivot.rotation.set(0, 0, -0.03);
    rig.rightLegPivot.rotation.set(0, 0, 0.03);
    rig.leftArmPivot.rotation.set(-1.12, 0, 0.34);
    rig.rightArmPivot.rotation.set(-1.12, 0, -0.34);
    return;
  }

  if (pose === 'kiss') {
    const breath = Math.sin(elapsed * 1.8);
    rig.hipPivot.position.set(0, breath * 0.005, 0);
    rig.hipPivot.rotation.set(0.1, 0, 0);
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
    rig.headPivot.rotation.set(0.06, -waltz * 0.08, 0.1 + cosSway * 0.03);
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

function renderYardBubbleGlyph(icon: SimBubbleIconId) {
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

export function MySimsYardViewport3D({
  simConfig,
  partnerConfig,
  puppyConfig,
  controlledSim,
  activeMount = null,
  isRidingMount = false,
  speechBubbles,
  socialPulse,
  yardItems,
  yardMode,
  selectedYardUid,
  placingYardItem,
  yardGridSnap,
  onSelectYardItem,
  onCommitYardPlacement,
  onCancelYardPlacement,
  onRotatePlacingYard,
  onOpenCoop,
  onPotClick,
  onDismissPotMenu,
  onOpenYardShop,
  onOpenStove,
  onOpenDeliveryOrder,
  stoveCooking = false,
  stoveReady = false,
  cartStatus = 'active',
  cartLeaveNonce = 0,
  exteriorStyle = DEFAULT_EXTERIOR_STYLE,
  playerName = 'AVA',
  onEnterHouse,
  onPartnerClick,
  onPuppyClick,
  onSignboardClick,
  onSceneReady,
}: MySimsYardViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerBubbleElRef = useRef<HTMLDivElement | null>(null);
  const partnerBubbleElRef = useRef<HTMLDivElement | null>(null);
  const puppyBubbleElRef = useRef<HTMLDivElement | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [signboardNotice, setSignboardNotice] = useState<boolean>(false);

  const speechBubblesRef = useRef(speechBubbles);
  speechBubblesRef.current = speechBubbles;

  const yardItemsRef = useRef(yardItems);
  yardItemsRef.current = yardItems;
  const yardModeRef = useRef(yardMode);
  yardModeRef.current = yardMode;
  const selectedYardUidRef = useRef(selectedYardUid);
  selectedYardUidRef.current = selectedYardUid;
  const placingYardItemRef = useRef(placingYardItem);
  placingYardItemRef.current = placingYardItem;
  const yardGridSnapRef = useRef(yardGridSnap);
  yardGridSnapRef.current = yardGridSnap;

  const stoveCookingRef = useRef(stoveCooking);
  stoveCookingRef.current = stoveCooking;
  const stoveReadyRef = useRef(stoveReady);
  stoveReadyRef.current = stoveReady;
  const cartStatusRef = useRef(cartStatus);
  cartStatusRef.current = cartStatus;
  const cartLeaveNonceRef = useRef(cartLeaveNonce);
  cartLeaveNonceRef.current = cartLeaveNonce;
  const exteriorStyleRef = useRef(exteriorStyle);
  exteriorStyleRef.current = exteriorStyle;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;

  const callbacksRef = useRef({
    onEnterHouse,
    onPartnerClick,
    onPuppyClick,
    onSignboardClick,
    onSelectYardItem,
    onCommitYardPlacement,
    onCancelYardPlacement,
    onRotatePlacingYard,
    onOpenCoop,
    onPotClick,
    onDismissPotMenu,
    onOpenYardShop,
    onOpenStove,
    onOpenDeliveryOrder,
    onSceneReady,
  });
  callbacksRef.current = {
    onEnterHouse,
    onPartnerClick,
    onPuppyClick,
    onSignboardClick,
    onSelectYardItem,
    onCommitYardPlacement,
    onCancelYardPlacement,
    onRotatePlacingYard,
    onOpenCoop,
    onPotClick,
    onDismissPotMenu,
    onOpenYardShop,
    onOpenStove,
    onOpenDeliveryOrder,
    onSceneReady,
  };

  const simConfigRef = useRef(simConfig);
  simConfigRef.current = simConfig;
  const partnerConfigRef = useRef(partnerConfig);
  partnerConfigRef.current = partnerConfig;
  const puppyConfigRef = useRef(puppyConfig);
  puppyConfigRef.current = puppyConfig;
  const controlledSimRef = useRef(controlledSim);
  controlledSimRef.current = controlledSim;

  const syncCharactersRef = useRef<(() => void) | null>(null);
  const syncYardItemsRef = useRef<(() => void) | null>(null);
  const syncGhostRef = useRef<(() => void) | null>(null);
  const syncExteriorRef = useRef<(() => void) | null>(null);
  const syncSignNameRef = useRef<(() => void) | null>(null);
  const triggerSocialPulseRef = useRef<((type: SocialPulseType) => void) | null>(null);
  const lastPulseNonceRef = useRef<number>(socialPulse?.nonce ?? 0);

  const activeMountRef = useRef<MountId | null>(activeMount);
  activeMountRef.current = activeMount;
  const isRidingMountRef = useRef<boolean>(isRidingMount);
  isRidingMountRef.current = isRidingMount;
  const syncMountRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    syncCharactersRef.current?.();
  }, [simConfig, partnerConfig, puppyConfig, controlledSim]);

  useEffect(() => {
    syncMountRef.current?.();
  }, [activeMount, isRidingMount]);

  useEffect(() => {
    syncYardItemsRef.current?.();
  }, [yardItems, yardMode, selectedYardUid, placingYardItem]);

  useEffect(() => {
    syncGhostRef.current?.();
  }, [placingYardItem, yardMode, yardItems, yardGridSnap]);

  useEffect(() => {
    syncExteriorRef.current?.();
  }, [exteriorStyle]);

  useEffect(() => {
    syncSignNameRef.current?.();
  }, [playerName]);

  useEffect(() => {
    if (!socialPulse) return;
    if (socialPulse.nonce === lastPulseNonceRef.current) return;
    lastPulseNonceRef.current = socialPulse.nonce;
    triggerSocialPulseRef.current?.(socialPulse.type);
  }, [socialPulse]);

  useEffect(() => {
    if (!signboardNotice) return;
    const t = window.setTimeout(() => setSignboardNotice(false), 3200);
    return () => window.clearTimeout(t);
  }, [signboardNotice]);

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
        err instanceof Error ? err.message : 'Thiết bị chưa bật WebGL cho sân vườn 3D.'
      );
      return;
    }

    const { renderer, isWebGL2, isSoftwareGl, afterDraw } = setup;
    const enableShadows = renderer.shadowMap.enabled;
    const maxAnisotropy = isWebGL2 ? renderer.capabilities.getMaxAnisotropy() : 2;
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
    scene.background = new THREE.Color('#9ED4F4');
    scene.fog = null;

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

    // Cozy 3/4 framing centered on the player so zooming in/out always keeps the Sim clearly visible
    const initTargetY = getYardSurfaceY(YARD_SIM_START_X, YARD_SIM_START_Z) + YARD_SIM_FOCUS_Y;
    const camera = new THREE.PerspectiveCamera(40, width / Math.max(1, height), 0.7, 130);
    camera.position.set(
      YARD_SIM_START_X + YARD_CAM_DEFAULT_OFFSET.x,
      initTargetY + YARD_CAM_DEFAULT_OFFSET.y,
      YARD_SIM_START_Z + YARD_CAM_DEFAULT_OFFSET.z
    );

    const controls = new OrbitControls(camera, canvasEl);
    controls.target.set(YARD_SIM_START_X, initTargetY, YARD_SIM_START_Z);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.screenSpacePanning = false;
    controls.zoomSpeed = 0.82;
    controls.rotateSpeed = 0.85;
    controls.panSpeed = 0.85;
    controls.minDistance = YARD_CAM_PLAY_MIN_DIST;
    controls.maxDistance = YARD_CAM_PLAY_MAX_DIST;
    controls.minPolarAngle = 0.28;
    controls.maxPolarAngle = Math.PI * 0.435;
    controls.update();

    const handleControlsStart = () => callbacksRef.current.onDismissPotMenu?.();
    controls.addEventListener('start', handleControlsStart);

    const hemiLight = new THREE.HemisphereLight('#FFF9EB', '#4E8F36', 0.88);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFF5DE', 1.16);
    sunLight.position.set(9.5, 16.5, 10.5);
    if (enableShadows) {
      sunLight.castShadow = true;
      const res = isWebGL2 && !isSoftwareGl ? 1024 : 512;
      sunLight.shadow.mapSize.set(res, res);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 48;
      sunLight.shadow.camera.left = -16.5;
      sunLight.shadow.camera.right = 16.5;
      sunLight.shadow.camera.top = 16.5;
      sunLight.shadow.camera.bottom = -16.5;
      sunLight.shadow.bias = -0.0014;
      sunLight.shadow.normalBias = 0.045;
    }
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight('#FFF4E0', 0.34);
    fillLight.position.set(-7, 5.5, 11);
    scene.add(fillLight);

    const yard: YardSceneHandle = buildMySimsYardScene(maxAnisotropy, enableShadows);
    scene.add(yard.group);
    syncExteriorRef.current = () => {
      yard.setExteriorStyle(exteriorStyleRef.current);
    };
    syncSignNameRef.current = () => {
      yard.setSignName(playerNameRef.current);
    };
    yard.setExteriorStyle(exteriorStyleRef.current);
    yard.setSignName(playerNameRef.current);

    // Dynamic placed yard items (coops, terracotta pots, yard decor) + live wandering livestock
    const dynamicYardRoot = new THREE.Group();
    scene.add(dynamicYardRoot);

    interface LiveAnimalRig {
      id: string;
      isSick: boolean;
      seed: number;
      handle: FarmAnimalMeshHandle;
      x: number;
      z: number;
      yaw: number;
      tx: number;
      tz: number;
      pauseUntil: number;
    }

    interface PlacedYardEntry {
      uid: string;
      kind: YardItemKind;
      handle: YardItemMeshHandle;
      animalRoot: THREE.Group;
      animalsSig: string;
      animals: LiveAnimalRig[];
      cropRoot: THREE.Group;
      cropSig: string;
      cropHandle: FarmPreviewHandle | null;
      cropSeed: number;
    }

    const placedEntries = new Map<string, PlacedYardEntry>();

    const pickCoopWanderSpot = (isCow: boolean) => ({
      x: (isCow ? -1.02 : -1.16) + Math.random() * (isCow ? 1.96 : 2.28),
      z: (isCow ? -0.02 : -0.1) + Math.random() * (isCow ? 0.8 : 0.96),
    });

    const syncPotCropMesh = (entry: PlacedYardEntry, item: PlacedYardItem, nowMs: number) => {
      if (item.kind !== 'terracotta-pot') return;
      const crop = item.crop;
      const stage = crop ? getCropStage(crop, nowMs) : null;
      const nextSig = crop && stage ? `${crop.kind}:${stage}` : '';
      if (nextSig === entry.cropSig) return;
      entry.cropRoot.clear();
      entry.cropHandle?.dispose();
      entry.cropHandle = null;
      entry.cropSig = nextSig;
      if (crop && stage) {
        const meshHandle = buildCropStageMesh(crop.kind, stage, enableShadows);
        meshHandle.group.position.set(0, 0.315, 0);
        meshHandle.group.traverse((child) => {
          child.userData.yardPlacedUid = item.uid;
          child.userData.yardPlacedKind = 'terracotta-pot';
        });
        entry.cropRoot.add(meshHandle.group);
        entry.cropHandle = meshHandle;
        entry.handle.setReadyBadge?.(stage === 'mature');
      } else {
        entry.handle.setReadyBadge?.(false);
      }
    };

    const syncYardItems = () => {
      const items = yardItemsRef.current;
      const isBuild = yardModeRef.current === 'build';
      const selUid = selectedYardUidRef.current;
      const activeUids = new Set(items.map((i) => i.uid));
      const nowMs = Date.now();

      for (const [uid, entry] of placedEntries.entries()) {
        if (!activeUids.has(uid)) {
          dynamicYardRoot.remove(entry.handle.group);
          entry.animals.forEach((a) => a.handle.dispose());
          entry.cropHandle?.dispose();
          entry.handle.dispose();
          placedEntries.delete(uid);
        }
      }

      for (const item of items) {
        let entry = placedEntries.get(item.uid);
        if (entry && entry.kind !== item.kind) {
          dynamicYardRoot.remove(entry.handle.group);
          entry.animals.forEach((a) => a.handle.dispose());
          entry.cropHandle?.dispose();
          entry.handle.dispose();
          placedEntries.delete(item.uid);
          entry = undefined;
        }

        if (!entry) {
          const handle = buildYardItemMesh(item.kind, maxAnisotropy, enableShadows);
          const animalRoot = new THREE.Group();
          const cropRoot = new THREE.Group();
          handle.group.add(animalRoot, cropRoot);
          handle.group.traverse((child) => {
            child.userData.yardPlacedUid = item.uid;
            child.userData.yardPlacedKind = item.kind;
          });
          dynamicYardRoot.add(handle.group);
          entry = {
            uid: item.uid,
            kind: item.kind,
            handle,
            animalRoot,
            animalsSig: '',
            animals: [],
            cropRoot,
            cropSig: '',
            cropHandle: null,
            cropSeed: (item.x * 3.7 + item.z * 5.3) % (Math.PI * 2),
          };
          placedEntries.set(item.uid, entry);
        }

        const isBeingMoved = isBuild && placingYardItemRef.current?.movingFromUid === item.uid;
        entry.handle.group.visible = !isBeingMoved;
        entry.handle.group.position.set(item.x, 0.004, item.z);
        entry.handle.group.rotation.y = item.rotY;
        entry.handle.setSelected(isBuild && !isBeingMoved && selUid === item.uid);
        entry.handle.setStatusBadge?.(getCoopBadgeStatus(item));
        syncPotCropMesh(entry, item, nowMs);

        if (isCoopKind(item.kind)) {
          const list = item.animals ?? [];
          const sig = list.map((a) => `${a.id}:${a.stage}:${a.isSick ? 1 : 0}`).join('|');
          if (sig !== entry.animalsSig) {
            const prevById = new Map(entry.animals.map((r) => [r.id, r]));
            const isCow = item.kind === 'cow-pen';
            const nextRigs: LiveAnimalRig[] = list.map((an, idx) => {
              const old = prevById.get(an.id);
              const spot = old
                ? { x: old.x, z: old.z }
                : {
                    x: isCow ? (idx === 0 ? -0.48 : 0.38) : -0.82 + (idx % 3) * 0.78,
                    z: isCow ? 0.36 : idx < 3 ? 0.14 : 0.56,
                  };
              const rigHandle = buildFarmAnimalMesh(
                an.species,
                an.stage,
                an.isSick,
                enableShadows
              );
              rigHandle.group.position.set(spot.x, 0.026, spot.z);
              const yaw = old ? old.yaw : idx % 2 === 0 ? 0.5 : -0.5;
              rigHandle.group.rotation.y = yaw;
              rigHandle.group.traverse((child) => {
                child.userData.yardPlacedUid = item.uid;
                child.userData.yardPlacedKind = item.kind;
              });
              const target = pickCoopWanderSpot(isCow);
              return {
                id: an.id,
                isSick: an.isSick,
                seed: an.seed,
                handle: rigHandle,
                x: spot.x,
                z: spot.z,
                yaw,
                tx: target.x,
                tz: target.z,
                pauseUntil: 1.0 + Math.random() * 2.5,
              };
            });

            entry.animalRoot.clear();
            entry.animals.forEach((a) => a.handle.dispose());
            nextRigs.forEach((r) => entry!.animalRoot.add(r.handle.group));
            entry.animals = nextRigs;
            entry.animalsSig = sig;
          }
        }
      }
    };

    syncYardItemsRef.current = syncYardItems;
    syncYardItems();

    // Subtle lawn build-boundary guide shown only while yardMode === 'build'
    const buildGuideGroup = new THREE.Group();
    const guideDisposables: Array<THREE.BufferGeometry | THREE.Material> = [];
    {
      const iw = YARD_FENCE_INTERIOR.maxX - YARD_FENCE_INTERIOR.minX;
      const id = YARD_FENCE_INTERIOR.maxZ - YARD_FENCE_INTERIOR.minZ;
      const icx = (YARD_FENCE_INTERIOR.minX + YARD_FENCE_INTERIOR.maxX) * 0.5;
      const icz = (YARD_FENCE_INTERIOR.minZ + YARD_FENCE_INTERIOR.maxZ) * 0.5;
      const borderMat = new THREE.MeshBasicMaterial({
        color: '#22C55E',
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      });
      const hGeo = new THREE.PlaneGeometry(iw, 0.08);
      const vGeo = new THREE.PlaneGeometry(0.08, id);
      guideDisposables.push(borderMat, hGeo, vGeo);
      const addEdge = (g: THREE.PlaneGeometry, x: number, z: number) => {
        const m = new THREE.Mesh(g, borderMat);
        m.rotation.x = -Math.PI / 2;
        m.position.set(x, 0.022, z);
        buildGuideGroup.add(m);
      };
      addEdge(hGeo, icx, YARD_FENCE_INTERIOR.minZ);
      addEdge(hGeo, icx, YARD_FENCE_INTERIOR.maxZ);
      addEdge(vGeo, YARD_FENCE_INTERIOR.minX, icz);
      addEdge(vGeo, YARD_FENCE_INTERIOR.maxX, icz);

      // Front open meadow across the road (decorable!)
      const fw = YARD_FRONT_MEADOW.maxX - YARD_FRONT_MEADOW.minX;
      const fd = YARD_FRONT_MEADOW.maxZ - YARD_FRONT_MEADOW.minZ;
      const fcx = (YARD_FRONT_MEADOW.minX + YARD_FRONT_MEADOW.maxX) * 0.5;
      const fcz = (YARD_FRONT_MEADOW.minZ + YARD_FRONT_MEADOW.maxZ) * 0.5;
      const fhGeo = new THREE.PlaneGeometry(fw, 0.08);
      const fvGeo = new THREE.PlaneGeometry(0.08, fd);
      guideDisposables.push(fhGeo, fvGeo);
      addEdge(fhGeo, fcx, YARD_FRONT_MEADOW.minZ);
      addEdge(fhGeo, fcx, YARD_FRONT_MEADOW.maxZ);
      addEdge(fvGeo, YARD_FRONT_MEADOW.minX, fcz);
      addEdge(fvGeo, YARD_FRONT_MEADOW.maxX, fcz);

      const blockMat = new THREE.MeshBasicMaterial({
        color: '#EF4444',
        transparent: true,
        opacity: 0.12,
        depthWrite: false,
      });
      guideDisposables.push(blockMat);
      for (const z of YARD_BUILD_BLOCKED_ZONES) {
        const bg = new THREE.PlaneGeometry(z.maxX - z.minX, z.maxZ - z.minZ);
        guideDisposables.push(bg);
        const bm = new THREE.Mesh(bg, blockMat);
        bm.rotation.x = -Math.PI / 2;
        bm.position.set((z.minX + z.maxX) * 0.5, 0.018, (z.minZ + z.maxZ) * 0.5);
        buildGuideGroup.add(bm);
      }
    }
    buildGuideGroup.visible = false;
    scene.add(buildGuideGroup);

    // Ghost placement preview
    const ghostRoot = new THREE.Group();
    ghostRoot.visible = false;
    scene.add(ghostRoot);
    let ghostKind: YardItemKind | null = null;
    let ghostInitKey: string | null = null;
    let ghostHandle: YardItemMeshHandle | null = null;
    let ghostFootprintGeo: THREE.PlaneGeometry | null = null;
    const ghostMat = new THREE.MeshBasicMaterial({
      color: '#34D35C',
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    const ghostFootprintMat = new THREE.MeshBasicMaterial({
      color: '#22C55E',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    let ghostPosX = -2.2;
    let ghostPosZ = 4.1;

    const snapCoord = (v: number) =>
      yardGridSnapRef.current ? Math.round(v * 2) / 2 : Math.round(v * 10) / 10;

    const refreshGhostTransform = () => {
      const draft = placingYardItemRef.current;
      const isBuild = yardModeRef.current === 'build';
      buildGuideGroup.visible = isBuild;
      if (!isBuild || !draft || !ghostHandle) {
        ghostRoot.visible = false;
        return;
      }
      ghostRoot.visible = true;
      ghostRoot.position.set(ghostPosX, 0.008, ghostPosZ);
      ghostRoot.rotation.y = draft.rotY;
      const valid = isYardSpotValid(
        draft.kind,
        ghostPosX,
        ghostPosZ,
        draft.rotY,
        yardItemsRef.current,
        draft.movingFromUid
      );
      ghostMat.color.set(valid ? '#34D35C' : '#EF4444');
      ghostFootprintMat.color.set(valid ? '#22C55E' : '#DC2626');
    };

    const syncGhost = () => {
      const draft = placingYardItemRef.current;
      const isBuild = yardModeRef.current === 'build';
      buildGuideGroup.visible = isBuild;
      if (!isBuild || !draft) {
        ghostRoot.visible = false;
        ghostInitKey = null;
        return;
      }
      if (ghostKind !== draft.kind) {
        ghostRoot.clear();
        ghostHandle?.dispose();
        ghostFootprintGeo?.dispose();
        ghostHandle = buildYardItemMesh(draft.kind, 1, false);
        ghostHandle.setSelected(false);
        ghostHandle.setStatusBadge?.('none');
        ghostHandle.group.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.material = ghostMat;
          }
        });
        ghostRoot.add(ghostHandle.group);
        const cat = getYardCatalogItem(draft.kind);
        ghostFootprintGeo = new THREE.PlaneGeometry(cat.width, cat.depth);
        const fp = new THREE.Mesh(ghostFootprintGeo, ghostFootprintMat);
        fp.rotation.x = -Math.PI / 2;
        fp.position.y = 0.03;
        ghostRoot.add(fp);
        ghostKind = draft.kind;
      }
      const nextKey = `${draft.kind}|${draft.movingFromUid ?? ''}|${draft.storedCoopUid ?? ''}|${draft.storedPotUid ?? ''}`;
      if (ghostInitKey !== nextKey) {
        if (draft.movingSnapshot) {
          ghostPosX = draft.movingSnapshot.x;
          ghostPosZ = draft.movingSnapshot.z;
        } else {
          // Place preview in the zone currently in view (front meadow across the road vs inner fenced yard)
          const zone = controls.target.z >= 10 ? YARD_FRONT_MEADOW : YARD_FENCE_INTERIOR;
          ghostPosX = snapCoord(THREE.MathUtils.clamp(controls.target.x, zone.minX + 1.2, zone.maxX - 1.2));
          ghostPosZ = snapCoord(THREE.MathUtils.clamp(controls.target.z, zone.minZ + 1.2, zone.maxZ - 1.2));
        }
      }
      ghostInitKey = nextKey;
      refreshGhostTransform();
    };
    syncGhostRef.current = syncGhost;

    const getAllObstacles = (): AabbObstacle[] => [
      ...YARD_OBSTACLES,
      ...yardItemsRef.current
        .filter((it) => !getYardCatalogItem(it.kind).isFlatWalkable)
        .map(getYardItemAabb),
    ];

    const hitsAnyObstacle = (gx: number, gz: number, obs: AabbObstacle[], pad: number) =>
      obs.some(
        (b) =>
          gx > b.minX - pad &&
          gx < b.maxX + pad &&
          gz > b.minZ - pad &&
          gz < b.maxZ + pad
      );

    const isWalkablePoint = (gx: number, gz: number, pad = 0.24) =>
      gx >= YARD_BOUNDS.minX &&
      gx <= YARD_BOUNDS.maxX &&
      gz >= YARD_BOUNDS.minZ &&
      gz <= YARD_BOUNDS.maxZ &&
      !hitsAnyObstacle(gx, gz, getAllObstacles(), pad);

    // Proportional character scale (~1.58m tall vs 2.02m front door & 0.66m picket fence, matching reference)
    const SIM_SCALE = 1.42;

    const getActivePlayerCfg = () =>
      controlledSimRef.current === 'partner' ? partnerConfigRef.current : simConfigRef.current;
    const getActivePartnerCfg = () =>
      controlledSimRef.current === 'partner' ? simConfigRef.current : partnerConfigRef.current;

    const plumbob = createPlumbobMesh();
    plumbob.mesh.visible = false;

    // Controlled Sim starts on front stepping stones looking out toward gate
    let playerRig = buildMySim3D(getActivePlayerCfg(), maxAnisotropy, enableShadows);
    playerRig.group.scale.setScalar(SIM_SCALE);
    const playerPos = new THREE.Vector3(0, getYardSurfaceY(0, 2.35), 2.35);
    let playerYaw = 0;
    let playerPose: YardPose = 'stand';
    let playerPath: NavWaypoint[] = [];
    let playerTarget: THREE.Vector3 | null = null;
    let playerStuckTimer = 0;
    let playerProgressX = playerPos.x;
    let playerProgressZ = playerPos.z;
    let pendingArrivalPose: { pose: YardPose; x: number; y: number; z: number; yaw: number } | null =
      null;
    let pendingShopOpen = false;
    let pendingStoveOpen = false;
    let pendingEnterHouse = false;
    let lastObservedCartStatus = cartStatusRef.current;
    let lastObservedCartNonce = cartLeaveNonceRef.current;
    yard.setCartMode('parked');
    let enteredHouse = false;
    playerRig.group.position.copy(playerPos);
    playerRig.group.rotation.y = playerYaw;
    scene.add(playerRig.group);

    // Rideable Mount Rig in the Yard (scooter & flying carpet!) + soft exhaust puffs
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
          playerMountRig.group.visible = Boolean(targetId && isRidingMountRef.current);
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
        playerMountRig.group.visible = Boolean(isRidingMountRef.current);
        scene.add(playerMountRig.group);
      }
    };
    syncMountRef.current = rebuildMountIfNeeded;
    rebuildMountIfNeeded();

    // Partner & Pet temporarily hidden in solo mode
    let partnerRig = buildMySim3D(getActivePartnerCfg(), maxAnisotropy, enableShadows);
    partnerRig.group.visible = false;
    const partnerPos = new THREE.Vector3(-2.3, getYardSurfaceY(-2.3, 2.65), 2.65);
    let partnerYaw = 0.35;
    let partnerMode: 'free' | 'called-walk' | 'called-pose' = 'free';
    let partnerPose: YardPose = 'stand';
    let partnerPath: NavWaypoint[] = [];
    let partnerTarget: THREE.Vector3 | null = null;
    let partnerFreeTimer = 2.4;
    let pairedPoseUntil = 0;
    let calledActionType: SocialPulseType | null = null;

    let petRig: PuppyRig3D = buildPuppy3D(puppyConfigRef.current, enableShadows);
    petRig.group.visible = false;
    const petPos = new THREE.Vector3(1.1, getYardSurfaceY(1.1, 2.8), 2.8);
    let petYaw = -0.3;
    let petTarget: THREE.Vector3 | null = null;
    let nextPetMoveAt = 2.2;

    syncCharactersRef.current = () => {
      scene.remove(playerRig.group);
      playerRig.dispose();
      playerRig = buildMySim3D(getActivePlayerCfg(), maxAnisotropy, enableShadows);
      playerRig.group.scale.setScalar(SIM_SCALE);
      playerRig.group.position.copy(playerPos);
      playerRig.group.rotation.y = playerYaw;
      scene.add(playerRig.group);
    };

    const clock = new THREE.Clock();

    const mapPulseToPose = (pulse: SocialPulseType): YardPose => {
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
          ? { dx: Math.cos(playerYaw) * 0.48, dz: -Math.sin(playerYaw) * 0.48 }
          : {
              dx: Math.sin(playerYaw) * (pulse === 'chat' || pulse === 'pet-together' ? 0.76 : 0.54),
              dz: Math.cos(playerYaw) * (pulse === 'chat' || pulse === 'pet-together' ? 0.76 : 0.54),
            };
      const candX = THREE.MathUtils.clamp(
        playerPos.x + sideOffset.dx,
        YARD_BOUNDS.minX,
        YARD_BOUNDS.maxX
      );
      const candZ = THREE.MathUtils.clamp(
        playerPos.z + sideOffset.dz,
        YARD_BOUNDS.minZ,
        YARD_BOUNDS.maxZ
      );
      if (isWalkablePoint(candX, candZ, 0.22)) {
        return { x: candX, z: candZ };
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const fx = THREE.MathUtils.clamp(
          playerPos.x + Math.cos(a) * 0.75,
          YARD_BOUNDS.minX,
          YARD_BOUNDS.maxX
        );
        const fz = THREE.MathUtils.clamp(
          playerPos.z + Math.sin(a) * 0.75,
          YARD_BOUNDS.minZ,
          YARD_BOUNDS.maxZ
        );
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
        if (playerPose !== 'sit-bench' && !playerTarget) {
          playerPose = 'hold-hands-left';
        }
        partnerPose = 'hold-hands-right';
        return;
      }

      const lookAtPartner = Math.atan2(partnerPos.x - playerPos.x, partnerPos.z - playerPos.z);
      const lookAtPlayer = Math.atan2(playerPos.x - partnerPos.x, playerPos.z - partnerPos.z);
      partnerYaw = lookAtPlayer;
      if (playerPose !== 'sit-bench' && !playerTarget) {
        playerYaw = lookAtPartner;
        playerPose = mapPulseToPose(pulse);
      }
      partnerPose = mapPulseToPose(pulse);
    };

    triggerSocialPulseRef.current = (pulseType: SocialPulseType) => {
      const nowSec = clock.elapsedTime;
      if (pulseType === 'puppy' || pulseType === 'sit-beside') {
        const px = THREE.MathUtils.clamp(
          playerPos.x + Math.sin(playerYaw) * 0.56,
          YARD_BOUNDS.minX,
          YARD_BOUNDS.maxX
        );
        const pz = THREE.MathUtils.clamp(
          playerPos.z + Math.cos(playerYaw) * 0.56,
          YARD_BOUNDS.minZ,
          YARD_BOUNDS.maxZ
        );
        if (isWalkablePoint(px, pz, 0.18)) {
          petTarget = new THREE.Vector3(px, getYardSurfaceY(px, pz), pz);
        }
        if (pulseType === 'sit-beside' && playerPose === 'stand' && !playerTarget) {
          playerPose = 'pet-sit';
        }
        return;
      }

      if (pulseType === 'pet-together') {
        const px = THREE.MathUtils.clamp(
          playerPos.x + Math.sin(playerYaw) * 0.5,
          YARD_BOUNDS.minX,
          YARD_BOUNDS.maxX
        );
        const pz = THREE.MathUtils.clamp(
          playerPos.z + Math.cos(playerYaw) * 0.5,
          YARD_BOUNDS.minZ,
          YARD_BOUNDS.maxZ
        );
        if (isWalkablePoint(px, pz, 0.18)) {
          petTarget = new THREE.Vector3(px, getYardSurfaceY(px, pz), pz);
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
      partnerPos.y = getYardSurfaceY(partnerPos.x, partnerPos.z);
      const path = findSmartTownPath(
        partnerPos.x,
        partnerPos.z,
        spot.x,
        spot.z,
        YARD_OBSTACLES,
        22.0,
        0.24,
        65
      );
      partnerPath = path;
      partnerTarget = path[0]
        ? new THREE.Vector3(path[0].x, getYardSurfaceY(path[0].x, path[0].z), path[0].z)
        : new THREE.Vector3(spot.x, getYardSurfaceY(spot.x, spot.z), spot.z);
    };

    const targetRingGeo = new THREE.RingGeometry(0.15, 0.24, 24);
    const targetRingMat = new THREE.MeshBasicMaterial({
      color: '#46D46C',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.88,
    });
    const targetRing = new THREE.Mesh(targetRingGeo, targetRingMat);
    targetRing.rotation.x = -Math.PI / 2;
    targetRing.position.y = 0.05;
    targetRing.visible = false;
    scene.add(targetRing);

    const setPlayerWalkTo = (gx: number, gz: number) => {
      playerPose = 'stand';
      playerPos.y = getYardSurfaceY(playerPos.x, playerPos.z);
      playerStuckTimer = 0;
      playerProgressX = playerPos.x;
      playerProgressZ = playerPos.z;
      if (partnerMode === 'called-pose') {
        partnerMode = 'free';
        partnerPose = 'stand';
        partnerFreeTimer = 3.0;
      }
      let clampedX = THREE.MathUtils.clamp(gx, YARD_BOUNDS.minX, YARD_BOUNDS.maxX);
      let clampedZ = THREE.MathUtils.clamp(gz, YARD_BOUNDS.minZ, YARD_BOUNDS.maxZ);
      const allObs = getAllObstacles();
      const pad = 0.14;
      const pathOpts = {
        bounds: {
          minX: YARD_BOUNDS.minX,
          maxX: YARD_BOUNDS.maxX,
          minZ: YARD_BOUNDS.minZ,
          maxZ: YARD_BOUNDS.maxZ,
        },
      };

      // If goal sits inside an obstacle, nudge to closest walkable spot facing the player
      if (hitsAnyObstacle(clampedX, clampedZ, allObs, 0.12)) {
        const angToPlayer = Math.atan2(playerPos.z - clampedZ, playerPos.x - clampedX);
        outer: for (let r = 0.35; r <= 2.2; r += 0.35) {
          for (let step = 0; step < 12; step++) {
            const a = angToPlayer + (step === 0 ? 0 : (step % 2 === 1 ? 1 : -1) * Math.ceil(step / 2) * (Math.PI / 6));
            const cx = THREE.MathUtils.clamp(clampedX + Math.cos(a) * r, YARD_BOUNDS.minX, YARD_BOUNDS.maxX);
            const cz = THREE.MathUtils.clamp(clampedZ + Math.sin(a) * r, YARD_BOUNDS.minZ, YARD_BOUNDS.maxZ);
            if (!hitsAnyObstacle(cx, cz, allObs, 0.12)) {
              clampedX = cx;
              clampedZ = cz;
              break outer;
            }
          }
        }
      }

      const startBlocked = hitsAnyObstacle(playerPos.x, playerPos.z, allObs, pad);
      const solveRoute = (fx: number, fz: number, tx: number, tz: number, obs: AabbObstacle[], p: number) =>
        findSmartTownPath(fx, fz, tx, tz, obs, 24.0, p, 96, pathOpts);

      let path = solveRoute(
        playerPos.x,
        playerPos.z,
        clampedX,
        clampedZ,
        startBlocked ? YARD_OBSTACLES : allObs,
        pad
      );

      // Guaranteed gate-crossing fallback if crossing between fenced yard (z < 5.2) and outside (z > 5.66)
      const crossingGate =
        (playerPos.z < 5.2 && clampedZ > 5.66 && Math.abs(playerPos.x) < 10.2) ||
        (playerPos.z > 5.66 && clampedZ < 5.2 && Math.abs(clampedX) < 10.2);
      const lastPt = path[path.length - 1];
      const missedGoal = !lastPt || Math.hypot(lastPt.x - clampedX, lastPt.z - clampedZ) > 0.85;

      if (missedGoal && crossingGate) {
        const innerGate = { x: 0, z: 4.55 };
        const outerGate = { x: 0, z: 6.22 };
        const wp1 = playerPos.z < 5.2 ? innerGate : outerGate;
        const wp2 = playerPos.z < 5.2 ? outerGate : innerGate;
        const legA = solveRoute(playerPos.x, playerPos.z, wp1.x, wp1.z, YARD_OBSTACLES, 0.08);
        const legB = solveRoute(wp2.x, wp2.z, clampedX, clampedZ, YARD_OBSTACLES, 0.08);
        path = [...legA, wp2, ...legB];
      } else if (missedGoal && !startBlocked) {
        path = solveRoute(playerPos.x, playerPos.z, clampedX, clampedZ, YARD_OBSTACLES, 0.07);
      }

      if (path.length === 0) {
        path = [{ x: clampedX, z: clampedZ }];
      }
      playerPath = path;
      const first = path[0];
      playerTarget = new THREE.Vector3(first.x, getYardSurfaceY(first.x, first.z), first.z);
      const last = path[path.length - 1];
      targetRing.position.set(last.x, getYardSurfaceY(last.x, last.z) + 0.02, last.z);
      targetRing.visible = true;
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const groundHit = new THREE.Vector3();
    let downX = 0;
    let downY = 0;
    const activePointers = new Set<number>();
    let suppressNextTap = false;

    const updatePointerRay = (clientX: number, clientY: number) => {
      const rect = canvasEl.getBoundingClientRect();
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
    };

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

    const handlePointerMove = (e: PointerEvent) => {
      if (yardModeRef.current !== 'build' || !placingYardItemRef.current) return;
      updatePointerRay(e.clientX, e.clientY);
      if (raycaster.ray.intersectPlane(groundPlane, groundHit)) {
        ghostPosX = snapCoord(groundHit.x);
        ghostPosZ = snapCoord(groundHit.z);
        refreshGhostTransform();
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      if (yardModeRef.current === 'build' && placingYardItemRef.current) {
        e.preventDefault();
        callbacksRef.current.onCancelYardPlacement();
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      const wasMultiTouch = suppressNextTap;
      if (activePointers.size === 0) suppressNextTap = false;
      if (wasMultiTouch) return;
      if (e.button === 2) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;

      updatePointerRay(e.clientX, e.clientY);

      // Build / Edit mode: place draft or select placed yard item
      if (yardModeRef.current === 'build') {
        const draft = placingYardItemRef.current;
        if (draft) {
          if (raycaster.ray.intersectPlane(groundPlane, groundHit)) {
            const tx = snapCoord(groundHit.x);
            const tz = snapCoord(groundHit.z);
            ghostPosX = tx;
            ghostPosZ = tz;
            refreshGhostTransform();
            if (
              isYardSpotValid(
                draft.kind,
                tx,
                tz,
                draft.rotY,
                yardItemsRef.current,
                draft.movingFromUid
              )
            ) {
              callbacksRef.current.onCommitYardPlacement(tx, tz, draft.rotY);
            }
          }
          return;
        }

        const placedHits = raycaster.intersectObjects(dynamicYardRoot.children, true);
        if (placedHits.length > 0) {
          const uid = placedHits[0].object.userData.yardPlacedUid as string | undefined;
          if (uid) {
            callbacksRef.current.onSelectYardItem(uid);
            return;
          }
        }
        callbacksRef.current.onSelectYardItem(null);
        return;
      }

      // Play mode: yard interactables (House, Yard Shop, Bench, Signboard)
      const objHits = raycaster.intersectObjects(yard.interactables, true);
      if (objHits.length > 0) {
        const meta = objHits[0].object.userData.yardInteract as YardInteractMeta | undefined;
        if (meta) {
          callbacksRef.current.onDismissPotMenu?.();
          if (meta.kind === 'enter-house') {
            pendingShopOpen = false;
            pendingStoveOpen = false;
            pendingArrivalPose = null;
            const dist = Math.hypot(
              playerPos.x - yard.doorPortalPos.x,
              playerPos.z - yard.doorPortalPos.z
            );
            if (dist <= 0.92) {
              pendingEnterHouse = false;
              if (!enteredHouse) {
                enteredHouse = true;
                callbacksRef.current.onEnterHouse();
              }
            } else {
              pendingEnterHouse = true;
              setPlayerWalkTo(yard.doorPortalPos.x, yard.doorPortalPos.z);
            }
            return;
          }
          if (meta.kind === 'yard-shop') {
            pendingShopOpen = false;
            pendingStoveOpen = false;
            pendingEnterHouse = false;
            pendingArrivalPose = null;
            callbacksRef.current.onOpenYardShop();
            return;
          }
          if (meta.kind === 'wood-stove') {
            const dist = Math.hypot(
              playerPos.x - yard.stovePortalPos.x,
              playerPos.z - yard.stovePortalPos.z
            );
            pendingShopOpen = false;
            pendingEnterHouse = false;
            if (dist <= 3.0) {
              pendingStoveOpen = false;
              callbacksRef.current.onOpenStove?.();
            } else {
              pendingArrivalPose = null;
              pendingStoveOpen = true;
              setPlayerWalkTo(yard.stovePortalPos.x, yard.stovePortalPos.z);
            }
            return;
          }
          if (meta.kind === 'delivery-cart') {
            pendingShopOpen = false;
            pendingStoveOpen = false;
            pendingEnterHouse = false;
            callbacksRef.current.onOpenDeliveryOrder?.();
            return;
          }
          if (meta.kind === 'bench') {
            pendingShopOpen = false;
            pendingStoveOpen = false;
            pendingEnterHouse = false;
            pendingArrivalPose = {
              pose: 'sit-bench',
              x: yard.benchSitPos.x,
              y: 0.34,
              z: yard.benchSitPos.z,
              yaw: yard.benchSitYaw,
            };
            setPlayerWalkTo(5.1, 1.85);
            return;
          }
          if (meta.kind === 'signboard') {
            pendingEnterHouse = false;
            if (callbacksRef.current.onSignboardClick) {
              callbacksRef.current.onSignboardClick();
            } else {
              setSignboardNotice(true);
            }
            return;
          }
        }
      }

      // Play mode: click placed coop -> open animal panel, or terracotta-pot -> open radial seed menu / harvest
      const placedHits = raycaster.intersectObjects(dynamicYardRoot.children, true);
      if (placedHits.length > 0) {
        const uid = placedHits[0].object.userData.yardPlacedUid as string | undefined;
        const kind = placedHits[0].object.userData.yardPlacedKind as YardItemKind | undefined;
        if (uid && kind && isCoopKind(kind)) {
          callbacksRef.current.onDismissPotMenu?.();
          callbacksRef.current.onOpenCoop(uid);
          return;
        }
        if (uid && kind === 'terracotta-pot') {
          const item = yardItemsRef.current.find((i) => i.uid === uid);
          if (item) {
            const rect = canvasEl.getBoundingClientRect();
            _yardVec3.set(item.x, 0.56, item.z).project(camera);
            const sx = rect.left + (_yardVec3.x * 0.5 + 0.5) * rect.width;
            const sy = rect.top + (-_yardVec3.y * 0.5 + 0.5) * rect.height;
            callbacksRef.current.onPotClick?.(uid, sx, sy);
            return;
          }
        }
        if (
          uid &&
          (kind === 'yard-bench' ||
            kind === 'yard-park-bench-iron' ||
            kind === 'yard-tea-table' ||
            kind === 'yard-picnic-table' ||
            kind === 'yard-stone-table-set' ||
            kind === 'yard-wood-swing' ||
            kind === 'yard-love-swing' ||
            kind === 'yard-picnic-blanket' ||
            kind === 'yard-bar-stool' ||
            kind === 'yard-xmas-sleigh' ||
            kind === 'yard-intl-sakura-lantern-set' ||
            kind === 'yard-wood-chair-single' ||
            kind === 'yard-wood-loveseat-double' ||
            kind === 'yard-wood-garden-set' ||
            kind === 'yard-bus-stop-shelter')
        ) {
          const item = yardItemsRef.current.find((i) => i.uid === uid);
          if (item) {
            const c = Math.cos(item.rotY);
            const s = Math.sin(item.rotY);
            const toWorld = (lx: number, lz: number) => ({
              x: item.x + lx * c + lz * s,
              z: item.z - lx * s + lz * c,
            });
            const hitPt = placedHits[0].point;

            type SeatOpt = { lx: number; lz: number; y: number; lyaw: number; ax: number; az: number };
            let seats: SeatOpt[] = [];
            if (kind === 'yard-bench') {
              seats = [{ lx: 0, lz: 0.02, y: 0.35, lyaw: 0, ax: 0, az: 0.62 }];
            } else if (kind === 'yard-park-bench-iron') {
              seats = [{ lx: 0, lz: 0.02, y: 0.28, lyaw: 0, ax: 0, az: 0.62 }];
            } else if (kind === 'yard-tea-table') {
              seats = [
                { lx: -0.56, lz: 0.08, y: 0.34, lyaw: Math.PI * 0.56, ax: -1.02, az: 0.14 },
                { lx: 0.56, lz: 0.08, y: 0.34, lyaw: -Math.PI * 0.56, ax: 1.02, az: 0.14 },
              ];
            } else if (kind === 'yard-picnic-table') {
              seats = [
                { lx: 0, lz: 0.56, y: 0.31, lyaw: Math.PI, ax: 0, az: 1.08 },
                { lx: 0, lz: -0.56, y: 0.31, lyaw: 0, ax: 0, az: -1.08 },
              ];
            } else if (kind === 'yard-stone-table-set') {
              for (let i = 0; i < 4; i++) {
                const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
                const lx = Math.cos(a) * 0.76;
                const lz = Math.sin(a) * 0.76;
                seats.push({
                  lx,
                  lz,
                  y: 0.31,
                  lyaw: Math.atan2(-lx, -lz),
                  ax: Math.cos(a) * 1.18,
                  az: Math.sin(a) * 1.18,
                });
              }
            } else if (kind === 'yard-wood-swing') {
              seats = [{ lx: 0, lz: 0.02, y: 0.44, lyaw: 0, ax: 0, az: 0.92 }];
            } else if (kind === 'yard-love-swing') {
              seats = [{ lx: 0, lz: 0.02, y: 0.42, lyaw: 0, ax: 0, az: 0.92 }];
            } else if (kind === 'yard-picnic-blanket') {
              const cushions: Array<[number, number]> = [
                [-0.82, -0.58],
                [0.82, -0.58],
                [-0.82, 0.58],
                [0.82, 0.58],
              ];
              seats = cushions.map(([lx, lz]) => ({
                lx,
                lz,
                y: 0.02,
                lyaw: Math.atan2(-lx, -lz),
                ax: lx * 1.38,
                az: lz * 1.38,
              }));
            } else if (kind === 'yard-bar-stool') {
              seats = [{ lx: 0, lz: 0.02, y: 0.58, lyaw: 0, ax: 0, az: 0.58 }];
            } else if (kind === 'yard-xmas-sleigh') {
              seats = [{ lx: 0.14, lz: 0, y: 0.43, lyaw: Math.PI / 2, ax: 0.14, az: 0.94 }];
            } else if (kind === 'yard-intl-sakura-lantern-set') {
              seats = [
                { lx: -0.72, lz: 0, y: 0.02, lyaw: Math.PI / 2, ax: -1.16, az: 0 },
                { lx: 0.72, lz: 0, y: 0.02, lyaw: -Math.PI / 2, ax: 1.16, az: 0 },
              ];
            } else if (kind === 'yard-wood-chair-single') {
              seats = [{ lx: 0, lz: 0.04, y: 0.34, lyaw: 0, ax: 0, az: 0.62 }];
            } else if (kind === 'yard-wood-loveseat-double') {
              seats = [
                { lx: -0.32, lz: 0.04, y: 0.34, lyaw: 0, ax: -0.32, az: 0.66 },
                { lx: 0.32, lz: 0.04, y: 0.34, lyaw: 0, ax: 0.32, az: 0.66 },
              ];
            } else if (kind === 'yard-wood-garden-set') {
              seats = [
                { lx: -0.72, lz: 0, y: 0.34, lyaw: Math.PI / 2, ax: -1.24, az: 0 },
                { lx: 0.72, lz: 0, y: 0.34, lyaw: -Math.PI / 2, ax: 1.24, az: 0 },
              ];
            } else if (kind === 'yard-bus-stop-shelter') {
              seats = [
                { lx: -0.36, lz: -0.08, y: 0.30, lyaw: 0, ax: -0.36, az: 0.56 },
                { lx: 0.36, lz: -0.08, y: 0.30, lyaw: 0, ax: 0.36, az: 0.56 },
              ];
            }

            let bestSeat = seats[0];
            let bestDist = Infinity;
            for (const opt of seats) {
              const wp = toWorld(opt.lx, opt.lz);
              const d = Math.hypot(wp.x - hitPt.x, wp.z - hitPt.z);
              if (d < bestDist) {
                bestDist = d;
                bestSeat = opt;
              }
            }
            const seatW = toWorld(bestSeat.lx, bestSeat.lz);
            const appW = toWorld(bestSeat.ax, bestSeat.az);
            callbacksRef.current.onDismissPotMenu?.();
            pendingShopOpen = false;
            pendingStoveOpen = false;
            pendingEnterHouse = false;
            pendingArrivalPose = {
              pose: 'sit-bench',
              x: seatW.x,
              y: bestSeat.y,
              z: seatW.z,
              yaw: item.rotY + bestSeat.lyaw,
            };
            setPlayerWalkTo(appW.x, appW.z);
            return;
          }
        }
      }

      callbacksRef.current.onDismissPotMenu?.();

      // Click Yard / Sidewalk / Road / Front Meadow Ground -> Walk there
      if (raycaster.ray.intersectPlane(groundPlane, groundHit)) {
        pendingArrivalPose = null;
        pendingShopOpen = false;
        pendingStoveOpen = false;
        pendingEnterHouse = false;
        setPlayerWalkTo(groundHit.x, groundHit.z);
      }
    };

    const keysDown = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const k = e.key.toLowerCase();
      if (yardModeRef.current === 'build') {
        if (k === 'r' && placingYardItemRef.current) {
          e.preventDefault();
          callbacksRef.current.onRotatePlacingYard();
        } else if (k === 'escape' && placingYardItemRef.current) {
          e.preventDefault();
          callbacksRef.current.onCancelYardPlacement();
        }
        return;
      }
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
        keysDown.add(k);
        pendingArrivalPose = null;
        pendingShopOpen = false;
        pendingStoveOpen = false;
        pendingEnterHouse = false;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysDown.delete(e.key.toLowerCase());

    canvasEl.addEventListener('pointerdown', handlePointerDown);
    canvasEl.addEventListener('pointermove', handlePointerMove);
    canvasEl.addEventListener('pointerup', handlePointerUp);
    canvasEl.addEventListener('pointercancel', handlePointerCancel);
    canvasEl.addEventListener('contextmenu', handleContextMenu);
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

    const projectBubble = (el: HTMLDivElement | null, worldPos: THREE.Vector3, visible: boolean) => {
      if (!el) return;
      if (!visible) {
        el.style.opacity = '0';
        return;
      }
      _yardVec3.copy(worldPos);
      _yardVec3.y += 1.95;
      _yardVec3.project(camera);
      if (_yardVec3.z > 1 || _yardVec3.z < -1) {
        el.style.opacity = '0';
        return;
      }
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const sx = (_yardVec3.x * 0.5 + 0.5) * w;
      const sy = (-_yardVec3.y * 0.5 + 0.5) * h;
      el.style.opacity = '1';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    };

    let frameId = 0;
    let disposed = false;
    let lastCropCheckMs = 0;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const nowMs = Date.now();

      yard.setStoveCooking(stoveCookingRef.current);
      yard.setStoveReadyBadge(stoveReadyRef.current);
      if (cartLeaveNonceRef.current !== lastObservedCartNonce) {
        lastObservedCartNonce = cartLeaveNonceRef.current;
        yard.setCartMode('leaving');
      } else if (cartStatusRef.current !== lastObservedCartStatus) {
        lastObservedCartStatus = cartStatusRef.current;
        if (cartStatusRef.current === 'active') {
          if (yard.getCartMode() === 'away' || yard.getCartMode() === 'leaving') {
            yard.setCartMode('returning');
          }
        }
      }
      yard.updateFrame(elapsed);

      // Periodically refresh growing crop 3D stages against real wall-clock time
      if (nowMs - lastCropCheckMs >= 1000) {
        lastCropCheckMs = nowMs;
        for (const item of yardItemsRef.current) {
          if (item.kind !== 'terracotta-pot' || !item.crop) continue;
          const entry = placedEntries.get(item.uid);
          if (entry) syncPotCropMesh(entry, item, nowMs);
        }
      }

      // Animate coop badges, pot ready stars, gentle crop breeze sway & wandering livestock
      for (const entry of placedEntries.values()) {
        entry.handle.updateBadge?.(elapsed);
        if (entry.cropHandle) {
          entry.cropRoot.rotation.z = Math.sin(elapsed * 1.8 + entry.cropSeed) * 0.032;
          entry.cropRoot.rotation.x = Math.cos(elapsed * 1.35 + entry.cropSeed) * 0.02;
        }
        if (entry.animals.length === 0) continue;
        const isCow = entry.kind === 'cow-pen';
        const speed = isCow ? 0.24 : 0.38;
        for (const rig of entry.animals) {
          let walking = false;
          if (!rig.isSick && elapsed >= rig.pauseUntil) {
            const dx = rig.tx - rig.x;
            const dz = rig.tz - rig.z;
            const dist = Math.hypot(dx, dz);
            if (dist < 0.05) {
              const nxt = pickCoopWanderSpot(isCow);
              rig.tx = nxt.x;
              rig.tz = nxt.z;
              rig.pauseUntil = elapsed + 2.2 + Math.random() * 3.5;
            } else {
              const desiredYaw = Math.atan2(dx, dz);
              const diff = shortestAngleDiff(desiredYaw, rig.yaw);
              rig.yaw += Math.sign(diff) * Math.min(Math.abs(diff), 4.8 * dt);
              const step = Math.min(dist, speed * dt);
              rig.x += (dx / dist) * step;
              rig.z += (dz / dist) * step;
              walking = true;
            }
          }
          rig.handle.group.position.set(rig.x, 0.026, rig.z);
          rig.handle.group.rotation.y = rig.yaw;
          animateFarmAnimal(rig.handle, elapsed, rig.isSick, walking, rig.seed);
        }
      }

      const isBuildMode = yardModeRef.current === 'build';

      // 1. Controlled Sim Movement (paused during Build mode)
      let moveX = 0;
      let moveZ = 0;
      if (!isBuildMode) {
        if (keysDown.has('w') || keysDown.has('arrowup')) moveZ -= 1;
        if (keysDown.has('s') || keysDown.has('arrowdown')) moveZ += 1;
        if (keysDown.has('a') || keysDown.has('arrowleft')) moveX -= 1;
        if (keysDown.has('d') || keysDown.has('arrowright')) moveX += 1;
      }

      const activelyRidingMount = Boolean(
        playerMountRig &&
        activeMountRef.current &&
        isRidingMountRef.current &&
        playerPose !== 'sit-bench'
      );
      const activeMountSpec = activeMountRef.current ? getMountSpec(activeMountRef.current) : null;
      const speedMult = activelyRidingMount && activeMountSpec ? activeMountSpec.speedMultiplier : 1.0;

      const prevPlayerX = playerPos.x;
      const prevPlayerZ = playerPos.z;
      const prevPlayerYaw = playerYaw;

      let playerWalking = false;
      if (!isBuildMode && (moveX !== 0 || moveZ !== 0)) {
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
        const nx = THREE.MathUtils.clamp(
          playerPos.x + (wx / len) * 2.55 * speedMult * dt,
          YARD_BOUNDS.minX,
          YARD_BOUNDS.maxX
        );
        const nz = THREE.MathUtils.clamp(
          playerPos.z + (wz / len) * 2.55 * speedMult * dt,
          YARD_BOUNDS.minZ,
          YARD_BOUNDS.maxZ
        );
        const allObs = getAllObstacles();
        const currentlyStuck = hitsAnyObstacle(playerPos.x, playerPos.z, allObs, 0.2);
        const canStep = (tx: number, tz: number) =>
          tx >= YARD_BOUNDS.minX &&
          tx <= YARD_BOUNDS.maxX &&
          tz >= YARD_BOUNDS.minZ &&
          tz <= YARD_BOUNDS.maxZ &&
          !hitsAnyObstacle(tx, tz, YARD_OBSTACLES, 0.22) &&
          (currentlyStuck || !hitsAnyObstacle(tx, tz, allObs, 0.22));
        if (canStep(nx, nz)) {
          playerPos.x = nx;
          playerPos.z = nz;
        } else if (canStep(nx, playerPos.z)) {
          playerPos.x = nx;
        } else if (canStep(playerPos.x, nz)) {
          playerPos.z = nz;
        }
        playerPos.y = getYardSurfaceY(playerPos.x, playerPos.z);
        const targetYaw = Math.atan2(wx, wz);
        const diff = shortestAngleDiff(targetYaw, playerYaw);
        playerYaw += Math.sign(diff) * Math.min(Math.abs(diff), 10 * dt);
        playerWalking = true;
      } else if (!isBuildMode && playerTarget) {
        const prevX = playerPos.x;
        const prevZ = playerPos.z;
        const wasInsideWall = hitsAnyObstacle(prevX, prevZ, YARD_OBSTACLES, 0.14);
        const res = advanceAgentForward(
          playerPos,
          playerYaw,
          playerTarget.x,
          playerTarget.z,
          2.65 * speedMult,
          dt
        );
        playerYaw = res.yaw;
        const nextX = THREE.MathUtils.clamp(playerPos.x, YARD_BOUNDS.minX, YARD_BOUNDS.maxX);
        const nextZ = THREE.MathUtils.clamp(playerPos.z, YARD_BOUNDS.minZ, YARD_BOUNDS.maxZ);
        if (!wasInsideWall && hitsAnyObstacle(nextX, nextZ, YARD_OBSTACLES, 0.14)) {
          // Try smooth axis sliding first so the character glides around corners without freezing
          const slideX = !hitsAnyObstacle(nextX, prevZ, YARD_OBSTACLES, 0.14);
          const slideZ = !hitsAnyObstacle(prevX, nextZ, YARD_OBSTACLES, 0.14);
          if (slideX) {
            playerPos.x = nextX;
            playerPos.z = prevZ;
          } else if (slideZ) {
            playerPos.x = prevX;
            playerPos.z = nextZ;
          } else {
            // Completely pinched corner: gently allow passing through instead of getting permanently stuck
            playerPos.x = nextX;
            playerPos.z = nextZ;
          }
        } else {
          playerPos.x = nextX;
          playerPos.z = nextZ;
        }
        playerPos.y = getYardSurfaceY(playerPos.x, playerPos.z);

        // Anti-stuck watchdog: if barely moving for 0.45s, advance waypoint or steer around cleanly
        if (Math.hypot(playerPos.x - playerProgressX, playerPos.z - playerProgressZ) > 0.04) {
          playerProgressX = playerPos.x;
          playerProgressZ = playerPos.z;
          playerStuckTimer = 0;
        } else {
          playerStuckTimer += dt;
          if (playerStuckTimer > 0.55) {
            playerStuckTimer = 0;
            if (playerPath.length > 1) {
              playerPath.shift();
              const nxt = playerPath[0];
              playerTarget.set(nxt.x, getYardSurfaceY(nxt.x, nxt.z), nxt.z);
            } else {
              // Final nudge past pinch or finish arrival cleanly so player NEVER freezes
              playerPos.x = playerTarget.x;
              playerPos.z = playerTarget.z;
              playerPos.y = getYardSurfaceY(playerPos.x, playerPos.z);
              res.arrived = true;
            }
          }
        }

        if (playerTarget && res.arrived) {
          playerStuckTimer = 0;
          if (playerPath.length > 0) playerPath.shift();
          const nxt = playerPath[0];
          if (nxt) {
            playerTarget.set(nxt.x, getYardSurfaceY(nxt.x, nxt.z), nxt.z);
          } else {
            playerTarget = null;
            targetRing.visible = false;
            if (pendingShopOpen) {
              pendingShopOpen = false;
              callbacksRef.current.onOpenYardShop();
            } else if (pendingStoveOpen) {
              pendingStoveOpen = false;
              callbacksRef.current.onOpenStove?.();
            } else if (pendingArrivalPose) {
              playerPose = pendingArrivalPose.pose;
              playerPos.set(pendingArrivalPose.x, pendingArrivalPose.y, pendingArrivalPose.z);
              playerYaw = pendingArrivalPose.yaw;
              pendingArrivalPose = null;
            }
          }
        } else if (playerTarget) {
          playerWalking = true;
        }
      }

      // Open Yard Shop if walking onto its bouncing yellow marker after clicking it
      if (
        !isBuildMode &&
        pendingShopOpen &&
        Math.hypot(
          playerPos.x - yard.shopPortalPos.x,
          playerPos.z - yard.shopPortalPos.z
        ) < 0.95
      ) {
        pendingShopOpen = false;
        playerTarget = null;
        playerPath = [];
        targetRing.visible = false;
        callbacksRef.current.onOpenYardShop();
      }
      if (
        !isBuildMode &&
        pendingStoveOpen &&
        Math.hypot(
          playerPos.x - yard.stovePortalPos.x,
          playerPos.z - yard.stovePortalPos.z
        ) < 1.15
      ) {
        pendingStoveOpen = false;
        playerTarget = null;
        playerPath = [];
        targetRing.visible = false;
        callbacksRef.current.onOpenStove?.();
      }

      // Enter Room 1 ONLY when player intentionally clicked the yellow triangle marker & walked to the door
      if (
        !isBuildMode &&
        !enteredHouse &&
        pendingEnterHouse &&
        Math.hypot(
          playerPos.x - yard.doorPortalPos.x,
          playerPos.z - yard.doorPortalPos.z
        ) < 0.72
      ) {
        pendingEnterHouse = false;
        enteredHouse = true;
        playerTarget = null;
        playerPath = [];
        targetRing.visible = false;
        callbacksRef.current.onEnterHouse();
        return;
      }

      const movedDist = Math.hypot(playerPos.x - prevPlayerX, playerPos.z - prevPlayerZ);
      const yawDelta = shortestAngleDiff(playerYaw, prevPlayerYaw);
      const desiredTilt =
        activelyRidingMount && playerWalking
          ? THREE.MathUtils.clamp((-yawDelta / Math.max(dt, 0.01)) * 0.032, -0.14, 0.14)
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
              playerMountRig.steeringGroup.rotation.y = THREE.MathUtils.clamp(
                -vespaSteerTilt * 0.9,
                -0.22,
                0.22
              );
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
          animateYardSim(playerRig, elapsed, playerWalking ? 'walk' : playerPose);
        }
      } else {
        animateYardSim(playerRig, elapsed, playerWalking ? 'walk' : playerPose);
      }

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

      if (targetRing.visible) {
        targetRing.scale.setScalar(0.85 + Math.sin(elapsed * 6) * 0.12);
      }

      // Keep camera smoothly centered on player during play; allow bounded ground-plane pan in build mode
      controls.enablePan = isBuildMode;
      controls.minDistance = isBuildMode ? YARD_CAM_BUILD_MIN_DIST : YARD_CAM_PLAY_MIN_DIST;
      controls.maxDistance = isBuildMode ? YARD_CAM_BUILD_MAX_DIST : YARD_CAM_PLAY_MAX_DIST;

      if (!isBuildMode) {
        const followAlpha = 1 - Math.exp(-9.5 * dt);
        const dx = (playerPos.x - controls.target.x) * followAlpha;
        const dy = (playerPos.y + YARD_SIM_FOCUS_Y - controls.target.y) * followAlpha;
        const dz = (playerPos.z - controls.target.z) * followAlpha;
        controls.target.x += dx;
        controls.target.y += dy;
        controls.target.z += dz;
        camera.position.x += dx;
        camera.position.y += dy;
        camera.position.z += dz;
      }

      controls.update();

      if (isBuildMode) {
        const cx = THREE.MathUtils.clamp(
          controls.target.x,
          YARD_BUILD_TARGET_BOUNDS.minX,
          YARD_BUILD_TARGET_BOUNDS.maxX
        );
        const cy = YARD_BUILD_TARGET_BOUNDS.y;
        const cz = THREE.MathUtils.clamp(
          controls.target.z,
          YARD_BUILD_TARGET_BOUNDS.minZ,
          YARD_BUILD_TARGET_BOUNDS.maxZ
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

      // Project Pure-Icon Overhead Speech Bubble for solo player after camera update
      const sb = speechBubblesRef.current;
      const pActive = Boolean(sb?.playerIcon && nowMs <= (sb?.playerUntil || 0));
      projectBubble(playerBubbleElRef.current, playerPos, pActive);
      projectBubble(partnerBubbleElRef.current, playerPos, false);
      projectBubble(puppyBubbleElRef.current, playerPos, false);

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
      canvasEl.removeEventListener('pointermove', handlePointerMove);
      canvasEl.removeEventListener('pointerup', handlePointerUp);
      canvasEl.removeEventListener('pointercancel', handlePointerCancel);
      canvasEl.removeEventListener('contextmenu', handleContextMenu);
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);
      canvasEl.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.removeEventListener('start', handleControlsStart);
      controls.dispose();
      targetRingGeo.dispose();
      targetRingMat.dispose();
      for (const entry of placedEntries.values()) {
        entry.animals.forEach((a) => a.handle.dispose());
        entry.cropHandle?.dispose();
        entry.handle.dispose();
      }
      placedEntries.clear();
      ghostHandle?.dispose();
      ghostFootprintGeo?.dispose();
      ghostMat.dispose();
      ghostFootprintMat.dispose();
      for (const d of guideDisposables) d.dispose();
      yard.dispose();
      plumbob.dispose();
      playerRig.dispose();
      if (playerMountRig) playerMountRig.dispose();
      exhaustGeo.dispose();
      exhaustMat.dispose();
      exhaustPool.forEach((p) => (p.mesh.material as THREE.Material).dispose());
      partnerRig.dispose();
      petRig.dispose();
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.dispose();
    };
  }, []);

  if (errorMsg) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#CBE8F8] p-6 text-center text-sm font-bold text-[#3D2E1E]">
        {errorMsg}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full cursor-pointer touch-none select-none" />

      {signboardNotice && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-10 -translate-x-1/2 rounded-2xl border-2 border-[#6B5038]/85 bg-[#FFFBF2]/95 px-3.5 py-2 text-xs font-extrabold text-[#43311F] shadow-lg">
          {playerName || 'AVA'}
        </div>
      )}

      {/* Pure-Icon Overhead Speech Bubbles */}
      <div
        ref={playerBubbleElRef}
        className="pointer-events-none absolute top-0 left-0 z-10 flex items-center justify-center opacity-0 transition-opacity duration-150"
      >
        {speechBubbles?.playerIcon && (
          <div className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#36A652] bg-[#FFFDF8] shadow-md">
            {renderYardBubbleGlyph(speechBubbles.playerIcon)}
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
            {renderYardBubbleGlyph(speechBubbles.partnerIcon)}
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
            {renderYardBubbleGlyph(speechBubbles.puppyIcon)}
            <span className="absolute -bottom-1.5 left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-r-2 border-b-2 border-[#D87D36] bg-[#FFFDF8]" />
          </div>
        )}
      </div>
    </div>
  );
}
