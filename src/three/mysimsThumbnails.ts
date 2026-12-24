import * as THREE from 'three';
import {
  DEFAULT_MYSIM_GIRL,
  MySimBackItem,
  MySimBodyType,
  MySimBottom,
  MySimCheekDecal,
  MySimConfig,
  MySimExpression,
  MySimHairStyle,
  MySimHandItem,
  MySimHat,
  MySimMascot,
  MySimOutfit,
  MySimSet,
  MySimShoeStyle,
  MySimSockStyle,
  MySimTop,
} from '../types/mysims';
import { FurnitureCategory, FurnitureKind } from '../types/mysimsHouse';
import {
  CropKind,
  DishKind,
  FarmAnimalSpecies,
  FarmAnimalStage,
  FarmProductKind,
  FarmSupplyKind,
  getYardCatalogItem,
  YardItemKind,
} from '../types/mysimsYardFarm';
import {
  buildBackItemPreview,
  buildHandItemPreview,
  buildMySim3D,
  buildShoePairPreview,
} from './mysimsBuilder';
import { buildFurnitureMesh } from './mysimsFurniture';
import {
  buildCropStageMesh,
  buildDishPreview,
  buildFarmAnimalMesh,
  buildFarmProductPreview,
  buildYardItemMesh,
} from './mysimsYardItems';
import { detectSoftwareWebGL } from './rendererSetup';

export type ThumbnailSpec =
  | {
      kind: 'hair';
      hairStyle: MySimHairStyle;
      hairColor: string;
      hairTieColor?: string;
    }
  | {
      kind: 'hat';
      hat: MySimHat;
      hairColor?: string;
    }
  | {
      kind: 'outfit';
      outfit: MySimOutfit;
      bodyType?: MySimBodyType;
      topColor: string;
      bottomColor: string;
      shoeColor: string;
      bowColor?: string;
    }
  | {
      kind: 'top';
      top: MySimTop;
      topColor: string;
      bodyType?: MySimBodyType;
      bowColor?: string;
    }
  | {
      kind: 'bottom';
      bottom: MySimBottom;
      bottomColor: string;
      bodyType?: MySimBodyType;
    }
  | {
      kind: 'set';
      setOutfit: Exclude<MySimSet, 'none'>;
      shoeStyle?: MySimShoeStyle;
      bodyType?: MySimBodyType;
    }
  | {
      kind: 'shoe';
      shoeStyle: MySimShoeStyle;
      sockStyle?: MySimSockStyle;
      skinColor?: string;
    }
  | {
      kind: 'preset';
      id: string;
      patch: Partial<MySimConfig>;
      bodyType?: MySimBodyType;
      skinColor?: string;
      eyeColor?: string;
      hairColor?: string;
      hairStyle?: MySimHairStyle;
      hideHair?: boolean;
      viewYaw?: number;
    }
  | {
      kind: 'mascot';
      mascot: MySimMascot;
      skinColor?: string;
      eyeColor?: string;
    }
  | {
      kind: 'handItem';
      handItem: MySimHandItem;
    }
  | {
      kind: 'backItem';
      backItem: MySimBackItem;
    }
  | {
      kind: 'expression';
      expression: MySimExpression;
      skinColor: string;
      eyeColor: string;
      hairColor: string;
    }
  | {
      kind: 'decal';
      cheekDecal: MySimCheekDecal;
      skinColor: string;
      eyeColor: string;
      hairColor: string;
      freckles?: boolean;
    }
  | {
      kind: 'furniture';
      furnitureKind: FurnitureKind;
      color: string;
      category?: FurnitureCategory;
      isRug?: boolean;
    }
  | {
      kind: 'yardItem';
      yardKind: YardItemKind;
    }
  | {
      kind: 'farmAnimal';
      species: FarmAnimalSpecies;
      stage: FarmAnimalStage;
      isSick?: boolean;
    }
  | {
      kind: 'farmProduct';
      productKind: FarmProductKind | FarmSupplyKind;
    }
  | {
      kind: 'crop';
      cropKind: CropKind;
    }
  | {
      kind: 'dish';
      dishKind: DishKind;
    };

const THUMB_SIZE = 176;
const MAX_CACHE_ENTRIES = 420;
const IDLE_DISPOSE_MS = 8500;

interface ThumbnailStudio {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  subjectRoot: THREE.Group;
  isSoftwareGl: boolean;
}

type Listener = (url: string | null) => void;

const cache = new Map<string, string>();
const listeners = new Map<string, Set<Listener>>();
const queue: Array<{ key: string; spec: ThumbnailSpec }> = [];
const queuedKeys = new Set<string>();

let studio: ThumbnailStudio | null = null;
let cachedProbe: ReturnType<typeof detectSoftwareWebGL> | null = null;
let webglUnavailable = false;
let drainScheduled = false;
let idleTimer: number | null = null;

function normHex(hex: string | undefined, fallback: string): string {
  return (hex || fallback).trim().toLowerCase();
}

export function getThumbnailKey(spec: ThumbnailSpec): string {
  switch (spec.kind) {
    case 'hair':
      return `hair|${spec.hairStyle}|${normHex(spec.hairColor, '#5d482a')}|${normHex(spec.hairTieColor, '#e05a8a')}`;
    case 'hat':
      return `hat|${spec.hat}|${normHex(spec.hairColor, '#5d482a')}`;
    case 'outfit':
      return `outfit|${spec.outfit}|${spec.bodyType || 'girl'}|${normHex(spec.topColor, '#ead784')}|${normHex(spec.bottomColor, '#de7c9d')}|${normHex(spec.shoeColor, '#5e4233')}|${normHex(spec.bowColor, '#d6638e')}`;
    case 'top':
      return `top|${spec.top}|${spec.bodyType || 'girl'}|${normHex(spec.topColor, '#989ca3')}|${normHex(spec.bowColor, '#d6638e')}`;
    case 'bottom':
      return `bottom|${spec.bottom}|${spec.bodyType || 'girl'}|${normHex(spec.bottomColor, '#4a4e57')}`;
    case 'set':
      return `set|${spec.setOutfit}|${spec.shoeStyle || 'mary-jane-black'}|${spec.bodyType || 'girl'}`;
    case 'shoe':
      return `shoe|${spec.shoeStyle}|${spec.sockStyle || 'auto'}|${normHex(spec.skinColor, '#f2c5a5')}`;
    case 'preset':
      return `preset|${spec.id}|${spec.bodyType || 'girl'}|${normHex(spec.skinColor, '#f2c5a5')}|${normHex(spec.hairColor, '#5d482a')}|${spec.hairStyle || 'bowl-cut'}|${spec.hideHair ? 'bald' : 'hair'}|${spec.viewYaw !== undefined ? spec.viewYaw.toFixed(2) : 'f'}`;
    case 'mascot':
      return `mascot|${spec.mascot}|${normHex(spec.skinColor, '#f2c5a5')}|${normHex(spec.eyeColor, '#5b3e26')}`;
    case 'handItem':
      return `hand|${spec.handItem}`;
    case 'backItem':
      return `back|${spec.backItem}`;
    case 'expression':
      return `expr|${spec.expression}|${normHex(spec.skinColor, '#f2c5a5')}|${normHex(spec.eyeColor, '#5b3e26')}|${normHex(spec.hairColor, '#5d482a')}`;
    case 'decal':
      return `decal|${spec.cheekDecal}|${normHex(spec.skinColor, '#f2c5a5')}|${normHex(spec.eyeColor, '#5b3e26')}|${normHex(spec.hairColor, '#5d482a')}|${spec.freckles ? '1' : '0'}`;
    case 'furniture':
      return `furn|${spec.furnitureKind}|${normHex(spec.color, '#a97843')}|${spec.category || ''}|${spec.isRug ? '1' : '0'}`;
    case 'yardItem':
      return `yard|${spec.yardKind}`;
    case 'farmAnimal':
      return `animal|${spec.species}|${spec.stage}|${spec.isSick ? '1' : '0'}`;
    case 'farmProduct':
      return `fprod|${spec.productKind}`;
    case 'crop':
      return `crop|${spec.cropKind}`;
    case 'dish':
      return `dish|${spec.dishKind}`;
  }
}

export function getCachedThumbnail(spec: ThumbnailSpec): string | undefined {
  return cache.get(getThumbnailKey(spec));
}

function setCachedThumbnail(key: string, dataUrl: string): void {
  if (cache.has(key)) {
    cache.delete(key);
  } else if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, dataUrl);
}

function createStudio(): ThumbnailStudio | null {
  if (studio) return studio;
  if (webglUnavailable || typeof document === 'undefined') return null;

  try {
    if (!cachedProbe) {
      cachedProbe = detectSoftwareWebGL();
    }
    if (!cachedProbe.hasWebGL1 && !cachedProbe.hasWebGL2) {
      webglUnavailable = true;
      return null;
    }

    const canvas = document.createElement('canvas');
    canvas.width = THUMB_SIZE;
    canvas.height = THUMB_SIZE;

    const wantAA = !cachedProbe.isSoftwareGl;
    const attempts: Array<{
      type: 'webgl2' | 'webgl';
      attrs: WebGLContextAttributes;
      aa: boolean;
    }> = [
      {
        type: 'webgl2',
        attrs: {
          alpha: true,
          antialias: wantAA,
          premultipliedAlpha: true,
          preserveDrawingBuffer: true,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        },
        aa: wantAA,
      },
      {
        type: 'webgl',
        attrs: {
          alpha: true,
          antialias: wantAA,
          premultipliedAlpha: true,
          preserveDrawingBuffer: true,
          powerPreference: 'default',
          failIfMajorPerformanceCaveat: false,
        },
        aa: wantAA,
      },
      {
        type: 'webgl',
        attrs: {
          alpha: true,
          antialias: false,
          premultipliedAlpha: true,
          preserveDrawingBuffer: true,
          failIfMajorPerformanceCaveat: false,
        },
        aa: false,
      },
    ];

    let ctx: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    let usedAA = false;
    for (const attempt of attempts) {
      try {
        const candidate = canvas.getContext(attempt.type, attempt.attrs) as
          | WebGLRenderingContext
          | WebGL2RenderingContext
          | null;
        if (candidate) {
          ctx = candidate;
          usedAA = attempt.aa;
          break;
        }
      } catch {
        // Try next WebGL fallback
      }
    }

    if (!ctx) {
      return null;
    }

    const renderer = new THREE.WebGLRenderer({
      canvas,
      context: ctx,
      alpha: true,
      antialias: usedAA,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
      failIfMajorPerformanceCaveat: false,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(THUMB_SIZE, THUMB_SIZE, false);
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = false;

    const scene = new THREE.Scene();
    const hemi = new THREE.HemisphereLight('#FFF9EE', '#B89B7A', 1.65);
    scene.add(hemi);

    const key = new THREE.DirectionalLight('#FFF5E0', 1.38);
    key.position.set(1.8, 2.6, 2.7);
    scene.add(key);

    const fill = new THREE.DirectionalLight('#FFF0DE', 0.45);
    fill.position.set(-2.2, 1.0, 1.8);
    scene.add(fill);

    const rim = new THREE.DirectionalLight('#E2F0FF', 0.68);
    rim.position.set(-1.8, 1.6, -2.2);
    scene.add(rim);

    const subjectRoot = new THREE.Group();
    scene.add(subjectRoot);

    const camera = new THREE.PerspectiveCamera(32, 1, 0.02, 40);

    studio = {
      renderer,
      scene,
      camera,
      subjectRoot,
      isSoftwareGl: cachedProbe.isSoftwareGl,
    };
    return studio;
  } catch {
    return null;
  }
}

export function disposeThumbnailStudio(): void {
  if (idleTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(idleTimer);
    idleTimer = null;
  }
  if (!studio) return;
  const active = studio;
  studio = null;
  try {
    const gl = active.renderer.getContext();
    active.renderer.dispose();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  } catch {
    // Ignore cleanup errors on already-lost contexts
  }
}

function scheduleIdleDispose(): void {
  if (typeof window === 'undefined') return;
  if (idleTimer !== null) window.clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => {
    if (queue.length === 0) {
      disposeThumbnailStudio();
    }
  }, IDLE_DISPOSE_MS);
}

const _tmpBox = new THREE.Box3();
const _tmpCorner = new THREE.Vector3();
const _tmpCenter = new THREE.Vector3();
const _tmpSize = new THREE.Vector3();
const _tmpDir = new THREE.Vector3();
const _tmpRight = new THREE.Vector3();
const _tmpUp = new THREE.Vector3();
const _worldUp = new THREE.Vector3(0, 1, 0);

function isSelectionOrAuraMaterial(m: THREE.Material | null | undefined): boolean {
  if (!m || m.visible === false) return true;
  if (
    m instanceof THREE.MeshBasicMaterial &&
    m.transparent &&
    m.depthWrite === false &&
    m.polygonOffset === true
  ) {
    return true;
  }
  const mat = m as THREE.Material & { opacity?: number; transparent?: boolean };
  return Boolean(mat.transparent && typeof mat.opacity === 'number' && mat.opacity <= 0.02);
}

function isHiddenHelperMesh(mesh: THREE.Mesh): boolean {
  const lower = mesh.name.toLowerCase();
  if (
    lower.includes('shadow') ||
    lower.includes('select') ||
    lower.includes('highlight') ||
    lower.includes('hitbox') ||
    lower.includes('collider')
  ) {
    return true;
  }
  const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
  if (mats.length === 0) return true;
  return mats.every((m) => isSelectionOrAuraMaterial(m));
}

function computeVisibleBox(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  const visit = (obj: THREE.Object3D) => {
    if (!obj.visible) return;
    if (obj instanceof THREE.Mesh && obj.geometry && !isHiddenHelperMesh(obj)) {
      if (!obj.geometry.boundingBox) {
        obj.geometry.computeBoundingBox();
      }
      if (obj.geometry.boundingBox && !obj.geometry.boundingBox.isEmpty()) {
        _tmpBox.copy(obj.geometry.boundingBox).applyMatrix4(obj.matrixWorld);
        box.union(_tmpBox);
      }
    }
    for (let i = 0; i < obj.children.length; i++) {
      visit(obj.children[i]);
    }
  };
  visit(root);
  if (box.isEmpty()) {
    box.setFromObject(root);
  }
  return box;
}

function hideSelectionOverlays(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh && isHiddenHelperMesh(obj)) {
      obj.visible = false;
    }
  });
}

function fitCameraToBox(
  camera: THREE.PerspectiveCamera,
  box: THREE.Box3,
  yaw: number,
  pitch: number,
  fovDeg: number,
  fillRatio: number,
  yOffsetRatio = 0
): void {
  box.getCenter(_tmpCenter);
  box.getSize(_tmpSize);
  _tmpCenter.y += _tmpSize.y * yOffsetRatio;

  const cosPitch = Math.cos(pitch);
  _tmpDir.set(Math.sin(yaw) * cosPitch, Math.sin(pitch), Math.cos(yaw) * cosPitch).normalize();

  _tmpRight.crossVectors(_worldUp, _tmpDir);
  if (_tmpRight.lengthSq() < 1e-5) {
    _tmpRight.set(1, 0, 0);
  } else {
    _tmpRight.normalize();
  }
  _tmpUp.crossVectors(_tmpDir, _tmpRight).normalize();

  camera.fov = fovDeg;
  const tanHalf = Math.tan(THREE.MathUtils.degToRad(fovDeg * 0.5));
  const denom = Math.max(0.1, tanHalf * fillRatio);

  const xs = [box.min.x, box.max.x];
  const ys = [box.min.y, box.max.y];
  const zs = [box.min.z, box.max.z];

  let requiredDist = 0.25;
  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        _tmpCorner.set(xs[ix] - _tmpCenter.x, ys[iy] - _tmpCenter.y, zs[iz] - _tmpCenter.z);
        const projX = Math.abs(_tmpCorner.dot(_tmpRight));
        const projY = Math.abs(_tmpCorner.dot(_tmpUp));
        const projZ = _tmpCorner.dot(_tmpDir);
        const dist = Math.max(projX, projY) / denom + projZ;
        if (dist > requiredDist) requiredDist = dist;
      }
    }
  }

  camera.near = Math.max(0.01, requiredDist * 0.08);
  camera.far = Math.max(20, requiredDist * 6);
  camera.position.copy(_tmpCenter).addScaledVector(_tmpDir, requiredDist);
  camera.lookAt(_tmpCenter);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);
}

function makeBaseSimConfig(overrides: Partial<MySimConfig>): MySimConfig {
  return {
    ...DEFAULT_MYSIM_GIRL,
    id: 'girl-slot',
    bodyType: 'girl',
    skinColor: '#F2C5A5',
    hairStyle: 'bowl-cut',
    hairColor: '#5D482A',
    hairTieColor: '#E05A8A',
    eyeColor: '#5B3E26',
    freckles: false,
    cheekDecal: 'none',
    expression: 'happy',
    outfit: 'sporty-tee',
    hat: 'none',
    mascot: 'none',
    handItem: 'none',
    backItem: 'none',
    topColor: '#F3EEE1',
    bottomColor: '#7A9EC2',
    shoeColor: '#5E4233',
    bowColor: '#D6638E',
    ...overrides,
  };
}

function getHairCameraAngles(style: MySimHairStyle): { yaw: number; pitch: number; fill: number } {
  switch (style) {
    case 'braid-back':
      return { yaw: 2.38, pitch: 0.14, fill: 0.9 };
    case 'high-pony-bangs':
      return { yaw: 0.72, pitch: 0.16, fill: 0.9 };
    case 'ponytail':
      return { yaw: 0.82, pitch: 0.16, fill: 0.9 };
    case 'samurai-topknot':
      return { yaw: 0.62, pitch: 0.16, fill: 0.9 };
    case 'side-ponytail':
      return { yaw: -0.62, pitch: 0.14, fill: 0.9 };
    case 'sasuke':
    case 'anime-messy':
      return { yaw: 0.44, pitch: 0.18, fill: 0.9 };
    case 'comma-part':
    case 'swept-pomp':
    case 'emo-spiky':
    case 'side-part':
      return { yaw: -0.4, pitch: 0.16, fill: 0.88 };
    case 'hime-cut':
    case 'sleek-long':
    case 'long-part':
      return { yaw: 0.34, pitch: 0.14, fill: 0.9 };
    case 'handsome-boy':
      return { yaw: 0.34, pitch: 0.16, fill: 0.9 };
    case 'red-nose-reindeer':
      return { yaw: 0.12, pitch: 0.08, fill: 0.92 };
    default:
      return { yaw: 0.4, pitch: 0.16, fill: 0.88 };
  }
}

function renderSpec(active: ThumbnailStudio, spec: ThumbnailSpec): string | null {
  let disposeSubject: (() => void) | null = null;
  active.subjectRoot.clear();

  try {
    if (spec.kind === 'hair') {
      const rig = buildMySim3D(
        makeBaseSimConfig({
          hairStyle: spec.hairStyle,
          hairColor:
            spec.hairStyle === 'red-nose-reindeer' ? '#9B6E49' : spec.hairColor,
          hairTieColor: spec.hairTieColor || '#E05A8A',
        }),
        1,
        false
      );
      disposeSubject = rig.dispose;
      active.subjectRoot.add(rig.group);
      const headBox = computeVisibleBox(rig.headPivot);
      // Include a subtle touch of the shoulder collar underneath for natural portrait framing
      headBox.min.y -= 0.02;
      const { yaw, pitch, fill } = getHairCameraAngles(spec.hairStyle);
      fitCameraToBox(active.camera, headBox, yaw, pitch, 30, fill);
    } else if (spec.kind === 'hat') {
      const rig = buildMySim3D(
        makeBaseSimConfig({
          hairStyle: 'bowl-cut',
          hairColor: spec.hairColor || '#5D482A',
          hat: spec.hat,
        }),
        1,
        false
      );
      disposeSubject = rig.dispose;
      active.subjectRoot.add(rig.group);
      const headBox = computeVisibleBox(rig.headPivot);
      fitCameraToBox(active.camera, headBox, 0.32, 0.16, 30, 0.88);
    } else if (spec.kind === 'outfit') {
      const rig = buildMySim3D(
        makeBaseSimConfig({
          bodyType: spec.bodyType || 'girl',
          outfit: spec.outfit,
          topColor: spec.topColor,
          bottomColor: spec.bottomColor,
          shoeColor: spec.shoeColor,
          bowColor: spec.bowColor || '#D6638E',
          mascot: 'none',
          hat: 'none',
          handItem: 'none',
        }),
        1,
        false
      );
      disposeSubject = rig.dispose;
      rig.leftArmPivot.rotation.z = -0.32;
      rig.rightArmPivot.rotation.z = 0.32;
      active.subjectRoot.add(rig.group);
      const fullBox = computeVisibleBox(rig.group);
      // Nudge slightly downward so the outfit torso-to-shoes feels centered & prominent
      fitCameraToBox(active.camera, fullBox, 0.24, 0.1, 32, 0.92, -0.02);
    } else if (spec.kind === 'top') {
      const rig = buildMySim3D(
        makeBaseSimConfig({
          bodyType: spec.bodyType || 'girl',
          top: spec.top,
          bottom: spec.top.startsWith('hp-') ? 'hp-pants-charcoal' : 'chinos',
          setOutfit: 'none',
          shoeStyle: 'loafer-brown',
          topColor: spec.topColor,
          bottomColor: '#4A4E57',
          bowColor: spec.bowColor || '#D6638E',
          mascot: 'none',
          hat: 'none',
          handItem: 'none',
        }),
        1,
        false
      );
      disposeSubject = rig.dispose;
      rig.leftArmPivot.rotation.z = -0.34;
      rig.rightArmPivot.rotation.z = 0.34;
      active.subjectRoot.add(rig.group);
      // Tight torso-and-shoulders framing so shirts, ties, hoodies & knee-length cloaks read crisply!
      const isCloak = spec.top === 'akatsuki-cloak';
      const isWideSleeve =
        spec.top === 'frog-knit-sweater' || spec.top === 'spider-hoodie' || isCloak;
      const torsoBox = new THREE.Box3(
        new THREE.Vector3(isCloak ? -0.38 : isWideSleeve ? -0.35 : -0.28, isCloak ? 0.08 : 0.30, -0.24),
        new THREE.Vector3(isCloak ? 0.38 : isWideSleeve ? 0.35 : 0.28, isCloak ? 0.86 : 0.82, 0.24)
      );
      fitCameraToBox(active.camera, torsoBox, isWideSleeve ? 0.28 : 0.22, 0.14, 30, 0.90);
    } else if (spec.kind === 'bottom') {
      const rig = buildMySim3D(
        makeBaseSimConfig({
          bodyType: spec.bodyType || 'girl',
          top: 'skater-tee',
          bottom: spec.bottom,
          setOutfit: 'none',
          shoeStyle: spec.bottom.includes('skirt') ? 'mary-jane-black' : 'sneaker-white',
          sockStyle: spec.bottom.includes('skirt') ? 'white-crew' : 'auto',
          topColor: '#F3EEE1',
          bottomColor: spec.bottomColor,
          mascot: 'none',
          hat: 'none',
          handItem: 'none',
        }),
        1,
        false
      );
      disposeSubject = rig.dispose;
      rig.leftArmPivot.rotation.z = -0.32;
      rig.rightArmPivot.rotation.z = 0.32;
      active.subjectRoot.add(rig.group);
      const lowerBox = new THREE.Box3(
        new THREE.Vector3(-0.26, -0.02, -0.20),
        new THREE.Vector3(0.26, 0.50, 0.22)
      );
      fitCameraToBox(active.camera, lowerBox, 0.26, 0.10, 30, 0.92);
    } else if (spec.kind === 'set') {
      const rig = buildMySim3D(
        makeBaseSimConfig({
          bodyType: spec.bodyType || 'girl',
          setOutfit: spec.setOutfit,
          shoeStyle:
            spec.shoeStyle ||
            (spec.setOutfit === 'fairy-dress' ? 'mary-jane-cream' : 'mary-jane-black'),
          sockStyle: spec.setOutfit === 'fairy-dress' ? 'cream-rib' : 'white-crew',
          mascot: 'none',
          hat: 'none',
          handItem: 'none',
        }),
        1,
        false
      );
      disposeSubject = rig.dispose;
      rig.leftArmPivot.rotation.z = -0.34;
      rig.rightArmPivot.rotation.z = 0.34;
      active.subjectRoot.add(rig.group);
      const fullBox = computeVisibleBox(rig.group);
      fitCameraToBox(active.camera, fullBox, 0.22, 0.10, 32, 0.92, -0.02);
    } else if (spec.kind === 'shoe') {
      const pair = buildShoePairPreview(
        spec.shoeStyle,
        spec.sockStyle ?? 'auto',
        spec.skinColor ?? '#F2C5A5',
        1
      );
      disposeSubject = pair.dispose;
      active.subjectRoot.add(pair.group);
      const shoeBox = computeVisibleBox(pair.group);
      fitCameraToBox(active.camera, shoeBox, 0.36, 0.28, 30, 0.84);
    } else if (spec.kind === 'preset') {
      const rig = buildMySim3D(
        makeBaseSimConfig({
          bodyType: spec.bodyType || 'girl',
          skinColor: spec.skinColor || '#F2C5A5',
          eyeColor: spec.eyeColor || '#5B3E26',
          hairColor: spec.hairColor || '#5D482A',
          hairStyle: spec.hairStyle || 'bowl-cut',
          hat: 'none',
          handItem: 'none',
          mascot: 'none',
          ...spec.patch,
        }),
        1,
        false,
        Boolean(spec.hideHair)
      );
      disposeSubject = rig.dispose;
      rig.leftArmPivot.rotation.z = -0.32;
      rig.rightArmPivot.rotation.z = 0.32;
      active.subjectRoot.add(rig.group);
      const fullBox = computeVisibleBox(rig.group);
      fitCameraToBox(active.camera, fullBox, spec.viewYaw ?? 0.24, 0.10, 32, 0.92, -0.02);
    } else if (spec.kind === 'mascot') {
      const rig = buildMySim3D(
        makeBaseSimConfig({
          mascot: spec.mascot,
          skinColor: spec.skinColor || '#F2C5A5',
          eyeColor: spec.eyeColor || '#5B3E26',
          hat: 'none',
          handItem: 'none',
        }),
        1,
        false
      );
      disposeSubject = rig.dispose;
      rig.leftArmPivot.rotation.z = -0.34;
      rig.rightArmPivot.rotation.z = 0.34;
      active.subjectRoot.add(rig.group);
      const fullBox = computeVisibleBox(rig.group);
      fitCameraToBox(active.camera, fullBox, 0.24, 0.1, 32, 0.91);
    } else if (spec.kind === 'handItem') {
      if (spec.handItem === 'none') return null;
      const preview = buildHandItemPreview(spec.handItem);
      disposeSubject = preview.dispose;
      active.subjectRoot.add(preview.group);
      const itemBox = computeVisibleBox(preview.group);
      fitCameraToBox(active.camera, itemBox, 0.56, 0.26, 32, 0.84);
    } else if (spec.kind === 'backItem') {
      if (spec.backItem === 'none') return null;
      const preview = buildBackItemPreview(spec.backItem);
      disposeSubject = preview.dispose;
      active.subjectRoot.add(preview.group);
      const itemBox = computeVisibleBox(preview.group);
      fitCameraToBox(active.camera, itemBox, 0.34, 0.16, 32, 0.86);
    } else if (spec.kind === 'expression' || spec.kind === 'decal') {
      const rig = buildMySim3D(
        makeBaseSimConfig({
          hairStyle: 'bowl-cut',
          hairColor: spec.hairColor,
          skinColor: spec.skinColor,
          eyeColor: spec.eyeColor,
          expression: spec.kind === 'expression' ? spec.expression : 'happy',
          cheekDecal: spec.kind === 'decal' ? spec.cheekDecal : 'none',
          freckles: spec.kind === 'decal' ? Boolean(spec.freckles) : false,
        }),
        1,
        false
      );
      disposeSubject = rig.dispose;
      active.subjectRoot.add(rig.group);
      const headBox = computeVisibleBox(rig.headPivot);
      const center = headBox.getCenter(new THREE.Vector3());
      const size = headBox.getSize(new THREE.Vector3());
      center.y -= size.y * 0.08;
      const tight = new THREE.Box3().setFromCenterAndSize(
        center,
        new THREE.Vector3(size.x * 0.72, size.y * 0.72, size.z * 0.72)
      );
      const yaw = spec.kind === 'decal' ? -0.34 : 0.05;
      fitCameraToBox(active.camera, tight, yaw, 0.04, 28, 0.92);
    } else if (spec.kind === 'furniture') {
      const handle = buildFurnitureMesh(spec.furnitureKind, spec.color, 1, false);
      disposeSubject = handle.dispose;
      handle.setSelected?.(false);
      hideSelectionOverlays(handle.group);
      if (spec.furnitureKind === 'table-lamp' || spec.furnitureKind === 'wall-neon-heart') {
        handle.setLampLit?.(true);
      }
      active.subjectRoot.add(handle.group);
      const box = computeVisibleBox(handle.group);
      const size = box.getSize(new THREE.Vector3());
      const isFlatRug =
        Boolean(spec.isRug) ||
        spec.furnitureKind === 'cozy-rug' ||
        size.y < Math.max(size.x, size.z) * 0.14;
      const isWallItem =
        spec.category === 'wall' || (size.z < size.x * 0.28 && size.y > size.z * 2.2);
      const isPaint = spec.category === 'paint' || spec.furnitureKind.startsWith('paint-');

      let yaw = 0.62;
      let pitch = 0.44;
      let fill = 0.86;
      if (isFlatRug) {
        yaw = 0.56;
        pitch = 0.96;
        fill = 0.88;
      } else if (isWallItem) {
        yaw = 0.26;
        pitch = 0.12;
        fill = 0.86;
      } else if (isPaint) {
        yaw = 0.46;
        pitch = 0.36;
        fill = 0.84;
      }
      fitCameraToBox(active.camera, box, yaw, pitch, 34, fill);
    } else if (spec.kind === 'yardItem') {
      const handle = buildYardItemMesh(spec.yardKind, 1, false);
      disposeSubject = handle.dispose;
      handle.setSelected(false);
      handle.setStatusBadge?.('none');
      hideSelectionOverlays(handle.group);
      active.subjectRoot.add(handle.group);
      const box = computeVisibleBox(handle.group);
      const isCoop = spec.yardKind === 'chicken-coop' || spec.yardKind === 'cow-pen';
      const isFlatPath = Boolean(getYardCatalogItem(spec.yardKind).isFlatWalkable);
      fitCameraToBox(
        active.camera,
        box,
        isCoop ? 0.56 : isFlatPath ? 0.52 : 0.48,
        isCoop ? 0.52 : isFlatPath ? 0.94 : 0.34,
        34,
        isCoop ? 0.9 : 0.86
      );
    } else if (spec.kind === 'farmAnimal') {
      const handle = buildFarmAnimalMesh(spec.species, spec.stage, Boolean(spec.isSick), false);
      disposeSubject = handle.dispose;
      active.subjectRoot.add(handle.group);
      const box = computeVisibleBox(handle.group);
      fitCameraToBox(active.camera, box, 0.58, 0.24, 32, 0.88);
    } else if (spec.kind === 'farmProduct') {
      const preview = buildFarmProductPreview(spec.productKind);
      disposeSubject = preview.dispose;
      active.subjectRoot.add(preview.group);
      const box = computeVisibleBox(preview.group);
      fitCameraToBox(active.camera, box, 0.42, 0.28, 32, 0.84);
    } else if (spec.kind === 'crop') {
      const preview = buildCropStageMesh(spec.cropKind, 'mature', false);
      disposeSubject = preview.dispose;
      active.subjectRoot.add(preview.group);
      const box = computeVisibleBox(preview.group);
      const pitch =
        spec.cropKind === 'strawberry' || spec.cropKind === 'lotus' ? 0.56 : 0.34;
      fitCameraToBox(active.camera, box, 0.46, pitch, 32, 0.88);
    } else if (spec.kind === 'dish') {
      const preview = buildDishPreview(spec.dishKind);
      disposeSubject = preview.dispose;
      active.subjectRoot.add(preview.group);
      const box = computeVisibleBox(preview.group);
      const isTall = spec.dishKind === 'sua-tuoi-dau' || spec.dishKind === 'nuoc-mia-sen';
      fitCameraToBox(active.camera, box, 0.46, isTall ? 0.28 : 0.62, 32, 0.9);
    }

    active.renderer.clear(true, true, true);
    active.renderer.render(active.scene, active.camera);
    return active.renderer.domElement.toDataURL('image/png');
  } catch {
    return null;
  } finally {
    active.subjectRoot.clear();
    if (disposeSubject) {
      try {
        disposeSubject();
      } catch {
        // Ignore disposal errors
      }
    }
  }
}

function flushOne(): void {
  drainScheduled = false;
  if (queue.length === 0) {
    scheduleIdleDispose();
    return;
  }

  const job = queue.shift()!;
  queuedKeys.delete(job.key);

  const cbs = listeners.get(job.key);
  if (!cbs || cbs.size === 0) {
    scheduleNext();
    return;
  }

  let result: string | null = cache.get(job.key) ?? null;
  if (!result) {
    const active = createStudio();
    if (active) {
      result = renderSpec(active, job.spec);
      if (result) {
        setCachedThumbnail(job.key, result);
      }
    }
  }

  listeners.delete(job.key);
  cbs.forEach((cb) => {
    try {
      cb(result);
    } catch {
      // Ignore subscriber errors
    }
  });

  scheduleNext();
}

function scheduleNext(): void {
  if (drainScheduled) return;
  if (queue.length === 0) {
    scheduleIdleDispose();
    return;
  }
  if (idleTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(idleTimer);
    idleTimer = null;
  }
  drainScheduled = true;
  if (typeof window === 'undefined') return;
  if (studio?.isSoftwareGl || cachedProbe?.isSoftwareGl) {
    window.setTimeout(flushOne, 16);
  } else {
    window.requestAnimationFrame(flushOne);
  }
}

export function requestThumbnail(spec: ThumbnailSpec, callback: Listener): () => void {
  const key = getThumbnailKey(spec);
  const hit = cache.get(key);
  if (hit) {
    callback(hit);
    return () => {};
  }

  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(callback);

  if (!queuedKeys.has(key)) {
    queuedKeys.add(key);
    queue.push({ key, spec });
  }

  scheduleNext();

  return () => {
    const current = listeners.get(key);
    if (!current) return;
    current.delete(callback);
    if (current.size === 0) {
      listeners.delete(key);
      if (queuedKeys.has(key)) {
        queuedKeys.delete(key);
        const idx = queue.findIndex((item) => item.key === key);
        if (idx >= 0) queue.splice(idx, 1);
      }
    }
  };
}
