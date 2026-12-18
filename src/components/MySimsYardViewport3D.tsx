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
import {
  buildMySimsYardScene,
  getYardSurfaceY,
  YARD_BOUNDS,
  YARD_OBSTACLES,
  YardInteractMeta,
  YardSceneHandle,
} from '../three/mysimsYard';
import { createSafeWebGLRenderer } from '../three/rendererSetup';
import { MySimConfig } from '../types/mysims';
import {
  ControlledSim,
  PuppyConfig,
  SimBubbleIconId,
  SpeechBubbleState,
} from '../types/simsLife';
import { findSmartTownPath, NavWaypoint } from '../utils/roomPathfinding';
import type { SocialPulseType } from './MySimsHouseViewport3D';

interface MySimsYardViewport3DProps {
  simConfig: MySimConfig;
  partnerConfig: MySimConfig;
  puppyConfig: PuppyConfig;
  controlledSim: ControlledSim;
  speechBubbles?: SpeechBubbleState;
  socialPulse?: { nonce: number; type: SocialPulseType } | null;
  onEnterHouse: () => void;
  onPartnerClick?: () => void;
  onPuppyClick?: () => void;
  onSignboardClick?: () => void;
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
  rig.leftArmPivot.rotation.set(0.05, 0, -0.22);
  rig.rightArmPivot.rotation.set(0.05, 0, 0.22);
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
  speechBubbles,
  socialPulse,
  onEnterHouse,
  onPartnerClick,
  onPuppyClick,
  onSignboardClick,
}: MySimsYardViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const playerBubbleElRef = useRef<HTMLDivElement | null>(null);
  const partnerBubbleElRef = useRef<HTMLDivElement | null>(null);
  const puppyBubbleElRef = useRef<HTMLDivElement | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [signboardNotice, setSignboardNotice] = useState<boolean>(false);

  const speechBubblesRef = useRef(speechBubbles);
  speechBubblesRef.current = speechBubbles;

  const callbacksRef = useRef({
    onEnterHouse,
    onPartnerClick,
    onPuppyClick,
    onSignboardClick,
  });
  callbacksRef.current = {
    onEnterHouse,
    onPartnerClick,
    onPuppyClick,
    onSignboardClick,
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
  const triggerSocialPulseRef = useRef<((type: SocialPulseType) => void) | null>(null);
  const lastPulseNonceRef = useRef<number>(socialPulse?.nonce ?? 0);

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

    // Cozy 3/4 framing matching ChibiForm-3D yard overview
    const camera = new THREE.PerspectiveCamera(40, width / Math.max(1, height), 0.7, 90);
    camera.position.set(1.2, 4.9, 12.6);

    const controls = new OrbitControls(camera, canvasEl);
    controls.target.set(0, 1.9, -0.5);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 4.5;
    controls.maxDistance = 21.0;
    controls.minPolarAngle = 0.32;
    controls.maxPolarAngle = Math.PI * 0.455;

    const hemiLight = new THREE.HemisphereLight('#FFF9EB', '#4E8F36', 0.88);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#FFF5DE', 1.16);
    sunLight.position.set(7.5, 13.5, 8.5);
    if (enableShadows) {
      sunLight.castShadow = true;
      const res = isWebGL2 && !isSoftwareGl ? 1024 : 512;
      sunLight.shadow.mapSize.set(res, res);
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 36;
      sunLight.shadow.camera.left = -12;
      sunLight.shadow.camera.right = 12;
      sunLight.shadow.camera.top = 12;
      sunLight.shadow.camera.bottom = -12;
      sunLight.shadow.bias = -0.0014;
      sunLight.shadow.normalBias = 0.045;
    }
    scene.add(sunLight);

    const fillLight = new THREE.DirectionalLight('#FFF4E0', 0.34);
    fillLight.position.set(-7, 5.5, 11);
    scene.add(fillLight);

    const yard: YardSceneHandle = buildMySimsYardScene(maxAnisotropy, enableShadows);
    scene.add(yard.group);

    const isWalkablePoint = (gx: number, gz: number, pad = 0.24) =>
      gx >= YARD_BOUNDS.minX &&
      gx <= YARD_BOUNDS.maxX &&
      gz >= YARD_BOUNDS.minZ &&
      gz <= YARD_BOUNDS.maxZ &&
      !YARD_OBSTACLES.some(
        (b) =>
          gx > b.minX - pad &&
          gx < b.maxX + pad &&
          gz > b.minZ - pad &&
          gz < b.maxZ + pad
      );

    // Proportional character scale (~1.58m tall vs 2.02m front door & 0.66m picket fence, matching reference)
    const SIM_SCALE = 1.42;
    let mountedControlSlot: ControlledSim = controlledSimRef.current;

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
    let pendingArrivalPose: { pose: YardPose; x: number; y: number; z: number; yaw: number } | null =
      null;
    let enteredHouse = false;
    playerRig.group.position.copy(playerPos);
    playerRig.group.rotation.y = playerYaw;
    scene.add(playerRig.group);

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
        7.5,
        0.24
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
      if (partnerMode === 'called-pose') {
        partnerMode = 'free';
        partnerPose = 'stand';
        partnerFreeTimer = 3.0;
      }
      const clampedX = THREE.MathUtils.clamp(gx, YARD_BOUNDS.minX, YARD_BOUNDS.maxX);
      const clampedZ = THREE.MathUtils.clamp(gz, YARD_BOUNDS.minZ, YARD_BOUNDS.maxZ);
      const path = findSmartTownPath(
        playerPos.x,
        playerPos.z,
        clampedX,
        clampedZ,
        YARD_OBSTACLES,
        7.5,
        0.24
      );
      playerPath = path;
      const first = path[0];
      playerTarget = first
        ? new THREE.Vector3(first.x, getYardSurfaceY(first.x, first.z), first.z)
        : null;
      if (playerTarget) {
        const last = path[path.length - 1];
        targetRing.position.set(last.x, getYardSurfaceY(last.x, last.z) + 0.02, last.z);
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

      // Yard interactables (House / Front door marker -> Enter Room 1; Bench -> Sit; Signboard -> Greet)
      const objHits = raycaster.intersectObjects(yard.interactables, true);
      if (objHits.length > 0) {
        const meta = objHits[0].object.userData.yardInteract as YardInteractMeta | undefined;
        if (meta) {
          if (meta.kind === 'enter-house') {
            if (!enteredHouse) {
              enteredHouse = true;
              callbacksRef.current.onEnterHouse();
            }
            return;
          }
          if (meta.kind === 'bench') {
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
            setSignboardNotice(true);
            callbacksRef.current.onSignboardClick?.();
            return;
          }
        }
      }

      // 4. Click Yard / Sidewalk Ground -> Walk there
      if (raycaster.ray.intersectPlane(groundPlane, groundHit)) {
        pendingArrivalPose = null;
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

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const nowMs = Date.now();

      yard.updateFrame(elapsed);

      // 1. Controlled Sim Movement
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

        camera.getWorldDirection(_camDir);
        _camDir.y = 0;
        _camDir.normalize();
        _camRight.set(-_camDir.z, 0, _camDir.x);

        const wx = _camRight.x * moveX - _camDir.x * moveZ;
        const wz = _camRight.z * moveX - _camDir.z * moveZ;
        const len = Math.hypot(wx, wz) || 1;
        const nx = THREE.MathUtils.clamp(
          playerPos.x + (wx / len) * 2.55 * dt,
          YARD_BOUNDS.minX,
          YARD_BOUNDS.maxX
        );
        const nz = THREE.MathUtils.clamp(
          playerPos.z + (wz / len) * 2.55 * dt,
          YARD_BOUNDS.minZ,
          YARD_BOUNDS.maxZ
        );
        if (isWalkablePoint(nx, nz, 0.22)) {
          playerPos.x = nx;
          playerPos.z = nz;
        }
        playerPos.y = getYardSurfaceY(playerPos.x, playerPos.z);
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
          2.55,
          dt
        );
        playerYaw = res.yaw;
        playerPos.y = getYardSurfaceY(playerPos.x, playerPos.z);
        if (res.arrived) {
          if (playerPath.length > 0) playerPath.shift();
          const nxt = playerPath[0];
          if (nxt) {
            playerTarget.set(nxt.x, getYardSurfaceY(nxt.x, nxt.z), nxt.z);
          } else {
            playerTarget = null;
            targetRing.visible = false;
            if (pendingArrivalPose) {
              playerPose = pendingArrivalPose.pose;
              playerPos.set(pendingArrivalPose.x, pendingArrivalPose.y, pendingArrivalPose.z);
              playerYaw = pendingArrivalPose.yaw;
              pendingArrivalPose = null;
            }
          }
        } else {
          playerWalking = true;
        }
      }

      // Walk onto front door portal marker -> automatically enter Room 1
      if (
        !enteredHouse &&
        playerWalking &&
        Math.hypot(
          playerPos.x - yard.doorPortalPos.x,
          playerPos.z - yard.doorPortalPos.z
        ) < 0.56
      ) {
        enteredHouse = true;
        callbacksRef.current.onEnterHouse();
        return;
      }

      playerRig.group.position.copy(playerPos);
      playerRig.group.rotation.y = playerYaw;
      animateYardSim(playerRig, elapsed, playerWalking ? 'walk' : playerPose);

      if (targetRing.visible) {
        targetRing.scale.setScalar(0.85 + Math.sin(elapsed * 6) * 0.12);
      }

      // Project Pure-Icon Overhead Speech Bubble for solo player
      const sb = speechBubblesRef.current;
      const pActive = Boolean(sb?.playerIcon && nowMs <= (sb?.playerUntil || 0));
      projectBubble(playerBubbleElRef.current, playerPos, pActive);
      projectBubble(partnerBubbleElRef.current, playerPos, false);
      projectBubble(puppyBubbleElRef.current, playerPos, false);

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
      targetRingGeo.dispose();
      targetRingMat.dispose();
      yard.dispose();
      plumbob.dispose();
      playerRig.dispose();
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
      <div ref={mountRef} className="h-full w-full cursor-pointer" />

      {signboardNotice && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-10 -translate-x-1/2 rounded-2xl border-2 border-[#6B5038]/85 bg-[#FFFBF2]/95 px-3.5 py-2 text-xs font-extrabold text-[#43311F] shadow-lg">
          Nhà AVA Home · Bấm vào ngôi nhà để bước vào Phòng 1!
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
