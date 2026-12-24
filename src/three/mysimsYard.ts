import * as THREE from 'three';
import {
  DEFAULT_EXTERIOR_STYLE,
  FenceStyleId,
  GateStyleId,
  SignStyleId,
  YardExteriorStyle,
} from '../types/mysimsYardFarm';
import { AabbObstacle } from '../utils/roomPathfinding';
import { createLushPineTreeAssets, populatePineTreeForest } from './mysimsTown';
import { buildCropStageMesh, buildFarmProductPreview } from './mysimsYardItems';

export type YardInteractKind =
  | 'enter-house'
  | 'bench'
  | 'signboard'
  | 'yard-shop'
  | 'wood-stove'
  | 'delivery-cart';

export type DeliveryCartMode = 'parked' | 'leaving' | 'away' | 'returning';

export interface YardInteractMeta {
  kind: YardInteractKind;
  title: string;
  subtitle: string;
}

export interface YardSceneHandle {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  portalMarkers: THREE.Mesh[];
  portalMarkerMat: THREE.MeshStandardMaterial;
  glowRingMat: THREE.MeshBasicMaterial;
  doorPortalPos: THREE.Vector3;
  shopPortalPos: THREE.Vector3;
  stovePortalPos: THREE.Vector3;
  cartPortalPos: THREE.Vector3;
  benchSitPos: THREE.Vector3;
  benchSitYaw: number;
  setStoveCooking: (active: boolean) => void;
  setStoveReadyBadge: (ready: boolean) => void;
  setCartMode: (mode: DeliveryCartMode) => void;
  getCartMode: () => DeliveryCartMode;
  setExteriorStyle: (style: YardExteriorStyle) => void;
  setSignName: (name: string) => void;
  updateFrame: (elapsed: number) => void;
  dispose: () => void;
}

export const YARD_BOUNDS = {
  minX: -26.0,
  maxX: 26.0,
  minZ: -12.15,
  maxZ: 34.5,
  doorX: 0,
  doorZ: 1.32,
};

// AABB obstacles inside the walkable yard (house footprint, solid outer side/back fences, bench, signboard, shop)
export const YARD_OBSTACLES: AabbObstacle[] = [
  // Main 2-story house footprint + front stoop + back garden terrace
  { minX: -4.45, maxX: 4.45, minZ: -6.92, maxZ: 0.62 },
  // Front-left bay window raised flower bed & front-right flower bed hugging wall cleanly
  { minX: -3.66, maxX: -1.78, minZ: 0.0, maxZ: 0.8 },
  { minX: 1.78, maxX: 3.58, minZ: 0.0, maxZ: 0.56 },
  // Solid outer boundary blocks (split around left-lawn wood-fire stove patio x: -13.15..-10.55, z: 4.92..5.58)
  { minX: -28, maxX: -9.62, minZ: -28, maxZ: 4.92 },
  { minX: -28, maxX: -13.15, minZ: 4.92, maxZ: 5.58 },
  { minX: -10.55, maxX: -9.62, minZ: 4.92, maxZ: 5.58 },
  { minX: 9.62, maxX: 28, minZ: -28, maxZ: 5.58 },
  { minX: -28, maxX: 28, minZ: -28, maxZ: -12.42 },
  // Front-left white picket fence (leaves gate gap x: -1.18 .. +1.18 open!)
  { minX: -9.95, maxX: -1.18, minZ: 5.2, maxZ: 5.66 },
  // Front-right white picket fence
  { minX: 1.18, maxX: 9.95, minZ: 5.2, maxZ: 5.66 },
  // Gate signboard slightly ahead of front-left fence
  { minX: -3.25, maxX: -1.65, minZ: 5.45, maxZ: 5.95 },
  // Mobile Farm Shop Bus parked straight on the right sidewalk bay (clear of front fence & gate)
  { minX: 10.35, maxX: 14.08, minZ: 4.92, maxZ: 6.72 },
  // Vietnamese Wood-Fire Stove on left grass patio right in front of the player
  { minX: -13.05, maxX: -10.65, minZ: 3.35, maxZ: 4.88 },
];

function makeCanvasTexture(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  draw(ctx);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 8);
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function tagYardInteractable(
  obj: THREE.Object3D,
  kind: YardInteractKind,
  title: string,
  subtitle: string
) {
  const meta: YardInteractMeta = { kind, title, subtitle };
  obj.userData.yardInteract = meta;
  obj.traverse((child) => {
    child.userData.yardInteract = meta;
  });
}

export function getYardSurfaceY(x: number, z: number): number {
  // Porch pad in front of door
  if (Math.abs(x) <= 1.1 && z >= 0.0 && z <= 0.96) {
    return 0.045;
  }
  // Stepping stone pavers
  if (Math.abs(x) <= 0.72 && z >= 1.5 && z <= 4.9) {
    return 0.028;
  }
  // Left-lawn wood-fire stove stone patio
  if (x >= -13.2 && x <= -10.5 && z >= 3.3 && z <= 5.55) {
    return 0.026;
  }
  // Sidewalk
  if (z >= 5.5 && z <= 7.7) {
    return 0.03;
  }
  // Asphalt road
  if (z > 7.7 && z <= 14.13) {
    return -0.004;
  }
  // Front meadow beyond road up to mountain foot
  if (z > 14.13) {
    return -0.016;
  }
  return 0.004;
}

export function buildMySimsYardScene(
  maxAnisotropy: number,
  enableShadows: boolean
): YardSceneHandle {
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const portalMarkers: THREE.Mesh[] = [];

  const disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
    textures: THREE.Texture[];
    callbacks: Array<() => void>;
  } = {
    geometries: [],
    materials: [],
    textures: [],
    callbacks: [],
  };

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    if (m instanceof THREE.MeshStandardMaterial && m.envMapIntensity === 1) {
      m.envMapIntensity = 0.16;
    }
    disposables.materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.textures.push(t);
    return t;
  };

  // ==================== AVA-HARMONIZED COZY COTTAGE PALETTE ====================
  const woodOakMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#D6995C', roughness: 0.72 })
  );
  const trimOakMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#BF7E43', roughness: 0.70 })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#7A4E2A', roughness: 0.76 })
  );
  const creamTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFF8EB', roughness: 0.68 })
  );
  const fenceIvoryMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FAF6EC', roughness: 0.72 })
  );
  const stonePadMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#DDD4C2', roughness: 0.86 })
  );
  const curbMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#C7BEAC', roughness: 0.84 })
  );
  const foliageMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#4B9638', roughness: 0.82 })
  );
  const flowerPinkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F07FA8', roughness: 0.62 })
  );
  const flowerYellowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F7D859', roughness: 0.62 })
  );
  const flowerCoralMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F07449', roughness: 0.62 })
  );
  const flowerLavenderMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#B78BE6', roughness: 0.62 })
  );
  const potMaterials = [
    trackMat(new THREE.MeshStandardMaterial({ color: '#C8754F', roughness: 0.72 })),
  ];
  const soilMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#5A3A24', roughness: 0.94 })
  );
  const lanternGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF6D4',
      emissive: '#FBBF24',
      emissiveIntensity: 0.95,
      roughness: 0.30,
    })
  );

  // Portal marker & glowing ring
  const portalMarkerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FDE047',
      emissive: '#F59E0B',
      emissiveIntensity: 0.85,
      roughness: 0.25,
    })
  );
  const glowRingMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#FEF08A',
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );

  const markerGeo = trackGeo(new THREE.ConeGeometry(0.24, 0.42, 4));
  markerGeo.rotateX(Math.PI);
  const markerRingGeo = trackGeo(new THREE.CircleGeometry(0.36, 20));
  markerRingGeo.rotateX(-Math.PI / 2);

  const addPortalMarker = (x: number, baseY: number, z: number) => {
    const m = new THREE.Mesh(markerGeo, portalMarkerMat);
    m.position.set(x, baseY + 0.62, z);
    m.userData.baseY = baseY + 0.62;
    const ring = new THREE.Mesh(markerRingGeo, glowRingMat);
    ring.position.set(x, baseY + 0.025, z);
    group.add(m, ring);
    portalMarkers.push(m);
    return { marker: m, ring };
  };

  // ==================== SKY BACKDROP (CRISP SUNNY BLUE MATCHING REFERENCE) ====================
  const skyTex = trackTex(
    makeCanvasTexture(
      1024,
      512,
      (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0, '#4FA8E8');
        grad.addColorStop(0.5, '#85CAF2');
        grad.addColorStop(0.84, '#BEE6FA');
        grad.addColorStop(1, '#DCF2FC');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 1024, 512);

        ctx.fillStyle = 'rgba(255, 253, 245, 0.62)';
        for (let i = 0; i < 16; i++) {
          const cx = (i * 137 + 40) % 1024;
          const cy = 512 * 0.45 + ((i * 53) % 110);
          const rw = 58 + (i % 4) * 26;
          const rh = 20 + (i % 3) * 10;
          ctx.beginPath();
          ctx.ellipse(cx, cy, rw, rh, 0, 0, Math.PI * 2);
          ctx.ellipse(cx - rw * 0.4, cy + 6, rw * 0.55, rh * 0.8, 0, 0, Math.PI * 2);
          ctx.ellipse(cx + rw * 0.4, cy + 6, rw * 0.55, rh * 0.8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      maxAnisotropy
    )
  );
  skyTex.wrapS = THREE.RepeatWrapping;

  const skyGeo = trackGeo(new THREE.SphereGeometry(56, 32, 18));
  const skyMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      fog: false,
    })
  );
  group.add(new THREE.Mesh(skyGeo, skyMat));

  // ==================== MEADOW GRASS (VIBRANT CRISP SUNNY GREEN) ====================
  const grassTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx) => {
        ctx.fillStyle = '#5DBE3B';
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 72; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#6ECC47' : '#4CA62D';
          ctx.globalAlpha = 0.56;
          const cx = (i * 97) % 512;
          const cy = (i * 151) % 512;
          ctx.beginPath();
          ctx.arc(cx, cy, 20 + (i % 4) * 8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
        for (let i = 0; i < 180; i++) {
          const x = (i * 97 + 11) % 512;
          const y = (i * 149 + 29) % 512;
          ctx.fillStyle = i % 5 === 0 ? '#8BE05F' : '#419127';
          ctx.fillRect(x, y, 3, 6);
        }
      },
      maxAnisotropy,
      10,
      10
    )
  );

  const grassMat = trackMat(
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94 })
  );
  const meadowGeo = trackGeo(new THREE.CircleGeometry(46, 48));
  meadowGeo.rotateX(-Math.PI / 2);
  const outdoorMeadow = new THREE.Mesh(meadowGeo, grassMat);
  outdoorMeadow.position.y = -0.02;
  outdoorMeadow.receiveShadow = enableShadows;
  group.add(outdoorMeadow);

  // ==================== SIDEWALK, CURB & ROAD ====================
  const sidewalkTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx) => {
        ctx.fillStyle = '#DBD2BF';
        ctx.fillRect(0, 0, 512, 512);
        const step = 128;
        for (let y = 0; y < 512; y += step) {
          for (let x = 0; x < 512; x += step) {
            ctx.fillStyle = ((x + y) / step) % 2 === 0 ? '#E4DCCB' : '#D5CCB8';
            ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
            ctx.strokeStyle = '#B5AA94';
            ctx.lineWidth = 4;
            ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
          }
        }
      },
      maxAnisotropy,
      12,
      1.2
    )
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85 })
  );
  const sidewalkMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(96, 0.06, 2.2)),
    sidewalkMat
  );
  sidewalkMesh.position.set(0, 0.0, 6.6);
  sidewalkMesh.receiveShadow = enableShadows;
  group.add(sidewalkMesh);

  const curbMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(96, 0.09, 0.22)),
    curbMat
  );
  curbMesh.position.set(0, 0.025, 7.82);
  curbMesh.receiveShadow = enableShadows;
  group.add(curbMesh);

  const roadTex = trackTex(
    makeCanvasTexture(
      1024,
      512,
      (ctx) => {
        ctx.fillStyle = '#444C58';
        ctx.fillRect(0, 0, 1024, 512);
        for (let i = 0; i < 600; i++) {
          const x = (i * 199 + 13) % 1024;
          const y = (i * 131 + 27) % 512;
          ctx.fillStyle =
            i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.07)';
          ctx.fillRect(x, y, 4, 4);
        }
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(0, 0, 1024, 18);
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.fillRect(0, 512 - 18, 1024, 18);
        ctx.fillStyle = '#FAF6EC';
        for (let x = 36; x < 1024; x += 170) {
          ctx.fillRect(x, 512 * 0.48, 92, 16);
        }
      },
      maxAnisotropy,
      6.5,
      1
    )
  );
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })
  );
  const roadGeo = trackGeo(new THREE.PlaneGeometry(104, 6.2));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(0, -0.004, 11.03);
  roadMesh.receiveShadow = enableShadows;
  group.add(roadMesh);

  // Opposite concrete road curb edging the decorable front open meadow
  const oppCurbMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(104, 0.08, 0.22)),
    curbMat
  );
  oppCurbMesh.position.set(0, 0.02, 14.24);
  oppCurbMesh.receiveShadow = enableShadows;
  group.add(oppCurbMesh);

  // ==================== SWAPPABLE FENCE, ARCHWAY GATE & ESTATE SIGNBOARD ====================
  const fenceGroup = new THREE.Group();
  const gateGroup = new THREE.Group();
  const signGroup = new THREE.Group();
  signGroup.position.set(-2.45, 0, 5.64);
  group.add(fenceGroup, gateGroup, signGroup);
  interactables.push(signGroup);

  // Shared exterior customization materials
  const extIronMat = trackMat(new THREE.MeshStandardMaterial({ color: '#283038', metalness: 0.72, roughness: 0.34 }));
  const extGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F3CB52', metalness: 0.84, roughness: 0.2 }));
  const extRoseGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E8A89C', metalness: 0.72, roughness: 0.28 }));
  const extOakMat = trackMat(new THREE.MeshStandardMaterial({ color: '#C58A4E', roughness: 0.7 }));
  const extOakDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8C5B30', roughness: 0.76 }));
  const extCopperMat = trackMat(new THREE.MeshStandardMaterial({ color: '#C87852', metalness: 0.65, roughness: 0.32 }));
  const extStoneLightMat = trackMat(new THREE.MeshStandardMaterial({ color: '#EFEAE0', roughness: 0.84 }));
  const extMarbleMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FAF8F3', roughness: 0.24, metalness: 0.06 }));
  const extEmeraldMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1F4A3E', roughness: 0.32, metalness: 0.2 }));
  const extSakuraMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FAD0DC', roughness: 0.56 }));
  const extSakuraDeepMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E8769C', roughness: 0.52 }));
  const extVermilionMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DC5B46', roughness: 0.52 }));
  const extCreamWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFF8EC', roughness: 0.58 }));
  const extLeafExtMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3F9A49', roughness: 0.74 }));
  const extLeafDarkExtMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2B7238', roughness: 0.8 }));
  const extMossTex = trackTex(
    makeCanvasTexture(
      256,
      128,
      (ctx) => {
        ctx.fillStyle = '#B8B0A2';
        ctx.fillRect(0, 0, 256, 128);
        for (let r = 0; r < 3; r++) {
          const y = r * 42;
          const off = (r % 2) * 32;
          for (let c = -1; c < 6; c++) {
            const cols = ['#C9C2B4', '#AEA597', '#D6D0C4', '#9D9587'];
            ctx.fillStyle = cols[(r * 2 + c + 6) % cols.length];
            ctx.beginPath();
            ctx.roundRect(c * 64 + off + 3, y + 3, 58, 36, 9);
            ctx.fill();
          }
        }
        for (let m = 0; m < 18; m++) {
          ctx.fillStyle = 'rgba(72, 134, 62, 0.35)';
          ctx.beginPath();
          ctx.arc((m * 47) % 256, (m * 31) % 128, 6 + (m % 3) * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      maxAnisotropy,
      2,
      1
    )
  );
  const extStoneWallMat = trackMat(new THREE.MeshStandardMaterial({ map: extMossTex, roughness: 0.88 }));
  const extSignGlowMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFF8D8', emissive: '#FBBF24', emissiveIntensity: 0.9, roughness: 0.2 })
  );

  // Reusable delicate airy 5-petal blossom cluster (for fences, arches & signboards)
  const extPetalGeo = trackGeo(new THREE.SphereGeometry(0.025, 8, 5));
  const extCenterGeo = trackGeo(new THREE.SphereGeometry(0.011, 6, 5));
  const extTinyLeafGeo = trackGeo(new THREE.SphereGeometry(0.022, 6, 4));
  extTinyLeafGeo.scale(0.55, 0.22, 1.45);
  extTinyLeafGeo.translate(0, 0, 0.02);
  const makeExtBlossom = (mat: THREE.Material, scale = 1.0, withLeaves = false) => {
    const bg = new THREE.Group();
    bg.scale.setScalar(scale);
    if (withLeaves) {
      for (const side of [-1, 1]) {
        const lv = new THREE.Mesh(extTinyLeafGeo, extLeafExtMat);
        lv.rotation.y = side * 2.15;
        lv.rotation.x = 0.2;
        lv.position.set(0, -0.008, 0);
        bg.add(lv);
      }
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = new THREE.Mesh(extPetalGeo, mat);
      p.scale.set(0.68, 0.14, 1.12);
      p.position.set(Math.cos(a) * 0.022, 0.003, Math.sin(a) * 0.022);
      p.rotation.y = -a + Math.PI * 0.5;
      p.rotation.z = 0.22;
      bg.add(p);
    }
    const c = new THREE.Mesh(extCenterGeo, extGoldMat);
    c.scale.set(0.9, 0.65, 0.9);
    c.position.y = 0.006;
    bg.add(c);
    return bg;
  };

  // Signboard high-res dynamic textures for all 4 styles (centered player name)
  let activeSignName = 'AVA';
  const sanitizeSignName = (raw: string): string =>
    (raw || '').replace(/[^\p{L}\p{N}]/gu, '').slice(0, 10) || 'AVA';

  const drawCenteredSignName = (
    ctx: CanvasRenderingContext2D,
    text: string,
    centerX: number,
    centerY: number,
    maxWidth: number,
    startSize: number,
    color: string
  ) => {
    let fontSize = startSize;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    while (fontSize > 28) {
      ctx.font = `800 ${fontSize}px "Nunito", "Plus Jakarta Sans", sans-serif`;
      if (ctx.measureText(text).width <= maxWidth) break;
      fontSize -= 2;
    }
    ctx.fillText(text, centerX, centerY);
  };

  const paintSignCanvas = (
    ctx: CanvasRenderingContext2D,
    style: SignStyleId,
    rawName: string
  ) => {
    const label = sanitizeSignName(rawName);
    ctx.clearRect(0, 0, 512, 256);
    if (style === 'wood-classic') {
      ctx.fillStyle = '#FAF2DE';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#9E6E42';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, 492, 236);
      ctx.strokeStyle = '#D5A76B';
      ctx.lineWidth = 4;
      ctx.strokeRect(24, 24, 464, 208);
      drawCenteredSignName(ctx, label, 256, 128, 410, 68, '#3B2816');
    } else if (style === 'vintage-enamel') {
      ctx.fillStyle = '#3C8C75';
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#F3CB52';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(14, 14, 484, 228, 36);
      ctx.stroke();
      ctx.fillStyle = '#FFF9EC';
      ctx.beginPath();
      ctx.roundRect(28, 28, 456, 200, 26);
      ctx.fill();
      ctx.strokeStyle = '#4FA58B';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(38, 38, 436, 180, 20);
      ctx.stroke();
      ctx.fillStyle = '#F07DA8';
      ctx.beginPath();
      ctx.arc(256, 68, 12, 0, Math.PI * 2);
      ctx.fill();
      drawCenteredSignName(ctx, label, 256, 138, 390, 64, '#245848');
    } else if (style === 'marble-brass') {
      const g = ctx.createLinearGradient(0, 0, 512, 256);
      g.addColorStop(0, '#183C31');
      g.addColorStop(0.5, '#255647');
      g.addColorStop(1, '#183C31');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#F3CB52';
      ctx.lineWidth = 12;
      ctx.strokeRect(12, 12, 488, 232);
      ctx.lineWidth = 3;
      ctx.strokeRect(28, 28, 456, 200);
      drawCenteredSignName(ctx, label, 256, 128, 404, 68, '#F8DC78');
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#FFF5F8');
      g.addColorStop(1, '#FFE1EA');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 512, 256);
      ctx.strokeStyle = '#DE8CA0';
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.roundRect(12, 12, 488, 232, 30);
      ctx.stroke();
      ctx.strokeStyle = '#F2C18D';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(26, 26, 460, 204, 22);
      ctx.stroke();
      drawCenteredSignName(ctx, label, 256, 128, 404, 68, '#8F3E58');
    }
  };

  const makeSignTex = (style: SignStyleId) =>
    trackTex(
      makeCanvasTexture(
        512,
        256,
        (ctx) => paintSignCanvas(ctx, style, activeSignName),
        maxAnisotropy
      )
    );

  const extSignTextures: Record<SignStyleId, THREE.CanvasTexture> = {
    'wood-classic': makeSignTex('wood-classic'),
    'vintage-enamel': makeSignTex('vintage-enamel'),
    'marble-brass': makeSignTex('marble-brass'),
    'sakura-crest': makeSignTex('sakura-crest'),
  };

  const extSignMats: Record<SignStyleId, THREE.MeshStandardMaterial> = {
    'wood-classic': trackMat(new THREE.MeshStandardMaterial({ map: extSignTextures['wood-classic'], roughness: 0.85 })),
    'vintage-enamel': trackMat(new THREE.MeshStandardMaterial({ map: extSignTextures['vintage-enamel'], roughness: 0.28, metalness: 0.08 })),
    'marble-brass': trackMat(new THREE.MeshStandardMaterial({ map: extSignTextures['marble-brass'], roughness: 0.3, metalness: 0.35 })),
    'sakura-crest': trackMat(new THREE.MeshStandardMaterial({ map: extSignTextures['sakura-crest'], roughness: 0.42 })),
  };

  // Helper: gap half-width on front fence so NO fence rail/post/picket EVER clips a gate pillar!
  const getFrontGateGapHalf = (gate: GateStyleId): number => {
    if (gate === 'royal-wrought') return 1.56;
    if (gate === 'torii-sakura') return 1.4;
    return 1.3;
  };
  const buildFenceSpans = (gapHalf: number): [number, number, number, number][] => {
    const frontLen = Math.max(1.0, 9.8 - gapHalf);
    const frontCx = gapHalf + frontLen * 0.5;
    return [
      [-frontCx, 5.45, frontLen, 0],
      [frontCx, 5.45, frontLen, 0],
      [-9.8, -3.575, 18.05, Math.PI * 0.5],
      [9.8, -3.575, 18.05, Math.PI * 0.5],
      [0, -12.6, 19.6, 0],
    ];
  };
  // Note: NO fence posts at ±1.18 — the gate columns themselves serve as clean sturdy opening pillars!
  const fencePostCoords: [number, number][] = [
    [-9.8, 5.45],
    [-5.55, 5.45],
    [5.55, 5.45],
    [9.8, 5.45],
    [-9.8, -3.58],
    [9.8, -3.58],
    [-9.8, -12.6],
    [0, -12.6],
    [9.8, -12.6],
  ];

  // Classic picket geometry (reused)
  const picketShape = new THREE.Shape();
  picketShape.moveTo(-0.085, 0);
  picketShape.lineTo(0.085, 0);
  picketShape.lineTo(0.085, 0.52);
  picketShape.lineTo(0, 0.66);
  picketShape.lineTo(-0.085, 0.52);
  picketShape.closePath();
  const picketGeo = trackGeo(new THREE.ExtrudeGeometry(picketShape, { depth: 0.045, bevelEnabled: false }));
  picketGeo.translate(0, 0, -0.0225);
  const classicPostGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.78, 0.16));
  const classicPostCapGeo = trackGeo(new THREE.ConeGeometry(0.125, 0.12, 4));
  classicPostCapGeo.rotateY(Math.PI * 0.25);
  const spearGeo = trackGeo(new THREE.ConeGeometry(0.04, 0.14, 4));
  const ironBarGeo = trackGeo(new THREE.CylinderGeometry(0.017, 0.017, 0.68, 6));

  let activeFenceStyle: FenceStyleId | null = null;
  let activeFenceGap = -1;
  let activeGateStyle: GateStyleId | null = null;
  let activeSignStyle: SignStyleId | null = null;

  const rebuildFence = (style: FenceStyleId, gateStyle: GateStyleId) => {
    const gapHalf = getFrontGateGapHalf(gateStyle);
    if (style === activeFenceStyle && gapHalf === activeFenceGap) return;
    activeFenceStyle = style;
    activeFenceGap = gapHalf;
    fenceGroup.clear();
    const fenceSpans = buildFenceSpans(gapHalf);
    const barStart = gapHalf + 0.16;

    if (style === 'classic-white') {
      const positions: { x: number; z: number; rotY: number }[] = [];
      for (let x = -9.62; x <= -barStart; x += 0.34) positions.push({ x, z: 5.45, rotY: 0 });
      for (let x = barStart; x <= 9.62; x += 0.34) positions.push({ x, z: 5.45, rotY: 0 });
      for (let z = -12.42; z <= 5.25; z += 0.34) {
        positions.push({ x: -9.8, z, rotY: Math.PI * 0.5 });
        positions.push({ x: 9.8, z, rotY: Math.PI * 0.5 });
      }
      for (let x = -9.62; x <= 9.62; x += 0.34) positions.push({ x, z: -12.6, rotY: 0 });
      const inst = new THREE.InstancedMesh(picketGeo, fenceIvoryMat, positions.length);
      inst.castShadow = enableShadows;
      inst.receiveShadow = enableShadows;
      const dmy = new THREE.Object3D();
      positions.forEach((p, idx) => {
        dmy.position.set(p.x, 0, p.z);
        dmy.rotation.set(0, p.rotY, 0);
        dmy.scale.setScalar(1);
        dmy.updateMatrix();
        inst.setMatrixAt(idx, dmy.matrix);
      });
      inst.instanceMatrix.needsUpdate = true;
      fenceGroup.add(inst);
      for (const [rx, rz, len, rotY] of fenceSpans) {
        const rGeo = trackGeo(new THREE.BoxGeometry(len, 0.072, 0.036));
        for (const ry of [0.18, 0.44]) {
          const rail = new THREE.Mesh(rGeo, fenceIvoryMat);
          rail.position.set(rx, ry, rz - (rotY === 0 ? 0.045 : 0));
          rail.rotation.y = rotY;
          fenceGroup.add(rail);
        }
      }
      for (const [px, pz] of fencePostCoords) {
        const post = new THREE.Mesh(classicPostGeo, fenceIvoryMat);
        post.position.set(px, 0.39, pz);
        post.castShadow = enableShadows;
        const cap = new THREE.Mesh(classicPostCapGeo, fenceIvoryMat);
        cap.position.set(px, 0.842, pz);
        fenceGroup.add(post, cap);
      }
      return;
    }

    if (style === 'royal-iron') {
      const barPositions: { x: number; z: number }[] = [];
      for (let x = -9.55; x <= -barStart; x += 0.28) barPositions.push({ x, z: 5.45 });
      for (let x = barStart; x <= 9.55; x += 0.28) barPositions.push({ x, z: 5.45 });
      for (let z = -12.35; z <= 5.2; z += 0.28) {
        barPositions.push({ x: -9.8, z });
        barPositions.push({ x: 9.8, z });
      }
      for (let x = -9.55; x <= 9.55; x += 0.28) barPositions.push({ x, z: -12.6 });

      const barInst = new THREE.InstancedMesh(ironBarGeo, extIronMat, barPositions.length);
      const tipInst = new THREE.InstancedMesh(spearGeo, extGoldMat, barPositions.length);
      barInst.castShadow = enableShadows;
      const dmy = new THREE.Object3D();
      barPositions.forEach((p, idx) => {
        dmy.position.set(p.x, 0.58, p.z);
        dmy.rotation.set(0, 0, 0);
        dmy.updateMatrix();
        barInst.setMatrixAt(idx, dmy.matrix);
        dmy.position.set(p.x, 0.96, p.z);
        dmy.updateMatrix();
        tipInst.setMatrixAt(idx, dmy.matrix);
      });
      barInst.instanceMatrix.needsUpdate = true;
      tipInst.instanceMatrix.needsUpdate = true;
      fenceGroup.add(barInst, tipInst);

      for (const [rx, rz, len, rotY] of fenceSpans) {
        const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.26, 0.2)), extStoneLightMat);
        wall.position.set(rx, 0.13, rz);
        wall.rotation.y = rotY;
        wall.receiveShadow = enableShadows;
        const coping = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len + 0.02, 0.05, 0.24)), extMarbleMat);
        coping.position.set(rx, 0.28, rz);
        coping.rotation.y = rotY;
        const rBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.036, 0.042)), extIronMat);
        rBot.position.set(rx, 0.42, rz);
        rBot.rotation.y = rotY;
        const rTop = rBot.clone();
        rTop.position.y = 0.84;
        fenceGroup.add(wall, coping, rBot, rTop);
      }
      for (const [px, pz] of fencePostCoords) {
        const pier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 1.04, 0.32)), extStoneLightMat);
        pier.position.set(px, 0.52, pz);
        pier.castShadow = enableShadows;
        const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.075, 0.38)), extMarbleMat);
        cap.position.set(px, 1.06, pz);
        const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.06, 10)), extGoldMat);
        collar.position.set(px, 1.12, pz);
        const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.11, 12, 10)), extSignGlowMat);
        globe.position.set(px, 1.24, pz);
        fenceGroup.add(pier, cap, collar, globe);
      }
      return;
    }

    if (style === 'cottage-stone') {
      const hedgeBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4E9D4D', roughness: 0.88 }));
      const hedgeCrownMat = trackMat(new THREE.MeshStandardMaterial({ color: '#64B55C', roughness: 0.85 }));
      const hedgePillarMat = trackMat(new THREE.MeshStandardMaterial({ color: '#438D44', roughness: 0.88 }));
      const curbMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E2DCCE', roughness: 0.84 }));
      for (const [rx, rz, len, rotY] of fenceSpans) {
        const spanLen = Math.max(0.5, len - 0.24);
        const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanLen, 0.14, 0.28)), curbMat);
        curb.position.set(rx, 0.07, rz);
        curb.rotation.y = rotY;
        curb.receiveShadow = enableShadows;

        const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanLen, 0.56, 0.34)), hedgeBodyMat);
        wall.position.set(rx, 0.42, rz);
        wall.rotation.y = rotY;
        wall.castShadow = enableShadows;
        wall.receiveShadow = enableShadows;

        const crestGeo = trackGeo(new THREE.CylinderGeometry(0.17, 0.17, spanLen, 12));
        crestGeo.rotateZ(Math.PI * 0.5);
        const crest = new THREE.Mesh(crestGeo, hedgeCrownMat);
        crest.position.set(rx, 0.7, rz);
        crest.rotation.y = rotY;
        crest.scale.set(1, 0.72, 1);
        crest.castShadow = enableShadows;
        fenceGroup.add(curb, wall, crest);
      }
      for (const [px, pz] of fencePostCoords) {
        const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.24, 0.16, 14)), curbMat);
        base.position.set(px, 0.08, pz);
        base.receiveShadow = enableShadows;
        const pillar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.22, 0.23, 0.74, 14)), hedgePillarMat);
        pillar.position.set(px, 0.53, pz);
        pillar.castShadow = enableShadows;
        pillar.receiveShadow = enableShadows;
        const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.22, 14, 10)), hedgeCrownMat);
        dome.scale.set(1, 0.78, 1);
        dome.position.set(px, 0.9, pz);
        dome.castShadow = enableShadows;
        fenceGroup.add(base, pillar, dome);
      }
      return;
    }

    // 'sakura-garden': blush-cream lattice fence + rose-gold lotus finials + delicate sakura accents
    for (const [rx, rz, len, rotY] of fenceSpans) {
      const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.22, 0.18)), extCreamWoodMat);
      curb.position.set(rx, 0.11, rz);
      curb.rotation.y = rotY;
      const pinkBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.06, 0.2)), extSakuraMat);
      pinkBand.position.set(rx, 0.24, rz);
      pinkBand.rotation.y = rotY;
      const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.075, 0.09)), extCreamWoodMat);
      topRail.position.set(rx, 0.84, rz);
      topRail.rotation.y = rotY;
      const midRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(len, 0.045, 0.065)), extSakuraMat);
      midRail.position.set(rx, 0.52, rz);
      midRail.rotation.y = rotY;
      fenceGroup.add(curb, pinkBand, topRail, midRail);

      const cnt = Math.floor(len / 0.44);
      const bGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.58, 0.04));
      for (let i = 1; i < cnt; i++) {
        const off = -len * 0.5 + (i / cnt) * len;
        const bx = rotY === 0 ? rx + off : rx;
        const bz = rotY === 0 ? rz : rz + off;
        const bal = new THREE.Mesh(bGeo, i % 2 === 0 ? extCreamWoodMat : extSakuraMat);
        bal.position.set(bx, 0.54, bz);
        bal.rotation.y = rotY;
        fenceGroup.add(bal);
        if (i % 3 === 0) {
          const fl = makeExtBlossom(i % 6 === 0 ? extSakuraDeepMat : extSakuraMat, 0.88, true);
          fl.position.set(bx, 0.89, bz + (rotY === 0 ? 0.045 : 0));
          fl.rotation.x = 0.52;
          fenceGroup.add(fl);
        }
      }
    }
    for (const [px, pz] of fencePostCoords) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.92, 0.22)), extCreamWoodMat);
      post.position.set(px, 0.46, pz);
      post.castShadow = enableShadows;
      const trim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.27, 0.06, 0.27)), extSakuraMat);
      trim.position.set(px, 0.92, pz);
      const fin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), extRoseGoldMat);
      fin.scale.set(0.9, 1.25, 0.9);
      fin.position.set(px, 1.04, pz);
      fenceGroup.add(post, trim, fin);
    }
  };

  const rebuildGate = (style: GateStyleId) => {
    if (style === activeGateStyle) return;
    activeGateStyle = style;
    gateGroup.clear();
    const darkIronMat = trackMat(new THREE.MeshStandardMaterial({ color: '#24292E', roughness: 0.42, metalness: 0.68 }));
    const darkSlateMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2E3339', roughness: 0.72, metalness: 0.15 }));
    const barkBranchMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4E3426', roughness: 0.9 }));
    const paperGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FFF6DE',
        emissive: '#FFBE5C',
        emissiveIntensity: 0.88,
        roughness: 0.55,
      })
    );

    if (style === 'classic-picket') {
      // Wide open white timber estate archway with stepped plinths & clean double arch (NO gate doors!)
      for (const sx of [-1.24, 1.24]) {
        const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.18, 0.28)), extStoneLightMat);
        plinth.position.set(sx, 0.09, 5.45);
        const plinthCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.04, 0.24)), extMarbleMat);
        plinthCap.position.set(sx, 0.2, 5.45);
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 1.96, 0.16)), fenceIvoryMat);
        post.position.set(sx, 1.2, 5.45);
        post.castShadow = enableShadows;
        const cap1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.045, 0.21)), fenceIvoryMat);
        cap1.position.set(sx, 2.2, 5.45);
        const cap2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.045, 0.24)), fenceIvoryMat);
        cap2.position.set(sx, 2.245, 5.45);
        const fin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.048, 10, 8)), extGoldMat);
        fin.position.set(sx, 2.315, 5.45);
        gateGroup.add(plinth, plinthCap, post, cap1, cap2, fin);
      }
      // Arch springs cleanly from INNER faces of posts (x = ±1.16, y = 2.08), well below finials!
      const archMain = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.16, 0.048, 10, 32, Math.PI)),
        fenceIvoryMat
      );
      archMain.position.set(0, 2.08, 5.45);
      archMain.castShadow = enableShadows;
      const archInner = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(1.02, 0.026, 8, 28, Math.PI)),
        extCreamWoodMat
      );
      archInner.position.set(0, 2.08, 5.45);
      for (let i = 1; i <= 9; i++) {
        const a = (i / 10) * Math.PI;
        const rung = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.013, 0.14, 6)), fenceIvoryMat);
        rung.position.set(Math.cos(a) * 1.09, 2.08 + Math.sin(a) * 1.09, 5.45);
        rung.rotation.z = a - Math.PI * 0.5;
        gateGroup.add(rung);
      }
      // Delicate keystone emblem perched on arch center
      const key = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.08, 0.018, 6, 14)), extGoldMat);
      key.position.set(0, 3.24, 5.45);
      gateGroup.add(archMain, archInner, key);
      return;
    }

    if (style === 'rose-arch') {
      // Romantic English Garden Rose Pergola: crisp white lattice piers, slender olive-bark vines,
      // abundant outward-facing layered multi-petal roses & fanned green foliage bouquets (NO gate doors!)
      const vineStemMat = trackMat(new THREE.MeshStandardMaterial({ color: '#46582D', roughness: 0.88 }));
      const leafBrightMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4D963C', roughness: 0.72 }));
      const leafMidMat = trackMat(new THREE.MeshStandardMaterial({ color: '#33752E', roughness: 0.76 }));
      const leafDeepMat = trackMat(new THREE.MeshStandardMaterial({ color: '#245822', roughness: 0.8 }));
      const roseCrimsonMat = trackMat(new THREE.MeshStandardMaterial({ color: '#C82D58', roughness: 0.52 }));
      const rosePinkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E85D88', roughness: 0.5 }));
      const roseBlushMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F9B0C7', roughness: 0.48 }));
      const rosePeachMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F7AC82', roughness: 0.5 }));
      const roseCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFF4E8', roughness: 0.48 }));
      const rosePalette = [rosePinkMat, roseBlushMat, roseCrimsonMat, roseCreamMat, rosePeachMat];
      const leafMats = [leafBrightMat, leafMidMat, leafDeepMat];

      // Shared geometries for fast instancing-like reuse
      const outerPetalGeo = trackGeo(new THREE.SphereGeometry(0.036, 7, 5));
      outerPetalGeo.scale(1.0, 0.34, 1.32);
      const midPetalGeo = trackGeo(new THREE.SphereGeometry(0.026, 7, 5));
      midPetalGeo.scale(1.0, 0.38, 1.25);
      const innerPetalGeo = trackGeo(new THREE.SphereGeometry(0.017, 6, 5));
      innerPetalGeo.scale(0.85, 0.9, 1.05);
      const stamenGeo = trackGeo(new THREE.SphereGeometry(0.013, 6, 5));
      const calyxGeo = trackGeo(new THREE.CylinderGeometry(0.028, 0.012, 0.02, 6));
      const leafBladeGeo = trackGeo(new THREE.SphereGeometry(0.048, 7, 5));
      leafBladeGeo.scale(0.54, 0.16, 1.48);

      // Sculpted multi-layered English garden rose facing +Y in local space (rotate X ~ PI/2 to face +Z)
      const makeArchRose = (petalMat: THREE.Material, sc: number, budOnly = false) => {
        const g = new THREE.Group();
        const calyx = new THREE.Mesh(calyxGeo, leafDeepMat);
        calyx.position.y = -0.014;
        g.add(calyx);
        if (budOnly) {
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2;
            const p = new THREE.Mesh(midPetalGeo, petalMat);
            p.position.set(Math.sin(a) * 0.012, 0.008, Math.cos(a) * 0.012);
            p.rotation.set(-0.92, a, 0);
            g.add(p);
          }
          const core = new THREE.Mesh(innerPetalGeo, petalMat);
          core.position.y = 0.012;
          g.add(core);
        } else {
          // 5 cupped outer petals
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2;
            const p = new THREE.Mesh(outerPetalGeo, petalMat);
            p.position.set(Math.sin(a) * 0.032, 0.002, Math.cos(a) * 0.032);
            p.rotation.set(-0.42, a, 0);
            g.add(p);
          }
          // 4 middle cupped petals rotated between outer ring
          for (let i = 0; i < 4; i++) {
            const a = (i / 4) * Math.PI * 2 + 0.4;
            const p = new THREE.Mesh(midPetalGeo, petalMat);
            p.position.set(Math.sin(a) * 0.02, 0.012, Math.cos(a) * 0.02);
            p.rotation.set(-0.75, a, 0);
            g.add(p);
          }
          // 3 tight spiral center petals + golden heart
          for (let i = 0; i < 3; i++) {
            const a = (i / 3) * Math.PI * 2 + 0.25;
            const p = new THREE.Mesh(innerPetalGeo, petalMat);
            p.position.set(Math.sin(a) * 0.008, 0.019, Math.cos(a) * 0.008);
            p.rotation.set(-0.22, a, 0);
            g.add(p);
          }
          const st = new THREE.Mesh(stamenGeo, extGoldMat);
          st.position.y = 0.022;
          g.add(st);
        }
        g.scale.setScalar(sc);
        return g;
      };

      // Fan of 3 angled green leaves for natural garden foliage around roses
      const addLeafSpray = (x: number, y: number, z: number, baseRotZ: number, sc: number, seed: number) => {
        const g = new THREE.Group();
        const count = seed % 2 === 0 ? 4 : 3;
        for (let i = 0; i < count; i++) {
          const fan = ((i - (count - 1) / 2) * 0.68);
          const lf = new THREE.Mesh(leafBladeGeo, leafMats[(seed + i) % leafMats.length]);
          lf.position.set(Math.sin(fan) * 0.048, Math.cos(fan) * 0.042, (i % 2) * 0.008);
          lf.rotation.set(0.32 + (i % 2) * 0.22, fan * 0.55, -fan * 0.9);
          g.add(lf);
        }
        g.position.set(x, y, z);
        g.rotation.z = baseRotZ;
        g.scale.setScalar(sc);
        gateGroup.add(g);
      };

      // Place a lush bouquet of 1–3 outward-facing roses framed by crisp fanned leaves
      const addRoseCluster = (
        x: number,
        y: number,
        z: number,
        size: 'small' | 'med' | 'hero',
        seed: number,
        faceZ = 1
      ) => {
        const g = new THREE.Group();
        const rotX = faceZ > 0 ? Math.PI * 0.46 : -Math.PI * 0.46;
        if (size === 'small') {
          addLeafSpray(x, y, z - faceZ * 0.014, seed * 1.3, 0.95, seed);
          const r1 = makeArchRose(rosePalette[seed % rosePalette.length], 1.05, false);
          r1.position.set(0, 0, faceZ * 0.012);
          r1.rotation.set(rotX, ((seed % 5) - 2) * 0.14, 0);
          g.add(r1);
        } else if (size === 'med') {
          addLeafSpray(x - 0.04, y + 0.01, z - faceZ * 0.018, 0.55 + seed * 0.4, 1.15, seed);
          addLeafSpray(x + 0.045, y - 0.02, z - faceZ * 0.018, -0.75 + seed * 0.3, 1.05, seed + 1);
          const rMain = makeArchRose(rosePalette[seed % rosePalette.length], 1.24, false);
          rMain.position.set(0, 0.01, faceZ * 0.02);
          rMain.rotation.set(rotX, 0.12, 0);
          const rSide = makeArchRose(rosePalette[(seed + 1) % rosePalette.length], 0.96, false);
          rSide.position.set(seed % 2 === 0 ? 0.072 : -0.072, -0.036, faceZ * 0.008);
          rSide.rotation.set(rotX + 0.1, seed % 2 === 0 ? 0.32 : -0.32, 0);
          const bud = makeArchRose(rosePalette[(seed + 2) % rosePalette.length], 0.85, true);
          bud.position.set(seed % 2 === 0 ? -0.068 : 0.068, 0.056, faceZ * 0.01);
          bud.rotation.set(rotX - 0.18, 0, seed % 2 === 0 ? 0.5 : -0.5);
          g.add(rMain, rSide, bud);
        } else {
          // Hero corner/apex bouquet: 3 full overlapping roses + 2 buds + full leafy bed
          addLeafSpray(x - 0.075, y + 0.04, z - faceZ * 0.024, 0.72, 1.32, seed);
          addLeafSpray(x + 0.08, y + 0.03, z - faceZ * 0.024, -0.68, 1.28, seed + 1);
          addLeafSpray(x, y - 0.06, z - faceZ * 0.024, 2.95, 1.25, seed + 2);
          const r1 = makeArchRose(rosePalette[seed % rosePalette.length], 1.38, false);
          r1.position.set(0, 0.02, faceZ * 0.03);
          r1.rotation.set(rotX, 0, 0);
          const r2 = makeArchRose(rosePalette[(seed + 1) % rosePalette.length], 1.12, false);
          r2.position.set(-0.085, -0.035, faceZ * 0.015);
          r2.rotation.set(rotX + 0.1, -0.36, 0);
          const r3 = makeArchRose(rosePalette[(seed + 3) % rosePalette.length], 1.08, false);
          r3.position.set(0.082, -0.028, faceZ * 0.016);
          r3.rotation.set(rotX + 0.08, 0.34, 0);
          const b1 = makeArchRose(rosePalette[(seed + 4) % rosePalette.length], 0.92, true);
          b1.position.set(-0.055, 0.095, faceZ * 0.014);
          b1.rotation.set(rotX - 0.22, -0.2, 0.48);
          const b2 = makeArchRose(rosePalette[(seed + 2) % rosePalette.length], 0.9, true);
          b2.position.set(0.068, 0.088, faceZ * 0.012);
          b2.rotation.set(rotX - 0.2, 0.25, -0.5);
          g.add(r1, r2, r3, b1, b2);
        }
        g.position.set(x, y, z);
        gateGroup.add(g);
      };

      // Twin white timber trellis piers with diamond latticework & molded capitals
      for (const sx of [-1.26, 1.26]) {
        const sideSign = sx < 0 ? 1 : -1;
        const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.15, 0.42)), extStoneLightMat);
        base.position.set(sx, 0.075, 5.45);
        base.receiveShadow = enableShadows;
        const baseTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.04, 0.38)), extMarbleMat);
        baseTrim.position.set(sx, 0.17, 5.45);

        const pBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 2.02, 0.082)), fenceIvoryMat);
        pBack.position.set(sx, 1.2, 5.31);
        const pFront = pBack.clone();
        pFront.position.z = 5.59;
        pFront.castShadow = enableShadows;

        // Crisp pier capital molding
        const capA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.05, 0.4)), fenceIvoryMat);
        capA.position.set(sx, 2.21, 5.45);
        const capB = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.19, 0.042, 0.43)), extCreamWoodMat);
        capB.position.set(sx, 2.255, 5.45);
        gateGroup.add(base, baseTrim, pBack, pFront, capA, capB);

        // Diamond criss-cross white latticework inside each pier
        for (let r = 0; r < 6; r++) {
          const cy = 0.42 + r * 0.3;
          const diagA = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.02, 0.02, 0.32)), fenceIvoryMat);
          diagA.position.set(sx, cy, 5.45);
          diagA.rotation.x = 0.72;
          const diagB = diagA.clone();
          diagB.rotation.x = -0.72;
          const rung = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.026, 0.28)), extCreamWoodMat);
          rung.position.set(sx, cy + 0.15, 5.45);
          gateGroup.add(diagA, diagB, rung);
        }

        // Delicate slender climbing rose stems weaving organically up front & outer pier face
        const mainStem = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx - sideSign * 0.04, 0.18, 5.61),
          new THREE.Vector3(sx + sideSign * 0.02, 0.65, 5.64),
          new THREE.Vector3(sx - sideSign * 0.045, 1.15, 5.63),
          new THREE.Vector3(sx + sideSign * 0.03, 1.68, 5.65),
          new THREE.Vector3(sx, 2.24, 5.62),
        ]);
        const backStem = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx + sideSign * 0.03, 0.2, 5.29),
          new THREE.Vector3(sx - sideSign * 0.03, 0.85, 5.28),
          new THREE.Vector3(sx + sideSign * 0.03, 1.55, 5.27),
          new THREE.Vector3(sx, 2.22, 5.29),
        ]);
        gateGroup.add(
          new THREE.Mesh(trackGeo(new THREE.TubeGeometry(mainStem, 20, 0.009, 6, false)), vineStemMat),
          new THREE.Mesh(trackGeo(new THREE.TubeGeometry(backStem, 16, 0.008, 6, false)), vineStemMat)
        );

        // Lush visible rose bouquets ascending both piers (front & back so it looks full from all angles!)
        const seedBase = sx < 0 ? 0 : 2;
        addRoseCluster(sx - sideSign * 0.03, 0.56, 5.66, 'med', seedBase + 1, 1);
        addRoseCluster(sx + sideSign * 0.03, 1.04, 5.67, 'small', seedBase + 3, 1);
        addRoseCluster(sx - sideSign * 0.04, 1.48, 5.67, 'med', seedBase + 2, 1);
        addRoseCluster(sx + sideSign * 0.01, 1.94, 5.67, 'small', seedBase + 4, 1);
        // Back face blooms so camera behind gate stays gorgeous too
        addRoseCluster(sx, 0.82, 5.24, 'small', seedBase + 2, -1);
        addRoseCluster(sx, 1.62, 5.24, 'med', seedBase + 4, -1);

        // Delicate trailing shoot draping slightly off upper corner shoulder
        const drape = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sx - sideSign * 0.08, 2.28, 5.65),
          new THREE.Vector3(sx - sideSign * 0.14, 1.98, 5.68),
          new THREE.Vector3(sx - sideSign * 0.16, 1.66, 5.67),
        ]);
        gateGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(drape, 10, 0.006, 5, false)), vineStemMat));
        addLeafSpray(sx - sideSign * 0.14, 1.96, 5.68, sideSign * 2.5, 0.85, seedBase + 5);
        const dBud = makeArchRose(rosePalette[(seedBase + 1) % rosePalette.length], 0.82, true);
        dBud.position.set(sx - sideSign * 0.16, 1.65, 5.69);
        dBud.rotation.set(Math.PI * 0.55, 0, -sideSign * 0.35);
        gateGroup.add(dBud);

        // Forged iron scroll bracket & hanging garden lantern cleanly inside archway
        const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.02, 0.02)), darkIronMat);
        arm.position.set(sx + sideSign * 0.13, 2.04, 5.45);
        const brace = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.065, 0.009, 5, 12, Math.PI * 0.7)), darkIronMat);
        brace.position.set(sx + sideSign * 0.08, 1.97, 5.45);
        brace.rotation.z = sideSign > 0 ? 0.2 : Math.PI * 0.5;
        const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.007, 0.12, 6)), darkIronMat);
        cord.position.set(sx + sideSign * 0.21, 1.97, 5.45);
        const lCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.078, 0.052, 8)), darkIronMat);
        lCap.position.set(sx + sideSign * 0.21, 1.89, 5.45);
        const lBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.042, 0.125, 8)), paperGlowMat);
        lBody.position.set(sx + sideSign * 0.21, 1.805, 5.45);
        const lBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.052, 0.036, 0.026, 8)), darkIronMat);
        lBase.position.set(sx + sideSign * 0.21, 1.735, 5.45);
        gateGroup.add(arm, brace, cord, lCap, lBody, lBase);
      }

      // Crisp double curved pergola arches + slender inner trim rib + evenly spaced overhead slats
      const archBack = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.26, 0.042, 10, 36, Math.PI)), fenceIvoryMat);
      archBack.position.set(0, 2.24, 5.31);
      const archFront = archBack.clone();
      archFront.position.z = 5.59;
      archFront.castShadow = enableShadows;
      const archInnerBack = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.15, 0.018, 6, 30, Math.PI)), extCreamWoodMat);
      archInnerBack.position.set(0, 2.24, 5.34);
      const archInnerFront = archInnerBack.clone();
      archInnerFront.position.z = 5.56;
      gateGroup.add(archBack, archFront, archInnerBack, archInnerFront);

      for (let i = 1; i < 14; i++) {
        const a = (i / 14) * Math.PI;
        const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.028, 0.028, 0.34)), fenceIvoryMat);
        bar.position.set(Math.cos(a) * 1.26, 2.24 + Math.sin(a) * 1.26, 5.45);
        bar.rotation.z = a;
        gateGroup.add(bar);
      }

      // Delicate slender arched vine garlands weaving across front & back crown rims
      const crownPtsF: THREE.Vector3[] = [];
      const crownPtsB: THREE.Vector3[] = [];
      for (let i = 0; i <= 14; i++) {
        const a = (i / 14) * Math.PI;
        crownPtsF.push(
          new THREE.Vector3(Math.cos(a) * 1.29, 2.25 + Math.sin(a) * 1.29, 5.63 + Math.sin(i * 1.3) * 0.022)
        );
        crownPtsB.push(
          new THREE.Vector3(Math.cos(a) * 1.28, 2.25 + Math.sin(a) * 1.28, 5.27 - Math.sin(i * 1.1) * 0.02)
        );
      }
      gateGroup.add(
        new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crownPtsF), 32, 0.009, 6, false)),
          vineStemMat
        ),
        new THREE.Mesh(
          trackGeo(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(crownPtsB), 28, 0.008, 6, false)),
          vineStemMat
        )
      );

      // Abundant blooming roses across the ENTIRE archway crown (hero bouquets on shoulders & apex!)
      const crownBouquets: Array<{ a: number; size: 'small' | 'med' | 'hero'; seed: number; offR: number }> = [
        { a: 0.06, size: 'hero', seed: 0, offR: 0.02 },
        { a: 0.24, size: 'med', seed: 3, offR: 0.04 },
        { a: 0.42, size: 'small', seed: 1, offR: -0.02 },
        { a: 0.62, size: 'hero', seed: 2, offR: 0.03 },
        { a: 0.84, size: 'med', seed: 4, offR: -0.02 },
        { a: 1.08, size: 'small', seed: 0, offR: 0.04 },
        { a: 1.32, size: 'med', seed: 2, offR: 0.01 },
        { a: Math.PI * 0.5, size: 'hero', seed: 1, offR: 0.05 },
        { a: Math.PI - 1.32, size: 'small', seed: 4, offR: 0.02 },
        { a: Math.PI - 1.08, size: 'med', seed: 3, offR: -0.02 },
        { a: Math.PI - 0.84, size: 'small', seed: 1, offR: 0.04 },
        { a: Math.PI - 0.62, size: 'hero', seed: 0, offR: 0.03 },
        { a: Math.PI - 0.42, size: 'small', seed: 2, offR: -0.02 },
        { a: Math.PI - 0.24, size: 'med', seed: 4, offR: 0.04 },
        { a: Math.PI - 0.06, size: 'hero', seed: 3, offR: 0.02 },
      ];
      for (const b of crownBouquets) {
        const r = 1.27 + b.offR;
        const bx = Math.cos(b.a) * r;
        const by = 2.24 + Math.sin(b.a) * r;
        addRoseCluster(bx, by, 5.66, b.size, b.seed, 1);
      }
      // Complementary blooms on the back crown edge so both sides look lush
      for (const [a, s] of [
        [0.18, 1],
        [0.65, 2],
        [1.15, 0],
        [Math.PI * 0.5, 3],
        [Math.PI - 1.15, 4],
        [Math.PI - 0.65, 1],
        [Math.PI - 0.18, 2],
      ]) {
        addRoseCluster(Math.cos(a) * 1.28, 2.24 + Math.sin(a) * 1.28, 5.24, a === Math.PI * 0.5 ? 'med' : 'small', s, -1);
      }
      return;
    }

    if (style === 'royal-wrought') {
      // Majestic European Palace Estate Gate: Limestone Pillars + 4-Sided Coach Lanterns +
      // Ornate Wrought-Iron S-Scroll Filigree Arch + Underside Valance + True Jeweled Gold Royal Crown!
      const velvetCrimsonMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8A1830', roughness: 0.85 }));
      const rubyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DC1B44', roughness: 0.2, metalness: 0.25, emissive: '#580818', emissiveIntensity: 0.35 }));
      const sapphireMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1F56D6', roughness: 0.2, metalness: 0.25, emissive: '#0B2158', emissiveIntensity: 0.35 }));
      const emeraldMat = trackMat(new THREE.MeshStandardMaterial({ color: '#16A362', roughness: 0.2, metalness: 0.25, emissive: '#083E25', emissiveIntensity: 0.35 }));
      const pearlMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFDF5', roughness: 0.22, metalness: 0.1 }));

      for (const sx of [-1.38, 1.38]) {
        const base1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.16, 0.5)), extMarbleMat);
        base1.position.set(sx, 0.08, 5.45);
        base1.receiveShadow = enableShadows;
        const base2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.44, 0.06, 0.44)), extStoneLightMat);
        base2.position.set(sx, 0.19, 5.45);
        const shaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 1.82, 0.38)), extStoneLightMat);
        shaft.position.set(sx, 1.13, 5.45);
        shaft.castShadow = enableShadows;
        shaft.receiveShadow = enableShadows;
        // Inset classical molded trim frames on front & back faces of pillar
        for (const fz of [-0.195, 0.195]) {
          const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 1.28, 0.014)), extMarbleMat);
          frame.position.set(sx, 1.13, 5.45 + fz);
          const inset = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 1.18, 0.016)), extStoneLightMat);
          inset.position.set(sx, 1.13, 5.45 + fz * 1.01);
          const plaqueGold = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.06, 0.012)), extGoldMat);
          plaqueGold.rotation.z = Math.PI * 0.25;
          plaqueGold.position.set(sx, 1.13, 5.45 + fz * 1.08);
          gateGroup.add(frame, inset, plaqueGold);
        }
        // Horizontal decorative necking band & stepped cornice capital
        const band = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.045, 0.42)), extMarbleMat);
        band.position.set(sx, 1.9, 5.45);
        const cap1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.055, 0.46)), extMarbleMat);
        cap1.position.set(sx, 2.065, 5.45);
        const cap2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.07, 0.52)), extMarbleMat);
        cap2.position.set(sx, 2.125, 5.45);
        cap2.castShadow = enableShadows;
        const cap3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.4, 0.036, 0.4)), extStoneLightMat);
        cap3.position.set(sx, 2.178, 5.45);

        // Classic 4-sided coach lantern seated cleanly on top of pillar cap (y = 2.196 .. 2.66)
        const lPed = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.115, 0.09, 8)), darkIronMat);
        lPed.position.set(sx, 2.24, 5.45);
        const lPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 0.025, 0.2)), darkIronMat);
        lPlate.position.set(sx, 2.295, 5.45);
        const lGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.07, 0.2, 4)), paperGlowMat);
        lGlass.rotation.y = Math.PI * 0.25;
        lGlass.position.set(sx, 2.405, 5.45);
        for (const [cx, cz] of [
          [-0.078, -0.078],
          [0.078, -0.078],
          [-0.078, 0.078],
          [0.078, 0.078],
        ]) {
          const rib = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.009, 0.22, 6)), extGoldMat);
          rib.position.set(sx + cx, 2.405, 5.45 + cz);
          gateGroup.add(rib);
        }
        const lRoof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.155, 0.12, 4)), darkIronMat);
        lRoof.rotation.y = Math.PI * 0.25;
        lRoof.position.set(sx, 2.56, 5.45);
        const lTip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.026, 8, 6)), extGoldMat);
        lTip.position.set(sx, 2.635, 5.45);
        gateGroup.add(base1, base2, shaft, band, cap1, cap2, cap3, lPed, lPlate, lGlass, lRoof, lTip);

        // Wall-mount iron bracket flange & ornate side spandrel scroll bracket on INNER face (y <= 1.88, ZERO cap clipping!)
        const sideSign = sx < 0 ? 1 : -1;
        const innerX = sx + sideSign * 0.2;
        const flange = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.042, 0.36, 0.095)), darkIronMat);
        flange.position.set(innerX, 1.79, 5.45);
        const spandrelCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(innerX, 1.62, 5.45),
          new THREE.Vector3(innerX + sideSign * 0.11, 1.66, 5.45),
          new THREE.Vector3(innerX + sideSign * 0.15, 1.79, 5.45),
          new THREE.Vector3(innerX + sideSign * 0.09, 1.88, 5.45),
          new THREE.Vector3(innerX + sideSign * 0.025, 1.98, 5.45),
        ]);
        const spandrelCurl = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.048, 0.009, 6, 14)), extGoldMat);
        spandrelCurl.position.set(innerX + sideSign * 0.068, 1.75, 5.45);
        const spandrelDot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.017, 6, 5)), extGoldMat);
        spandrelDot.position.set(innerX + sideSign * 0.068, 1.75, 5.45);
        gateGroup.add(
          flange,
          new THREE.Mesh(trackGeo(new THREE.TubeGeometry(spandrelCurve, 14, 0.011, 6, false)), darkIronMat),
          spandrelCurl,
          spandrelDot
        );
      }

      // Concentric Palace Wrought-Iron Double Arch + Gilded Inner Trim Rib (x = ±1.18, y = 1.88)
      const ironArchOuter = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.18, 0.036, 10, 40, Math.PI)), darkIronMat);
      ironArchOuter.position.set(0, 1.88, 5.45);
      ironArchOuter.castShadow = enableShadows;
      const goldTrimMid = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(1.14, 0.01, 6, 40, Math.PI)), extGoldMat);
      goldTrimMid.position.set(0, 1.88, 5.45);
      const ironArchInner = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.95, 0.024, 8, 36, Math.PI)), darkIronMat);
      ironArchInner.position.set(0, 1.88, 5.45);
      const goldTrimInner = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.915, 0.01, 6, 36, Math.PI)), extGoldMat);
      goldTrimInner.position.set(0, 1.88, 5.45);
      gateGroup.add(ironArchOuter, goldTrimMid, ironArchInner, goldTrimInner);

      // Ornate wrought-iron S-scroll filigree volutes + gold rosettes + mini spear-leaf motifs filling the band!
      const scrollRingGeo = trackGeo(new THREE.TorusGeometry(0.056, 0.01, 6, 16, Math.PI * 1.48));
      const valanceLoopGeo = trackGeo(new THREE.TorusGeometry(0.044, 0.0085, 6, 12, Math.PI * 1.05));
      for (let i = 1; i <= 15; i++) {
        const a = (i / 16) * Math.PI;
        const rMid = 1.055;
        const cx = Math.cos(a) * rMid;
        const cy = 1.88 + Math.sin(a) * rMid;

        if (i % 2 === 1) {
          // Paired opposing C-scroll iron volutes cradling a gleaming gold rosette
          const g = new THREE.Group();
          const cL = new THREE.Mesh(scrollRingGeo, darkIronMat);
          cL.position.set(-0.044, 0, 0);
          cL.rotation.z = 0.25;
          const cR = new THREE.Mesh(scrollRingGeo, darkIronMat);
          cR.position.set(0.044, 0, 0);
          cR.rotation.z = Math.PI - 0.25;
          const rosette = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 8, 6)), extGoldMat);
          g.add(cL, cR, rosette);
          g.position.set(cx, cy, 5.45);
          g.rotation.z = a - Math.PI * 0.5;
          gateGroup.add(g);
        } else {
          // Gilded fleur-de-lis spear finial bar between inner and outer arch
          const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.009, 0.012, 0.19, 6)), darkIronMat);
          bar.position.set(cx, cy, 5.45);
          bar.rotation.z = a - Math.PI * 0.5;
          const diamond = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.025, 0)), extGoldMat);
          diamond.scale.set(0.75, 1.35, 0.65);
          diamond.position.set(cx, cy, 5.45);
          diamond.rotation.z = a - Math.PI * 0.5;
          gateGroup.add(bar, diamond);
        }

        // Delicate underside iron filigree valance curls & tiny gold teardrop pearls
        if (i >= 2 && i <= 14 && i % 2 === 0) {
          const vx = Math.cos(a) * 0.895;
          const vy = 1.88 + Math.sin(a) * 0.895;
          const loop = new THREE.Mesh(valanceLoopGeo, darkIronMat);
          loop.position.set(vx, vy, 5.45);
          loop.rotation.z = a + Math.PI * 0.48;
          const drop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 6, 5)), extGoldMat);
          drop.position.set(Math.cos(a) * 0.85, 1.88 + Math.sin(a) * 0.85, 5.45);
          gateGroup.add(loop, drop);
        }
      }

      // Outer gilded scrollwork acanthus wings framing the crown cleanly on top of the outer arch
      for (const sd of [-1, 1]) {
        const wingMain = new THREE.CatmullRomCurve3([
          new THREE.Vector3(sd * 0.16, 3.09, 5.45),
          new THREE.Vector3(sd * 0.34, 3.16, 5.45),
          new THREE.Vector3(sd * 0.46, 3.06, 5.45),
          new THREE.Vector3(sd * 0.56, 2.98, 5.45),
        ]);
        const wingCurl = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.068, 0.011, 6, 16, Math.PI * 1.45)), extGoldMat);
        wingCurl.position.set(sd * 0.28, 3.21, 5.45);
        wingCurl.rotation.z = sd > 0 ? -0.55 : Math.PI + 0.55;
        const ironBackScroll = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.01, 6, 14, Math.PI * 1.35)), darkIronMat);
        ironBackScroll.position.set(sd * 0.42, 3.07, 5.45);
        ironBackScroll.rotation.z = sd > 0 ? 0.65 : Math.PI - 0.65;
        const wingPearl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.019, 7, 6)), extGoldMat);
        wingPearl.position.set(sd * 0.33, 3.22, 5.45);
        gateGroup.add(
          new THREE.Mesh(trackGeo(new THREE.TubeGeometry(wingMain, 14, 0.013, 6, false)), extGoldMat),
          wingCurl,
          ironBackScroll,
          wingPearl
        );
      }

      // TRUE SCULPTED ROYAL CROWN perched cleanly on top of the outer arch apex (y = 3.06 .. 3.74)
      const crown = new THREE.Group();
      crown.position.set(0, 3.065, 5.45);

      // Stepped wrought-iron mounting plinth seated flush onto arch outer face
      const plinthBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.042, 0.08)), darkIronMat);
      plinthBar.position.y = 0.02;
      const plinthGold = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.022, 0.092)), extGoldMat);
      plinthGold.position.y = 0.05;
      crown.add(plinthBar, plinthGold);

      // Gleaming flared gold circlet headband + molded rims
      const band = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.185, 0.155, 0.11, 20)), extGoldMat);
      band.position.y = 0.115;
      const rimBot = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.156, 0.014, 8, 22)), extGoldMat);
      rimBot.rotation.x = Math.PI * 0.5;
      rimBot.position.y = 0.064;
      const rimTop = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.186, 0.015, 8, 24)), extGoldMat);
      rimTop.rotation.x = Math.PI * 0.5;
      rimTop.position.y = 0.17;
      // Rich royal crimson velvet cap tucked softly inside the crown
      const velvetCap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.155, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58)), velvetCrimsonMat);
      velvetCap.scale.set(1, 1.08, 0.72);
      velvetCap.position.y = 0.145;
      crown.add(band, rimBot, rimTop, velvetCap);

      // Alternating ruby, sapphire, emerald & pearl jewels studded around front & back of circlet
      const jewelMats = [rubyMat, pearlMat, sapphireMat, pearlMat, emeraldMat, pearlMat];
      const jewelGeo = trackGeo(new THREE.SphereGeometry(0.022, 8, 6));
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const jMat = jewelMats[i % jewelMats.length];
        const bezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.02, 0.005, 5, 10)), extGoldMat);
        bezel.position.set(Math.sin(ang) * 0.172, 0.115, Math.cos(ang) * 0.172);
        bezel.lookAt(Math.sin(ang) * 1.5, 0.115, Math.cos(ang) * 1.5);
        const gem = new THREE.Mesh(jewelGeo, jMat);
        gem.position.set(Math.sin(ang) * 0.178, 0.115, Math.cos(ang) * 0.178);
        if (i % 2 === 1) gem.scale.setScalar(0.76);
        crown.add(bezel, gem);
      }

      // 8 delicate rim fleur-de-lis spikes & pearls rising from the top rim
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const px = Math.sin(ang) * 0.184;
        const pz = Math.cos(ang) * 0.184;
        const spike = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.022, 0.075, 5)), extGoldMat);
        spike.position.set(px, 0.21, pz);
        spike.rotation.z = -Math.sin(ang) * 0.18;
        spike.rotation.x = Math.cos(ang) * 0.18;
        const tipPearl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 6, 5)), pearlMat);
        tipPearl.position.set(px * 1.05, 0.252, pz * 1.05);
        crown.add(spike, tipPearl);
      }

      // 4 graceful curved gilded crown arches (diadem straps) studded with tiny pearls meeting at top collar
      for (const ang of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
        const sx = Math.sin(ang);
        const cz = Math.cos(ang);
        const archPts = [
          new THREE.Vector3(sx * 0.182, 0.17, cz * 0.182),
          new THREE.Vector3(sx * 0.205, 0.30, cz * 0.19),
          new THREE.Vector3(sx * 0.125, 0.425, cz * 0.115),
          new THREE.Vector3(sx * 0.028, 0.465, cz * 0.028),
        ];
        const curve = new THREE.CatmullRomCurve3(archPts);
        crown.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 14, 0.015, 6, false)), extGoldMat));
        for (const t of [0.28, 0.54, 0.78]) {
          const pt = curve.getPoint(t);
          const pBead = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.012, 6, 5)), pearlMat);
          pBead.position.set(pt.x * 1.08, pt.y + 0.012, pt.z * 1.08);
          crown.add(pBead);
        }
      }

      // Royal Globus Cruciger (Orb & Cross) crowning the apex!
      const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.056, 0.032, 12)), extGoldMat);
      collar.position.y = 0.468;
      const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 12, 10)), extGoldMat);
      orb.position.y = 0.532;
      const orbBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.057, 0.0065, 6, 18)), pearlMat);
      orbBand.rotation.x = Math.PI * 0.5;
      orbBand.position.y = 0.532;
      const crossV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.026, 0.13, 0.018)), extGoldMat);
      crossV.position.y = 0.642;
      const crossH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.092, 0.026, 0.018)), extGoldMat);
      crossH.position.y = 0.654;
      const crossGem = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.014, 6, 5)), rubyMat);
      crossGem.position.set(0, 0.654, 0.012);
      crown.add(collar, orb, orbBand, crossV, crossH, crossGem);

      gateGroup.add(crown);
      return;
    }

    // 'torii-sakura': Authentic curved Shinto-Sakura Torii with charcoal tiled kasagi, black-gold plaque, real bracketed cho-chin lanterns & organic 3D sakura bough!
    for (const sx of [-1.28, 1.28]) {
      // Stepped charcoal granite base plinth (kamebara)
      const plinth = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.175, 0.21, 0.24, 8)), darkSlateMat);
      plinth.position.set(sx, 0.12, 5.45);
      plinth.receiveShadow = enableShadows;
      const nemaki = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.118, 0.132, 0.34, 14)), darkSlateMat);
      nemaki.position.set(sx, 0.41, 5.45);
      // Smooth tapered vermilion lacquered pillar
      const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.092, 0.112, 2.34, 16)), extVermilionMat);
      col.position.set(sx, 1.72, 5.45);
      col.castShadow = enableShadows;
      const daiwa = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.114, 0.114, 0.075, 16)), darkSlateMat);
      daiwa.position.set(sx, 2.74, 5.45);
      const daiwaGold = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.104, 0.012, 6, 18)), extGoldMat);
      daiwaGold.rotation.x = Math.PI * 0.5;
      daiwaGold.position.set(sx, 2.695, 5.45);
      gateGroup.add(plinth, nemaki, col, daiwa, daiwaGold);

      // Authentic Hanging Cho-chin Paper Lantern attached via forged iron wall bracket!
      const sideSign = sx < 0 ? 1 : -1;
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.028, 0.028)), darkIronMat);
      arm.position.set(sx + sideSign * 0.21, 2.15, 5.45);
      const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.02, 0.02)), darkIronMat);
      brace.position.set(sx + sideSign * 0.14, 2.09, 5.45);
      brace.rotation.z = sideSign * 0.68;
      const cord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6)), darkIronMat);
      cord.position.set(sx + sideSign * 0.32, 2.08, 5.45);
      const lTopCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.076, 0.032, 12)), darkIronMat);
      lTopCap.position.set(sx + sideSign * 0.32, 2.01, 5.45);
      const lBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.115, 14, 12)), paperGlowMat);
      lBody.scale.set(0.84, 1.38, 0.84);
      lBody.position.set(sx + sideSign * 0.32, 1.845, 5.45);
      for (const ry of [1.76, 1.82, 1.88, 1.94]) {
        const rib = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.095 - Math.abs(ry - 1.85) * 0.14, 0.0045, 5, 16)), darkIronMat);
        rib.rotation.x = Math.PI * 0.5;
        rib.position.set(sx + sideSign * 0.32, ry, 5.45);
        gateGroup.add(rib);
      }
      const lBotCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.072, 0.056, 0.032, 12)), darkIronMat);
      lBotCap.position.set(sx + sideSign * 0.32, 1.68, 5.45);
      const tassel = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.022, 0.12, 8)), extVermilionMat);
      tassel.position.set(sx + sideSign * 0.32, 1.605, 5.45);
      gateGroup.add(arm, brace, cord, lTopCap, lBody, lBotCap, tassel);
    }

    // Lower tie-beam (nuki) with neat black end-wedges (kusabi)
    const nuki = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.26, 0.135, 0.13)), extVermilionMat);
    nuki.position.set(0, 2.34, 5.45);
    nuki.castShadow = enableShadows;
    gateGroup.add(nuki);
    for (const sx of [-1.28, 1.28]) {
      const kusabi = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.055, 0.155)), darkSlateMat);
      kusabi.position.set(sx, 2.34, 5.45);
      gateGroup.add(kusabi);
    }

    // Center framed black-and-gold tablet (gakuzuka) connecting nuki cleanly up to curved lintel
    const tabletFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.5, 0.1)), extGoldMat);
    tabletFrame.position.set(0, 2.6, 5.45);
    const tabletCore = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.35, 0.43, 0.112)), darkSlateMat);
    tabletCore.position.set(0, 2.6, 5.45);
    const tabletCrest = makeExtBlossom(extSakuraMat, 1.35, false);
    tabletCrest.rotation.x = Math.PI * 0.5;
    tabletCrest.position.set(0, 2.6, 5.512);
    gateGroup.add(tabletFrame, tabletCore, tabletCrest);

    // Authentic upward-swept curved double lintel: vermilion shimaki + wide charcoal kasagi cap!
    const shimakiShape = new THREE.Shape();
    shimakiShape.moveTo(-1.74, 0.08);
    shimakiShape.quadraticCurveTo(0, -0.09, 1.74, 0.08);
    shimakiShape.lineTo(1.78, 0.2);
    shimakiShape.quadraticCurveTo(0, 0.04, -1.78, 0.2);
    shimakiShape.closePath();
    const shimakiGeo = trackGeo(new THREE.ExtrudeGeometry(shimakiShape, { depth: 0.28, bevelEnabled: false, curveSegments: 24 }));
    shimakiGeo.translate(0, 0, -0.14);
    const shimaki = new THREE.Mesh(shimakiGeo, extVermilionMat);
    shimaki.position.set(0, 2.74, 5.45);
    shimaki.castShadow = enableShadows;

    const kasagiShape = new THREE.Shape();
    kasagiShape.moveTo(-1.92, 0.2);
    kasagiShape.quadraticCurveTo(0, 0.03, 1.92, 0.2);
    kasagiShape.lineTo(1.98, 0.34);
    kasagiShape.quadraticCurveTo(0, 0.16, -1.98, 0.34);
    kasagiShape.closePath();
    const kasagiGeo = trackGeo(new THREE.ExtrudeGeometry(kasagiShape, { depth: 0.42, bevelEnabled: false, curveSegments: 24 }));
    kasagiGeo.translate(0, 0, -0.21);
    const kasagi = new THREE.Mesh(kasagiGeo, darkSlateMat);
    kasagi.position.set(0, 2.74, 5.45);
    kasagi.castShadow = enableShadows;
    gateGroup.add(shimaki, kasagi);

    // Sculpted 3D flowering Sakura branch sweeping gracefully over the right pillar & upper lintel!
    const mainBough = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.52, 2.02, 5.58),
      new THREE.Vector3(1.44, 2.48, 5.66),
      new THREE.Vector3(1.18, 2.86, 5.7),
      new THREE.Vector3(0.72, 2.98, 5.68),
      new THREE.Vector3(0.32, 2.94, 5.64),
    ]);
    const twigA = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.24, 2.78, 5.69),
      new THREE.Vector3(1.58, 2.86, 5.76),
      new THREE.Vector3(1.82, 2.82, 5.74),
    ]);
    const twigB = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.95, 2.94, 5.7),
      new THREE.Vector3(0.76, 3.12, 5.74),
      new THREE.Vector3(0.54, 3.18, 5.72),
    ]);
    const twigC = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.38, 2.74, 5.62),
      new THREE.Vector3(-1.12, 2.88, 5.68),
      new THREE.Vector3(-0.78, 2.84, 5.66),
    ]);
    gateGroup.add(
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(mainBough, 22, 0.028, 7, false)), barkBranchMat),
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(twigA, 12, 0.015, 6, false)), barkBranchMat),
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(twigB, 12, 0.013, 6, false)), barkBranchMat),
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(twigC, 12, 0.016, 6, false)), barkBranchMat)
    );
    const sprinkleSakura = (curve: THREE.CatmullRomCurve3, count: number, baseScale: number) => {
      for (let i = 1; i <= count; i++) {
        const t = i / (count + 0.5);
        const pt = curve.getPoint(t);
        const bl = makeExtBlossom(i % 3 === 0 ? extSakuraDeepMat : i % 2 === 0 ? extCreamWoodMat : extSakuraMat, baseScale * (0.8 + (i % 3) * 0.16), false);
        bl.position.set(
          pt.x + Math.sin(i * 2.7) * 0.055,
          pt.y + Math.cos(i * 1.9) * 0.045,
          pt.z + 0.045
        );
        bl.rotation.set(Math.PI * 0.42 + (i % 3 - 1) * 0.25, (i % 4) * 0.4, (i % 2 === 0 ? 1 : -1) * 0.2);
        gateGroup.add(bl);
      }
    };
    sprinkleSakura(mainBough, 11, 1.05);
    sprinkleSakura(twigA, 5, 0.92);
    sprinkleSakura(twigB, 5, 0.88);
    sprinkleSakura(twigC, 6, 0.95);
  };

  const rebuildSign = (style: SignStyleId) => {
    if (style === activeSignStyle) return;
    activeSignStyle = style;
    signGroup.clear();
    const faceMat = extSignMats[style];

    if (style === 'wood-classic') {
      const legGeo = trackGeo(new THREE.BoxGeometry(0.085, 1.04, 0.07));
      for (const sx of [-0.56, 0.56]) {
        const leg = new THREE.Mesh(legGeo, darkWoodMat);
        leg.position.set(sx, 0.52, -0.048);
        leg.castShadow = enableShadows;
        signGroup.add(leg);
      }
      const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.46, 0.64, 0.068)), [
        darkWoodMat, darkWoodMat, darkWoodMat, darkWoodMat, faceMat, darkWoodMat,
      ]);
      board.position.set(0, 0.84, 0.024);
      board.castShadow = enableShadows;
      const boardCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.05, 0.085)), darkWoodMat);
      boardCap.position.set(0, 1.186, 0.024);
      signGroup.add(board, boardCap);
    } else if (style === 'vintage-enamel') {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.062, 1.48, 12)), extIronMat);
      post.position.set(-0.62, 0.74, 0);
      post.castShadow = enableShadows;
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.048, 0.048)), extIronMat);
      arm.position.set(0.06, 1.38, 0);
      const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.075, 10, 8)), extGoldMat);
      finial.position.set(-0.62, 1.54, 0);
      const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 0.62, 0.055)), [
        extGoldMat, extGoldMat, extGoldMat, extGoldMat, faceMat, faceMat,
      ]);
      board.position.set(0.06, 0.96, 0.02);
      board.castShadow = enableShadows;
      for (const cx of [-0.34, 0.46]) {
        const rod = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6)), extGoldMat);
        rod.position.set(cx, 1.32, 0.02);
        signGroup.add(rod);
      }
      const bulb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.065, 10, 8)), extSignGlowMat);
      bulb.position.set(0.76, 1.28, 0);
      signGroup.add(post, arm, finial, board, bulb);
    } else if (style === 'marble-brass') {
      const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.24, 0.38)), extMarbleMat);
      plinth.position.set(0, 0.12, 0);
      const wall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.56, 0.94, 0.24)), extMarbleMat);
      wall.position.set(0, 0.68, 0);
      wall.castShadow = enableShadows;
      const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.68, 0.09, 0.34)), extGoldMat);
      cap.position.set(0, 1.18, 0);
      const plaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.32, 0.64, 0.04)), [
        extGoldMat, extGoldMat, extGoldMat, extGoldMat, faceMat, extGoldMat,
      ]);
      plaque.position.set(0, 0.72, 0.13);
      for (const ux of [-0.94, 0.94]) {
        const urn = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.09, 0.22, 12)), extEmeraldMat);
        urn.position.set(ux, 0.11, 0.08);
        const rose = makeExtBlossom(extSakuraDeepMat, 1.5);
        rose.position.set(ux, 0.26, 0.08);
        signGroup.add(urn, rose);
      }
      signGroup.add(plinth, wall, cap, plaque);
    } else {
      // 'sakura-crest': arched timber frame — posts strictly behind plaque & below roof eaves (zero clipping!)
      for (const sx of [-0.58, 0.58]) {
        const p = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.056, 1.22, 12)), extCreamWoodMat);
        p.position.set(sx, 0.61, -0.052);
        p.castShadow = enableShadows;
        signGroup.add(p);
      }
      const backFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.44, 0.72, 0.045)), extRoseGoldMat);
      backFrame.position.set(0, 0.88, 0.012);
      const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.64, 0.04)), [
        extRoseGoldMat, extRoseGoldMat, extRoseGoldMat, extRoseGoldMat, faceMat, extRoseGoldMat,
      ]);
      board.position.set(0, 0.88, 0.036);
      board.castShadow = enableShadows;
      const hoodL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.9, 0.06, 0.44)), extVermilionMat);
      hoodL.position.set(-0.39, 1.38, 0.0);
      hoodL.rotation.z = 0.25;
      hoodL.castShadow = enableShadows;
      const hoodR = hoodL.clone();
      hoodR.position.x = 0.39;
      hoodR.rotation.z = -0.25;
      const hoodRidge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.48, 10)), extGoldMat);
      hoodRidge.rotation.x = Math.PI * 0.5;
      hoodRidge.position.set(0, 1.495, 0.0);
      // Delicate small blossoms tucked cleanly below the eaves (zero intersection!)
      for (const [bx, by, sc] of [
        [-0.56, 1.21, 0.74],
        [-0.2, 1.255, 0.68],
        [0.2, 1.255, 0.68],
        [0.56, 1.21, 0.74],
      ]) {
        const bl = makeExtBlossom(bx < 0 ? extSakuraMat : extSakuraDeepMat, sc, true);
        bl.position.set(bx, by, 0.095);
        bl.rotation.x = Math.PI * 0.48;
        signGroup.add(bl);
      }
      signGroup.add(backFrame, board, hoodL, hoodR, hoodRidge);
    }
    tagYardInteractable(signGroup, 'signboard', activeSignName, 'Ngoại thất');
  };

  const setSignName = (rawName: string) => {
    const next = sanitizeSignName(rawName);
    if (next === activeSignName) return;
    activeSignName = next;
    (Object.keys(extSignTextures) as SignStyleId[]).forEach((styleKey) => {
      const tex = extSignTextures[styleKey];
      const canvas = tex.image as HTMLCanvasElement | undefined;
      const ctx = canvas?.getContext?.('2d');
      if (ctx) {
        paintSignCanvas(ctx, styleKey, next);
        tex.needsUpdate = true;
      }
    });
    tagYardInteractable(signGroup, 'signboard', next, 'Ngoại thất');
  };

  const setExteriorStyle = (style: YardExteriorStyle) => {
    rebuildFence(style.fence, style.gate);
    rebuildGate(style.gate);
    rebuildSign(style.sign);
  };
  setExteriorStyle(DEFAULT_EXTERIOR_STYLE);

  // ==================== STEPPING STONES, PORCH PAD & PORTAL MARKERS ====================
  const paverGeo = trackGeo(new THREE.BoxGeometry(0.56, 0.04, 0.48));
  for (let i = 0; i < 4; i++) {
    const pz = 4.6 - i * 0.92;
    for (const px of [-0.42, 0.42]) {
      const paver = new THREE.Mesh(paverGeo, stonePadMat);
      paver.position.set(px, 0.008, pz);
      paver.receiveShadow = enableShadows;
      group.add(paver);
    }
  }
  const porchPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.2, 0.06, 0.96)),
    stonePadMat
  );
  porchPad.position.set(0, 0.015, 0.48);
  porchPad.receiveShadow = enableShadows;
  group.add(porchPad);

  // Front door interactive marker (ONLY clicking the yellow triangle/ring enters the house!)
  const doorMarkerObj = addPortalMarker(YARD_BOUNDS.doorX, 0.045, YARD_BOUNDS.doorZ);
  const doorHitboxMat = trackMat(
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  const doorHitbox = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.58, 0.58, 1.45, 14)),
    doorHitboxMat
  );
  doorHitbox.position.set(YARD_BOUNDS.doorX, 0.72, YARD_BOUNDS.doorZ);
  group.add(doorHitbox);
  tagYardInteractable(
    doorMarkerObj.marker,
    'enter-house',
    'Cửa chính',
    'Bấm để vào Phòng 1 (Phòng khách)'
  );
  tagYardInteractable(doorMarkerObj.ring, 'enter-house', 'Cửa chính', 'Vào nhà');
  tagYardInteractable(doorHitbox, 'enter-house', 'Cửa chính', 'Vào nhà');
  interactables.push(doorMarkerObj.marker, doorMarkerObj.ring, doorHitbox);

  // ==================== MOBILE FARM SHOP BUS (STRAIGHT, RIGHT OF FENCE, ZERO TEXT) ====================
  // Flush stone parking bay apron directly behind the sidewalk under the rear half of the bus (zero Z-fighting)
  const busBayPad = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.2, 0.06, 1.14)),
    sidewalkMat
  );
  busBayPad.position.set(12.15, 0.0, 4.925);
  busBayPad.receiveShadow = enableShadows;
  group.add(busBayPad);

  const busBayBorder = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(4.32, 0.075, 0.1)),
    curbMat
  );
  busBayBorder.position.set(12.15, 0.008, 4.32);
  busBayBorder.receiveShadow = enableShadows;
  group.add(busBayBorder);

  const shopBus = new THREE.Group();
  shopBus.position.set(12.1, 0.03, 5.82);
  shopBus.rotation.y = 0;

  // Soft radial contact shadow right beneath the bus tires & chassis
  const busShadowTex = trackTex(
    makeCanvasTexture(
      256,
      128,
      (ctx) => {
        const g = ctx.createRadialGradient(128, 64, 18, 128, 64, 120);
        g.addColorStop(0, 'rgba(20, 18, 14, 0.48)');
        g.addColorStop(0.65, 'rgba(20, 18, 14, 0.24)');
        g.addColorStop(1, 'rgba(20, 18, 14, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 128);
      },
      maxAnisotropy
    )
  );
  const busShadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.75, 2.05)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: busShadowTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    )
  );
  busShadowPlane.rotation.x = -Math.PI / 2;
  busShadowPlane.position.set(0, 0.008, 0.02);
  shopBus.add(busShadowPlane);

  // Calibrated PBR palette for the vintage two-tone farm camper bus
  const busMintMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#58A86C', roughness: 0.34, metalness: 0.08 })
  );
  const busMintDeepMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#3E8651', roughness: 0.42, metalness: 0.06 })
  );
  const busCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFF6E2', roughness: 0.42, metalness: 0.02 })
  );
  const busCreamWarmMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F0E2C4', roughness: 0.54, metalness: 0.0 })
  );
  const busInteriorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F6E8CC', roughness: 0.78, metalness: 0.0 })
  );
  const busChromeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#E8EDF2', roughness: 0.18, metalness: 0.82 })
  );
  const busRubberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#2B2E33', roughness: 0.9, metalness: 0.02 })
  );
  const busChassisMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#3A3E44', roughness: 0.84, metalness: 0.18 })
  );
  const busWhitewallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FAF6EC', roughness: 0.65, metalness: 0.0 })
  );
  const busGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#7CC7E8',
      roughness: 0.14,
      metalness: 0.12,
      emissive: '#B6E6FA',
      emissiveIntensity: 0.16,
    })
  );
  const busHeadlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF9DF',
      emissive: '#FFE48A',
      emissiveIntensity: 0.9,
      roughness: 0.18,
    })
  );
  const busAmberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      emissive: '#D97706',
      emissiveIntensity: 0.45,
      roughness: 0.25,
    })
  );
  const busTailRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E04747',
      emissive: '#B91C1C',
      emissiveIntensity: 0.4,
      roughness: 0.28,
    })
  );
  const busInteriorGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF4D0',
      emissive: '#FCD34D',
      emissiveIntensity: 0.78,
      roughness: 0.35,
    })
  );
  const busAwningStripeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#429B56', roughness: 0.76, metalness: 0.0 })
  );
  const busAwningCreamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FFF7E4', roughness: 0.78, metalness: 0.0 })
  );
  const busCrateMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#C98A4E', roughness: 0.82, metalness: 0.0 })
  );
  const busTomatoMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#E03E2D', roughness: 0.32, metalness: 0.0 })
  );
  const busBerryMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#D62849', roughness: 0.36, metalness: 0.0 })
  );
  const busOrangeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F28C28', roughness: 0.42, metalness: 0.0 })
  );
  const busGoldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F4C430', roughness: 0.28, metalness: 0.55 })
  );

  // Dark steel undercarriage
  const chassis = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.88, 0.1, 1.2)),
    busChassisMat
  );
  chassis.position.set(0, 0.25, 0);
  chassis.castShadow = enableShadows;
  shopBus.add(chassis);

  // Beveled lower two-tone hull with real rounded wheel-arch cutouts (front cab nose at -X, tail at +X)
  const lowerShape = new THREE.Shape();
  lowerShape.moveTo(-1.4, 0.28);
  lowerShape.lineTo(-1.33, 0.28);
  lowerShape.absarc(-0.98, 0.28, 0.35, Math.PI, 0, true);
  lowerShape.lineTo(0.63, 0.28);
  lowerShape.absarc(0.98, 0.28, 0.35, Math.PI, 0, true);
  lowerShape.lineTo(1.4, 0.28);
  lowerShape.quadraticCurveTo(1.54, 0.28, 1.54, 0.42);
  lowerShape.lineTo(1.54, 1.0);
  lowerShape.lineTo(-1.54, 1.0);
  lowerShape.lineTo(-1.54, 0.42);
  lowerShape.quadraticCurveTo(-1.54, 0.28, -1.4, 0.28);

  const lowerGeo = trackGeo(
    new THREE.ExtrudeGeometry(lowerShape, {
      depth: 1.38,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.03,
      bevelSegments: 3,
      curveSegments: 16,
    })
  );
  lowerGeo.translate(0, 0, -0.69);
  const lowerHull = new THREE.Mesh(lowerGeo, busMintMat);
  lowerHull.castShadow = enableShadows;
  lowerHull.receiveShadow = enableShadows;
  shopBus.add(lowerHull);

  // Subtle decorative lower side rocker stripe (deep mint) between wheel arches
  const rockerGeo = trackGeo(new THREE.BoxGeometry(1.18, 0.07, 0.025));
  for (const sz of [-0.735, 0.735]) {
    const rocker = new THREE.Mesh(rockerGeo, busMintDeepMat);
    rocker.position.set(0, 0.36, sz);
    shopBus.add(rocker);
  }

  // Crisp cream beltline molding wrap separating lower mint & upper cream halves
  const beltSideGeo = trackGeo(new THREE.BoxGeometry(3.16, 0.06, 0.04));
  for (const sz of [-0.73, 0.73]) {
    const bs = new THREE.Mesh(beltSideGeo, busCreamMat);
    bs.position.set(0, 1.01, sz);
    shopBus.add(bs);
  }
  const beltEndGeo = trackGeo(new THREE.BoxGeometry(0.04, 0.06, 1.48));
  for (const sx of [-1.57, 1.57]) {
    const be = new THREE.Mesh(beltEndGeo, busCreamMat);
    be.position.set(sx, 1.01, 0);
    shopBus.add(be);
  }

  // Inner dark wheel-well housings & 4 chunky grounded vintage whitewall wheels
  const wheelWellGeo = trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.24, 16, 1, false, 0, Math.PI));
  wheelWellGeo.rotateX(Math.PI / 2);
  wheelWellGeo.rotateZ(-Math.PI / 2);
  const tireGeo = trackGeo(new THREE.CylinderGeometry(0.295, 0.295, 0.19, 20));
  tireGeo.rotateX(Math.PI / 2);
  const sidewallGeo = trackGeo(new THREE.TorusGeometry(0.23, 0.068, 8, 20));
  const whitewallGeo = trackGeo(new THREE.CylinderGeometry(0.205, 0.205, 0.202, 18));
  whitewallGeo.rotateX(Math.PI / 2);
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.145, 0.145, 0.212, 16));
  rimGeo.rotateX(Math.PI / 2);
  const hubcapGeo = trackGeo(new THREE.SphereGeometry(0.095, 14, 10));
  const archBrowGeo = trackGeo(new THREE.TorusGeometry(0.365, 0.026, 6, 16, Math.PI));

  for (const wx of [-0.98, 0.98]) {
    for (const sgn of [-1, 1]) {
      const wz = sgn * 0.61;
      const wg = new THREE.Group();
      wg.position.set(wx, 0.3, wz);

      const tire = new THREE.Mesh(tireGeo, busRubberMat);
      tire.castShadow = enableShadows;
      const sw = new THREE.Mesh(sidewallGeo, busRubberMat);
      const ww = new THREE.Mesh(whitewallGeo, busWhitewallMat);
      const rim = new THREE.Mesh(rimGeo, busMintMat);
      const hub = new THREE.Mesh(hubcapGeo, busChromeMat);
      hub.scale.set(1, 1, 0.45);
      hub.position.z = sgn * 0.105;
      wg.add(tire, sw, ww, rim, hub);
      shopBus.add(wg);

      // Subtle painted fender brow flare hugging wheel arch
      const brow = new THREE.Mesh(archBrowGeo, busMintDeepMat);
      brow.position.set(wx, 0.28, sgn * 0.725);
      shopBus.add(brow);
    }
    const wellBack = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.62, 0.28, 1.18)),
      busChassisMat
    );
    wellBack.position.set(wx, 0.44, 0);
    shopBus.add(wellBack);
  }
  // Keep unused wheelWellGeo reference clean by disposing via trackGeo (not added)
  void wheelWellGeo;

  // Upper warm-cream cabin shell built with a REAL hollow serving cutout on +Z (x: -0.66 .. +1.10, y: 1.04 .. 1.72)
  // Solid back exterior wall (-Z)
  const upperBackWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.06, 0.76, 0.1)),
    busCreamMat
  );
  upperBackWall.position.set(0, 1.4, -0.68);
  upperBackWall.castShadow = enableShadows;
  upperBackWall.receiveShadow = enableShadows;
  shopBus.add(upperBackWall);

  // Two decorative rear-side windows on outer -Z wall
  const backWinFrameGeo = trackGeo(new THREE.BoxGeometry(0.92, 0.46, 0.035));
  const backWinPaneGeo = trackGeo(new THREE.BoxGeometry(0.84, 0.38, 0.04));
  for (const bx of [-0.72, 0.56]) {
    const wf = new THREE.Mesh(backWinFrameGeo, busChromeMat);
    wf.position.set(bx, 1.42, -0.735);
    const wp = new THREE.Mesh(backWinPaneGeo, busGlassMat);
    wp.position.set(bx, 1.42, -0.742);
    shopBus.add(wf, wp);
  }

  // Front cab nose upper wall (-X) + dual split windshield
  const upperNoseWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.12, 0.76, 1.42)),
    busCreamMat
  );
  upperNoseWall.position.set(-1.5, 1.4, 0);
  upperNoseWall.castShadow = enableShadows;
  shopBus.add(upperNoseWall);

  const wsFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.036, 0.5, 1.24)),
    busChromeMat
  );
  wsFrame.position.set(-1.56, 1.41, 0);
  shopBus.add(wsFrame);
  const wsPaneGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.43, 0.55));
  const wsGlintGeo = trackGeo(new THREE.BoxGeometry(0.048, 0.34, 0.09));
  for (const sz of [-0.31, 0.31]) {
    const pane = new THREE.Mesh(wsPaneGeo, busGlassMat);
    pane.position.set(-1.566, 1.41, sz);
    const glint = new THREE.Mesh(
      wsGlintGeo,
      trackMat(
        new THREE.MeshBasicMaterial({
          color: '#FFFFFF',
          transparent: true,
          opacity: 0.36,
        })
      )
    );
    glint.position.set(-1.57, 1.42, sz - 0.12);
    glint.rotation.x = 0.28;
    shopBus.add(pane, glint);
  }
  const wsMullion = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.052, 0.48, 0.06)),
    busCreamMat
  );
  wsMullion.position.set(-1.568, 1.41, 0);
  shopBus.add(wsMullion);

  // Cute tiny twin windshield wipers
  const wiperGeo = trackGeo(new THREE.BoxGeometry(0.02, 0.022, 0.22));
  for (const sz of [-0.3, 0.3]) {
    const wip = new THREE.Mesh(wiperGeo, busRubberMat);
    wip.position.set(-1.59, 1.22, sz);
    wip.rotation.x = 0.18;
    shopBus.add(wip);
  }

  // Rear tail upper wall (+X) + wide rear window
  const upperRearWall = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.12, 0.76, 1.42)),
    busCreamMat
  );
  upperRearWall.position.set(1.5, 1.4, 0);
  upperRearWall.castShadow = enableShadows;
  shopBus.add(upperRearWall);

  const rearWinFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.036, 0.44, 1.04)),
    busChromeMat
  );
  rearWinFrame.position.set(1.56, 1.43, 0);
  const rearWinPane = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.042, 0.37, 0.96)),
    busGlassMat
  );
  rearWinPane.position.set(1.566, 1.43, 0);
  shopBus.add(rearWinFrame, rearWinPane);

  // Front serving wall (+Z) pillars framing the big hollow cutout (x: -0.66 .. +1.10)
  // Left A-pillar & B-pillar + cab side window
  const pillarA = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.76, 0.12)),
    busCreamMat
  );
  pillarA.position.set(-1.49, 1.4, 0.67);
  pillarA.castShadow = enableShadows;
  const pillarB = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.76, 0.12)),
    busCreamMat
  );
  pillarB.position.set(-0.73, 1.4, 0.67);
  pillarB.castShadow = enableShadows;
  const cabSideSill = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.08, 0.1)),
    busCreamMat
  );
  cabSideSill.position.set(-1.11, 1.06, 0.67);
  const cabSideHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.68, 0.1, 0.1)),
    busCreamMat
  );
  cabSideHeader.position.set(-1.11, 1.73, 0.67);
  const cabSideWinFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.62, 0.56, 0.05)),
    busChromeMat
  );
  cabSideWinFrame.position.set(-1.11, 1.39, 0.69);
  const cabSideWin = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.55, 0.49, 0.06)),
    busGlassMat
  );
  cabSideWin.position.set(-1.11, 1.39, 0.695);
  // Chrome door handle on cab side door
  const doorHandle = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.14, 0.032, 0.04)),
    busChromeMat
  );
  doorHandle.position.set(-0.82, 0.88, 0.745);
  shopBus.add(pillarA, pillarB, cabSideSill, cabSideHeader, cabSideWinFrame, cabSideWin, doorHandle);

  // Right rear corner panel (+X side of serving cutout) with cute round chrome porthole window
  const pillarC = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.46, 0.76, 0.12)),
    busCreamMat
  );
  pillarC.position.set(1.33, 1.4, 0.67);
  pillarC.castShadow = enableShadows;
  shopBus.add(pillarC);

  const portRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.14, 0.022, 8, 18)),
    busChromeMat
  );
  portRing.position.set(1.33, 1.4, 0.735);
  const portGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 16)),
    busGlassMat
  );
  portGlass.rotation.x = Math.PI / 2;
  portGlass.position.set(1.33, 1.4, 0.73);
  shopBus.add(portRing, portGlass);

  // Top lintel beam spanning across the hollow serving window opening
  const bayHeader = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.78, 0.08, 0.12)),
    busCreamMat
  );
  bayHeader.position.set(0.22, 1.74, 0.67);
  bayHeader.castShadow = enableShadows;
  shopBus.add(bayHeader);

  // Slim warm-oak frame outlining the cutout edges for crisp visual depth
  const cutoutFrameV = trackGeo(new THREE.BoxGeometry(0.045, 0.66, 0.14));
  for (const fx of [-0.64, 1.08]) {
    const cf = new THREE.Mesh(cutoutFrameV, woodOakMat);
    cf.position.set(fx, 1.38, 0.67);
    shopBus.add(cf);
  }

  // Cozy hollow interior: divider wall, honey-oak counter floor, cream beadboard back wall, warm ceiling light
  const cabDivider = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.74, 1.24)),
    busInteriorMat
  );
  cabDivider.position.set(-0.68, 1.4, 0);
  const bayFloor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.08, 0.04, 1.26)),
    woodOakMat
  );
  bayFloor.position.set(0.38, 1.02, 0);
  bayFloor.receiveShadow = enableShadows;
  const bayBackLining = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.06, 0.72, 0.03)),
    busInteriorMat
  );
  bayBackLining.position.set(0.38, 1.4, -0.615);
  shopBus.add(cabDivider, bayFloor, bayBackLining);

  // Subtle vertical wood beadboard slats inside the back wall
  const slatGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.68, 0.012));
  for (let i = 0; i < 6; i++) {
    const slat = new THREE.Mesh(slatGeo, busCreamWarmMat);
    slat.position.set(-0.48 + i * 0.32, 1.4, -0.595);
    shopBus.add(slat);
  }

  // Warm recessed ceiling light strip inside the serving bay so goods glow softly
  const bayLight = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.52, 0.028, 0.16)),
    busInteriorGlowMat
  );
  bayLight.position.set(0.22, 1.745, 0.02);
  shopBus.add(bayLight);

  // Two floating warm-oak interior display shelves along the back wall
  const shelfGeo = trackGeo(new THREE.BoxGeometry(1.66, 0.04, 0.3));
  const shelfBracketGeo = trackGeo(new THREE.BoxGeometry(0.035, 0.07, 0.2));
  for (const sy of [1.24, 1.5]) {
    const shelf = new THREE.Mesh(shelfGeo, woodOakMat);
    shelf.position.set(0.22, sy, -0.45);
    shelf.castShadow = enableShadows;
    shelf.receiveShadow = enableShadows;
    shopBus.add(shelf);
    for (const bx of [-0.42, 0.22, 0.86]) {
      const br = new THREE.Mesh(shelfBracketGeo, darkWoodMat);
      br.position.set(bx, sy - 0.05, -0.5);
      shopBus.add(br);
    }
  }

  // Rounded beveled cream roof cap + rain-gutter lip
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.52, 1.77);
  roofShape.lineTo(1.52, 1.77);
  roofShape.quadraticCurveTo(1.52, 1.98, 1.24, 1.99);
  roofShape.quadraticCurveTo(0, 2.04, -1.24, 1.99);
  roofShape.quadraticCurveTo(-1.52, 1.98, -1.52, 1.77);
  const busRoofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, {
      depth: 1.32,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 4,
      curveSegments: 16,
    })
  );
  busRoofGeo.translate(0, 0, -0.66);
  const busRoof = new THREE.Mesh(busRoofGeo, busCreamMat);
  busRoof.castShadow = enableShadows;
  busRoof.receiveShadow = enableShadows;
  shopBus.add(busRoof);

  const gutterSideGeo = trackGeo(new THREE.BoxGeometry(3.18, 0.035, 0.04));
  for (const sz of [-0.73, 0.73]) {
    const gt = new THREE.Mesh(gutterSideGeo, busCreamWarmMat);
    gt.position.set(0, 1.77, sz);
    shopBus.add(gt);
  }

  // Vintage chrome-and-wood roof luggage rack on rear two-thirds
  const rackX = 0.44;
  const rackW = 1.56;
  const rackD = 1.06;
  const rackY = 2.08;
  const rackLongGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, rackW, 8));
  rackLongGeo.rotateZ(Math.PI / 2);
  const rackShortGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.016, rackD, 8));
  rackShortGeo.rotateX(Math.PI / 2);
  for (const sz of [-rackD / 2, rackD / 2]) {
    const rail = new THREE.Mesh(rackLongGeo, busChromeMat);
    rail.position.set(rackX, rackY + 0.12, sz);
    shopBus.add(rail);
  }
  for (const sx of [rackX - rackW / 2, rackX + rackW / 2]) {
    const rail = new THREE.Mesh(rackShortGeo, busChromeMat);
    rail.position.set(sx, rackY + 0.12, 0);
    shopBus.add(rail);
  }
  const rackPostGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.016, 0.18, 8));
  for (const sx of [rackX - rackW / 2 + 0.04, rackX, rackX + rackW / 2 - 0.04]) {
    for (const sz of [-rackD / 2, rackD / 2]) {
      const rp = new THREE.Mesh(rackPostGeo, busChromeMat);
      rp.position.set(sx, rackY + 0.04, sz);
      shopBus.add(rp);
    }
  }
  const rackSlatGeo = trackGeo(new THREE.BoxGeometry(rackW - 0.08, 0.022, 0.1));
  for (let i = 0; i < 5; i++) {
    const rs = new THREE.Mesh(rackSlatGeo, woodOakMat);
    rs.position.set(rackX, rackY + 0.005, -0.36 + i * 0.18);
    shopBus.add(rs);
  }

  // Fold-out warm oak serving counter ledge along the bottom of the cutout
  const serveCounter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.88, 0.075, 0.42)),
    woodOakMat
  );
  serveCounter.position.set(0.22, 1.035, 0.8);
  serveCounter.castShadow = enableShadows;
  serveCounter.receiveShadow = enableShadows;
  shopBus.add(serveCounter);

  const counterLip = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.9, 0.032, 0.03)),
    creamTrimMat
  );
  counterLip.position.set(0.22, 1.015, 1.005);
  shopBus.add(counterLip);

  const corbelGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.22, 0.06));
  for (const cx of [-0.52, 0.22, 0.96]) {
    const cb = new THREE.Mesh(corbelGeo, darkWoodMat);
    cb.position.set(cx, 0.92, 0.82);
    cb.rotation.x = 0.72;
    shopBus.add(cb);
  }

  // Propped-up serving hatch panel + twin slim angled gas struts
  const hatchLid = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.74, 0.035, 0.5)),
    busCreamWarmMat
  );
  hatchLid.position.set(0.22, 1.72, 0.96);
  hatchLid.rotation.x = 0.28;
  hatchLid.castShadow = enableShadows;
  shopBus.add(hatchLid);

  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.46, 6));
  for (const sx of [-0.6, 1.04]) {
    const st = new THREE.Mesh(strutGeo, busChromeMat);
    st.position.set(sx, 1.62, 0.86);
    st.rotation.x = 1.05;
    shopBus.add(st);
  }

  // Lush 8-stripe scalloped mint-green & cream fabric awning canopy
  const awningCount = 8;
  const awningSpan = 1.96;
  const aStripeW = awningSpan / awningCount;
  const aStripeGeo = trackGeo(new THREE.BoxGeometry(aStripeW, 0.042, 0.74));
  const aValanceGeo = trackGeo(new THREE.CylinderGeometry(aStripeW * 0.49, aStripeW * 0.49, 0.038, 12));
  aValanceGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < awningCount; i++) {
    const ax = 0.22 - awningSpan / 2 + aStripeW * (i + 0.5);
    const mat = i % 2 === 0 ? busAwningStripeMat : busAwningCreamMat;
    const strip = new THREE.Mesh(aStripeGeo, mat);
    strip.position.set(ax, 1.79, 1.02);
    strip.rotation.x = 0.34;
    strip.castShadow = enableShadows;
    shopBus.add(strip);

    const val = new THREE.Mesh(aValanceGeo, mat);
    val.position.set(ax, 1.655, 1.36);
    val.castShadow = enableShadows;
    shopBus.add(val);
  }

  // Four tiny warm glowing fairy-light bulbs beneath the awning valance
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 8));
  const bulbCapGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.024, 8));
  for (const bx of [-0.46, 0.0, 0.44, 0.9]) {
    const cap = new THREE.Mesh(bulbCapGeo, darkWoodMat);
    cap.position.set(bx, 1.64, 1.27);
    const bulb = new THREE.Mesh(bulbGeo, lanternGlowMat);
    bulb.position.set(bx, 1.605, 1.27);
    shopBus.add(cap, bulb);
  }

  // Cab front face details (-X, facing the house & gate): cream V-chevron, 3D leaf emblem (NO TEXT), round headlights
  const chevGeo = trackGeo(new THREE.BoxGeometry(0.03, 0.045, 0.68));
  for (const sgn of [-1, 1]) {
    const chev = new THREE.Mesh(chevGeo, busCreamMat);
    chev.position.set(-1.58, 0.78, sgn * 0.28);
    chev.rotation.x = sgn * -0.46;
    shopBus.add(chev);
  }

  // Circular chrome medallion with cute sculpted 3D twin green leaves + golden center dot (zero text!)
  const medRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.115, 0.018, 8, 18)),
    busChromeMat
  );
  medRing.rotation.y = Math.PI / 2;
  medRing.position.set(-1.59, 0.79, 0);
  const medDisc = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.105, 0.105, 0.016, 16)),
    busCreamMat
  );
  medDisc.rotation.z = Math.PI / 2;
  medDisc.position.set(-1.585, 0.79, 0);
  const embLeafGeo = trackGeo(new THREE.SphereGeometry(0.048, 8, 6));
  embLeafGeo.scale(0.35, 0.55, 1.15);
  for (const sgn of [-1, 1]) {
    const lf = new THREE.Mesh(embLeafGeo, busMintMat);
    lf.position.set(-1.6, 0.8, sgn * 0.038);
    lf.rotation.x = sgn * 0.45;
    shopBus.add(lf);
  }
  const embDot = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.022, 8, 6)),
    busGoldMat
  );
  embDot.position.set(-1.608, 0.765, 0);
  shopBus.add(medRing, medDisc, embDot);

  // Twin adorable round headlights & amber turn signals
  const hlBezelGeo = trackGeo(new THREE.TorusGeometry(0.105, 0.022, 8, 18));
  const hlLensGeo = trackGeo(new THREE.SphereGeometry(0.095, 12, 10));
  const turnGeo = trackGeo(new THREE.SphereGeometry(0.036, 10, 8));
  for (const sgn of [-1, 1]) {
    const bz = new THREE.Mesh(hlBezelGeo, busChromeMat);
    bz.rotation.y = Math.PI / 2;
    bz.position.set(-1.58, 0.62, sgn * 0.48);
    const lens = new THREE.Mesh(hlLensGeo, busHeadlightMat);
    lens.scale.set(0.45, 1, 1);
    lens.position.set(-1.585, 0.62, sgn * 0.48);
    const turn = new THREE.Mesh(turnGeo, busAmberMat);
    turn.scale.set(0.55, 1, 1);
    turn.position.set(-1.582, 0.83, sgn * 0.52);
    shopBus.add(bz, lens, turn);
  }

  // Side-view round chrome mirrors on slim stems
  const mirStemGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6));
  const mirHeadGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.024, 14));
  mirHeadGeo.rotateZ(Math.PI / 2);
  for (const sgn of [-1, 1]) {
    const stem = new THREE.Mesh(mirStemGeo, busChromeMat);
    stem.position.set(-1.42, 1.24, sgn * 0.78);
    stem.rotation.x = sgn * 0.58;
    const head = new THREE.Mesh(mirHeadGeo, busChromeMat);
    head.position.set(-1.42, 1.32, sgn * 0.84);
    shopBus.add(stem, head);
  }

  // Front & rear rounded chrome bumpers + rubber bumper guards
  const bumperBarGeo = trackGeo(new THREE.BoxGeometry(0.09, 0.1, 1.56));
  const bumperGuardGeo = trackGeo(new THREE.BoxGeometry(0.055, 0.14, 0.065));
  for (const sgn of [-1, 1]) {
    const bar = new THREE.Mesh(bumperBarGeo, busChromeMat);
    bar.position.set(sgn * 1.62, 0.34, 0);
    bar.castShadow = enableShadows;
    shopBus.add(bar);
    for (const gz of [-0.42, 0.42]) {
      const gd = new THREE.Mesh(bumperGuardGeo, busRubberMat);
      gd.position.set(sgn * 1.655, 0.35, gz);
      shopBus.add(gd);
    }
  }

  // Rear taillights + mounted cream spare-wheel cover (+X)
  const tailPodGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.12, 0.18));
  for (const sgn of [-1, 1]) {
    const tp = new THREE.Mesh(tailPodGeo, busTailRedMat);
    tp.position.set(1.58, 0.62, sgn * 0.48);
    shopBus.add(tp);
  }
  const spareCover = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 18)),
    busCreamMat
  );
  spareCover.rotation.z = Math.PI / 2;
  spareCover.position.set(1.62, 0.68, 0);
  spareCover.castShadow = enableShadows;
  const spareRing = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.13, 16)),
    busMintMat
  );
  spareRing.rotation.z = Math.PI / 2;
  spareRing.position.set(1.62, 0.68, 0);
  shopBus.add(spareCover, spareRing);

  // Helper: cute miniature wooden produce crate filled with fresh fruit/veggies
  const addProduceCrate = (
    cx: number,
    cy: number,
    cz: number,
    fruitMat: THREE.Material,
    scale = 1,
    rotY = 0,
    tiltX = 0
  ) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.rotation.set(tiltX, rotY, 0);
    cg.scale.setScalar(scale);

    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.03, 0.24)), busCrateMat);
    base.position.y = 0.015;
    const fWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.025)), busCrateMat);
    fWall.position.set(0, 0.065, 0.108);
    const bWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.12, 0.025)), busCrateMat);
    bWall.position.set(0, 0.065, -0.108);
    const sWallGeo = trackGeo(new THREE.BoxGeometry(0.025, 0.12, 0.22));
    for (const sx of [-0.148, 0.148]) {
      const sw = new THREE.Mesh(sWallGeo, darkWoodMat);
      sw.position.set(sx, 0.065, 0);
      cg.add(sw);
    }
    cg.add(base, fWall, bWall);

    const fGeo = trackGeo(new THREE.SphereGeometry(0.048, 9, 8));
    const leafGeo = trackGeo(new THREE.ConeGeometry(0.02, 0.028, 5));
    const spots: Array<[number, number, number]> = [
      [-0.085, 0.075, -0.035],
      [0, 0.078, -0.04],
      [0.085, 0.075, -0.035],
      [-0.06, 0.08, 0.042],
      [0.03, 0.082, 0.045],
      [0.095, 0.078, 0.038],
      [-0.03, 0.125, 0],
      [0.05, 0.122, -0.005],
    ];
    for (const [fx, fy, fz] of spots) {
      const fr = new THREE.Mesh(fGeo, fruitMat);
      fr.position.set(fx, fy, fz);
      const lf = new THREE.Mesh(leafGeo, foliageMat);
      lf.position.set(fx, fy + 0.045, fz);
      cg.add(fr, lf);
    }
    shopBus.add(cg);
  };

  // Helper: cute miniature terracotta pot with optional in-game mature crop inside
  const miniPotBodyGeo = trackGeo(new THREE.CylinderGeometry(0.095, 0.068, 0.13, 12));
  const miniPotRimGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.104, 0.03, 12));
  const addMiniPot = (
    px: number,
    py: number,
    pz: number,
    cropKind?: 'strawberry' | 'wheat' | 'lotus' | 'tomato' | 'scallion',
    cropScale = 0.48
  ) => {
    const pg = new THREE.Group();
    pg.position.set(px, py, pz);
    const body = new THREE.Mesh(miniPotBodyGeo, potMaterials[0]);
    body.position.y = 0.065;
    const rim = new THREE.Mesh(miniPotRimGeo, potMaterials[0]);
    rim.position.y = 0.13;
    const soil = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.088, 0.084, 0.02, 10)),
      soilMat
    );
    soil.position.y = 0.138;
    pg.add(body, rim, soil);
    if (cropKind) {
      const ch = buildCropStageMesh(cropKind, 'mature', false);
      ch.group.position.y = 0.135;
      ch.group.scale.setScalar(cropScale);
      disposables.callbacks.push(ch.dispose);
      pg.add(ch.group);
    }
    shopBus.add(pg);
  };

  // Helper: mount authentic in-game farm product/supply preview miniature
  const addMiniProduct = (
    kind: 'egg' | 'milk' | 'chickenFeed' | 'cowFeed' | 'medicine',
    px: number,
    py: number,
    pz: number,
    scale: number,
    rotY = 0
  ) => {
    const h = buildFarmProductPreview(kind);
    h.group.position.set(px, py, pz);
    h.group.scale.setScalar(scale);
    h.group.rotation.y = rotY;
    disposables.callbacks.push(h.dispose);
    shopBus.add(h.group);
  };

  // Outer serving counter display (y = 1.072)
  addProduceCrate(-0.42, 1.072, 0.81, busTomatoMat, 0.92, 0.08, 0.12);
  addMiniPot(-0.04, 1.072, 0.82, 'strawberry', 0.56);
  addMiniProduct('egg', 0.25, 1.072, 0.82, 0.58, 0.2);
  addMiniProduct('milk', 0.5, 1.072, 0.8, 0.56, -0.1);
  addMiniProduct('milk', 0.66, 1.072, 0.85, 0.56, 0.15);
  addMiniPot(0.92, 1.072, 0.82, 'wheat', 0.46);

  // Lower interior wooden shelf (y = 1.26) — feed sacks & berry crate
  addMiniProduct('chickenFeed', -0.34, 1.26, -0.44, 0.56, 0.12);
  addMiniProduct('chickenFeed', -0.05, 1.26, -0.46, 0.52, -0.08);
  addMiniProduct('cowFeed', 0.26, 1.26, -0.44, 0.56, 0.06);
  addMiniProduct('cowFeed', 0.54, 1.26, -0.46, 0.52, -0.12);
  addProduceCrate(0.86, 1.26, -0.44, busBerryMat, 0.78, -0.06, 0.1);

  // Upper interior wooden shelf (y = 1.52) — medicine vials, terracotta pots & lotus
  addMiniProduct('medicine', -0.36, 1.52, -0.44, 0.52, 0);
  addMiniProduct('medicine', -0.16, 1.52, -0.44, 0.52, 0.15);
  addMiniProduct('medicine', 0.04, 1.52, -0.44, 0.52, -0.1);
  addMiniPot(0.36, 1.52, -0.44);
  addMiniPot(0.6, 1.52, -0.44, 'scallion', 0.42);
  addMiniPot(0.86, 1.52, -0.44, 'lotus', 0.42);

  // Cozy extra produce crates & potted plant on the vintage roof rack (y = 2.096)
  addProduceCrate(0.1, 2.096, 0.04, busOrangeMat, 1.25, 0.12);
  addProduceCrate(0.62, 2.096, -0.12, busTomatoMat, 1.18, -0.18);
  addMiniPot(0.98, 2.096, 0.2, 'tomato', 0.55);

  // Tiny sidewalk accent beside rear-right bumper (crate + feed sack)
  addProduceCrate(1.78, 0.0, 0.28, busOrangeMat, 1.05, 0.22);
  addMiniProduct('chickenFeed', 1.78, 0.0, -0.1, 0.85, 0.35);

  tagYardInteractable(
    shopBus,
    'yard-shop',
    'Shop Sân Vườn',
    'Mua chậu đất nung, thức ăn, thuốc & đồ trang trí sân'
  );
  group.add(shopBus);
  interactables.push(shopBus);

  // Bouncing yellow triangle portal marker right on the sidewalk in front of the serving window
  const shopPortalPos = new THREE.Vector3(12.32, 0.03, 7.28);
  const shopMarkerObj = addPortalMarker(shopPortalPos.x, shopPortalPos.y, shopPortalPos.z);
  tagYardInteractable(
    shopMarkerObj.marker,
    'yard-shop',
    'Shop Sân Vườn',
    'Bấm để mở Shop Sân Vườn'
  );
  interactables.push(shopMarkerObj.marker);

  // ==================== VIETNAMESE WOOD-FIRE STOVE (BẾP CỦI TRÊN BÃI CỎ TRƯỚC MẶT NHÂN VẬT) ====================
  const stovePortalPos = new THREE.Vector3(-11.85, 0.026, 5.36);

  // Cozy river-stone flagstone patio pad flush on the left grass meadow (well clear of fence x=-9.8 and pine trees)
  const patioTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx) => {
        ctx.fillStyle = '#B9AD95';
        ctx.fillRect(0, 0, 512, 512);
        const stones: Array<[number, number, number, number, string]> = [
          [16, 18, 118, 92, '#E5DCCB'],
          [148, 16, 140, 86, '#DCD2BE'],
          [302, 18, 108, 96, '#EBE3D3'],
          [424, 16, 74, 92, '#D7CCB5'],
          [16, 126, 92, 112, '#D8CEB7'],
          [122, 118, 148, 104, '#EBE3D3'],
          [284, 128, 116, 96, '#E1D7C4'],
          [414, 124, 84, 114, '#E8DFCE'],
          [16, 254, 136, 108, '#E6DDD0'],
          [166, 238, 122, 122, '#D9CEB8'],
          [302, 240, 126, 116, '#EAE1D1'],
          [442, 252, 56, 108, '#DDD2BD'],
          [16, 378, 102, 116, '#DCD2BE'],
          [134, 376, 142, 118, '#EBE2D2'],
          [290, 372, 112, 122, '#DFD5C2'],
          [416, 376, 82, 116, '#EAE0CF'],
        ];
        for (const [sx, sy, sw, sh, col] of stones) {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.roundRect(sx, sy, sw, sh, 16);
          ctx.fill();
          ctx.strokeStyle = 'rgba(130, 115, 92, 0.35)';
          ctx.lineWidth = 3;
          ctx.stroke();
        }
        // Subtle green moss tufts between paving stones
        ctx.fillStyle = 'rgba(92, 152, 68, 0.36)';
        for (let i = 0; i < 24; i++) {
          ctx.beginPath();
          ctx.arc((i * 89 + 30) % 512, (i * 131 + 20) % 512, 5 + (i % 3) * 3, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      maxAnisotropy,
      1.6,
      1.3
    )
  );
  const stovePatioMat = trackMat(new THREE.MeshStandardMaterial({ map: patioTex, roughness: 0.9 }));
  const stovePatio = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.76, 0.052, 2.24)),
    stovePatioMat
  );
  stovePatio.position.set(-11.85, 0.002, 4.44);
  stovePatio.receiveShadow = enableShadows;
  group.add(stovePatio);

  // Soft stepping-stone apron joining the patio seamlessly to the sidewalk
  const patioBorderStoneGeo = trackGeo(new THREE.BoxGeometry(0.32, 0.068, 0.16));
  for (let bx = -1.16; bx <= 1.18; bx += 0.39) {
    if (Math.abs(bx) < 0.72) continue;
    const bs = new THREE.Mesh(patioBorderStoneGeo, curbMat);
    bs.position.set(-11.85 + bx, 0.02, 5.52);
    bs.receiveShadow = enableShadows;
    group.add(bs);
  }

  const stoveGroup = new THREE.Group();
  stoveGroup.position.set(-11.85, 0.026, 4.18);

  // Soft radial contact shadow under the stove plinth
  const stoveShadowTex = trackTex(
    makeCanvasTexture(
      256,
      192,
      (ctx) => {
        const g = ctx.createRadialGradient(128, 96, 20, 128, 96, 118);
        g.addColorStop(0, 'rgba(32, 24, 16, 0.42)');
        g.addColorStop(0.7, 'rgba(32, 24, 16, 0.18)');
        g.addColorStop(1, 'rgba(32, 24, 16, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 192);
      },
      maxAnisotropy
    )
  );
  const stoveShadow = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(2.55, 1.85)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: stoveShadowTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    )
  );
  stoveShadow.rotation.x = -Math.PI / 2;
  stoveShadow.position.set(0, 0.004, 0.02);
  stoveGroup.add(stoveShadow);

  // Painterly terracotta brick hearth texture
  const stoveBrickTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx) => {
        ctx.fillStyle = '#C9B49B';
        ctx.fillRect(0, 0, 256, 256);
        const rh = 32;
        const rw = 64;
        for (let r = 0; r < 8; r++) {
          const off = (r % 2) * 32;
          for (let c = -1; c <= 4; c++) {
            const palette = ['#C96B4B', '#B95A3D', '#D67B59', '#C06143'];
            ctx.fillStyle = palette[(r * 3 + c + 8) % palette.length];
            ctx.beginPath();
            ctx.roundRect(c * rw + off + 3, r * rh + 3, rw - 6, rh - 6, 4);
            ctx.fill();
          }
        }
      },
      maxAnisotropy,
      2,
      1.2
    )
  );
  // Painterly scalloped terracotta yin-yang roof tile texture
  const stoveTileTex = trackTex(
    makeCanvasTexture(
      512,
      256,
      (ctx) => {
        ctx.fillStyle = '#B84A32';
        ctx.fillRect(0, 0, 512, 256);
        const cols = 10;
        const rows = 5;
        const cw = 512 / cols;
        const ch = 256 / rows;
        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const grad = ctx.createLinearGradient(c * cw, 0, (c + 1) * cw, 0);
            grad.addColorStop(0, '#9B3D29');
            grad.addColorStop(0.5, '#DC6D4F');
            grad.addColorStop(1, '#9B3D29');
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.roundRect(c * cw + 2, r * ch + 2, cw - 4, ch - 4, [6, 6, 14, 14]);
            ctx.fill();
            ctx.fillStyle = 'rgba(65, 22, 12, 0.28)';
            ctx.fillRect(c * cw, (r + 1) * ch - 5, cw, 5);
          }
        }
      },
      maxAnisotropy,
      1.2,
      1.2
    )
  );

  const brickBaseMat = trackMat(new THREE.MeshStandardMaterial({ map: stoveBrickTex, roughness: 0.88 }));
  const brickDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7D3E2D', roughness: 0.92 }));
  const clayBodyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F5E7D2', roughness: 0.82 }));
  const counterTileMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFBF2', roughness: 0.42 }));
  const sootMat = trackMat(new THREE.MeshStandardMaterial({ color: '#28211E', roughness: 0.95 }));
  const ashMat = trackMat(new THREE.MeshStandardMaterial({ color: '#78706A', roughness: 0.98 }));
  const ironMat = trackMat(new THREE.MeshStandardMaterial({ color: '#333840', roughness: 0.48, metalness: 0.65 }));
  const stoveBrassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E8B84A', roughness: 0.28, metalness: 0.78 }));
  const bambooMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D4AC64', roughness: 0.72 }));
  const bambooDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9D7335', roughness: 0.78 }));
  const logMat = trackMat(new THREE.MeshStandardMaterial({ color: '#7B4E2D', roughness: 0.86 }));
  const logCutMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D4B082', roughness: 0.8 }));
  const roofTileMat = trackMat(new THREE.MeshStandardMaterial({ map: stoveTileTex, roughness: 0.72 }));
  const copperMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D48249', roughness: 0.3, metalness: 0.72 }));
  const ceramicWhiteMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FAF5EB', roughness: 0.28 }));
  const ceramicTealMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3C8C87', roughness: 0.32 }));
  const herbLeafMat = trackMat(new THREE.MeshStandardMaterial({ color: '#47A442', roughness: 0.78 }));
  const tomatoRedMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E54233', roughness: 0.35 }));
  const lanternSilkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFE6C4',
      emissive: '#FF9E3D',
      emissiveIntensity: 0.85,
      roughness: 0.45,
    })
  );

  // Raised stone hearth plinth with beveled front lip
  const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.26, 0.14, 1.18)), stonePadMat);
  plinth.position.set(0, 0.07, 0);
  plinth.castShadow = enableShadows;
  plinth.receiveShadow = enableShadows;
  stoveGroup.add(plinth);
  const plinthTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.045, 1.22)), curbMat);
  plinthTrim.position.set(0, 0.022, 0);
  stoveGroup.add(plinthTrim);

  // Main warm cream-stucco & terracotta-brick twin hearth counter (bếp củi đôi truyền thống cách điệu)
  const mainBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.62, 0.84)), clayBodyMat);
  mainBody.position.set(-0.28, 0.45, -0.02);
  mainBody.castShadow = enableShadows;
  mainBody.receiveShadow = enableShadows;
  stoveGroup.add(mainBody);

  // Brick base dado & corner brick quoins
  const bodyDado = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.41, 0.16, 0.86)), brickBaseMat);
  bodyDado.position.set(-0.28, 0.22, -0.02);
  stoveGroup.add(bodyDado);
  const stoveQuoinGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.11, 0.11));
  for (const cx of [-0.96, 0.4]) {
    for (let q = 0; q < 4; q++) {
      const qMesh = new THREE.Mesh(stoveQuoinGeo, brickBaseMat);
      qMesh.position.set(cx, 0.28 + q * 0.12, 0.415);
      stoveGroup.add(qMesh);
    }
  }

  // Right-side timber & tiled prep counter strictly flush with rimSlab right edge (no overlap / z-fighting!)
  const prepTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.072, 0.84)), counterTileMat);
  prepTop.position.set(0.78, 0.785, -0.02);
  prepTop.castShadow = enableShadows;
  prepTop.receiveShadow = enableShadows;
  const prepLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.64, 0.04, 0.88)), logMat);
  prepLip.position.set(0.78, 0.735, -0.02);
  const prepSideR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.6, 0.8)), brickBaseMat);
  prepSideR.position.set(1.03, 0.44, -0.02);
  prepSideR.castShadow = enableShadows;
  const prepBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.6, 0.58, 0.07)), brickBaseMat);
  prepBack.position.set(0.74, 0.43, -0.34);
  stoveGroup.add(prepTop, prepLip, prepSideR, prepBack);

  // Cooktop rim slab with beveled front overhang
  const rimSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.075, 0.9)), counterTileMat);
  rimSlab.position.set(-0.28, 0.785, -0.02);
  rimSlab.castShadow = enableShadows;
  rimSlab.receiveShadow = enableShadows;
  const rimLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.52, 0.04, 0.93)), brickDarkMat);
  rimLip.position.set(-0.28, 0.735, -0.02);
  stoveGroup.add(rimSlab, rimLip);

  // Back splash tile ledge strictly inset forward of mainBody back face (-0.44) so back NEVER flickers!
  const splashBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.04, 0.34, 0.08)), brickBaseMat);
  splashBack.position.set(0.04, 0.985, -0.355);
  splashBack.castShadow = enableShadows;
  const splashCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.08, 0.05, 0.12)), logCutMat);
  splashCap.position.set(0.04, 1.175, -0.355);
  stoveGroup.add(splashBack, splashCap);

  // Twin soot-blackened arched fireboxes framed in chamfered terracotta brick rings
  const stoveFlames: THREE.Mesh[] = [];
  const emberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FF5722',
      emissive: '#FF4500',
      emissiveIntensity: 0.4,
      roughness: 0.6,
    })
  );
  const flameOuterMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#FF7018',
      transparent: true,
      opacity: 0.92,
    })
  );
  const flameInnerMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#FFE066',
      transparent: true,
      opacity: 0.96,
    })
  );
  for (const fx of [-0.58, 0.0]) {
    const archFrame = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.185, 0.042, 8, 16, Math.PI)),
      brickBaseMat
    );
    archFrame.position.set(fx, 0.48, 0.405);
    const cave = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.3, 0.3)), sootMat);
    cave.position.set(fx, 0.34, 0.27);
    const archTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 0.3, 14)), sootMat);
    archTop.rotation.x = Math.PI * 0.5;
    archTop.position.set(fx, 0.48, 0.27);
    const ashBed = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.055, 0.28)), ashMat);
    ashBed.position.set(fx, 0.175, 0.29);
    const ember = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.085, 0)), emberMat);
    ember.scale.set(1.25, 0.48, 0.92);
    ember.position.set(fx, 0.22, 0.29);
    stoveGroup.add(archFrame, cave, archTop, ashBed, ember);

    // Split firewood logs poking gracefully out of the firebox mouth
    for (const [lx, ry] of [
      [-0.06, 0.36],
      [0.055, -0.3],
    ] as const) {
      const fLog = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.03, 0.036, 0.38, 8)), logMat);
      fLog.rotation.x = Math.PI * 0.5;
      fLog.rotation.z = ry;
      fLog.position.set(fx + lx, 0.23, 0.42);
      fLog.castShadow = enableShadows;
      stoveGroup.add(fLog);
    }

    // Animated outer & inner flame tongues
    const fOut = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.095, 0.26, 8)), flameOuterMat);
    fOut.position.set(fx, 0.35, 0.3);
    fOut.userData.baseY = 0.35;
    const fIn = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.054, 0.17, 8)), flameInnerMat);
    fIn.position.set(fx, 0.31, 0.32);
    fIn.userData.baseY = 0.31;
    stoveGroup.add(fOut, fIn);
    stoveFlames.push(fOut, fIn);

    // Cast-iron kiềng tripod burner grate
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.185, 0.018, 8, 20)), ironMat);
    ring.rotation.x = Math.PI * 0.5;
    ring.position.set(fx, 0.835, -0.02);
    stoveGroup.add(ring);
    for (let k = 0; k < 3; k++) {
      const ka = (k / 3) * Math.PI * 2;
      const prong = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.05, 0.09)), ironMat);
      prong.position.set(fx + Math.cos(ka) * 0.16, 0.855, -0.02 + Math.sin(ka) * 0.16);
      prong.rotation.y = -ka;
      stoveGroup.add(prong);
    }
  }

  // Left burner: Traditional cast-iron pot (nồi gang) with twin brass ear handles & burnished copper dome lid
  const potBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.205, 0.168, 0.23, 20)), ironMat);
  potBody.position.set(-0.58, 0.95, -0.02);
  potBody.castShadow = enableShadows;
  const potRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.205, 0.016, 8, 20)), ironMat);
  potRim.rotation.x = Math.PI * 0.5;
  potRim.position.set(-0.58, 1.06, -0.02);
  for (const sgn of [-1, 1]) {
    const ear = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.045, 0.012, 6, 12, Math.PI)), stoveBrassMat);
    ear.position.set(-0.58 + sgn * 0.2, 0.98, -0.02);
    ear.rotation.z = sgn * -Math.PI * 0.5;
    stoveGroup.add(ear);
  }
  const potLid = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.21, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.45)),
    copperMat
  );
  potLid.position.set(-0.58, 1.03, -0.02);
  const lidKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 10, 8)), logMat);
  lidKnob.position.set(-0.58, 1.245, -0.02);
  stoveGroup.add(potBody, potRim, potLid, lidKnob);

  // Right burner: 3-tier woven bamboo steamer (xửng hấp tre) with darker binding rims
  for (let tier = 0; tier < 3; tier++) {
    const ty = 0.895 + tier * 0.095;
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.085, 18)), bambooMat);
    body.position.set(0.0, ty, -0.02);
    body.castShadow = enableShadows;
    const band = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.182, 0.012, 6, 18)), bambooDarkMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.set(0.0, ty - 0.038, -0.02);
    stoveGroup.add(body, band);
  }
  const steamerLid = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.192, 0.095, 18)), bambooMat);
  steamerLid.position.set(0.0, 1.18, -0.02);
  const steamerHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.036, 0.01, 6, 10, Math.PI)), bambooDarkMat);
  steamerHandle.position.set(0.0, 1.22, -0.02);
  stoveGroup.add(steamerLid, steamerHandle);

  // Cute wooden prep station props: cutting board, chopped scallions, ripe tomatoes, ceramic spice jars & teal kettle
  const boardMesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.028, 0.24)), logCutMat);
  boardMesh.position.set(0.68, 0.834, 0.1);
  boardMesh.rotation.y = 0.12;
  stoveGroup.add(boardMesh);
  for (let i = 0; i < 3; i++) {
    const scall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6)), herbLeafMat);
    scall.rotation.z = Math.PI * 0.5;
    scall.rotation.y = 0.18 + i * 0.08;
    scall.position.set(0.63, 0.858, 0.05 + i * 0.032);
    stoveGroup.add(scall);
  }
  for (const [tx, tz] of [
    [0.77, 0.08],
    [0.74, 0.15],
  ] as const) {
    const tom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.034, 10, 8)), tomatoRedMat);
    tom.position.set(tx, 0.875, tz);
    stoveGroup.add(tom);
  }

  // Earthenware clay kettle resting on back prep corner
  const kettleBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 12, 10)), copperMat);
  kettleBody.scale.set(1, 0.82, 1);
  kettleBody.position.set(0.84, 0.89, -0.18);
  const kettleSpout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.014, 0.024, 0.08, 8)), copperMat);
  kettleSpout.position.set(0.75, 0.91, -0.16);
  kettleSpout.rotation.z = 0.78;
  const kettleHandle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.055, 0.01, 6, 12, Math.PI)), logMat);
  kettleHandle.position.set(0.84, 0.955, -0.18);
  stoveGroup.add(kettleBody, kettleSpout, kettleHandle);

  // Cute ceramic spice jars on backsplash ledge
  const jar1 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.048, 0.11, 10)), ceramicWhiteMat);
  jar1.position.set(0.45, 1.23, -0.39);
  const jar1Cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 0.028, 10)), brickBaseMat);
  jar1Cap.position.set(0.45, 1.298, -0.39);
  const jar2 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.042, 0.095, 10)), ceramicTealMat);
  jar2.position.set(0.58, 1.222, -0.39);
  const jar3 = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.04, 0.08, 10)), ceramicWhiteMat);
  jar3.position.set(0.7, 1.215, -0.39);
  stoveGroup.add(jar1, jar1Cap, jar2, jar3);

  // Neat firewood stack tucked inside the right prep alcove
  for (let row = 0; row < 4; row++) {
    const count = row === 3 ? 3 : 4;
    for (let col = 0; col < count; col++) {
      const lx = 0.52 + col * 0.096 + (row === 3 ? 0.046 : 0);
      const ly = 0.195 + row * 0.082;
      const wLog = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.044, 0.54, 9)), logMat);
      wLog.rotation.x = Math.PI * 0.5;
      wLog.position.set(lx, ly, -0.02);
      wLog.castShadow = enableShadows;
      const cutF = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.038, 9)), logCutMat);
      cutF.position.set(lx, ly, 0.252);
      stoveGroup.add(wLog, cutF);
    }
  }

  // Traditional glazed ceramic rain-water jar (chum nước) tucked beside left hearth pillar
  const chum = new THREE.Mesh(
    trackGeo(
      new THREE.LatheGeometry(
        [
          new THREE.Vector2(0.09, 0),
          new THREE.Vector2(0.16, 0.14),
          new THREE.Vector2(0.175, 0.26),
          new THREE.Vector2(0.13, 0.36),
          new THREE.Vector2(0.145, 0.4),
        ],
        14
      )
    ),
    brickDarkMat
  );
  chum.position.set(-1.14, 0.0, 0.24);
  chum.castShadow = enableShadows;
  const chumWater = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(0.115, 14)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#5DAEC9', roughness: 0.15, metalness: 0.2 }))
  );
  chumWater.rotation.x = -Math.PI * 0.5;
  chumWater.position.set(-1.14, 0.365, 0.24);
  stoveGroup.add(chum, chumWater);

  // Cute low wooden Vietnamese kitchen stool (ghế đẩu gỗ) in front-right
  const stoolTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.044, 0.22)), logCutMat);
  stoolTop.position.set(0.76, 0.26, 0.56);
  stoolTop.rotation.y = -0.35;
  stoolTop.castShadow = enableShadows;
  stoveGroup.add(stoolTop);
  for (const [sx, sz] of [
    [-0.11, -0.07],
    [0.11, -0.07],
    [-0.11, 0.07],
    [0.11, 0.07],
  ] as const) {
    const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.017, 0.02, 0.26, 6)), logMat);
    leg.position.set(0.76 + sx, 0.13, 0.56 + sz);
    stoveGroup.add(leg);
  }

  // Pair of small terracotta herb pots flanking patio entrance
  for (const hx of [-1.18, 1.18]) {
    const hp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.1, 0.2, 12)), potMaterials[0]);
    hp.position.set(hx, 0.1, 0.88);
    hp.castShadow = enableShadows;
    const hb = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(0.15, 0)), herbLeafMat);
    hb.scale.set(1.1, 0.82, 1.1);
    hb.position.set(hx, 0.27, 0.88);
    stoveGroup.add(hp, hb);
  }

  // Tall brick chimney rising cleanly through the curved yin-yang tile pavilion roof
  const stoveChimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 1.72, 0.28)), brickBaseMat);
  stoveChimney.position.set(-0.82, 1.48, -0.36);
  stoveChimney.castShadow = enableShadows;
  const stoveChimneyNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.07, 0.36)), stonePadMat);
  stoveChimneyNeck.position.set(-0.82, 2.34, -0.36);
  const stoveChimneyCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 0.16, 4)), roofTileMat);
  stoveChimneyCap.rotation.y = Math.PI * 0.25;
  stoveChimneyCap.position.set(-0.82, 2.52, -0.36);
  stoveGroup.add(stoveChimney, stoveChimneyNeck, stoveChimneyCap);

  // Carved timber pavilion pillars anchored on stone plinth bases with diagonal braces
  const pillarBaseGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.12, 0.16));
  for (const [px, pz, ph] of [
    [-1.08, -0.52, 2.04],
    [1.08, -0.52, 2.04],
    [-1.08, 0.52, 1.74],
    [1.08, 0.52, 1.74],
  ] as const) {
    const base = new THREE.Mesh(pillarBaseGeo, stonePadMat);
    base.position.set(px, 0.06, pz);
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.056, ph, 10)), logMat);
    post.position.set(px, 0.12 + ph * 0.5, pz);
    post.castShadow = enableShadows;
    stoveGroup.add(base, post);
  }
  // Timber top crossbeam & hanging kitchen utensil rack
  const frontBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.34, 0.08, 0.08)), logMat);
  frontBeam.position.set(0, 1.84, 0.52);
  stoveGroup.add(frontBeam);
  // Hanging brass ladle under crossbeam
  const ladleStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 6)), logCutMat);
  ladleStem.position.set(-0.42, 1.56, -0.3);
  const ladleBowl = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.04, 8, 6, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55)), stoveBrassMat);
  ladleBowl.position.set(-0.42, 1.44, -0.3);
  stoveGroup.add(ladleStem, ladleBowl);

  // Vietnamese scalloped yin-yang tile awning roof with 3D barrel ribs & cream fascia trim
  const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.62, 0.09, 1.56)), roofTileMat);
  awning.position.set(0, 1.97, 0.0);
  awning.rotation.x = 0.28;
  awning.castShadow = enableShadows;
  stoveGroup.add(awning);

  const ridgeBeam = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.058, 0.058, 2.74, 10)), brickDarkMat);
  ridgeBeam.rotation.z = Math.PI * 0.5;
  ridgeBeam.position.set(0, 2.22, -0.68);
  stoveGroup.add(ridgeBeam);

  // Real 3D cylindrical scalloped roof ribs + upturned decorative front finials
  for (let i = -5; i <= 5; i++) {
    const rib = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.036, 1.58, 8)), brickDarkMat);
    rib.position.set(i * 0.24, 2.025, 0.0);
    rib.rotation.x = Math.PI * 0.5 + 0.28;
    stoveGroup.add(rib);
  }
  for (const fx of [-1.34, 1.34]) {
    const finial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.07, 0.2, 6)), stoveBrassMat);
    finial.position.set(fx, 2.32, -0.68);
    finial.rotation.z = fx < 0 ? 0.35 : -0.35;
    stoveGroup.add(finial);
  }

  // Hanging warm glowing Vietnamese lantern under the front-right eave
  const lantGroup = new THREE.Group();
  lantGroup.position.set(0.92, 1.66, 0.62);
  const lantCord = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 6)), logMat);
  lantCord.position.y = 0.12;
  const lantBody = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.095, 12, 10)), lanternSilkMat);
  lantBody.scale.set(1, 0.82, 1);
  const lantTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.03, 8)), brickDarkMat);
  lantTop.position.y = 0.075;
  const lantBot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.036, 0.03, 8)), brickDarkMat);
  lantBot.position.y = -0.075;
  const lantTassel = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.02, 0.1, 6)), tomatoRedMat);
  lantTassel.position.y = -0.14;
  lantGroup.add(lantCord, lantBody, lantTop, lantBot, lantTassel);
  stoveGroup.add(lantGroup);

  // Rising animated cooking steam & chimney smoke puffs
  const stoveSteamPuffs: THREE.Mesh[] = [];
  const stoveSteamGeo = trackGeo(new THREE.SphereGeometry(0.115, 10, 8));
  for (let i = 0; i < 4; i++) {
    const mat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      })
    );
    const puff = new THREE.Mesh(stoveSteamGeo, mat);
    puff.position.set(i % 2 === 0 ? -0.58 : 0.0, 1.25 + i * 0.2, -0.02);
    stoveGroup.add(puff);
    stoveSteamPuffs.push(puff);
  }

  // Floating golden diamond badge when dishes are ready / waiting in full bag
  const stoveBadgeGroup = new THREE.Group();
  stoveBadgeGroup.position.set(0, 2.58, 0.08);
  stoveBadgeGroup.visible = false;
  const badgeOrb = new THREE.Mesh(
    trackGeo(new THREE.OctahedronGeometry(0.15, 0)),
    trackMat(
      new THREE.MeshStandardMaterial({
        color: '#FBBF24',
        emissive: '#F59E0B',
        emissiveIntensity: 0.78,
        roughness: 0.22,
      })
    )
  );
  stoveBadgeGroup.add(badgeOrb);
  stoveGroup.add(stoveBadgeGroup);

  // Portal marker in front of the stove patio
  const stoveMarkerObj = addPortalMarker(stovePortalPos.x, stovePortalPos.y, stovePortalPos.z);
  tagYardInteractable(stoveMarkerObj.marker, 'wood-stove', 'Bếp Củi', 'Nấu ăn');
  tagYardInteractable(stoveGroup, 'wood-stove', 'Bếp Củi', 'Nấu ăn');
  group.add(stoveGroup);
  interactables.push(stoveGroup, stoveMarkerObj.marker);

  // ==================== VINTAGE 3-WHEELED ARTISAN CARGO TRIKE (REBUILT CLEAN, ZERO DEFORMATION!) ====================
  // Explicit local axes: +X = FRONT (rotY = PI -> drives toward world -X), Z = LEFT/RIGHT, +Y = UP
  const cartHomeX = -6.8;
  const cartRoadZ = 9.55;
  const cartPortalPos = new THREE.Vector3(-6.8, 0.03, 7.22);

  const cartGroup = new THREE.Group();
  cartGroup.position.set(cartHomeX, 0.0, cartRoadZ);
  cartGroup.rotation.y = Math.PI;

  const cartShadowTex = trackTex(
    makeCanvasTexture(
      256,
      128,
      (ctx) => {
        const g = ctx.createRadialGradient(128, 64, 18, 128, 64, 120);
        g.addColorStop(0, 'rgba(12, 14, 18, 0.56)');
        g.addColorStop(0.65, 'rgba(12, 14, 18, 0.28)');
        g.addColorStop(1, 'rgba(12, 14, 18, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 128);
      },
      maxAnisotropy
    )
  );
  const cartShadowPlane = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(3.85, 2.2)),
    trackMat(
      new THREE.MeshBasicMaterial({
        map: cartShadowTex,
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      })
    )
  );
  cartShadowPlane.rotation.x = -Math.PI / 2;
  cartShadowPlane.position.set(0.02, 0.008, 0);
  cartGroup.add(cartShadowPlane);

  // Clean artisan canvas stripe texture for arched canopy roof
  const cartAwningTex = trackTex(
    makeCanvasTexture(
      512,
      256,
      (ctx) => {
        const stripes = 10;
        const sw = 512 / stripes;
        for (let i = 0; i < stripes; i++) {
          ctx.fillStyle = i % 2 === 0 ? '#DF6046' : '#FFF7E8';
          ctx.fillRect(i * sw, 0, sw + 1, 256);
        }
        ctx.fillStyle = 'rgba(100, 30, 15, 0.1)';
        ctx.fillRect(0, 0, 512, 16);
        ctx.fillRect(0, 240, 512, 16);
      },
      maxAnisotropy
    )
  );
  const cartSackTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx) => {
        ctx.fillStyle = '#D9BE91';
        ctx.fillRect(0, 0, 256, 256);
        ctx.strokeStyle = 'rgba(140, 108, 66, 0.25)';
        ctx.lineWidth = 3;
        for (let i = 0; i < 256; i += 14) {
          ctx.beginPath();
          ctx.moveTo(0, i);
          ctx.lineTo(256, i);
          ctx.stroke();
        }
        ctx.fillStyle = '#D95B43';
        ctx.beginPath();
        ctx.arc(128, 134, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFF5DD';
        ctx.font = '800 22px "Nunito", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('GẠO', 128, 135);
      },
      maxAnisotropy
    )
  );

  const cartTealMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2E8B8A', roughness: 0.3, metalness: 0.14 }));
  const cartTealDeepMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1F6668', roughness: 0.36, metalness: 0.18 }));
  const cartCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFF8EB', roughness: 0.38, metalness: 0.04 }));
  const cartCoralMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DF6046', roughness: 0.32, metalness: 0.08 }));
  const cartWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#C98F52', roughness: 0.72 }));
  const cartWoodDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8E5A2E', roughness: 0.78 }));
  const cartLeatherMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8B4A27', roughness: 0.6 }));
  const cartTireMat = trackMat(new THREE.MeshStandardMaterial({ color: '#23272E', roughness: 0.92 }));
  const cartChromeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#EDF2F7', roughness: 0.16, metalness: 0.88 }));
  const cartAwningMat = trackMat(
    new THREE.MeshStandardMaterial({ map: cartAwningTex, roughness: 0.78, side: THREE.DoubleSide })
  );
  const cartGlassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#AEE2F9',
      roughness: 0.1,
      metalness: 0.12,
      transparent: true,
      opacity: 0.62,
    })
  );
  const cartHeadlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFBEB',
      emissive: '#FFE58A',
      emissiveIntensity: 0.95,
      roughness: 0.15,
    })
  );
  const cartAmberMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F59E0B', emissive: '#D97706', emissiveIntensity: 0.45, roughness: 0.25 })
  );
  const cartTailMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#B91C1C', emissiveIntensity: 0.55, roughness: 0.25 })
  );
  const cartSackMat = trackMat(new THREE.MeshStandardMaterial({ map: cartSackTex, roughness: 0.92 }));
  const cartOrangeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F48C26', roughness: 0.44 }));
  const cartBerryMat = trackMat(new THREE.MeshStandardMaterial({ color: '#E13D52', roughness: 0.4 }));
  const cartCornMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F6C744', roughness: 0.5 }));
  const cartCalyxMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3F9644', roughness: 0.68 }));

  // Whitewall spoked wheels (8 real spokes each)
  const cartWheels: THREE.Group[] = [];
  const makeCartWheel = (wx: number, wy: number, wz: number, r = 0.34) => {
    const wg = new THREE.Group();
    wg.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 0.08, 12, 24)), cartTireMat);
    const whitewall = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 0.78, r * 0.78, 0.12, 22)), cartCreamMat);
    whitewall.rotation.x = Math.PI * 0.5;
    const rim = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r * 0.56, r * 0.56, 0.135, 18)), cartTealDeepMat);
    rim.rotation.x = Math.PI * 0.5;
    const spGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, r * 1.05, 6));
    for (let s = 0; s < 4; s++) {
      const sp = new THREE.Mesh(spGeo, cartChromeMat);
      sp.rotation.z = (s / 4) * Math.PI;
      wg.add(sp);
    }
    const hub = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.08, 12, 10)), cartChromeMat);
    hub.scale.set(1, 1, 0.75);
    hub.position.z = 0.068;
    const hubB = hub.clone();
    hubB.position.z = -0.068;
    wg.add(tire, whitewall, rim, hub, hubB);
    tire.castShadow = enableShadows;
    cartGroup.add(wg);
    cartWheels.push(wg);
  };
  makeCartWheel(1.32, 0.29, 0, 0.27);
  makeCartWheel(-0.62, 0.38, -0.78, 0.32);
  makeCartWheel(-0.62, 0.38, 0.78, 0.32);

  // Clean steel chassis frame + rear axle
  const cartChassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.44, 0.1, 0.64)), ironMat);
  cartChassis.position.set(0.02, 0.42, 0);
  cartChassis.castShadow = enableShadows;
  const rearAxle = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.044, 0.044, 1.56, 10)), ironMat);
  rearAxle.rotation.x = Math.PI * 0.5;
  rearAxle.position.set(-0.62, 0.38, 0);
  cartGroup.add(cartChassis, rearAxle);

  // Clean ZERO-OVERLAP Vespa/Ape front nose:
  // 1) Teardrop front fender cleanly over wheel (x=1.32, y=0.29)
  const frontFender = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.32, 0.088, 10, 18, Math.PI * 0.72)),
    cartCoralMat
  );
  frontFender.position.set(1.32, 0.3, 0);
  frontFender.rotation.z = Math.PI * 0.14;
  frontFender.castShadow = enableShadows;
  // 2) Twin angled telescopic front fork tubes strictly between fender and leg-shield
  for (const fz of [-0.14, 0.14]) {
    const forkCurve = new THREE.LineCurve3(
      new THREE.Vector3(1.32, 0.29, fz),
      new THREE.Vector3(1.06, 1.04, fz)
    );
    const fork = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(forkCurve, 2, 0.028, 8, false)), cartChromeMat);
    const collar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.15, 8)), cartCoralMat);
    collar.position.set(1.22, 0.58, fz);
    collar.rotation.z = 0.32;
    cartGroup.add(fork, collar);
  }
  // 3) Clean curved cream-and-teal leg-shield apron STRICTLY behind forks (x = 0.90)
  const legShield = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 0.78, 0.74)), cartTealMat);
  legShield.position.set(0.92, 0.84, 0);
  legShield.rotation.z = 0.14;
  legShield.castShadow = enableShadows;
  const shieldCream = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.7, 0.64)), cartCreamMat);
  shieldCream.position.set(0.985, 0.84, 0);
  shieldCream.rotation.z = 0.14;
  const shieldCrown = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.065, 0.065, 0.76, 10)), cartChromeMat);
  shieldCrown.rotation.x = Math.PI * 0.5;
  shieldCrown.position.set(0.97, 1.22, 0);
  const floorBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.075, 0.62)), cartWoodDarkMat);
  floorBoard.position.set(0.62, 0.45, 0);
  cartGroup.add(frontFender, legShield, shieldCream, shieldCrown, floorBoard);

  // 4) Clear framed windshield mounted strictly ABOVE the leg-shield (y = 1.25 .. 1.68)
  const wsPane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.42, 0.68)), cartGlassMat);
  wsPane.position.set(0.94, 1.46, 0);
  wsPane.rotation.z = 0.16;
  const wsTopBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.052, 0.044, 0.76)), cartChromeMat);
  wsTopBar.position.set(0.905, 1.675, 0);
  const wsBotBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.052, 0.044, 0.76)), cartChromeMat);
  wsBotBar.position.set(0.975, 1.248, 0);
  for (const wz of [-0.35, 0.35]) {
    const sideSt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.044, 0.43, 0.042)), cartChromeMat);
    sideSt.position.set(0.94, 1.46, wz);
    sideSt.rotation.z = 0.16;
    cartGroup.add(sideSt);
  }
  cartGroup.add(wsPane, wsTopBar, wsBotBar);

  // 5) Clean handlebars, grips, twin mirrors (strictly behind windshield)
  const handlePost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.038, 0.044, 0.38, 10)), cartChromeMat);
  handlePost.position.set(0.84, 1.12, 0);
  handlePost.rotation.z = 0.18;
  const handleBar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.84, 10)), cartChromeMat);
  handleBar.rotation.x = Math.PI * 0.5;
  handleBar.position.set(0.79, 1.24, 0);
  for (const gz of [-0.4, 0.4]) {
    const grip = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.032, 0.15, 8)), cartLeatherMat);
    grip.rotation.x = Math.PI * 0.5;
    grip.position.set(0.79, 1.24, gz);
    const mStem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.01, 0.01, 0.2, 6)), cartChromeMat);
    mStem.position.set(0.83, 1.38, gz * 1.0);
    const mHead = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.068, 0.024, 14)), cartChromeMat);
    mHead.rotation.z = Math.PI * 0.5;
    mHead.position.set(0.83, 1.49, gz * 1.06);
    cartGroup.add(grip, mStem, mHead);
  }
  cartGroup.add(handlePost, handleBar);

  // 6) Clean mounted round chrome headlight strictly IN FRONT of apron/forks (x = 1.18) + blinkers + bumper
  const hlBody = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.115, 0.095, 0.14, 16)), cartChromeMat);
  hlBody.rotation.z = Math.PI * 0.5;
  hlBody.position.set(1.14, 1.02, 0);
  const hlBezel = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.118, 0.02, 8, 18)), cartChromeMat);
  hlBezel.rotation.y = Math.PI * 0.5;
  hlBezel.position.set(1.21, 1.02, 0);
  const hlLens = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.106, 16)), cartHeadlightMat);
  hlLens.rotation.y = Math.PI * 0.5;
  hlLens.position.set(1.222, 1.02, 0);
  const hlMount = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.055, 0.08)), cartTealDeepMat);
  hlMount.position.set(1.04, 1.02, 0);
  const frontBumper = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.32, 0.024, 8, 18, Math.PI)), cartChromeMat);
  frontBumper.rotation.x = Math.PI * 0.5;
  frontBumper.rotation.z = -Math.PI * 0.5;
  frontBumper.position.set(1.34, 0.34, 0);
  cartGroup.add(hlBody, hlBezel, hlLens, hlMount, frontBumper);
  for (const bz of [-0.34, 0.34]) {
    const stalk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 6)), cartChromeMat);
    stalk.rotation.x = Math.PI * 0.5;
    stalk.position.set(1.03, 0.96, bz * 0.86);
    const blink = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.045, 10, 8)), cartAmberMat);
    blink.position.set(1.03, 0.96, bz);
    cartGroup.add(stalk, blink);
  }

  // Tufted saddle-leather seat + backrest + chrome exhaust
  const seatBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.36, 0.24, 0.34)), cartTealDeepMat);
  seatBase.position.set(0.45, 0.56, 0);
  const seatCushion = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.13, 0.4)), cartLeatherMat);
  seatCushion.position.set(0.45, 0.72, 0);
  const seatBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.26, 0.36)), cartLeatherMat);
  seatBack.position.set(0.24, 0.9, 0);
  const exhaustPipe = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.044, 0.9, 10)), cartChromeMat);
  exhaustPipe.rotation.z = Math.PI * 0.5;
  exhaustPipe.position.set(-0.08, 0.32, 0.42);
  cartGroup.add(seatBase, seatCushion, seatBack, exhaustPipe);

  // Slatted oak cargo bed (centered at x = -0.62, span X: -1.54 .. +0.30, span Z: -0.71 .. +0.71)
  const bedFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.84, 0.08, 1.42)), cartWoodMat);
  bedFloor.position.set(-0.62, 0.568, 0);
  bedFloor.castShadow = enableShadows;
  bedFloor.receiveShadow = enableShadows;
  cartGroup.add(bedFloor);

  for (const sz of [-0.73, 0.73]) {
    const panel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 0.34, 0.068)), cartTealMat);
    panel.position.set(-0.62, 0.8, sz);
    panel.castShadow = enableShadows;
    const outerSign = sz > 0 ? 1 : -1;
    // Offset trim stripe outward slightly so faces are NEVER coplanar with side panel!
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.86, 0.048, 0.014)), cartCreamMat);
    stripe.position.set(-0.62, 0.8, sz + outerSign * 0.041);
    const coralCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 0.052, 0.094)), cartCoralMat);
    coralCap.position.set(-0.62, 0.996, sz);
    // Raised wooden rail strictly ABOVE stakes (zero coplanar yellow/brown bar flicker!)
    const topWood = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.88, 0.058, 0.066)), cartWoodMat);
    topWood.position.set(-0.62, 1.175, sz);
    cartGroup.add(panel, stripe, coralCap, topWood);
    for (const sx of [-1.46, -0.98, -0.5, -0.02, 0.24]) {
      const stake = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.056, 0.128, 0.046)), cartWoodDarkMat);
      stake.position.set(sx, 1.084, sz);
      cartGroup.add(stake);
    }
    const rFender = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.37, 0.052, 8, 16, Math.PI)), cartCoralMat);
    rFender.position.set(-0.62, 0.38, sz > 0 ? sz + 0.088 : sz - 0.088);
    cartGroup.add(rFender);
  }

  // Front bulkhead & wooden tailgate strictly INSET inside side panels & ABOVE bedFloor (no overlap/clipping!)
  const frontWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.56, 1.38)), cartTealMat);
  frontWall.position.set(0.28, 0.9, 0);
  frontWall.castShadow = enableShadows;
  const tailWall = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.36, 1.38)), cartWoodMat);
  tailWall.position.set(-1.52, 0.8, 0);
  tailWall.castShadow = enableShadows;
  const tailTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.044, 1.38)), cartCoralMat);
  tailTrim.position.set(-1.52, 0.996, 0);
  const rearPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.036, 0.15, 0.28)), cartCreamMat);
  rearPlate.position.set(-1.58, 0.72, 0);
  cartGroup.add(frontWall, tailWall, tailTrim, rearPlate);

  for (const tz of [-0.48, 0.48]) {
    const tlBz = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.11, 0.18)), cartChromeMat);
    tlBz.position.set(-1.58, 0.8, tz);
    const tl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.048, 0.078, 0.13)), cartTailMat);
    tl.position.set(-1.594, 0.8, tz);
    cartGroup.add(tlBz, tl);
  }

  // 4 chrome canopy posts seated squarely on bed corners going straight up to horizontal side rail (y = 1.90)
  for (const [px, pz] of [
    [-1.48, -0.71],
    [-1.48, 0.71],
    [0.24, -0.71],
    [0.24, 0.71],
  ] as const) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8)), cartChromeMat);
    post.position.set(px, 1.46, pz);
    post.castShadow = enableShadows;
    cartGroup.add(post);
  }
  // Horizontal top side rails cleanly BELOW canopyRoof bottom (zero coplanar flicker!)
  for (const rz of [-0.71, 0.71]) {
    const topRail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 1.74, 8)), cartChromeMat);
    topRail.rotation.z = Math.PI * 0.5;
    topRail.position.set(-0.62, 1.9, rz);
    cartGroup.add(topRail);
  }

  // SOLID, PERFECTLY SYMMETRIC ARCHED STRIPED CANVAS CANOPY ROOF!
  const cArchShape = new THREE.Shape();
  const cHalfW = 0.86;
  const cRise = 0.24;
  cArchShape.moveTo(-cHalfW, 0);
  cArchShape.quadraticCurveTo(0, cRise * 2.0, cHalfW, 0);
  cArchShape.lineTo(cHalfW, 0.055);
  cArchShape.quadraticCurveTo(0, cRise * 2.0 + 0.055, -cHalfW, 0.055);
  cArchShape.closePath();

  const cRoofGeo = trackGeo(
    new THREE.ExtrudeGeometry(cArchShape, { depth: 1.96, bevelEnabled: false, curveSegments: 20 })
  );
  const cPosAttr = cRoofGeo.attributes.position as THREE.BufferAttribute;
  const cUvAttr = cRoofGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < cPosAttr.count; i++) {
    const uz = cPosAttr.getZ(i) / 1.96;
    const vx = (cPosAttr.getX(i) + cHalfW) / (cHalfW * 2);
    cUvAttr.setXY(i, uz, vx);
  }
  cUvAttr.needsUpdate = true;
  cRoofGeo.translate(0, 0, -0.98);
  cRoofGeo.rotateY(Math.PI * 0.5);
  const canopyRoof = new THREE.Mesh(cRoofGeo, cartAwningMat);
  canopyRoof.position.set(-0.62, 1.945, 0);
  canopyRoof.castShadow = enableShadows;
  canopyRoof.receiveShadow = enableShadows;
  cartGroup.add(canopyRoof);

  // Scalloped valance flaps hanging strictly BELOW roof eave lip (no horizontal bar z-fighting!)
  const valCount = 10;
  const valSpan = 1.96;
  const valStep = valSpan / valCount;
  const valGeo = trackGeo(new THREE.CylinderGeometry(valStep * 0.5, valStep * 0.5, 0.032, 12));
  valGeo.rotateX(Math.PI * 0.5);
  for (let i = 0; i < valCount; i++) {
    const vx = -0.62 - valSpan * 0.5 + valStep * (i + 0.5);
    const vMat = i % 2 === 0 ? cartCoralMat : cartCreamMat;
    for (const vz of [-0.845, 0.845]) {
      const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(valStep - 0.002, 0.08, 0.028)), vMat);
      strip.position.set(vx, 1.885, vz);
      const disc = new THREE.Mesh(valGeo, vMat);
      disc.position.set(vx, 1.842, vz);
      cartGroup.add(strip, disc);
    }
  }
  // Cute warm fairy bulbs tucked cleanly under both eaves
  const cBulbGeo = trackGeo(new THREE.SphereGeometry(0.034, 8, 6));
  for (const bx of [-1.26, -0.62, 0.02]) {
    for (const bz of [-0.75, 0.75]) {
      const bulb = new THREE.Mesh(cBulbGeo, lanternGlowMat);
      bulb.position.set(bx, 1.86, bz);
      cartGroup.add(bulb);
    }
  }

  // Abundant artisan farm produce inside the cargo bed (slatted wooden crates + calyx tomatoes + oranges + corn + strawberries + labeled milk carrier + stitched rice sack!)
  const addArtisanCrate = (cx: number, cy: number, cz: number, ry: number, drawItems: (g: THREE.Group) => void) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    cg.rotation.y = ry;
    const base = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.035, 0.42)), cartWoodDarkMat);
    base.position.y = 0.018;
    cg.add(base);
    // 4 corner cleats
    for (const sx of [-0.23, 0.23]) {
      for (const sz of [-0.19, 0.19]) {
        const cl = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.24, 0.04)), cartWoodDarkMat);
        cl.position.set(sx, 0.12, sz);
        cg.add(cl);
      }
    }
    // 2 slatted rows around all 4 sides
    for (const sy of [0.075, 0.175]) {
      for (const sz of [-0.2, 0.2]) {
        const slatX = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.068, 0.024)), cartWoodMat);
        slatX.position.set(0, sy, sz);
        cg.add(slatX);
      }
      for (const sx of [-0.24, 0.24]) {
        const slatZ = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.024, 0.068, 0.4)), cartWoodMat);
        slatZ.position.set(sx, sy, 0);
        cg.add(slatZ);
      }
    }
    drawItems(cg);
    cartGroup.add(cg);
  };

  // Crate 1: glossy ripe tomatoes with little green calyx tops
  addArtisanCrate(-0.08, 0.63, -0.34, 0.08, (g) => {
    const tGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 8));
    const cGeo = trackGeo(new THREE.ConeGeometry(0.026, 0.025, 5));
    for (const [tx, ty, tz] of [
      [-0.12, 0.19, -0.09],
      [0.02, 0.2, -0.08],
      [0.14, 0.19, -0.05],
      [-0.08, 0.2, 0.07],
      [0.07, 0.21, 0.08],
      [0.0, 0.26, 0.0],
    ]) {
      const tom = new THREE.Mesh(tGeo, tomatoRedMat);
      tom.scale.set(1.08, 0.86, 1.08);
      tom.position.set(tx, ty, tz);
      const cap = new THREE.Mesh(cGeo, cartCalyxMat);
      cap.position.set(tx, ty + 0.06, tz);
      g.add(tom, cap);
    }
  });

  // Crate 2: plump oranges with tiny green leaf sprigs (centered safely clear of tailgate)
  addArtisanCrate(-0.64, 0.61, 0.31, -0.06, (g) => {
    const oGeo = trackGeo(new THREE.SphereGeometry(0.066, 10, 8));
    const lGeo = trackGeo(new THREE.BoxGeometry(0.045, 0.01, 0.022));
    for (const [ox, oy, oz] of [
      [-0.12, 0.19, -0.08],
      [0.02, 0.2, -0.07],
      [0.14, 0.19, -0.06],
      [-0.06, 0.2, 0.08],
      [0.09, 0.2, 0.08],
      [-0.01, 0.265, 0.01],
    ]) {
      const org = new THREE.Mesh(oGeo, cartOrangeMat);
      org.position.set(ox, oy, oz);
      g.add(org);
      if (oy > 0.22) {
        const lf = new THREE.Mesh(lGeo, cartCalyxMat);
        lf.position.set(ox + 0.02, oy + 0.065, oz);
        lf.rotation.z = 0.4;
        g.add(lf);
      }
    }
  });

  // Crate 3: golden corn cobs tucked in green husks (safely forward of rear wall x = -1.48)
  addArtisanCrate(-1.08, 0.61, -0.32, 0.08, (g) => {
    for (let i = 0; i < 4; i++) {
      const cx = -0.14 + i * 0.095;
      const cob = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.044, 0.28, 8)), cartCornMat);
      cob.rotation.x = Math.PI * 0.46;
      cob.position.set(cx, 0.2 + (i % 2) * 0.035, 0);
      const husk = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.046, 0.12, 7)), cartCalyxMat);
      husk.rotation.x = -Math.PI * 0.54;
      husk.position.set(cx, 0.18 + (i % 2) * 0.035, 0.11);
      g.add(cob, husk);
    }
  });

  // Woven wicker strawberry basket overflowing with pointed red berries + green leaf tops
  const bBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.17, 0.22, 16)), bambooMat);
  bBase.position.set(-0.58, 0.72, -0.34);
  bBase.castShadow = enableShadows;
  const bRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.24, 0.024, 8, 16)), cartWoodDarkMat);
  bRim.rotation.x = Math.PI * 0.5;
  bRim.position.set(-0.58, 0.83, -0.34);
  cartGroup.add(bBase, bRim);
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rad = i === 6 ? 0 : 0.105;
    const bx = -0.58 + Math.cos(a) * rad;
    const bz = -0.34 + Math.sin(a) * rad;
    const by = i === 6 ? 0.9 : 0.85;
    const berry = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.048, 0.095, 8)), cartBerryMat);
    berry.rotation.x = Math.PI;
    berry.position.set(bx, by, bz);
    const leafTop = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.012, 0.02, 5)), cartCalyxMat);
    leafTop.position.set(bx, by + 0.048, bz);
    cartGroup.add(berry, leafTop);
  }

  // Divided wooden milk carrier holding 4 glass milk bottles with foil caps & cream labels
  const carrier = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.1, 0.28)), cartWoodDarkMat);
  carrier.position.set(-1.12, 0.66, 0.28);
  const cHandle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.26, 0.26)), cartWoodDarkMat);
  cHandle.position.set(-1.12, 0.8, 0.28);
  cartGroup.add(carrier, cHandle);
  for (const [mx, mz] of [
    [-1.19, 0.2],
    [-1.05, 0.2],
    [-1.19, 0.36],
    [-1.05, 0.36],
  ] as const) {
    const btl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.036, 0.046, 0.24, 12)), ceramicWhiteMat);
    btl.position.set(mx, 0.78, mz);
    const lbl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.047, 0.047, 0.075, 12)), cartCoralMat);
    lbl.position.set(mx, 0.76, mz);
    const cap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.032, 0.036, 10)), cartCoralMat);
    cap.position.set(mx, 0.91, mz);
    cartGroup.add(btl, lbl, cap);
  }

  // Stitched burlap rice sack with pleated neck & hemp rope cinch
  const sack = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 16, 12)), cartSackMat);
  sack.scale.set(0.95, 1.24, 0.88);
  sack.position.set(-0.08, 0.88, 0.32);
  sack.rotation.y = Math.PI * 0.5;
  sack.castShadow = enableShadows;
  const sackNeck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.095, 0.055, 0.14, 10)), cartSackMat);
  sackNeck.position.set(-0.08, 1.18, 0.32);
  const sackTie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.065, 0.018, 6, 12)), cartCoralMat);
  sackTie.rotation.x = Math.PI * 0.5;
  sackTie.position.set(-0.08, 1.14, 0.32);
  cartGroup.add(sack, sackNeck, sackTie);

  tagYardInteractable(cartGroup, 'delivery-cart', 'Xe Giao Hàng', 'Đơn hàng');
  group.add(cartGroup);
  interactables.push(cartGroup);

  // Live animation state for stove & delivery cart
  let stoveCookingActive = false;
  let stoveReadyActive = false;
  let cartMode: DeliveryCartMode = 'parked';
  let cartPosX = cartHomeX;
  let lastElapsed = 0;

  const setStoveCooking = (active: boolean) => {
    stoveCookingActive = active;
  };
  const setStoveReadyBadge = (ready: boolean) => {
    stoveReadyActive = ready;
    stoveBadgeGroup.visible = ready;
  };
  const setCartMode = (mode: DeliveryCartMode) => {
    cartMode = mode;
    if (mode === 'parked') {
      cartPosX = cartHomeX;
      cartGroup.visible = true;
      cartGroup.position.x = cartPosX;
      cartGroup.position.y = 0;
    } else if (mode === 'leaving') {
      cartGroup.visible = true;
    } else if (mode === 'away') {
      cartPosX = -28;
      cartGroup.visible = false;
      cartGroup.position.x = cartPosX;
    } else if (mode === 'returning') {
      cartPosX = 24;
      cartGroup.visible = true;
      cartGroup.position.x = cartPosX;
    }
  };
  const getCartMode = (): DeliveryCartMode => cartMode;

  // Static right-fence flower pots & fixed garden bench removed: players can place custom yard furniture anywhere on the lawn

  // ==================== HEARTOPIA-STYLE 2-STORY STORYBOOK DREAM COTTAGE ====================
  const extHouseGroup = new THREE.Group();
  group.add(extHouseGroup);

  // Crisp luminous pure warm-ivory stucco with delicate pale river-limestone base skirt
  const hStuccoLowerTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx) => {
        ctx.fillStyle = '#FFFDF7';
        ctx.fillRect(0, 0, 512, 512);
        // Very subtle painterly warm-ivory plaster stipple (bright & clean, never muddy!)
        for (let i = 0; i < 160; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 248, 232, 0.45)' : 'rgba(244, 235, 218, 0.25)';
          ctx.beginPath();
          ctx.arc((i * 89 + 17) % 512, (i * 137 + 23) % 390, 12 + (i % 4) * 9, 0, Math.PI * 2);
          ctx.fill();
        }
        // Soft pale limestone stone-course foundation base
        ctx.fillStyle = '#EDE6D8';
        ctx.fillRect(0, 396, 512, 116);
        for (let row = 0; row < 3; row++) {
          const ry = 402 + row * 37;
          const off = (row % 2) * 38;
          for (let rx = -38; rx < 512; rx += 76) {
            ctx.fillStyle = (row + Math.floor(rx / 76)) % 2 === 0 ? '#F4EFE4' : '#E3DAC8';
            ctx.beginPath();
            ctx.roundRect(rx + off + 3, ry + 2, 70, 31, 6);
            ctx.fill();
          }
        }
        // Clean crisp water-table trim separating stucco & stone base
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 390, 512, 10);
      },
      maxAnisotropy,
      2,
      1
    )
  );
  const hStuccoUpperTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx) => {
        ctx.fillStyle = '#FFFDF8';
        ctx.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 180; i++) {
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 250, 238, 0.45)' : 'rgba(246, 238, 224, 0.22)';
          ctx.beginPath();
          ctx.arc((i * 101 + 19) % 512, (i * 149 + 11) % 512, 14 + (i % 4) * 10, 0, Math.PI * 2);
          ctx.fill();
        }
      },
      maxAnisotropy,
      2,
      1.3
    )
  );

  // Vibrant joyful Heartopia coral-terracotta scalloped barrel-tile roof texture
  const hRoofTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx) => {
        ctx.fillStyle = '#CC5D46';
        ctx.fillRect(0, 0, 512, 512);
        const rows = 9;
        const cols = 9;
        const rw = 512 / cols;
        const rh = 512 / rows;
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * (rw * 0.5);
          for (let c = -1; c <= cols; c++) {
            const shades = ['#E47357', '#ED8468', '#D8644B', '#E97A5E'];
            ctx.fillStyle = shades[(r * 2 + c + 9) % shades.length];
            ctx.beginPath();
            ctx.roundRect(c * rw + off + 2, r * rh + 2, rw - 4, rh - 5, [5, 5, 16, 16]);
            ctx.fill();
            // Bright sunlit tile crown highlight
            ctx.fillStyle = 'rgba(255, 226, 204, 0.24)';
            ctx.fillRect(c * rw + off + 8, r * rh + 6, rw - 16, 5);
            // Soft warm overlap shadow underneath each row
            ctx.fillStyle = 'rgba(130, 42, 28, 0.22)';
            ctx.fillRect(c * rw + off, (r + 1) * rh - 5, rw, 5);
          }
        }
      },
      maxAnisotropy,
      3.5,
      2.6
    )
  );

  // Crisp high-res reflective Heartopia window glass (512×512) with cerulean sky, warm lamp bokeh & pleated sheer curtains
  const hWindowTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, 512);
        grad.addColorStop(0, '#3C9AD6');
        grad.addColorStop(0.32, '#7ACAF2');
        grad.addColorStop(0.68, '#CBEFFC');
        grad.addColorStop(1, '#FFF3D4');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 512, 512);
        // Subtle warm interior pendant glow bokeh behind glass
        const bokeh = ctx.createRadialGradient(256, 310, 18, 256, 310, 165);
        bokeh.addColorStop(0, 'rgba(255, 224, 130, 0.65)');
        bokeh.addColorStop(0.6, 'rgba(255, 210, 120, 0.18)');
        bokeh.addColorStop(1, 'rgba(255, 210, 120, 0)');
        ctx.fillStyle = bokeh;
        ctx.fillRect(0, 0, 512, 512);
        // Crisp diagonal sky reflection ribbons
        ctx.fillStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.beginPath();
        ctx.moveTo(96, 0);
        ctx.lineTo(170, 0);
        ctx.lineTo(54, 512);
        ctx.lineTo(-20, 512);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.moveTo(212, 0);
        ctx.lineTo(246, 0);
        ctx.lineTo(130, 512);
        ctx.lineTo(96, 512);
        ctx.closePath();
        ctx.fill();
        // Crisp shaded white sheer lace side curtains
        const drawLace = (left: boolean) => {
          const cg = left
            ? ctx.createLinearGradient(0, 0, 148, 0)
            : ctx.createLinearGradient(512, 0, 364, 0);
          cg.addColorStop(0, 'rgba(255, 254, 250, 0.96)');
          cg.addColorStop(0.68, 'rgba(244, 240, 232, 0.88)');
          cg.addColorStop(1, 'rgba(255, 254, 250, 0.72)');
          ctx.fillStyle = cg;
          ctx.beginPath();
          if (left) {
            ctx.moveTo(0, 0);
            ctx.lineTo(148, 0);
            ctx.quadraticCurveTo(72, 235, 92, 272);
            ctx.quadraticCurveTo(118, 360, 134, 512);
            ctx.lineTo(0, 512);
          } else {
            ctx.moveTo(512, 0);
            ctx.lineTo(364, 0);
            ctx.quadraticCurveTo(440, 235, 420, 272);
            ctx.quadraticCurveTo(394, 360, 378, 512);
            ctx.lineTo(512, 512);
          }
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(178, 198, 212, 0.45)';
          ctx.lineWidth = 4;
          for (let f = 0; f < 4; f++) {
            const xTop = left ? 22 + f * 30 : 490 - f * 30;
            const xMid = left ? 16 + f * 19 : 496 - f * 19;
            const xBot = left ? 24 + f * 26 : 488 - f * 26;
            ctx.beginPath();
            ctx.moveTo(xTop, 0);
            ctx.quadraticCurveTo(xMid, 256, xBot, 512);
            ctx.stroke();
          }
        };
        drawLace(true);
        drawLace(false);
        // Rose-blush tieback ribbons + crisp little bow
        ctx.fillStyle = '#EB80A8';
        ctx.beginPath();
        ctx.roundRect(0, 256, 94, 18, 9);
        ctx.roundRect(418, 256, 94, 18, 9);
        ctx.fill();
        ctx.fillStyle = '#FFC2D9';
        ctx.beginPath();
        ctx.arc(92, 265, 13, 0, Math.PI * 2);
        ctx.arc(420, 265, 13, 0, Math.PI * 2);
        ctx.fill();
      },
      maxAnisotropy
    )
  );

  // Carved Heartopia mint-sage cottage front door texture
  const hDoorTex = trackTex(
    makeCanvasTexture(
      256,
      512,
      (ctx) => {
        ctx.fillStyle = '#4FA58B';
        ctx.fillRect(0, 0, 256, 512);
        for (let x = 0; x < 256; x += 42) {
          ctx.fillStyle = x % 84 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(24,78,62,0.08)';
          ctx.fillRect(x, 0, 42, 512);
        }
        ctx.strokeStyle = '#3B836D';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.roundRect(30, 286, 86, 180, 12);
        ctx.roundRect(140, 286, 86, 180, 12);
        ctx.stroke();
        ctx.fillStyle = '#5FB59B';
        ctx.beginPath();
        ctx.roundRect(36, 292, 74, 168, 8);
        ctx.roundRect(146, 292, 74, 168, 8);
        ctx.fill();
      },
      maxAnisotropy
    )
  );

  // Warm cream & coral brick chimney texture
  const hChimneyTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx) => {
        ctx.fillStyle = '#F5EDE0';
        ctx.fillRect(0, 0, 256, 256);
        const rh = 32;
        const rw = 64;
        for (let r = 0; r < 8; r++) {
          const off = (r % 2) * 32;
          for (let c = -1; c <= 4; c++) {
            const cols = ['#E27C62', '#D86C52', '#EC8A70', '#DB7359'];
            ctx.fillStyle = cols[(r + c + 8) % cols.length];
            ctx.beginPath();
            ctx.roundRect(c * rw + off + 3, r * rh + 3, rw - 6, rh - 6, 4);
            ctx.fill();
          }
        }
      },
      maxAnisotropy,
      1,
      1.6
    )
  );

  const hWallLowerMat = trackMat(new THREE.MeshStandardMaterial({ map: hStuccoLowerTex, roughness: 0.78 }));
  const hWallUpperMat = trackMat(new THREE.MeshStandardMaterial({ map: hStuccoUpperTex, roughness: 0.78 }));
  const hWhiteTrimMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFEFB', roughness: 0.52 }));
  const hStoneMat = trackMat(new THREE.MeshStandardMaterial({ color: '#EDE7DB', roughness: 0.84 }));
  const hRoofMat = trackMat(new THREE.MeshStandardMaterial({ map: hRoofTex, roughness: 0.66 }));
  const hRoofRidgeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#B84D38', roughness: 0.62 }));
  const hMintMat = trackMat(new THREE.MeshStandardMaterial({ color: '#53AA8F', roughness: 0.58 }));
  const hMintDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#39816B', roughness: 0.64 }));
  const hHoneyWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DBA268', roughness: 0.64 }));
  const hDoorMat = trackMat(new THREE.MeshStandardMaterial({ map: hDoorTex, roughness: 0.58 }));
  const hWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: hWindowTex,
      emissive: '#FFE8B8',
      emissiveIntensity: 0.2,
      roughness: 0.16,
      metalness: 0.1,
    })
  );
  const hShadowRecessMat = trackMat(new THREE.MeshStandardMaterial({ color: '#38464E', roughness: 0.9 }));
  const hChimneyMat = trackMat(new THREE.MeshStandardMaterial({ map: hChimneyTex, roughness: 0.8 }));
  const hBrassMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F5CB4E', metalness: 0.8, roughness: 0.22 }));
  const hWroughtIronMat = trackMat(new THREE.MeshStandardMaterial({ color: '#343A3E', metalness: 0.68, roughness: 0.36 }));
  const hBarkStemMat = trackMat(new THREE.MeshStandardMaterial({ color: '#644A32', roughness: 0.9 }));
  const hCocoaMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9E6842', roughness: 0.92 }));
  const hTerracottaPotMat = trackMat(new THREE.MeshStandardMaterial({ color: '#CD704D', roughness: 0.72 }));
  const hSoilRichMat = trackMat(new THREE.MeshStandardMaterial({ color: '#46301F', roughness: 0.96 }));
  // Rich potting soil dotted with crisp cream & tan decorative river pebbles (unmistakable from above!)
  const hPotSoilTex = trackTex(
    makeCanvasTexture(
      128,
      128,
      (ctx) => {
        ctx.fillStyle = '#4A3321';
        ctx.fillRect(0, 0, 128, 128);
        // Dark loam texture flecks
        for (let i = 0; i < 90; i++) {
          const sx = (i * 47 + 13) % 128;
          const sy = (i * 73 + 29) % 128;
          ctx.fillStyle = i % 3 === 0 ? '#322013' : i % 3 === 1 ? '#614630' : '#3C2819';
          ctx.beginPath();
          ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
          ctx.fill();
        }
        // Decorative river pebbles (cream, warm stone, soft grey)
        const pebCols = ['#ECE4D4', '#D7CCB7', '#BFB4A0', '#F5EFE3', '#C9B399'];
        for (let i = 0; i < 42; i++) {
          const px = 8 + ((i * 37 + 11) % 112);
          const py = 8 + ((i * 59 + 19) % 112);
          const rx = 4 + (i % 5);
          const ry = 3 + ((i * 3) % 4);
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate((i * 1.1) % Math.PI);
          ctx.fillStyle = 'rgba(20,12,6,0.45)';
          ctx.beginPath();
          ctx.ellipse(1, 1.5, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = pebCols[i % pebCols.length];
          ctx.beginPath();
          ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath();
          ctx.ellipse(-rx * 0.25, -ry * 0.25, rx * 0.45, ry * 0.35, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      },
      maxAnisotropy
    )
  );
  const hPotSoilMat = trackMat(new THREE.MeshStandardMaterial({ map: hPotSoilTex, roughness: 0.9 }));

  // Rich natural multi-tone 3D clay botanical greens (cozy Heartopia palette!)
  const hLeafDeepMat = trackMat(new THREE.MeshStandardMaterial({ color: '#2E7D41', roughness: 0.68 }));
  const hLeafMidMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4AA854', roughness: 0.62 }));
  const hLeafLightMat = trackMat(new THREE.MeshStandardMaterial({ color: '#78C864', roughness: 0.58 }));
  // Delicate pastel sculpted floral palette
  const hRosePinkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F476A8', roughness: 0.48 }));
  const hRoseBlushMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FDB9D1', roughness: 0.46 }));
  const hRosePeachMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FB9B72', roughness: 0.48 }));
  const hRoseCoralMat = trackMat(new THREE.MeshStandardMaterial({ color: '#EE6466', roughness: 0.5 }));
  const hPetalCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFBF0', roughness: 0.46 }));
  const hPetalLilacMat = trackMat(new THREE.MeshStandardMaterial({ color: '#B590E8', roughness: 0.48 }));
  const hPetalLavenderMat = trackMat(new THREE.MeshStandardMaterial({ color: '#D9C2F7', roughness: 0.48 }));
  const hPetalGoldMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFD245', roughness: 0.42 }));
  const hPetalButterMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFEA85', roughness: 0.44 }));

  // Lightweight shared plump 3D clay botanical geometries (low poly, smooth & tactile!)
  const hClayLeafGeo = trackGeo(new THREE.SphereGeometry(0.056, 7, 5));
  hClayLeafGeo.scale(0.62, 0.24, 1.38);
  hClayLeafGeo.translate(0, 0, 0.058); // Pivot cleanly at leaf stem base!
  const hSucculentLeafGeo = trackGeo(new THREE.SphereGeometry(0.048, 7, 5));
  hSucculentLeafGeo.scale(0.64, 0.28, 1.32);
  hSucculentLeafGeo.translate(0, 0, 0.048); // Plump spoon-shaped succulent leaf!
  const hClayPuffGeo = trackGeo(new THREE.IcosahedronGeometry(0.105, 1));
  const hPetalGeo = trackGeo(new THREE.SphereGeometry(0.032, 7, 5));
  const hStamenGeo = trackGeo(new THREE.SphereGeometry(0.019, 6, 5));
  const hVineBudGeo = trackGeo(new THREE.SphereGeometry(0.022, 6, 5));
  const hLeafMats = [hLeafDeepMat, hLeafMidMat, hLeafLightMat];
  const hFlowerPalette = [
    hRosePinkMat,
    hRoseBlushMat,
    hRosePeachMat,
    hPetalCreamMat,
    hRoseCoralMat,
    hPetalButterMat,
  ];

  // Helper: plump radiating 3D clay leaf fan tuft (zero flat 2D planes!)
  const buildLeafFan = (count: number, scale = 1.0, seed = 0): THREE.Group => {
    const fg = new THREE.Group();
    const n = Math.max(3, Math.min(7, count));
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + seed * 0.55;
      const pivot = new THREE.Group();
      pivot.rotation.y = a;
      const leaf = new THREE.Mesh(hClayLeafGeo, hLeafMats[(i + seed) % hLeafMats.length]);
      leaf.scale.setScalar(scale * (0.85 + (i % 3) * 0.14));
      leaf.rotation.x = -0.35 - (i % 2) * 0.34;
      pivot.add(leaf);
      fg.add(pivot);
    }
    return fg;
  };

  // Helper: delicate thin-petaled 3D garden rose bloom
  const buildRoseBloom = (petalMat: THREE.Material, scale = 1.0): THREE.Group => {
    const rg = new THREE.Group();
    rg.scale.setScalar(scale * 0.78);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.rotation.y = a;
      const p = new THREE.Mesh(hPetalGeo, petalMat);
      p.scale.set(0.76, 0.16, 1.15);
      p.position.set(0, 0.006, 0.024);
      p.rotation.x = -0.34;
      pivot.add(p);
      rg.add(pivot);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const pivot = new THREE.Group();
      pivot.rotation.y = a;
      const ip = new THREE.Mesh(hPetalGeo, petalMat);
      ip.scale.set(0.52, 0.18, 0.78);
      ip.position.set(0, 0.017, 0.012);
      ip.rotation.x = -0.62;
      pivot.add(ip);
      rg.add(pivot);
    }
    const heart = new THREE.Mesh(hStamenGeo, hPetalGoldMat);
    heart.scale.set(0.62, 0.48, 0.62);
    heart.position.y = 0.02;
    rg.add(heart);
    return rg;
  };

  // Helper: crisp airy thin-petaled 6-petal daisy blossom
  const buildDaisyBloom = (petalMat: THREE.Material, scale = 1.0): THREE.Group => {
    const dg = new THREE.Group();
    dg.scale.setScalar(scale * 0.8);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pivot = new THREE.Group();
      pivot.rotation.y = a;
      const p = new THREE.Mesh(hPetalGeo, petalMat);
      p.scale.set(0.36, 0.12, 1.18);
      p.position.set(0, 0.002, 0.028);
      p.rotation.x = -0.14;
      pivot.add(p);
      dg.add(pivot);
    }
    const core = new THREE.Mesh(hStamenGeo, hPetalGoldMat);
    core.scale.set(0.7, 0.45, 0.7);
    core.position.y = 0.008;
    dg.add(core);
    return dg;
  };

  // Helper: tiny cute upright 3D lavender sprig
  const buildLavenderSprig = (scale = 1.0, mat: THREE.Material = hPetalLilacMat): THREE.Group => {
    const lg = new THREE.Group();
    lg.scale.setScalar(scale);
    const stem = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.007, 0.01, 0.19, 5)), hLeafDeepMat);
    stem.position.y = 0.095;
    lg.add(stem);
    for (let i = 0; i < 4; i++) {
      const bud = new THREE.Mesh(hVineBudGeo, i % 2 === 0 ? mat : hPetalLavenderMat);
      bud.scale.set(0.85, 1.25, 0.85);
      bud.position.set((i % 2 === 0 ? 1 : -1) * 0.012, 0.125 + i * 0.026, 0);
      lg.add(bud);
    }
    return lg;
  };

  // Helper: genuine curved 3D hanging ivy & wisteria vine with plump clay leaves & tapered blossom beads!
  const buildTrailingVine = (length: number, bloomMat: THREE.Material, seed = 0): THREE.Group => {
    const vg = new THREE.Group();
    const sway = (seed % 2 === 0 ? 1 : -1) * 0.045;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(sway * 0.5, -length * 0.3, 0.045),
      new THREE.Vector3(-sway * 0.4, -length * 0.68, 0.055),
      new THREE.Vector3(sway * 0.3, -length, 0.04),
    ]);
    vg.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 8, 0.0075, 5, false)), hLeafDeepMat));
    const leafPairs = Math.max(3, Math.min(6, Math.round(length / 0.075)));
    for (let i = 1; i <= leafPairs; i++) {
      const t = i / (leafPairs + 0.5);
      const pt = curve.getPoint(t);
      const sc = 0.64 - t * 0.24;
      for (const side of [-1, 1]) {
        const pivot = new THREE.Group();
        pivot.position.copy(pt);
        pivot.rotation.y = side * 0.88 + (i % 2) * 0.2;
        const leaf = new THREE.Mesh(hClayLeafGeo, hLeafMats[(i + (side > 0 ? 1 : 0)) % 3]);
        leaf.scale.set(sc * 0.82, sc, sc * 0.92);
        leaf.rotation.x = 0.55;
        pivot.add(leaf);
        vg.add(pivot);
      }
      if (i >= 2 && (i % 2 === 0 || length > 0.38)) {
        const bud = new THREE.Mesh(hVineBudGeo, i % 2 === 0 ? bloomMat : hPetalLavenderMat);
        bud.scale.setScalar(0.88 - t * 0.32);
        bud.position.set(pt.x, pt.y - 0.018, pt.z + 0.018);
        vg.add(bud);
      }
    }
    return vg;
  };

  // Helper: delicate airy English-garden window box with slender stems, layered foliage & buds
  const addHeartopiaFlowers = (
    parent: THREE.Object3D,
    spanW: number,
    y: number,
    z: number,
    count: number,
    trailingCount = 0,
    trailingLen = 0.24
  ) => {
    const fg = new THREE.Group();
    fg.position.set(0, y, z);
    const stemGeo = trackGeo(new THREE.CylinderGeometry(0.0055, 0.0075, 0.12, 5));
    const num = Math.max(4, count + 2);
    for (let i = 0; i < num; i++) {
      const t = num === 1 ? 0.5 : i / (num - 1);
      const fx = (t - 0.5) * spanW * 0.92;
      const fz = Math.sin(i * 2.3) * 0.032;
      // Airy low foliage tuft filling the soil box naturally
      const fan = buildLeafFan(4, 0.58 + (i % 2) * 0.12, i);
      fan.position.set(fx, 0.008, fz);
      fg.add(fan);
      // Slender green stem holding each delicate bloom
      const stemH = 0.08 + (i % 3) * 0.032;
      const stem = new THREE.Mesh(stemGeo, hLeafDeepMat);
      stem.scale.y = stemH / 0.12;
      stem.position.set(fx, stemH * 0.5, fz);
      stem.rotation.z = ((i % 2 === 0 ? 1 : -1) * 0.08);
      fg.add(stem);
      const topX = fx - Math.sin(stem.rotation.z) * stemH * 0.5;
      const bloomCol = hFlowerPalette[i % hFlowerPalette.length];
      if (i % 2 === 0) {
        const rose = buildRoseBloom(bloomCol, 0.86 + (i % 3) * 0.1);
        rose.position.set(topX, stemH, fz + 0.01);
        rose.rotation.x = 0.28;
        fg.add(rose);
      } else {
        const daisy = buildDaisyBloom(i % 3 === 1 ? hPetalCreamMat : bloomCol, 0.88);
        daisy.position.set(topX, stemH - 0.005, fz + 0.012);
        daisy.rotation.x = 0.3;
        fg.add(daisy);
      }
      // Tiny airy baby's-breath / lilac buds between blooms
      if (i % 2 === 1) {
        const lav = buildLavenderSprig(0.68, i % 3 === 1 ? hPetalLilacMat : hPetalCreamMat);
        lav.position.set(fx + 0.032, 0.0, fz - 0.024);
        lav.rotation.z = i % 4 === 1 ? 0.18 : -0.18;
        fg.add(lav);
      }
    }
    const tNum = Math.min(3, trailingCount);
    for (let k = 0; k < tNum; k++) {
      const tx = tNum === 1 ? 0 : ((k / (tNum - 1)) - 0.5) * spanW * 0.72;
      const vine = buildTrailingVine(
        trailingLen * (0.85 + (k % 2) * 0.28),
        hFlowerPalette[(k + 1) % hFlowerPalette.length],
        k
      );
      vine.position.set(tx, -0.005, 0.08);
      fg.add(vine);
    }
    parent.add(fg);
  };

  // Helper: cute cozy 3D sculpted clay flowering shrub (organic multi-puff cluster + roses & daisies!)
  const buildLushShrub = (scale = 1.0, seed = 0): THREE.Group => {
    const sg = new THREE.Group();
    sg.scale.setScalar(scale);
    const puffs: [number, number, number, number, number, number][] = [
      [0, 0.21, 0, 1.45, 1.15, 1.25],
      [-0.14, 0.15, 0.05, 1.1, 0.95, 1.02],
      [0.15, 0.16, -0.04, 1.08, 0.98, 1.0],
      [-0.06, 0.3, -0.05, 1.05, 0.92, 0.98],
      [0.08, 0.27, 0.08, 0.95, 0.88, 0.95],
    ];
    puffs.forEach(([px, py, pz, sx, sy, sz], i) => {
      const p = new THREE.Mesh(hClayPuffGeo, hLeafMats[(i + seed) % 3]);
      p.scale.set(sx, sy, sz);
      p.position.set(px, py, pz);
      p.rotation.set(i * 0.4, seed * 0.7 + i * 1.1, 0);
      p.castShadow = enableShadows;
      sg.add(p);
    });
    const baseFan = buildLeafFan(6, 1.15, seed);
    baseFan.position.y = 0.05;
    sg.add(baseFan);
    const blPositions: [number, number, number, number, boolean][] = [
      [0.04, 0.38, 0.06, 0.1, true],
      [-0.15, 0.24, 0.12, 0.42, true],
      [0.17, 0.23, 0.1, 0.38, false],
      [-0.04, 0.27, 0.16, 0.55, false],
    ];
    blPositions.forEach(([bx, by, bz, rx, isRose], i) => {
      const bl = isRose
        ? buildRoseBloom(hFlowerPalette[(i + seed) % hFlowerPalette.length], 1.02)
        : buildDaisyBloom(i % 2 === 0 ? hPetalCreamMat : hPetalButterMat, 1.05);
      bl.position.set(bx, by, bz);
      bl.rotation.x = rx;
      sg.add(bl);
    });
    return sg;
  };

  // Helper: low raised limestone garden flower bed (never clips into house walls or window boxes!)
  const buildGroundFlowerBed = (w: number, d: number, count: number, seed = 0): THREE.Group => {
    const bg = new THREE.Group();
    const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.13, d)), hStoneMat);
    curb.position.y = 0.065;
    curb.castShadow = enableShadows;
    curb.receiveShadow = enableShadows;
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.06, 0.032, d + 0.06)), hWhiteTrimMat);
    cap.position.y = 0.138;
    const soil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.12, 0.04, d - 0.12)), hPotSoilMat);
    soil.position.y = 0.138;
    bg.add(curb, cap, soil);
    addHeartopiaFlowers(bg, w * 0.82, 0.155, 0.0, count, 0, 0);
    return bg;
  };

  // Helper: natural diamond-lattice climbing rose trellis with 3 graceful weaving canes, crisp leaves & delicate roses
  const buildClimbingRoseTrellis = (seed = 0): THREE.Group => {
    const tg = new THREE.Group();
    const baseBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.24, 0.22)), hWhiteTrimMat);
    baseBox.position.set(0, 0.12, 0.04);
    baseBox.castShadow = enableShadows;
    const baseLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.036, 0.26)), hHoneyWoodMat);
    baseLip.position.set(0, 0.25, 0.04);
    const baseSoil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.03, 0.18)), hSoilRichMat);
    baseSoil.position.set(0, 0.248, 0.04);
    tg.add(baseBox, baseLip, baseSoil);

    const postGeo = trackGeo(new THREE.BoxGeometry(0.032, 2.28, 0.032));
    const pL = new THREE.Mesh(postGeo, hWhiteTrimMat);
    pL.position.set(-0.22, 1.38, 0);
    const pR = pL.clone();
    pR.position.x = 0.22;
    const topBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.036, 0.036)), hWhiteTrimMat);
    topBar.position.set(0, 2.52, 0);
    tg.add(pL, pR, topBar);
    for (let r = 0; r < 6; r++) {
      const yBase = 0.42 + r * 0.34;
      const d1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.52, 0.014, 0.018)), hWhiteTrimMat);
      d1.position.set(0, yBase + 0.15, 0);
      d1.rotation.z = 0.62;
      const d2 = d1.clone();
      d2.rotation.z = -0.62;
      tg.add(d1, d2);
    }

    // 3 graceful weaving woody rose canes (heavier at bottom, tapering with natural organic curves)
    const mainCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.24, 0.04),
      new THREE.Vector3(0.12, 0.66, 0.068),
      new THREE.Vector3(-0.14, 1.18, 0.072),
      new THREE.Vector3(0.12, 1.72, 0.066),
      new THREE.Vector3(-0.06, 2.22, 0.052),
      new THREE.Vector3(0.04, 2.48, 0.044),
    ]);
    const shootL = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.02, 0.32, 0.048),
      new THREE.Vector3(-0.18, 0.84, 0.068),
      new THREE.Vector3(-0.06, 1.44, 0.072),
      new THREE.Vector3(-0.19, 1.98, 0.06),
    ]);
    const shootR = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.1, 0.82, 0.064),
      new THREE.Vector3(0.21, 1.32, 0.076),
      new THREE.Vector3(0.08, 1.88, 0.072),
      new THREE.Vector3(0.18, 2.3, 0.055),
    ]);
    tg.add(
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(mainCurve, 26, 0.014, 6, false)), hBarkStemMat),
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(shootL, 18, 0.01, 5, false)), hBarkStemMat),
      new THREE.Mesh(trackGeo(new THREE.TubeGeometry(shootR, 16, 0.009, 5, false)), hBarkStemMat)
    );

    const decorateCane = (curve: THREE.CatmullRomCurve3, steps: number, offsetSeed: number) => {
      for (let i = 1; i <= steps; i++) {
        const t = i / (steps + 0.4);
        const pt = curve.getPoint(t);
        const sc = 0.78 - t * 0.24;
        for (const sd of [-1, 1]) {
          const lf = new THREE.Mesh(hClayLeafGeo, hLeafMats[(i + offsetSeed + (sd > 0 ? 1 : 0)) % 3]);
          lf.scale.set(sc * 0.78, sc, sc * 0.92);
          lf.position.set(pt.x + sd * 0.014, pt.y, pt.z + 0.01);
          lf.rotation.set(0.38, sd * 1.15 + (i % 2) * 0.25, sd * 0.28);
          tg.add(lf);
        }
        if (i % 2 === 0 && i >= 2) {
          const rose = buildRoseBloom(
            (i + offsetSeed) % 3 === 0 ? hPetalCreamMat : (i + offsetSeed) % 2 === 0 ? hRoseBlushMat : hRosePinkMat,
            0.84 - t * 0.14
          );
          rose.position.set(pt.x + (i % 4 === 0 ? 0.04 : -0.04), pt.y + 0.015, pt.z + 0.048);
          rose.rotation.set(Math.PI * 0.4, (i % 3 - 1) * 0.2, 0);
          tg.add(rose);
        } else if (i >= 3 && i % 3 === 0) {
          const bud = buildDaisyBloom(hPetalCreamMat, 0.62);
          bud.position.set(pt.x + 0.045, pt.y - 0.015, pt.z + 0.042);
          bud.rotation.x = Math.PI * 0.46;
          tg.add(bud);
        }
      }
    };
    decorateCane(mainCurve, 13, seed);
    decorateCane(shootL, 8, seed + 2);
    decorateCane(shootR, 7, seed + 5);

    const baseTuft = buildLeafFan(6, 0.85, seed);
    baseTuft.position.set(0, 0.26, 0.05);
    tg.add(baseTuft);
    return tg;
  };

  // Helper: 10/10 EXQUISITE wrought-iron hanging flower basket with fluted plate, link chains, wire cage & billowing English-garden blooms!
  const buildHangingFlowerBasket = (seed = 0): THREE.Group => {
    const hg = new THREE.Group();
    // Fluted forged-iron wall plate with pointed finial tips & twin brass rosettes
    const plate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.082, 0.42, 0.024)), hWroughtIronMat);
    plate.position.set(0, 0.02, 0.012);
    const tipTop = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.044, 0.08, 4)), hWroughtIronMat);
    tipTop.position.set(0, 0.26, 0.014);
    const tipBot = tipTop.clone();
    tipBot.rotation.z = Math.PI;
    tipBot.position.y = -0.22;
    hg.add(plate, tipTop, tipBot);
    for (const by of [-0.14, 0.18]) {
      const bolt = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 6)), hBrassMat);
      bolt.position.set(0, by, 0.028);
      hg.add(bolt);
    }
    // Sweeping forged arm + inner leaf-scroll brace + swivel brass hook
    const armCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.14, 0.02),
      new THREE.Vector3(0, 0.19, 0.24),
      new THREE.Vector3(0, 0.14, 0.45),
      new THREE.Vector3(0, 0.2, 0.51),
    ]);
    const arm = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(armCurve, 16, 0.014, 7, false)), hWroughtIronMat);
    arm.castShadow = enableShadows;
    const scrollCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.14, 0.02),
      new THREE.Vector3(0, -0.09, 0.17),
      new THREE.Vector3(0, 0.06, 0.21),
      new THREE.Vector3(0, 0.145, 0.37),
    ]);
    const scroll = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(scrollCurve, 16, 0.011, 6, false)), hWroughtIronMat);
    const scrollCurl = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.042, 0.008, 6, 14)), hWroughtIronMat);
    scrollCurl.rotation.y = Math.PI * 0.5;
    scrollCurl.position.set(0, 0.075, 0.12);
    hg.add(arm, scroll, scrollCurl);

    const hookPos = new THREE.Vector3(0, 0.1, 0.41);
    const hookSwivel = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.018, 8, 6)), hBrassMat);
    hookSwivel.position.set(0, 0.125, 0.41);
    const ring = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.028, 0.008, 7, 14)), hBrassMat);
    ring.position.copy(hookPos);
    hg.add(hookSwivel, ring);

    const bowlCenterY = -0.34;
    const bowlCenterZ = 0.41;
    const rimRadius = 0.2;
    // 3 segmented delicate brass link chains (rod + beaded links + rim eye rings!)
    for (let c = 0; c < 3; c++) {
      const a = (c / 3) * Math.PI * 2 + 0.35;
      const pStart = new THREE.Vector3(0, hookPos.y - 0.02, hookPos.z);
      const pEnd = new THREE.Vector3(
        Math.cos(a) * (rimRadius - 0.008),
        bowlCenterY + 0.095,
        bowlCenterZ + Math.sin(a) * (rimRadius - 0.008)
      );
      const chCurve = new THREE.LineCurve3(pStart, pEnd);
      hg.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(chCurve, 2, 0.005, 5, false)), hBrassMat));
      for (let lnk = 1; lnk <= 4; lnk++) {
        const lp = chCurve.getPoint(lnk / 5);
        const bead = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.012, 0.004, 5, 8)), hBrassMat);
        bead.position.copy(lp);
        bead.rotation.y = a + lnk * 1.1;
        hg.add(bead);
      }
      const eye = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.018, 0.005, 6, 10)), hBrassMat);
      eye.position.copy(pEnd);
      hg.add(eye);
    }

    // Woven cocoa bowl + external wrought-iron wire meridian cage + double hoops + scalloped terracotta collar + bottom acorn finial!
    const bowlGeo = trackGeo(new THREE.SphereGeometry(rimRadius - 0.006, 18, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5));
    const bowl = new THREE.Mesh(bowlGeo, hCocoaMat);
    bowl.scale.set(1, 0.8, 1);
    bowl.position.set(0, bowlCenterY + 0.09, bowlCenterZ);
    bowl.castShadow = enableShadows;
    const rimBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(rimRadius, 0.014, 8, 20)), hWroughtIronMat);
    rimBand.rotation.x = Math.PI * 0.5;
    rimBand.position.set(0, bowlCenterY + 0.09, bowlCenterZ);
    const midBand = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(rimRadius * 0.84, 0.008, 6, 20)), hWroughtIronMat);
    midBand.rotation.x = Math.PI * 0.5;
    midBand.position.set(0, bowlCenterY + 0.008, bowlCenterZ);
    const rimClay = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(rimRadius - 0.012, 0.016, 7, 18)), hTerracottaPotMat);
    rimClay.rotation.x = Math.PI * 0.5;
    rimClay.position.set(0, bowlCenterY + 0.075, bowlCenterZ);
    const soilDisk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rimRadius - 0.015, rimRadius - 0.04, 0.04, 14)), hSoilRichMat);
    soilDisk.position.set(0, bowlCenterY + 0.085, bowlCenterZ);
    const botFinial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.028, 0.058, 8)), hBrassMat);
    botFinial.rotation.x = Math.PI;
    botFinial.position.set(0, bowlCenterY - 0.092, bowlCenterZ);
    hg.add(bowl, rimBand, midBand, rimClay, soilDisk, botFinial);

    // Curved meridian wire cage ribs hugging the outside of the bowl
    for (let m = 0; m < 6; m++) {
      const ma = (m / 6) * Math.PI * 2;
      const ribCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(ma) * rimRadius, bowlCenterY + 0.09, bowlCenterZ + Math.sin(ma) * rimRadius),
        new THREE.Vector3(Math.cos(ma) * (rimRadius * 0.86), bowlCenterY + 0.0, bowlCenterZ + Math.sin(ma) * (rimRadius * 0.86)),
        new THREE.Vector3(0, bowlCenterY - 0.072, bowlCenterZ),
      ]);
      hg.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(ribCurve, 8, 0.006, 5, false)), hWroughtIronMat));
    }

    // Lush sculpted 3D clay floral mound: plump foliage cushion + layered roses + daisies + lavender + curved 3D vines!
    const flowerCrown = new THREE.Group();
    flowerCrown.position.set(0, bowlCenterY + 0.092, bowlCenterZ);
    // Lush leafy 3D foliage base nestled cleanly inside rim (pointed leaves, zero round blobs!)
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed * 0.35;
      const fan = buildLeafFan(4, 0.85, i + seed);
      fan.position.set(Math.cos(a) * 0.095, 0.03, Math.sin(a) * 0.095);
      fan.rotation.y = a;
      flowerCrown.add(fan);
    }
    const baseLeaves = buildLeafFan(7, 1.12, seed);
    baseLeaves.position.y = 0.04;
    flowerCrown.add(baseLeaves);
    // Ring of 6 alternating sculpted 3D roses & daisies around the rim
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + seed * 0.5;
      const bl =
        i % 2 === 0
          ? buildRoseBloom(hFlowerPalette[(i + seed) % hFlowerPalette.length], 1.12)
          : buildDaisyBloom(i === 1 ? hPetalCreamMat : hPetalButterMat, 1.08);
      bl.position.set(Math.cos(a) * 0.145, 0.082 + (i % 2) * 0.014, Math.sin(a) * 0.145);
      bl.rotation.set(Math.sin(a) * 0.45, -a, -Math.cos(a) * 0.45);
      flowerCrown.add(bl);
    }
    // Elevated hero roses & airy purple lavender sprigs forming a charming dome
    const centerRose = buildRoseBloom(seed % 2 === 0 ? hRosePinkMat : hRosePeachMat, 1.32);
    centerRose.position.set(0, 0.145, 0);
    flowerCrown.add(centerRose);
    for (let l = 0; l < 3; l++) {
      const la = (l / 3) * Math.PI * 2 + 0.4 + seed * 0.6;
      const lav = buildLavenderSprig(0.95, l % 2 === 0 ? hPetalLilacMat : hRoseBlushMat);
      lav.position.set(Math.cos(la) * 0.075, 0.06, Math.sin(la) * 0.075);
      lav.rotation.set(Math.sin(la) * 0.25, 0, -Math.cos(la) * 0.25);
      flowerCrown.add(lav);
    }

    // 5 graceful curved 3D cascading ivy & blossom tendrils draping cleanly outside the iron cage!
    for (let v = 0; v < 5; v++) {
      const a = (v / 5) * Math.PI * 2 + 0.25 + seed * 0.4;
      const tVine = buildTrailingVine(
        0.28 + (v % 3) * 0.075,
        hFlowerPalette[(v + seed + 1) % hFlowerPalette.length],
        v + seed
      );
      tVine.position.set(Math.cos(a) * (rimRadius + 0.008), 0.005, Math.sin(a) * (rimRadius + 0.008));
      tVine.rotation.y = -a + Math.PI * 0.5;
      flowerCrown.add(tVine);
    }
    hg.add(flowerCrown);
    return hg;
  };

  // Helper: crisp architectural Heartopia cottage window with recessed shadow depth, pediment crown, shutter dogs & brass hinges!
  const addHeartopiaWindow = (
    parent: THREE.Group,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
    rotY: number,
    withFlowerBox: boolean,
    withShutters = false
  ) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    // Deep dark shadow recess frame + reflective glass pane
    const recess = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.04)), hShadowRecessMat);
    recess.position.z = 0.01;
    const pane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.14, h - 0.14, 0.03)), hWindowMat);
    pane.position.z = 0.028;
    wg.add(recess, pane);

    // Subtle 3D outer casing + fine beveled cross mullions + upper transom bar
    const mV = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.034, h - 0.12, 0.036)), hWhiteTrimMat);
    mV.position.set(0, 0, 0.054);
    const mH = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.12, 0.034, 0.036)), hWhiteTrimMat);
    mH.position.set(0, 0.08, 0.054);
    const mTransom = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w - 0.12, 0.022, 0.034)), hWhiteTrimMat);
    mTransom.position.set(0, h * 0.28, 0.054);

    const hFrameGeo = trackGeo(new THREE.BoxGeometry(w + 0.08, 0.075, 0.1));
    const vFrameGeo = trackGeo(new THREE.BoxGeometry(0.08, h + 0.05, 0.1));
    const topF = new THREE.Mesh(hFrameGeo, hWhiteTrimMat);
    topF.position.set(0, h * 0.5 + 0.015, 0.05);
    topF.castShadow = enableShadows;
    const crownNeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.16, 0.038, 0.125)), hWhiteTrimMat);
    crownNeck.position.set(0, h * 0.5 + 0.068, 0.06);
    const crownCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.28, 0.068, 0.165)), hWhiteTrimMat);
    crownCap.position.set(0, h * 0.5 + 0.115, 0.075);
    crownCap.castShadow = enableShadows;
    // Decorative centered pediment keystone
    const keystone = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.115)), hWhiteTrimMat);
    keystone.position.set(0, h * 0.5 + 0.075, 0.065);

    const botSill = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.24, 0.078, 0.175)), hWhiteTrimMat);
    botSill.position.set(0, -h * 0.5 - 0.025, 0.082);
    botSill.castShadow = enableShadows;
    const leftF = new THREE.Mesh(vFrameGeo, hWhiteTrimMat);
    leftF.position.set(-w * 0.5, 0, 0.05);
    const rightF = new THREE.Mesh(vFrameGeo, hWhiteTrimMat);
    rightF.position.set(w * 0.5, 0, 0.05);
    wg.add(mV, mH, mTransom, topF, crownNeck, crownCap, keystone, botSill, leftF, rightF);

    for (const side of [-1, 1]) {
      const corb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.075, 0.11, 0.12)), hWhiteTrimMat);
      corb.position.set(side * (w * 0.42), -h * 0.5 - 0.105, 0.07);
      corb.castShadow = enableShadows;
      wg.add(corb);
    }

    if (withShutters) {
      const shW = 0.29;
      const shGeo = trackGeo(new THREE.BoxGeometry(shW, h + 0.04, 0.046));
      const frameGeo = trackGeo(new THREE.BoxGeometry(shW + 0.03, 0.045, 0.052));
      const slatG = trackGeo(new THREE.BoxGeometry(shW - 0.07, 0.026, 0.06));
      const hingeG = trackGeo(new THREE.BoxGeometry(0.068, 0.028, 0.056));
      for (const side of [-1, 1]) {
        const sx = side * (w * 0.5 + 0.2);
        const sh = new THREE.Mesh(shGeo, hMintMat);
        sh.position.set(sx, 0, 0.034);
        sh.castShadow = enableShadows;
        const shTop = new THREE.Mesh(frameGeo, hMintDarkMat);
        shTop.position.set(sx, h * 0.5, 0.036);
        const shBot = shTop.clone();
        shBot.position.y = -h * 0.5;
        wg.add(sh, shTop, shBot);
        // Cute small cream diamond medallion in upper panel
        const diam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.072, 0.072, 0.06)), hPetalCreamMat);
        diam.rotation.z = Math.PI * 0.25;
        diam.position.set(sx, h * 0.28, 0.038);
        wg.add(diam);
        for (let l = -2; l <= 0; l++) {
          const slat = new THREE.Mesh(slatG, hMintDarkMat);
          slat.position.set(sx, l * (h * 0.16), 0.036);
          slat.rotation.x = 0.24;
          wg.add(slat);
        }
        // Brass hinges on inner edge + matte-black S-scroll shutter dog on outer bottom corner
        for (const hy of [-h * 0.32, h * 0.32]) {
          const hg = new THREE.Mesh(hingeG, hBrassMat);
          hg.position.set(side * (w * 0.5 + 0.065), hy, 0.036);
          wg.add(hg);
        }
        const dog = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.11, 0.04)), hWroughtIronMat);
        dog.rotation.z = side * 0.35;
        dog.position.set(side * (w * 0.5 + 0.29), -h * 0.36, 0.065);
        wg.add(dog);
      }
    }

    if (withFlowerBox) {
      const bw = w * 0.96;
      const boxY = -h * 0.5 - 0.155;
      const box = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, 0.16, 0.24)), hWhiteTrimMat);
      box.position.set(0, boxY, 0.14);
      box.castShadow = enableShadows;
      const boxLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw + 0.07, 0.036, 0.27)), hHoneyWoodMat);
      boxLip.position.set(0, boxY + 0.082, 0.14);
      const boxSoil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw - 0.08, 0.03, 0.19)), hSoilRichMat);
      boxSoil.position.set(0, boxY + 0.09, 0.14);
      // Dark wrought-iron decorative box straps
      for (const sx of [-bw * 0.38, bw * 0.38]) {
        const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.032, 0.175, 0.256)), hWroughtIronMat);
        strap.position.set(sx, boxY, 0.14);
        wg.add(strap);
      }
      wg.add(box, boxLip, boxSoil);
      addHeartopiaFlowers(wg, bw * 0.86, boxY + 0.106, 0.16, 6, 3, 0.22);
    }
    parent.add(wg);
  };

  // ---------------- GROUND FLOOR ----------------
  const gfBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.6, 2.52, 6.2)), hWallLowerMat);
  gfBox.position.set(0, 1.26, -3.1);
  gfBox.castShadow = enableShadows;
  gfBox.receiveShadow = enableShadows;
  extHouseGroup.add(gfBox);

  // Refined subtle white stone corner quoins (flush architectural relief, never chunky!)
  const quoinGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.19, 0.18));
  const quoinWideGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.19, 0.24));
  for (const [cx, cz] of [
    [-4.24, -0.04],
    [4.24, -0.04],
    [-4.24, -6.16],
    [4.24, -6.16],
  ] as const) {
    for (let qi = 0; qi < 8; qi++) {
      const q = new THREE.Mesh(qi % 2 === 0 ? quoinGeo : quoinWideGeo, hWhiteTrimMat);
      q.position.set(cx, 0.15 + qi * 0.31, cz);
      extHouseGroup.add(q);
    }
  }

  // ---------------- ENCHANTING FRONT ARCH PORCH PORTICO (ZERO BALCONY CLIPPING!) ----------------
  // Two-step pale limestone stoop + coral welcome mat
  const stoopBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.46, 0.075, 1.18)), hStoneMat);
  stoopBase.position.set(0, 0.038, 0.59);
  stoopBase.receiveShadow = enableShadows;
  const stoopTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.12, 0.08, 0.9)), hWhiteTrimMat);
  stoopTop.position.set(0, 0.082, 0.45);
  stoopTop.receiveShadow = enableShadows;
  const welcomeMatMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.98, 0.02, 0.44)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#E87C61', roughness: 0.9 }))
  );
  welcomeMatMesh.position.set(0, 0.132, 0.5);
  extHouseGroup.add(stoopBase, stoopTop, welcomeMatMesh);

  // Turned white porch columns supporting low clean coral portico canopy strictly BELOW balcony trim (y=2.62)
  for (const px of [-1.06, 1.06]) {
    const cPlinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.22, 0.24)), hStoneMat);
    cPlinth.position.set(px, 0.18, 0.96);
    const cShaft = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.068, 0.08, 1.84, 12)), hWhiteTrimMat);
    cShaft.position.set(px, 1.2, 0.96);
    cShaft.castShadow = enableShadows;
    const cCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.085, 0.22)), hWhiteTrimMat);
    cCap.position.set(px, 2.16, 0.96);
    extHouseGroup.add(cPlinth, cShaft, cCap);
  }
  const porchHeaderBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.34, 0.09, 0.14)), hWhiteTrimMat);
  porchHeaderBeam.position.set(0, 2.21, 0.96);
  extHouseGroup.add(porchHeaderBeam);

  // Carved mint-sage arched front door + radial sunburst glass + brass mail slot & knocker + layered floral wreath
  const doorOuterGeo = trackGeo(new THREE.BoxGeometry(0.14, 2.14, 0.16));
  for (const dx of [-0.74, 0.74]) {
    const jamb = new THREE.Mesh(doorOuterGeo, hWhiteTrimMat);
    jamb.position.set(dx, 1.07, 0.075);
    extHouseGroup.add(jamb);
  }
  const doorLintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.66, 0.13, 0.18)), hWhiteTrimMat);
  doorLintel.position.set(0, 2.14, 0.08);
  const doorLeaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 2.04, 0.08)), hDoorMat);
  doorLeaf.position.set(0, 1.04, 0.045);
  doorLeaf.castShadow = enableShadows;
  // Sculpted upper & lower carved white trim bevel moldings
  const doorGlassFrame = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.3, 0.034, 8, 24)), hWhiteTrimMat);
  doorGlassFrame.position.set(0, 1.54, 0.092);
  const doorGlass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 24)), hWindowMat);
  doorGlass.rotation.x = Math.PI * 0.5;
  doorGlass.position.set(0, 1.54, 0.082);
  // Radial brass sunburst spokes on the round front door glass!
  for (let rs = 0; rs < 4; rs++) {
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.016, 0.54, 0.02)), hBrassMat);
    bar.position.set(0, 1.54, 0.105);
    bar.rotation.z = (rs / 4) * Math.PI;
    extHouseGroup.add(bar);
  }
  // Brass mail slot near bottom
  const mailSlot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.34, 0.068, 0.024)), hBrassMat);
  mailSlot.position.set(0, 0.44, 0.095);
  // Handcrafted floral door wreath
  const wreathRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.145, 0.036, 8, 18)), hLeafDeepMat);
  wreathRing.position.set(0, 0.98, 0.11);
  for (let wIdx = 0; wIdx < 6; wIdx++) {
    const wa = (wIdx / 6) * Math.PI * 2 + 0.25;
    const wrRose = buildRoseBloom(wIdx % 2 === 0 ? hRosePinkMat : hPetalCreamMat, 0.62);
    wrRose.position.set(Math.cos(wa) * 0.145, 0.98 + Math.sin(wa) * 0.145, 0.145);
    wrRose.rotation.x = Math.PI * 0.5;
    extHouseGroup.add(wrRose);
  }
  const wreathBow = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.055, 0.04)), hRosePinkMat);
  wreathBow.position.set(0, 0.83, 0.13);
  const brassPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.2, 0.022)), hBrassMat);
  brassPlate.position.set(0.5, 0.98, 0.095);
  const brassKnob = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.052, 12, 10)), hBrassMat);
  brassKnob.position.set(0.5, 0.98, 0.13);
  const knockerRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.045, 0.01, 6, 12)), hBrassMat);
  knockerRing.position.set(0, 1.18, 0.105);
  extHouseGroup.add(doorLintel, doorLeaf, doorGlassFrame, doorGlass, mailSlot, wreathRing, wreathBow, brassPlate, brassKnob, knockerRing);

  // Clean Low-Pitch Gabled Coral-Tile Porch Canopy strictly IN FRONT OF wall & BELOW balcony underside (max y = 2.55 < 2.62!)
  const pRoofL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.09, 0.84)), hRoofMat);
  pRoofL.position.set(-0.65, 2.35, 0.89);
  pRoofL.rotation.z = 0.23;
  pRoofL.castShadow = enableShadows;
  const pRoofR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.09, 0.84)), hRoofMat);
  pRoofR.position.set(0.65, 2.35, 0.89);
  pRoofR.rotation.z = -0.23;
  pRoofR.castShadow = enableShadows;
  const pRidge = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.86, 12)), hRoofRidgeMat);
  pRidge.rotation.x = Math.PI * 0.5;
  pRidge.position.set(0, 2.52, 0.89);
  const pGableShape = new THREE.Shape();
  pGableShape.moveTo(-1.18, 0);
  pGableShape.lineTo(1.18, 0);
  pGableShape.lineTo(0, 0.29);
  pGableShape.closePath();
  const pGable = new THREE.Mesh(
    trackGeo(new THREE.ExtrudeGeometry(pGableShape, { depth: 0.08, bevelEnabled: false })),
    hWhiteTrimMat
  );
  pGable.position.set(0, 2.21, 1.18);
  const pGableCrest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.085, 10, 8)), hBrassMat);
  pGableCrest.position.set(0, 2.6, 1.28);
  extHouseGroup.add(pRoofL, pRoofR, pRidge, pGable, pGableCrest);

  // Two glowing brass-and-glass carriage lanterns beside the arched door
  for (const lx of [-1.06, 1.06]) {
    const lArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.042, 0.042, 0.16)), hWroughtIronMat);
    lArm.position.set(lx, 1.82, 1.04);
    const lCap = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.07, 6)), hBrassMat);
    lCap.position.set(lx, 1.8, 1.11);
    const lBulb = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.046, 0.13, 8)), lanternGlowMat);
    lBulb.position.set(lx, 1.71, 1.11);
    extHouseGroup.add(lArm, lCap, lBulb);
  }

  // Pair of white urn planters flanking the stoop steps overflowing with delicate multi-petal roses
  for (const px of [-1.36, 1.36]) {
    const uFoot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.06, 14)), hWhiteTrimMat);
    uFoot.position.set(px, 0.03, 0.44);
    const uPot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.21, 0.13, 0.28, 16)), hWhiteTrimMat);
    uPot.position.set(px, 0.19, 0.44);
    uPot.castShadow = enableShadows;
    const uRim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.21, 0.026, 8, 16)), hWhiteTrimMat);
    uRim.rotation.x = Math.PI * 0.5;
    uRim.position.set(px, 0.33, 0.44);
    const uSoil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.19, 0.18, 0.03, 14)), hSoilRichMat);
    uSoil.position.set(px, 0.325, 0.44);
    extHouseGroup.add(uFoot, uPot, uRim, uSoil);
    const urnHolder = new THREE.Group();
    urnHolder.position.set(px, 0.34, 0.44);
    addHeartopiaFlowers(urnHolder, 0.18, 0.02, 0, 3, 2, 0.2);
    extHouseGroup.add(urnHolder);
  }

  // ---------------- LEFT PROJECTING BAY WINDOW & RIGHT STRIPED CAFE AWNING ----------------
  const bayBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.78, 0.68, 0.48)), hStoneMat);
  bayBase.position.set(-2.72, 0.34, 0.24);
  bayBase.castShadow = enableShadows;
  const bayTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.94, 0.068, 0.55)), hWhiteTrimMat);
  bayTrim.position.set(-2.72, 0.7, 0.26);
  const bayBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 1.38, 0.44)), hWallUpperMat);
  bayBody.position.set(-2.72, 1.42, 0.21);
  bayBody.castShadow = enableShadows;
  const bayRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.04, 0.12, 0.76)), hRoofMat);
  bayRoof.position.set(-2.72, 2.18, 0.28);
  bayRoof.rotation.x = 0.32;
  bayRoof.castShadow = enableShadows;
  extHouseGroup.add(bayBase, bayTrim, bayBody, bayRoof);
  // Raised bay window so its flower box sits cleanly above bayTrim with zero overlap!
  addHeartopiaWindow(extHouseGroup, 1.38, 1.0, -2.72, 1.48, 0.43, 0, true, false);
  // Clean raised limestone flower bed strictly IN FRONT of bayBase (zero clipping!)
  const bayFrontBed = buildGroundFlowerBed(1.56, 0.36, 5, 1);
  bayFrontBed.position.set(-2.72, 0, 0.66);
  extHouseGroup.add(bayFrontBed);

  // Right ground-floor window with charming scalloped mint-and-cream cafe awning!
  addHeartopiaWindow(extHouseGroup, 1.54, 1.08, 2.68, 1.48, 0.01, 0, true, true);
  for (let i = 0; i < 6; i++) {
    const sw = 1.98 / 6;
    const ax = 2.68 - 0.99 + sw * (i + 0.5);
    const mat = i % 2 === 0 ? hMintMat : hWhiteTrimMat;
    const strip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(sw, 0.05, 0.6)), mat);
    strip.position.set(ax, 2.22, 0.28);
    strip.rotation.x = 0.36;
    strip.castShadow = enableShadows;
    const flap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(sw * 0.48, sw * 0.48, 0.04, 12)), mat);
    flap.rotation.x = Math.PI * 0.5;
    flap.position.set(ax, 2.11, 0.56);
    extHouseGroup.add(strip, flap);
  }
  const rightFrontBed = buildGroundFlowerBed(1.62, 0.36, 5, 3);
  rightFrontBed.position.set(2.68, 0, 0.32);
  extHouseGroup.add(rightFrontBed);

  // Lush sculpted outer corner shrubs (strictly OUTSIDE wall corners — zero clipping!)
  for (const [sx, sz, sc, sd] of [
    [-4.68, 0.08, 1.15, 0],
    [4.68, 0.08, 1.15, 2],
    [-4.68, -6.28, 1.08, 4],
    [4.68, -6.28, 1.08, 1],
  ] as const) {
    const sh = buildLushShrub(sc, sd);
    sh.position.set(sx, 0, sz);
    extHouseGroup.add(sh);
  }

  // Side ground-floor windows (west & east walls) + 2 ORNATE HANGING FLOWER BASKETS flanking EACH lower side window!
  addHeartopiaWindow(extHouseGroup, 1.72, 1.08, -4.31, 1.48, -3.1, -Math.PI * 0.5, true, true);
  addHeartopiaWindow(extHouseGroup, 1.72, 1.08, 4.31, 1.48, -3.1, Math.PI * 0.5, true, true);

  for (const [hz, seed] of [
    [-4.58, 0],
    [-1.62, 2],
  ] as const) {
    const leftBasket = buildHangingFlowerBasket(seed);
    leftBasket.position.set(-4.3, 2.02, hz);
    leftBasket.rotation.y = -Math.PI * 0.5;
    const rightBasket = buildHangingFlowerBasket(seed + 1);
    rightBasket.position.set(4.3, 2.02, hz);
    rightBasket.rotation.y = Math.PI * 0.5;
    extHouseGroup.add(leftBasket, rightBasket);
  }

  // Delicate climbing rose trellises framing front & back house corners
  for (const [tx, tz, rotY, seed] of [
    [-3.95, 0.04, 0, 0],
    [3.95, 0.04, 0, 2],
    [-3.95, -6.24, Math.PI, 4],
    [3.95, -6.24, Math.PI, 6],
  ] as const) {
    const tr = buildClimbingRoseTrellis(seed);
    tr.position.set(tx, 0, tz);
    tr.rotation.y = rotY;
    extHouseGroup.add(tr);
  }

  // ---------------- BACKYARD FLORAL PERGOLA ARBOR & 3-TIER CACTUS / SUCCULENT SHOWCASE (NO BACK DOOR!) ----------------
  // Raised pale-limestone garden bed base under pergola
  const bpCurb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 0.11, 0.98)), hStoneMat);
  bpCurb.position.set(0, 0.055, -6.66);
  bpCurb.receiveShadow = enableShadows;
  const bpTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.28, 0.036, 1.04)), hWhiteTrimMat);
  bpTrim.position.set(0, 0.125, -6.66);
  extHouseGroup.add(bpCurb, bpTrim);

  // White timber flower pergola columns + lattice sides + overhead rafters + cascading wisteria & roses!
  for (const px of [-1.42, 1.42]) {
    const col = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 2.34, 0.11)), hWhiteTrimMat);
    col.position.set(px, 1.24, -7.02);
    col.castShadow = enableShadows;
    const cap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.06, 0.16)), hWhiteTrimMat);
    cap.position.set(px, 2.41, -7.02);
    const backPost = col.clone();
    backPost.position.z = -6.26;
    extHouseGroup.add(col, cap, backPost);
    // Lattice side panel bars
    for (let lr = 0; lr < 5; lr++) {
      const slat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.03, 0.03, 0.76)), hWhiteTrimMat);
      slat.position.set(px, 0.48 + lr * 0.4, -6.64);
      extHouseGroup.add(slat);
    }
    // Spiral woody climbing vine up each pergola pillar
    const pVine = new THREE.CatmullRomCurve3([
      new THREE.Vector3(px, 0.18, -7.08),
      new THREE.Vector3(px + (px < 0 ? 0.1 : -0.1), 0.85, -7.06),
      new THREE.Vector3(px + (px < 0 ? -0.09 : 0.09), 1.62, -7.08),
      new THREE.Vector3(px, 2.38, -7.0),
    ]);
    extHouseGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(pVine, 18, 0.018, 6, false)), hBarkStemMat));
    for (let vi = 1; vi <= 7; vi++) {
      const vp = pVine.getPoint(vi / 7.5);
      const lf = buildLeafFan(4, 0.9, vi + (px > 0 ? 2 : 0));
      lf.position.set(vp.x, vp.y, vp.z - 0.02);
      lf.rotation.x = -0.6;
      extHouseGroup.add(lf);
      if (vi >= 2 && vi % 2 === 0) {
        const rb = buildRoseBloom(vi === 4 ? hPetalCreamMat : hRosePinkMat, 1.05);
        rb.position.set(vp.x, vp.y + 0.02, vp.z - 0.06);
        rb.rotation.x = -Math.PI * 0.42;
        extHouseGroup.add(rb);
      }
    }
  }

  // Horizontal front pergola beam + 7 overhead rafters + draping wisteria & rose garland!
  const pergFrontBeam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.16, 0.1, 0.11)), hWhiteTrimMat);
  pergFrontBeam.position.set(0, 2.4, -7.02);
  pergFrontBeam.castShadow = enableShadows;
  extHouseGroup.add(pergFrontBeam);
  for (let ri = 0; ri < 7; ri++) {
    const rx = -1.32 + ri * 0.44;
    const raf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.08, 1.02)), hWhiteTrimMat);
    raf.position.set(rx, 2.46, -6.68);
    raf.castShadow = enableShadows;
    extHouseGroup.add(raf);
  }
  // Lush romantic 3D clay rose & wisteria pergola arbor (ZERO green bao-bun spheres — dense pointed leaves + abundant flowers!)
  const roofVineA = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.46, 2.52, -7.0),
    new THREE.Vector3(-0.72, 2.58, -6.6),
    new THREE.Vector3(0.05, 2.53, -6.92),
    new THREE.Vector3(0.78, 2.59, -6.54),
    new THREE.Vector3(1.46, 2.52, -6.96),
  ]);
  const roofVineB = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-1.42, 2.5, -6.5),
    new THREE.Vector3(-0.5, 2.56, -6.96),
    new THREE.Vector3(0.42, 2.54, -6.58),
    new THREE.Vector3(1.44, 2.5, -6.68),
  ]);
  extHouseGroup.add(
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(roofVineA, 28, 0.02, 6, false)), hBarkStemMat),
    new THREE.Mesh(trackGeo(new THREE.TubeGeometry(roofVineB, 22, 0.015, 5, false)), hBarkStemMat)
  );
  // Crisp radiating pointed 3D leaf fans wrapping tightly along both vines & front beam
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    const pA = roofVineA.getPoint(t);
    const fA = buildLeafFan(6, 1.05 + (i % 3) * 0.16, i);
    fA.position.set(pA.x, pA.y - 0.015, pA.z);
    fA.rotation.set(-0.28, i * 0.7, 0);
    extHouseGroup.add(fA);
    if (i % 2 === 1) {
      const pB = roofVineB.getPoint(Math.min(1, t + 0.04));
      const fB = buildLeafFan(5, 0.95 + (i % 2) * 0.18, i + 4);
      fB.position.set(pB.x, pB.y - 0.01, pB.z);
      fB.rotation.set(-0.18, i * 0.9, 0);
      extHouseGroup.add(fB);
    }
  }
  // Abundant blooming pastel roses, cream daisies & lilac clusters across top AND spilling forward (-Z) off the beam!
  const arborFlowMats = [
    hRosePinkMat,
    hRoseBlushMat,
    hPetalCreamMat,
    hRosePeachMat,
    hPetalLilacMat,
    hPetalButterMat,
    hRosePinkMat,
  ];
  for (let fi = 0; fi < 15; fi++) {
    const t = fi / 14;
    const p = fi % 2 === 0 ? roofVineA.getPoint(t) : roofVineB.getPoint(t);
    const col = arborFlowMats[fi % arborFlowMats.length];
    const bl =
      fi % 3 === 1
        ? buildDaisyBloom(fi % 2 === 0 ? hPetalCreamMat : col, 1.18 + (fi % 2) * 0.2)
        : buildRoseBloom(col, 1.15 + (fi % 3) * 0.16);
    bl.position.set(
      p.x + Math.sin(fi * 2.3) * 0.09,
      p.y + 0.055 + (fi % 2) * 0.035,
      p.z + (fi % 2 === 0 ? -0.06 : 0.04)
    );
    bl.rotation.set(-0.48 - (fi % 3) * 0.18, fi * 0.5, 0);
    extHouseGroup.add(bl);
  }
  // Front beam flower garland row facing the backyard camera directly (-Z) so it reads richly full of flowers!
  for (let bi = 0; bi < 9; bi++) {
    const bx = -1.28 + bi * 0.32;
    const bLeaf = buildLeafFan(4, 0.85, bi + 2);
    bLeaf.position.set(bx, 2.43, -7.06);
    bLeaf.rotation.x = -0.95;
    extHouseGroup.add(bLeaf);
    const fCol = arborFlowMats[(bi + 1) % arborFlowMats.length];
    const frontBl =
      bi % 2 === 0
        ? buildRoseBloom(fCol, 1.2 + (bi % 3) * 0.14)
        : buildDaisyBloom(bi % 3 === 1 ? hPetalCreamMat : hPetalButterMat, 1.15);
    frontBl.position.set(bx, 2.46 + (bi % 2) * 0.03, -7.11);
    frontBl.rotation.x = -1.08;
    extHouseGroup.add(frontBl);
  }
  // 7 graceful hanging 3D wisteria garlands (tapered soft lilac/blush/lavender clay blossom drapes!)
  for (let wi = 0; wi < 7; wi++) {
    const wx = -1.2 + wi * 0.4;
    const len = 0.32 + (wi % 3) * 0.11;
    const drp = buildTrailingVine(
      len,
      wi % 3 === 0 ? hPetalLilacMat : wi % 3 === 1 ? hRoseBlushMat : hPetalLavenderMat,
      wi
    );
    drp.position.set(wx, 2.41, -7.06);
    drp.rotation.y = Math.PI + (wi % 2 === 0 ? 0.1 : -0.1);
    extHouseGroup.add(drp);
  }

  // 3-Tier Rustic Honey-Oak & Wrought-Iron Cactus & Succulent Showcase Stand!
  // Generous vertical clearance: Tier1 top 0.16 → Tier2 underside 0.69 (0.53m gap!), Tier2 top 0.74 → Tier3 underside 1.15 (0.41m gap!)
  const standG = new THREE.Group();
  standG.position.set(0, 0.14, -6.58);
  const tierDims: [number, number, number][] = [
    [2.16, 0.136, 0.36],
    [2.16, 0.715, 0.3],
    [2.16, 1.175, 0.25],
  ];
  for (const sx of [-0.98, 0.98]) {
    for (const sz of [0.12, -0.13]) {
      const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 1.24, 8)), hWroughtIronMat);
      post.position.set(sx, 0.62, sz);
      post.castShadow = enableShadows;
      const foot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.032, 0.036, 0.024, 8)), hBrassMat);
      foot.position.set(sx, 0.012, sz);
      const finial = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 8, 6)), hBrassMat);
      finial.position.set(sx, 1.255, sz);
      standG.add(post, foot, finial);
    }
  }
  for (const [tw, ty, td] of tierDims) {
    const plank = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(tw, 0.048, td)), hHoneyWoodMat);
    plank.position.set(0, ty, -0.01 + (0.36 - td) * 0.25);
    plank.castShadow = enableShadows;
    plank.receiveShadow = enableShadows;
    standG.add(plank);
  }

  // Sculpted 3D clay Cactus & Succulent botanical palette
  const cactDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#33844D', roughness: 0.62 }));
  const cactSageMat = trackMat(new THREE.MeshStandardMaterial({ color: '#5DB27A', roughness: 0.56 }));
  const cactBlueMat = trackMat(new THREE.MeshStandardMaterial({ color: '#78BEB1', roughness: 0.52 }));
  const cactBlushMat = trackMat(new THREE.MeshStandardMaterial({ color: '#DE92AE', roughness: 0.52 }));
  const cactMintMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9BD6A2', roughness: 0.52 }));
  const cactSpineMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFF6D8', roughness: 0.68 }));
  const potGlazeMint = trackMat(new THREE.MeshStandardMaterial({ color: '#8CC9B8', roughness: 0.34 }));
  const potGlazeCream = trackMat(new THREE.MeshStandardMaterial({ color: '#F6EDE0', roughness: 0.38 }));

  // Helper: genuine star-ribbed fluted cylinder for cute plump clay Saguaro / Columnar cactus
  const makeRibbedColumnGeo = (r: number, h: number, ribs = 8) => {
    const sh = new THREE.Shape();
    const pts = ribs * 2;
    for (let i = 0; i <= pts; i++) {
      const a = (i / pts) * Math.PI * 2;
      const rad = i % 2 === 0 ? r : r * 0.76;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) sh.moveTo(px, py);
      else sh.lineTo(px, py);
    }
    const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.022, bevelSegments: 2 });
    geo.rotateX(-Math.PI * 0.5);
    return trackGeo(geo);
  };

  // Helper: deeply fluted star-ribbed Golden Barrel sphere filling the pot cleanly
  const makeRibbedBarrelGeo = (r: number, ribs = 10) => {
    const geo = new THREE.SphereGeometry(r, ribs * 2, 10);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const ridge = 1 + 0.14 * Math.cos(a * ribs) * Math.cos((y / r) * Math.PI * 0.42);
      pos.setXYZ(i, x * ridge, y * 0.88, z * ridge);
    }
    geo.computeVertexNormals();
    return trackGeo(geo);
  };

  const makeCactusPot = (pMat: THREE.Material, r = 0.115, h = 0.14) => {
    const pg = new THREE.Group();
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(r, r * 0.74, h, 14)), pMat);
    body.position.y = h * 0.5;
    body.castShadow = enableShadows;
    const lip = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(r, 0.016, 7, 16)), pMat);
    lip.rotation.x = Math.PI * 0.5;
    lip.position.y = h;
    // Crisp pebbled potting mix clearly readable from above
    const soil = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(r - 0.009, 14)), hPotSoilMat);
    soil.rotation.x = -Math.PI * 0.5;
    soil.position.y = h + 0.002;
    pg.add(body, lip, soil);
    return pg;
  };

  // BOTTOM TIER (plank top y=0.16, shelf 2 bottom y=0.69 -> max plant height STRICTLY <= 0.47m, zero clipping!)
  const sag = makeCactusPot(hTerracottaPotMat, 0.138, 0.15);
  sag.position.set(-0.68, 0.16, 0.0);
  const sTrunk = new THREE.Mesh(makeRibbedColumnGeo(0.08, 0.25, 8), cactDarkMat);
  sTrunk.position.y = 0.145;
  const sArmL = new THREE.Mesh(makeRibbedColumnGeo(0.044, 0.13, 6), cactDarkMat);
  sArmL.position.set(-0.095, 0.24, 0);
  sArmL.rotation.z = 0.42;
  const sArmR = new THREE.Mesh(makeRibbedColumnGeo(0.042, 0.12, 6), cactDarkMat);
  sArmR.position.set(0.092, 0.27, 0);
  sArmR.rotation.z = -0.38;
  const sBloom = buildRoseBloom(hRosePinkMat, 1.02);
  sBloom.position.set(0, 0.425, 0);
  sag.add(sTrunk, sArmL, sArmR, sBloom);
  standG.add(sag);

  const barrelC = makeCactusPot(potGlazeCream, 0.15, 0.145);
  barrelC.position.set(0.0, 0.16, 0.0);
  const bOrb = new THREE.Mesh(makeRibbedBarrelGeo(0.136, 10), cactSageMat);
  bOrb.position.y = 0.22;
  const bCrown = buildDaisyBloom(hPetalGoldMat, 1.18);
  bCrown.position.y = 0.345;
  barrelC.add(bOrb, bCrown);
  standG.add(barrelC);

  const pear = makeCactusPot(potGlazeMint, 0.138, 0.15);
  pear.position.set(0.68, 0.16, 0.0);
  const padGeo = trackGeo(new THREE.SphereGeometry(0.095, 10, 8));
  const pad1 = new THREE.Mesh(padGeo, cactSageMat);
  pad1.scale.set(0.95, 1.18, 0.36);
  pad1.position.y = 0.23;
  const pad2 = pad1.clone();
  pad2.scale.set(0.74, 0.92, 0.3);
  pad2.position.set(-0.078, 0.35, 0);
  pad2.rotation.z = 0.48;
  const pad3 = pad2.clone();
  pad3.position.set(0.078, 0.34, 0);
  pad3.rotation.z = -0.44;
  const fruitGeo = trackGeo(new THREE.SphereGeometry(0.026, 7, 5));
  const f1 = new THREE.Mesh(fruitGeo, hRoseCoralMat);
  f1.position.set(0.105, 0.43, 0);
  const f2 = new THREE.Mesh(fruitGeo, hRoseCoralMat);
  f2.position.set(-0.1, 0.44, 0);
  const dotGeo = trackGeo(new THREE.SphereGeometry(0.01, 5, 4));
  for (const [dx, dy] of [
    [-0.036, 0.22],
    [0.036, 0.25],
    [0, 0.29],
  ]) {
    const dot = new THREE.Mesh(dotGeo, cactSpineMat);
    dot.position.set(dx, dy, -0.036);
    pear.add(dot);
  }
  pear.add(pad1, pad2, pad3, f1, f2);
  standG.add(pear);

  // MIDDLE TIER (plank top y=0.739, shelf 3 bottom y=1.15): 4 WIDE OPEN lotus-shaped 3D clay Echeveria rosettes!
  const addRosette = (px: number, pMat: THREE.Material, leafMat: THREE.Material) => {
    const rp = makeCactusPot(pMat, 0.108, 0.11);
    rp.position.set(px, 0.739, 0.01);
    // Use pivot Groups so every petal radiates smoothly OUTWARD like a real blooming lotus succulent!
    const whorls: [number, number, number, number][] = [
      [8, -0.14, 1.18, 0.118], // outer ring fanned nearly flat past pot lip!
      [6, -0.52, 0.94, 0.136], // middle ring angled softly upward
      [4, -0.94, 0.68, 0.15],  // inner tight rosette crown
    ];
    for (const [cnt, tiltUp, sc, wy] of whorls) {
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2 + tiltUp * 0.75;
        const pivot = new THREE.Group();
        pivot.position.set(0, wy, 0);
        pivot.rotation.y = a;
        const leaf = new THREE.Mesh(hSucculentLeafGeo, leafMat);
        leaf.scale.set(sc * 1.12, sc * 1.05, sc * 1.25);
        leaf.rotation.x = tiltUp;
        pivot.add(leaf);
        rp.add(pivot);
      }
    }
    const coreBud = new THREE.Mesh(hStamenGeo, hPetalCreamMat);
    coreBud.scale.set(0.85, 0.75, 0.85);
    coreBud.position.y = 0.165;
    rp.add(coreBud);
    standG.add(rp);
  };
  addRosette(-0.75, potGlazeCream, cactBlueMat);
  addRosette(-0.25, hTerracottaPotMat, cactBlushMat);
  addRosette(0.25, potGlazeMint, cactMintMat);
  addRosette(0.75, hTerracottaPotMat, cactBlueMat);

  // TOP TIER (plank top y=1.199, open under pergola roof!):
  // Left: Xương rồng Kabuto (Astrophytum asterias) | Center: Ribbed flowering column cactus | Right: Sen đá Kim Cương (Faceted Diamond Succulent)
  const woolDotGeo = trackGeo(new THREE.SphereGeometry(0.011, 6, 5));
  const woolDotMat = trackMat(new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.92 }));
  const kabutoGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: '#4A7F58', roughness: 0.64 }));
  const diamondLeafGeo = trackGeo(new THREE.OctahedronGeometry(0.048, 0));
  diamondLeafGeo.scale(0.68, 0.56, 1.48);
  diamondLeafGeo.translate(0, 0, 0.056);
  const diamondJadeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#64C2B3', roughness: 0.28, flatShading: true }));
  const diamondAquaMat = trackMat(new THREE.MeshStandardMaterial({ color: '#9BE0D5', roughness: 0.26, flatShading: true }));
  const diamondTipMat = trackMat(new THREE.MeshStandardMaterial({ color: '#F091A6', roughness: 0.35 }));
  const diamondTipGeo = trackGeo(new THREE.ConeGeometry(0.014, 0.022, 4));
  diamondTipGeo.rotateX(Math.PI * 0.5);

  // 1) Top-Left: Xương rồng Kabuto (Astrophytum asterias — iconic 8-rib pillow dome with white cottony areole dots & yellow bloom!)
  const kabutoPot = makeCactusPot(potGlazeCream, 0.122, 0.115);
  kabutoPot.position.set(-0.66, 1.199, 0.01);
  const kDome = new THREE.Mesh(makeRibbedBarrelGeo(0.112, 8), kabutoGreenMat);
  kDome.scale.set(1.06, 0.66, 1.06);
  kDome.position.y = 0.165;
  kabutoPot.add(kDome);
  // Crisp signature white wool dots running down every single one of the 8 star-ribs!
  for (let rib = 0; rib < 8; rib++) {
    const a = (rib / 8) * Math.PI * 2;
    for (let row = 0; row < 3; row++) {
      const elev = 0.34 + row * 0.36; // from rim up toward crown
      const sinE = Math.sin(elev);
      const cosE = Math.cos(elev);
      const ridge = 1 + 0.14 * Math.cos(sinE * Math.PI * 0.42);
      const rad = 0.112 * cosE * ridge * 1.06;
      const py = 0.165 + sinE * 0.112 * 0.88 * 0.66;
      const dot = new THREE.Mesh(woolDotGeo, woolDotMat);
      dot.scale.set(1.0, 0.72, 1.0);
      dot.position.set(Math.cos(a) * rad, py, Math.sin(a) * rad);
      kabutoPot.add(dot);
    }
  }
  const kFlower = buildDaisyBloom(hPetalButterMat, 1.28);
  kFlower.position.y = 0.236;
  kabutoPot.add(kFlower);
  standG.add(kabutoPot);

  // 2) Top-Center: Ribbed Columnar Cactus with neat white wool dot ribs & peach flower crown!
  const midPot = makeCactusPot(hTerracottaPotMat, 0.112, 0.12);
  midPot.position.set(0.0, 1.199, 0.01);
  const mc = new THREE.Mesh(makeRibbedColumnGeo(0.076, 0.24, 8), cactDarkMat);
  mc.position.y = 0.112;
  midPot.add(mc);
  for (let rib = 0; rib < 8; rib++) {
    const a = (rib / 8) * Math.PI * 2;
    for (let h = 0; h < 3; h++) {
      const d = new THREE.Mesh(woolDotGeo, woolDotMat);
      d.scale.setScalar(0.68);
      d.position.set(Math.cos(a) * 0.09, 0.175 + h * 0.068, Math.sin(a) * 0.09);
      midPot.add(d);
    }
  }
  const mb = buildRoseBloom(hRosePeachMat, 1.18);
  mb.position.y = 0.378;
  midPot.add(mb);
  standG.add(midPot);

  // 3) Top-Right: Sen đá Kim Cương (Pachyphytum compactum — crisp faceted geometric jewel leaves with rose-pink crystal tips!)
  const gemPot = makeCactusPot(potGlazeMint, 0.122, 0.115);
  gemPot.position.set(0.66, 1.199, 0.01);
  const gemWhorls: [number, number, number, number][] = [
    [8, -0.18, 1.12, 0.126], // outer wide faceted jewel ring
    [6, -0.58, 0.88, 0.148], // middle angled prism ring
    [4, -1.0, 0.65, 0.168],  // inner tight crystal heart
  ];
  gemWhorls.forEach(([cnt, tiltUp, sc, wy], wi) => {
    for (let i = 0; i < cnt; i++) {
      const a = (i / cnt) * Math.PI * 2 + wi * 0.45;
      const pivot = new THREE.Group();
      pivot.position.set(0, wy, 0);
      pivot.rotation.y = a;
      const leaf = new THREE.Mesh(diamondLeafGeo, (i + wi) % 2 === 0 ? diamondJadeMat : diamondAquaMat);
      leaf.scale.setScalar(sc);
      leaf.rotation.x = tiltUp;
      pivot.add(leaf);
      // Tiny dainty coral-pink tip accent on every outer & middle crystal leaf!
      if (wi < 2) {
        const tipHolder = new THREE.Group();
        tipHolder.rotation.x = tiltUp;
        const tip = new THREE.Mesh(diamondTipGeo, diamondTipMat);
        tip.position.set(0, 0, 0.122 * sc);
        tipHolder.add(tip);
        pivot.add(tipHolder);
      }
      gemPot.add(pivot);
    }
  });
  const gemCore = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.028, 0)), diamondAquaMat);
  gemCore.position.y = 0.186;
  gemPot.add(gemCore);
  standG.add(gemPot);
  extHouseGroup.add(standG);

  // Back ground-floor shuttered windows + clean raised flower beds (flanking pergola cleanly)
  addHeartopiaWindow(extHouseGroup, 1.48, 1.08, -2.68, 1.48, -6.21, Math.PI, true, true);
  addHeartopiaWindow(extHouseGroup, 1.48, 1.08, 2.68, 1.48, -6.21, Math.PI, true, true);
  for (const [bx, sd] of [
    [-2.68, 2],
    [2.68, 5],
  ] as const) {
    const bed = buildGroundFlowerBed(1.6, 0.36, 5, sd);
    bed.position.set(bx, 0, -6.56);
    bed.rotation.y = Math.PI;
    extHouseGroup.add(bed);
  }

  // Crisp bright horizontal cornice belt separating 1st & 2nd floor
  const beltMain = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(9.02, 0.18, 6.62)), hWhiteTrimMat);
  beltMain.position.set(0, 2.58, -3.1);
  beltMain.castShadow = enableShadows;
  const beltAccent = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.86, 0.08, 6.46)), hMintMat);
  beltAccent.position.set(0, 2.46, -3.1);
  extHouseGroup.add(beltMain, beltAccent);

  // ---------------- SECOND FLOOR ----------------
  const sfBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.3, 2.34, 5.62)), hWallUpperMat);
  sfBox.position.set(0, 3.84, -3.35);
  sfBox.castShadow = enableShadows;
  sfBox.receiveShadow = enableShadows;
  extHouseGroup.add(sfBox);

  // Upper crisp white corner pilasters
  const sfCornerGeo = trackGeo(new THREE.BoxGeometry(0.22, 2.34, 0.22));
  for (const [cx, cz] of [
    [-4.14, -0.54],
    [4.14, -0.54],
    [-4.14, -6.14],
    [4.14, -6.14],
  ] as const) {
    const col = new THREE.Mesh(sfCornerGeo, hWhiteTrimMat);
    col.position.set(cx, 3.84, cz);
    col.castShadow = enableShadows;
    extHouseGroup.add(col);
  }

  // ---------------- ELEGANT HEARTOPIA BALCONY (CLEANLY ABOVE PORTICO ROOF!) ----------------
  const balDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.48, 0.15, 1.12)), hHoneyWoodMat);
  balDeck.position.set(0, 2.74, -0.02);
  balDeck.castShadow = enableShadows;
  const balTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.56, 0.08, 1.18)), hWhiteTrimMat);
  balTrim.position.set(0, 2.66, -0.02);
  extHouseGroup.add(balDeck, balTrim);

  // Subtle decorative white corbel brackets under balcony outer corners
  for (const cx of [-1.52, 1.52]) {
    const bc = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.2, 0.42)), hWhiteTrimMat);
    bc.position.set(cx, 2.54, 0.26);
    extHouseGroup.add(bc);
  }

  const balTopRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.46, 0.09, 0.11)), hWhiteTrimMat);
  balTopRail.position.set(0, 3.48, 0.49);
  const balBotRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.42, 0.06, 0.07)), hWhiteTrimMat);
  balBotRail.position.set(0, 2.86, 0.49);
  extHouseGroup.add(balTopRail, balBotRail);

  for (const nx of [-1.69, 1.69]) {
    const np = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.13, 0.72, 0.13)), hWhiteTrimMat);
    np.position.set(nx, 3.16, 0.49);
    const fin = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.072, 10, 8)), hBrassMat);
    fin.position.set(nx, 3.57, 0.49);
    extHouseGroup.add(np, fin);
  }
  const balPostGeo = trackGeo(new THREE.CylinderGeometry(0.032, 0.038, 0.58, 8));
  for (let bx = -1.36; bx <= 1.37; bx += 0.34) {
    const bp = new THREE.Mesh(balPostGeo, hWhiteTrimMat);
    bp.position.set(bx, 3.17, 0.49);
    extHouseGroup.add(bp);
  }
  for (const sx of [-1.69, 1.69]) {
    const sTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.085, 1.04)), hWhiteTrimMat);
    sTop.position.set(sx, 3.48, -0.04);
    extHouseGroup.add(sTop);
    for (const sz of [0.18, -0.12, -0.4]) {
      const sp = new THREE.Mesh(balPostGeo, hWhiteTrimMat);
      sp.position.set(sx, 3.17, sz);
      extHouseGroup.add(sp);
    }
  }
  // Twin lush overflowing balcony rail planter boxes with trailing ivy & roses
  for (const fbx of [-0.94, 0.94]) {
    const fbG = new THREE.Group();
    fbG.position.set(fbx, 3.34, 0.62);
    const bBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.94, 0.15, 0.22)), hWhiteTrimMat);
    const bLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.0, 0.032, 0.25)), hHoneyWoodMat);
    bLip.position.y = 0.075;
    const bSoil = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.025, 0.18)), hSoilRichMat);
    bSoil.position.y = 0.078;
    fbG.add(bBox, bLip, bSoil);
    addHeartopiaFlowers(fbG, 0.78, 0.095, 0.01, 4, 3, 0.22);
    extHouseGroup.add(fbG);
  }

  // Tall French Balcony Doors + upper flanked shuttered windows (front, sides & back!)
  addHeartopiaWindow(extHouseGroup, 1.94, 1.72, 0, 3.68, -0.53, 0, false, false);
  addHeartopiaWindow(extHouseGroup, 1.28, 1.08, -2.92, 3.88, -0.53, 0, true, true);
  addHeartopiaWindow(extHouseGroup, 1.28, 1.08, 2.92, 3.88, -0.53, 0, true, true);
  addHeartopiaWindow(extHouseGroup, 1.56, 1.08, -4.16, 3.88, -3.35, -Math.PI * 0.5, true, true);
  addHeartopiaWindow(extHouseGroup, 1.56, 1.08, 4.16, 3.88, -3.35, Math.PI * 0.5, true, true);

  // Back second-floor 3 balanced windows + cute center Juliette balcony railing!
  addHeartopiaWindow(extHouseGroup, 1.28, 1.08, -2.75, 3.88, -6.17, Math.PI, true, true);
  addHeartopiaWindow(extHouseGroup, 1.54, 1.32, 0, 3.78, -6.17, Math.PI, true, true);
  addHeartopiaWindow(extHouseGroup, 1.28, 1.08, 2.75, 3.88, -6.17, Math.PI, true, true);
  const julG = new THREE.Group();
  julG.position.set(0, 3.22, -6.34);
  const julTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.055, 0.06)), hWroughtIronMat);
  julTop.position.y = 0.24;
  const julBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.72, 0.04, 0.05)), hWroughtIronMat);
  julBot.position.y = -0.14;
  julG.add(julTop, julBot);
  for (let jx = -0.78; jx <= 0.79; jx += 0.26) {
    const jp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.38, 6)), hWroughtIronMat);
    jp.position.set(jx, 0.05, 0);
    julG.add(jp);
  }
  extHouseGroup.add(julG);

  // ---------------- STEEP STORYBOOK CORAL-TILE GABLE ROOF, DORMERS & BOTH-END ROSE WINDOWS ----------------
  const roofPitch = 0.42;
  const slopeLen = Math.hypot(4.25, 1.92) + 0.82;
  const slopeGeo = trackGeo(new THREE.BoxGeometry(slopeLen, 0.18, 6.72));
  const leftRoofSlope = new THREE.Mesh(slopeGeo, hRoofMat);
  leftRoofSlope.position.set(-2.34, 5.96, -3.35);
  leftRoofSlope.rotation.z = roofPitch;
  leftRoofSlope.castShadow = enableShadows;

  const rightRoofSlope = new THREE.Mesh(slopeGeo, hRoofMat);
  rightRoofSlope.position.set(2.34, 5.96, -3.35);
  rightRoofSlope.rotation.z = -roofPitch;
  rightRoofSlope.castShadow = enableShadows;

  // Exposed white rafter tails peeking gracefully under both roof eaves!
  const rafterGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.1, 0.28));
  for (let rz = -6.2; rz <= -0.4; rz += 0.82) {
    for (const sgn of [-1, 1]) {
      const rf = new THREE.Mesh(rafterGeo, hWhiteTrimMat);
      rf.position.set(sgn * 4.56, 4.92, rz);
      extHouseGroup.add(rf);
    }
  }

  // Front & back cream-stucco gable triangles with lacy white bargeboard fascia + rose attic windows
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.15, 0);
  gableShape.lineTo(4.15, 0);
  gableShape.lineTo(0, 1.88);
  gableShape.closePath();
  const gableGeo = trackGeo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.16, bevelEnabled: false }));
  const frontGable = new THREE.Mesh(gableGeo, hWallUpperMat);
  frontGable.position.set(0, 5.0, -0.7);
  const backGable = new THREE.Mesh(gableGeo, hWallUpperMat);
  backGable.position.set(0, 5.0, -6.16);

  const bargeGeo = trackGeo(new THREE.BoxGeometry(slopeLen - 0.02, 0.14, 0.16));
  const leftBarge = new THREE.Mesh(bargeGeo, hWhiteTrimMat);
  leftBarge.position.set(-2.34, 5.84, -0.02);
  leftBarge.rotation.z = roofPitch;
  const rightBarge = new THREE.Mesh(bargeGeo, hWhiteTrimMat);
  rightBarge.position.set(2.34, 5.84, -0.02);
  rightBarge.rotation.z = -roofPitch;

  const backLeftBarge = leftBarge.clone();
  backLeftBarge.position.z = -6.68;
  const backRightBarge = rightBarge.clone();
  backRightBarge.position.z = -6.68;

  const gableFrieze = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(8.52, 0.13, 0.16)), hWhiteTrimMat);
  gableFrieze.position.set(0, 5.0, -0.51);
  const backGableFrieze = gableFrieze.clone();
  backGableFrieze.position.z = -6.18;

  const kingPost = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.11, 1.5, 0.11)), hWhiteTrimMat);
  kingPost.position.set(0, 6.0, -0.49);
  const backKingPost = kingPost.clone();
  backKingPost.position.z = -6.2;

  const gableApexFinial = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.09, 0.36, 8)), hBrassMat);
  gableApexFinial.position.set(0, 7.12, -0.02);
  const backApexFinial = gableApexFinial.clone();
  backApexFinial.position.z = -6.68;

  // Front & back circular Rose Attic Windows
  const buildRoseAtticWin = (zPos: number, dirZ: number) => {
    const rw = new THREE.Group();
    rw.position.set(0, 5.76, zPos);
    const rim = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.46, 0.065, 10, 24)), hWhiteTrimMat);
    const glass = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.43, 0.43, 0.06, 24)), hWindowMat);
    glass.rotation.x = Math.PI * 0.5;
    glass.position.z = -dirZ * 0.01;
    const vBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.045, 0.86, 0.09)), hWhiteTrimMat);
    vBar.position.z = dirZ * 0.02;
    const hBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.86, 0.045, 0.09)), hWhiteTrimMat);
    hBar.position.z = dirZ * 0.02;
    rw.add(rim, glass, vBar, hBar);
    return rw;
  };
  extHouseGroup.add(buildRoseAtticWin(-0.51, 1), buildRoseAtticWin(-6.19, -1));

  // Bold terracotta ridge cap + brass end finials
  const ridgeCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 6.84, 12)), hRoofRidgeMat);
  ridgeCap.rotation.x = Math.PI * 0.5;
  ridgeCap.position.set(0, 6.96, -3.35);
  ridgeCap.castShadow = enableShadows;

  // Cute right-side roof dormer window (iconic Heartopia silhouette!)
  const dormerGroup = new THREE.Group();
  dormerGroup.position.set(2.45, 5.88, -2.55);
  const dBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.92, 1.1)), hWallUpperMat);
  dBox.castShadow = enableShadows;
  const dRoofL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.1, 1.28)), hRoofMat);
  dRoofL.position.set(-0.34, 0.58, 0.04);
  dRoofL.rotation.z = 0.48;
  const dRoofR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.82, 0.1, 1.28)), hRoofMat);
  dRoofR.position.set(0.34, 0.58, 0.04);
  dRoofR.rotation.z = -0.48;
  dormerGroup.add(dBox, dRoofL, dRoofR);
  addHeartopiaWindow(dormerGroup, 0.72, 0.62, 0, -0.02, 0.55, 0, true, false);
  extHouseGroup.add(dormerGroup);

  // Tall Cream-and-Coral Brick Chimney with stepped stone shoulder & twin terracotta flue pots
  const chimney = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 1.56, 0.76)), hChimneyMat);
  chimney.position.set(-2.45, 6.62, -4.5);
  chimney.castShadow = enableShadows;
  const chimneyCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 0.14, 0.92)), hWhiteTrimMat);
  chimneyCap.position.set(-2.45, 7.42, -4.5);
  for (const fx of [-2.6, -2.3]) {
    const pot = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.28, 12)), hRoofRidgeMat);
    pot.position.set(fx, 7.62, -4.5);
    extHouseGroup.add(pot);
  }

  const smokePuffs: THREE.Mesh[] = [];
  const smokeGeo = trackGeo(new THREE.SphereGeometry(0.19, 10, 8));
  for (let s = 0; s < 3; s++) {
    const sMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    );
    const puff = new THREE.Mesh(smokeGeo, sMat);
    puff.position.set(-2.45, 7.8 + s * 0.48, -4.5);
    extHouseGroup.add(puff);
    smokePuffs.push(puff);
  }

  extHouseGroup.add(
    leftRoofSlope,
    rightRoofSlope,
    frontGable,
    backGable,
    leftBarge,
    rightBarge,
    backLeftBarge,
    backRightBarge,
    gableFrieze,
    backGableFrieze,
    kingPost,
    backKingPost,
    gableApexFinial,
    backApexFinial,
    ridgeCap,
    chimney,
    chimneyCap
  );

  // Merge all static non-animated meshes inside extHouseGroup by material -> slashes ~3,500 draw calls down to ~28 draw calls (60 FPS!)
  {
    extHouseGroup.updateMatrixWorld(true);
    const keepSet = new Set<THREE.Object3D>(smokePuffs);
    const buckets = new Map<
      string,
      { mat: THREE.Material; castShadow: boolean; receiveShadow: boolean; meshes: THREE.Mesh[] }
    >();
    const toRemove: THREE.Mesh[] = [];
    extHouseGroup.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || keepSet.has(obj) || Array.isArray(obj.material)) return;
      if (!obj.geometry?.attributes?.position) return;
      const m = obj.material;
      const cast = obj.castShadow;
      const key = `${m.uuid}|${cast ? 1 : 0}|${obj.receiveShadow ? 1 : 0}`;
      let b = buckets.get(key);
      if (!b) {
        b = { mat: m, castShadow: cast, receiveShadow: obj.receiveShadow, meshes: [] };
        buckets.set(key, b);
      }
      b.meshes.push(obj);
      toRemove.push(obj);
    });
    const invRoot = extHouseGroup.matrixWorld.clone().invert();
    const rel = new THREE.Matrix4();
    const nMat = new THREE.Matrix3();
    const tv = new THREE.Vector3();
    const tn = new THREE.Vector3();
    const batchedMeshes: THREE.Mesh[] = [];
    buckets.forEach((b) => {
      let totalV = 0;
      let totalI = 0;
      let hasUv = true;
      for (const m of b.meshes) {
        const p = m.geometry.attributes.position;
        totalV += p.count;
        totalI += m.geometry.index ? m.geometry.index.count : p.count;
        if (!m.geometry.attributes.uv) hasUv = false;
      }
      if (totalV === 0 || totalI === 0) return;
      const posArr = new Float32Array(totalV * 3);
      const normArr = new Float32Array(totalV * 3);
      const uvArr = hasUv ? new Float32Array(totalV * 2) : null;
      const idxArr = totalV > 65535 ? new Uint32Array(totalI) : new Uint16Array(totalI);
      let vOff = 0;
      let iOff = 0;
      for (const m of b.meshes) {
        const g = m.geometry;
        if (!g.attributes.normal) g.computeVertexNormals();
        const p = g.attributes.position;
        const n = g.attributes.normal;
        const uv = g.attributes.uv;
        rel.multiplyMatrices(invRoot, m.matrixWorld);
        nMat.getNormalMatrix(rel);
        for (let i = 0; i < p.count; i++) {
          tv.fromBufferAttribute(p, i).applyMatrix4(rel);
          tn.fromBufferAttribute(n, i).applyMatrix3(nMat).normalize();
          const o3 = (vOff + i) * 3;
          posArr[o3] = tv.x;
          posArr[o3 + 1] = tv.y;
          posArr[o3 + 2] = tv.z;
          normArr[o3] = tn.x;
          normArr[o3 + 1] = tn.y;
          normArr[o3 + 2] = tn.z;
          if (uvArr && uv) {
            const o2 = (vOff + i) * 2;
            uvArr[o2] = uv.getX(i);
            uvArr[o2 + 1] = uv.getY(i);
          }
        }
        if (g.index) {
          for (let i = 0; i < g.index.count; i++) idxArr[iOff + i] = g.index.getX(i) + vOff;
          iOff += g.index.count;
        } else {
          for (let i = 0; i < p.count; i++) idxArr[iOff + i] = i + vOff;
          iOff += p.count;
        }
        vOff += p.count;
      }
      const mergedGeo = trackGeo(new THREE.BufferGeometry());
      mergedGeo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
      mergedGeo.setAttribute('normal', new THREE.BufferAttribute(normArr, 3));
      if (uvArr) mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uvArr, 2));
      mergedGeo.setIndex(new THREE.BufferAttribute(idxArr, 1));
      mergedGeo.computeBoundingBox();
      mergedGeo.computeBoundingSphere();
      const bm = new THREE.Mesh(mergedGeo, b.mat);
      bm.castShadow = b.castShadow;
      bm.receiveShadow = b.receiveShadow;
      batchedMeshes.push(bm);
    });
    for (const m of toRemove) m.parent?.remove(m);
    for (const bm of batchedMeshes) extHouseGroup.add(bm);
  }

  // Note: extHouseGroup is intentionally NOT pushed to interactables so players never accidentally enter the house.
  // Only clicking the floating yellow door triangle marker enters Room 1!

  // ==================== LUSH PAINTERLY PINE TREES, HILLS & CITY SKYLINE ====================
  const treeList: [number, number, number][] = [
    [-12.4, -3.5, 1.25],
    [-13.8, 1.4, 1.1],
    [-12.2, -14.8, 1.35],
    [-5.6, -15.8, 1.2],
    [1.6, -16.1, 1.3],
    [8.4, -15.5, 1.25],
    [12.4, -14.4, 1.3],
    [12.6, -3.6, 1.4],
    [13.4, 1.8, 1.15],
    [15.6, -7.2, 1.15],
    [-16.0, -8.8, 1.2],
    [-15.6, 16.5, 1.25],
    [15.6, 16.8, 1.2],
  ];
  const pineAssets = createLushPineTreeAssets(maxAnisotropy);
  pineAssets.geometries.forEach(trackGeo);
  pineAssets.materials.forEach(trackMat);
  pineAssets.textures.forEach(trackTex);
  populatePineTreeForest(group, treeList, pineAssets, enableShadows);

  // Smooth, gently rolling atmospheric mountain layers (low enough so distant skyline silhouettes stay gracefully visible!)
  const hillNearMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#7AC07E', fog: false })
  );
  const hillMidMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#9AC7B8', fog: false })
  );
  const hillFarMat = trackMat(
    new THREE.MeshBasicMaterial({ color: '#B7D4E3', fog: false })
  );
  const smoothHillGeo = trackGeo(new THREE.SphereGeometry(1, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.5));

  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const isFar = i % 2 === 1;
    const dist = isFar ? 48.0 + (i % 3) * 1.4 : 42.5 + (i % 3) * 1.4;
    const h = isFar ? 4.4 + (i % 3) * 1.1 : 2.5 + (i % 3) * 0.8;
    const rx = isFar ? 11.8 + (i % 3) * 2.2 : 9.0 + (i % 3) * 1.8;
    const hill = new THREE.Mesh(
      smoothHillGeo,
      isFar ? (i % 4 === 1 ? hillFarMat : hillMidMat) : hillNearMat
    );
    hill.position.set(Math.cos(a) * dist, -0.45, Math.sin(a) * dist - 2);
    hill.rotation.y = -a + Math.PI / 2;
    hill.scale.set(rx, h, rx * 0.5);
    group.add(hill);
  }

  // Distant atmospheric high-rise city skyline silhouettes (clear soft blue-slate shadows rising behind the rolling hills!)
  const skylineNearMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#7F9FB8',
      transparent: true,
      opacity: 0.84,
      fog: false,
      depthWrite: true,
    })
  );
  const skylineFarMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#9CB8CE',
      transparent: true,
      opacity: 0.72,
      fog: false,
      depthWrite: true,
    })
  );
  const cityClusters = [
    // Behind-house horizon (-Z)
    -2.66, -2.55, -2.44, -2.33, -2.21, -2.1, -1.99, -1.87,
    -0.96, -0.84, -0.72, -0.6, -0.48, -0.36, -0.24,
    // Across-the-road distant horizon (+Z) so looking past the meadow shows charming faded city towers!
    0.42, 0.54, 0.65, 0.76, 0.88,
    1.92, 2.04, 2.15, 2.27, 2.38, 2.5,
  ];
  cityClusters.forEach((ang, idx) => {
    const isFar = idx % 2 === 1;
    const dist = isFar ? 46.2 + (idx % 3) * 0.9 : 43.2 + (idx % 3) * 0.8;
    const bw = 1.9 + (idx % 3) * 0.75;
    const bh = 8.4 + ((idx * 7) % 5) * 2.2;
    const bd = 1.5;
    const mat = isFar ? skylineFarMat : skylineNearMat;
    const towerGrp = new THREE.Group();
    towerGrp.position.set(Math.cos(ang) * dist, 0, Math.sin(ang) * dist - 2);
    towerGrp.lookAt(0, 0, -2);
    const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw, bh, bd)), mat);
    body.position.y = bh * 0.5;
    towerGrp.add(body);
    // Subtle architectural setbacks / spire crowns (zero harsh window dots!)
    if (idx % 3 === 0) {
      const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw * 0.64, 2.2, bd * 0.86)), mat);
      top.position.y = bh + 1.1;
      towerGrp.add(top);
    } else if (idx % 3 === 1) {
      const spire = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.2, 2.8, 6)), mat);
      spire.position.y = bh + 1.4;
      towerGrp.add(spire);
    } else {
      const crown = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bw * 0.45, 1.4, bd * 0.75)), mat);
      crown.position.set(bw * 0.14, bh + 0.7, 0);
      towerGrp.add(crown);
    }
    group.add(towerGrp);
  });

  const updateFrame = (elapsed: number) => {
    const dt = Math.min(0.1, Math.max(0.001, lastElapsed === 0 ? 0.016 : elapsed - lastElapsed));
    lastElapsed = elapsed;

    const blink = 0.55 + Math.abs(Math.sin(elapsed * 4.2)) * 0.85;
    portalMarkerMat.emissiveIntensity = blink;
    glowRingMat.opacity = 0.28 + Math.abs(Math.sin(elapsed * 4.2)) * 0.36;
    portalMarkers.forEach((m, i) => {
      const baseY = (m.userData.baseY as number) ?? 0.62;
      m.position.y = baseY + Math.sin(elapsed * 3.2 + i * 1.1) * 0.08;
      m.rotation.y = elapsed * 2.0 + i;
    });
    smokePuffs.forEach((puff, idx) => {
      const phase = ((elapsed * 0.32 + idx / 3) % 1);
      puff.position.y = 7.76 + phase * 1.55;
      puff.position.x = -2.45 + Math.sin(elapsed * 1.2 + idx * 1.7) * 0.14 + phase * 0.22;
      puff.scale.setScalar(0.65 + phase * 1.15);
      (puff.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.48;
    });

    // Stove fire, embers, steam & ready badge animations
    emberMat.emissiveIntensity = stoveCookingActive
      ? 1.15 + Math.sin(elapsed * 10.5) * 0.35
      : 0.28 + Math.sin(elapsed * 3.0) * 0.08;
    stoveFlames.forEach((fl, idx) => {
      fl.visible = stoveCookingActive;
      if (stoveCookingActive) {
        const wave = Math.sin(elapsed * 14 + idx * 1.9);
        fl.scale.set(0.92 + wave * 0.12, 0.88 + Math.abs(wave) * 0.32, 0.92 - wave * 0.1);
        fl.position.y = ((fl.userData.baseY as number) ?? 0.32) + Math.abs(wave) * 0.03;
      }
    });
    stoveSteamPuffs.forEach((puff, idx) => {
      const mat = puff.material as THREE.MeshBasicMaterial;
      if (!stoveCookingActive) {
        mat.opacity = 0;
        return;
      }
      const phase = (elapsed * 0.65 + idx * 0.25) % 1;
      puff.position.y = 1.24 + phase * 1.05;
      puff.position.x = (idx % 2 === 0 ? -0.58 : 0.0) + Math.sin(elapsed * 2.2 + idx) * 0.08;
      puff.scale.setScalar(0.55 + phase * 0.95);
      mat.opacity = (1 - phase) * 0.56;
    });
    if (stoveReadyActive) {
      stoveBadgeGroup.position.y = 2.58 + Math.sin(elapsed * 4.0) * 0.1;
      stoveBadgeGroup.rotation.y = elapsed * 2.4;
    }

    // Delivery cart off-map driving animation (leaves left toward -28, returns from right +24 -> cartHomeX)
    const driveSpeed = 7.4;
    if (cartMode === 'leaving') {
      cartPosX -= driveSpeed * dt;
      cartGroup.position.x = cartPosX;
      cartGroup.position.y = Math.abs(Math.sin(elapsed * 22)) * 0.032;
      cartWheels.forEach((w) => {
        w.rotation.z -= driveSpeed * dt * 2.8;
      });
      if (cartPosX <= -28) {
        cartMode = 'away';
        cartGroup.visible = false;
        cartGroup.position.y = 0;
      }
    } else if (cartMode === 'returning') {
      cartPosX -= driveSpeed * dt;
      if (cartPosX <= cartHomeX) {
        cartPosX = cartHomeX;
        cartMode = 'parked';
        cartGroup.position.y = 0;
      } else {
        cartGroup.position.y = Math.abs(Math.sin(elapsed * 22)) * 0.032;
      }
      cartGroup.position.x = cartPosX;
      cartWheels.forEach((w) => {
        w.rotation.z -= driveSpeed * dt * 2.8;
      });
    }
  };

  return {
    group,
    interactables,
    portalMarkers,
    portalMarkerMat,
    glowRingMat,
    doorPortalPos: new THREE.Vector3(YARD_BOUNDS.doorX, 0.04, YARD_BOUNDS.doorZ),
    shopPortalPos: shopPortalPos.clone(),
    stovePortalPos: stovePortalPos.clone(),
    cartPortalPos: cartPortalPos.clone(),
    benchSitPos: new THREE.Vector3(5.55, 0.004, 1.38),
    benchSitYaw: -0.35,
    setStoveCooking,
    setStoveReadyBadge,
    setCartMode,
    getCartMode,
    setExteriorStyle,
    setSignName,
    updateFrame,
    dispose: () => {
      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
      for (const t of disposables.textures) t.dispose();
      for (const cb of disposables.callbacks) cb();
    },
  };
}
