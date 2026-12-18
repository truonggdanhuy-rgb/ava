import * as THREE from 'three';
import { AabbObstacle } from '../utils/roomPathfinding';

export type YardInteractKind = 'enter-house' | 'bench' | 'signboard';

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
  benchSitPos: THREE.Vector3;
  benchSitYaw: number;
  updateFrame: (elapsed: number) => void;
  dispose: () => void;
}

export const YARD_BOUNDS = {
  minX: -6.85,
  maxX: 6.85,
  minZ: -8.85,
  maxZ: 7.45,
  doorX: 0,
  doorZ: 1.15,
};

// AABB obstacles inside the walkable yard (house footprint, fences, bench, pots, signboard)
export const YARD_OBSTACLES: AabbObstacle[] = [
  // Main 2-story house footprint + front porch steps
  { minX: -4.45, maxX: 4.45, minZ: -6.35, maxZ: 0.55 },
  // Front-left flower beds & front-right flower beds hugging house wall
  { minX: -4.0, maxX: -1.15, minZ: 0.0, maxZ: 0.68 },
  { minX: 1.15, maxX: 4.0, minZ: 0.0, maxZ: 0.68 },
  // Front-left white picket fence (leaves gate gap x: -1.15 .. +1.15 open!)
  { minX: -7.55, maxX: -1.15, minZ: 5.22, maxZ: 5.72 },
  // Front-right white picket fence
  { minX: 1.15, maxX: 7.55, minZ: 5.22, maxZ: 5.72 },
  // Gate signboard slightly ahead of front-left fence
  { minX: -3.25, maxX: -1.65, minZ: 5.45, maxZ: 5.95 },
  // Wooden garden bench on right lawn
  { minX: 4.82, maxX: 6.28, minZ: 0.92, maxZ: 1.78 },
  // Three flower pots along right fence
  { minX: 6.38, maxX: 7.12, minZ: 1.75, maxZ: 4.15 },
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
  } = {
    geometries: [],
    materials: [],
    textures: [],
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
    trackMat(new THREE.MeshStandardMaterial({ color: '#6FB8AA', roughness: 0.72 })),
    trackMat(new THREE.MeshStandardMaterial({ color: '#B469D1', roughness: 0.72 })),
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
    trackGeo(new THREE.BoxGeometry(34, 0.06, 2.2)),
    sidewalkMat
  );
  sidewalkMesh.position.set(0, 0.0, 6.6);
  sidewalkMesh.receiveShadow = enableShadows;
  group.add(sidewalkMesh);

  const curbMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(34, 0.09, 0.22)),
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
  const roadGeo = trackGeo(new THREE.PlaneGeometry(42, 6.2));
  roadGeo.rotateX(-Math.PI / 2);
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  roadMesh.position.set(0, -0.004, 11.03);
  roadMesh.receiveShadow = enableShadows;
  group.add(roadMesh);

  // ==================== WHITE PICKET FENCE & POSTS (100% ARCHITECTURE) ====================
  const picketPositions: { x: number; z: number; rotY: number }[] = [];
  for (let x = -7.25; x <= -1.35; x += 0.34) {
    picketPositions.push({ x, z: 5.45, rotY: 0 });
  }
  for (let x = 1.35; x <= 7.25; x += 0.34) {
    picketPositions.push({ x, z: 5.45, rotY: 0 });
  }
  for (let z = -9.15; z <= 5.25; z += 0.34) {
    picketPositions.push({ x: -7.4, z, rotY: Math.PI * 0.5 });
    picketPositions.push({ x: 7.4, z, rotY: Math.PI * 0.5 });
  }
  for (let x = -7.2; x <= 7.2; x += 0.34) {
    picketPositions.push({ x, z: -9.3, rotY: 0 });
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
    [-4.28, 5.405, 6.08, 0.036, 0],
    [4.28, 5.405, 6.08, 0.036, 0],
    [-7.355, -1.925, 14.75, 0.036, Math.PI * 0.5],
    [7.355, -1.925, 14.75, 0.036, Math.PI * 0.5],
    [0, -9.255, 14.62, 0.036, 0],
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
    [-7.4, 5.45],
    [-1.15, 5.45],
    [1.15, 5.45],
    [7.4, 5.45],
    [-7.4, -9.3],
    [7.4, -9.3],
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

  // Gate marker + Front door interactive marker
  addPortalMarker(0, 0.03, 6.08);
  const doorMarkerObj = addPortalMarker(YARD_BOUNDS.doorX, 0.045, YARD_BOUNDS.doorZ);
  tagYardInteractable(
    doorMarkerObj.marker,
    'enter-house',
    'Cửa Chính Nhà AVA',
    'Bấm để vào Phòng 1 (Phòng khách)'
  );
  interactables.push(doorMarkerObj.marker);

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

  const potGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.18, 0.32, 12));
  const soilGeo = trackGeo(new THREE.CylinderGeometry(0.21, 0.21, 0.05, 10));
  [2.1, 2.95, 3.8].forEach((pz, idx) => {
    const pot = new THREE.Mesh(potGeo, potMaterials[idx % potMaterials.length]);
    pot.position.set(6.75, 0.16, pz);
    pot.castShadow = enableShadows;
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.set(6.75, 0.31, pz);
    const sprout = new THREE.Mesh(bushGeo, foliageMat);
    sprout.scale.setScalar(0.55);
    sprout.position.set(6.75, 0.4, pz);
    group.add(pot, soil, sprout);
  });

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

  // ==================== PINE TREES, HILLS & CITY SKYLINE ====================
  const treeTrunkMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#7B512F', roughness: 0.9 })
  );
  const treeLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3EA834',
      roughness: 0.82,
      flatShading: true,
    })
  );
  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 1.45, 7));
  const crownLowGeo = trackGeo(new THREE.ConeGeometry(1.15, 1.45, 7));
  const crownMidGeo = trackGeo(new THREE.ConeGeometry(0.92, 1.3, 7));
  const crownTopGeo = trackGeo(new THREE.ConeGeometry(0.62, 1.05, 7));

  const treeList: [number, number, number][] = [
    [-9.5, -3.5, 1.25],
    [-11.2, 1.2, 1.05],
    [-9.6, -11.4, 1.35],
    [-4.2, -12.6, 1.15],
    [1.8, -12.9, 1.3],
    [9.2, -11.2, 1.25],
    [9.4, -3.2, 1.4],
    [9.8, 1.8, 1.15],
    [12.2, -5.8, 1.1],
    [-13.0, -7.8, 1.2],
  ];
  for (const [tx, tz, sc] of treeList) {
    const tGroup = new THREE.Group();
    tGroup.position.set(tx, 0, tz);
    tGroup.scale.setScalar(sc);
    const tr = new THREE.Mesh(trunkGeo, treeTrunkMat);
    tr.position.y = 0.72;
    tr.castShadow = enableShadows;
    const c1 = new THREE.Mesh(crownLowGeo, treeLeafMat);
    c1.position.y = 1.65;
    c1.castShadow = enableShadows;
    const c2 = new THREE.Mesh(crownMidGeo, treeLeafMat);
    c2.position.y = 2.38;
    const c3 = new THREE.Mesh(crownTopGeo, treeLeafMat);
    c3.position.y = 3.0;
    tGroup.add(tr, c1, c2, c3);
    group.add(tGroup);
  }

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
    const dist = 28 + (i % 3) * 3.5;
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
    benchSitPos: new THREE.Vector3(5.55, 0.004, 1.38),
    benchSitYaw: -0.35,
    updateFrame,
    dispose: () => {
      for (const g of disposables.geometries) g.dispose();
      for (const m of disposables.materials) m.dispose();
      for (const t of disposables.textures) t.dispose();
    },
  };
}
