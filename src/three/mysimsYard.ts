import * as THREE from 'three';
import { AabbObstacle } from '../utils/roomPathfinding';
import { createLushPineTreeAssets, populatePineTreeForest } from './mysimsTown';
import { buildCropStageMesh, buildFarmProductPreview } from './mysimsYardItems';

export type YardInteractKind = 'enter-house' | 'bench' | 'signboard' | 'yard-shop';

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
  benchSitPos: THREE.Vector3;
  benchSitYaw: number;
  updateFrame: (elapsed: number) => void;
  dispose: () => void;
}

export const YARD_BOUNDS = {
  minX: -14.2,
  maxX: 15.4,
  minZ: -12.15,
  maxZ: 20.5,
  doorX: 0,
  doorZ: 1.15,
};

// AABB obstacles inside the walkable yard (house footprint, solid outer side/back fences, bench, signboard, shop)
export const YARD_OBSTACLES: AabbObstacle[] = [
  // Main 2-story house footprint + front porch steps
  { minX: -4.45, maxX: 4.45, minZ: -6.35, maxZ: 0.55 },
  // Front-left flower beds & front-right flower beds hugging house wall
  { minX: -4.0, maxX: -1.15, minZ: 0.0, maxZ: 0.68 },
  { minX: 1.15, maxX: 4.0, minZ: 0.0, maxZ: 0.68 },
  // Solid outer boundary blocks (prevents crossing side/back fences OR sneaking behind the house from the sidewalk)
  { minX: -28, maxX: -9.62, minZ: -28, maxZ: 5.58 },
  { minX: 9.62, maxX: 28, minZ: -28, maxZ: 5.58 },
  { minX: -28, maxX: 28, minZ: -28, maxZ: -12.42 },
  // Front-left white picket fence (leaves gate gap x: -1.18 .. +1.18 open!)
  { minX: -9.95, maxX: -1.18, minZ: 5.2, maxZ: 5.66 },
  // Front-right white picket fence
  { minX: 1.18, maxX: 9.95, minZ: 5.2, maxZ: 5.66 },
  // Gate signboard slightly ahead of front-left fence
  { minX: -3.25, maxX: -1.65, minZ: 5.45, maxZ: 5.95 },
  // Wooden garden bench on right lawn
  { minX: 4.82, maxX: 6.28, minZ: 0.92, maxZ: 1.78 },
  // Mobile Farm Shop Bus parked straight on the right sidewalk bay (clear of front fence & gate)
  { minX: 10.35, maxX: 14.08, minZ: 4.92, maxZ: 6.72 },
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
      5,
      1.2
    )
  );
  const sidewalkMat = trackMat(
    new THREE.MeshStandardMaterial({ map: sidewalkTex, roughness: 0.85 })
  );
  const sidewalkMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(40, 0.06, 2.2)),
    sidewalkMat
  );
  sidewalkMesh.position.set(0, 0.0, 6.6);
  sidewalkMesh.receiveShadow = enableShadows;
  group.add(sidewalkMesh);

  const curbMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(40, 0.09, 0.22)),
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
        ctx.fillStyle = '#FAF6EC';
        for (let x = 36; x < 1024; x += 170) {
          ctx.fillRect(x, 512 * 0.48, 92, 16);
        }
      },
      maxAnisotropy,
      3,
      1
    )
  );
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({ map: roadTex, roughness: 0.9 })
  );
  const roadGeo = trackGeo(new THREE.PlaneGeometry(48, 6.2));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(0, -0.004, 11.03);
  roadMesh.receiveShadow = enableShadows;
  group.add(roadMesh);

  // ==================== WHITE PICKET FENCE & POSTS (100% ARCHITECTURE) ====================
  const picketPositions: { x: number; z: number; rotY: number }[] = [];
  for (let x = -9.62; x <= -1.36; x += 0.34) {
    picketPositions.push({ x, z: 5.45, rotY: 0 });
  }
  for (let x = 1.36; x <= 9.62; x += 0.34) {
    picketPositions.push({ x, z: 5.45, rotY: 0 });
  }
  for (let z = -12.42; z <= 5.25; z += 0.34) {
    picketPositions.push({ x: -9.8, z, rotY: Math.PI * 0.5 });
    picketPositions.push({ x: 9.8, z, rotY: Math.PI * 0.5 });
  }
  for (let x = -9.62; x <= 9.62; x += 0.34) {
    picketPositions.push({ x, z: -12.6, rotY: 0 });
  }

  const picketShape = new THREE.Shape();
  picketShape.moveTo(-0.085, 0);
  picketShape.lineTo(0.085, 0);
  picketShape.lineTo(0.085, 0.52);
  picketShape.lineTo(0, 0.66);
  picketShape.lineTo(-0.085, 0.52);
  picketShape.closePath();
  const picketGeo = trackGeo(
    new THREE.ExtrudeGeometry(picketShape, { depth: 0.045, bevelEnabled: false })
  );
  picketGeo.translate(0, 0, -0.0225);

  const picketInst = new THREE.InstancedMesh(
    picketGeo,
    fenceIvoryMat,
    picketPositions.length
  );
  picketInst.castShadow = enableShadows;
  picketInst.receiveShadow = enableShadows;
  const dummy = new THREE.Object3D();
  picketPositions.forEach((p, idx) => {
    dummy.position.set(p.x, 0, p.z);
    dummy.rotation.set(0, p.rotY, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    picketInst.setMatrixAt(idx, dummy.matrix);
  });
  picketInst.instanceMatrix.needsUpdate = true;
  picketInst.computeBoundingSphere();
  group.add(picketInst);

  const railSpecs: [number, number, number, number, number][] = [
    [-5.49, 5.405, 8.62, 0.036, 0],
    [5.49, 5.405, 8.62, 0.036, 0],
    [-9.755, -3.575, 18.05, 0.036, Math.PI * 0.5],
    [9.755, -3.575, 18.05, 0.036, Math.PI * 0.5],
    [0, -12.555, 19.6, 0.036, 0],
  ];
  for (const [rx, rz, len, thick, rotY] of railSpecs) {
    const rGeo = trackGeo(new THREE.BoxGeometry(len, 0.072, thick));
    for (const ry of [0.18, 0.44]) {
      const rail = new THREE.Mesh(rGeo, fenceIvoryMat);
      rail.position.set(rx, ry, rz);
      rail.rotation.y = rotY;
      rail.castShadow = enableShadows;
      group.add(rail);
    }
  }

  const postPositions: [number, number][] = [
    [-9.8, 5.45],
    [-5.5, 5.45],
    [-1.18, 5.45],
    [1.18, 5.45],
    [5.5, 5.45],
    [9.8, 5.45],
    [-9.8, -3.58],
    [9.8, -3.58],
    [-9.8, -12.6],
    [0, -12.6],
    [9.8, -12.6],
  ];
  const postGeo = trackGeo(new THREE.BoxGeometry(0.16, 0.78, 0.16));
  const postCapGeo = trackGeo(new THREE.ConeGeometry(0.125, 0.12, 4));
  postCapGeo.rotateY(Math.PI * 0.25);
  for (const [px, pz] of postPositions) {
    const post = new THREE.Mesh(postGeo, fenceIvoryMat);
    post.position.set(px, 0.39, pz);
    post.castShadow = enableShadows;
    const cap = new THREE.Mesh(postCapGeo, fenceIvoryMat);
    cap.position.set(px, 0.842, pz);
    group.add(post, cap);
  }

  // ==================== GATE SIGNBOARD ====================
  const signTex = trackTex(
    makeCanvasTexture(
      512,
      256,
      (ctx) => {
        ctx.fillStyle = '#FAF2DE';
        ctx.fillRect(0, 0, 512, 256);
        ctx.strokeStyle = '#9E6E42';
        ctx.lineWidth = 14;
        ctx.strokeRect(10, 10, 492, 236);
        ctx.strokeStyle = '#D5A76B';
        ctx.lineWidth = 4;
        ctx.strokeRect(24, 24, 464, 208);

        ctx.fillStyle = '#4B3723';
        ctx.beginPath();
        ctx.arc(256, 52, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#7A502C';
        ctx.beginPath();
        ctx.moveTo(256 - 72, 56);
        ctx.quadraticCurveTo(256 - 30, 34, 256, 52);
        ctx.quadraticCurveTo(256 + 30, 34, 256 + 72, 56);
        ctx.stroke();

        ctx.fillStyle = '#3B2816';
        ctx.font = '800 54px "Nunito", "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Nhà AVA Home', 256, 158);
      },
      maxAnisotropy
    )
  );
  const signFaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: signTex,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const signGroup = new THREE.Group();
  signGroup.position.set(-2.45, 0, 5.64);
  const signLegGeo = trackGeo(new THREE.BoxGeometry(0.085, 1.04, 0.07));
  for (const sx of [-0.56, 0.56]) {
    const leg = new THREE.Mesh(signLegGeo, darkWoodMat);
    leg.position.set(sx, 0.52, -0.048);
    leg.castShadow = enableShadows;
    signGroup.add(leg);
  }
  const board = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.46, 0.64, 0.068)), [
    darkWoodMat,
    darkWoodMat,
    darkWoodMat,
    darkWoodMat,
    signFaceMat,
    darkWoodMat,
  ]);
  board.position.set(0, 0.84, 0.024);
  board.castShadow = enableShadows;
  const boardCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.52, 0.05, 0.085)),
    darkWoodMat
  );
  boardCap.position.set(0, 1.186, 0.024);
  boardCap.castShadow = enableShadows;
  signGroup.add(board, boardCap);
  tagYardInteractable(
    signGroup,
    'signboard',
    'Bảng Tên Nhà AVA',
    'Bấm vào ngôi nhà để bước vào Phòng 1'
  );
  group.add(signGroup);
  interactables.push(signGroup);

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

  // Front door interactive marker (gate marker moved to represent Trụ Shop Sân Vườn below)
  const doorMarkerObj = addPortalMarker(YARD_BOUNDS.doorX, 0.045, YARD_BOUNDS.doorZ);
  tagYardInteractable(
    doorMarkerObj.marker,
    'enter-house',
    'Cửa Chính Nhà AVA',
    'Bấm để vào Phòng 1 (Phòng khách)'
  );
  interactables.push(doorMarkerObj.marker);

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

  // ==================== FLOWER CLUSTERS, POTS & GARDEN BENCH ====================
  const bushGeo = trackGeo(new THREE.DodecahedronGeometry(0.22, 0));
  const bloomGeo = trackGeo(new THREE.SphereGeometry(0.055, 8, 6));
  const addFlowerCluster = (fx: number, fz: number) => {
    const bush = new THREE.Mesh(bushGeo, foliageMat);
    bush.position.set(fx, 0.14, fz);
    bush.scale.set(1.2, 0.7, 0.9);
    bush.castShadow = enableShadows;
    group.add(bush);
    for (let b = 0; b < 4; b++) {
      const fl = new THREE.Mesh(
        bloomGeo,
        b % 3 === 0 ? flowerCoralMat : b % 2 === 0 ? flowerPinkMat : flowerYellowMat
      );
      fl.position.set(
        fx + (b - 1.5) * 0.1,
        0.24 + (b % 2) * 0.04,
        fz + (b % 2 === 0 ? 0.08 : -0.06)
      );
      group.add(fl);
    }
  };

  for (const fx of [-3.6, -2.55, -1.55, 1.55, 2.55, 3.6]) {
    addFlowerCluster(fx, 0.36);
  }

  // Static right-fence flower pots removed: 1 movable starter terracotta pot is spawned via yardFarm state

  const benchGroup = new THREE.Group();
  benchGroup.position.set(5.55, 0, 1.35);
  benchGroup.rotation.y = -0.35;
  const bSeat = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.35, 0.07, 0.46)),
    woodOakMat
  );
  bSeat.position.y = 0.38;
  bSeat.castShadow = enableShadows;
  const bBack = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.35, 0.38, 0.06)),
    woodOakMat
  );
  bBack.position.set(0, 0.64, -0.2);
  bBack.rotation.x = -0.14;
  bBack.castShadow = enableShadows;
  const benchLegGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.38, 0.42));
  for (const lx of [-0.55, 0.55]) {
    const leg = new THREE.Mesh(benchLegGeo, darkWoodMat);
    leg.position.set(lx, 0.19, 0);
    leg.castShadow = enableShadows;
    benchGroup.add(leg);
  }
  benchGroup.add(bSeat, bBack);
  tagYardInteractable(
    benchGroup,
    'bench',
    'Ghế Gỗ Sân Vườn',
    'Bấm để ngồi hóng gió trước sân'
  );
  group.add(benchGroup);
  interactables.push(benchGroup);

  // ==================== COZY 2-STORY STORYBOOK HOME EXTERIOR ====================
  const extHouseGroup = new THREE.Group();
  group.add(extHouseGroup);

  // Warm sunlit creamy clapboard siding + decorative brick-stone base wainscot (Ground Floor)
  const exteriorTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx) => {
        ctx.fillStyle = '#FFF5DF';
        ctx.fillRect(0, 0, 512, 512);
        // Soft clapboard plank shading & warm shadow line
        for (let y = 0; y < 512 * 0.78; y += 34) {
          const plankGrad = ctx.createLinearGradient(0, y, 0, y + 34);
          plankGrad.addColorStop(0, '#FFF8E8');
          plankGrad.addColorStop(0.85, '#F5E7CA');
          plankGrad.addColorStop(1, '#E6D4B2');
          ctx.fillStyle = plankGrad;
          ctx.fillRect(0, y, 512, 34);
        }
        // Cozy warm stone-brick plinth skirt at bottom
        ctx.fillStyle = '#D5A77B';
        ctx.fillRect(0, 512 * 0.78, 512, 512 * 0.22);
        for (let row = 0; row < 3; row++) {
          const ry = 512 * 0.79 + row * 36;
          const off = (row % 2) * 38;
          for (let rx = -38; rx < 512; rx += 76) {
            ctx.fillStyle = (row + Math.floor(rx / 76)) % 2 === 0 ? '#DFB489' : '#CA9A6D';
            ctx.fillRect(rx + off + 3, ry + 3, 70, 30);
          }
        }
        ctx.fillStyle = '#B88454';
        ctx.fillRect(0, 512 * 0.78, 512, 10);
      },
      maxAnisotropy,
      2,
      1
    )
  );
  const exteriorWallMat = trackMat(
    new THREE.MeshStandardMaterial({ map: exteriorTex, roughness: 0.82 })
  );

  // Matching warm cream clapboard texture for 2nd floor & gable (never flat/dull!)
  const upperSidingTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx) => {
        ctx.fillStyle = '#FFF6E2';
        ctx.fillRect(0, 0, 512, 512);
        for (let y = 0; y < 512; y += 36) {
          const plankGrad = ctx.createLinearGradient(0, y, 0, y + 36);
          plankGrad.addColorStop(0, '#FFF9EB');
          plankGrad.addColorStop(0.86, '#F6E8CC');
          plankGrad.addColorStop(1, '#E7D5B3');
          ctx.fillStyle = plankGrad;
          ctx.fillRect(0, y, 512, 36);
        }
      },
      maxAnisotropy,
      2,
      1.4
    )
  );
  const exteriorUpperWallMat = trackMat(
    new THREE.MeshStandardMaterial({ map: upperSidingTex, roughness: 0.82 })
  );

  // Cozy sunlit sky + warm indoor golden glow inside windows with soft cream curtains
  const exteriorWindowTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx) => {
        const grad = ctx.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, '#72C2EE');
        grad.addColorStop(0.5, '#AEE3FA');
        grad.addColorStop(0.82, '#FCE8BC');
        grad.addColorStop(1, '#FAD089');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 256, 256);

        // Glass glint stripe
        ctx.fillStyle = 'rgba(255, 255, 255, 0.34)';
        ctx.beginPath();
        ctx.moveTo(46, 0);
        ctx.lineTo(94, 0);
        ctx.lineTo(36, 256);
        ctx.lineTo(-10, 256);
        ctx.closePath();
        ctx.fill();

        // Cozy ruffled cream curtains on left & right
        ctx.fillStyle = '#FDF4E1';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(56, 0);
        ctx.quadraticCurveTo(32, 128, 56, 256);
        ctx.lineTo(0, 256);
        ctx.closePath();
        ctx.fill();

        ctx.beginPath();
        ctx.moveTo(256, 0);
        ctx.lineTo(200, 0);
        ctx.quadraticCurveTo(224, 128, 200, 256);
        ctx.lineTo(256, 256);
        ctx.closePath();
        ctx.fill();

        // Soft curtain fold lines
        ctx.strokeStyle = 'rgba(206, 174, 134, 0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(24, 0);
        ctx.quadraticCurveTo(16, 128, 26, 256);
        ctx.moveTo(232, 0);
        ctx.quadraticCurveTo(240, 128, 230, 256);
        ctx.stroke();
      },
      maxAnisotropy
    )
  );
  const exteriorWindowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: exteriorWindowTex,
      emissive: '#FFE7B5',
      emissiveIntensity: 0.14,
      roughness: 0.28,
      metalness: 0.05,
    })
  );

  // Warm Cinnamon-Terracotta Cottage Shingle Roof Texture
  const roofTex = trackTex(
    makeCanvasTexture(
      512,
      512,
      (ctx) => {
        ctx.fillStyle = '#A8583E';
        ctx.fillRect(0, 0, 512, 512);
        const rows = 8;
        const cols = 8;
        const rw = 512 / cols;
        const rh = 512 / rows;
        for (let r = 0; r < rows; r++) {
          const offset = (r % 2) * (rw * 0.5);
          for (let c = -1; c <= cols; c++) {
            const shade =
              (r + c) % 3 === 0 ? '#BA6549' : (r + c) % 2 === 0 ? '#9D5037' : '#C57052';
            ctx.fillStyle = shade;
            ctx.beginPath();
            ctx.roundRect(c * rw + offset + 2, r * rh + 2, rw - 4, rh - 5, [4, 4, 10, 10]);
            ctx.fill();
            ctx.fillStyle = 'rgba(72, 28, 16, 0.20)';
            ctx.fillRect(c * rw + offset, (r + 1) * rh - 4, rw, 4);
          }
        }
      },
      maxAnisotropy,
      4,
      3
    )
  );
  const roofMat = trackMat(
    new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.78 })
  );

  // Detailed carved front door texture
  const doorTex = trackTex(
    makeCanvasTexture(
      256,
      512,
      (ctx) => {
        ctx.fillStyle = '#C97F47';
        ctx.fillRect(0, 0, 256, 512);
        // Subtle vertical wood planks
        for (let x = 0; x < 256; x += 42) {
          ctx.fillStyle = x % 84 === 0 ? 'rgba(255,228,190,0.08)' : 'rgba(85,42,16,0.08)';
          ctx.fillRect(x, 0, 42, 512);
          ctx.fillStyle = 'rgba(92,48,18,0.22)';
          ctx.fillRect(x, 0, 2, 512);
        }
        // Lower carved inset panels
        ctx.strokeStyle = '#995729';
        ctx.lineWidth = 6;
        ctx.strokeRect(32, 290, 82, 175);
        ctx.strokeRect(142, 290, 82, 175);
        ctx.fillStyle = '#D58D54';
        ctx.fillRect(36, 294, 74, 167);
        ctx.fillRect(146, 294, 74, 167);
      },
      maxAnisotropy
    )
  );
  const doorWoodMat = trackMat(
    new THREE.MeshStandardMaterial({ map: doorTex, roughness: 0.68 })
  );

  // Brick chimney texture
  const brickTex = trackTex(
    makeCanvasTexture(
      256,
      256,
      (ctx) => {
        ctx.fillStyle = '#D16547';
        ctx.fillRect(0, 0, 256, 256);
        const rh = 32;
        const rw = 64;
        for (let r = 0; r < 8; r++) {
          const off = (r % 2) * 32;
          for (let c = -1; c <= 4; c++) {
            ctx.fillStyle = (r + c) % 3 === 0 ? '#DE7455' : (r + c) % 2 === 0 ? '#C4583B' : '#D6694A';
            ctx.fillRect(c * rw + off + 3, r * rh + 3, rw - 6, rh - 6);
          }
        }
      },
      maxAnisotropy,
      1,
      1.5
    )
  );
  const chimneyMat = trackMat(
    new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.84 })
  );

  // Helper: lush flower arrangement inside flower boxes & planters
  const addLushFlowerRow = (
    parent: THREE.Object3D,
    spanW: number,
    y: number,
    z: number,
    count: number
  ) => {
    const leafGeo = trackGeo(new THREE.DodecahedronGeometry(0.085, 0));
    const petalGeo = trackGeo(new THREE.SphereGeometry(0.044, 8, 6));
    for (let i = 0; i < count; i++) {
      const fx = count === 1 ? 0 : -spanW * 0.5 + (i / (count - 1)) * spanW;
      const tuft = new THREE.Mesh(leafGeo, foliageMat);
      tuft.position.set(fx, y, z + (i % 2 === 0 ? 0.01 : -0.01));
      tuft.scale.set(1.25, 0.72, 0.95);
      parent.add(tuft);
      const bloomMat =
        i % 4 === 0
          ? flowerPinkMat
          : i % 4 === 1
          ? flowerYellowMat
          : i % 4 === 2
          ? flowerCoralMat
          : flowerLavenderMat;
      const flMain = new THREE.Mesh(petalGeo, bloomMat);
      flMain.position.set(fx, y + 0.055, z + 0.018);
      const flSide = new THREE.Mesh(petalGeo, i % 2 === 0 ? flowerYellowMat : flowerPinkMat);
      flSide.scale.setScalar(0.75);
      flSide.position.set(fx + 0.045, y + 0.04, z - 0.01);
      parent.add(flMain, flSide);
    }
  };

  // Cozy Layered Cottage Window (cream inner sash + warm oak outer casing + shutters + lush flower box)
  const addCozyWindow = (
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

    // Warm glass pane
    const pane = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w - 0.12, h - 0.12, 0.04)),
      exteriorWindowMat
    );
    pane.position.z = 0.022;
    wg.add(pane);

    // Crisp cream inner sash + cross mullions
    const hSashGeo = trackGeo(new THREE.BoxGeometry(w - 0.04, 0.06, 0.065));
    const vSashGeo = trackGeo(new THREE.BoxGeometry(0.06, h - 0.04, 0.065));
    const mullVGeo = trackGeo(new THREE.BoxGeometry(0.036, h - 0.10, 0.026));
    const mullHGeo = trackGeo(new THREE.BoxGeometry(w - 0.10, 0.036, 0.026));

    const topSash = new THREE.Mesh(hSashGeo, creamTrimMat);
    topSash.position.set(0, h * 0.5 - 0.03, 0.045);
    const botSash = new THREE.Mesh(hSashGeo, creamTrimMat);
    botSash.position.set(0, -h * 0.5 + 0.03, 0.045);
    const leftSash = new THREE.Mesh(vSashGeo, creamTrimMat);
    leftSash.position.set(-w * 0.5 + 0.03, 0, 0.045);
    const rightSash = new THREE.Mesh(vSashGeo, creamTrimMat);
    rightSash.position.set(w * 0.5 - 0.03, 0, 0.045);
    const mV = new THREE.Mesh(mullVGeo, creamTrimMat);
    mV.position.set(0, 0, 0.048);
    const mH = new THREE.Mesh(mullHGeo, creamTrimMat);
    mH.position.set(0, 0.06, 0.048);
    wg.add(topSash, botSash, leftSash, rightSash, mV, mH);

    // Warm honey-oak outer casing + thicker sill & lintel
    const outerSideGeo = trackGeo(new THREE.BoxGeometry(0.085, h + 0.06, 0.095));
    const leftTrim = new THREE.Mesh(outerSideGeo, trimOakMat);
    leftTrim.position.set(-w * 0.5 - 0.015, 0, 0.052);
    const rightTrim = new THREE.Mesh(outerSideGeo, trimOakMat);
    rightTrim.position.set(w * 0.5 + 0.015, 0, 0.052);
    const topLintel = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.18, 0.10, 0.12)),
      trimOakMat
    );
    topLintel.position.set(0, h * 0.5 + 0.035, 0.062);
    topLintel.castShadow = enableShadows;
    const botSill = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(w + 0.18, 0.085, 0.14)),
      trimOakMat
    );
    botSill.position.set(0, -h * 0.5 - 0.032, 0.068);
    botSill.castShadow = enableShadows;
    wg.add(leftTrim, rightTrim, topLintel, botSill);

    if (withShutters) {
      const shutterMat = trackMat(
        new THREE.MeshStandardMaterial({ color: '#6AA77C', roughness: 0.76 })
      );
      const shutterGeo = trackGeo(new THREE.BoxGeometry(0.24, h - 0.02, 0.045));
      for (const side of [-1, 1]) {
        const sh = new THREE.Mesh(shutterGeo, shutterMat);
        sh.position.set(side * (w * 0.5 + 0.19), 0, 0.034);
        sh.castShadow = enableShadows;
        wg.add(sh);
      }
    }

    if (withFlowerBox) {
      const box = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.94, 0.17, 0.22)),
        woodOakMat
      );
      box.position.set(0, -h * 0.5 - 0.155, 0.12);
      box.castShadow = enableShadows;
      const boxRim = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.98, 0.038, 0.24)),
        trimOakMat
      );
      boxRim.position.set(0, -h * 0.5 - 0.075, 0.12);
      const boxSoil = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(w * 0.88, 0.03, 0.18)),
        soilMat
      );
      boxSoil.position.set(0, -h * 0.5 - 0.07, 0.12);
      wg.add(box, boxRim, boxSoil);
      addLushFlowerRow(wg, w * 0.72, -h * 0.5 - 0.02, 0.12, 5);
    }
    parent.add(wg);
  };

  // ---------------- GROUND FLOOR ----------------
  const gfBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.6, 2.5, 6.2)),
    exteriorWallMat
  );
  gfBox.position.set(0, 1.25, -3.1);
  gfBox.castShadow = enableShadows;
  gfBox.receiveShadow = enableShadows;
  extHouseGroup.add(gfBox);

  // Corner timber pilasters with subtle stone plinth feet
  const gfCornerGeo = trackGeo(new THREE.BoxGeometry(0.25, 2.496, 0.25));
  for (const [cx, cz] of [
    [-4.3, 0.0],
    [4.3, 0.0],
    [-4.3, -6.2],
    [4.3, -6.2],
  ] as const) {
    const col = new THREE.Mesh(gfCornerGeo, trimOakMat);
    col.position.set(cx, 1.248, cz);
    col.castShadow = enableShadows;
    extHouseGroup.add(col);
  }

  // ---------------- COZY FRONT ENTRANCE, PORCH CANOPY & HANGING LANTERNS ----------------
  // Warm stone porch plinth + welcome doormat
  const porchStep = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.92, 0.07, 0.78)),
    stonePadMat
  );
  porchStep.position.set(0, 0.04, 0.39);
  porchStep.receiveShadow = enableShadows;
  const welcomeMatMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.96, 0.018, 0.44)),
    trackMat(new THREE.MeshStandardMaterial({ color: '#D47B56', roughness: 0.92 }))
  );
  welcomeMatMesh.position.set(0, 0.082, 0.44);
  welcomeMatMesh.receiveShadow = enableShadows;
  extHouseGroup.add(porchStep, welcomeMatMesh);

  // Cream outer door trim + carved oak front door + cozy wreath & upper window
  const extDoorJambGeo = trackGeo(new THREE.BoxGeometry(0.11, 2.12, 0.14));
  for (const dx of [-0.73, 0.73]) {
    const jamb = new THREE.Mesh(extDoorJambGeo, creamTrimMat);
    jamb.position.set(dx, 1.06, 0.072);
    extHouseGroup.add(jamb);
  }
  const extDoorLintel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.57, 0.11, 0.15)),
    creamTrimMat
  );
  extDoorLintel.position.set(0, 2.09, 0.074);

  const extDoorLeaf = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(1.356, 2.016, 0.08)),
    doorWoodMat
  );
  extDoorLeaf.position.set(0, 1.01, 0.044);
  extDoorLeaf.castShadow = enableShadows;

  // Door window with cream mullions
  const extDoorGlass = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.68, 0.03)),
    exteriorWindowMat
  );
  extDoorGlass.position.set(0, 1.45, 0.095);
  const doorWinFrame = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.64, 0.76, 0.028)),
    creamTrimMat
  );
  doorWinFrame.position.set(0, 1.45, 0.082);
  const doorMullV = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.032, 0.68, 0.036)),
    creamTrimMat
  );
  doorMullV.position.set(0, 1.45, 0.102);
  const doorMullH = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.56, 0.032, 0.036)),
    creamTrimMat
  );
  doorMullH.position.set(0, 1.45, 0.102);

  // Cute evergreen welcome wreath on door below window
  const wreathRing = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.14, 0.042, 8, 18)),
    foliageMat
  );
  wreathRing.position.set(0, 0.90, 0.105);
  const wreathBow = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.09, 0.06, 0.04)),
    flowerCoralMat
  );
  wreathBow.position.set(0, 0.76, 0.125);

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F0C84B',
      metalness: 0.72,
      roughness: 0.25,
    })
  );
  const brassPlate = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.055, 0.16, 0.02)),
    brassMat
  );
  brassPlate.position.set(0.49, 0.96, 0.095);
  const extKnob = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.052, 10, 8)),
    brassMat
  );
  extKnob.position.set(0.49, 0.96, 0.13);

  // Covered Porch Awning with Cream Trim + Two Wooden Support Corbel Brackets
  const porchRoof = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.42, 0.12, 1.02)),
    roofMat
  );
  porchRoof.position.set(0, 2.33, 0.49);
  porchRoof.rotation.x = 0.16;
  porchRoof.castShadow = enableShadows;
  const porchFascia = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(2.46, 0.08, 0.07)),
    creamTrimMat
  );
  porchFascia.position.set(0, 2.25, 0.98);

  for (const bx of [-0.94, 0.94]) {
    const bracketV = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.09, 0.34, 0.09)),
      trimOakMat
    );
    bracketV.position.set(bx, 2.08, 0.08);
    const bracketDiag = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.46, 0.09)),
      trimOakMat
    );
    bracketDiag.position.set(bx, 2.12, 0.28);
    bracketDiag.rotation.x = 0.72;
    extHouseGroup.add(bracketV, bracketDiag);
  }

  // Two cozy wall lanterns beside the front door
  for (const lx of [-1.03, 1.03]) {
    const lanArm = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.05, 0.05, 0.16)),
      darkWoodMat
    );
    lanArm.position.set(lx, 1.92, 0.08);
    const lanCap = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.09, 0.07, 6)),
      darkWoodMat
    );
    lanCap.position.set(lx, 1.91, 0.16);
    const lanBulb = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.058, 0.048, 0.13, 8)),
      lanternGlowMat
    );
    lanBulb.position.set(lx, 1.82, 0.16);
    extHouseGroup.add(lanArm, lanCap, lanBulb);
  }

  // Pair of warm terracotta flower pots flanking the front door
  for (const px of [-1.02, 1.02]) {
    const dPotGroup = new THREE.Group();
    dPotGroup.position.set(px, 0, 0.24);
    const dPot = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.18, 0.13, 0.24, 12)),
      potMaterials[0]
    );
    dPot.position.y = 0.12;
    dPot.castShadow = enableShadows;
    const dBush = new THREE.Mesh(bushGeo, foliageMat);
    dBush.scale.set(0.8, 0.65, 0.8);
    dBush.position.y = 0.27;
    dPotGroup.add(dPot, dBush);
    addLushFlowerRow(dPotGroup, 0.14, 0.31, 0, 2);
    extHouseGroup.add(dPotGroup);
  }

  extHouseGroup.add(
    extDoorLintel,
    extDoorLeaf,
    doorWinFrame,
    extDoorGlass,
    doorMullV,
    doorMullH,
    wreathRing,
    wreathBow,
    brassPlate,
    extKnob,
    porchRoof,
    porchFascia
  );

  // Ground floor windows (with cute sage shutters + lush flower boxes!)
  addCozyWindow(extHouseGroup, 1.48, 1.12, -2.62, 1.38, 0.01, 0, true, true);
  addCozyWindow(extHouseGroup, 1.48, 1.12, 2.62, 1.38, 0.01, 0, true, true);
  addCozyWindow(extHouseGroup, 1.75, 1.12, -4.31, 1.38, -3.1, -Math.PI * 0.5, false, false);
  addCozyWindow(extHouseGroup, 1.75, 1.12, 4.31, 1.38, -3.1, Math.PI * 0.5, false, false);

  // Warm belt trim separating 1st & 2nd floor + crisp cream soffit lip
  const beltTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.94, 0.16, 6.54)),
    trimOakMat
  );
  beltTrim.position.set(0, 2.58, -3.1);
  beltTrim.castShadow = enableShadows;
  const beltCream = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.78, 0.06, 6.38)),
    creamTrimMat
  );
  beltCream.position.set(0, 2.48, -3.1);
  extHouseGroup.add(beltTrim, beltCream);

  // ---------------- SECOND FLOOR ----------------
  const sfBox = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.3, 2.26, 5.6)),
    exteriorUpperWallMat
  );
  sfBox.position.set(0, 3.79, -3.35);
  sfBox.castShadow = enableShadows;
  sfBox.receiveShadow = enableShadows;
  extHouseGroup.add(sfBox);

  const sfCornerGeo = trackGeo(new THREE.BoxGeometry(0.22, 2.256, 0.22));
  for (const [cx, cz] of [
    [-4.15, -0.55],
    [4.15, -0.55],
    [-4.15, -6.15],
    [4.15, -6.15],
  ] as const) {
    const col = new THREE.Mesh(sfCornerGeo, trimOakMat);
    col.position.set(cx, 3.79, cz);
    col.castShadow = enableShadows;
    extHouseGroup.add(col);
  }

  // ---------------- PROPORTIONAL BALCONY (ZERO CLIPPING WITH SIDE WINDOWS!) ----------------
  const balconyDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.26, 0.14, 1.04)),
    woodOakMat
  );
  balconyDeck.position.set(0, 2.732, -0.02);
  balconyDeck.castShadow = enableShadows;
  const balconyTrim = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.32, 0.06, 1.08)),
    creamTrimMat
  );
  balconyTrim.position.set(0, 2.66, -0.02);
  extHouseGroup.add(balconyDeck, balconyTrim);

  const balFrontTopRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.24, 0.08, 0.10)),
    trimOakMat
  );
  balFrontTopRail.position.set(0, 3.44, 0.45);
  const balFrontBotRail = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(3.20, 0.055, 0.06)),
    creamTrimMat
  );
  balFrontBotRail.position.set(0, 2.86, 0.45);
  extHouseGroup.add(balFrontTopRail, balFrontBotRail);

  const balNewelGeo = trackGeo(new THREE.BoxGeometry(0.11, 0.68, 0.11));
  const balFinialGeo = trackGeo(new THREE.SphereGeometry(0.065, 10, 8));
  for (const nx of [-1.58, 1.58]) {
    const np = new THREE.Mesh(balNewelGeo, trimOakMat);
    np.position.set(nx, 3.13, 0.45);
    np.castShadow = enableShadows;
    const fin = new THREE.Mesh(balFinialGeo, creamTrimMat);
    fin.position.set(nx, 3.51, 0.45);
    extHouseGroup.add(np, fin);
  }

  const balPostGeo = trackGeo(new THREE.BoxGeometry(0.06, 0.56, 0.06));
  for (let bx = -1.26; bx <= 1.27; bx += 0.315) {
    const bp = new THREE.Mesh(balPostGeo, creamTrimMat);
    bp.position.set(bx, 3.14, 0.45);
    extHouseGroup.add(bp);
  }
  for (const sx of [-1.58, 1.58]) {
    const sideTop = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.08, 0.08, 0.96)),
      trimOakMat
    );
    sideTop.position.set(sx, 3.44, -0.04);
    const sideBot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.055, 0.055, 0.94)),
      creamTrimMat
    );
    sideBot.position.set(sx, 2.86, -0.04);
    extHouseGroup.add(sideTop, sideBot);
    for (const sz of [0.18, -0.10, -0.36]) {
      const sp = new THREE.Mesh(balPostGeo, creamTrimMat);
      sp.position.set(sx, 3.14, sz);
      extHouseGroup.add(sp);
    }
  }

  // Cute twin flower boxes mounted on the balcony front railing
  for (const fbx of [-0.90, 0.90]) {
    const fbGroup = new THREE.Group();
    fbGroup.position.set(fbx, 3.30, 0.56);
    const bBox = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.86, 0.14, 0.18)),
      woodOakMat
    );
    const bSoil = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.78, 0.03, 0.14)),
      soilMat
    );
    bSoil.position.y = 0.065;
    fbGroup.add(bBox, bSoil);
    addLushFlowerRow(fbGroup, 0.64, 0.10, 0, 4);
    extHouseGroup.add(fbGroup);
  }

  // Center Upper French Balcony Doors + Two Clear Side Windows (plenty of breathing room!)
  addCozyWindow(extHouseGroup, 1.88, 1.66, 0, 3.63, -0.54, 0, false, false);
  addCozyWindow(extHouseGroup, 1.28, 1.06, -2.86, 3.85, -0.54, 0, true, true);
  addCozyWindow(extHouseGroup, 1.28, 1.06, 2.86, 3.85, -0.54, 0, true, true);
  addCozyWindow(extHouseGroup, 1.55, 1.06, -4.16, 3.85, -3.35, -Math.PI * 0.5, false, false);
  addCozyWindow(extHouseGroup, 1.55, 1.06, 4.16, 3.85, -3.35, Math.PI * 0.5, false, false);

  // ---------------- PITCHED GABLE ROOF, CREAM FASCIA BARGEBOARD, ATTIC WINDOW & CHIMNEY ----------------
  const roofPitch = 0.34;
  const slopeLen = Math.hypot(4.15, 1.48) + 0.68;
  const slopeGeo = trackGeo(new THREE.BoxGeometry(slopeLen, 0.16, 6.50));
  const leftRoofSlope = new THREE.Mesh(slopeGeo, roofMat);
  leftRoofSlope.position.set(-2.32, 5.72, -3.35);
  leftRoofSlope.rotation.z = roofPitch;
  leftRoofSlope.castShadow = enableShadows;

  const rightRoofSlope = new THREE.Mesh(slopeGeo, roofMat);
  rightRoofSlope.position.set(2.32, 5.72, -3.35);
  rightRoofSlope.rotation.z = -roofPitch;
  rightRoofSlope.castShadow = enableShadows;

  // Flush front gable matching sfBox front face (z = -0.55) with crisp cream bargeboard fascia
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-4.15, 0);
  gableShape.lineTo(4.15, 0);
  gableShape.lineTo(0, 1.48);
  gableShape.closePath();
  const gableGeo = trackGeo(
    new THREE.ExtrudeGeometry(gableShape, { depth: 0.16, bevelEnabled: false })
  );
  const frontGable = new THREE.Mesh(gableGeo, exteriorUpperWallMat);
  frontGable.position.set(0, 4.92, -0.71);
  const backGable = new THREE.Mesh(gableGeo, exteriorUpperWallMat);
  backGable.position.set(0, 4.92, -6.15);

  // Cream decorative gable bargeboard & horizontal frieze band
  const bargeGeo = trackGeo(new THREE.BoxGeometry(slopeLen - 0.04, 0.11, 0.14));
  const leftBarge = new THREE.Mesh(bargeGeo, creamTrimMat);
  leftBarge.position.set(-2.32, 5.61, -0.14);
  leftBarge.rotation.z = roofPitch;
  const rightBarge = new THREE.Mesh(bargeGeo, creamTrimMat);
  rightBarge.position.set(2.32, 5.61, -0.14);
  rightBarge.rotation.z = -roofPitch;

  const gableFrieze = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(8.46, 0.11, 0.14)),
    creamTrimMat
  );
  gableFrieze.position.set(0, 4.92, -0.52);

  // Cozy Round Attic Window centered in the front gable!
  const atticRim = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.42, 0.42, 0.08, 20)),
    creamTrimMat
  );
  atticRim.rotation.x = Math.PI * 0.5;
  atticRim.position.set(0, 5.58, -0.53);
  const atticGlass = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.32, 0.32, 0.095, 20)),
    exteriorWindowMat
  );
  atticGlass.rotation.x = Math.PI * 0.5;
  atticGlass.position.set(0, 5.58, -0.525);
  const atticCrossV = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.04, 0.64, 0.11)),
    creamTrimMat
  );
  atticCrossV.position.set(0, 5.58, -0.52);
  const atticCrossH = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.64, 0.04, 0.11)),
    creamTrimMat
  );
  atticCrossH.position.set(0, 5.58, -0.52);

  const ridgeCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.30, 0.22, 6.62)),
    trimOakMat
  );
  ridgeCap.position.set(0, 6.53, -3.35);
  ridgeCap.castShadow = enableShadows;

  // Brick Chimney + Stone Cap + Gentle Cozy Smoke Puffs
  const chimney = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.66, 1.35, 0.66)),
    chimneyMat
  );
  chimney.position.set(-2.35, 6.28, -4.55);
  chimney.castShadow = enableShadows;
  const chimneyCap = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.78, 0.11, 0.78)),
    stonePadMat
  );
  chimneyCap.position.set(-2.35, 6.98, -4.55);

  const smokePuffs: THREE.Mesh[] = [];
  const smokeGeo = trackGeo(new THREE.SphereGeometry(0.18, 10, 8));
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
    puff.position.set(-2.35, 7.25 + s * 0.45, -4.55);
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
    gableFrieze,
    atticRim,
    atticGlass,
    atticCrossV,
    atticCrossH,
    ridgeCap,
    chimney,
    chimneyCap
  );

  // Clicking anywhere on the 2-story house exterior enters Room 1!
  tagYardInteractable(
    extHouseGroup,
    'enter-house',
    'Ngôi Nhà AVA (2 Tầng)',
    'Bấm vào nhà để bước vào Phòng 1 (Phòng khách)'
  );
  interactables.push(extHouseGroup);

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

  const mountainNearMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5CB050',
      roughness: 0.92,
      flatShading: true,
    })
  );
  const mountainFarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8AC4DF',
      roughness: 0.95,
      flatShading: true,
    })
  );
  const hillGeo = trackGeo(new THREE.ConeGeometry(6.8, 7.2, 6));
  const farPeakGeo = trackGeo(new THREE.ConeGeometry(9.0, 12.5, 5));

  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2;
    const isFrontCorner = Math.sin(angle) > 0.6 && Math.abs(Math.cos(angle)) > 0.35;
    const dist = (isFrontCorner ? 34.5 : 30.5) + (i % 3) * 3.4;
    const hill = new THREE.Mesh(
      i % 2 === 0 ? hillGeo : farPeakGeo,
      i % 2 === 0 ? mountainNearMat : mountainFarMat
    );
    hill.position.set(
      Math.cos(angle) * dist,
      (i % 2 === 0 ? 2.4 : 4.6) + (i % 3) * 0.4,
      Math.sin(angle) * dist - 2
    );
    hill.rotation.y = i * 0.7;
    hill.scale.set(1.2, i % 3 === 0 ? 1.15 : 0.82, 0.95);
    group.add(hill);
  }

  const makeCityBuildingMat = (tint: string) => {
    const tex = trackTex(
      makeCanvasTexture(
        256,
        512,
        (ctx) => {
          ctx.fillStyle = tint;
          ctx.fillRect(0, 0, 256, 512);
          for (let y = 24; y < 512 - 28; y += 36) {
            for (let x = 22; x < 256 - 24; x += 38) {
              const lit = ((x + y) / 14) % 5 === 0;
              ctx.fillStyle = lit
                ? 'rgba(254, 240, 178, 0.6)'
                : 'rgba(255, 255, 255, 0.16)';
              ctx.fillRect(x, y, 20, 22);
            }
          }
        },
        maxAnisotropy
      )
    );
    return trackMat(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }));
  };

  const cityMat1 = makeCityBuildingMat('#9BBDD8');
  const cityMat2 = makeCityBuildingMat('#AFCDE2');
  const cityAngles = [
    -2.65, -2.48, -2.32, -2.18, -2.02, -1.86,
    -0.85, -0.68, -0.52, -0.36, -0.18,
  ];
  cityAngles.forEach((ang, idx) => {
    const dist = 24.5 + (idx % 3) * 2.5;
    const bw = 2.0 + (idx % 3) * 0.65;
    const bh = 5.5 + (idx % 4) * 2.4;
    const bd = 1.8 + (idx % 2) * 0.6;
    const tower = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(bw, bh, bd)),
      idx % 2 === 0 ? cityMat1 : cityMat2
    );
    tower.position.set(
      Math.cos(ang) * dist,
      bh * 0.5 - 0.1,
      Math.sin(ang) * dist - 2
    );
    tower.lookAt(0, bh * 0.5, -2);
    group.add(tower);
  });

  const updateFrame = (elapsed: number) => {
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
      puff.position.y = 7.12 + phase * 1.55;
      puff.position.x = -2.35 + Math.sin(elapsed * 1.2 + idx * 1.7) * 0.14 + phase * 0.22;
      puff.scale.setScalar(0.65 + phase * 1.15);
      (puff.material as THREE.MeshBasicMaterial).opacity = (1 - phase) * 0.48;
    });
  };

  return {
    group,
    interactables,
    portalMarkers,
    portalMarkerMat,
    glowRingMat,
    doorPortalPos: new THREE.Vector3(YARD_BOUNDS.doorX, 0.04, YARD_BOUNDS.doorZ),
    shopPortalPos: shopPortalPos.clone(),
    benchSitPos: new THREE.Vector3(5.55, 0.004, 1.38),
    benchSitYaw: -0.35,
    updateFrame,
    dispose: () => {
      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
      for (const t of disposables.textures) t.dispose();
      for (const cb of disposables.callbacks) cb();
    },
  };
}
