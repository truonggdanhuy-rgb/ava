import * as THREE from 'three';
import { MySimConfig } from '../types/mysims';
import { buildMySimHair, evalHeadSurface } from './mysimsHair';
import {
  createFleeceCuffTexture,
  createMascotDenimBibTexture,
  createMascotOnesieTorsoTexture,
  createMascotPuppyHoodTopTexture,
  createMySimHairTexture,
  createMySimHeadTextures,
  createMySimPlaidSkirtTexture,
  createMySimShoeLaceTexture,
  createMySimSweaterTexture,
  createNoelBeanieTexture,
  createSmoothDressSkirtTexture,
  createStripedSleeveTexture,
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
  setBlinking: (blinking: boolean) => void;
  setBathing: (bathing: boolean) => void;
  setSleeping: (sleeping: boolean) => void;
  dispose: () => void;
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

function createPleatedSkirtGeometry(
  height: number,
  topR: number,
  botR: number
): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(topR, botR, height, 48, 4, false);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    const r = Math.hypot(x, z);
    if (r > 0.01) {
      const ang = Math.atan2(z, x);
      const t = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1);
      const pleat = Math.sin(ang * 14) * 0.010 * (0.35 + 0.65 * t);
      const scale = (r + pleat) / r;
      x = x * scale * 1.12;
      z = z * scale * 0.88;
      pos.setXYZ(i, x, y, z);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createSmoothDressSkirtGeometry(
  height: number,
  topR: number,
  botR: number
): THREE.CylinderGeometry {
  const geo = new THREE.CylinderGeometry(topR, botR, height, 40, 6, false);
  geo.rotateY(Math.PI); // Align u=0.5 with exact front +Z
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.01) {
      const ang = Math.atan2(z, x);
      const t = THREE.MathUtils.clamp((height * 0.5 - y) / height, 0, 1);
      const softWave = Math.sin(ang * 8) * 0.004 * t;
      const bell = 1 + 0.04 * Math.sin(t * Math.PI);
      const scale = ((r + softWave) / r) * bell;
      pos.setXYZ(i, x * scale * 1.14, y, z * scale * 0.90);
    }
  }
  geo.computeVertexNormals();
  return geo;
}

function createRibbonBladeGeometry(w: number, h: number, depth: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-w * 0.5, 0);
  shape.lineTo(w * 0.5, 0);
  shape.lineTo(w * 0.22, -h * 0.65);
  shape.lineTo(-w * 0.08, -h);
  shape.lineTo(-w * 0.36, -h * 0.55);
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 1,
  });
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
    g.position.set(0, -0.045, 0.055);
    g.rotation.x = 0.35;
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
    g.position.set(0, 0.02, 0.045);
    g.rotation.x = 0.72;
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
    g.position.set(0, -0.015, 0.045);
    g.rotation.x = Math.PI * 0.45;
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
    g.position.set(0, 0.02, 0.045);
    g.rotation.x = 0.65;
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
    g.position.set(0, 0.01, 0.042);
    g.rotation.x = 0.72;
  }
  return g;
}

export function buildMySim3D(
  config: MySimConfig,
  maxAnisotropy: number,
  castShadows: boolean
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
  const hairMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: hairTex,
      roughness: 0.86,
      metalness: 0.0,
      envMapIntensity: 0.22,
      emissive: new THREE.Color(config.hairColor),
      emissiveIntensity: 0.16,
      side:
        config.hairStyle === 'hime-cut' || config.hairStyle === 'sleek-long'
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

  const mascotKind = config.mascot || 'none';
  const isMascot = mascotKind !== 'none';
  const isPuppyMascot = mascotKind === 'puppy-overalls';
  const isBearMascot = mascotKind === 'polar-bear';
  const isFrogMascot = mascotKind === 'green-frog';
  const isOnesieMascot = isBearMascot || isFrogMascot;

  const isStripedPolo = !isMascot && config.outfit === 'striped-polo';
  const isFairyDress = !isMascot && config.outfit === 'fairy-dress';
  const isStarTee = !isMascot && config.outfit === 'star-tee';
  const isMaidApron = !isMascot && config.outfit === 'maid-apron';

  const bearPinkHex = '#F3D5DD';
  const frogGreenHex = '#62B82E';

  const topTex = trackTex(
    isPuppyMascot
      ? createMascotDenimBibTexture(maxAnisotropy)
      : isBearMascot
      ? createMascotOnesieTorsoTexture(bearPinkHex, '#FCF8FA', maxAnisotropy)
      : isFrogMascot
      ? createMascotOnesieTorsoTexture(frogGreenHex, '#C9E96B', maxAnisotropy)
      : createMySimSweaterTexture(config.outfit, config.topColor, maxAnisotropy)
  );
  const topTexMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: topTex,
      roughness: isOnesieMascot ? 0.90 : 0.86,
      metalness: 0.0,
      envMapIntensity: 0.28,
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
        : config.topColor,
      roughness: isOnesieMascot ? 0.90 : 0.86,
      metalness: 0.0,
      envMapIntensity: 0.28,
    })
  );

  const whiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ECEFF2',
      roughness: 0.70,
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

  const skirtTex = trackTex(
    isFairyDress
      ? createSmoothDressSkirtTexture('fairy-dress', config.bottomColor, maxAnisotropy)
      : isMaidApron
      ? createSmoothDressSkirtTexture('maid-apron', config.bottomColor, maxAnisotropy)
      : createMySimPlaidSkirtTexture(config.bottomColor, maxAnisotropy)
  );
  const skirtMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: skirtTex,
      roughness: 0.78,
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
    : config.bottomColor;
  const effectiveShoeColor = isPuppyMascot
    ? '#25282D'
    : isBearMascot
    ? bearPinkHex
    : isFrogMascot
    ? frogGreenHex
    : config.shoeColor;

  const pantsMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: effectiveBottomColor,
      roughness: isOnesieMascot ? 0.90 : 0.76,
      metalness: 0.0,
    })
  );

  const shoeUpperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: effectiveShoeColor,
      roughness: isOnesieMascot ? 0.88 : 0.56,
      metalness: isOnesieMascot ? 0.0 : 0.04,
    })
  );
  const shoeShadeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(effectiveShoeColor).multiplyScalar(0.72),
      roughness: 0.58,
      metalness: 0.04,
    })
  );
  const shoeLaceTex = trackTex(createMySimShoeLaceTexture(effectiveShoeColor, maxAnisotropy));
  const shoeLaceMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: shoeLaceTex,
      roughness: 0.58,
      metalness: 0.0,
    })
  );
  const soleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#E5EAEE',
      roughness: 0.68,
      metalness: 0.0,
    })
  );

  // ---------------- ICONIC MYSIMS LEGS, SEAMLESS TROUSERS & ROUNDED SNEAKERS ----------------
  const isSkirtOutfit =
    !isMascot &&
    (config.outfit === 'preppy-bow' || isFairyDress || isMaidApron);
  const isShortsOutfit = !isMascot && config.outfit === 'skater-shorts';
  const isStreetJacket = !isMascot && config.outfit === 'street-jacket';
  const isSportyTee = !isMascot && config.outfit === 'sporty-tee';
  const isUnionJack = !isMascot && config.outfit === 'union-jack';
  const hipHeight = 0.34;

  const upperLegGeo = trackGeo(createRoundedSquareExtrude(0.104, 0.106, 0.135, 0.030, 0.007));
  const sockColGeo = trackGeo(createRoundedSquareExtrude(0.110, 0.112, 0.145, 0.032, 0.007));
  const sockRimGeo = trackGeo(createRoundedSquareExtrude(0.118, 0.120, 0.018, 0.034, 0.005));
  const fullTrouserGeo = trackGeo(createRoundedSquareExtrude(0.114, 0.116, 0.256, 0.034, 0.007));
  const trouserCuffGeo = trackGeo(createRoundedSquareExtrude(0.120, 0.122, 0.024, 0.034, 0.005));

  const creamTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F3EFE4',
      roughness: 0.76,
      metalness: 0.0,
    })
  );
  const darkCuffMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#2F3644',
      roughness: 0.78,
      metalness: 0.0,
    })
  );

  // Chubby, blunt-toe MySims sneaker / loafer geometry (zero pointy tips, zero square sole pads!)
  const createSculptedShoeGeometry = (w: number, len: number, h: number): THREE.SphereGeometry => {
    const geo = new THREE.SphereGeometry(1, 24, 16);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const ox = pos.getX(i);
      const oy = pos.getY(i);
      const oz = pos.getZ(i);

      // Plump rounded sneaker toe (widens slightly across toe box, rounds smoothly at tip)
      const widthScale =
        oz >= 0
          ? 1.0 + 0.08 * Math.sin(oz * Math.PI * 0.75) - 0.10 * oz * oz
          : THREE.MathUtils.lerp(1.0, 0.86, -oz);
      const x = ox * (w * 0.5) * widthScale;

      // Blunt rounded toe length
      const z = oz * (len * 0.5) + 0.014;

      // Soft beveled bottom edge (y >= 0) & plump rounded toe dome
      let y: number;
      if (oy < 0) {
        const bevel = Math.sqrt(Math.max(0, 1 - oy * oy * 0.62));
        const flatBottom = THREE.MathUtils.lerp(0.0, 0.016, 1 - Math.abs(oy));
        y = flatBottom * bevel;
      } else {
        const toeCurve =
          oz >= 0
            ? THREE.MathUtils.lerp(1.0, 0.72, Math.pow(oz, 1.35))
            : THREE.MathUtils.lerp(1.0, 0.90, -oz);
        y = 0.014 + oy * (h - 0.014) * toeCurve;
      }

      pos.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    return geo;
  };

  const shoeUpperGeo = trackGeo(createSculptedShoeGeometry(0.128, 0.188, 0.084));
  const shoeToeCapGeo = trackGeo(new THREE.SphereGeometry(0.050, 14, 10));
  const shoeStrapGeo = trackGeo(new THREE.TorusGeometry(0.052, 0.008, 8, 18, Math.PI));
  const shoeCollarGeo = trackGeo(new THREE.TorusGeometry(0.044, 0.010, 8, 18));
  const shoeTongueGeo = trackGeo(new THREE.SphereGeometry(0.036, 12, 10));

  const bareLegGeo = trackGeo(createRoundedSquareExtrude(0.100, 0.102, 0.278, 0.030, 0.007));
  const bareFootGeo = trackGeo(createSculptedShoeGeometry(0.110, 0.166, 0.056));
  const normalLegGroups: THREE.Group[] = [];
  const bathLegGroups: THREE.Group[] = [];

  const createMySimLeg = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.084, hipHeight, 0);

    const normalLegGroup = new THREE.Group();
    normalLegGroups.push(normalLegGroup);
    pivot.add(normalLegGroup);

    if (isSkirtOutfit || isShortsOutfit) {
      // Upper thigh (bare skin)
      const upperLeg = new THREE.Mesh(upperLegGeo, skinMat);
      upperLeg.position.y = -0.068;
      upperLeg.castShadow = castShadows;
      normalLegGroup.add(upperLeg);

      if (isShortsOutfit) {
        const shortCol = new THREE.Mesh(
          trackGeo(createRoundedSquareExtrude(0.116, 0.118, 0.095, 0.032, 0.007)),
          pantsMat
        );
        shortCol.position.y = -0.048;
        shortCol.castShadow = castShadows;
        normalLegGroup.add(shortCol);
      }

      // Crisp white MySims socks (with crisp light-grey horizontal stripes on maid-apron)
      const sock = new THREE.Mesh(sockColGeo, whiteMat);
      sock.position.y = -0.175;
      sock.castShadow = castShadows;
      normalLegGroup.add(sock);

      if (isMaidApron) {
        const stripeMat = trackMat(
          new THREE.MeshStandardMaterial({ color: '#AEB5BF', roughness: 0.78 })
        );
        const stripeGeo = trackGeo(createRoundedSquareExtrude(0.122, 0.124, 0.015, 0.032, 0.003));
        for (const sy of [-0.132, -0.162, -0.192, -0.222]) {
          const band = new THREE.Mesh(stripeGeo, stripeMat);
          band.position.y = sy;
          normalLegGroup.add(band);
        }
      }

      const sockRim = new THREE.Mesh(sockRimGeo, whiteMat);
      sockRim.position.y = -0.106;
      normalLegGroup.add(sockRim);
    } else {
      // Single seamless trouser leg (zero hip seam, zero mid-shin step!)
      const trouser = new THREE.Mesh(fullTrouserGeo, pantsMat);
      trouser.position.y = -0.148;
      trouser.castShadow = castShadows;
      trouser.receiveShadow = castShadows;
      normalLegGroup.add(trouser);

      // Jogger ankle cuff on street-jacket
      if (isStreetJacket) {
        const ankleCuff = new THREE.Mesh(trouserCuffGeo, darkCuffMat);
        ankleCuff.position.y = -0.264;
        normalLegGroup.add(ankleCuff);
      }

      // Double cream vertical outer stripes on Union Jack mod trousers
      if (isUnionJack) {
        const stripeGeo = trackGeo(new THREE.BoxGeometry(0.011, 0.244, 0.012));
        for (const zOff of [-0.014, 0.014]) {
          const stripe = new THREE.Mesh(stripeGeo, creamTrimMat);
          stripe.position.set(side * 0.058, -0.148, zOff);
          normalLegGroup.add(stripe);
        }
      }

      // Light denim seam & stitching highlight down outer side of Mascot overalls legs
      if (isPuppyMascot) {
        const seamMat = trackMat(
          new THREE.MeshStandardMaterial({ color: '#6994BC', roughness: 0.8 })
        );
        const seamGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.244, 0.014));
        const seam = new THREE.Mesh(seamGeo, seamMat);
        seam.position.set(side * 0.058, -0.148, 0.0);
        normalLegGroup.add(seam);
      }
    }

    // Chunky Rounded MySims Sneakers / Mary-Jane Loafers (zero pointy toes, zero square sole pads!)
    const shoe = new THREE.Group();
    shoe.position.set(0, -hipHeight, 0.022);
    shoe.rotation.y = side * 0.06;

    const shoeBody = new THREE.Mesh(shoeUpperGeo, shoeUpperMat);
    shoeBody.castShadow = castShadows;
    shoeBody.receiveShadow = castShadows;
    shoe.add(shoeBody);

    if (isSkirtOutfit) {
      // Neat rounded collar + clean Mary-Jane strap (zero clipping!)
      const collar = new THREE.Mesh(shoeCollarGeo, shoeShadeMat);
      collar.rotation.x = Math.PI / 2;
      collar.scale.set(0.98, 1.12, 0.78);
      collar.position.set(0, 0.074, -0.012);
      shoe.add(collar);

      const strap = new THREE.Mesh(shoeStrapGeo, shoeShadeMat);
      strap.position.set(0, 0.056, 0.022);
      strap.rotation.x = 0.24;
      strap.scale.set(1.06, 0.86, 1.0);
      shoe.add(strap);
    } else if (isUnionJack) {
      // Clean brown mod leather shoes with crisp heel collar
      const collar = new THREE.Mesh(shoeCollarGeo, shoeShadeMat);
      collar.rotation.x = Math.PI / 2;
      collar.scale.set(0.96, 1.10, 0.74);
      collar.position.set(0, 0.072, -0.014);
      shoe.add(collar);
    } else if (isPuppyMascot) {
      // Black chunky sneakers with thick white flat sole & double white outer side stripes!
      const whiteSoleRim = new THREE.Mesh(
        trackGeo(createRoundedSquareExtrude(0.132, 0.192, 0.018, 0.048, 0.004)),
        soleMat
      );
      whiteSoleRim.position.set(0, 0.009, 0.014);
      shoe.add(whiteSoleRim);

      const tongue = new THREE.Mesh(shoeTongueGeo, shoeLaceMat);
      tongue.scale.set(0.88, 0.44, 1.04);
      tongue.position.set(0, 0.072, 0.020);
      tongue.rotation.x = 0.22;
      shoe.add(tongue);

      const sideStripeGeo = trackGeo(new THREE.BoxGeometry(0.008, 0.034, 0.012));
      for (const zOff of [-0.014, 0.010]) {
        const s = new THREE.Mesh(sideStripeGeo, soleMat);
        s.position.set(side * 0.062, 0.036, zOff);
        s.rotation.x = 0.24;
        shoe.add(s);
      }
    } else if (isOnesieMascot) {
      // Chunky plush bear/frog paw feet with 2 crisp vertical toe-crease lines on the front
      const creaseMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: isBearMascot ? '#C59CA8' : '#387614',
          roughness: 0.88,
        })
      );
      const creaseGeo = trackGeo(new THREE.BoxGeometry(0.010, 0.046, 0.016));
      for (const tx of [-0.022, 0.022]) {
        const crease = new THREE.Mesh(creaseGeo, creaseMat);
        crease.position.set(tx, 0.030, 0.098);
        crease.rotation.x = -0.24;
        shoe.add(crease);
      }
    } else if (isStripedPolo) {
      // Chunky tan work boots with darker sole edge & neat horizontal strap line
      const bootSole = new THREE.Mesh(
        trackGeo(createRoundedSquareExtrude(0.132, 0.192, 0.020, 0.048, 0.004)),
        shoeShadeMat
      );
      bootSole.position.set(0, 0.010, 0.014);
      shoe.add(bootSole);

      const bootCollar = new THREE.Mesh(shoeCollarGeo, shoeShadeMat);
      bootCollar.rotation.x = Math.PI / 2;
      bootCollar.scale.set(0.98, 1.12, 0.78);
      bootCollar.position.set(0, 0.072, -0.012);
      shoe.add(bootCollar);
    } else {
      // Classic rounded sneaker tongue/laces + cream rubber toe cap!
      const tongue = new THREE.Mesh(shoeTongueGeo, shoeLaceMat);
      tongue.scale.set(0.88, 0.44, 1.04);
      tongue.position.set(0, 0.072, 0.020);
      tongue.rotation.x = 0.22;
      shoe.add(tongue);

      const toeCap = new THREE.Mesh(shoeToeCapGeo, soleMat);
      toeCap.scale.set(1.12, 0.56, 0.78);
      toeCap.position.set(0, 0.028, 0.068);
      shoe.add(toeCap);
    }

    normalLegGroup.add(shoe);

    // Bath bare leg + bare rounded foot (visible ONLY while bathing/showering)
    const bathLegGroup = new THREE.Group();
    bathLegGroup.visible = false;
    bathLegGroups.push(bathLegGroup);
    const bareLeg = new THREE.Mesh(bareLegGeo, skinMat);
    bareLeg.position.y = -0.155;
    bareLeg.castShadow = castShadows;
    const bareFoot = new THREE.Mesh(bareFootGeo, skinMat);
    bareFoot.position.set(0, -hipHeight, 0.016);
    bareFoot.rotation.y = side * 0.06;
    bareFoot.castShadow = castShadows;
    bathLegGroup.add(bareLeg, bareFoot);
    pivot.add(bathLegGroup);

    return pivot;
  };

  const leftLegPivot = createMySimLeg(-1);
  const rightLegPivot = createMySimLeg(1);
  hipPivot.add(leftLegPivot, rightLegPivot);

  // ---------------- CHUNKY A-FRAME MYSIMS TORSO & PELVIS ----------------
  const normalClothesTorsoGroup = new THREE.Group();
  hipPivot.add(normalClothesTorsoGroup);

  const torsoHeight = 0.315;
  const torsoCenterY = hipHeight + 0.155;

  const torsoGeo = trackGeo(
    createMySimTorsoGeometry(torsoHeight, 0.152, 0.118, 0.116, 0.092)
  );
  const torsoMesh = new THREE.Mesh(torsoGeo, topTexMat);
  torsoMesh.position.y = torsoCenterY;
  torsoMesh.castShadow = castShadows;
  torsoMesh.receiveShadow = castShadows;
  normalClothesTorsoGroup.add(torsoMesh);

  let lowerHipMesh: THREE.Mesh | null = null;
  if (isSkirtOutfit) {
    const skirtGeo = trackGeo(
      isFairyDress || isMaidApron
        ? createSmoothDressSkirtGeometry(0.148, 0.142, 0.214)
        : createPleatedSkirtGeometry(0.120, 0.140, 0.205)
    );
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.y = hipHeight + (isFairyDress || isMaidApron ? 0.008 : 0.015);
    skirt.castShadow = castShadows;
    normalClothesTorsoGroup.add(skirt);
    lowerHipMesh = skirt;

    if (isMaidApron) {
      // Soft crisp white ruffled bottom hem ring
      const ruffle = new THREE.Mesh(
        trackGeo(new THREE.TorusGeometry(0.214, 0.011, 8, 28)),
        whiteMat
      );
      ruffle.rotation.x = Math.PI / 2;
      ruffle.scale.set(1.14, 0.90, 1.0);
      ruffle.position.set(0, hipHeight - 0.064, 0);
      normalClothesTorsoGroup.add(ruffle);
    }
  } else {
    // Pelvis strictly wider & deeper than thighs (0.284 x 0.146) so ZERO Z-fighting at hips!
    const pelvis = new THREE.Mesh(
      trackGeo(
        createRoundedSquareExtrude(
          isOnesieMascot ? 0.292 : 0.284,
          isOnesieMascot ? 0.156 : 0.146,
          0.088,
          0.042,
          0.008
        )
      ),
      pantsMat
    );
    pelvis.position.y = hipHeight + 0.012;
    pelvis.castShadow = castShadows;
    pelvis.receiveShadow = castShadows;
    normalClothesTorsoGroup.add(pelvis);
    lowerHipMesh = pelvis;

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

  // ---------------- COLLAR & OUTFIT-SPECIFIC 3D ACCENTS ----------------
  const shoulderTopY = torsoCenterY + torsoHeight * 0.48;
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
  } else if (config.outfit === 'preppy-bow') {
    const collarGeo = trackGeo(createRoundedSquareExtrude(0.052, 0.046, 0.012, 0.006, 0.003));
    for (const side of [-1, 1]) {
      const collar = new THREE.Mesh(collarGeo, whiteMat);
      collar.position.set(side * 0.036, shoulderTopY - 0.008, 0.056);
      collar.rotation.set(0.45, side * 0.28, -side * 0.40);
      normalClothesTorsoGroup.add(collar);
    }

    // 3D Pink Ribbon Bow ONLY on preppy-bow!
    const bowGroup = new THREE.Group();
    bowGroup.position.set(0, shoulderTopY - 0.052, 0.108);
    bowGroup.rotation.x = -0.14;

    const knot = new THREE.Mesh(
      trackGeo(createRoundedSquareExtrude(0.034, 0.028, 0.032, 0.008, 0.004)),
      bowMat
    );
    bowGroup.add(knot);

    const loopGeo = trackGeo(createRibbonBladeGeometry(0.048, 0.055, 0.018));
    for (const side of [-1, 1]) {
      const loop = new THREE.Mesh(loopGeo, bowMat);
      loop.position.set(side * 0.008, 0.005, 0);
      loop.rotation.z = side * 1.25;
      loop.castShadow = castShadows;
      bowGroup.add(loop);

      const tail = new THREE.Mesh(
        trackGeo(createRibbonBladeGeometry(0.032, 0.068, 0.014)),
        bowMat
      );
      tail.position.set(side * 0.016, -0.010, -0.004);
      tail.rotation.z = side * 0.26;
      tail.castShadow = castShadows;
      bowGroup.add(tail);
    }

    normalClothesTorsoGroup.add(bowGroup);
  } else if (config.outfit === 'cafe-vest') {
    // Clean unisex collared vest (NO girl ribbon bow!)
    const collarGeo = trackGeo(createRoundedSquareExtrude(0.048, 0.040, 0.012, 0.006, 0.003));
    for (const side of [-1, 1]) {
      const collar = new THREE.Mesh(collarGeo, whiteMat);
      collar.position.set(side * 0.034, shoulderTopY - 0.008, 0.054);
      collar.rotation.set(0.42, side * 0.25, -side * 0.36);
      normalClothesTorsoGroup.add(collar);
    }
  } else if (config.outfit === 'union-jack') {
    // Crisp white V-collar lapels + dark beaded mod necklace (Attachment 1)
    const lapelGeo = trackGeo(createRoundedSquareExtrude(0.038, 0.050, 0.012, 0.006, 0.003));
    for (const side of [-1, 1]) {
      const lapel = new THREE.Mesh(lapelGeo, creamTrimMat);
      lapel.position.set(side * 0.032, shoulderTopY - 0.010, 0.058);
      lapel.rotation.set(0.55, side * 0.25, -side * 0.42);
      normalClothesTorsoGroup.add(lapel);
    }
    const beadMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#26211F', roughness: 0.42, metalness: 0.15 })
    );
    const beadGeo = trackGeo(new THREE.SphereGeometry(0.0095, 8, 6));
    for (let i = -3; i <= 3; i++) {
      const ang = i * 0.32;
      const bead = new THREE.Mesh(beadGeo, beadMat);
      bead.position.set(
        Math.sin(ang) * 0.056,
        shoulderTopY + 0.006 - Math.cos(ang) * 0.012,
        Math.cos(ang) * 0.058
      );
      normalClothesTorsoGroup.add(bead);
    }
  } else if (config.outfit === 'hoodie-jeans') {
    const hoodCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.082, 0.028, 12, 24)),
      topSolidMat
    );
    hoodCollar.rotation.x = Math.PI / 2 + 0.22;
    hoodCollar.position.set(0, shoulderTopY, -0.015);
    normalClothesTorsoGroup.add(hoodCollar);
  } else if (config.outfit === 'street-jacket') {
    // Sporty striped varsity bomber collar
    const bomberCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.072, 0.016, 10, 22)),
      darkCuffMat
    );
    bomberCollar.rotation.x = Math.PI / 2 + 0.08;
    bomberCollar.position.set(0, shoulderTopY - 0.002, 0.002);
    normalClothesTorsoGroup.add(bomberCollar);
  } else if (isStripedPolo) {
    // Crisp white folded polo shirt collar tabs
    const collarGeo = trackGeo(createRoundedSquareExtrude(0.056, 0.048, 0.014, 0.008, 0.003));
    for (const side of [-1, 1]) {
      const collar = new THREE.Mesh(collarGeo, whiteMat);
      collar.position.set(side * 0.038, shoulderTopY - 0.006, 0.052);
      collar.rotation.set(0.46, side * 0.26, -side * 0.38);
      normalClothesTorsoGroup.add(collar);
    }
    const backCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.068, 0.013, 8, 20, Math.PI * 1.2)),
      whiteMat
    );
    backCollar.rotation.set(Math.PI / 2 + 0.08, 0, Math.PI * 0.9);
    backCollar.position.set(0, shoulderTopY - 0.002, -0.004);
    normalClothesTorsoGroup.add(backCollar);
  } else if (isFairyDress) {
    // Soft cream waist belt + tiny cute pink flower buckle on front waist
    const belt = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.16, 0.014, 8, 28)),
      creamTrimMat
    );
    belt.rotation.x = Math.PI / 2;
    belt.scale.set(1.08, 0.9, 1.0);
    belt.position.set(0, hipHeight + 0.036, 0);
    normalClothesTorsoGroup.add(belt);

    const petalMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#F4A9BC', roughness: 0.65 })
    );
    const centerMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#F7DC72', roughness: 0.6 })
    );
    const flowerGroup = new THREE.Group();
    flowerGroup.position.set(0, hipHeight + 0.038, 0.15);
    const petalGeo = trackGeo(new THREE.SphereGeometry(0.016, 8, 8));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = new THREE.Mesh(petalGeo, petalMat);
      p.position.set(Math.cos(a) * 0.017, Math.sin(a) * 0.017, 0);
      p.scale.set(1.0, 1.0, 0.55);
      flowerGroup.add(p);
    }
    const ctr = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.012, 8, 8)), centerMat);
    ctr.position.z = 0.007;
    flowerGroup.add(ctr);
    normalClothesTorsoGroup.add(flowerGroup);
  } else if (isStarTee) {
    // Clean crew-neck collar + cute compact sky-blue/dark backpack on back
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
    // Crisp white Peter Pan collar tabs
    const collarGeo = trackGeo(new THREE.SphereGeometry(0.032, 12, 10));
    for (const side of [-1, 1]) {
      const tab = new THREE.Mesh(collarGeo, whiteMat);
      tab.scale.set(1.05, 0.28, 0.92);
      tab.position.set(side * 0.034, shoulderTopY - 0.002, 0.058);
      tab.rotation.set(0.32, side * 0.22, -side * 0.28);
      normalClothesTorsoGroup.add(tab);
    }
    const backTrim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.064, 0.011, 8, 20)),
      whiteMat
    );
    backTrim.rotation.x = Math.PI / 2 + 0.06;
    backTrim.position.set(0, shoulderTopY - 0.003, 0.004);
    normalClothesTorsoGroup.add(backTrim);
  } else {
    // Clean crew-neck ringer tee collar (skater-shorts / sporty-tee)
    const teeCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.068, 0.014, 10, 22)),
      whiteMat
    );
    teeCollar.rotation.x = Math.PI / 2 + 0.06;
    teeCollar.position.set(0, shoulderTopY - 0.004, 0.004);
    normalClothesTorsoGroup.add(teeCollar);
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
    : null;
  const sleeveMat = isStreetJacket
    ? creamTrimMat
    : stripedSleeveMat ?? topSolidMat;
  const normalArmGroups: THREE.Group[] = [];
  const bareArmGroups: THREE.Group[] = [];
  const handSkinMeshes: THREE.Mesh[] = [];
  const defaultHandMat = isOnesieMascot ? topSolidMat : skinMat;
  let rightHandPropGroup: THREE.Group | null = null;

  const createMySimArm = (side: -1 | 1): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.094, shoulderTopY - 0.044, 0.0);

    const normalArmGroup = new THREE.Group();
    normalArmGroups.push(normalArmGroup);
    pivot.add(normalArmGroup);

    const shoulderJoint = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.040, 14, 10)),
      sleeveMat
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
    } else if (isStarTee) {
      // Short sporty tee sleeve + bare forearm + bright yellow/orange wrist bracelet
      const shortLen = armLen * 0.44;
      const shortSleeve = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.042, 0.052, shortLen, 16)),
        topSolidMat
      );
      shortSleeve.position.y = -shortLen * 0.5;
      shortSleeve.castShadow = castShadows;
      normalArmGroup.add(shortSleeve);

      const foreLen = armLen * 0.60;
      const bareForearm = new THREE.Mesh(
        trackGeo(new THREE.CylinderGeometry(0.036, 0.040, foreLen, 14)),
        skinMat
      );
      bareForearm.position.y = -shortLen * 0.88 - foreLen * 0.5;
      bareForearm.castShadow = castShadows;
      normalArmGroup.add(bareForearm);

      if (side === -1) {
        const band = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.020, 14)),
          trackMat(new THREE.MeshStandardMaterial({ color: '#F29D4B', roughness: 0.58 }))
        );
        band.position.y = -armLen + 0.026;
        normalArmGroup.add(band);
      }
    } else {
      const sleeve = new THREE.Mesh(sleeveGeo, sleeveMat);
      sleeve.position.y = -armLen * 0.5;
      sleeve.castShadow = castShadows;
      normalArmGroup.add(sleeve);

      if (!isOnesieMascot) {
        const cuff = new THREE.Mesh(
          wristCuffGeo,
          isStreetJacket
            ? darkCuffMat
            : config.outfit === 'preppy-bow' || isSportyTee || isStripedPolo
            ? whiteMat
            : topSolidMat
        );
        cuff.rotation.x = Math.PI / 2;
        cuff.position.y = -armLen + 0.008;
        normalArmGroup.add(cuff);
      }

      if (!isMascot && config.outfit === 'preppy-bow' && side === -1) {
        const bracelet = new THREE.Mesh(
          trackGeo(new THREE.TorusGeometry(0.055, 0.009, 8, 16)),
          hairTieMat
        );
        bracelet.rotation.x = Math.PI / 2;
        bracelet.position.y = -armLen + 0.022;
        normalArmGroup.add(bracelet);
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
        prop.visible = !isMascot;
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

  // ---------------- UNIFIED SCULPTED MYSIMS HAIR ----------------
  const hairHandle = buildMySimHair(
    config.hairStyle,
    headRadius,
    hairMat,
    hairTieMat,
    castShadows,
    trackGeo,
    trackMat
  );
  hairHandle.group.position.set(0, headCenterY, 0);
  hairHandle.group.visible = !isMascot;
  headPivot.add(hairHandle.group);

  // ---------------- OPTIONAL NOEL KNIT BEANIE HAT ----------------
  let hatGroup: THREE.Group | null = null;
  if ((config.hat || 'none') === 'noel-beanie') {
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

    // Peeking dark-blue spiky bangs inside top forehead rim of the puppy hood
    const blueBangsMat = trackMat(
      new THREE.MeshStandardMaterial({ color: '#1F248C', roughness: 0.78 })
    );
    const bangShape = new THREE.Shape();
    bangShape.moveTo(-0.155, 0.06);
    bangShape.lineTo(0.155, 0.06);
    bangShape.lineTo(0.145, -0.02);
    bangShape.lineTo(0.082, 0.015);
    bangShape.lineTo(0.036, -0.048);
    bangShape.lineTo(-0.016, 0.008);
    bangShape.lineTo(-0.072, -0.040);
    bangShape.lineTo(-0.118, 0.004);
    bangShape.lineTo(-0.155, -0.025);
    bangShape.closePath();
    const bangsGeo = trackGeo(
      new THREE.ExtrudeGeometry(bangShape, {
        depth: 0.025,
        bevelEnabled: true,
        bevelSize: 0.004,
        bevelThickness: 0.004,
        bevelSegments: 1,
      })
    );
    const bangsMesh = new THREE.Mesh(bangsGeo, blueBangsMat);
    bangsMesh.position.set(0, 0.105, 0.165);
    bangsMesh.rotation.x = -0.18;
    mascotHoodGroup.add(bangsMesh);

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
    }
    if (hatGroup) {
      hatGroup.visible = !isMascot && !currentBathing && !currentSleeping;
    }
    if (rightHandPropGroup) {
      rightHandPropGroup.visible = !isMascot && !currentBathing && !currentSleeping;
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
    setBlinking,
    setBathing,
    setSleeping,
    dispose,
  };
}
