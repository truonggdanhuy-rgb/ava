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
import { animatePuppyRig, buildPuppy3D, PuppyRig3D } from '../three/mysimsPuppy';
import { buildMySimsTownScene, TownSceneHandle } from '../three/mysimsTown';
import { createSafeWebGLRenderer } from '../three/rendererSetup';
import { MySimConfig } from '../types/mysims';
import {
  TOWN_EMPTY_LOTS,
  TOWN_NPC_PRESETS,
  TOWN_OBSTACLES,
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
  onPartnerClick: () => void;
  onPuppyClick: () => void;
  onNpcGreet?: (npcName: string) => void;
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
const TOWN_WORLD_LIMIT = 8.3;

// Logical walkable destinations across the compact miniature Town Square
const TOWN_ROAM_DESTINATIONS: Array<{ x: number; z: number; label: string }> = [
  { x: -2.95, z: -1.55, label: 'bistro' },
  { x: 3.0, z: -1.55, label: 'lavender' },
  { x: 0.0, z: -1.05, label: 'plaza' },
  { x: 0.0, z: 1.55, label: 'south-walk' },
  { x: 0.1, z: 4.1, label: 'promenade-south' },
  { x: -5.4, z: -1.0, label: 'west-avenue' },
  { x: 5.4, z: -1.0, label: 'east-avenue' },
  { x: -1.55, z: 2.85, label: 'park-tree' },
  { x: 0.95, z: 2.35, label: 'bench-front' },
  { x: 0.0, z: -3.55, label: 'north-promenade' },
];

function getWalkSurfaceY(x: number, z: number): number {
  const onNorthSouth = Math.abs(x) <= 0.84 && Math.abs(z) <= 8.5;
  const onEastWest = Math.abs(x) <= 8.6 && z >= -1.65 && z <= -0.38;
  const onCenterPlaza = Math.abs(x) <= 1.44 && z >= -1.75 && z <= 0.24;
  const onForecourt =
    z >= -2.1 &&
    z <= -1.6 &&
    ((x >= -3.88 && x <= -2.12) || (x >= 2.12 && x <= 3.88));
  if (onNorthSouth || onEastWest || onCenterPlaza || onForecourt) {
    return 0.054;
  }
  return 0.004;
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
  const maxTurn = 8.8 * dt;
  const nextYaw =
    Math.abs(diff) <= maxTurn ? desiredYaw : currentYaw + Math.sign(diff) * maxTurn;

  if (Math.abs(diff) < Math.PI * 0.45) {
    const alignScale = Math.max(0.25, Math.cos(diff));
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
    rig.leftArmPivot.rotation.set(-Math.sin(stride) * 0.45, 0, -0.2);
    rig.rightArmPivot.rotation.set(Math.sin(stride) * 0.45, 0, 0.2);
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
    rig.rightArmPivot.rotation.set(-0.32, 0, 0.22);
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
  rig.leftArmPivot.rotation.set(0.05, 0, -0.22);
  rig.rightArmPivot.rotation.set(0.05, 0, 0.22);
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

  const callbacksRef = useRef({
    onSelectLandmark,
    onPartnerClick,
    onPuppyClick,
    onNpcGreet,
  });
  callbacksRef.current = {
    onSelectLandmark,
    onPartnerClick,
    onPuppyClick,
    onNpcGreet,
  };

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
    if (!socialPulse) return;
    if (socialPulse.nonce === lastPulseNonceRef.current) return;
    lastPulseNonceRef.current = socialPulse.nonce;
    triggerSocialPulseRef.current?.(socialPulse.type);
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
        err instanceof Error ? err.message : 'Thiết bị chưa bật WebGL cho bản đồ Thị trấn 3D.'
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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#CBE8F8');
    scene.fog = new THREE.Fog('#CBE8F8', 16.0, 32);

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

    // Tight near/far ratio (55 / 0.7) for crisp depth buffer & cozy miniature framing
    const camera = new THREE.PerspectiveCamera(38, width / Math.max(1, height), 0.7, 55);
    camera.position.set(0.35, 6.2, 8.4);

    const controls = new OrbitControls(camera, canvasEl);
    controls.target.set(0, 0.65, -0.35);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 3.2;
    controls.maxDistance = 15.5;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.44;

    const hemiLight = new THREE.HemisphereLight('#FFFDF2', '#6EA646', 1.15);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFF3D6', 1.25);
    sunLight.position.set(6.5, 11.5, 7.5);
    if (enableShadows) {
      sunLight.castShadow = true;
      const res = isWebGL2 && !isSoftwareGl ? 1024 : 512;
      sunLight.shadow.mapSize.set(res, res);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 28;
      sunLight.shadow.camera.left = -10;
      sunLight.shadow.camera.right = 10;
      sunLight.shadow.camera.top = 10;
      sunLight.shadow.camera.bottom = -10;
      sunLight.shadow.bias = -0.0014;
      sunLight.shadow.normalBias = 0.045;
    }
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight('#D9F1FF', 0.42);
    fillLight.position.set(-7, 5, 6);
    scene.add(fillLight);

    const town: TownSceneHandle = buildMySimsTownScene(maxAnisotropy, enableShadows);
    scene.add(town.group);

    syncLotsHighlightRef.current = (selectedId: string | null) => {
      town.lotHighlightRings.forEach((ring, lotId) => {
        ring.visible = lotId === selectedId;
      });
    };
    syncLotsHighlightRef.current(selectedLandmarkRef.current?.id || null);

    // Complete compact Town obstacle map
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
      Math.abs(gx) <= TOWN_WORLD_LIMIT &&
      Math.abs(gz) <= TOWN_WORLD_LIMIT &&
      !townObstacles.some(
        (b) =>
          gx > b.minX - pad &&
          gx < b.maxX + pad &&
          gz > b.minZ - pad &&
          gz < b.maxZ + pad
      );

    // Cozy proportional MySims character scale relative to shops & park bench
    const SIM_SCALE = 0.68;
    let mountedControlSlot: ControlledSim = controlledSimRef.current;

    const getActivePlayerCfg = () =>
      controlledSimRef.current === 'partner' ? partnerConfigRef.current : simConfigRef.current;
    const getActivePartnerCfg = () =>
      controlledSimRef.current === 'partner' ? simConfigRef.current : partnerConfigRef.current;

    const plumbob = createPlumbobMesh();
    plumbob.mesh.position.set(0, 1.54, 0);
    plumbob.mesh.scale.setScalar(1.05);

    // Controlled Sim starting on Central Cobblestone Promenade
    let playerRig = buildMySim3D(getActivePlayerCfg(), maxAnisotropy, enableShadows);
    playerRig.group.scale.setScalar(SIM_SCALE);
    const playerPos = new THREE.Vector3(-0.15, getWalkSurfaceY(-0.15, 1.45), 1.45);
    let playerYaw = Math.PI;
    let playerPose: TownPose = 'stand';
    let playerPath: NavWaypoint[] = [];
    let playerTarget: THREE.Vector3 | null = null;
    let pendingArrivalPose: { pose: TownPose; x: number; y: number; z: number; yaw: number } | null =
      null;
    let pendingNpcTalk: string | null = null;
    playerRig.group.position.copy(playerPos);
    playerRig.group.rotation.y = playerYaw;
    playerRig.group.add(plumbob.mesh);
    scene.add(playerRig.group);

    // Partner Sim starts independently across the plaza & lives freely unless a paired action is called!
    let partnerRig = buildMySim3D(getActivePartnerCfg(), maxAnisotropy, enableShadows);
    partnerRig.group.scale.setScalar(SIM_SCALE);
    const partnerPos = new THREE.Vector3(3.0, getWalkSurfaceY(3.0, -1.55), -1.55);
    let partnerYaw = -0.65;
    let partnerMode: 'free' | 'called-walk' | 'called-pose' = 'free';
    let partnerPose: TownPose = 'stand';
    let partnerPath: NavWaypoint[] = [];
    let partnerTarget: THREE.Vector3 | null = null;
    let partnerFreeTimer = 2.6;
    let pairedPoseUntil = 0;
    let calledActionType: SocialPulseType | null = null;
    partnerRig.group.position.copy(partnerPos);
    partnerRig.group.rotation.y = partnerYaw;
    scene.add(partnerRig.group);

    // Pet in town
    let petRig: PuppyRig3D = buildPuppy3D(puppyConfigRef.current, enableShadows);
    petRig.group.scale.setScalar(0.58);
    const petPos = new THREE.Vector3(-0.55, getWalkSurfaceY(-0.55, 1.85), 1.85);
    let petYaw = 0.25;
    let petTarget: THREE.Vector3 | null = null;
    let nextPetMoveAt = 2.5;
    petRig.group.position.copy(petPos);
    petRig.group.rotation.y = petYaw;
    scene.add(petRig.group);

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
      const candX = THREE.MathUtils.clamp(playerPos.x + sideOffset.dx, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
      const candZ = THREE.MathUtils.clamp(playerPos.z + sideOffset.dz, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
      if (isWalkablePoint(candX, candZ, 0.22)) {
        return { x: candX, z: candZ };
      }
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const fx = THREE.MathUtils.clamp(playerPos.x + Math.cos(a) * 0.68, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
        const fz = THREE.MathUtils.clamp(playerPos.z + Math.sin(a) * 0.68, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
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
        const px = THREE.MathUtils.clamp(playerPos.x + Math.sin(playerYaw) * 0.52, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
        const pz = THREE.MathUtils.clamp(playerPos.z + Math.cos(playerYaw) * 0.52, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
        if (isWalkablePoint(px, pz, 0.18)) {
          petTarget = new THREE.Vector3(px, getWalkSurfaceY(px, pz), pz);
        }
        if (pulseType === 'sit-beside' && playerPose === 'stand' && !playerTarget) {
          playerPose = 'pet-sit';
        }
        return;
      }

      if (pulseType === 'pet-together') {
        const px = THREE.MathUtils.clamp(playerPos.x + Math.sin(playerYaw) * 0.45, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
        const pz = THREE.MathUtils.clamp(playerPos.z + Math.cos(playerYaw) * 0.45, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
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
      const path = findSmartTownPath(
        partnerPos.x,
        partnerPos.z,
        spot.x,
        spot.z,
        townObstacles,
        8.5,
        0.24
      );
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

    const setPlayerWalkTo = (gx: number, gz: number) => {
      playerPose = 'stand';
      playerPos.y = getWalkSurfaceY(playerPos.x, playerPos.z);
      if (partnerMode === 'called-pose') {
        partnerMode = 'free';
        partnerPose = 'stand';
        partnerFreeTimer = 3.0;
      }
      const path = findSmartTownPath(
        playerPos.x,
        playerPos.z,
        gx,
        gz,
        townObstacles,
        8.5,
        0.24
      );
      playerPath = path;
      const first = path[0];
      playerTarget = first
        ? new THREE.Vector3(first.x, getWalkSurfaceY(first.x, first.z), first.z)
        : null;
      if (playerTarget) {
        const last = path[path.length - 1];
        targetRing.position.set(last.x, getWalkSurfaceY(last.x, last.z) + 0.015, last.z);
        targetRing.visible = true;
      }
    };

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const groundHit = new THREE.Vector3();
    let downX = 0;
    let downY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;

      const rect = canvasEl.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      // 1. Click Partner -> standalone Character Interaction menu (Partner stays free until action called)
      if (raycaster.intersectObject(partnerRig.group, true).length > 0) {
        callbacksRef.current.onPartnerClick();
        return;
      }

      // 2. Click Pet -> standalone Pet Care menu
      if (raycaster.intersectObject(petRig.group, true).length > 0) {
        callbacksRef.current.onPuppyClick();
        return;
      }

      // 3. Click Town NPC -> NPC pauses & turns to greet Player, Player walks up to talk
      for (const npc of townNpcs) {
        if (raycaster.intersectObject(npc.rig.group, true).length > 0) {
          const standDist = 0.68;
          const destX = THREE.MathUtils.clamp(
            npc.pos.x + Math.sin(npc.yaw) * standDist,
            -TOWN_WORLD_LIMIT,
            TOWN_WORLD_LIMIT
          );
          const destZ = THREE.MathUtils.clamp(
            npc.pos.z + Math.cos(npc.yaw) * standDist,
            -TOWN_WORLD_LIMIT,
            TOWN_WORLD_LIMIT
          );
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

      // 4. Click interactive Town landmarks (Bench, Picnic Blanket, Empty Lots, Shops)
      const objHits = raycaster.intersectObjects(town.interactables, true);
      if (objHits.length > 0) {
        const meta = objHits[0].object.userData.townInteract as
          | { kind: 'lot' | 'bench' | 'picnic' | 'landmark'; id: string; title: string; subtitle: string }
          | undefined;
        if (meta) {
          if (meta.kind === 'bench') {
            pendingNpcTalk = null;
            // Seat slats top is y = 0.250; bench center (1.68, 2.35) faces -X
            pendingArrivalPose = {
              pose: 'sit-bench',
              x: 1.66,
              y: 0.252,
              z: 2.35,
              yaw: -Math.PI / 2,
            };
            setPlayerWalkTo(1.02, 2.35);
            callbacksRef.current.onSelectLandmark({
              id: meta.id,
              title: meta.title,
              subtitle: meta.subtitle,
            });
            return;
          }
          if (meta.kind === 'picnic') {
            pendingNpcTalk = null;
            // Picnic blanket center (-1.45, 1.42), top y = 0.045
            pendingArrivalPose = {
              pose: 'sit-picnic',
              x: -1.45,
              y: 0.05,
              z: 1.78,
              yaw: Math.PI,
            };
            setPlayerWalkTo(-1.45, 2.25);
            callbacksRef.current.onSelectLandmark({
              id: meta.id,
              title: meta.title,
              subtitle: meta.subtitle,
            });
            return;
          }
          callbacksRef.current.onSelectLandmark({
            id: meta.id,
            title: meta.title,
            subtitle: meta.subtitle,
          });
          return;
        }
      }

      // 5. Click Ground / Cobblestone path -> Smart A* Forward Walk
      if (raycaster.ray.intersectPlane(groundPlane, groundHit)) {
        pendingArrivalPose = null;
        pendingNpcTalk = null;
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
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysDown.delete(e.key.toLowerCase());

    canvasEl.addEventListener('pointerdown', handlePointerDown);
    canvasEl.addEventListener('pointerup', handlePointerUp);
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
      _townVec3.copy(worldPos);
      _townVec3.y += 1.04;
      _townVec3.project(camera);
      if (_townVec3.z > 1 || _townVec3.z < -1) {
        el.style.opacity = '0';
        return;
      }
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const sx = (_townVec3.x * 0.5 + 0.5) * w;
      const sy = (-_townVec3.y * 0.5 + 0.5) * h;
      el.style.opacity = '1';
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
    };

    let frameId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const nowMs = Date.now();

      // 1. Player Sim Movement (Always forward!)
      let moveX = 0;
      let moveZ = 0;
      if (keysDown.has('w') || keysDown.has('arrowup')) moveZ -= 1;
      if (keysDown.has('s') || keysDown.has('arrowdown')) moveZ += 1;
      if (keysDown.has('a') || keysDown.has('arrowleft')) moveX -= 1;
      if (keysDown.has('d') || keysDown.has('arrowright')) moveX += 1;

      let playerWalking = false;
      if (moveX !== 0 || moveZ !== 0) {
        playerTarget = null;
        playerPath = [];
        targetRing.visible = false;
        playerPose = 'stand';
        if (partnerMode === 'called-pose') {
          partnerMode = 'free';
          partnerPose = 'stand';
          partnerFreeTimer = 3.0;
        }

        const camDir = new THREE.Vector3();
        camera.getWorldDirection(camDir);
        camDir.y = 0;
        camDir.normalize();
        const camRight = new THREE.Vector3(-camDir.z, 0, camDir.x);

        const wx = camRight.x * moveX - camDir.x * moveZ;
        const wz = camRight.z * moveX - camDir.z * moveZ;
        const len = Math.hypot(wx, wz) || 1;
        const nx = THREE.MathUtils.clamp(playerPos.x + (wx / len) * 1.85 * dt, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
        const nz = THREE.MathUtils.clamp(playerPos.z + (wz / len) * 1.85 * dt, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
        if (isWalkablePoint(nx, nz, 0.22)) {
          playerPos.x = nx;
          playerPos.z = nz;
        }
        playerPos.y = getWalkSurfaceY(playerPos.x, playerPos.z);
        const targetYaw = Math.atan2(wx, wz);
        const diff = shortestAngleDiff(targetYaw, playerYaw);
        playerYaw += Math.sign(diff) * Math.min(Math.abs(diff), 10 * dt);
        playerWalking = true;
      } else if (playerTarget) {
        const res = advanceAgentForward(
          playerPos,
          playerYaw,
          playerTarget.x,
          playerTarget.z,
          1.92,
          dt
        );
        playerYaw = res.yaw;
        playerPos.y = getWalkSurfaceY(playerPos.x, playerPos.z);
        if (res.arrived) {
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

      playerRig.group.position.copy(playerPos);
      playerRig.group.rotation.y = playerYaw;
      animateTownSim(playerRig, elapsed, playerWalking ? 'walk' : playerPose);

      plumbob.mesh.rotation.y = elapsed * 2.1;
      plumbob.mesh.position.y = 1.54 + Math.sin(elapsed * 3.0) * 0.04;

      // 2. Partner Sim Independent Life (Only joins Player when a paired action is triggered!)
      let partnerWalking = false;
      if (partnerMode === 'called-walk') {
        if (partnerTarget) {
          const res = advanceAgentForward(
            partnerPos,
            partnerYaw,
            partnerTarget.x,
            partnerTarget.z,
            2.05,
            dt
          );
          partnerYaw = res.yaw;
          partnerPos.y = getWalkSurfaceY(partnerPos.x, partnerPos.z);
          if (res.arrived) {
            if (partnerPath.length > 0) partnerPath.shift();
            const nxt = partnerPath[0];
            if (nxt) {
              partnerTarget.set(nxt.x, getWalkSurfaceY(nxt.x, nxt.z), nxt.z);
            } else {
              partnerTarget = null;
              activatePairedPose(calledActionType || 'chat', elapsed);
            }
          } else {
            partnerWalking = true;
          }
        } else {
          activatePairedPose(calledActionType || 'chat', elapsed);
        }
      } else if (partnerMode === 'called-pose') {
        if (elapsed >= pairedPoseUntil) {
          partnerMode = 'free';
          partnerPose = 'stand';
          partnerFreeTimer = 3.2;
          if (
            playerPose !== 'sit-bench' &&
            playerPose !== 'sit-picnic' &&
            playerPose !== 'pet-sit'
          ) {
            playerPose = 'stand';
          }
        }
      } else {
        // Free autonomous life across Town Square
        if (partnerTarget) {
          const res = advanceAgentForward(
            partnerPos,
            partnerYaw,
            partnerTarget.x,
            partnerTarget.z,
            1.42,
            dt
          );
          partnerYaw = res.yaw;
          partnerPos.y = getWalkSurfaceY(partnerPos.x, partnerPos.z);
          if (res.arrived) {
            if (partnerPath.length > 0) partnerPath.shift();
            const nxt = partnerPath[0];
            if (nxt) {
              partnerTarget.set(nxt.x, getWalkSurfaceY(nxt.x, nxt.z), nxt.z);
            } else {
              partnerTarget = null;
              partnerFreeTimer = 4.0 + Math.random() * 4.5;
              const nearbyNpc = townNpcs.find(
                (n) => Math.hypot(n.pos.x - partnerPos.x, n.pos.z - partnerPos.z) < 1.8
              );
              partnerPose = nearbyNpc ? 'chat' : 'stand';
            }
          } else {
            partnerWalking = true;
          }
        } else {
          partnerFreeTimer -= dt;
          const nearbyNpc = townNpcs.find(
            (n) => !n.target && Math.hypot(n.pos.x - partnerPos.x, n.pos.z - partnerPos.z) < 1.8
          );
          if (nearbyNpc) {
            const faceNpcYaw = Math.atan2(
              nearbyNpc.pos.x - partnerPos.x,
              nearbyNpc.pos.z - partnerPos.z
            );
            const diff = shortestAngleDiff(faceNpcYaw, partnerYaw);
            partnerYaw += Math.sign(diff) * Math.min(Math.abs(diff), 4.0 * dt);
            partnerPose = 'chat';
          }
          if (partnerFreeTimer <= 0) {
            const dest =
              TOWN_ROAM_DESTINATIONS[Math.floor(Math.random() * TOWN_ROAM_DESTINATIONS.length)];
            const jx = dest.x + (Math.random() - 0.5) * 0.45;
            const jz = dest.z + (Math.random() - 0.5) * 0.45;
            if (isWalkablePoint(jx, jz, 0.24)) {
              const path = findSmartTownPath(
                partnerPos.x,
                partnerPos.z,
                jx,
                jz,
                townObstacles,
                8.5,
                0.24
              );
              if (path.length > 0) {
                partnerPath = path;
                partnerPose = 'stand';
                partnerTarget = new THREE.Vector3(
                  path[0].x,
                  getWalkSurfaceY(path[0].x, path[0].z),
                  path[0].z
                );
              } else {
                partnerFreeTimer = 2.5;
              }
            } else {
              partnerFreeTimer = 2.0;
            }
          }
        }
      }

      partnerRig.group.position.copy(partnerPos);
      partnerRig.group.rotation.y = partnerYaw;
      animateTownSim(partnerRig, elapsed + 1.1, partnerWalking ? 'walk' : partnerPose);

      // 3. Pet playful wandering near Player
      if (elapsed >= nextPetMoveAt && !petTarget) {
        nextPetMoveAt = elapsed + 4.2 + Math.random() * 2.5;
        const ang = Math.random() * Math.PI * 2;
        const gx = THREE.MathUtils.clamp(playerPos.x + Math.cos(ang) * 1.1, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
        const gz = THREE.MathUtils.clamp(playerPos.z + Math.sin(ang) * 1.1, -TOWN_WORLD_LIMIT, TOWN_WORLD_LIMIT);
        if (isWalkablePoint(gx, gz, 0.2)) {
          petTarget = new THREE.Vector3(gx, getWalkSurfaceY(gx, gz), gz);
        }
      }
      let petWalking = false;
      if (petTarget) {
        const res = advanceAgentForward(petPos, petYaw, petTarget.x, petTarget.z, 1.25, dt);
        petYaw = res.yaw;
        petPos.y = getWalkSurfaceY(petPos.x, petPos.z);
        if (res.arrived) {
          petTarget = null;
        } else {
          petWalking = true;
        }
      }
      petRig.group.position.copy(petPos);
      petRig.group.rotation.y = petYaw;
      animatePuppyRig(petRig, elapsed, petWalking ? 'walk' : 'idle');

      // 4. Smart Town NPC AI
      for (const npc of townNpcs) {
        const isGreeting = elapsed < npc.greetUntil;

        if (npc.waterDropsGroup) {
          const pouring = !isGreeting && npc.mode === 'water';
          npc.waterDropsGroup.visible = pouring;
          if (pouring) {
            npc.waterDropsGroup.children.forEach((drop, idx) => {
              const t = (elapsed * 1.65 + idx * 0.17) % 1;
              drop.position.set(
                ((idx % 3) - 1) * 0.025,
                -t * t * 0.36,
                t * 0.56
              );
            });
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
          animateTownSim(npc.rig, elapsed + 0.5, npc.mode === 'water' ? 'water' : 'stand');
          continue;
        }

        if (npc.homePose === 'sit') {
          const diff = shortestAngleDiff(npc.homeYaw, npc.yaw);
          npc.yaw += Math.sign(diff) * Math.min(Math.abs(diff), 4.0 * dt);
          npc.rig.group.rotation.y = npc.yaw;
          animateTownSim(npc.rig, elapsed + (npc.id.endsWith('left') ? 0 : 1.7), 'sit-picnic');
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
          } else {
            animateTownSim(npc.rig, elapsed + 1.4, 'walk');
          }
        } else {
          npc.stateTimer -= dt;
          const peer = townNpcs.find(
            (other) =>
              other.id !== npc.id &&
              !other.target &&
              Math.hypot(other.pos.x - npc.pos.x, other.pos.z - npc.pos.z) < 1.7
          );
          const desiredYaw = peer
            ? Math.atan2(peer.pos.x - npc.pos.x, peer.pos.z - npc.pos.z)
            : npc.homeYaw;
          const diff = shortestAngleDiff(desiredYaw, npc.yaw);
          npc.yaw += Math.sign(diff) * Math.min(Math.abs(diff), 4.0 * dt);
          npc.rig.group.rotation.y = npc.yaw;
          animateTownSim(
            npc.rig,
            elapsed + (npc.id.endsWith('afro') ? 0.3 : 1.9),
            peer ? 'chat' : 'stand'
          );

          if (npc.stateTimer <= 0) {
            const dest =
              TOWN_ROAM_DESTINATIONS[Math.floor(Math.random() * TOWN_ROAM_DESTINATIONS.length)];
            const jx = dest.x + (npc.id.endsWith('afro') ? -0.35 : npc.id.endsWith('blonde') ? 0.35 : 0);
            const jz = dest.z + (npc.id.endsWith('stroller') ? 0.2 : 0);
            const path = findSmartTownPath(
              npc.pos.x,
              npc.pos.z,
              jx,
              jz,
              townObstacles,
              8.5,
              0.24
            );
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

      // Project Pure-Icon Overhead Speech Bubbles
      const sb = speechBubblesRef.current;
      const pActive = Boolean(sb?.playerIcon && nowMs <= (sb?.playerUntil || 0));
      const ptActive = Boolean(sb?.partnerIcon && nowMs <= (sb?.partnerUntil || 0));
      const pupActive = Boolean(sb?.puppyIcon && nowMs <= (sb?.puppyUntil || 0));

      const ctrlPos = controlledSimRef.current === 'partner' ? partnerPos : playerPos;
      const otherPos = controlledSimRef.current === 'partner' ? playerPos : partnerPos;
      projectBubble(
        playerBubbleElRef.current,
        controlledSimRef.current === 'player' ? ctrlPos : otherPos,
        pActive
      );
      projectBubble(
        partnerBubbleElRef.current,
        controlledSimRef.current === 'partner' ? ctrlPos : otherPos,
        ptActive
      );
      projectBubble(puppyBubbleElRef.current, petPos, pupActive);

      const nb = npcBubbleRef.current;
      if (nb && nowMs > nb.until) {
        setNpcBubble(null);
      } else if (nb) {
        const targetNpc = townNpcs.find((n) => n.id === nb.npcId);
        projectBubble(npcBubbleElRef.current, targetNpc ? targetNpc.pos : playerPos, Boolean(targetNpc));
      } else if (npcBubbleElRef.current) {
        npcBubbleElRef.current.style.opacity = '0';
      }

      controls.update();
      renderer.render(scene, camera);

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
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);
      canvasEl.removeEventListener('webglcontextrestored', handleContextRestored);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.dispose();
      town.dispose();
      plumbob.dispose();
      playerRig.dispose();
      partnerRig.dispose();
      petRig.dispose();
      townNpcs.forEach((n) => n.rig.dispose());
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.dispose();
    };
  }, []);

  if (errorMsg) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#D9EEF9] p-6 text-center text-sm font-bold text-[#3D2E1E]">
        {errorMsg}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden">
      <div ref={mountRef} className="h-full w-full cursor-pointer" />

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
    </div>
  );
}
