import * as THREE from 'three';
import {
  getHogwartsMeta,
  HOGWARTS_HOUSE_COLORS,
  MYSIM_SHOE_OPTIONS,
  MySimBackItem,
  MySimConfig,
  MySimMascot,
  MySimShoeStyle,
  MySimSockStyle,
  resolveSimOutfitParts,
} from '../types/mysims';
import { buildMySimHair, evalHeadSurface } from './mysimsHair';
import {
  createAkatsukiCloakSkirtTexture,
  createChopperHatTexture,
  createChopperShortsTexture,
  createFleeceCuffTexture,
  createFrogKnitSleeveTexture,
  createFrogKnitSweaterTexture,
  createFrogMockNeckTexture,
  createHogwartsScarfTexture,
  createHogwartsSkirtTexture,
  createLuffyShortsTexture,
  createMascotDenimBibTexture,
  createMascotOnesieTorsoTexture,
  createMascotPuppyHoodTopTexture,
  createMySimHairTexture,
  createMySimHeadTextures,
  createMySimPlaidSkirtTexture,
  createMySimSweaterTexture,
  createNoelBeanieTexture,
  createPleatedCreamShortsTexture,
  createSlideStrapTexture,
  createSmoothDressSkirtTexture,
  createSpiderCapTexture,
  createSpiderHoodieSleeveTexture,
  createSportShorts06Texture,
  createSquidJacketSleeveTexture,
  createSquidPantsTexture,
  createStrawHatTexture,
  createStripedSleeveTexture,
  createUnifiedShoeTexture,
  createWinterArgyleSleeveTexture,
  createWinterCorduroyPantsTexture,
  createWinterPleatSkirtTexture,
  createWinterSweaterRibTexture,
  createWinterSweaterV1SleeveTexture,
  createWinterSweaterV2SleeveTexture,
} from './mysimsTextures';

export interface MySimRig3D {
  group: THREE.Group;
  hipPivot: THREE.Group;
  headPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  pigtailLeft?: THREE.Group;
  pigtailRight?: THREE.Group;
  hasHandItem: boolean;
  setBlinking: (blinking: boolean) => void;
  setBathing: (bathing: boolean) => void;
  setSleeping: (sleeping: boolean) => void;
  dispose: () => void;
}

/**
 * Compact fitted hair shell built into hair-hiding caps (`spider-cap`, `chopper-hat`)
 * so oversized default hairstyles never clip or swallow the cap!
 */
function buildFittedCapHair(
  hairMat: THREE.Material,
  castShadows: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  frontBangs = true
): THREE.Group {
  const hair = new THREE.Group();

  // Snug rounded back-and-sides shell wrapping temples to nape (kept strictly inside cap rim!)
  const shellGeo = trackGeo(
    new THREE.SphereGeometry(0.214, 28, 18, Math.PI * 0.14, Math.PI * 1.72, Math.PI * 0.16, Math.PI * 0.62)
  );
  // Rotate so the open face gap faces straight +Z
  shellGeo.rotateY(Math.PI * 0.5);
  const sp = shellGeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    let x = sp.getX(i);
    let y = sp.getY(i);
    let z = sp.getZ(i);
    // Match MySims slightly wide rounded-box head proportions
    x *= 1.03;
    z *= 0.94;
    if (z > 0.04) {
      const push = (z - 0.04) * 0.16;
      z -= push * 0.5;
    }
    if (y < -0.02) {
      y *= 1.12;
    }
    sp.setXYZ(i, x, y, z);
  }
  shellGeo.computeVertexNormals();
  const shellMat = trackMat(hairMat.clone());
  shellMat.side = THREE.DoubleSide;
  const shell = new THREE.Mesh(shellGeo, shellMat);
  shell.castShadow = castShadows;
  shell.position.set(0, -0.008, -0.010);
  hair.add(shell);

  // Cute tapered sideburns peeking cleanly beneath the cap edges on both temples
  const tuftGeo = trackGeo(new THREE.ConeGeometry(0.030, 0.095, 8));
  for (const s of [-1, 1] as const) {
    const sb = new THREE.Mesh(tuftGeo, hairMat);
    sb.position.set(s * 0.194, 0.004, 0.056);
    sb.rotation.set(0.24, 0, Math.PI + s * 0.22);
    sb.scale.set(0.68, 1.0, 1.12);
    sb.castShadow = castShadows;
    hair.add(sb);

    // Subtle secondary cheek lock tucked slightly behind
    const sb2 = new THREE.Mesh(tuftGeo, hairMat);
    sb2.position.set(s * 0.198, -0.028, 0.014);
    sb2.rotation.set(0.10, 0, Math.PI + s * 0.14);
    sb2.scale.set(0.65, 0.96, 1.1);
    hair.add(sb2);
  }

  // Rounded nape hair locks hugging back of head under cap brim
  const napeGeo = trackGeo(new THREE.SphereGeometry(0.044, 10, 8));
  for (const nx of [-0.125, -0.062, 0, 0.062, 0.125]) {
    const lock = new THREE.Mesh(napeGeo, hairMat);
    lock.scale.set(1.02, 1.24, 0.72);
    lock.position.set(nx, -0.068, -0.172 + Math.abs(nx) * 0.28);
    lock.rotation.x = 0.20;
    lock.castShadow = castShadows;
    hair.add(lock);
  }

  if (frontBangs) {
    // Neat short soft fringe peeking gently right beneath the front cap visor
    const bangGeo = trackGeo(new THREE.ConeGeometry(0.032, 0.068, 8));
    for (const [bx, bz, rz] of [
      [-0.105, 0.178, Math.PI - 0.18],
      [-0.042, 0.192, Math.PI - 0.08],
      [0.024, 0.194, Math.PI + 0.06],
      [0.095, 0.180, Math.PI + 0.16],
    ]) {
      const bang = new THREE.Mesh(bangGeo, hairMat);
      bang.position.set(bx, 0.086, bz);
      bang.rotation.set(-0.22, 0, rz);
      bang.scale.set(0.95, 0.85, 0.56);
      hair.add(bang);
    }
  }

  return hair;
}

/**
 * Shared sculpted curved baseball cap visor geometry (matches AC / Heartopia chibi cap!).
 */
function createCapVisorGeometry(
  width: number,
  length: number,
  thickness: number
): THREE.BufferGeometry {
  const segX = 18;
  const segZ = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let side = 0; side < 2; side++) {
    const isTop = side === 0;
    for (let iz = 0; iz <= segZ; iz++) {
      const tz = iz / segZ;
      for (let ix = 0; ix <= segX; ix++) {
        const tx = ix / segX;
        const u = tx * 2 - 1; // -1..1
        const wAtZ = width * (1 - Math.pow(tz, 1.9) * 0.28);
        const x = u * wAtZ;
        const archY = (1 - u * u) * 0.034;
        const droopY = -tz * 0.068;
        const z = tz * length + (1 - u * u) * 0.024;
        const y = archY + droopY + (isTop ? thickness * 0.5 : -thickness * 0.5);
        positions.push(x, y, z);
        uvs.push(tx, tz);
      }
    }
  }

  const stride = segX + 1;
  const planeVerts = (segZ + 1) * stride;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = a + stride + 1;
      const d = a + stride;
      // Top surface (+Y)
      indices.push(a, d, b, b, d, c);
      // Bottom surface (-Y)
      const ab = planeVerts + a;
      const bb = planeVerts + b;
      const cb = planeVerts + c;
      const db = planeVerts + d;
      indices.push(ab, bb, db, bb, cb, db);
    }
  }
  // Stitch outer front/left/right rim thickness so visor is 100% solid
  for (let ix = 0; ix < segX; ix++) {
    const t0 = segZ * stride + ix;
    const t1 = t0 + 1;
    const b0 = planeVerts + t0;
    const b1 = planeVerts + t1;
    indices.push(t0, b0, t1, t1, b0, b1);
  }
  for (let iz = 0; iz < segZ; iz++) {
    const lt0 = iz * stride;
    const lt1 = (iz + 1) * stride;
    const lb0 = planeVerts + lt0;
    const lb1 = planeVerts + lt1;
    indices.push(lt0, lb0, lt1, lt1, lb0, lb1);

    const rt0 = iz * stride + segX;
    const rt1 = (iz + 1) * stride + segX;
    const rb0 = planeVerts + rt0;
    const rb1 = planeVerts + rt1;
    indices.push(rt0, rt1, rb0, rb0, rt1, rb1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Red Spider-Man baseball cap with bold white eyes + built-in fitted hair.
 */
function buildSpiderCapHat(
  hairMat: THREE.Material,
  maxAnisotropy: number,
  castShadows: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.Group {
  const hat = new THREE.Group();

  // Dedicated neat fitted hair peeking out beneath the cap
  const fittedHair = buildFittedCapHair(hairMat, castShadows, trackGeo, trackMat, false);
  hat.add(fittedHair);

  const capTex = trackTex(createSpiderCapTexture(maxAnisotropy));
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: capTex,
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.24,
    })
  );
  const solidRedMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E02026',
      roughness: 0.78,
      metalness: 0.0,
      envMapIntensity: 0.24,
    })
  );

  // Rounded fitted baseball cap crown dome hugging the MySims head superellipse
  const domeGeo = trackGeo(new THREE.SphereGeometry(0.228, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.56));
  // Align texture center u=0.5 straight forward (+Z)
  domeGeo.rotateY(-Math.PI * 0.5);
  const dp = domeGeo.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    dp.setXYZ(i, dp.getX(i) * 1.03, dp.getY(i) * 0.94, dp.getZ(i) * 0.98);
  }
  domeGeo.computeVertexNormals();
  const dome = new THREE.Mesh(domeGeo, capMat);
  dome.position.set(0, 0.056, -0.008);
  dome.castShadow = castShadows;
  dome.receiveShadow = castShadows;
  hat.add(dome);

  // Clean cap rim cuff band around base of dome
  const bandGeo = trackGeo(new THREE.TorusGeometry(0.222, 0.014, 8, 36));
  bandGeo.rotateX(Math.PI * 0.5);
  bandGeo.scale(1.04, 1.0, 0.97);
  const band = new THREE.Mesh(bandGeo, solidRedMat);
  band.position.set(0, 0.056, -0.008);
  hat.add(band);

  // Tiny top fabric button
  const btn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.022, 12, 8)), solidRedMat);
  btn.scale.set(1.0, 0.52, 1.0);
  btn.position.set(0, 0.270, -0.008);
  hat.add(btn);

  // Curved forward red baseball visor brim
  const visor = new THREE.Mesh(
    trackGeo(createCapVisorGeometry(0.188, 0.168, 0.016)),
    solidRedMat
  );
  visor.position.set(0, 0.072, 0.168);
  visor.rotation.x = 0.06;
  visor.castShadow = castShadows;
  visor.receiveShadow = castShadows;
  hat.add(visor);

  return hat;
}

/**
 * Luffy's iconic golden-yellow straw hat with wide flat brim and bright red ribbon band.
 */
function buildStrawHat(
  maxAnisotropy: number,
  castShadows: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.Group {
  const hat = new THREE.Group();
  const strawTex = trackTex(createStrawHatTexture(maxAnisotropy));
  const strawMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: strawTex,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.20,
      side: THREE.DoubleSide,
    })
  );
  const redBandMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#D82628',
      roughness: 0.68,
      metalness: 0.02,
    })
  );

  // Wide gently-curved straw brim + rounded dome crown built smoothly as one Lathe profile!
  const profile = [
    new THREE.Vector2(0.0, 0.295),
    new THREE.Vector2(0.12, 0.295),
    new THREE.Vector2(0.185, 0.278),
    new THREE.Vector2(0.214, 0.228),
    new THREE.Vector2(0.228, 0.132),
    new THREE.Vector2(0.242, 0.118),
    new THREE.Vector2(0.320, 0.106),
    new THREE.Vector2(0.376, 0.094),
    new THREE.Vector2(0.382, 0.088),
    new THREE.Vector2(0.370, 0.084),
    new THREE.Vector2(0.236, 0.108),
    new THREE.Vector2(0.212, 0.112),
  ];
  const hatGeo = trackGeo(new THREE.LatheGeometry(profile, 40));
  hatGeo.scale(1.04, 1.0, 0.98);
  const hatMesh = new THREE.Mesh(hatGeo, strawMat);
  hatMesh.castShadow = castShadows;
  hatMesh.receiveShadow = castShadows;
  hat.add(hatMesh);

  // Iconic bright crimson-red ribbon band hugging base of the crown
  const bandGeo = trackGeo(new THREE.CylinderGeometry(0.227, 0.238, 0.048, 36, 1, true));
  bandGeo.scale(1.04, 1.0, 0.98);
  const band = new THREE.Mesh(bandGeo, redBandMat);
  band.position.y = 0.140;
  hat.add(band);

  return hat;
}

/**
 * Chopper's iconic sky-teal & coral-pink X-emblem cap WITH sculpted branching reindeer antlers + built-in fitted hair.
 */
function buildChopperHat(
  hairMat: THREE.Material,
  maxAnisotropy: number,
  castShadows: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.Group {
  const hat = new THREE.Group();

  // Dedicated neat fitted hair tucked cleanly beneath the cap (cute bangs + sideburns + nape!)
  const fittedHair = buildFittedCapHair(hairMat, castShadows, trackGeo, trackMat, true);
  hat.add(fittedHair);

  const capTex = trackTex(createChopperHatTexture(maxAnisotropy));
  const capMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: capTex,
      roughness: 0.82,
      metalness: 0.0,
      envMapIntensity: 0.24,
    })
  );
  const tealMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#29A8CB', roughness: 0.82, metalness: 0.0 })
  );
  const coralMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#E57C7E', roughness: 0.82, metalness: 0.0 })
  );
  const antlerMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#7D4F2D', roughness: 0.72, metalness: 0.04 })
  );

  // Rounded sky-teal plush cap crown with front X badge facing straight +Z
  const domeGeo = trackGeo(new THREE.SphereGeometry(0.232, 36, 22, 0, Math.PI * 2, 0, Math.PI * 0.56));
  domeGeo.rotateY(-Math.PI * 0.5);
  const dp = domeGeo.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    dp.setXYZ(i, dp.getX(i) * 1.03, dp.getY(i) * 0.96, dp.getZ(i) * 0.98);
  }
  domeGeo.computeVertexNormals();
  const dome = new THREE.Mesh(domeGeo, capMat);
  dome.position.set(0, 0.056, -0.008);
  dome.castShadow = castShadows;
  dome.receiveShadow = castShadows;
  hat.add(dome);

  // Soft coral-pink trim ring around cap rim + curved coral visor
  const rimGeo = trackGeo(new THREE.TorusGeometry(0.226, 0.015, 8, 36));
  rimGeo.rotateX(Math.PI * 0.5);
  rimGeo.scale(1.04, 1.0, 0.97);
  const rim = new THREE.Mesh(rimGeo, tealMat);
  rim.position.set(0, 0.056, -0.008);
  hat.add(rim);

  const btn = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.024, 12, 8)), tealMat);
  btn.scale.set(1.0, 0.55, 1.0);
  btn.position.set(0, 0.278, -0.008);
  hat.add(btn);

  const visor = new THREE.Mesh(
    trackGeo(createCapVisorGeometry(0.188, 0.162, 0.016)),
    coralMat
  );
  visor.position.set(0, 0.070, 0.168);
  visor.rotation.x = 0.08;
  visor.castShadow = castShadows;
  visor.receiveShadow = castShadows;
  hat.add(visor);

  // Sculpted cute branching brown reindeer antlers sticking out from both sides!
  const addBranch = (
    parent: THREE.Group,
    pts: THREE.Vector3[],
    rStart: number,
    rEnd: number
  ) => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeGeo = trackGeo(new THREE.TubeGeometry(curve, 12, 1, 8, false));
    const pos = tubeGeo.attributes.position;
    const frames = curve.computeFrenetFrames(12, false);
    const segLen = 9; // radialSegments + 1
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const c = curve.getPointAt(t);
      const r = THREE.MathUtils.lerp(rStart, rEnd, t);
      const n = frames.normals[i];
      const b = frames.binormals[i];
      for (let j = 0; j < segLen; j++) {
        const ang = (j / 8) * Math.PI * 2;
        const dx = Math.cos(ang) * n.x + Math.sin(ang) * b.x;
        const dy = Math.cos(ang) * n.y + Math.sin(ang) * b.y;
        const dz = Math.cos(ang) * n.z + Math.sin(ang) * b.z;
        pos.setXYZ(i * segLen + j, c.x + dx * r, c.y + dy * r, c.z + dz * r);
      }
    }
    tubeGeo.computeVertexNormals();
    const mesh = new THREE.Mesh(tubeGeo, antlerMat);
    mesh.castShadow = castShadows;
    parent.add(mesh);

    const tip = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(rEnd, 8, 6)), antlerMat);
    tip.position.copy(pts[pts.length - 1]);
    parent.add(tip);
  };

  for (const s of [-1, 1] as const) {
    const antler = new THREE.Group();
    antler.position.set(s * 0.214, 0.145, -0.012);
    // Main sweeping antler beam curving out & slightly up
    addBranch(
      antler,
      [
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(s * 0.056, 0.048, -0.010),
        new THREE.Vector3(s * 0.098, 0.118, -0.022),
        new THREE.Vector3(s * 0.112, 0.184, -0.028),
      ],
      0.024,
      0.012
    );
    // Lower forward prong
    addBranch(
      antler,
      [
        new THREE.Vector3(s * 0.050, 0.046, -0.008),
        new THREE.Vector3(s * 0.072, 0.088, 0.022),
        new THREE.Vector3(s * 0.082, 0.132, 0.038),
      ],
      0.017,
      0.009
    );
    // Upper outer prong
    addBranch(
      antler,
      [
        new THREE.Vector3(s * 0.086, 0.096, -0.018),
        new THREE.Vector3(s * 0.128, 0.126, -0.012),
        new THREE.Vector3(s * 0.156, 0.166, -0.004),
      ],
      0.016,
      0.009
    );
    hat.add(antler);
  }

  return hat;
}

function buildNoelBeanieHat(
  maxAnisotropy: number,
  castShadows: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.Group {
  const hat = new THREE.Group();

  const knitTex = trackTex(createNoelBeanieTexture(maxAnisotropy));
  const fleeceTex = trackTex(createFleeceCuffTexture(maxAnisotropy));
  const knitMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: knitTex,
      roughness: 0.88,
      metalness: 0.0,
      envMapIntensity: 0.22,
    })
  );
  const fleeceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: fleeceTex,
      roughness: 0.94,
      metalness: 0.0,
      envMapIntensity: 0.2,
    })
  );

  // 1. Thick fluffy superellipse-matched white fleece cuff hugging the MySims crown
  const evalSuperRing = (ang: number, rx: number, rz: number, squareness: number) => {
    const cx = Math.cos(ang);
    const cz = Math.sin(ang);
    const p = 2.8;
    const sr = Math.pow(Math.pow(Math.abs(cx), p) + Math.pow(Math.abs(cz), p), -1 / p);
    const sc = THREE.MathUtils.lerp(1.0, sr, squareness);
    return { x: cx * sc * rx, z: cz * sc * rz };
  };

  const uCuff = 36;
  const vCuff = 12;
  const cuffPos: number[] = [];
  const cuffUv: number[] = [];
  const cuffIdx: number[] = [];
  for (let i = 0; i <= uCuff; i++) {
    const u = i / uCuff;
    const ang = u * Math.PI * 2;
    const center = evalSuperRing(ang, 0.214, 0.198, 0.64);
    const outLen = Math.hypot(center.x, center.z) || 1;
    const ox = center.x / outLen;
    const oz = center.z / outLen;
    const ribFluff = 1 + Math.sin(ang * 18) * 0.045;
    for (let j = 0; j <= vCuff; j++) {
      const v = j / vCuff;
      const phi = v * Math.PI * 2;
      const rOut = 0.046 * ribFluff * Math.cos(phi);
      const rUp = 0.052 * ribFluff * Math.sin(phi);
      cuffPos.push(center.x + ox * rOut, 0.122 + rUp, center.z + oz * rOut);
      cuffUv.push(u, v);
    }
  }
  const cStride = vCuff + 1;
  for (let i = 0; i < uCuff; i++) {
    for (let j = 0; j < vCuff; j++) {
      const a = i * cStride + j;
      const b = (i + 1) * cStride + j;
      const c = (i + 1) * cStride + (j + 1);
      const d = i * cStride + (j + 1);
      cuffIdx.push(a, d, b, b, d, c);
    }
  }
  const cuffGeo = trackGeo(new THREE.BufferGeometry());
  cuffGeo.setAttribute('position', new THREE.Float32BufferAttribute(cuffPos, 3));
  cuffGeo.setAttribute('uv', new THREE.Float32BufferAttribute(cuffUv, 2));
  cuffGeo.setIndex(cuffIdx);
  cuffGeo.computeVertexNormals();
  const cuffMesh = new THREE.Mesh(cuffGeo, fleeceMat);
  cuffMesh.castShadow = castShadows;
  cuffMesh.receiveShadow = castShadows;
  hat.add(cuffMesh);

  // 2. Slouchy crimson knit dome + gracefully drooping Santa tail (parallel-transported frames)
  const spine = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.118, 0.0),
    new THREE.Vector3(0.008, 0.215, -0.012),
    new THREE.Vector3(0.048, 0.302, -0.036),
    new THREE.Vector3(0.155, 0.326, -0.078),
    new THREE.Vector3(0.248, 0.272, -0.102),
    new THREE.Vector3(0.286, 0.194, -0.094),
  ]);
  const tSegs = 22;
  const rSegs = 32;
  const domePos: number[] = [];
  const domeUv: number[] = [];
  const domeIdx: number[] = [];

  const tangents: THREE.Vector3[] = [];
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= tSegs; i++) {
    const t = i / tSegs;
    points.push(spine.getPointAt(t));
    tangents.push(spine.getTangentAt(t).normalize());
  }
  const frameX = new THREE.Vector3(1, 0, 0);
  const frameZ = new THREE.Vector3(0, 0, 1);
  const prevT = new THREE.Vector3(0, 1, 0);
  const qStep = new THREE.Quaternion();

  const radProfile = [1.0, 1.03, 0.88, 0.62, 0.38, 0.19, 0.07];
  const sampleProfile = (t: number) => {
    const pos = t * (radProfile.length - 1);
    const i0 = Math.floor(pos);
    const i1 = Math.min(radProfile.length - 1, i0 + 1);
    return THREE.MathUtils.lerp(radProfile[i0], radProfile[i1], pos - i0);
  };

  for (let i = 0; i <= tSegs; i++) {
    const t = i / tSegs;
    const curT = tangents[i];
    if (i > 0) {
      qStep.setFromUnitVectors(prevT, curT);
      frameX.applyQuaternion(qStep).normalize();
      frameZ.crossVectors(frameX, curT).normalize();
      frameX.crossVectors(curT, frameZ).normalize();
    } else {
      qStep.setFromUnitVectors(prevT, curT);
      frameX.applyQuaternion(qStep).normalize();
      frameZ.applyQuaternion(qStep).normalize();
    }
    prevT.copy(curT);

    const pScale = sampleProfile(t);
    const squareness = 0.64 * Math.max(0, 1 - t / 0.55);
    const rx = 0.208 * pScale;
    const rz = THREE.MathUtils.lerp(0.192, 0.208, Math.min(1, t * 1.8)) * pScale;
    const pt = points[i];

    for (let j = 0; j <= rSegs; j++) {
      const u = j / rSegs;
      const ang = u * Math.PI * 2;
      const ring = evalSuperRing(ang, rx, rz, squareness);
      domePos.push(
        pt.x + frameX.x * ring.x + frameZ.x * ring.z,
        pt.y + frameX.y * ring.x + frameZ.y * ring.z,
        pt.z + frameX.z * ring.x + frameZ.z * ring.z
      );
      domeUv.push(u, t);
    }
  }
  const dStride = rSegs + 1;
  for (let i = 0; i < tSegs; i++) {
    for (let j = 0; j < rSegs; j++) {
      const a = i * dStride + j;
      const b = (i + 1) * dStride + j;
      const c = (i + 1) * dStride + (j + 1);
      const d = i * dStride + (j + 1);
      domeIdx.push(a, b, c, a, c, d);
    }
  }
  const domeGeo = trackGeo(new THREE.BufferGeometry());
  domeGeo.setAttribute('position', new THREE.Float32BufferAttribute(domePos, 3));
  domeGeo.setAttribute('uv', new THREE.Float32BufferAttribute(domeUv, 2));
  domeGeo.setIndex(domeIdx);
  domeGeo.computeVertexNormals();
  const domeMesh = new THREE.Mesh(domeGeo, knitMat);
  domeMesh.castShadow = castShadows;
  domeMesh.receiveShadow = castShadows;
  hat.add(domeMesh);

  // 3. Plush bumpy white snow pom-pom at the drooping tail tip
  const tip = points[points.length - 1];
  const pomGroup = new THREE.Group();
  pomGroup.position.copy(tip);
  const corePom = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.056, 12, 10)), fleeceMat);
  corePom.castShadow = castShadows;
  pomGroup.add(corePom);
  const puffGeo = trackGeo(new THREE.SphereGeometry(0.028, 8, 7));
  const puffOffsets: [number, number, number][] = [
    [0.036, 0.018, 0.014],
    [-0.034, 0.022, 0.016],
    [0.016, -0.034, 0.022],
    [-0.018, -0.032, -0.018],
    [0.026, 0.008, -0.032],
    [-0.028, 0.006, -0.028],
    [0.0, 0.038, -0.008],
  ];
  for (const [px, py, pz] of puffOffsets) {
    const puff = new THREE.Mesh(puffGeo, fleeceMat);
    puff.position.set(px, py, pz);
    pomGroup.add(puff);
  }
  hat.add(pomGroup);

  return hat;
}

function createRoundedSquareExtrude(
  w: number,
  d: number,
  h: number,
  cornerRadius: number,
  bevel = 0.008
): THREE.ExtrudeGeometry {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const r = Math.min(cornerRadius, hw, hd);
  const shape = new THREE.Shape();
  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, h * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * MySims signature wide squarish-rounded head (preserves SphereGeometry front UVs).
 */
function createMySimHeadGeometry(radius: number): THREE.SphereGeometry {
  const geo = new THREE.SphereGeometry(radius, 48, 36);
  geo.rotateY(-Math.PI / 2);

  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const theta = Math.acos(THREE.MathUtils.clamp(y / radius, -1, 1));
    const phi = Math.atan2(x, z);
    const v = evalHeadSurface(theta, phi, radius, 0, 0);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * MySims chunky A-frame rounded-box torso preserving continuous UV wrap for hem ribbing.
 */
function createMySimTorsoGeometry(
  height: number,
  botW: number,
  botD: number,
  topW: number,
  topD: number
): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(1, 1, height, 36, 16, false);
  geo.rotateY(Math.PI);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    const t = THREE.MathUtils.clamp((y + height * 0.5) / height, 0, 1);
    const rLen = Math.hypot(x, z);
    if (rLen < 0.0001) {
      pos.setY(i, y);
      continue;
    }

    const dirX = x / rLen;
    const dirZ = z / rLen;

    // Superellipse exponent n=3.2 gives soft-edged rounded-rectangle torso!
    const n = 3.2;
    const superR = Math.pow(
      Math.pow(Math.abs(dirX), n) + Math.pow(Math.abs(dirZ), n),
      -1 / n
    );

    // Taper smoothly from hem up to rounded shoulders (no pinched neck cone)
    const taper = THREE.MathUtils.smoothstep(t, 0, 0.88);
    const shoulderCap =
      t > 0.90 ? Math.cos(((t - 0.90) / 0.10) * Math.PI * 0.34) : 1.0;

    const w = THREE.MathUtils.lerp(botW, topW, taper) * shoulderCap;
    const d = THREE.MathUtils.lerp(botD, topD, taper) * shoulderCap;

    // Scale original cap radial proportion (`rLen` is 1 on wall, 0..1 on top/bottom cap)
    const capScale = Math.min(1, rLen);
    pos.setXYZ(i, dirX * superR * w * capScale, y, dirZ * superR * d * capScale);
  }

  geo.computeVertexNormals();
  return geo;
}

/**
 * Evaluates exact outer front/back Z surface coordinate of `createMySimTorsoGeometry` at `(x, yLocal)`.
 */
function evalTorsoSurfaceZ(
  x: number,
  yLocal: number,
  height: number,
  botW: number,
  botD: number,
  topW: number,
  topD: number,
  signZ: 1 | -1
): number {
  const t = THREE.MathUtils.clamp((yLocal + height * 0.5) / height, 0, 1);
  const taper = THREE.MathUtils.smoothstep(t, 0, 0.88);
  const shoulderCap =
    t > 0.90 ? Math.cos(((t - 0.90) / 0.10) * Math.PI * 0.34) : 1.0;
  const w = Math.max(0.01, THREE.MathUtils.lerp(botW, topW, taper) * shoulderCap);
  const d = Math.max(0.01, THREE.MathUtils.lerp(botD, topD, taper) * shoulderCap);
  const nx = Math.min(0.95, Math.abs(x) / w);
  const n = 3.2;
  const nz = Math.pow(Math.max(0.02, 1 - Math.pow(nx, n)), 1 / n);
  return signZ * nz * d;
}

/**
 * One continuous watertight woven wool scarf draping smoothly around the back collar,
 * over the wearer's RIGHT shoulder, and down the front right edge of the vest — ZERO choker ring, ZERO gaps!
 */
function createContinuousScarfGeometry(
  torsoCenterY: number,
  torsoHeight: number,
  torsoBotW: number,
  torsoBotD: number,
  topW: number,
  topD: number,
  scarfWidth: number,
  thickness: number
): { scarfGeo: THREE.BufferGeometry; tipPos: THREE.Vector3; tipNormal: THREE.Vector3 } {
  const topY = torsoCenterY + torsoHeight * 0.5;
  const botY = torsoCenterY - torsoHeight * 0.5;
  const zFront = (x: number, y: number, pad: number) =>
    evalTorsoSurfaceZ(x, y - torsoCenterY, torsoHeight, torsoBotW, torsoBotD, topW, topD, 1) + pad;
  const zBack = (x: number, y: number, pad: number) =>
    evalTorsoSurfaceZ(x, y - torsoCenterY, torsoHeight, torsoBotW, torsoBotD, topW, topD, -1) - pad;

  const yRow = (frac: number) => THREE.MathUtils.lerp(topY, botY, frac);
  const xDrape = (frac: number) => THREE.MathUtils.lerp(-0.072, -0.088, frac);

  const spinePts = [
    // Tucked gently at left shoulder edge beside white collar (leaves front neck & tie 100% open!)
    new THREE.Vector3(0.076, topY - 0.008, zFront(0.076, topY - 0.008, 0.004)),
    // Over left shoulder beside collar
    new THREE.Vector3(0.078, topY + 0.006, 0.014),
    // Back left shoulder
    new THREE.Vector3(0.056, topY + 0.007, -0.068),
    // Center back collar base (soft & relaxed, NOT choking neck!)
    new THREE.Vector3(0.0, topY + 0.006, zBack(0, topY - 0.012, 0.008)),
    // Back right shoulder
    new THREE.Vector3(-0.060, topY + 0.007, -0.068),
    // Crest of wearer's RIGHT shoulder
    new THREE.Vector3(-0.074, topY + 0.008, -0.002),
    // Gently curving over front top right chest
    new THREE.Vector3(-0.072, yRow(0.09), zFront(-0.072, yRow(0.09), 0.008)),
    new THREE.Vector3(xDrape(0.28), yRow(0.28), zFront(xDrape(0.28), yRow(0.28), 0.008)),
    new THREE.Vector3(xDrape(0.55), yRow(0.55), zFront(xDrape(0.55), yRow(0.55), 0.008)),
    new THREE.Vector3(xDrape(0.82), yRow(0.82), zFront(xDrape(0.82), yRow(0.82), 0.008)),
    // Bottom tip hanging naturally right at sweater vest hem
    new THREE.Vector3(xDrape(1.02), botY - 0.004, zFront(xDrape(1.0), botY + 0.008, 0.010)),
  ];

  const curve = new THREE.CatmullRomCurve3(spinePts, false, 'catmullrom', 0.42);
  const sSegs = 44;
  // Cross section around the scarf ribbon (soft plump rounded-pill profile!)
  const cPts = 12;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Parallel transport frame initialized cleanly so scarf lies flat against shoulders & chest!
  const prevT = curve.getTangentAt(0).normalize();
  // Normal points outward away from center neck/torso
  const curN = new THREE.Vector3(0.45, 0.55, 0.70).normalize();
  const curB = new THREE.Vector3().crossVectors(prevT, curN).normalize();
  curN.crossVectors(curB, prevT).normalize();
  const qStep = new THREE.Quaternion();

  let tipPos = spinePts[spinePts.length - 1].clone();
  let tipNormal = new THREE.Vector3(0, 0, 1);

  for (let i = 0; i <= sSegs; i++) {
    const v = i / sSegs;
    const p = curve.getPointAt(v);
    const tang = curve.getTangentAt(v).normalize();
    if (i > 0) {
      qStep.setFromUnitVectors(prevT, tang);
      curN.applyQuaternion(qStep).normalize();
      curB.crossVectors(tang, curN).normalize();
      curN.crossVectors(curB, tang).normalize();
    }
    prevT.copy(tang);

    // Compute clean desired outward normal so the scarf always rests flat against the vest/shoulder!
    const desiredN = new THREE.Vector3();
    if (v < 0.46) {
      // Neck/shoulder wrap: face smoothly upward & outward from neck center
      desiredN.set(p.x * 1.1, 0.92, p.z * 1.1).normalize();
    } else {
      // Front chest drape: face cleanly forward (+Z) and slightly outward (-X) matching torso curve
      desiredN.set(-0.24, 0.14, 0.96).normalize();
    }
    curN.lerp(desiredN, 0.65).normalize();
    curB.crossVectors(tang, curN).normalize();
    curN.crossVectors(curB, tang).normalize();

    if (i === sSegs) {
      tipPos = p.clone();
      tipNormal = curN.clone();
    }

    // Soft slightly wider flare on the front draped tail matching Heartopia reference
    const wScale = v < 0.42 ? 0.76 : THREE.MathUtils.lerp(0.84, 1.06, (v - 0.42) / 0.58);
    const hw = scarfWidth * 0.5 * wScale;
    const ht = thickness * 0.5;

    for (let j = 0; j <= cPts; j++) {
      const ang = (j / cPts) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      // Rounded-rectangle cushion cross-section (n=3.5 plump knit wool!)
      const bOff = Math.sign(ca) * Math.pow(Math.abs(ca), 0.58) * hw;
      const nOff = Math.sign(sa) * Math.pow(Math.abs(sa), 0.65) * ht;
      positions.push(
        p.x + curB.x * bOff + curN.x * nOff,
        p.y + curB.y * bOff + curN.y * nOff,
        p.z + curB.z * bOff + curN.z * nOff
      );
      uvs.push(0.5 + ca * 0.48, v);
    }
  }

  const stride = cPts + 1;
  for (let i = 0; i < sSegs; i++) {
    for (let j = 0; j < cPts; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      // Verify outward normal: (b-a) x (d-a) = tang x (-curB) = +curN
      indices.push(a, b, d, b, c, d);
    }
  }

  // Cap start and end flatly so the scarf is 100% solid watertight
  const addCap = (ringIdx: number, flip: boolean) => {
    const centerIdx = positions.length / 3;
    const pt = curve.getPointAt(ringIdx / sSegs);
    positions.push(pt.x, pt.y, pt.z);
    uvs.push(0.5, ringIdx / sSegs);
    for (let j = 0; j < cPts; j++) {
      const a = ringIdx * stride + j;
      const b = ringIdx * stride + (j + 1);
      if (flip) indices.push(centerIdx, b, a);
      else indices.push(centerIdx, a, b);
    }
  };
  addCap(0, false);
  addCap(sSegs, true);

  const scarfGeo = new THREE.BufferGeometry();
  scarfGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  scarfGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  scarfGeo.setIndex(indices);
  scarfGeo.computeVertexNormals();
  return { scarfGeo, tipPos, tipNormal };
}

function createPleatedSkirtGeometry(
  height: number,
  topW: number,
  topD: number,
  botW: number,
  botD: number
): THREE.BufferGeometry {
  // Tailored waist-matching pleated skirt: superellipse top transitioning smoothly into flared accordion pleats!
  const uSegs = 64;
  const vSegs = 6;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const pleats = 16;

  const evalPoint = (u: number, t: number) => {
    const ang = u * Math.PI * 2;
    const cx = Math.cos(ang);
    const cz = Math.sin(ang);
    // Top matches torso superellipse (n=3.0), hem eases gracefully softer (n=2.15)
    const p = THREE.MathUtils.lerp(3.0, 2.15, t);
    const superR = Math.pow(
      Math.pow(Math.abs(cx), p) + Math.pow(Math.abs(cz), p),
      -1 / p
    );
    const w = THREE.MathUtils.lerp(topW, botW, Math.pow(t, 0.92));
    const d = THREE.MathUtils.lerp(topD, botD, Math.pow(t, 0.92));
    // Crisp soft-creased box/accordion pleats growing cleanly below waistband
    const wave = Math.sin(ang * pleats);
    const crisp = Math.sign(wave) * Math.pow(Math.abs(wave), 0.72);
    const pleatAmp = crisp * 0.0115 * THREE.MathUtils.smoothstep(t, 0.04, 0.85);
    const px = cx * superR * w + cx * pleatAmp;
    const pz = cz * superR * d + cz * pleatAmp;
    const py = height * 0.5 - t * height - Math.abs(wave) * 0.002 * t;
    return { x: px, y: py, z: pz };
  };

  for (let iv = 0; iv <= vSegs; iv++) {
    const t = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const pt = evalPoint(u, t);
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(u, 1 - t);
    }
  }
  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = (iv + 1) * stride + (iu + 1);
      const d = iv * stride + (iu + 1);
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSmoothDressSkirtGeometry(
  height: number,
  topW: number,
  topD: number,
  botW: number,
  botD: number
): THREE.BufferGeometry {
  // Flowing bell A-line skirt matching waist superellipse cleanly at top (zero clipping!)
  const uSegs = 48;
  const vSegs = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let iv = 0; iv <= vSegs; iv++) {
    const t = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const ang = (u - 0.5) * Math.PI * 2 + Math.PI * 0.5;
      const cx = Math.cos(ang);
      const cz = Math.sin(ang);
      const p = THREE.MathUtils.lerp(2.9, 2.05, t);
      const superR = Math.pow(
        Math.pow(Math.abs(cx), p) + Math.pow(Math.abs(cz), p),
        -1 / p
      );
      const bell = 1 + 0.055 * Math.sin(t * Math.PI * 0.92);
      const w = THREE.MathUtils.lerp(topW, botW, Math.pow(t, 0.88)) * bell;
      const d = THREE.MathUtils.lerp(topD, botD, Math.pow(t, 0.88)) * bell;
      const softWave = Math.sin(ang * 10) * 0.0055 * THREE.MathUtils.smoothstep(t, 0.12, 1);
      positions.push(cx * superR * w + cx * softWave, height * 0.5 - t * height, cz * superR * d + cz * softWave);
      uvs.push(u, 1 - t);
    }
  }
  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = (iv + 1) * stride + (iu + 1);
      const d = iv * stride + (iu + 1);
      indices.push(a, d, b, b, d, c);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Superellipse waistband / ribbed hem ring that wraps torso/skirt seams cleanly with zero Z-fighting.
 */
function createSuperellipseBandGeometry(
  w: number,
  d: number,
  h: number,
  exponent = 3.0,
  bevel = 0.006
): THREE.ExtrudeGeometry {
  const segs = 32;
  const shape = new THREE.Shape();
  for (let i = 0; i <= segs; i++) {
    const ang = (i / segs) * Math.PI * 2;
    const cx = Math.cos(ang);
    const cz = Math.sin(ang);
    const sr = Math.pow(Math.pow(Math.abs(cx), exponent) + Math.pow(Math.abs(cz), exponent), -1 / exponent);
    const px = cx * sr * w;
    const py = cz * sr * d;
    if (i === 0) shape.moveTo(px, py);
    else shape.lineTo(px, py);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: h,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, h * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Single anatomical rounded foot outline shared by ALL shoes & slides so sole & upper are 100% fused.
 * ang=0/2PI -> heel (-Z), ang=PI -> front toe (+Z), u = ang/(2PI) so u=0.5 is exact toe center.
 */
function evalFootXZ(ang: number, w: number, len: number, zOffset = 0.014): { x: number; z: number } {
  const cz = -Math.cos(ang); // -1 heel, +1 toe
  const sx = Math.sin(ang);
  // Subtle rounded chibi foot profile — snug around ankle, gently plumper forefoot (never clownish/duck-footed!)
  const widthScale =
    cz >= 0
      ? 1.0 + 0.05 * Math.sin(cz * Math.PI * 0.88) - 0.04 * cz * cz
      : 0.94 - 0.05 * Math.sin(Math.abs(cz) * Math.PI * 0.9);
  return {
    x: sx * (w * 0.5) * widthScale,
    z: cz * (len * 0.5) + zOffset,
  };
}

interface UnifiedShoeSpec {
  w: number;
  len: number;
  soleH: number;
  soleV: number; // matches soleTopY fraction from bottom in createUnifiedShoeTexture
  upperPeakY: number;
  collarY: number;
  ankleRx: number;
  ankleRz: number;
  ankleZ: number;
  vampDip: number;
}

function evalUnifiedShoePoint(
  ang: number,
  t: number, // 0 = soleTop edge, 1 = collar rim
  spec: UnifiedShoeSpec
): { x: number; y: number; z: number } {
  const cz = -Math.cos(ang);
  const sx = Math.sin(ang);
  const foot = evalFootXZ(ang, spec.w, spec.len);
  const colX = sx * spec.ankleRx;
  const colZ = cz * spec.ankleRz + spec.ankleZ;

  // Front toe domes gracefully convex outward; heel stays crisp & vertical
  const toeFactor = Math.max(0, cz);
  const rEase = THREE.MathUtils.lerp(
    Math.pow(t, 1.35),
    1 - Math.pow(1 - t, 2.2),
    toeFactor * 0.65
  );
  const domeX = THREE.MathUtils.lerp(foot.x * 0.985, colX, rEase);
  const domeZ = THREE.MathUtils.lerp(foot.z * 0.985, colZ, rEase);

  const localTopY =
    spec.collarY -
    toeFactor * spec.vampDip -
    Math.max(0, 1 - Math.abs(cz)) * 0.004;
  // Smooth rounded shoulder near the sole top rising toward collar rim
  const hEase = Math.sin(t * Math.PI * 0.5);
  const basePeak = THREE.MathUtils.lerp(localTopY, spec.upperPeakY, toeFactor * 0.45);
  const y = THREE.MathUtils.lerp(spec.soleH, basePeak, hEase);
  return { x: domeX, y, z: domeZ };
}

/**
 * Watertight ONE-MESH shoe geometry fusing chunky sole wall directly into plump rounded upper & ankle collar.
 * Zero separate sole mesh, zero gaps, zero overhangs!
 */
function createUnifiedShoeGeometry(spec: UnifiedShoeSpec): THREE.BufferGeometry {
  const uSegs = 36;
  const rings: Array<{ v: number; getPt: (ang: number) => { x: number; y: number; z: number } }> = [
    // Bottom center cap (y=0)
    { v: 0.0, getPt: () => ({ x: 0, y: 0, z: spec.ankleZ + 0.015 }) },
    // Rounded bottom sole edge
    {
      v: 0.04,
      getPt: (ang) => {
        const f = evalFootXZ(ang, spec.w, spec.len);
        return { x: f.x * 0.96, y: 0.0, z: f.z * 0.96 };
      },
    },
    // Straight chunky sole wall mid
    {
      v: spec.soleV * 0.55,
      getPt: (ang) => {
        const f = evalFootXZ(ang, spec.w, spec.len);
        return { x: f.x * 1.01, y: spec.soleH * 0.42, z: f.z * 1.01 };
      },
    },
    // Sole top lip (exact UV seam matching texture soleTopY!)
    {
      v: spec.soleV,
      getPt: (ang) => {
        const f = evalFootXZ(ang, spec.w, spec.len);
        return { x: f.x * 1.005, y: spec.soleH, z: f.z * 1.005 };
      },
    },
  ];

  // Smooth rounded upper dome (6 rings from sole top -> ankle collar)
  const upperSteps = 6;
  for (let s = 1; s <= upperSteps; s++) {
    const t = s / upperSteps;
    rings.push({
      v: THREE.MathUtils.lerp(spec.soleV, 0.96, t),
      getPt: (ang) => evalUnifiedShoePoint(ang, t, spec),
    });
  }

  // Softly rolled collar thickness diving inward into recessed liner cavity
  rings.push({
    v: 1.0,
    getPt: (ang) => {
      const rim = evalUnifiedShoePoint(ang, 1.0, spec);
      return {
        x: THREE.MathUtils.lerp(rim.x, 0, 0.22),
        y: rim.y - 0.008,
        z: THREE.MathUtils.lerp(rim.z, spec.ankleZ, 0.22),
      };
    },
  });

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let ir = 0; ir < rings.length; ir++) {
    const ring = rings[ir];
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const ang = u * Math.PI * 2;
      const pt = ring.getPt(ang);
      positions.push(pt.x, pt.y, pt.z);
      uvs.push(u, ring.v);
    }
  }

  const stride = uSegs + 1;
  for (let ir = 0; ir < rings.length - 1; ir++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = ir * stride + iu;
      const b = (ir + 1) * stride + iu;
      const c = (ir + 1) * stride + (iu + 1);
      const d = ir * stride + (iu + 1);
      indices.push(a, b, c, a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Finds the exact point on the shoe upper surface (evalUnifiedShoePoint) at a given angle `ang` and target world Z,
 * returning the surface position and unit outward normal so straps/laces hug the mesh with ZERO floating or clipping.
 */
function sampleShoeSurfaceAtZ(
  spec: UnifiedShoeSpec,
  ang: number,
  targetZ: number
): { p: THREE.Vector3; n: THREE.Vector3 } {
  // Binary search t in [0, 1] since z moves monotonically from outer foot rim toward ankleZ
  let lo = 0.0;
  let hi = 1.0;
  for (let i = 0; i < 10; i++) {
    const mid = (lo + hi) * 0.5;
    const pz = evalUnifiedShoePoint(ang, mid, spec).z;
    if (pz > targetZ) lo = mid;
    else hi = mid;
  }
  const t = (lo + hi) * 0.5;
  const pt = evalUnifiedShoePoint(ang, t, spec);
  const ptU = evalUnifiedShoePoint(ang + 0.02, t, spec);
  const ptT = evalUnifiedShoePoint(ang, Math.min(1, t + 0.02), spec);
  const du = new THREE.Vector3(ptU.x - pt.x, ptU.y - pt.y, ptU.z - pt.z);
  const dt = new THREE.Vector3(ptT.x - pt.x, ptT.y - pt.y, ptT.z - pt.z);
  const n = new THREE.Vector3().crossVectors(dt, du).normalize();
  // Ensure normal points outward away from ankle center
  const out = new THREE.Vector3(pt.x, pt.y - spec.soleH, pt.z - spec.ankleZ);
  if (n.dot(out) < 0) n.negate();
  return { p: new THREE.Vector3(pt.x, pt.y, pt.z), n };
}

/**
 * Watertight thin strap/velcro/shoelace ribbon hugging tightly directly onto the exact shoe upper surface.
 */
function createSurfaceStrapBandGeo(
  spec: UnifiedShoeSpec,
  zCenter: number,
  bandWidth: number,
  thickness: number,
  xSpanFraction = 0.96,
  outset = 0.0008
): THREE.BufferGeometry {
  const segs = 16;
  const halfBW = bandWidth * 0.5;
  // Sweep along exact front shoe angles (ang in [PI/2 .. 3*PI/2]) spanning across X
  const samples: Array<{ bot: THREE.Vector3; top: THREE.Vector3; n: THREE.Vector3 }> = [];
  const halfAng = Math.PI * 0.5 * xSpanFraction;
  for (let i = 0; i <= segs; i++) {
    const s = i / segs; // 0 left (+X? wait sin(PI/2)=+1, sin(3PI/2)=-1)
    const ang = Math.PI - halfAng + s * halfAng * 2;
    const zBack = zCenter - halfBW;
    const zFront = zCenter + halfBW;
    const sb = sampleShoeSurfaceAtZ(spec, ang, zBack);
    const sf = sampleShoeSurfaceAtZ(spec, ang, zFront);
    const midN = sb.n.clone().add(sf.n).normalize();
    const b = sb.p.clone().addScaledVector(sb.n, outset);
    const f = sf.p.clone().addScaledVector(sf.n, outset);
    samples.push({ bot: b, top: f, n: midN });
  }

  // Build closed solid band (outer top, inner bottom, front edge, back edge) with clean outward normals
  const pos: number[] = [];
  const idx: number[] = [];
  // Cross section around each station: 0=back-in, 1=front-in, 2=front-out, 3=back-out, 4=back-in
  for (let i = 0; i <= segs; i++) {
    const { bot, top, n } = samples[i];
    const bOut = bot.clone().addScaledVector(n, thickness);
    const fOut = top.clone().addScaledVector(n, thickness);
    const ring = [bot, top, fOut, bOut];
    for (const p of ring) {
      pos.push(p.x, p.y, p.z);
    }
  }
  const stride = 4;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < 4; j++) {
      const jn = (j + 1) % 4;
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + jn;
      const d = i * stride + jn;
      idx.push(a, d, b, b, d, c);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setIndex(idx);
  out.computeVertexNormals();
  return out;
}

/**
 * Compact arched strap specifically for Mary-Jane / Velcro sneakers spanning smoothly across the instep opening.
 */
function createFittedStrapArchGeo(
  spec: UnifiedShoeSpec,
  zCenter: number,
  bandWidth: number,
  thickness: number,
  liftAboveRim = 0.004
): THREE.BufferGeometry {
  const segs = 16;
  const halfBW = bandWidth * 0.5;
  // Left/right anchor points on the exact shoe collar edge near zCenter
  const clampFrac = Math.min(0.88, Math.abs(zCenter - spec.ankleZ) / Math.max(0.01, spec.ankleRz));
  const cosAng = Math.min(0.95, Math.max(-0.95, (zCenter - spec.ankleZ) / Math.max(0.01, spec.ankleRz)));
  void clampFrac;
  const sideX = spec.ankleRx * Math.sqrt(Math.max(0.25, 1 - cosAng * cosAng * 0.55)) * 1.04;
  const ySide = spec.collarY - 0.014;
  const yPeak = spec.collarY - 0.001 + liftAboveRim;

  const ribbonPos: number[] = [];
  const ribbonIdx: number[] = [];
  const halfT = thickness * 0.5;
  const profile: Array<[number, number]> = [
    [-halfBW, -halfT],
    [halfBW, -halfT],
    [halfBW, halfT],
    [-halfBW, halfT],
  ];
  for (let i = 0; i <= segs; i++) {
    const s = (i / segs) * 2 - 1;
    const x = s * sideX;
    const arch = Math.sqrt(Math.max(0, 1 - s * s * 0.90));
    const y = THREE.MathUtils.lerp(ySide, yPeak, arch);
    const slope = (-(yPeak - ySide) * s * 0.90) / (sideX * Math.max(0.18, arch));
    const nLen = Math.hypot(-slope, 1);
    const nx = -slope / nLen;
    const ny = 1 / nLen;
    for (let j = 0; j < 4; j++) {
      const [dz, dt] = profile[j];
      ribbonPos.push(x + nx * dt, y + ny * dt, zCenter + dz);
    }
  }
  const pStride = 4;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < 4; j++) {
      const jn = (j + 1) % 4;
      const a = i * pStride + j;
      const b = (i + 1) * pStride + j;
      const c = (i + 1) * pStride + jn;
      const d = i * pStride + jn;
      ribbonIdx.push(a, d, b, b, d, c);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(ribbonPos, 3));
  out.setIndex(ribbonIdx);
  out.computeVertexNormals();
  return out;
}

/**
 * Contoured sporty slide footbed sharing the exact same evalFootXZ outline.
 */
function createSlideFootbedGeometry(w: number, len: number, h: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  const pts = 32;
  for (let i = 0; i <= pts; i++) {
    const ang = (i / pts) * Math.PI * 2;
    const f = evalFootXZ(ang, w, len, 0.014);
    if (i === 0) shape.moveTo(f.x, f.z);
    else shape.lineTo(f.x, f.z);
  }
  shape.closePath();
  const bevel = 0.0035;
  const depth = Math.max(0.005, h - bevel * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel * 0.65,
    bevelSegments: 2,
  });
  geo.rotateX(Math.PI / 2);
  geo.translate(0, depth + bevel, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Solid watertight cushioned 3D pool-slide strap wrapping snugly over the bare foot.
 * Proper outward-facing normals (FrontSide) so stripes stay crisp, bold & vibrant — never washed-out grey!
 */
function createSolidSlideStrapGeometry(
  halfW: number,
  zCenter: number,
  strapLen: number,
  archPeakRear: number,
  archPeakFront: number,
  thickness: number
): THREE.BufferGeometry {
  const uSegs = 22;
  const vSegs = 4;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const evalArchPt = (u: number, v: number, rOff: number): [number, number, number] => {
    // u: 0 -> left (-X), 1 -> right (+X)
    const ang = Math.PI * (1 - u); // PI (-halfW) -> 0 (+halfW)
    const peak = THREE.MathUtils.lerp(archPeakRear, archPeakFront, v);
    const base = 0.011;
    const rx = halfW + rOff;
    const ry = peak - base + rOff;
    const x = Math.cos(ang) * rx;
    const y = base + Math.sin(ang) * ry;
    const z = zCenter + (v - 0.5) * strapLen;
    return [x, y, z];
  };

  const stride = uSegs + 1;

  // 1. OUTER surface (normals strictly UP & OUTWARD!)
  const outerOffset = 0;
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const [x, y, z] = evalArchPt(u, v, thickness);
      positions.push(x, y, z);
      uvs.push(v, u);
    }
  }
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = outerOffset + iv * stride + iu;
      const b = outerOffset + (iv + 1) * stride + iu;
      const c = outerOffset + (iv + 1) * stride + (iu + 1);
      const d = outerOffset + iv * stride + (iu + 1);
      // Right-hand rule: (b-a) is +Z, (d-a) is +X -> (+Z) x (+X) = +Y (outward!)
      indices.push(a, b, c, a, c, d);
    }
  }

  // 2. INNER surface (normals INWARD toward foot)
  const innerOffset = positions.length / 3;
  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const [x, y, z] = evalArchPt(u, v, 0);
      positions.push(x, y, z);
      uvs.push(v, u);
    }
  }
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = innerOffset + iv * stride + iu;
      const b = innerOffset + (iv + 1) * stride + iu;
      const c = innerOffset + (iv + 1) * stride + (iu + 1);
      const d = innerOffset + iv * stride + (iu + 1);
      indices.push(a, c, b, a, d, c);
    }
  }

  // 3. REAR edge cap (v = 0, normal toward -Z)
  const rearOffset = positions.length / 3;
  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs;
    const pIn = evalArchPt(u, 0, 0);
    const pOut = evalArchPt(u, 0, thickness);
    positions.push(...pIn, ...pOut);
    uvs.push(0, u, 0.04, u);
  }
  for (let iu = 0; iu < uSegs; iu++) {
    const a = rearOffset + iu * 2;
    const b = a + 1;
    const c = a + 3;
    const d = a + 2;
    indices.push(a, b, c, a, c, d);
  }

  // 4. FRONT edge cap (v = 1, normal toward +Z)
  const frontOffset = positions.length / 3;
  for (let iu = 0; iu <= uSegs; iu++) {
    const u = iu / uSegs;
    const pIn = evalArchPt(u, 1, 0);
    const pOut = evalArchPt(u, 1, thickness);
    positions.push(...pIn, ...pOut);
    uvs.push(0.96, u, 1, u);
  }
  for (let iu = 0; iu < uSegs; iu++) {
    const a = frontOffset + iu * 2;
    const b = a + 1;
    const c = a + 3;
    const d = a + 2;
    indices.push(a, c, b, a, d, c);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Shared modular builder for ALL 14 Heartopia shoes & striped slides (used by both character rig & 3D shop thumbnails!).
 */
function buildFootwearAssembly(
  shoeStyle: MySimShoeStyle,
  side: -1 | 1,
  skinMat: THREE.Material,
  overrideShoeColor: string | null,
  maxAnisotropy: number,
  castShadows: boolean,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  trackTex: <T extends THREE.Texture>(t: T) => T
): THREE.Group {
  const group = new THREE.Group();
  const meta = MYSIM_SHOE_OPTIONS.find((s) => s.id === shoeStyle) ?? MYSIM_SHOE_OPTIONS[0];
  const primaryHex = overrideShoeColor || meta.defaultColor;
  const accentHex = meta.accentColor;

  const isMary = shoeStyle.startsWith('mary-jane');
  const isFlipFlop = shoeStyle === 'flip-flop';
  const isSlide = shoeStyle === 'slide-black' || shoeStyle === 'slide-red';
  const isChelsea = shoeStyle === 'chelsea-boot';
  const isLoafer = shoeStyle === 'loafer-brown';
  const isStrapSneaker = shoeStyle === 'sneaker-strap';
  const isWinterSneaker = shoeStyle === 'winter-cream-sneaker';
  const isWinterSlipper = shoeStyle === 'winter-ruffle-slide';
  const isBataSage = shoeStyle === 'bata-sage';
  const isSport06 = shoeStyle === 'sneaker-sport-06';
  const isLacedSneaker =
    shoeStyle === 'sneaker-bw' ||
    shoeStyle === 'sneaker-pink' ||
    shoeStyle === 'sneaker-yellow' ||
    shoeStyle === 'sneaker-mint';

  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#EBC258', roughness: 0.25, metalness: 0.78 })
  );
  const interiorMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#241E22', roughness: 0.94, metalness: 0.0 })
  );
  const creamMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F5F6F8', roughness: 0.65, metalness: 0.0 })
  );

  if (isSlide) {
    // Compact sporty striped pool slide hugging the chibi bare foot snugly!
    const soleColor = shoeStyle === 'slide-red' ? '#C7323D' : '#262830';
    const footbedMat = trackMat(
      new THREE.MeshStandardMaterial({ color: soleColor, roughness: 0.72, metalness: 0.02 })
    );
    const footbed = new THREE.Mesh(
      trackGeo(createSlideFootbedGeometry(0.088, 0.130, 0.016)),
      footbedMat
    );
    footbed.castShadow = castShadows;
    footbed.receiveShadow = castShadows;
    group.add(footbed);

    // Sculpted bare foot seated snugly inside the contoured footbed (zero gaps!)
    const footGeo = trackGeo(new THREE.SphereGeometry(1, 20, 14));
    const fp = footGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const ox = fp.getX(i);
      const oy = fp.getY(i);
      const oz = fp.getZ(i);
      const wScale = oz > 0 ? 1.0 + 0.04 * oz : THREE.MathUtils.lerp(1.0, 0.88, -oz);
      fp.setXYZ(
        i,
        ox * 0.039 * wScale,
        oy < 0 ? 0.014 : 0.014 + oy * 0.031 * (oz > 0 ? 0.72 : 0.96),
        oz * 0.056 + 0.011
      );
    }
    footGeo.computeVertexNormals();
    const bareFoot = new THREE.Mesh(footGeo, skinMat);
    bareFoot.castShadow = castShadows;
    group.add(bareFoot);

    // 4 cute compact chibi toes neatly tucked right at the front of the foot
    const toeGeo = trackGeo(new THREE.SphereGeometry(0.0105, 9, 8));
    const toeOffsets: Array<[number, number, number]> = [
      [-side * 0.022, 0.062, 1.12], // big toe (inward!)
      [-side * 0.007, 0.064, 0.98],
      [side * 0.007, 0.062, 0.90],
      [side * 0.020, 0.058, 0.80],
    ];
    for (const [tx, tz, sc] of toeOffsets) {
      const toe = new THREE.Mesh(toeGeo, skinMat);
      toe.scale.set(sc * 0.98, 0.76, sc * 1.05);
      toe.position.set(tx, 0.021, tz);
      group.add(toe);
    }

    // Solid 3D cushioned pool-slide strap with crisp bold stripes & outward normals (FrontSide!)
    const strapTex = trackTex(createSlideStrapTexture(soleColor, '#F7F8FA', maxAnisotropy));
    const strapMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: strapTex,
        roughness: 0.72,
        metalness: 0.0,
      })
    );
    const strap = new THREE.Mesh(
      trackGeo(createSolidSlideStrapGeometry(0.0395, 0.021, 0.044, 0.045, 0.038, 0.0055)),
      strapMat
    );
    strap.castShadow = castShadows;
    group.add(strap);
    return group;
  }

  if (isFlipFlop) {
    // Classic Luffy/beach thong flip-flops ("dép lào") with flat foam footbed, bare toes & Y-strap!
    const soleTopMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#E8D3A8', roughness: 0.78, metalness: 0.0 })
    );
    const soleBotMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#6E4E33', roughness: 0.85, metalness: 0.0 })
    );
    const strapMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#B07B4B', roughness: 0.68, metalness: 0.02 })
    );

    const botSole = new THREE.Mesh(
      trackGeo(createSlideFootbedGeometry(0.088, 0.132, 0.007)),
      soleBotMat
    );
    botSole.castShadow = castShadows;
    botSole.receiveShadow = castShadows;
    group.add(botSole);

    const topFootbed = new THREE.Mesh(
      trackGeo(createSlideFootbedGeometry(0.087, 0.130, 0.010)),
      soleTopMat
    );
    topFootbed.position.y = 0.006;
    topFootbed.castShadow = castShadows;
    topFootbed.receiveShadow = castShadows;
    group.add(topFootbed);

    // Sculpted bare foot seated snugly inside the footbed
    const footGeo = trackGeo(new THREE.SphereGeometry(1, 20, 14));
    const fp = footGeo.attributes.position;
    for (let i = 0; i < fp.count; i++) {
      const ox = fp.getX(i);
      const oy = fp.getY(i);
      const oz = fp.getZ(i);
      const wScale = oz > 0 ? 1.0 + 0.04 * oz : THREE.MathUtils.lerp(1.0, 0.88, -oz);
      fp.setXYZ(
        i,
        ox * 0.039 * wScale,
        oy < 0 ? 0.015 : 0.015 + oy * 0.031 * (oz > 0 ? 0.72 : 0.96),
        oz * 0.056 + 0.011
      );
    }
    footGeo.computeVertexNormals();
    const bareFoot = new THREE.Mesh(footGeo, skinMat);
    bareFoot.castShadow = castShadows;
    group.add(bareFoot);

    // 4 cute chibi toes
    const toeGeo = trackGeo(new THREE.SphereGeometry(0.0105, 9, 8));
    const toeOffsets: Array<[number, number, number]> = [
      [-side * 0.022, 0.062, 1.12],
      [-side * 0.007, 0.064, 0.98],
      [side * 0.007, 0.062, 0.90],
      [side * 0.020, 0.058, 0.80],
    ];
    for (const [tx, tz, sc] of toeOffsets) {
      const toe = new THREE.Mesh(toeGeo, skinMat);
      toe.scale.set(sc * 0.98, 0.76, sc * 1.05);
      toe.position.set(tx, 0.022, tz);
      group.add(toe);
    }

    // Classic Y-shaped flip-flop thong strap anchored between big toe & second toe!
    const toePostX = -side * 0.014;
    const toePost = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0038, 0.0038, 0.024, 8)),
      strapMat
    );
    toePost.position.set(toePostX, 0.024, 0.056);
    group.add(toePost);

    for (const sd of [-1, 1] as const) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(toePostX, 0.036, 0.055),
        new THREE.Vector3(sd * 0.020, 0.044, 0.032),
        new THREE.Vector3(sd * 0.038, 0.030, 0.008),
        new THREE.Vector3(sd * 0.042, 0.012, -0.002),
      ]);
      const strapMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(strapCurve, 12, 0.0052, 8, false)),
        strapMat
      );
      strapMesh.castShadow = castShadows;
      group.add(strapMesh);
    }
    return group;
  }

  // Unified watertight chibi shoe loft (SNUG proportions matching leg ankle radius ~0.036-0.038!)
  const spec: UnifiedShoeSpec = isChelsea
    ? {
        w: 0.089,
        len: 0.132,
        soleH: 0.020,
        soleV: 0.28,
        upperPeakY: 0.072,
        collarY: 0.112,
        ankleRx: 0.0405,
        ankleRz: 0.044,
        ankleZ: -0.012,
        vampDip: 0.003,
      }
    : isMary
    ? {
        w: 0.087,
        len: 0.128,
        soleH: 0.017,
        soleV: 0.28,
        upperPeakY: 0.052,
        collarY: 0.058,
        ankleRx: 0.0385,
        ankleRz: 0.042,
        ankleZ: -0.012,
        vampDip: 0.009,
      }
    : isLoafer
    ? {
        w: 0.088,
        len: 0.132,
        soleH: 0.018,
        soleV: 0.28,
        upperPeakY: 0.056,
        collarY: 0.064,
        ankleRx: 0.0395,
        ankleRz: 0.043,
        ankleZ: -0.012,
        vampDip: 0.007,
      }
    : isWinterSlipper
    ? {
        w: 0.094,
        len: 0.136,
        soleH: 0.018,
        soleV: 0.28,
        upperPeakY: 0.056,
        collarY: 0.054,
        ankleRx: 0.0395,
        ankleRz: 0.043,
        ankleZ: -0.012,
        vampDip: 0.008,
      }
    : isWinterSneaker
    ? {
        w: 0.093,
        len: 0.136,
        soleH: 0.022,
        soleV: 0.32,
        upperPeakY: 0.064,
        collarY: 0.072,
        ankleRx: 0.0405,
        ankleRz: 0.044,
        ankleZ: -0.012,
        vampDip: 0.006,
      }
    : isSport06
    ? {
        w: 0.096,
        len: 0.142,
        soleH: 0.024,
        soleV: 0.38,
        upperPeakY: 0.068,
        collarY: 0.074,
        ankleRx: 0.0405,
        ankleRz: 0.0445,
        ankleZ: -0.013,
        vampDip: 0.007,
      }
    : isBataSage
    ? {
        w: 0.088,
        len: 0.133,
        soleH: 0.018,
        soleV: 0.32,
        upperPeakY: 0.056,
        collarY: 0.064,
        ankleRx: 0.0395,
        ankleRz: 0.043,
        ankleZ: -0.012,
        vampDip: 0.008,
      }
    : {
        w: 0.090,
        len: 0.134,
        soleH: 0.019,
        soleV: 0.32,
        upperPeakY: 0.060,
        collarY: 0.068,
        ankleRx: 0.040,
        ankleRz: 0.0435,
        ankleZ: -0.012,
        vampDip: 0.008,
      };

  const tex = trackTex(createUnifiedShoeTexture(shoeStyle, primaryHex, accentHex, maxAnisotropy));
  const bodyMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: isMary || isLoafer ? 0.30 : 0.62,
      metalness: isMary || isLoafer ? 0.08 : 0.02,
      envMapIntensity: isMary || isLoafer ? 0.58 : 0.26,
    })
  );

  const bodyMesh = new THREE.Mesh(trackGeo(createUnifiedShoeGeometry(spec)), bodyMat);
  bodyMesh.castShadow = castShadows;
  bodyMesh.receiveShadow = castShadows;
  group.add(bodyMesh);

  // Dark recessed liner floor disc inside the snug ankle collar opening
  const liner = new THREE.Mesh(
    trackGeo(new THREE.CircleGeometry(spec.ankleRx * 0.94, 18)),
    interiorMat
  );
  liner.rotation.x = -Math.PI * 0.5;
  liner.scale.set(1, spec.ankleRz / spec.ankleRx, 1);
  liner.position.set(0, spec.collarY - 0.011, spec.ankleZ);
  group.add(liner);

  // Shoe-specific refined accents hugging directly onto the unified mesh
  if (isMary) {
    const strapMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: primaryHex,
        roughness: 0.30,
        metalness: 0.08,
      })
    );
    const strap = new THREE.Mesh(
      trackGeo(createFittedStrapArchGeo(spec, 0.014, 0.011, 0.004, 0.001)),
      strapMat
    );
    group.add(strap);

    if (shoeStyle === 'mary-jane-black') {
      // Iconic tiny golden side buckle right on outer edge of strap
      const buckle = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.0065, 0.0020, 6, 12)),
        goldMat
      );
      buckle.position.set(side * 0.0385, 0.046, 0.014);
      buckle.rotation.y = side * Math.PI * 0.46;
      group.add(buckle);
    } else {
      // Cute dainty flat satin bow seated cleanly on front rounded toe vamp
      const bowCol = shoeStyle === 'mary-jane-red' ? '#DE333F' : '#CBB394';
      const tinyBowMat = trackMat(
        new THREE.MeshStandardMaterial({ color: bowCol, roughness: 0.48 })
      );
      const bowAnchor = sampleShoeSurfaceAtZ(spec, Math.PI, 0.056);
      const bowPos = bowAnchor.p.clone().addScaledVector(bowAnchor.n, 0.0025);
      const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0052, 8, 6)), tinyBowMat);
      knot.position.copy(bowPos);
      group.add(knot);
      for (const sd of [-1, 1]) {
        const lp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0080, 8, 6)), tinyBowMat);
        lp.scale.set(1.2, 0.42, 0.65);
        lp.position.set(bowPos.x + sd * 0.0095, bowPos.y - 0.001, bowPos.z);
        lp.rotation.set(0.32, 0, sd * 0.22);
        group.add(lp);
      }
    }
  } else if (isLoafer) {
    const keeperMat = trackMat(
      new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.42 })
    );
    const keeper = new THREE.Mesh(
      trackGeo(createSurfaceStrapBandGeo(spec, 0.042, 0.014, 0.0034, 0.62, 0.0005)),
      keeperMat
    );
    group.add(keeper);
  } else if (isStrapSneaker) {
    // Twin sleek matte black velcro straps hugging exact white upper surface with zero gap/clip!
    const blkMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#262930', roughness: 0.65 })
    );
    for (const zPos of [0.039, 0.056]) {
      const s = new THREE.Mesh(
        trackGeo(createSurfaceStrapBandGeo(spec, zPos, 0.012, 0.0038, 0.72, 0.0006)),
        blkMat
      );
      group.add(s);
    }
  } else if (isLacedSneaker) {
    // 3 crisp snug crossed shoelace bars hugging the exact sneaker vamp surface!
    for (const zPos of [0.038, 0.048, 0.058]) {
      const lace = new THREE.Mesh(
        trackGeo(createSurfaceStrapBandGeo(spec, zPos, 0.0048, 0.0028, 0.44, 0.0006)),
        creamMat
      );
      group.add(lace);
    }
    const knotAnchor = sampleShoeSurfaceAtZ(spec, Math.PI, 0.035);
    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0052, 7, 6)), creamMat);
    knot.position.copy(knotAnchor.p.clone().addScaledVector(knotAnchor.n, 0.0032));
    group.add(knot);
  } else if (isChelsea) {
    // Subtle rear heel pull loop
    const tab = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.012, 0.020, 0.006)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#2F2722', roughness: 0.72 }))
    );
    tab.position.set(0, 0.117, -0.055);
    group.add(tab);
  } else if (isWinterSneaker) {
    // Cozy rounded golden-ochre padded collar piping & plush white winter tongue
    const pipeMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#C9A252', roughness: 0.58 })
    );
    const pipe = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(spec.ankleRx * 1.03, 0.0046, 8, 22)),
      pipeMat
    );
    pipe.rotation.x = Math.PI * 0.5 + 0.12;
    pipe.scale.set(1.0, spec.ankleRz / spec.ankleRx, 1.0);
    pipe.position.set(0, spec.collarY - 0.004, spec.ankleZ);
    group.add(pipe);

    const tongueAnchor = sampleShoeSurfaceAtZ(spec, Math.PI, 0.036);
    const tongue = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.018, 10, 8)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#F3EFE7', roughness: 0.86 }))
    );
    tongue.scale.set(1.18, 0.45, 0.88);
    tongue.position.copy(tongueAnchor.p.clone().addScaledVector(tongueAnchor.n, 0.004));
    group.add(tongue);
  } else if (isWinterSlipper) {
    // Plush scalloped ruffled skirt ringing the entire sole rim + cute bow + dual sky-blue/cream pom-poms!
    const ruffleMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#BA9E84', roughness: 0.90 })
    );
    const ruffleGeo = trackGeo(new THREE.SphereGeometry(0.0115, 8, 7));
    const nRuf = 18;
    for (let i = 0; i < nRuf; i++) {
      const a = (i / nRuf) * Math.PI * 2;
      const rx = Math.sin(a) * (spec.w * 0.54);
      const rz = Math.cos(a) * (spec.len * 0.50) + 0.010;
      const puff = new THREE.Mesh(ruffleGeo, ruffleMat);
      puff.scale.set(1.12, 0.92, 1.08);
      puff.position.set(rx, 0.014, rz);
      group.add(puff);
    }

    // Dainty plush taupe bow seated cleanly on top vamp
    const bowAnchor = sampleShoeSurfaceAtZ(spec, Math.PI, 0.044);
    const bowPos = bowAnchor.p.clone().addScaledVector(bowAnchor.n, 0.003);
    const bowMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#CBB198', roughness: 0.82 })
    );
    for (const sd of [-1, 1]) {
      const lp = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0115, 10, 8)), bowMat);
      lp.scale.set(1.38, 0.52, 0.68);
      lp.position.set(bowPos.x + sd * 0.018, bowPos.y + 0.002, bowPos.z);
      lp.rotation.set(0.28, 0, sd * 0.24);
      group.add(lp);
    }
    // Dual tiny soft sky-blue/cream plush pom-poms on front of bow!
    const pomLMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#BDD3EE', roughness: 0.94 })
    );
    const pomRMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#E8EDF5', roughness: 0.94 })
    );
    const pomGeo = trackGeo(new THREE.SphereGeometry(0.012, 10, 8));
    const pomL = new THREE.Mesh(pomGeo, side === 1 ? pomLMat : pomRMat);
    pomL.position.set(bowPos.x - 0.013, bowPos.y + 0.005, bowPos.z + 0.012);
    const pomR = new THREE.Mesh(pomGeo, side === 1 ? pomRMat : pomLMat);
    pomR.position.set(bowPos.x + 0.013, bowPos.y + 0.005, bowPos.z + 0.012);
    group.add(pomL, pomR);
  } else if (isBataSage) {
    // Classic crisp Bata low-top canvas sneaker: 4 snug flat white laces + bow + silver eyelets + rubber toe welt!
    const eyeletMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#DDE2DC', roughness: 0.28, metalness: 0.72 })
    );
    const eyeletGeo = trackGeo(new THREE.TorusGeometry(0.0026, 0.0009, 6, 10));
    for (const zPos of [0.036, 0.045, 0.054, 0.062]) {
      const lace = new THREE.Mesh(
        trackGeo(createSurfaceStrapBandGeo(spec, zPos, 0.0044, 0.0024, 0.42, 0.0006)),
        creamMat
      );
      group.add(lace);
      for (const sd of [-1, 1] as const) {
        const ang = Math.PI + sd * 0.36;
        const anc = sampleShoeSurfaceAtZ(spec, ang, zPos);
        const ey = new THREE.Mesh(eyeletGeo, eyeletMat);
        ey.position.copy(anc.p.clone().addScaledVector(anc.n, 0.0012));
        ey.lookAt(anc.p.clone().addScaledVector(anc.n, 1));
        group.add(ey);
      }
    }
    const knotAnchor = sampleShoeSurfaceAtZ(spec, Math.PI, 0.033);
    const knotPos = knotAnchor.p.clone().addScaledVector(knotAnchor.n, 0.003);
    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0048, 8, 6)), creamMat);
    knot.position.copy(knotPos);
    group.add(knot);
    for (const sd of [-1, 1] as const) {
      const loop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0072, 8, 6)), creamMat);
      loop.scale.set(1.25, 0.40, 0.62);
      loop.position.set(knotPos.x + sd * 0.0085, knotPos.y + 0.001, knotPos.z);
      loop.rotation.set(0.28, 0, sd * 0.25);
      group.add(loop);
    }
  } else if (isSport06) {
    // Dynamic Mono Mood Sport 06 chunky athletic sneaker: crisp white heel pull tab, padded tongue, lime-olive laces!
    const limeLaceMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#C9D66A', roughness: 0.66, metalness: 0.0 })
    );
    const darkRubberMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#222429', roughness: 0.72, metalness: 0.04 })
    );
    const whiteTrimMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#F5F7F9', roughness: 0.56, metalness: 0.02 })
    );
    // Athletic midsole heel bevel stabilizer clip
    const heelClip = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.056, 0.015, 0.022)),
      whiteTrimMat
    );
    heelClip.position.set(0, 0.013, -0.068);
    group.add(heelClip);
    const heelTread = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.058, 0.007, 0.026)),
      darkRubberMat
    );
    heelTread.position.set(0, 0.0035, -0.068);
    group.add(heelTread);

    // Padded sporty white ankle collar ring & rear heel pull loop
    const collarRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(spec.ankleRx * 1.02, 0.0044, 8, 22)),
      whiteTrimMat
    );
    collarRim.rotation.x = Math.PI * 0.5 + 0.14;
    collarRim.scale.set(1.0, spec.ankleRz / spec.ankleRx, 1.0);
    collarRim.position.set(0, spec.collarY - 0.003, spec.ankleZ);
    group.add(collarRim);

    const pullTab = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.0075, 0.0022, 6, 12, Math.PI)),
      whiteTrimMat
    );
    pullTab.position.set(0, spec.collarY + 0.003, -0.056);
    pullTab.rotation.y = Math.PI * 0.5;
    group.add(pullTab);

    // Raised athletic black mesh tongue + crisp lime-gold speed laces
    const tongueAnchor = sampleShoeSurfaceAtZ(spec, Math.PI, 0.032);
    const tongue = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.018, 10, 8)),
      darkRubberMat
    );
    tongue.scale.set(1.16, 0.44, 0.90);
    tongue.position.copy(tongueAnchor.p.clone().addScaledVector(tongueAnchor.n, 0.004));
    group.add(tongue);

    for (const zPos of [0.036, 0.046, 0.056, 0.065]) {
      const lace = new THREE.Mesh(
        trackGeo(createSurfaceStrapBandGeo(spec, zPos, 0.0048, 0.0028, 0.44, 0.0008)),
        limeLaceMat
      );
      group.add(lace);
    }
    const knotAnchor = sampleShoeSurfaceAtZ(spec, Math.PI, 0.032);
    const knotPos = knotAnchor.p.clone().addScaledVector(knotAnchor.n, 0.0048);
    const knot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0052, 8, 6)), limeLaceMat);
    knot.position.copy(knotPos);
    group.add(knot);
    for (const sd of [-1, 1] as const) {
      const loop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.0080, 8, 6)), limeLaceMat);
      loop.scale.set(1.22, 0.42, 0.62);
      loop.position.set(knotPos.x + sd * 0.0095, knotPos.y + 0.001, knotPos.z);
      loop.rotation.set(0.32, 0, sd * 0.28);
      group.add(loop);
    }
  }

  return group;
}

/**
 * Clean 3D close-up shoe pair preview builder for the `Chân` wardrobe tab.
 */
export function buildShoePairPreview(
  shoeStyle: MySimShoeStyle,
  sockStyle: MySimSockStyle,
  skinColor: string,
  maxAnisotropy: number
): { group: THREE.Group; dispose: () => void } {
  const disposables: Array<{ dispose: () => void }> = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const tTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  const group = new THREE.Group();
  const skinMat = tMat(
    new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.84, metalness: 0.0 })
  );
  const isSlide =
    shoeStyle === 'slide-black' || shoeStyle === 'slide-red' || shoeStyle === 'flip-flop';
  const isWinterSlipper = shoeStyle === 'winter-ruffle-slide';
  const showSock =
    sockStyle === 'white-crew' ||
    sockStyle === 'cream-rib' ||
    sockStyle === 'black-crew' ||
    (sockStyle === 'auto' && !isSlide);
  const sockHex =
    sockStyle === 'cream-rib' || (sockStyle === 'auto' && isWinterSlipper)
      ? '#F6F0E4'
      : sockStyle === 'black-crew'
      ? '#2E3138'
      : '#F5F6F9';
  const ankleMat = showSock
    ? tMat(new THREE.MeshStandardMaterial({ color: sockHex, roughness: 0.88 }))
    : skinMat;

  // Snug ankle stub tightly filling the shoe collar (matching exact character ankle radius 0.0365!)
  const stubGeo = tGeo(new THREE.CylinderGeometry(0.036, 0.0365, 0.072, 18));
  for (const side of [-1, 1] as const) {
    const unit = new THREE.Group();
    unit.position.set(side * 0.056, 0, 0);
    unit.rotation.y = side * 0.08;
    const shoe = buildFootwearAssembly(
      shoeStyle,
      side,
      skinMat,
      null,
      maxAnisotropy,
      false,
      tGeo,
      tMat,
      tTex
    );
    unit.add(shoe);
    const stub = new THREE.Mesh(stubGeo, ankleMat);
    stub.position.set(0, isSlide ? 0.056 : 0.076, -0.012);
    unit.add(stub);
    group.add(unit);
  }
  return {
    group,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

function createRibbedSockTexture(
  baseHex: string,
  stripeHex: string | null,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const w = 128;
  const h = 128;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, w, h);

  // Fine cozy vertical knit ribbing like Heartopia socks
  for (let x = 0; x < w; x += 6) {
    ctx.fillStyle = 'rgba(130, 122, 118, 0.11)';
    ctx.fillRect(x, 0, 2, h);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.fillRect(x + 2, 0, 2, h);
  }
  // Soft shading toward ankle/cuff seam
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(255,255,255,0.18)');
  grad.addColorStop(0.25, 'rgba(0,0,0,0.0)');
  grad.addColorStop(1, 'rgba(90,82,78,0.14)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  if (stripeHex) {
    ctx.fillStyle = stripeHex;
    ctx.fillRect(0, 16, w, 9);
    ctx.fillRect(0, 32, w, 5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(maxAnisotropy, 4);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

function createCurvedRibbonTailGeometry(
  topW: number,
  botW: number,
  len: number
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-topW * 0.5, 0);
  shape.lineTo(topW * 0.5, 0);
  shape.quadraticCurveTo(botW * 0.45, -len * 0.48, botW * 0.5, -len);
  shape.lineTo(0, -len * 0.78);
  shape.lineTo(-botW * 0.5, -len);
  shape.quadraticCurveTo(-botW * 0.45, -len * 0.48, -topW * 0.5, 0);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.011,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.003,
    bevelSegments: 2,
  });
  geo.center();
  geo.translate(0, -len * 0.5, 0);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Plush dog-hood shell wrapping MySims head with open oval window so ONLY Sim face expression stays visible.
 */
function createPuppyMascotHoodGeometry(
  headRadius: number,
  squircleFace = false
): THREE.BufferGeometry {
  const uSegs = 44;
  const vSegs = 24;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs;
      const ang = (u - 0.5) * Math.PI * 2;
      const lipSin = Math.sin(ang);
      const lipCos = Math.cos(ang);

      let rx = lipSin;
      let ry = lipCos;
      if (squircleFace) {
        // Gentle rounded-squircle face window matching MySims bear/frog kigurumi hoods
        const lipFade = 1 - THREE.MathUtils.smoothstep(v, 0.0, 0.55);
        const p = 3.2;
        const sq = Math.pow(Math.pow(Math.abs(lipSin), p) + Math.pow(Math.abs(lipCos), p), -1 / p);
        const sc = THREE.MathUtils.lerp(1.0, sq, 0.62 * lipFade);
        rx *= sc * 1.06;
        ry *= sc * 0.88;
      }

      const startSweep = squircleFace ? 0.78 : 0.84;
      const sweep = THREE.MathUtils.lerp(startSweep, Math.PI, Math.pow(v, 0.88));
      const sinS = Math.sin(sweep);
      const cosS = Math.cos(sweep);

      const lipYShift = squircleFace
        ? (v < 0.38 ? -0.14 * (1 - v / 0.38) : 0)
        : (v < 0.2 ? 0.04 * (1 - v / 0.2) : 0);
      const dx = sinS * rx * (squircleFace ? 1.02 : 1.04);
      const dy = sinS * ry * (squircleFace ? 1.02 : 1.04) + lipYShift;
      const dz = cosS;

      const len = Math.hypot(dx, dy, dz) || 1;
      const nx = dx / len;
      const ny = dy / len;
      const nz = dz / len;

      const theta = Math.acos(THREE.MathUtils.clamp(ny, -1, 1));
      const phi = Math.atan2(nx, nz);

      const basePlush = squircleFace ? 0.044 : 0.038;
      const plushOffset =
        v < 0.06
          ? 0.012 + (v / 0.06) * (basePlush - 0.014)
          : basePlush + 0.016 * Math.sin(v * Math.PI * 0.85);
      const pos = evalHeadSurface(theta, phi, headRadius, plushOffset, (squircleFace ? 0.014 : 0.006) * Math.sin(v * Math.PI));
      positions.push(pos.x, pos.y, pos.z);

      // Front-top projection UV for puppy eyes & ":3" nose on crown
      if (pos.y > 0.01 && pos.z > -0.07) {
        const texU = THREE.MathUtils.clamp(0.5 + pos.x / (headRadius * 2.18), 0.02, 0.98);
        const texV = THREE.MathUtils.clamp(
          0.49 + (pos.y * 0.56 - pos.z * 0.86) / (headRadius * 1.92),
          0.04,
          0.96
        );
        uvs.push(texU, texV);
      } else {
        uvs.push(0.04, 0.04);
      }
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = (iv + 1) * stride + (iu + 1);
      const d = iv * stride + (iu + 1);
      indices.push(a, b, c);
      indices.push(a, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildHandItemPreview(
  item: NonNullable<MySimConfig['handItem']>
): { group: THREE.Group; dispose: () => void } {
  const disposables: Array<{ dispose: () => void }> = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const prop = createHandItemGroup(item, tGeo, tMat, false);
  const group = new THREE.Group();
  if (prop) {
    prop.position.set(0, 0, 0);
    prop.rotation.set(0, 0, 0);
    group.add(prop);
  }
  return {
    group,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

/**
 * Cute structured 3D Penguin Backpack (Mono Mood Sport 06 back accessory)
 * modeled cleanly from reference artwork: slate-grey shell, cream penguin belly/face,
 * tiny dark eyes & beak, light-grey front zip pocket, dark piping, carry loop & curved shoulder straps!
 */
function createPenguinBackpackGroup(
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  castShadows: boolean,
  withShoulderStraps = true
): THREE.Group {
  const pack = new THREE.Group();

  const shellMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#7D828A', roughness: 0.84, metalness: 0.02 })
  );
  const darkTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#3E424A', roughness: 0.80, metalness: 0.04 })
  );
  const pocketMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#C6CAD1', roughness: 0.82, metalness: 0.02 })
  );
  const whiteBellyMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F5F6F8', roughness: 0.86, metalness: 0.0 })
  );
  const eyeMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#1F2227', roughness: 0.28, metalness: 0.08 })
  );
  const zipMetalMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#D4D9E0', roughness: 0.28, metalness: 0.76 })
  );

  // 1. Main structured rounded backpack body
  const mainBody = new THREE.Mesh(
    trackGeo(createRoundedSquareExtrude(0.184, 0.086, 0.208, 0.048, 0.014)),
    shellMat
  );
  mainBody.castShadow = castShadows;
  mainBody.receiveShadow = castShadows;
  pack.add(mainBody);

  // Smooth rounded top dome cap for authentic soft-bag silhouette
  const topDome = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.088, 18, 12)),
    shellMat
  );
  topDome.scale.set(1.02, 0.36, 0.50);
  topDome.position.set(0, 0.092, 0.0);
  topDome.castShadow = castShadows;
  pack.add(topDome);

  // Dark charcoal piping rim around rear shell edge
  const pipeRim = new THREE.Mesh(
    trackGeo(createRoundedSquareExtrude(0.188, 0.018, 0.212, 0.050, 0.005)),
    darkTrimMat
  );
  pipeRim.position.set(0, 0, -0.026);
  pack.add(pipeRim);

  // 2. Cute cream-white penguin face/belly rounded arch panel on rear (-Z outward)
  const bellyGeo = trackGeo(new THREE.SphereGeometry(0.072, 18, 14));
  const belly = new THREE.Mesh(bellyGeo, whiteBellyMat);
  belly.scale.set(1.06, 1.02, 0.22);
  belly.position.set(0, 0.016, -0.044);
  pack.add(belly);

  // Penguin dark-grey side hood/wing curves hugging white face panel
  for (const side of [-1, 1] as const) {
    const wingCurve = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.036, 12, 10)),
      shellMat
    );
    wingCurve.scale.set(0.65, 1.25, 0.32);
    wingCurve.position.set(side * 0.074, 0.012, -0.040);
    wingCurve.rotation.z = side * 0.14;
    pack.add(wingCurve);

    // Sweet tiny glossy penguin dot eyes
    const eye = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0072, 10, 8)),
      eyeMat
    );
    eye.scale.set(1.0, 1.15, 0.55);
    eye.position.set(side * 0.030, 0.022, -0.060);
    pack.add(eye);

    // Tiny white sparkle glint inside eye
    const glint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.0024, 6, 6)),
      whiteBellyMat
    );
    glint.position.set(side * 0.030 - 0.002, 0.025, -0.064);
    pack.add(glint);
  }

  // Tiny cute charcoal-grey penguin beak centered below eyes
  const beak = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.0095, 10, 8)),
    darkTrimMat
  );
  beak.scale.set(1.25, 0.72, 0.65);
  beak.position.set(0, 0.010, -0.061);
  pack.add(beak);

  // 3. Structured light-grey front zippered bottom pocket
  const pocket = new THREE.Mesh(
    trackGeo(createRoundedSquareExtrude(0.168, 0.038, 0.082, 0.024, 0.008)),
    pocketMat
  );
  pocket.position.set(0, -0.056, -0.048);
  pocket.castShadow = castShadows;
  pack.add(pocket);

  // Crisp dark horizontal zipper line & silver zipper pull tab across pocket top
  const zipLine = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.148, 0.006, 0.008)),
    darkTrimMat
  );
  zipLine.position.set(0, -0.020, -0.068);
  pack.add(zipLine);
  const zipPull = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.008, 0.016, 0.006)),
    zipMetalMat
  );
  zipPull.position.set(-0.046, -0.028, -0.072);
  zipPull.rotation.z = 0.25;
  pack.add(zipPull);

  // Cute tiny side mesh bottle pockets on left & right flanks
  for (const side of [-1, 1] as const) {
    const sidePocket = new THREE.Mesh(
      trackGeo(createRoundedSquareExtrude(0.022, 0.068, 0.074, 0.010, 0.004)),
      darkTrimMat
    );
    sidePocket.position.set(side * 0.094, -0.052, 0.0);
    pack.add(sidePocket);
  }

  // 4. Top curved dark-grey webbing carry handle loop
  const handleLoop = new THREE.Mesh(
    trackGeo(new THREE.TorusGeometry(0.028, 0.0072, 8, 16, Math.PI)),
    darkTrimMat
  );
  handleLoop.position.set(0, 0.118, 0.010);
  pack.add(handleLoop);

  // 5. Contoured padded dark-charcoal shoulder straps wrapping over shoulders with zero floating!
  if (withShoulderStraps) {
    for (const side of [-1, 1] as const) {
      const strapCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.062, 0.088, 0.032),
        new THREE.Vector3(side * 0.080, 0.112, 0.128),
        new THREE.Vector3(side * 0.086, 0.040, 0.228),
        new THREE.Vector3(side * 0.104, -0.056, 0.206),
        new THREE.Vector3(side * 0.102, -0.086, 0.054),
      ]);
      const strapGeo = trackGeo(new THREE.TubeGeometry(strapCurve, 22, 0.0135, 8, false));
      const strapMesh = new THREE.Mesh(strapGeo, darkTrimMat);
      strapMesh.scale.set(1.1, 1.0, 0.85);
      strapMesh.castShadow = castShadows;
      pack.add(strapMesh);

      // Tiny metallic buckle adjuster clip on front chest strap
      const buckle = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.022, 0.014, 0.012)),
        zipMetalMat
      );
      buckle.position.set(side * 0.086, -0.018, 0.202);
      pack.add(buckle);
    }
  }

  return pack;
}

export function buildBackItemPreview(
  item: MySimBackItem
): { group: THREE.Group; dispose: () => void } {
  const disposables: Array<{ dispose: () => void }> = [];
  const tGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const tMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const group = new THREE.Group();
  if (item === 'penguin-backpack') {
    const bp = createPenguinBackpackGroup(tGeo, tMat, false, false);
    // Rotate so penguin face faces +Z in the thumbnail studio camera
    bp.rotation.y = Math.PI;
    group.add(bp);
  }
  return {
    group,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

function createHandItemGroup(
  item: NonNullable<MySimConfig['handItem']>,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  castShadows: boolean
): THREE.Group | null {
  if (item === 'none') return null;
  const g = new THREE.Group();

  const std = (color: string, roughness = 0.55) =>
    trackMat(new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.04 }));

  if (item === 'watering-can') {
    const redMat = std('#D83C34', 0.42);
    const yellowMat = std('#F4CF42', 0.45);
    const body = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.056, 0.072, 0.105, 14)), redMat);
    body.castShadow = castShadows;
    const handle = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.046, 0.011, 8, 14, Math.PI * 1.15)), redMat);
    handle.position.set(0, 0.032, -0.052);
    handle.rotation.y = Math.PI / 2;
    const spout = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.013, 0.022, 0.135, 10)), redMat);
    spout.position.set(0, 0.032, 0.082);
    spout.rotation.x = Math.PI * 0.36;
    const rose = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.028, 0.015, 0.032, 10)), yellowMat);
    rose.position.set(0, 0.072, 0.140);
    rose.rotation.x = Math.PI * 0.36;
    const dot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.019, 8, 6)), yellowMat);
    dot.position.set(0.058, 0.0, 0);
    g.add(body, handle, spout, rose, dot);
    g.position.set(0.018, -0.045, 0.055);
    g.rotation.set(0.35, 0, -0.10);
  } else if (item === 'bouquet') {
    const wrapMat = std('#F4E5D2', 0.72);
    const ribbonMat = std('#E36596', 0.55);
    const leafMat = std('#48A152', 0.68);
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.068, 0.14, 14)), wrapMat);
    cone.rotation.x = Math.PI;
    cone.castShadow = castShadows;
    const tie = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.036, 0.010, 8, 14)), ribbonMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.y = -0.01;
    g.add(cone, tie);
    const flowerColors = ['#F3729A', '#F7CE46', '#B37AE6', '#FF9C66', '#FFFFFF'];
    const offsets: Array<[number, number, number]> = [
      [0, 0.095, 0],
      [-0.034, 0.084, 0.022],
      [0.034, 0.084, 0.022],
      [-0.024, 0.082, -0.028],
      [0.026, 0.082, -0.026],
    ];
    offsets.forEach(([fx, fy, fz], idx) => {
      const fl = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.026, 10, 8)),
        std(flowerColors[idx % flowerColors.length], 0.6)
      );
      fl.position.set(fx, fy, fz);
      g.add(fl);
    });
    for (const side of [-1, 1]) {
      const leaf = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.028, 8, 6)), leafMat);
      leaf.scale.set(1.4, 0.5, 0.8);
      leaf.position.set(side * 0.046, 0.068, 0.0);
      g.add(leaf);
    }
    g.position.set(0.020, 0.02, 0.048);
    g.rotation.set(0.72, 0, -0.14);
  } else if (item === 'coffee-cup') {
    const cupMat = std('#F5EFE4', 0.52);
    const sleeveMat = std('#B57E4C', 0.78);
    const lidMat = std('#3E2E24', 0.45);
    const cup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.042, 0.032, 0.11, 14)), cupMat);
    cup.castShadow = castShadows;
    const sleeve = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.040, 0.036, 0.048, 14)), sleeveMat);
    const lid = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.045, 0.044, 0.018, 14)), lidMat);
    lid.position.y = 0.058;
    g.add(cup, sleeve, lid);
    g.position.set(0.016, -0.015, 0.048);
    g.rotation.set(Math.PI * 0.45, 0, -0.10);
  } else if (item === 'ice-cream') {
    const coneMat = std('#D99B52', 0.74);
    const scoop1 = std('#F7A4BE', 0.62);
    const scoop2 = std('#FFF6DD', 0.62);
    const cone = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.044, 0.125, 14)), coneMat);
    cone.rotation.x = Math.PI;
    cone.castShadow = castShadows;
    const s1 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.042, 12, 10)), scoop1);
    s1.position.y = 0.072;
    const s2 = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.034, 12, 10)), scoop2);
    s2.position.y = 0.118;
    g.add(cone, s1, s2);
    g.position.set(0.020, 0.02, 0.048);
    g.rotation.set(0.65, 0, -0.14);
  } else if (item === 'star-wand') {
    const stickMat = std('#F38CB6', 0.45);
    const starMat = std('#F7CE3E', 0.35);
    const stick = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.011, 0.012, 0.24, 10)), stickMat);
    stick.position.y = 0.08;
    stick.castShadow = castShadows;
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 0.056 : 0.025;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) starShape.moveTo(px, py);
      else starShape.lineTo(px, py);
    }
    starShape.closePath();
    const starGeo = trackGeo(
      new THREE.ExtrudeGeometry(starShape, {
        depth: 0.022,
        bevelEnabled: true,
        bevelSize: 0.005,
        bevelThickness: 0.005,
        bevelSegments: 1,
      })
    );
    starGeo.center();
    const star = new THREE.Mesh(starGeo, starMat);
    star.position.y = 0.21;
    g.add(stick, star);
    g.position.set(0.022, 0.01, 0.048);
    g.rotation.set(0.72, 0, -0.18);
  }
  return g;
}

export function buildMySim3D(
  config: MySimConfig,
  maxAnisotropy: number,
  castShadows: boolean,
  hideHair = false
): MySimRig3D {
  const disposables: Array<{ dispose: () => void }> = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposables.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture>(t: T): T => {
    disposables.push(t);
    return t;
  };

  const root = new THREE.Group();
  root.name = `MySim_${config.id}`;

  const hipPivot = new THREE.Group();
  root.add(hipPivot);

  // ---------------- MATERIALS (Warm MySims toy-matte shading) ----------------
  const skinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: config.skinColor,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.28,
    })
  );

  const hairTex = trackTex(
    createMySimHairTexture(config.hairColor, config.hairStyle, maxAnisotropy)
  );
  const isHandsomeHair = config.hairStyle === 'handsome-boy';
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: hairTex,
      roughness: isHandsomeHair ? 0.56 : 0.86,
      metalness: isHandsomeHair ? 0.06 : 0.0,
      envMapIntensity: isHandsomeHair ? 0.38 : 0.22,
      emissive: new THREE.Color(config.hairColor),
      emissiveIntensity: isHandsomeHair ? 0.09 : 0.16,
      side:
        config.hairStyle === 'hime-cut' ||
        config.hairStyle === 'sleek-long' ||
        isHandsomeHair
          ? THREE.DoubleSide
          : THREE.FrontSide,
    })
  );

  const hairTieMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: config.hairTieColor,
      roughness: 0.68,
      metalness: 0.02,
      envMapIntensity: 0.35,
    })
  );

  const mascotKind: MySimMascot = config.mascot || 'none';
  const isMascot = mascotKind !== 'none';
  const isPuppyMascot = mascotKind === 'puppy-overalls';
  const isBearMascot = mascotKind === 'polar-bear';
  const isFrogMascot = mascotKind === 'green-frog';
  const isOnesieMascot = isBearMascot || isFrogMascot;

  const parts = resolveSimOutfitParts(config);
  const activeSet = isMascot ? 'none' : parts.setOutfit;
  const activeTop = parts.top;
  const activeBottom = parts.bottom;
  const hogwartsMeta = !isMascot && activeSet === 'none' ? getHogwartsMeta(activeTop) : null;

  const isStripedPolo = !isMascot && activeSet === 'none' && activeTop === 'striped-polo';
  const isFairyDress = !isMascot && activeSet === 'fairy-dress';
  const isMaidApron = !isMascot && activeSet === 'maid-apron';
  const isStarTee = !isMascot && activeSet === 'none' && activeTop === 'star-tee';
  const isHoodieTop = !isMascot && activeSet === 'none' && activeTop === 'hoodie';
  const isStreetJacket = !isMascot && activeSet === 'none' && activeTop === 'street-jacket';
  const isSportyTee = !isMascot && activeSet === 'none' && activeTop === 'sporty-tee';
  const isUnionJack = !isMascot && activeSet === 'none' && activeTop === 'union-jack';
  const isPreppyBow = !isMascot && activeSet === 'none' && activeTop === 'preppy-bow';
  const isCafeVest = !isMascot && activeSet === 'none' && activeTop === 'cafe-vest';
  const isWinterArgyle = !isMascot && activeSet === 'none' && activeTop === 'winter-argyle';
  const isWinterV1 = !isMascot && activeSet === 'none' && activeTop === 'winter-sweater-v1';
  const isWinterV2 = !isMascot && activeSet === 'none' && activeTop === 'winter-sweater-v2';
  const isWinterSweater = isWinterArgyle || isWinterV1 || isWinterV2;
  const isHandsomeVest = !isMascot && activeSet === 'none' && activeTop === 'handsome-sage-vest';
  const isSportJersey06 = !isMascot && activeSet === 'none' && activeTop === 'sport-jersey-06';
  const isFrogSweater = !isMascot && activeSet === 'none' && activeTop === 'frog-knit-sweater';
  const isSquidJacket = !isMascot && activeSet === 'none' && activeTop === 'squid-jacket';
  const isSealTee = !isMascot && activeSet === 'none' && activeTop === 'seal-tee';
  const isSpiderHoodie = !isMascot && activeSet === 'none' && activeTop === 'spider-hoodie';
  const isLuffyVest = !isMascot && activeSet === 'none' && activeTop === 'luffy-vest';
  const isChopperTop = !isMascot && activeSet === 'none' && activeTop === 'chopper-top';
  const isAkatsukiCloak = !isMascot && activeSet === 'none' && activeTop === 'akatsuki-cloak';
  const isWinterCordPants = !isMascot && activeSet === 'none' && activeBottom === 'winter-cord-pants';
  const isWinterPleatSkirt = !isMascot && activeSet === 'none' && activeBottom === 'winter-pleat-skirt';
  const isPleatedCreamShorts =
    !isMascot && activeSet === 'none' && activeBottom === 'pleated-cream-shorts';
  const isSportShorts06 = !isMascot && activeSet === 'none' && activeBottom === 'sport-shorts-06';
  const isSquidPants = !isMascot && activeSet === 'none' && activeBottom === 'squid-pants';
  const isLuffyShorts = !isMascot && activeSet === 'none' && activeBottom === 'luffy-shorts';
  const isChopperShorts = !isMascot && activeSet === 'none' && activeBottom === 'chopper-shorts';
  const isTailoredShorts = isPleatedCreamShorts || isSportShorts06;

  const bearPinkHex = '#F3D5DD';
  const frogGreenHex = '#62B82E';

  const topTex = trackTex(
    isPuppyMascot
      ? createMascotDenimBibTexture(maxAnisotropy)
      : isBearMascot
      ? createMascotOnesieTorsoTexture(bearPinkHex, '#FCF8FA', maxAnisotropy)
      : isFrogMascot
      ? createMascotOnesieTorsoTexture(frogGreenHex, '#C9E96B', maxAnisotropy)
      : isFairyDress
      ? createMySimSweaterTexture('fairy-dress', parts.effectiveTopColor, maxAnisotropy)
      : isMaidApron
      ? createMySimSweaterTexture('maid-apron', parts.effectiveTopColor, maxAnisotropy)
      : createMySimSweaterTexture(
          activeTop,
          parts.effectiveTopColor,
          maxAnisotropy,
          config.skinColor
        )
  );
  const topTexMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: topTex,
      roughness:
        isWinterSweater || isHandsomeVest || isFrogSweater
          ? 0.90
          : isSportJersey06
          ? 0.78
          : isOnesieMascot
          ? 0.90
          : 0.86,
      metalness: 0.0,
      envMapIntensity: isWinterSweater || isHandsomeVest || isFrogSweater ? 0.24 : 0.30,
    })
  );
  const topSolidMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isPuppyMascot
        ? '#EA9A3E'
        : isBearMascot
        ? bearPinkHex
        : isFrogMascot
        ? frogGreenHex
        : hogwartsMeta
        ? '#F7F8FA'
        : parts.effectiveTopColor,
      roughness: isOnesieMascot ? 0.90 : 0.86,
      metalness: 0.0,
      envMapIntensity: 0.28,
    })
  );

  const whiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F4F5F7',
      roughness: 0.72,
      metalness: 0.0,
    })
  );

  const bowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: config.bowColor,
      roughness: 0.64,
      metalness: 0.02,
    })
  );

  const skirtTrimColor = hogwartsMeta
    ? HOGWARTS_HOUSE_COLORS[hogwartsMeta.house].skirtTrim
    : activeBottom === 'hp-skirt-ravenclaw'
    ? '#26528E'
    : '#9E2A2E';
  const isHpSkirt =
    activeSet === 'none' &&
    (activeBottom === 'hp-skirt-charcoal' || activeBottom === 'hp-skirt-ravenclaw');

  const skirtTex = trackTex(
    isFairyDress
      ? createSmoothDressSkirtTexture('fairy-dress', parts.effectiveBottomColor, maxAnisotropy)
      : isMaidApron
      ? createSmoothDressSkirtTexture('maid-apron', parts.effectiveBottomColor, maxAnisotropy)
      : isWinterPleatSkirt
      ? createWinterPleatSkirtTexture('#7C5A43', maxAnisotropy)
      : isHpSkirt
      ? createHogwartsSkirtTexture(parts.effectiveBottomColor, skirtTrimColor, maxAnisotropy)
      : createMySimPlaidSkirtTexture(parts.effectiveBottomColor, maxAnisotropy)
  );
  const skirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: skirtTex,
      roughness: isWinterPleatSkirt ? 0.88 : 0.80,
      metalness: 0.0,
      side: THREE.DoubleSide,
    })
  );

  const effectiveBottomColor = isPuppyMascot
    ? '#3C6C99'
    : isBearMascot
    ? bearPinkHex
    : isFrogMascot
    ? frogGreenHex
    : isWinterCordPants
    ? '#634432'
    : isWinterPleatSkirt
    ? '#7C5A43'
    : parts.effectiveBottomColor;

  const cordPantsTex = isWinterCordPants
    ? trackTex(createWinterCorduroyPantsTexture('#634432', maxAnisotropy))
    : isPleatedCreamShorts
    ? trackTex(createPleatedCreamShortsTexture(effectiveBottomColor, maxAnisotropy))
    : isSportShorts06
    ? trackTex(createSportShorts06Texture(effectiveBottomColor, maxAnisotropy))
    : isSquidPants
    ? trackTex(createSquidPantsTexture(effectiveBottomColor || '#00A99D', maxAnisotropy))
    : isLuffyShorts
    ? trackTex(createLuffyShortsTexture(effectiveBottomColor || '#2C5AA0', maxAnisotropy))
    : isChopperShorts
    ? trackTex(createChopperShortsTexture(effectiveBottomColor || '#EEB9C6', maxAnisotropy))
    : null;
  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      ...(cordPantsTex ? { map: cordPantsTex } : { color: effectiveBottomColor }),
      roughness: isOnesieMascot || isWinterCordPants ? 0.92 : isSportShorts06 ? 0.76 : 0.78,
      metalness: 0.0,
    })
  );

  // ---------------- HEARTOPIA-STYLE SLIM TAPERED LEGS, SNUG SOCKS & UNIFIED WATERIGHT SHOES ----------------
  const isSkirtOutfit = !isMascot && parts.isSkirt;
  const isShortsOutfit = !isMascot && parts.isShorts;
  const hipHeight = 0.34;

  // Slim, refined, gently sculpted Heartopia bare leg (ankle 0.035 -> calf 0.042 -> thigh 0.048)
  const fullBareLegGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.035, -0.312),
        new THREE.Vector2(0.036, -0.268),
        new THREE.Vector2(0.041, -0.205),
        new THREE.Vector2(0.043, -0.135),
        new THREE.Vector2(0.046, -0.060),
        new THREE.Vector2(0.049, 0.010),
      ],
      22
    )
  );
  // Snug ribbed crew sock hugging just +2mm above skin (zero fat sausage tube!)
  const crewSockGeo = trackGeo(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0365, -0.312),
        new THREE.Vector2(0.0375, -0.268),
        new THREE.Vector2(0.0425, -0.205),
        new THREE.Vector2(0.0445, -0.148),
        new THREE.Vector2(0.0455, -0.132), // neat thin cuff
        new THREE.Vector2(0.0432, -0.128),
      ],
      22
    )
  );
  const sockRibTex = parts.resolvedSockColor
    ? trackTex(
        createRibbedSockTexture(
          parts.resolvedSockColor,
          isPreppyBow && parts.resolvedSockColor === '#F5F6F9' ? config.bowColor : null,
          maxAnisotropy
        )
      )
    : null;
  const sockMat = trackMat(
    new THREE.MeshStandardMaterial({
      ...(sockRibTex ? { map: sockRibTex } : { color: '#F5F6F9' }),
      roughness: 0.88,
      metalness: 0.0,
    })
  );

  const fullTrouserGeo = trackGeo(
    isWinterCordPants
      ? new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.064, -0.296),
            new THREE.Vector2(0.060, -0.245),
            new THREE.Vector2(0.056, -0.170),
            new THREE.Vector2(0.057, -0.082),
            new THREE.Vector2(0.060, 0.015),
          ],
          24
        )
      : new THREE.LatheGeometry(
          [
            new THREE.Vector2(0.044, -0.292),
            new THREE.Vector2(0.049, -0.265),
            new THREE.Vector2(0.052, -0.185),
            new THREE.Vector2(0.055, -0.090),
            new THREE.Vector2(0.059, 0.015),
          ],
          22
        )
  );
  const trouserCuffGeo = trackGeo(new THREE.TorusGeometry(0.047, 0.009, 8, 18));

  const creamTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F6F2E8', roughness: 0.72, metalness: 0.0 })
  );
  const darkCuffMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#2F3644', roughness: 0.78, metalness: 0.0 })
  );
  const leatherDarkSoleMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#2E231D', roughness: 0.65, metalness: 0.05 })
  );
  const goldHardwareMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#ECC356', roughness: 0.28, metalness: 0.72 })
  );

  const bareFootBathGeo = trackGeo(new THREE.SphereGeometry(1, 18, 12));
  const bfp = bareFootBathGeo.attributes.position;
  for (let i = 0; i < bfp.count; i++) {
    const ox = bfp.getX(i);
    const oy = bfp.getY(i);
    const oz = bfp.getZ(i);
    bfp.setXYZ(
      i,
      ox * 0.041,
      oy < 0 ? 0.0 : oy * 0.036 * (oz > 0 ? 0.76 : 0.96),
      oz * 0.060 + 0.012
    );
  }
  bareFootBathGeo.computeVertexNormals();

  const normalLegGroups: THREE.Group[] = [];
  const bathLegGroups: THREE.Group[] = [];

  const createMySimLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.078, hipHeight, 0);

    const normalLegGroup = new THREE.Group();
    normalLegGroups.push(normalLegGroup);
    pivot.add(normalLegGroup);

    if (isSkirtOutfit || isShortsOutfit) {
      // Smooth continuous bare leg tucked right into shoe or snug ribbed sock
      const bareLeg = new THREE.Mesh(fullBareLegGeo, skinMat);
      bareLeg.castShadow = castShadows;
      normalLegGroup.add(bareLeg);

      if (isShortsOutfit) {
        const shortCol = new THREE.Mesh(
          trackGeo(
            new THREE.LatheGeometry(
              isPleatedCreamShorts
                ? [
                    new THREE.Vector2(0.062, -0.146),
                    new THREE.Vector2(0.066, -0.136),
                    new THREE.Vector2(0.065, -0.072),
                    new THREE.Vector2(0.062, 0.012),
                  ]
                : isSportShorts06
                ? [
                    new THREE.Vector2(0.058, -0.128),
                    new THREE.Vector2(0.061, -0.118),
                    new THREE.Vector2(0.061, -0.058),
                    new THREE.Vector2(0.060, 0.012),
                  ]
                : isLuffyShorts
                ? [
                    new THREE.Vector2(0.061, -0.140),
                    new THREE.Vector2(0.064, -0.128),
                    new THREE.Vector2(0.062, -0.065),
                    new THREE.Vector2(0.060, 0.012),
                  ]
                : isChopperShorts
                ? [
                    new THREE.Vector2(0.060, -0.118),
                    new THREE.Vector2(0.063, -0.106),
                    new THREE.Vector2(0.061, -0.050),
                    new THREE.Vector2(0.060, 0.012),
                  ]
                : [
                    new THREE.Vector2(0.054, -0.105),
                    new THREE.Vector2(0.058, -0.095),
                    new THREE.Vector2(0.059, 0.010),
                  ],
              24
            )
          ),
          pantsMat
        );
        shortCol.castShadow = castShadows;
        shortCol.receiveShadow = castShadows;
        normalLegGroup.add(shortCol);
        if (isTailoredShorts) {
          // Crisp dark inner cuff edge so shorts hem reads tailored, not hollow paper!
          const innerRim = new THREE.Mesh(
            trackGeo(
              new THREE.TorusGeometry(
                isPleatedCreamShorts ? 0.060 : 0.056,
                0.0045,
                8,
                22
              )
            ),
            pantsMat
          );
          innerRim.rotation.x = Math.PI * 0.5;
          innerRim.position.y = isPleatedCreamShorts ? -0.144 : -0.126;
          normalLegGroup.add(innerRim);
        }
      }

      if (parts.resolvedSockColor) {
        const sock = new THREE.Mesh(crewSockGeo, sockMat);
        sock.castShadow = castShadows;
        normalLegGroup.add(sock);
      }
    } else {
      // Single seamless tapered trouser leg
      const trouser = new THREE.Mesh(fullTrouserGeo, pantsMat);
      trouser.castShadow = castShadows;
      trouser.receiveShadow = castShadows;
      normalLegGroup.add(trouser);

      // Jogger ankle rib cuff
      if (activeBottom === 'jogger') {
        const ankleCuff = new THREE.Mesh(trouserCuffGeo, darkCuffMat);
        ankleCuff.rotation.x = Math.PI * 0.5;
        ankleCuff.position.y = -0.278;
        normalLegGroup.add(ankleCuff);
      }

      // Double cream vertical outer stripes on mod trousers
      if (activeBottom === 'mod-trousers' && !isMascot) {
        const stripeGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.268, 0.009));
        for (const zOff of [-0.012, 0.012]) {
          const stripe = new THREE.Mesh(stripeGeo, creamTrimMat);
          stripe.position.set(side * 0.051, -0.135, zOff);
          normalLegGroup.add(stripe);
        }
      }

      // Crisp wide white outer vertical track stripe on Squidgame pants!
      if (isSquidPants && !isMascot) {
        const stripe = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.010, 0.285, 0.022)),
          whiteMat
        );
        stripe.position.set(side * 0.051, -0.138, 0.0);
        normalLegGroup.add(stripe);
      }

      // Light denim seam stitching down outer side of Mascot overalls legs
      if (isPuppyMascot) {
        const seamMat = trackMat(
          new THREE.MeshStandardMaterial({ color: '#6994BC', roughness: 0.8 })
        );
        const seam = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.006, 0.268, 0.011)),
          seamMat
        );
        seam.position.set(side * 0.052, -0.135, 0.0);
        normalLegGroup.add(seam);
      }
    }

    // ---- UNIFIED WATERTIGHT HEARTOPIA FOOTWEAR (ZERO floating soles!) ----
    let shoe: THREE.Group;
    if (isOnesieMascot) {
      shoe = new THREE.Group();
      const pawMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isBearMascot ? bearPinkHex : frogGreenHex,
          roughness: 0.90,
        })
      );
      const pawGeo = trackGeo(
        createUnifiedShoeGeometry({
          w: 0.104,
          len: 0.146,
          soleH: 0.018,
          soleV: 0.25,
          upperPeakY: 0.062,
          collarY: 0.078,
          ankleRx: 0.043,
          ankleRz: 0.046,
          ankleZ: -0.010,
          vampDip: 0.005,
        })
      );
      const paw = new THREE.Mesh(pawGeo, pawMat);
      paw.castShadow = castShadows;
      paw.receiveShadow = castShadows;
      shoe.add(paw);
      const toeGeo = trackGeo(new THREE.SphereGeometry(0.018, 10, 8));
      for (const [tx, tz] of [
        [-0.025, 0.076],
        [0, 0.083],
        [0.025, 0.076],
      ]) {
        const toe = new THREE.Mesh(toeGeo, pawMat);
        toe.scale.set(0.95, 0.78, 0.95);
        toe.position.set(tx, 0.020, tz);
        shoe.add(toe);
      }
    } else if (isPuppyMascot) {
      shoe = buildFootwearAssembly(
        'sneaker-bw',
        side,
        skinMat,
        '#25282D',
        maxAnisotropy,
        castShadows,
        trackGeo,
        trackMat,
        trackTex
      );
    } else {
      shoe = buildFootwearAssembly(
        parts.shoeStyle,
        side,
        skinMat,
        null,
        maxAnisotropy,
        castShadows,
        trackGeo,
        trackMat,
        trackTex
      );
    }
    shoe.position.set(0, -hipHeight, 0.012);
    shoe.rotation.y = side * 0.07;
    normalLegGroup.add(shoe);

    // Bath bare leg + bare rounded foot (visible ONLY while bathing/showering)
    const bathLegGroup = new THREE.Group();
    bathLegGroup.visible = false;
    bathLegGroups.push(bathLegGroup);
    const bareLegBath = new THREE.Mesh(fullBareLegGeo, skinMat);
    bareLegBath.castShadow = castShadows;
    const bareFootBath = new THREE.Mesh(bareFootBathGeo, skinMat);
    bareFootBath.position.set(0, -hipHeight, 0.012);
    bareFootBath.rotation.y = side * 0.06;
    bareFootBath.castShadow = castShadows;
    bathLegGroup.add(bareLegBath, bareFootBath);
    pivot.add(bathLegGroup);

    return pivot;
  };

  const leftLegPivot = createMySimLeg(-1);
  const rightLegPivot = createMySimLeg(1);
  hipPivot.add(leftLegPivot, rightLegPivot);

  // ---------------- ZERO-CLIPPING CHUNKY TORSO, TAILORED WAISTBAND & SKIRT ----------------
  const normalClothesTorsoGroup = new THREE.Group();
  hipPivot.add(normalClothesTorsoGroup);

  // Skirt outfits tuck torso strictly ABOVE the waistband (y >= 0.388) so ZERO clipping ever happens!
  // Oversized form ("form rộng") for Spider hoodie & wide grand silhouette for Akatsuki cloak!
  const isOversizedTop = isSpiderHoodie || isAkatsukiCloak;
  const torsoHeight = isSkirtOutfit ? 0.264 : isOversizedTop ? 0.312 : 0.304;
  const torsoCenterY = isSkirtOutfit ? hipHeight + 0.180 : hipHeight + 0.160;
  const torsoBotW = isSkirtOutfit
    ? 0.132
    : isAkatsukiCloak
    ? 0.172
    : isSpiderHoodie
    ? 0.170
    : 0.150;
  const torsoBotD = isSkirtOutfit
    ? 0.104
    : isAkatsukiCloak
    ? 0.132
    : isSpiderHoodie
    ? 0.132
    : 0.118;
  const torsoTopW = isAkatsukiCloak ? 0.134 : isSpiderHoodie ? 0.136 : 0.116;
  const torsoTopD = isAkatsukiCloak ? 0.106 : isSpiderHoodie ? 0.106 : 0.092;

  const torsoGeo = trackGeo(
    createMySimTorsoGeometry(torsoHeight, torsoBotW, torsoBotD, torsoTopW, torsoTopD)
  );
  const torsoMesh = new THREE.Mesh(torsoGeo, topTexMat);
  torsoMesh.position.y = torsoCenterY;
  torsoMesh.castShadow = castShadows;
  torsoMesh.receiveShadow = castShadows;
  normalClothesTorsoGroup.add(torsoMesh);

  let lowerHipMesh: THREE.Mesh | null = null;
  if (isSkirtOutfit) {
    // Clean sculpted waistband enclosing the torso-to-skirt seam 100%!
    const waistBandMat =
      isFairyDress || isMaidApron
        ? creamTrimMat
        : isHpSkirt || isWinterPleatSkirt
        ? trackMat(
            new THREE.MeshStandardMaterial({
              color: new THREE.Color(effectiveBottomColor).multiplyScalar(0.84),
              roughness: 0.85,
            })
          )
        : trackMat(
            new THREE.MeshStandardMaterial({
              color: new THREE.Color(parts.effectiveTopColor).lerp(new THREE.Color('#FFF8EC'), 0.25),
              roughness: 0.85,
            })
          );
    const waistBand = new THREE.Mesh(
      trackGeo(createSuperellipseBandGeometry(0.140, 0.112, 0.024, 3.0, 0.006)),
      waistBandMat
    );
    waistBand.position.y = hipHeight + 0.048;
    waistBand.castShadow = castShadows;
    normalClothesTorsoGroup.add(waistBand);

    // Skirt springs strictly BELOW the waistband (top y = 0.384, hem y = 0.236..0.250 — ZERO torso overlap!)
    const skirtH = isFairyDress || isMaidApron ? 0.150 : 0.142;
    const skirtGeo = trackGeo(
      isFairyDress || isMaidApron
        ? createSmoothDressSkirtGeometry(skirtH, 0.132, 0.106, 0.188, 0.158)
        : createPleatedSkirtGeometry(skirtH, 0.132, 0.106, 0.186, 0.156)
    );
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.y = hipHeight + 0.044 - skirtH * 0.5;
    skirt.castShadow = castShadows;
    skirt.receiveShadow = castShadows;
    normalClothesTorsoGroup.add(skirt);
    lowerHipMesh = skirt;

    // Solid matching inner underside disc tucked safely inside hem so skirt feels solid from low angles
    const innerDisc = new THREE.Mesh(
      trackGeo(new THREE.CircleGeometry(0.156, 28)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(effectiveBottomColor).multiplyScalar(0.55),
          roughness: 0.9,
          side: THREE.DoubleSide,
        })
      )
    );
    innerDisc.rotation.x = Math.PI * 0.5;
    innerDisc.scale.set(1.06, 0.88, 1);
    innerDisc.position.y = hipHeight + 0.044 - skirtH + 0.014;
    normalClothesTorsoGroup.add(innerDisc);

    if (isMaidApron) {
      // Crisp white back waist bow (front apron panel & lace hem are painted seamlessly on skirt UV — ZERO clipping!)
      const backBow = new THREE.Group();
      backBow.position.set(0, hipHeight + 0.046, -0.122);
      const bkKnot = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.015, 8, 6)), whiteMat);
      backBow.add(bkKnot);
      for (const sd of [-1, 1]) {
        const bkLoop = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.025, 10, 8)), whiteMat);
        bkLoop.scale.set(1.28, 0.68, 0.52);
        bkLoop.position.set(sd * 0.026, 0.004, -0.004);
        bkLoop.rotation.z = sd * 0.24;
        backBow.add(bkLoop);
      }
      normalClothesTorsoGroup.add(backBow);
    }
  } else {
    // Pelvis tucked strictly narrower inside torso bottom hem so ZERO corner poke-through!
    const pelvis = new THREE.Mesh(
      trackGeo(
        createRoundedSquareExtrude(
          isOnesieMascot ? 0.278 : 0.256,
          isOnesieMascot ? 0.150 : 0.136,
          0.088,
          0.042,
          0.007
        )
      ),
      pantsMat
    );
    pelvis.position.y = hipHeight + 0.012;
    pelvis.castShadow = castShadows;
    pelvis.receiveShadow = castShadows;
    normalClothesTorsoGroup.add(pelvis);
    lowerHipMesh = pelvis;

    // Clean sculpted bottom hem band on sweaters/hoodies/jackets/tees (skip for Hogwarts vests, winter sweaters, sage vest, sport jersey, frog sweater, new custom tops & Akatsuki cloak!)
    if (
      !isOnesieMascot &&
      !isPuppyMascot &&
      !hogwartsMeta &&
      !isWinterSweater &&
      !isHandsomeVest &&
      !isSportJersey06 &&
      !isFrogSweater &&
      !isSquidJacket &&
      !isSealTee &&
      !isSpiderHoodie &&
      !isLuffyVest &&
      !isChopperTop &&
      !isAkatsukiCloak
    ) {
      const hemMat = isStreetJacket
        ? darkCuffMat
        : isUnionJack
        ? leatherDarkSoleMat
        : topSolidMat;
      const hemBand = new THREE.Mesh(
        trackGeo(createSuperellipseBandGeometry(0.154, 0.121, 0.024, 3.2, 0.005)),
        hemMat
      );
      hemBand.position.y = torsoCenterY - torsoHeight * 0.5 + 0.008;
      normalClothesTorsoGroup.add(hemBand);

      if (isUnionJack) {
        const buckle = new THREE.Mesh(
          trackGeo(createRoundedSquareExtrude(0.036, 0.014, 0.026, 0.004, 0.002)),
          goldHardwareMat
        );
        buckle.position.set(0, torsoCenterY - torsoHeight * 0.5 + 0.008, 0.128);
        normalClothesTorsoGroup.add(buckle);
      }
    }

    if (isAkatsukiCloak) {
      // Iconic WIDE knee-length flared Akatsuki cloak skirt extending smoothly down to knee height!
      const cloakSkirtH = 0.245;
      const cloakSkirtTex = trackTex(createAkatsukiCloakSkirtTexture(maxAnisotropy));
      const cloakSkirtMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: cloakSkirtTex,
          roughness: 0.90,
          metalness: 0.0,
          side: THREE.DoubleSide,
        })
      );
      const cloakSkirtGeo = trackGeo(
        createSmoothDressSkirtGeometry(cloakSkirtH, 0.168, 0.130, 0.236, 0.188)
      );
      const cloakSkirt = new THREE.Mesh(cloakSkirtGeo, cloakSkirtMat);
      cloakSkirt.position.y = torsoCenterY - torsoHeight * 0.5 - cloakSkirtH * 0.5 + 0.026;
      cloakSkirt.castShadow = castShadows;
      cloakSkirt.receiveShadow = castShadows;
      normalClothesTorsoGroup.add(cloakSkirt);
      lowerHipMesh = cloakSkirt;

      // Dark inner lining cap inside cloak hem so low angles look solid
      const cloakInner = new THREE.Mesh(
        trackGeo(new THREE.CircleGeometry(0.186, 28)),
        trackMat(
          new THREE.MeshStandardMaterial({
            color: '#0E0F13',
            roughness: 0.94,
            side: THREE.DoubleSide,
          })
        )
      );
      cloakInner.rotation.x = Math.PI * 0.5;
      cloakInner.scale.set(1.18, 0.94, 1);
      cloakInner.position.y = torsoCenterY - torsoHeight * 0.5 - cloakSkirtH + 0.036;
      normalClothesTorsoGroup.add(cloakInner);
    }

    if (isLuffyVest) {
      // Bright yellow sash belt knot & draped side sash tail wrapping cleanly around waist!
      const sashMat = trackMat(
        new THREE.MeshStandardMaterial({ color: '#EAE42E', roughness: 0.72, metalness: 0.0 })
      );
      const sashBand = new THREE.Mesh(
        trackGeo(createSuperellipseBandGeometry(0.156, 0.123, 0.044, 3.2, 0.006)),
        sashMat
      );
      sashBand.position.y = torsoCenterY - torsoHeight * 0.5 + 0.022;
      normalClothesTorsoGroup.add(sashBand);

      const sashKnot = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.028, 10, 8)),
        sashMat
      );
      sashKnot.scale.set(1.15, 0.85, 0.78);
      sashKnot.position.set(0.088, torsoCenterY - torsoHeight * 0.5 + 0.016, 0.118);
      normalClothesTorsoGroup.add(sashKnot);

      const sashTail = new THREE.Mesh(
        trackGeo(createCurvedRibbonTailGeometry(0.034, 0.046, 0.138)),
        sashMat
      );
      sashTail.position.set(0.094, torsoCenterY - torsoHeight * 0.5 + 0.010, 0.116);
      sashTail.rotation.set(0.18, 0.25, 0.14);
      sashTail.castShadow = castShadows;
      normalClothesTorsoGroup.add(sashTail);
    }

    if (isSpiderHoodie) {
      // Wide dark-crimson ribbed waistband hem matching oversized hoodie silhouette
      const darkRedMat = trackMat(
        new THREE.MeshStandardMaterial({ color: '#8F161B', roughness: 0.86 })
      );
      const wideHem = new THREE.Mesh(
        trackGeo(createSuperellipseBandGeometry(0.174, 0.135, 0.036, 3.2, 0.006)),
        darkRedMat
      );
      wideHem.position.y = torsoCenterY - torsoHeight * 0.5 + 0.016;
      normalClothesTorsoGroup.add(wideHem);
    }

    if (isHandsomeVest) {
      // Subtle crisp white dress-shirt tail hem peeking neatly just beneath the sage knit vest!
      const shirtHem = new THREE.Mesh(
        trackGeo(createSuperellipseBandGeometry(0.152, 0.120, 0.018, 3.2, 0.004)),
        whiteMat
      );
      shirtHem.position.y = torsoCenterY - torsoHeight * 0.5 + 0.006;
      normalClothesTorsoGroup.add(shirtHem);
    }

    if (isBearMascot) {
      // Cute tiny plump white puff bear tail on lower back
      const tailMat = trackMat(
        new THREE.MeshStandardMaterial({ color: '#F6F4FA', roughness: 0.92 })
      );
      const tail = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.044, 12, 10)), tailMat);
      tail.position.set(0, hipHeight + 0.018, -0.098);
      tail.castShadow = castShadows;
      normalClothesTorsoGroup.add(tail);
    }
  }

  // ---------------- COLLAR & UPGRADED 3D OUTFIT ACCENTS ----------------
  const shoulderTopY = torsoCenterY + torsoHeight * 0.48;

  // Shared helper for crisp tailored wrap-around folded shirt collars (replaces flat floating squares!)
  const addTailoredCollar = (collarMat: THREE.Material) => {
    const neckBand = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.068, 0.013, 8, 22)),
      collarMat
    );
    neckBand.rotation.x = Math.PI * 0.5 + 0.08;
    neckBand.position.set(0, shoulderTopY - 0.002, 0.002);
    normalClothesTorsoGroup.add(neckBand);
    const flapGeo = trackGeo(new THREE.SphereGeometry(0.036, 12, 8));
    for (const side of [-1, 1]) {
      const flap = new THREE.Mesh(flapGeo, collarMat);
      flap.scale.set(1.12, 0.28, 0.78);
      flap.position.set(side * 0.035, shoulderTopY - 0.008, 0.056);
      flap.rotation.set(0.56, side * 0.34, -side * 0.38);
      normalClothesTorsoGroup.add(flap);
    }
  };

  if (isPuppyMascot) {
    // 3D yellow overall chest buttons + waist button + raised denim bib straps
    const yellowBtnMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#ECC93A', roughness: 0.42, metalness: 0.1 })
    );
    const strapMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#35608A', roughness: 0.78 })
    );
    const btnGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.010, 12));
    for (const side of [-1, 1]) {
      const strap = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.024, 0.072, 0.14)),
        strapMat
      );
      strap.position.set(side * 0.052, shoulderTopY - 0.018, 0.024);
      strap.rotation.x = 0.24;
      normalClothesTorsoGroup.add(strap);

      const bibBtn = new THREE.Mesh(btnGeo, yellowBtnMat);
      bibBtn.rotation.x = Math.PI / 2;
      bibBtn.position.set(side * 0.048, shoulderTopY - 0.065, 0.104);
      normalClothesTorsoGroup.add(bibBtn);
    }
    const waistBtn = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.010, 12)),
      yellowBtnMat
    );
    waistBtn.rotation.x = Math.PI / 2;
    waistBtn.position.set(0, hipHeight + 0.088, 0.118);
    normalClothesTorsoGroup.add(waistBtn);
  } else if (isOnesieMascot) {
    // Soft seamless plush onesie neckline (hides all regular outfit collars/bows!)
  } else if (hogwartsMeta) {
    addTailoredCollar(whiteMat);
    if (hogwartsMeta.withScarf) {
      // Seamless single continuous wool-knit Hogwarts scarf draped over wearer's right shoulder (matching Heartopia reference!)
      const hm = HOGWARTS_HOUSE_COLORS[hogwartsMeta.house];
      const scarfTex = trackTex(createHogwartsScarfTexture(hm.primary, hm.secondary, maxAnisotropy));
      const scarfMat = trackMat(
        new THREE.MeshStandardMaterial({
          map: scarfTex,
          roughness: 0.90,
          metalness: 0.0,
        })
      );
      const { scarfGeo, tipPos, tipNormal } = createContinuousScarfGeometry(
        torsoCenterY,
        torsoHeight,
        torsoBotW,
        torsoBotD,
        0.116,
        0.092,
        0.056,
        0.015
      );
      const scarfMesh = new THREE.Mesh(trackGeo(scarfGeo), scarfMat);
      scarfMesh.castShadow = castShadows;
      scarfMesh.receiveShadow = castShadows;
      normalClothesTorsoGroup.add(scarfMesh);

      // Soft wool fringe tassels right under the draped scarf hem
      const fringeMat = trackMat(
        new THREE.MeshStandardMaterial({ color: hm.secondary, roughness: 0.92 })
      );
      const fringeGeo = trackGeo(new THREE.CylinderGeometry(0.0032, 0.0028, 0.022, 6));
      for (const fx of [-0.021, -0.010, 0.0, 0.010, 0.021]) {
        const fr = new THREE.Mesh(fringeGeo, fringeMat);
        fr.position.set(
          tipPos.x + fx,
          tipPos.y - 0.010,
          tipPos.z + tipNormal.z * 0.002
        );
        normalClothesTorsoGroup.add(fr);
      }
    }
  } else if (isPreppyBow) {
    addTailoredCollar(whiteMat);

    // Sculpted soft satin 3D ribbon bow (curved pillow loops + cinched knot + V-notched draped tails!)
    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, shoulderTopY - 0.046, 0.102);
    bowGroup.rotation.x = -0.14;

    const knot = new THREE.Mesh(
      trackGeo(createRoundedSquareExtrude(0.028, 0.022, 0.024, 0.008, 0.004)),
      bowMat
    );
    bowGroup.add(knot);

    const loopGeo = trackGeo(new THREE.SphereGeometry(0.032, 14, 10));
    const tailGeo = trackGeo(createCurvedRibbonTailGeometry(0.022, 0.032, 0.068));
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(loopGeo, bowMat);
      loop.scale.set(1.38, 0.72, 0.48);
      loop.position.set(side * 0.034, 0.004, -0.002);
      loop.rotation.set(0.08, -side * 0.18, side * 0.22);
      loop.castShadow = castShadows;
      bowGroup.add(loop);

      const tail = new THREE.Mesh(tailGeo, bowMat);
      tail.position.set(side * 0.016, -0.008, -0.003);
      tail.rotation.set(0.08, 0, side * 0.28);
      tail.castShadow = castShadows;
      bowGroup.add(tail);
    }
    normalClothesTorsoGroup.add(bowGroup);

    // Subtle pearl cardigan buttons aligned neatly down the center front
    const pearlBtnGeo = trackGeo(new THREE.SphereGeometry(0.0075, 8, 6));
    for (const by of [shoulderTopY - 0.132, shoulderTopY - 0.182]) {
      const btn = new THREE.Mesh(pearlBtnGeo, creamTrimMat);
      btn.scale.set(1, 1, 0.55);
      btn.position.set(0, by, 0.106);
      normalClothesTorsoGroup.add(btn);
    }
  } else if (isCafeVest) {
    addTailoredCollar(whiteMat);
  } else if (isUnionJack) {
    addTailoredCollar(creamTrimMat);
    const beadMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#26211F', roughness: 0.42, metalness: 0.15 })
    );
    const beadGeo = trackGeo(new THREE.SphereGeometry(0.0095, 8, 6));
    for (let i = -3; i <= 3; i++) {
      const ang = i * 0.32;
      const bead = new THREE.Mesh(beadGeo, beadMat);
      bead.position.set(
        Math.sin(ang) * 0.056,
        shoulderTopY + 0.004 - Math.cos(ang) * 0.012,
        Math.cos(ang) * 0.058
      );
      normalClothesTorsoGroup.add(bead);
    }
  } else if (isHoodieTop) {
    const hoodCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.082, 0.028, 12, 24)),
      topSolidMat
    );
    hoodCollar.rotation.x = Math.PI / 2 + 0.22;
    hoodCollar.position.set(0, shoulderTopY, -0.015);
    normalClothesTorsoGroup.add(hoodCollar);
    for (const side of [-1, 1]) {
      const str = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.072, 6)),
        creamTrimMat
      );
      str.position.set(side * 0.026, shoulderTopY - 0.044, 0.098);
      str.rotation.x = -0.18;
      const tip = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 6)),
        goldHardwareMat
      );
      tip.position.set(side * 0.026, shoulderTopY - 0.080, 0.104);
      normalClothesTorsoGroup.add(str, tip);
    }
  } else if (isStreetJacket) {
    const bomberCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.072, 0.016, 10, 22)),
      darkCuffMat
    );
    bomberCollar.rotation.x = Math.PI / 2 + 0.08;
    bomberCollar.position.set(0, shoulderTopY - 0.002, 0.002);
    normalClothesTorsoGroup.add(bomberCollar);
  } else if (isStripedPolo) {
    addTailoredCollar(whiteMat);
  } else if (isFairyDress) {
    const flowerGroup = new THREE.Group();
    flowerGroup.position.set(0, hipHeight + 0.048, 0.122);
    const petalMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#F4A9BC', roughness: 0.62 })
    );
    const centerMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#F7DC72', roughness: 0.55 })
    );
    const petalGeo = trackGeo(new THREE.SphereGeometry(0.015, 8, 8));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, petalMat);
      p.position.set(Math.cos(a) * 0.016, Math.sin(a) * 0.016, 0);
      p.scale.set(1.0, 1.0, 0.55);
      flowerGroup.add(p);
    }
    const ctr = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.011, 8, 8)), centerMat);
    ctr.position.z = 0.007;
    flowerGroup.add(ctr);
    normalClothesTorsoGroup.add(flowerGroup);
  } else if (isStarTee) {
    const teeCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.068, 0.014, 10, 22)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#B8C452', roughness: 0.78 }))
    );
    teeCollar.rotation.x = Math.PI / 2 + 0.06;
    teeCollar.position.set(0, shoulderTopY - 0.004, 0.004);
    normalClothesTorsoGroup.add(teeCollar);

    const packMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#4E8FB2', roughness: 0.72 })
    );
    const strapMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#2B3026', roughness: 0.78 })
    );
    const pack = new THREE.Mesh(
      trackGeo(createRoundedSquareExtrude(0.185, 0.088, 0.195, 0.036, 0.012)),
      packMat
    );
    pack.position.set(0, torsoCenterY + 0.018, -0.142);
    pack.castShadow = castShadows;
    normalClothesTorsoGroup.add(pack);

    const strapGeo = trackGeo(new THREE.BoxGeometry(0.022, 0.038, 0.145));
    for (const side of [-1, 1]) {
      const s = new THREE.Mesh(strapGeo, strapMat);
      s.position.set(side * 0.072, shoulderTopY - 0.006, 0.0);
      normalClothesTorsoGroup.add(s);
    }
  } else if (isMaidApron) {
    addTailoredCollar(whiteMat);
  } else if (isWinterSweater) {
    // Cozy ribbed mock/turtleneck collar matching each winter sweater (cream argyle / snow-white v1 / crimson-red v2)
    const collarHex = isWinterV2 ? '#C0253B' : isWinterV1 ? '#F6F6F9' : '#E8DBBC';
    const collarRibTex = isWinterArgyle
      ? null
      : trackTex(createWinterSweaterRibTexture(collarHex, maxAnisotropy));
    const mockNeckMat = trackMat(
      new THREE.MeshStandardMaterial({
        ...(collarRibTex ? { map: collarRibTex } : { color: collarHex }),
        roughness: 0.93,
        metalness: 0.0,
        envMapIntensity: 0.22,
      })
    );
    const neckH = isWinterArgyle ? 0.036 : 0.046;
    const mockNeck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.065, 0.074, neckH, 24)),
      mockNeckMat
    );
    mockNeck.position.set(0, shoulderTopY + neckH * 0.42, 0.002);
    mockNeck.castShadow = castShadows;
    normalClothesTorsoGroup.add(mockNeck);
    const collarRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.064, 0.011, 10, 24)),
      mockNeckMat
    );
    collarRim.rotation.x = Math.PI * 0.5;
    collarRim.position.set(0, shoulderTopY + neckH * 0.84, 0.002);
    normalClothesTorsoGroup.add(collarRim);
  } else if (isHandsomeVest) {
    // Crisp tailored white folded dress-shirt collar
    addTailoredCollar(whiteMat);

    // 3 crisp metallic gold square cardigan buttons aligned neatly down the center placket!
    const btnGeo = trackGeo(new THREE.BoxGeometry(0.011, 0.011, 0.006));
    for (const frac of [0.50, 0.62, 0.74]) {
      const by = shoulderTopY - torsoHeight * frac;
      const bz = evalTorsoSurfaceZ(0, by - torsoCenterY, torsoHeight, torsoBotW, torsoBotD, 0.116, 0.092, 1) + 0.003;
      const btn = new THREE.Mesh(btnGeo, goldHardwareMat);
      btn.position.set(0, by, bz);
      btn.castShadow = castShadows;
      normalClothesTorsoGroup.add(btn);
    }

    // Iconic prominent 3D black-rimmed glasses fixed diagonally onto the left V-neck chest (from reference artwork!)
    const glasses = new THREE.Group();
    const frameMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1B1E24', roughness: 0.30, metalness: 0.38 })
    );
    const lensMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#EDF5FA',
        roughness: 0.06,
        metalness: 0.10,
        transparent: true,
        opacity: 0.58,
      })
    );
    const glintMat = trackMat(
      new THREE.MeshBasicMaterial({
        color: '#FFFFFF',
        transparent: true,
        opacity: 0.62,
      })
    );
    const rimGeo = trackGeo(new THREE.TorusGeometry(0.0255, 0.0040, 10, 26));
    const lensGeo = trackGeo(new THREE.CircleGeometry(0.0238, 22));
    const glintGeo = trackGeo(new THREE.PlaneGeometry(0.006, 0.026));
    const hingeGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.005, 0.005));

    for (const sd of [-1, 1] as const) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(sd * 0.0315, 0, 0);
      eyeGroup.scale.set(1.06, 0.88, 1);
      const rim = new THREE.Mesh(rimGeo, frameMat);
      rim.castShadow = castShadows;
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.z = 0.0008;
      const glint = new THREE.Mesh(glintGeo, glintMat);
      glint.position.set(-0.006, 0.002, 0.0018);
      glint.rotation.z = -0.52;
      eyeGroup.add(rim, lens, glint);
      glasses.add(eyeGroup);

      const hinge = new THREE.Mesh(hingeGeo, frameMat);
      hinge.position.set(sd * 0.059, 0.004, -0.001);
      glasses.add(hinge);
    }

    const bridge = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.015, 0.0048, 0.0054)),
      frameMat
    );
    bridge.position.set(0, 0.005, 0.001);
    glasses.add(bridge);

    // Subtle folded temple arm hooking inward toward the V-neck opening so the glasses sit visibly fixed
    const armGeo = trackGeo(new THREE.BoxGeometry(0.044, 0.0038, 0.0038));
    const tuckedArm = new THREE.Mesh(armGeo, frameMat);
    tuckedArm.position.set(-0.038, 0.010, -0.009);
    tuckedArm.rotation.set(0.08, 0.34, 0.14);
    glasses.add(tuckedArm);

    const gX = 0.038;
    const gY = shoulderTopY - torsoHeight * 0.285;
    const gZ =
      evalTorsoSurfaceZ(gX, gY - torsoCenterY, torsoHeight, torsoBotW, torsoBotD, 0.116, 0.092, 1) +
      0.011;
    glasses.position.set(gX, gY, gZ);
    glasses.rotation.set(-0.18, 0.28, -1.04);
    normalClothesTorsoGroup.add(glasses);
  } else if (isSportJersey06) {
    // Crisp layered white inner-tee crew neckline hugging inside the black mesh jersey V-neck
    const innerCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.064, 0.012, 10, 22)),
      whiteMat
    );
    innerCollar.rotation.x = Math.PI / 2 + 0.06;
    innerCollar.position.set(0, shoulderTopY - 0.004, 0.002);
    normalClothesTorsoGroup.add(innerCollar);
  } else if (isFrogSweater) {
    // Adorable two-tone ribbed mock-neck collar (lime-green front, snowy white back — matches reference!)
    const frogCollarTex = trackTex(
      createFrogMockNeckTexture(parts.effectiveTopColor || '#B8D646', maxAnisotropy)
    );
    const frogNeckMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: frogCollarTex,
        roughness: 0.90,
        metalness: 0.0,
        envMapIntensity: 0.22,
      })
    );
    const neckH = 0.044;
    const mockNeck = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.065, 0.075, neckH, 24)),
      frogNeckMat
    );
    mockNeck.rotation.y = -Math.PI * 0.5;
    mockNeck.position.set(0, shoulderTopY + neckH * 0.42, 0.002);
    mockNeck.castShadow = castShadows;
    normalClothesTorsoGroup.add(mockNeck);
    const neckRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.064, 0.010, 10, 24)),
      trackMat(new THREE.MeshStandardMaterial({ color: parts.effectiveTopColor || '#B8D646', roughness: 0.90 }))
    );
    neckRim.rotation.x = Math.PI * 0.5;
    neckRim.position.set(0, shoulderTopY + neckH * 0.84, 0.002);
    normalClothesTorsoGroup.add(neckRim);
  } else if (isSquidJacket) {
    // Tall sporty teal zip-up stand collar with crisp white inner zip seam!
    const collarMat = trackMat(
      new THREE.MeshStandardMaterial({ color: parts.effectiveTopColor || '#00A99D', roughness: 0.84 })
    );
    const standCollar = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.068, 0.080, 0.048, 24)),
      collarMat
    );
    standCollar.position.set(0, shoulderTopY + 0.018, 0.002);
    standCollar.castShadow = castShadows;
    normalClothesTorsoGroup.add(standCollar);
    const zipLine = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.008, 0.048, 0.010)),
      whiteMat
    );
    zipLine.position.set(0, shoulderTopY + 0.018, 0.072);
    normalClothesTorsoGroup.add(zipLine);
  } else if (isSealTee) {
    // Clean dark charcoal crew neckline matching Seal tee
    const sealCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.068, 0.013, 10, 22)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#33363C', roughness: 0.86 }))
    );
    sealCollar.rotation.x = Math.PI / 2 + 0.06;
    sealCollar.position.set(0, shoulderTopY - 0.004, 0.004);
    normalClothesTorsoGroup.add(sealCollar);
  } else if (isSpiderHoodie) {
    // Oversized plush red hoodie collar + draped hood resting behind shoulders!
    const hoodCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.092, 0.032, 12, 24)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#C9252B', roughness: 0.86 }))
    );
    hoodCollar.rotation.x = Math.PI / 2 + 0.24;
    hoodCollar.position.set(0, shoulderTopY + 0.004, -0.016);
    hoodCollar.castShadow = castShadows;
    normalClothesTorsoGroup.add(hoodCollar);

    const hoodBack = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.092, 16, 12)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#9E1A1F', roughness: 0.88 }))
    );
    hoodBack.scale.set(1.22, 0.72, 0.68);
    hoodBack.position.set(0, shoulderTopY - 0.024, -0.098);
    hoodBack.castShadow = castShadows;
    normalClothesTorsoGroup.add(hoodBack);
  } else if (isLuffyVest) {
    // Open subtle red vest collar band (leaves chest open!)
    const vestRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.072, 0.011, 8, 20, Math.PI * 1.4)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#DE2B2B', roughness: 0.82 }))
    );
    vestRim.rotation.x = Math.PI / 2 + 0.06;
    vestRim.rotation.z = Math.PI * 0.8;
    vestRim.position.set(0, shoulderTopY - 0.002, 0.0);
    normalClothesTorsoGroup.add(vestRim);
  } else if (isChopperTop) {
    // Crisp teal Chopper tank neckline trim
    const chCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.068, 0.012, 10, 22)),
      trackMat(new THREE.MeshStandardMaterial({ color: '#29A8CB', roughness: 0.82 }))
    );
    chCollar.rotation.x = Math.PI / 2 + 0.06;
    chCollar.position.set(0, shoulderTopY - 0.004, 0.004);
    normalClothesTorsoGroup.add(chCollar);
  } else if (isAkatsukiCloak) {
    // Iconic TALL upright flared Akatsuki high collar with crimson-red inner lining!
    const blackCloakMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#15161B',
        roughness: 0.90,
        side: THREE.DoubleSide,
      })
    );
    const redLiningMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#C91D28',
        roughness: 0.86,
        side: THREE.DoubleSide,
      })
    );
    const highCollarOuter = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.118, 0.094, 0.092, 28, 1, true, Math.PI * 0.14, Math.PI * 1.72)),
      blackCloakMat
    );
    highCollarOuter.position.set(0, shoulderTopY + 0.036, -0.002);
    highCollarOuter.rotation.y = Math.PI;
    highCollarOuter.castShadow = castShadows;
    normalClothesTorsoGroup.add(highCollarOuter);

    const highCollarInner = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.113, 0.089, 0.089, 28, 1, true, Math.PI * 0.14, Math.PI * 1.72)),
      redLiningMat
    );
    highCollarInner.position.set(0, shoulderTopY + 0.036, -0.002);
    highCollarInner.rotation.y = Math.PI;
    normalClothesTorsoGroup.add(highCollarInner);

    // Soft rounded rim along top edge of high collar
    const rimArc = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.116, 0.008, 8, 28, Math.PI * 1.72)),
      blackCloakMat
    );
    rimArc.rotation.x = Math.PI * 0.5;
    rimArc.rotation.z = Math.PI * 0.64;
    rimArc.position.set(0, shoulderTopY + 0.081, -0.002);
    normalClothesTorsoGroup.add(rimArc);
  } else {
    const teeCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.068, 0.014, 10, 22)),
      whiteMat
    );
    teeCollar.rotation.x = Math.PI / 2 + 0.06;
    teeCollar.position.set(0, shoulderTopY - 0.004, 0.004);
    normalClothesTorsoGroup.add(teeCollar);
  }

  // Optional 3D Back Accessory (Penguin Backpack for Mono Mood Sport 06 — works on ANY outfit!)
  if (!isMascot && (config.backItem || 'none') === 'penguin-backpack') {
    const bp = createPenguinBackpackGroup(trackGeo, trackMat, castShadows, true);
    bp.position.set(0, torsoCenterY + 0.012, -0.146);
    normalClothesTorsoGroup.add(bp);
  }

  // Bath Towel Outfit Group (hidden normally; shown when bathing/showering with all street clothes hidden)
  const bathTowelTorsoGroup = new THREE.Group();
  bathTowelTorsoGroup.visible = false;
  hipPivot.add(bathTowelTorsoGroup);

  const towelMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#FAF8F4', roughness: 0.90, metalness: 0.0 })
  );
  const towelTrimMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#78C7D6', roughness: 0.85, metalness: 0.0 })
  );

  const bareTorsoMesh = new THREE.Mesh(torsoGeo, skinMat);
  bareTorsoMesh.position.y = torsoCenterY;
  bareTorsoMesh.castShadow = castShadows;
  bareTorsoMesh.receiveShadow = castShadows;
  bathTowelTorsoGroup.add(bareTorsoMesh);

  if (config.bodyType === 'girl') {
    // Cozy chest-to-thigh wrap-around bath towel + pastel trim band + tucked fold
    const sarong = new THREE.Mesh(
      trackGeo(createRoundedSquareExtrude(0.324, 0.252, 0.295, 0.075, 0.010)),
      towelMat
    );
    sarong.position.y = hipHeight + 0.095;
    sarong.castShadow = castShadows;
    sarong.receiveShadow = castShadows;
    const topBand = new THREE.Mesh(
      trackGeo(createRoundedSquareExtrude(0.330, 0.258, 0.032, 0.075, 0.006)),
      towelTrimMat
    );
    topBand.position.y = hipHeight + 0.228;
    const foldFlap = new THREE.Mesh(
      trackGeo(createRoundedSquareExtrude(0.088, 0.022, 0.255, 0.008, 0.004)),
      towelMat
    );
    foldFlap.position.set(0.055, hipHeight + 0.090, 0.126);
    bathTowelTorsoGroup.add(sarong, topBand, foldFlap);
  } else {
    // Waist-to-thigh wrap bath towel + pastel waistband trim + bare chest/shoulders
    const waistTowel = new THREE.Mesh(
      trackGeo(createRoundedSquareExtrude(0.312, 0.204, 0.175, 0.054, 0.009)),
      towelMat
    );
    waistTowel.position.y = hipHeight + 0.022;
    waistTowel.castShadow = castShadows;
    waistTowel.receiveShadow = castShadows;
    const waistBand = new THREE.Mesh(
      trackGeo(createRoundedSquareExtrude(0.318, 0.210, 0.028, 0.054, 0.006)),
      towelTrimMat
    );
    waistBand.position.y = hipHeight + 0.096;
    const foldFlap = new THREE.Mesh(
      trackGeo(createRoundedSquareExtrude(0.082, 0.022, 0.145, 0.008, 0.004)),
      towelMat
    );
    foldFlap.position.set(0.048, hipHeight + 0.022, 0.102);
    bathTowelTorsoGroup.add(waistTowel, waistBand, foldFlap);
  }

  // ---------------- MYSIMS TAPERED SLEEVES, CUFFS & MITTEN HANDS ----------------
  const armLen = 0.205;
  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.054, armLen, 16));
  const bareArmGeo = trackGeo(new THREE.CylinderGeometry(0.036, 0.040, armLen, 14));
  const wristCuffGeo = trackGeo(new THREE.TorusGeometry(0.051, 0.008, 8, 16));
  const palmGeo = trackGeo(createRoundedSquareExtrude(0.064, 0.050, 0.072, 0.018, 0.006));
  const thumbGeo = trackGeo(new THREE.CapsuleGeometry(0.016, 0.022, 6, 10));

  const stripedSleeveMat = isStripedPolo
    ? trackMat(
        new THREE.MeshStandardMaterial({
          map: trackTex(createStripedSleeveTexture(config.topColor, maxAnisotropy)),
          roughness: 0.86,
          metalness: 0.0,
        })
      )
    : isWinterArgyle
    ? trackMat(
        new THREE.MeshStandardMaterial({
          map: trackTex(createWinterArgyleSleeveTexture(maxAnisotropy)),
          roughness: 0.92,
          metalness: 0.0,
          envMapIntensity: 0.22,
        })
      )
    : isWinterV1
    ? trackMat(
        new THREE.MeshStandardMaterial({
          map: trackTex(createWinterSweaterV1SleeveTexture(maxAnisotropy)),
          roughness: 0.93,
          metalness: 0.0,
          envMapIntensity: 0.22,
        })
      )
    : isWinterV2
    ? trackMat(
        new THREE.MeshStandardMaterial({
          map: trackTex(createWinterSweaterV2SleeveTexture(maxAnisotropy)),
          roughness: 0.93,
          metalness: 0.0,
          envMapIntensity: 0.22,
        })
      )
    : null;
  const pineCuffMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#0E3C33', roughness: 0.92, metalness: 0.0 })
  );
  const crimsonCuffMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#C0253B', roughness: 0.93, metalness: 0.0 })
  );
  const snowCuffMat = trackMat(
    new THREE.MeshStandardMaterial({ color: '#F4F4F7', roughness: 0.93, metalness: 0.0 })
  );
  const frogSleeveMat = isFrogSweater
    ? trackMat(
        new THREE.MeshStandardMaterial({
          map: trackTex(createFrogKnitSleeveTexture(parts.effectiveTopColor || '#B8D646', maxAnisotropy)),
          roughness: 0.90,
          metalness: 0.0,
          envMapIntensity: 0.24,
        })
      )
    : null;
  const frogCuffMat = trackMat(
    new THREE.MeshStandardMaterial({ color: parts.effectiveTopColor || '#B8D646', roughness: 0.90, metalness: 0.0 })
  );
  const squidSleeveMat = isSquidJacket
    ? trackMat(
        new THREE.MeshStandardMaterial({
          map: trackTex(createSquidJacketSleeveTexture(parts.effectiveTopColor || '#00A99D', maxAnisotropy)),
          roughness: 0.84,
          metalness: 0.0,
        })
      )
    : null;
  const spiderSleeveMat = isSpiderHoodie
    ? trackMat(
        new THREE.MeshStandardMaterial({
          map: trackTex(createSpiderHoodieSleeveTexture(parts.effectiveTopColor || '#C9252B', maxAnisotropy)),
          roughness: 0.86,
          metalness: 0.0,
        })
      )
    : null;
  const sleeveMat =
    isStreetJacket
      ? creamTrimMat
      : isHandsomeVest
      ? whiteMat
      : isAkatsukiCloak
      ? trackMat(new THREE.MeshStandardMaterial({ color: '#15161B', roughness: 0.90 }))
      : isSpiderHoodie && spiderSleeveMat
      ? spiderSleeveMat
      : isSquidJacket && squidSleeveMat
      ? squidSleeveMat
      : frogSleeveMat ?? stripedSleeveMat ?? topSolidMat;
  const normalArmGroups: THREE.Group[] = [];
  const bareArmGroups: THREE.Group[] = [];
  const handSkinMeshes: THREE.Mesh[] = [];
  const defaultHandMat = isOnesieMascot ? topSolidMat : skinMat;
  let rightHandPropGroup: THREE.Group | null = null;

  const createMySimArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    const armOffsetX = isOversizedTop ? 0.122 : isSkirtOutfit ? 0.112 : 0.098;
    pivot.position.set(side * armOffsetX, shoulderTopY - 0.044, 0.0);

    const normalArmGroup = new THREE.Group();
    normalArmGroups.push(normalArmGroup);
    pivot.add(normalArmGroup);

    const shoulderJoint = new THREE.Mesh(
      trackGeo(
        new THREE.SphereGeometry(
          isAkatsukiCloak ? 0.056 : isSpiderHoodie ? 0.052 : 0.040,
          14,
          10
        )
      ),
      isLuffyVest || isChopperTop ? skinMat : sleeveMat
    );
    normalArmGroup.add(shoulderJoint);

    if (isUnionJack) {
      // Short navy sleeve + rolled-up white shirt cuff + bare forearm + red/tan wristbands!
      const shortLen = armLen * 0.42;
      const shortSleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.049, shortLen, 16)),
        topSolidMat
      );
      shortSleeve.position.y = -shortLen * 0.5;
      shortSleeve.castShadow = castShadows;
      normalArmGroup.add(shortSleeve);

      const rolledCuff = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.052, 0.052, 0.038, 16)),
        creamTrimMat
      );
      rolledCuff.position.y = -shortLen - 0.012;
      normalArmGroup.add(rolledCuff);

      const foreLen = armLen * 0.56;
      const bareForearm = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.040, foreLen, 14)),
        skinMat
      );
      bareForearm.position.y = -shortLen - foreLen * 0.5;
      bareForearm.castShadow = castShadows;
      normalArmGroup.add(bareForearm);

      const bandMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: side === -1 ? '#93262A' : '#8F643E',
          roughness: 0.72,
        })
      );
      const band = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.043, 0.043, 0.022, 14)),
        bandMat
      );
      band.position.y = -armLen + 0.024;
      normalArmGroup.add(band);

      if (side === 1) {
        const creamBand = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.012, 14)),
          creamTrimMat
        );
        creamBand.position.y = -armLen + 0.044;
        normalArmGroup.add(creamBand);
      }
    } else if (isFairyDress || isMaidApron) {
      // Cute short puffed dress sleeve + bare forearm (+ soft cuffs/armband)
      const puffLen = armLen * 0.44;
      const puffSleeve = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.056, 14, 12)),
        topSolidMat
      );
      puffSleeve.scale.set(1.06, 0.96, 1.06);
      puffSleeve.position.y = -puffLen * 0.45;
      puffSleeve.castShadow = castShadows;
      normalArmGroup.add(puffSleeve);

      if (isMaidApron) {
        const cuff = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.044, 0.009, 8, 16)),
          whiteMat
        );
        cuff.rotation.x = Math.PI / 2;
        cuff.position.y = -puffLen + 0.004;
        normalArmGroup.add(cuff);
      }

      const foreLen = armLen * 0.62;
      const bareForearm = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.040, foreLen, 14)),
        skinMat
      );
      bareForearm.position.y = -puffLen * 0.85 - foreLen * 0.5;
      bareForearm.castShadow = castShadows;
      normalArmGroup.add(bareForearm);

      if (isFairyDress) {
        const accentMat = trackMat(
          new THREE.MeshStandardMaterial({
            color: side === -1 ? '#F2B8C8' : '#A2C982',
            roughness: 0.72,
          })
        );
        const band = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.041, 0.041, 0.018, 14)),
          accentMat
        );
        band.position.y = side === -1 ? -puffLen - 0.018 : -armLen + 0.028;
        normalArmGroup.add(band);
      }
    } else if (isStarTee || hogwartsMeta || isSportJersey06) {
      // Short crisp sleeve (white inner shirt for Hogwarts & Sport 06, tinted tee for Star Tee) + bare forearm!
      const shortLen = armLen * 0.44;
      const shortSleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.052, shortLen, 16)),
        hogwartsMeta || isSportJersey06 ? whiteMat : topSolidMat
      );
      shortSleeve.position.y = -shortLen * 0.5;
      shortSleeve.castShadow = castShadows;
      normalArmGroup.add(shortSleeve);

      if (isSportJersey06) {
        // Subtle crisp white athletic cuff lip at edge of inner tee sleeve
        const sleeveLip = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.050, 0.0045, 8, 16)),
          creamTrimMat
        );
        sleeveLip.rotation.x = Math.PI * 0.5;
        sleeveLip.position.y = -shortLen + 0.004;
        normalArmGroup.add(sleeveLip);
      }

      const foreLen = armLen * 0.60;
      const bareForearm = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.040, foreLen, 14)),
        skinMat
      );
      bareForearm.position.y = -shortLen * 0.88 - foreLen * 0.5;
      bareForearm.castShadow = castShadows;
      normalArmGroup.add(bareForearm);

      if (isStarTee && side === -1) {
        const band = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.020, 14)),
          trackMat(new THREE.MeshStandardMaterial({ color: '#F29D4B', roughness: 0.58 }))
        );
        band.position.y = -armLen + 0.026;
        normalArmGroup.add(band);
      }
    } else if (isLuffyVest || isChopperTop) {
      // Bare arms matching sleeveless Luffy vest & Chopper tank reference images!
      const bareFullArm = new THREE.Mesh(bareArmGeo, skinMat);
      bareFullArm.position.y = -armLen * 0.5;
      bareFullArm.castShadow = castShadows;
      normalArmGroup.add(bareFullArm);
    } else if (isSealTee) {
      // Charcoal short sleeve with crisp light-grey cuff trim + bare forearm
      const shortLen = armLen * 0.44;
      const shortSleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.052, shortLen, 16)),
        trackMat(new THREE.MeshStandardMaterial({ color: parts.effectiveTopColor || '#3A3D43', roughness: 0.86 }))
      );
      shortSleeve.position.y = -shortLen * 0.5;
      shortSleeve.castShadow = castShadows;
      normalArmGroup.add(shortSleeve);

      const greyLip = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.051, 0.0055, 8, 16)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#A7ACB5', roughness: 0.80 }))
      );
      greyLip.rotation.x = Math.PI * 0.5;
      greyLip.position.y = -shortLen + 0.003;
      normalArmGroup.add(greyLip);

      const foreLen = armLen * 0.60;
      const bareForearm = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.040, foreLen, 14)),
        skinMat
      );
      bareForearm.position.y = -shortLen * 0.88 - foreLen * 0.5;
      bareForearm.castShadow = castShadows;
      normalArmGroup.add(bareForearm);
    } else if (isAkatsukiCloak) {
      // Wide flowing flared Akatsuki bell/kimono sleeve!
      const wideBellSleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.054, 0.088, armLen * 1.04, 20)),
        sleeveMat
      );
      wideBellSleeve.position.y = -armLen * 0.50;
      wideBellSleeve.castShadow = castShadows;
      normalArmGroup.add(wideBellSleeve);
    } else if (isSpiderHoodie) {
      // Wide oversized plush Spider hoodie sleeve with dark-red ribbed cuff!
      const wideSleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.050, 0.064, armLen, 18)),
        sleeveMat
      );
      // Orient blue inner underarm panel inward toward torso
      wideSleeve.rotation.y = side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
      wideSleeve.position.y = -armLen * 0.5;
      wideSleeve.castShadow = castShadows;
      normalArmGroup.add(wideSleeve);

      const darkRedCuff = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.058, 0.011, 8, 18)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#8F161B', roughness: 0.86 }))
      );
      darkRedCuff.rotation.x = Math.PI / 2;
      darkRedCuff.position.y = -armLen + 0.008;
      normalArmGroup.add(darkRedCuff);
    } else {
      const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
      if (isSquidJacket) {
        // Orient crisp white sleeve stripe facing outward on each arm
        sleeve.rotation.y = side === -1 ? -Math.PI * 0.5 : Math.PI * 0.5;
      }
      sleeve.position.y = -armLen * 0.5;
      sleeve.castShadow = castShadows;
      normalArmGroup.add(sleeve);

      if (!isOnesieMascot) {
        const cuff = new THREE.Mesh(
          wristCuffGeo,
          isSquidJacket
            ? trackMat(new THREE.MeshStandardMaterial({ color: '#007B73', roughness: 0.84 }))
            : isWinterArgyle
            ? pineCuffMat
            : isWinterV2
            ? crimsonCuffMat
            : isWinterV1
            ? snowCuffMat
            : isFrogSweater
            ? frogCuffMat
            : isStreetJacket
            ? darkCuffMat
            : isPreppyBow || isSportyTee || isStripedPolo
            ? whiteMat
            : topSolidMat
        );
        cuff.rotation.x = Math.PI / 2;
        cuff.position.y = -armLen + 0.008;
        normalArmGroup.add(cuff);
      }

      if (isPreppyBow && side === -1) {
        const bracelet = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.055, 0.009, 8, 16)),
          hairTieMat
        );
        bracelet.rotation.x = Math.PI / 2;
        bracelet.position.y = -armLen + 0.022;
        normalArmGroup.add(bracelet);
      }

      if (isHandsomeVest && side === 1) {
        // Stylish dark-brown leather wristwatch with silver bezel (matches Boy điển trai reference!)
        const watchStrapMat = trackMat(
          new THREE.MeshStandardMaterial({ color: '#634A3C', roughness: 0.62, metalness: 0.05 })
        );
        const bezelMat = trackMat(
          new THREE.MeshStandardMaterial({ color: '#D8DDE2', roughness: 0.24, metalness: 0.82 })
        );
        const strap = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.0525, 0.053, 0.020, 18)),
          watchStrapMat
        );
        strap.position.y = -armLen + 0.028;
        const bezel = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.008, 14)),
          bezelMat
        );
        bezel.rotation.z = Math.PI * 0.5;
        bezel.position.set(0.053, -armLen + 0.028, 0.006);
        const dial = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.009, 14)),
          whiteMat
        );
        dial.rotation.z = Math.PI * 0.5;
        dial.position.set(0.0535, -armLen + 0.028, 0.006);
        normalArmGroup.add(strap, bezel, dial);
      }
    }

    // Bare skin arm for bathing/showering
    const bareArmGroup = new THREE.Group();
    bareArmGroup.visible = false;
    bareArmGroups.push(bareArmGroup);
    const bareShoulder = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.036, 12, 10)),
      skinMat
    );
    const bareArm = new THREE.Mesh(bareArmGeo, skinMat);
    bareArm.position.y = -armLen * 0.5;
    bareArm.castShadow = castShadows;
    bareArmGroup.add(bareShoulder, bareArm);
    pivot.add(bareArmGroup);

    // Mitten-style MySims blocky hand with inward thumb
    const hand = new THREE.Group();
    hand.position.set(0, -armLen - 0.036, 0.006);

    const palm = new THREE.Mesh(palmGeo, defaultHandMat);
    palm.castShadow = castShadows;
    hand.add(palm);
    handSkinMeshes.push(palm);

    const thumb = new THREE.Mesh(thumbGeo, defaultHandMat);
    thumb.position.set(-side * 0.034, 0.008, 0.018);
    thumb.rotation.z = side * 0.45;
    hand.add(thumb);
    handSkinMeshes.push(thumb);

    if (side === 1 && config.handItem && config.handItem !== 'none') {
      const prop = createHandItemGroup(config.handItem, trackGeo, trackMat, castShadows);
      if (prop) {
        prop.visible = true;
        rightHandPropGroup = prop;
        hand.add(prop);
      }
    }

    pivot.add(hand);
    return pivot;
  };

  const leftArmPivot = createMySimArm(-1);
  const rightArmPivot = createMySimArm(1);
  hipPivot.add(leftArmPivot, rightArmPivot);

  // ---------------- SHORT PEG NECK & WIDE ROUNDED-BOX MYSIMS HEAD ----------------
  const headPivot = new THREE.Group();
  headPivot.position.set(0, shoulderTopY + 0.008, 0);
  hipPivot.add(headPivot);

  const neck = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(0.054, 0.064, 0.058, 18)),
    defaultHandMat
  );
  neck.position.y = 0.015;
  headPivot.add(neck);

  const { openTex, blinkTex } = createMySimHeadTextures(config, maxAnisotropy);
  trackTex(openTex);
  trackTex(blinkTex);

  const headMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: openTex,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.25,
    })
  );

  const headRadius = 0.205;
  const headCenterY = 0.215;
  const headGeo = trackGeo(createMySimHeadGeometry(headRadius));
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.position.set(0, headCenterY, 0);
  headMesh.castShadow = castShadows;
  headMesh.receiveShadow = false;
  headPivot.add(headMesh);

  // Subtle tiny MySims rounded ears peeking behind temple sideburns (hidden when wearing Mascot hood)
  const earGeo = trackGeo(new THREE.SphereGeometry(0.032, 12, 10));
  const humanEarsGroup = new THREE.Group();
  humanEarsGroup.visible = !isMascot;
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(earGeo, skinMat);
    ear.scale.set(0.48, 0.92, 0.62);
    ear.position.set(side * 0.194, headCenterY - 0.022, -0.012);
    ear.castShadow = castShadows;
    humanEarsGroup.add(ear);
  }
  headPivot.add(humanEarsGroup);

  const activeHat = isMascot ? 'none' : config.hat || 'none';
  const hatHidesHair = activeHat === 'spider-cap' || activeHat === 'chopper-hat';

  // ---------------- UNIFIED SCULPTED MYSIMS HAIR ----------------
  const hairHandle = buildMySimHair(
    config.hairStyle,
    headRadius,
    hairMat,
    hairTieMat,
    castShadows,
    trackGeo,
    trackMat,
    maxAnisotropy,
    trackTex
  );
  hairHandle.group.position.set(0, headCenterY, 0);
  hairHandle.group.visible = !isMascot && !hideHair && !hatHidesHair;
  headPivot.add(hairHandle.group);

  // ---------------- RUDOLPH RED NOSE (auto-equipped with 'red-nose-reindeer' hairstyle) ----------------
  if (!isMascot && !hideHair && !hatHidesHair && config.hairStyle === 'red-nose-reindeer') {
    const redNoseGroup = new THREE.Group();
    const noseSurfacePos = evalHeadSurface(Math.PI * 0.588, 0, headRadius, 0.010, 0);
    redNoseGroup.position.set(noseSurfacePos.x, headCenterY + noseSurfacePos.y, noseSurfacePos.z);

    const redNoseMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: '#E81726',
        emissive: '#B80C18',
        emissiveIntensity: 0.42,
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      })
    );
    const noseSphere = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.025, 16, 14)),
      redNoseMat
    );
    noseSphere.scale.set(1.12, 0.96, 0.92);
    noseSphere.castShadow = castShadows;
    redNoseGroup.add(noseSphere);

    const catchlightMat = trackMat(
      new THREE.MeshBasicMaterial({ color: '#FFF5F5' })
    );
    const catchlight = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.006, 8, 6)),
      catchlightMat
    );
    catchlight.position.set(-0.009, 0.010, 0.021);
    redNoseGroup.add(catchlight);

    headPivot.add(redNoseGroup);
  }

  // ---------------- OPTIONAL HATS (Noel beanie, Spider cap, Luffy straw hat, Chopper hat) ----------------
  let hatGroup: THREE.Group | null = null;
  if (activeHat === 'noel-beanie') {
    hatGroup = buildNoelBeanieHat(maxAnisotropy, castShadows, trackGeo, trackMat, trackTex);
    let hatLift = 0;
    let sx = 1;
    let sy = 1;
    let sz = 1;
    if (config.hairStyle === 'afro') {
      hatLift = 0.078;
      sx = 1.22;
      sy = 1.12;
      sz = 1.2;
    } else if (
      config.hairStyle === 'union-spiky' ||
      config.hairStyle === 'spiky-star' ||
      config.hairStyle === 'sasuke' ||
      config.hairStyle === 'spiky-cool' ||
      config.hairStyle === 'anime-messy' ||
      config.hairStyle === 'samurai-topknot'
    ) {
      hatLift = 0.026;
      sx = 1.04;
      sy = 1.04;
      sz = 1.04;
    } else if (config.hairStyle === 'curly-afro' || config.hairStyle === 'bowl-cut') {
      hatLift = 0.024;
      sx = 1.06;
      sy = 1.04;
      sz = 1.06;
    } else if (
      config.hairStyle === 'fluffy-wave' ||
      config.hairStyle === 'shaggy-anime' ||
      config.hairStyle === 'space-buns' ||
      config.hairStyle === 'fluffy-low-bob' ||
      config.hairStyle === 'high-pony-bangs'
    ) {
      hatLift = 0.016;
      sx = 1.03;
      sy = 1.02;
      sz = 1.03;
    }
    hatGroup.position.set(0, headCenterY + hatLift, -0.012);
    hatGroup.rotation.x = -0.18;
    hatGroup.scale.set(sx, sy, sz);
    hatGroup.visible = !isMascot;
    headPivot.add(hatGroup);
  } else if (activeHat === 'spider-cap') {
    hatGroup = buildSpiderCapHat(hairMat, maxAnisotropy, castShadows, trackGeo, trackMat, trackTex);
    hatGroup.position.set(0, headCenterY, 0);
    hatGroup.visible = !isMascot;
    headPivot.add(hatGroup);
  } else if (activeHat === 'chopper-hat') {
    hatGroup = buildChopperHat(hairMat, maxAnisotropy, castShadows, trackGeo, trackMat, trackTex);
    hatGroup.position.set(0, headCenterY, 0);
    hatGroup.visible = !isMascot;
    headPivot.add(hatGroup);
  } else if (activeHat === 'straw-hat') {
    hatGroup = buildStrawHat(maxAnisotropy, castShadows, trackGeo, trackMat, trackTex);
    let hatLift = 0.0;
    let sc = 1.0;
    if (config.hairStyle === 'afro') {
      hatLift = 0.068;
      sc = 1.18;
    } else if (
      config.hairStyle === 'union-spiky' ||
      config.hairStyle === 'spiky-star' ||
      config.hairStyle === 'sasuke' ||
      config.hairStyle === 'spiky-cool' ||
      config.hairStyle === 'anime-messy' ||
      config.hairStyle === 'curly-afro' ||
      config.hairStyle === 'samurai-topknot'
    ) {
      hatLift = 0.028;
      sc = 1.06;
    } else {
      hatLift = 0.016;
      sc = 1.03;
    }
    hatGroup.position.set(0, headCenterY + hatLift, -0.014);
    hatGroup.rotation.x = -0.12;
    hatGroup.scale.setScalar(sc);
    hatGroup.visible = !isMascot;
    headPivot.add(hatGroup);
  }

  // ---------------- MASCOT CÚN YẾM HEADGEAR (FULL HOOD KEEPING ONLY FACIAL EXPRESSION) ----------------
  let mascotHoodGroup: THREE.Group | null = null;
  if (isPuppyMascot) {
    mascotHoodGroup = new THREE.Group();
    mascotHoodGroup.position.set(0, headCenterY, 0);

    const hoodTex = trackTex(createMascotPuppyHoodTopTexture(maxAnisotropy));
    const hoodMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: hoodTex,
        roughness: 0.84,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    );
    const hoodGeo = trackGeo(createPuppyMascotHoodGeometry(headRadius));
    const hoodMesh = new THREE.Mesh(hoodGeo, hoodMat);
    hoodMesh.castShadow = castShadows;
    hoodMesh.receiveShadow = castShadows;
    mascotHoodGroup.add(hoodMesh);

    // Floppy dark-brown puppy ears on both sides of hood
    const brownEarMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#96511A', roughness: 0.82 })
    );
    const floppyEarGeo = trackGeo(createRoundedSquareExtrude(0.056, 0.105, 0.165, 0.024, 0.010));
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(floppyEarGeo, brownEarMat);
      ear.position.set(side * 0.218, 0.045, -0.008);
      ear.rotation.z = side * 0.22;
      ear.rotation.x = 0.08;
      ear.castShadow = castShadows;
      mascotHoodGroup.add(ear);
    }

    headPivot.add(mascotHoodGroup);
  } else if (isBearMascot) {
    // Mascot Gấu Trắng Hồng: creamy-white plush hood, round pink-lined ears, tiny dark dot eyes & nose
    mascotHoodGroup = new THREE.Group();
    mascotHoodGroup.position.set(0, headCenterY, 0);

    const bearHoodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: '#F3F1F8',
        roughness: 0.90,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    );
    const hoodMesh = new THREE.Mesh(
      trackGeo(createPuppyMascotHoodGeometry(headRadius, true)),
      bearHoodMat
    );
    hoodMesh.castShadow = castShadows;
    hoodMesh.receiveShadow = castShadows;
    mascotHoodGroup.add(hoodMesh);

    const innerEarMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#F0B6C8', roughness: 0.88 })
    );
    const earOuterGeo = trackGeo(new THREE.SphereGeometry(0.092, 16, 14));
    const earInnerGeo = trackGeo(new THREE.SphereGeometry(0.060, 14, 12));
    for (const side of [-1, 1] as const) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.172, 0.216, 0.008);
      earPivot.rotation.z = -side * 0.20;
      const outer = new THREE.Mesh(earOuterGeo, bearHoodMat);
      outer.scale.set(1.04, 1.0, 0.56);
      outer.castShadow = castShadows;
      const inner = new THREE.Mesh(earInnerGeo, innerEarMat);
      inner.scale.set(1.0, 0.96, 0.28);
      inner.position.set(0, -0.004, 0.038);
      earPivot.add(outer, inner);
      mascotHoodGroup.add(earPivot);
    }

    // Crisp tiny dark dot eyes, cute triangle-oval bear nose & soft blush patches on front forehead
    const darkStitchMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#221E26', roughness: 0.48 })
    );
    const eyeGeo = trackGeo(new THREE.SphereGeometry(0.013, 10, 8));
    for (const side of [-1, 1] as const) {
      const eyePos = evalHeadSurface(0.70, side * 0.52, headRadius, 0.052, 0.008);
      const eye = new THREE.Mesh(eyeGeo, darkStitchMat);
      eye.scale.set(1.0, 1.0, 0.65);
      eye.position.copy(eyePos);
      mascotHoodGroup.add(eye);

      const blushPos = evalHeadSurface(0.92, side * 0.84, headRadius, 0.044, 0.004);
      const blush = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.024, 10, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#E8CDD6', roughness: 0.92 }))
      );
      blush.scale.set(1.0, 0.72, 0.24);
      blush.position.copy(blushPos);
      blush.lookAt(blushPos.clone().multiplyScalar(2));
      mascotHoodGroup.add(blush);
    }
    const nosePos = evalHeadSurface(0.80, 0, headRadius, 0.050, 0.006);
    const nose = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.020, 12, 10)), darkStitchMat);
    nose.scale.set(1.24, 0.84, 0.65);
    nose.position.copy(nosePos);
    mascotHoodGroup.add(nose);

    const stitch = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.0045, 0.0045, 0.036, 8)),
      darkStitchMat
    );
    stitch.position.copy(evalHeadSurface(0.89, 0, headRadius, 0.044, 0.004));
    stitch.rotation.x = 0.52;
    mascotHoodGroup.add(stitch);

    headPivot.add(mascotHoodGroup);
  } else if (isFrogMascot) {
    // Mascot Ếch Xanh: cheerful leaf-green plush hood, big raised frog eyes on top & tiny nostrils
    mascotHoodGroup = new THREE.Group();
    mascotHoodGroup.position.set(0, headCenterY, 0);

    const frogHoodMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: frogGreenHex,
        roughness: 0.88,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    );
    const hoodMesh = new THREE.Mesh(
      trackGeo(createPuppyMascotHoodGeometry(headRadius, true)),
      frogHoodMat
    );
    hoodMesh.castShadow = castShadows;
    hoodMesh.receiveShadow = castShadows;
    mascotHoodGroup.add(hoodMesh);

    const scleraMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#FAFDF8', roughness: 0.42 })
    );
    const pupilMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1B1F20', roughness: 0.28 })
    );
    const domeGeo = trackGeo(new THREE.SphereGeometry(0.086, 16, 14));
    const scleraGeo = trackGeo(new THREE.SphereGeometry(0.062, 14, 12));
    const pupilGeo = trackGeo(new THREE.SphereGeometry(0.026, 12, 10));
    const glintGeo = trackGeo(new THREE.SphereGeometry(0.009, 8, 8));
    for (const side of [-1, 1] as const) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(side * 0.152, 0.216, 0.036);
      eyeGroup.rotation.z = -side * 0.16;

      const dome = new THREE.Mesh(domeGeo, frogHoodMat);
      dome.scale.set(1.06, 0.96, 0.88);
      dome.castShadow = castShadows;

      const sclera = new THREE.Mesh(scleraGeo, scleraMat);
      sclera.scale.set(1.06, 0.86, 0.36);
      sclera.position.set(0, -0.002, 0.056);

      const pupil = new THREE.Mesh(pupilGeo, pupilMat);
      pupil.scale.set(0.95, 1.05, 0.50);
      pupil.position.set(-side * 0.008, -0.002, 0.072);

      const glint = new THREE.Mesh(glintGeo, scleraMat);
      glint.position.set(-side * 0.014, 0.008, 0.080);

      eyeGroup.add(dome, sclera, pupil, glint);
      mascotHoodGroup.add(eyeGroup);

      // Cute tiny dark-green nostril dot on front forehead
      const nPos = evalHeadSurface(0.79, side * 0.26, headRadius, 0.050, 0.006);
      const nostril = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.011, 8, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#295C12', roughness: 0.65 }))
      );
      nostril.scale.set(1.0, 1.0, 0.55);
      nostril.position.copy(nPos);
      mascotHoodGroup.add(nostril);

      // Subtle warm peach cheek patch on side of frog hood
      const cPos = evalHeadSurface(0.92, side * 0.86, headRadius, 0.044, 0.004);
      const cheek = new THREE.Mesh(
        trackGeo(new THREE.SphereGeometry(0.024, 10, 8)),
        trackMat(new THREE.MeshStandardMaterial({ color: '#D88F7A', roughness: 0.90 }))
      );
      cheek.scale.set(0.82, 1.15, 0.24);
      cheek.position.copy(cPos);
      cheek.lookAt(cPos.clone().multiplyScalar(2));
      mascotHoodGroup.add(cheek);
    }

    headPivot.add(mascotHoodGroup);
  }

  const pigtailLeft = isMascot ? undefined : hairHandle.pigtailLeft;
  const pigtailRight = isMascot ? undefined : hairHandle.pigtailRight;

  const setBlinking = (blinking: boolean) => {
    const target = blinking ? blinkTex : openTex;
    if (headMat.map !== target) {
      headMat.map = target;
      headMat.needsUpdate = true;
    }
  };

  let currentBathing = false;
  let currentSleeping = false;
  const syncRigVisibility = () => {
    normalClothesTorsoGroup.visible = !currentBathing;
    bathTowelTorsoGroup.visible = currentBathing;
    leftLegPivot.visible = !currentSleeping;
    rightLegPivot.visible = !currentSleeping;
    if (lowerHipMesh) {
      lowerHipMesh.visible = !currentSleeping && !currentBathing;
    }
    for (const g of normalLegGroups) g.visible = !currentBathing;
    for (const g of bathLegGroups) g.visible = currentBathing;
    for (const g of normalArmGroups) g.visible = !currentBathing;
    for (const g of bareArmGroups) g.visible = currentBathing;
    if (isOnesieMascot) {
      const m = currentBathing ? skinMat : topSolidMat;
      neck.material = m;
      for (const hm of handSkinMeshes) hm.material = m;
    }
    if (isMascot) {
      if (mascotHoodGroup) mascotHoodGroup.visible = !currentBathing;
      hairHandle.group.visible = currentBathing;
      humanEarsGroup.visible = currentBathing;
    } else if (hatHidesHair) {
      hairHandle.group.visible = currentBathing && !hideHair;
    }
    if (hatGroup) {
      hatGroup.visible = !isMascot && !currentBathing && !currentSleeping;
    }
    if (rightHandPropGroup) {
      rightHandPropGroup.visible = !currentBathing && !currentSleeping;
    }
  };

  const setBathing = (bathing: boolean) => {
    if (currentBathing === bathing) return;
    currentBathing = bathing;
    syncRigVisibility();
  };

  const setSleeping = (sleeping: boolean) => {
    if (currentSleeping === sleeping) return;
    currentSleeping = sleeping;
    syncRigVisibility();
  };

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return {
    group: root,
    hipPivot,
    headPivot,
    leftArmPivot,
    rightArmPivot,
    leftLegPivot,
    rightLegPivot,
    pigtailLeft,
    pigtailRight,
    hasHandItem: rightHandPropGroup !== null,
    setBlinking,
    setBathing,
    setSleeping,
    dispose,
  };
}
