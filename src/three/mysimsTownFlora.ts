import * as THREE from 'three';

export interface TomodachiFloraHandle {
  group: THREE.Group;
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeSunflowerSeedTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(48, 48, 6, 48, 48, 48);
  grad.addColorStop(0, '#3C220E');
  grad.addColorStop(0.55, '#593418');
  grad.addColorStop(1, '#3D210B');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 96, 96);

  // Subtle Fibonacci seed spiral dots
  ctx.fillStyle = '#7C4B24';
  const golden = 2.3999632;
  for (let i = 1; i < 110; i++) {
    const r = Math.sqrt(i / 110) * 42;
    const a = i * golden;
    ctx.beginPath();
    ctx.arc(48 + Math.cos(a) * r, 48 + Math.sin(a) * r, 2.0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 12 sculpted golden sunflower petals arrayed around the seed disc */
function createSunflowerPetalRingGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const count = 12;
  const rInner = 0.088;
  const rMid = 0.165;
  const rTip = 0.242;
  const wMid = 0.032;

  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pa = -sa;
    const pb = ca;
    const layerZ = i % 2 === 0 ? 0.008 : -0.006;
    const base = positions.length / 3;

    const pts: Array<[number, number, number]> = [
      [ca * rInner + pa * 0.015, sa * rInner + pb * 0.015, layerZ],
      [ca * rInner - pa * 0.015, sa * rInner - pb * 0.015, layerZ],
      [ca * rMid + pa * wMid, sa * rMid + pb * wMid, layerZ + 0.008],
      [ca * rMid - pa * wMid, sa * rMid - pb * wMid, layerZ + 0.008],
      [ca * rTip, sa * rTip, layerZ - 0.014],
    ];
    for (const [vx, vy, vz] of pts) {
      positions.push(vx, vy, vz);
      normals.push(0, 0, 1);
    }
    indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3, base + 2, base + 4, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Crisp heart-shaped leaf for sunflowers */
function createHeartLeafGeometry(): THREE.BufferGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.08, 0.02, 0.11, 0.11, 0, 0.21);
  s.bezierCurveTo(-0.11, 0.11, -0.08, 0.02, 0, 0);
  const g = new THREE.ShapeGeometry(s, 6);
  g.rotateX(-Math.PI * 0.36);
  return g;
}

/** Graceful 6-petal curved white trumpet lily bell */
function createLilyTrumpetGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const petals = 6;
  for (let p = 0; p < petals; p++) {
    const a = (p / petals) * Math.PI * 2;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const pa = -sa;
    const pb = ca;
    const isOuter = p % 2 === 0;
    const flare = isOuter ? 0.115 : 0.098;
    const len = isOuter ? 0.175 : 0.165;
    const w = isOuter ? 0.036 : 0.032;
    const base = positions.length / 3;

    const pts: Array<[number, number, number]> = [
      [ca * 0.014, 0, sa * 0.014],
      [ca * 0.045 + pa * (w * 0.72), len * 0.42, sa * 0.045 + pb * (w * 0.72)],
      [ca * 0.045 - pa * (w * 0.72), len * 0.42, sa * 0.045 - pb * (w * 0.72)],
      [ca * (flare * 0.85) + pa * w, len * 0.78, sa * (flare * 0.85) + pb * w],
      [ca * (flare * 0.85) - pa * w, len * 0.78, sa * (flare * 0.85) - pb * w],
      [ca * (flare * 1.18), len * 0.94, sa * (flare * 1.18)],
    ];
    for (const [vx, vy, vz] of pts) {
      positions.push(vx, vy, vz);
      normals.push(ca * 0.65, 0.55, sa * 0.65);
    }
    indices.push(
      base, base + 1, base + 2,
      base + 1, base + 3, base + 2,
      base + 2, base + 3, base + 4,
      base + 3, base + 5, base + 4
    );
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Multi-whorl tapered lavender floret spike (far crisper than a plain cone!) */
function createLavenderSpikeGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.014, 0.01),
    new THREE.Vector2(0.042, 0.045),
    new THREE.Vector2(0.022, 0.075),
    new THREE.Vector2(0.044, 0.115),
    new THREE.Vector2(0.02, 0.15),
    new THREE.Vector2(0.038, 0.19),
    new THREE.Vector2(0.018, 0.225),
    new THREE.Vector2(0.028, 0.26),
    new THREE.Vector2(0.012, 0.29),
    new THREE.Vector2(0.0, 0.315),
  ];
  return new THREE.LatheGeometry(pts, 7);
}

/** Soft feathery tapered pampas plume (100% static!) */
function createPampasPlumeGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.026, 0.035),
    new THREE.Vector2(0.068, 0.105),
    new THREE.Vector2(0.048, 0.145),
    new THREE.Vector2(0.072, 0.2),
    new THREE.Vector2(0.046, 0.265),
    new THREE.Vector2(0.052, 0.31),
    new THREE.Vector2(0.024, 0.38),
    new THREE.Vector2(0.0, 0.44),
  ];
  return new THREE.LatheGeometry(pts, 8);
}

/** Sculpted flared blue ceramic pot for sidewalk cypress */
function createCypressPotGeometry(): THREE.BufferGeometry {
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.11, 0.0),
    new THREE.Vector2(0.14, 0.14),
    new THREE.Vector2(0.165, 0.255),
    new THREE.Vector2(0.18, 0.285),
    new THREE.Vector2(0.16, 0.3),
    new THREE.Vector2(0.135, 0.285),
    new THREE.Vector2(0.0, 0.285),
  ];
  return new THREE.LatheGeometry(pts, 12);
}

/**
 * Crisp, detailed, 100% STATIC Tomodachi Life neighborhood streetscape flora & cozy sidewalk props:
 * - Bụi cỏ (layered arching grass clumps)
 * - Hoa hướng dương (12-petal sculpted golden sunflowers with Fibonacci seed discs & heart leaves)
 * - Hoa loa kèn (6-petal curved flaring white trumpet lilies with golden stamens)
 * - Hoa lavender (multi-whorl violet-purple spikes above sage foliage)
 * - Bụi cỏ lau (feathery cream-ivory pampas plumes — completely static, zero CPU animation cost!)
 * - Sculpted cypress pots, cute rubber ducklings, leaf piles & stacked newspapers.
 */
export function buildTomodachiStreetFlora(
  enableShadows: boolean,
  lowEndMode: boolean
): TomodachiFloraHandle {
  const group = new THREE.Group();
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const texs: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const rnd = seededRandom(20261220);
  const dummy = new THREE.Object3D();
  const col = new THREE.Color();

  const sfSeedTex = makeSunflowerSeedTex();
  texs.push(sfSeedTex);

  const grassBladeMat = trackMat(new THREE.MeshLambertMaterial({ color: '#45B84B', side: THREE.DoubleSide }));
  const stemMat = trackMat(new THREE.MeshLambertMaterial({ color: '#2F8F3E', side: THREE.DoubleSide }));
  const lavenderBaseMat = trackMat(new THREE.MeshLambertMaterial({ color: '#6E9A75' }));
  const lavenderBloomMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FFFFFF' }));
  const sunflowerPetalMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FACC15', side: THREE.DoubleSide }));
  const sunflowerCenterMat = trackMat(new THREE.MeshLambertMaterial({ map: sfSeedTex }));
  const lilyBloomMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FFFDF7', side: THREE.DoubleSide }));
  const lilyStamenMat = trackMat(new THREE.MeshLambertMaterial({ color: '#F59E0B' }));
  const pampasStemMat = trackMat(new THREE.MeshLambertMaterial({ color: '#8F8450' }));
  const pampasBladeMat = trackMat(new THREE.MeshLambertMaterial({ color: '#789B54', side: THREE.DoubleSide }));
  const pampasPlumeMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FFFFFF' }));
  const potBlueMat = trackMat(new THREE.MeshLambertMaterial({ color: '#74C4DC' }));
  const cypressMat = trackMat(new THREE.MeshLambertMaterial({ color: '#2B8A49' }));
  const duckYellowMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FDE047' }));
  const duckBeakMat = trackMat(new THREE.MeshLambertMaterial({ color: '#F97316' }));
  const duckEyeMat = trackMat(new THREE.MeshBasicMaterial({ color: '#1F2937' }));
  const leafPileMat = trackMat(new THREE.MeshLambertMaterial({ color: '#7E9C36' }));
  const paperStackMat = trackMat(new THREE.MeshLambertMaterial({ color: '#EFEAE0' }));

  // =========================================================================
  // 1. BỤI CỎ (Layered arching grass clumps around ALL buildings & walkways)
  // =========================================================================
  const grassSpots: Array<[number, number, number]> = [
    [-6.95, -2.95, 1.0], [-6.95, -4.6, 1.15], [-2.72, -3.1, 0.9],
    [2.52, -3.0, 0.95], [7.15, -3.0, 1.05], [7.18, -4.8, 0.9],
    [1.42, -9.3, 0.95], [8.02, -9.4, 1.1], [8.05, -11.6, 1.0],
    [-15.25, -9.2, 1.15], [-15.2, -11.2, 1.0], [-10.35, -9.3, 0.95],
    [10.42, -9.3, 0.95], [15.48, -9.2, 1.1], [15.5, -11.5, 1.05],
    [-15.05, -2.4, 1.0], [-15.0, -4.5, 1.1], [-10.52, -2.5, 0.9],
    [10.52, -2.5, 0.9], [15.05, -2.4, 1.0], [15.0, -4.5, 1.05],
    [-15.15, 2.4, 1.0], [-15.1, 4.5, 1.05], [-10.38, 2.6, 0.9],
    [7.05, 3.0, 1.0], [7.05, 4.3, 1.05], [2.45, 4.4, 0.95],
    [10.12, 2.4, 0.9], [15.32, 2.3, 1.05], [15.35, 4.5, 1.05],
    [-7.38, 8.95, 1.1], [-7.35, 11.4, 1.05], [-2.72, 10.6, 0.95],
    [2.85, 8.95, 1.0], [7.38, 9.0, 1.1], [7.38, 11.4, 1.05],
    [-20.38, -4.8, 1.05], [-20.38, -2.2, 0.9], [-20.38, 2.2, 0.9], [-20.38, 4.8, 1.05],
    [-15.42, 8.5, 1.0], [-15.45, 11.8, 1.15], [-9.85, 9.0, 0.95],
    [-16.58, -17.2, 1.1], [-16.6, -20.0, 1.2], [-10.75, -17.2, 0.95],
    [8.15, -16.8, 1.0], [8.15, -20.5, 1.15], [17.25, -16.5, 1.1], [17.25, -20.8, 1.15],
    [-6.35, 2.6, 1.15], [-6.25, 4.6, 1.05], [-3.65, 4.75, 1.0],
    [18.8, -5.2, 1.2], [19.0, 4.8, 1.15], [22.8, -4.2, 1.15], [23.2, 3.8, 1.2],
    // Japanese Hill lower promenade edges (clear of central walkway!)
    [-8.2, -18.5, 1.05], [-8.1, -21.2, 1.1], [-1.4, -18.5, 1.05], [-1.5, -21.2, 1.1],
  ];
  // Curved arching grass blade (gracefully bends outward instead of rigid cone spikes!)
  const makeCurvedBladeGeo = () => {
    const positions = [
      -0.024, 0, 0,
       0.024, 0, 0,
      -0.017, 0.12, 0.018,
       0.017, 0.12, 0.018,
      -0.008, 0.24, 0.06,
       0.008, 0.24, 0.06,
       0.0,   0.33, 0.125,
    ];
    const indices = [0, 1, 2, 1, 3, 2, 2, 3, 4, 3, 5, 4, 4, 5, 6];
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  };
  const grassBladeGeo = trackGeo(makeCurvedBladeGeo());
  const bladesPerTuft = lowEndMode ? 7 : 10;
  const grassInst = new THREE.InstancedMesh(grassBladeGeo, grassBladeMat, grassSpots.length * bladesPerTuft);
  const cloverMat = trackMat(new THREE.MeshLambertMaterial({ color: '#FFFDF4', side: THREE.DoubleSide }));
  const cloverGeo = trackGeo(new THREE.CircleGeometry(0.036, 5));
  cloverGeo.rotateX(-Math.PI * 0.42);
  const cloverPerTuft = 2;
  const cloverInst = new THREE.InstancedMesh(cloverGeo, cloverMat, grassSpots.length * cloverPerTuft);

  let gi = 0;
  let ci = 0;
  for (const [gx, gz, sc] of grassSpots) {
    for (let b = 0; b < bladesPerTuft; b++) {
      const a = (b / bladesPerTuft) * Math.PI * 2 + rnd() * 0.45;
      const dist = 0.02 + rnd() * 0.16;
      dummy.position.set(gx + Math.cos(a) * dist, 0, gz + Math.sin(a) * dist);
      dummy.rotation.set(0.08 + rnd() * 0.16, a, (rnd() - 0.5) * 0.12);
      const h = sc * (0.68 + rnd() * 0.58);
      dummy.scale.set(sc * (0.85 + rnd() * 0.3), h, sc * (0.85 + rnd() * 0.3));
      dummy.updateMatrix();
      grassInst.setMatrixAt(gi, dummy.matrix);
      col.setHex(b % 3 === 0 ? 0x62d257 : b % 3 === 1 ? 0x45b449 : 0x2f8e3d).offsetHSL((rnd() - 0.5) * 0.025, 0, (rnd() - 0.5) * 0.04);
      grassInst.setColorAt(gi, col);
      gi++;
    }
    for (let cl = 0; cl < cloverPerTuft; cl++) {
      const a = cl * Math.PI + rnd() * 1.4;
      const dist = 0.08 + rnd() * 0.14;
      dummy.position.set(gx + Math.cos(a) * dist, (0.14 + rnd() * 0.09) * sc, gz + Math.sin(a) * dist);
      dummy.rotation.set(0, a, 0);
      dummy.scale.setScalar(sc * (0.8 + rnd() * 0.4));
      dummy.updateMatrix();
      cloverInst.setMatrixAt(ci, dummy.matrix);
      ci++;
    }
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.computeBoundingSphere();
  grassInst.userData.noBatch = true;
  cloverInst.instanceMatrix.needsUpdate = true;
  cloverInst.computeBoundingSphere();
  cloverInst.userData.noBatch = true;
  group.add(grassInst, cloverInst);

  // =========================================================================
  // 2. HOA HƯỚNG DƯƠNG (Sculpted 12-petal Sunflowers with seed discs!)
  // =========================================================================
  const sunflowerSpots: Array<[number, number, number]> = [
    [10.25, 4.95, 1.05], [10.65, 5.25, 0.95], [15.22, 4.85, 1.08], [15.48, 2.85, 0.92],
    [-6.82, -2.55, 0.92], [-2.78, -2.62, 0.88], [7.12, -2.55, 0.96],
    [2.78, 8.55, 1.0], [7.42, 9.75, 1.08], [7.45, 10.25, 0.9],
    [-20.25, -4.15, 0.95], [-20.28, 3.85, 1.02],
    [-10.65, -18.5, 1.0], [-6.28, 3.15, 1.0], [-6.12, 3.65, 0.86],
    [14.78, 8.95, 0.98], [14.88, 9.52, 0.88], [19.05, 5.65, 1.05], [19.55, 5.95, 0.9],
    // Open flanks along approach to Japanese Hill (well clear of stairs!)
    [-9.25, -24.15, 1.02], [-8.75, -24.45, 0.88], [-0.45, -24.25, 1.0], [0.15, -24.45, 0.9],
  ];
  const sfStemGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.032, 0.72, 6));
  sfStemGeo.translate(0, 0.36, 0);
  const sfCenterGeo = trackGeo(new THREE.CylinderGeometry(0.105, 0.108, 0.048, 12));
  sfCenterGeo.rotateX(Math.PI / 2);
  const sfPetalRingGeo = trackGeo(createSunflowerPetalRingGeometry());
  const sfLeafGeo = trackGeo(createHeartLeafGeometry());

  const sfStemInst = new THREE.InstancedMesh(sfStemGeo, stemMat, sunflowerSpots.length);
  const sfCenterInst = new THREE.InstancedMesh(sfCenterGeo, sunflowerCenterMat, sunflowerSpots.length);
  const sfPetalInst = new THREE.InstancedMesh(sfPetalRingGeo, sunflowerPetalMat, sunflowerSpots.length);
  const sfLeafInst = new THREE.InstancedMesh(sfLeafGeo, stemMat, sunflowerSpots.length * 2);
  sfStemInst.castShadow = enableShadows;

  sunflowerSpots.forEach(([x, z, sc], i) => {
    const yaw = (rnd() - 0.5) * 1.1;
    const h = 0.72 * sc;
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, yaw, (rnd() - 0.5) * 0.06);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    sfStemInst.setMatrixAt(i, dummy.matrix);

    const headX = x + Math.sin(yaw) * 0.03;
    const headZ = z + Math.cos(yaw) * 0.03;
    dummy.position.set(headX, h, headZ);
    dummy.rotation.set(-0.24, yaw, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    sfCenterInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(headX - Math.sin(yaw) * 0.012, h, headZ - Math.cos(yaw) * 0.012);
    dummy.rotation.set(-0.24, yaw, (i * 0.37) % Math.PI);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    sfPetalInst.setMatrixAt(i, dummy.matrix);

    for (let lf = 0; lf < 2; lf++) {
      const side = lf === 0 ? -1 : 1;
      dummy.position.set(x, h * (0.36 + lf * 0.2), z);
      dummy.rotation.set(0.18, yaw + side * 1.25, side * -0.22);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      sfLeafInst.setMatrixAt(i * 2 + lf, dummy.matrix);
    }
  });
  for (const inst of [sfStemInst, sfCenterInst, sfPetalInst, sfLeafInst]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.userData.noBatch = true;
    group.add(inst);
  }

  // =========================================================================
  // 3. HOA LOA KÈN (6-petal curved white trumpet lilies with golden stamens!)
  // =========================================================================
  const lilySpots: Array<[number, number, number]> = [
    [-16.45, -18.2, 1.0], [-16.45, -17.4, 0.92], [-10.75, -19.2, 0.95], [-10.78, -17.6, 0.88],
    [-8.35, -19.8, 1.02], [-1.25, -19.8, 1.02],
    [-6.9, -3.55, 0.95], [2.42, -3.85, 0.92], [-15.12, 3.35, 1.0],
    [-10.45, -3.55, 0.92], [10.45, -3.55, 0.94],
    [-2.62, 8.65, 1.0], [7.28, 8.45, 0.9],
    [-2.08, -2.08, 0.72], [2.08, -2.08, 0.72], [-2.08, 2.08, 0.72], [2.08, 2.08, 0.72],
    [35.2, -1.8, 1.0], [35.4, 1.9, 0.94],
    // Framing the foot of the Japanese Hill stone stairs
    [-7.35, -24.0, 1.04], [-2.25, -24.0, 1.04],
  ];
  const lilyStemGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.018, 0.44, 5));
  lilyStemGeo.translate(0, 0.22, 0);
  const lilyBellGeo = trackGeo(createLilyTrumpetGeometry());
  const lilyStamenGeo = trackGeo(new THREE.CylinderGeometry(0.008, 0.005, 0.11, 4));
  lilyStamenGeo.translate(0, 0.055, 0);

  const perLilyClump = lowEndMode ? 3 : 4;
  const totalLilies = lilySpots.length * perLilyClump;
  const lilyStemInst = new THREE.InstancedMesh(lilyStemGeo, stemMat, totalLilies);
  const lilyBellInst = new THREE.InstancedMesh(lilyBellGeo, lilyBloomMat, totalLilies);
  const lilyStamenInst = new THREE.InstancedMesh(lilyStamenGeo, lilyStamenMat, totalLilies * 3);
  let li = 0;
  for (const [lx, lz, sc] of lilySpots) {
    for (let k = 0; k < perLilyClump; k++) {
      const a = (k / perLilyClump) * Math.PI * 2 + rnd() * 0.55;
      const r = 0.08 + rnd() * 0.14;
      const px = lx + Math.cos(a) * r;
      const pz = lz + Math.sin(a) * r;
      const h = (0.36 + rnd() * 0.15) * sc;
      const tilt = 0.42 + (rnd() - 0.5) * 0.2;

      dummy.position.set(px, 0, pz);
      dummy.rotation.set(0, a, (rnd() - 0.5) * 0.14);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      lilyStemInst.setMatrixAt(li, dummy.matrix);

      dummy.position.set(px, h + 0.02, pz);
      dummy.rotation.set(tilt, a, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      lilyBellInst.setMatrixAt(li, dummy.matrix);

      for (let st = 0; st < 3; st++) {
        dummy.position.set(px, h + 0.035, pz);
        dummy.rotation.set(tilt + (st - 1) * 0.12, a + st * 0.35, (st - 1) * 0.18);
        dummy.scale.setScalar(sc);
        dummy.updateMatrix();
        lilyStamenInst.setMatrixAt(li * 3 + st, dummy.matrix);
      }
      li++;
    }
  }
  for (const inst of [lilyStemInst, lilyBellInst, lilyStamenInst]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.userData.noBatch = true;
    group.add(inst);
  }

  // =========================================================================
  // 4. HOA LAVENDER (Multi-whorl violet-purple spikes!)
  // =========================================================================
  const lavSpots: Array<[number, number, number]> = [
    [-10.48, 2.15, 0.98], [-10.48, 4.55, 0.95], [-7.25, 9.65, 1.05], [-7.25, 10.35, 0.96],
    [-20.22, -3.15, 1.0], [-20.22, 2.85, 1.0], [2.78, 10.55, 0.96],
    [-10.05, 10.55, 0.96], [-10.05, 11.2, 0.9],
    [1.48, -8.75, 0.92],
    [15.42, 3.65, 1.0], [18.95, -3.25, 0.96], [22.45, -3.45, 0.92],
    [-10.1, -24.5, 1.08], [0.65, -24.5, 1.08],
  ];
  const lavBaseGeo = trackGeo(new THREE.DodecahedronGeometry(0.18, 1));
  lavBaseGeo.scale(1.15, 0.65, 1.15);
  const lavSpikeGeo = trackGeo(createLavenderSpikeGeometry());

  const spikesPerBush = lowEndMode ? 7 : 10;
  const lavBaseInst = new THREE.InstancedMesh(lavBaseGeo, lavenderBaseMat, lavSpots.length);
  const lavSpikeInst = new THREE.InstancedMesh(lavSpikeGeo, lavenderBloomMat, lavSpots.length * spikesPerBush);
  let lvi = 0;
  lavSpots.forEach(([x, z, sc], idx) => {
    dummy.position.set(x, 0.08 * sc, z);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    lavBaseInst.setMatrixAt(idx, dummy.matrix);

    for (let s = 0; s < spikesPerBush; s++) {
      const a = (s / spikesPerBush) * Math.PI * 2 + rnd() * 0.4;
      const r = 0.04 + rnd() * 0.13;
      dummy.position.set(x + Math.cos(a) * r * sc, 0.12 * sc, z + Math.sin(a) * r * sc);
      dummy.rotation.set((rnd() - 0.5) * 0.34, a, (rnd() - 0.5) * 0.34);
      const spSc = sc * (0.85 + rnd() * 0.42);
      dummy.scale.setScalar(spSc);
      dummy.updateMatrix();
      lavSpikeInst.setMatrixAt(lvi, dummy.matrix);
      col.setHex(s % 3 === 0 ? 0x7c3aed : s % 3 === 1 ? 0x9b6ae8 : 0xc084fc);
      lavSpikeInst.setColorAt(lvi, col);
      lvi++;
    }
  });
  lavBaseInst.instanceMatrix.needsUpdate = true;
  lavSpikeInst.instanceMatrix.needsUpdate = true;
  if (lavSpikeInst.instanceColor) lavSpikeInst.instanceColor.needsUpdate = true;
  lavBaseInst.computeBoundingSphere();
  lavSpikeInst.computeBoundingSphere();
  lavBaseInst.userData.noBatch = true;
  lavSpikeInst.userData.noBatch = true;
  group.add(lavBaseInst, lavSpikeInst);

  // =========================================================================
  // 5. BỤI CỎ LAU (Feathery Cream-Ivory Pampas Reeds — 100% STATIC!)
  // =========================================================================
  const pampasSpots: Array<[number, number, number]> = [
    [18.9, -6.2, 1.1], [19.4, -5.8, 0.95], [19.6, 5.2, 1.05], [20.4, 5.8, 1.15],
    [23.5, 4.6, 1.1], [27.0, 4.8, 1.2], [30.5, 4.6, 1.1],
    [23.5, -4.8, 1.1], [28.0, -4.9, 1.15], [32.0, -4.5, 1.05],
    [36.5, -7.2, 1.1], [35.0, 10.6, 1.05], [38.2, 11.4, 1.1], [59.8, 6.4, 1.05],
    [-24.2, -8.5, 1.1], [-24.5, -1.2, 1.05], [-24.2, 8.2, 1.12],
    [-18.8, 15.6, 1.15], [-11.8, 15.5, 1.0], [11.8, 15.5, 1.05], [16.5, 15.2, 1.1],
    [18.8, -17.5, 1.15], [19.2, -19.8, 1.05],
    // Japanese Hill cliff base (static!)
    [-11.8, -24.8, 1.15], [-10.8, -25.1, 1.0], [1.6, -24.8, 1.15], [2.9, -24.4, 1.05],
  ];
  const stalksPerPampas = lowEndMode ? 4 : 5;
  const bladesPerPampas = lowEndMode ? 4 : 6;
  const pampasStemGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.018, 0.9, 5));
  pampasStemGeo.translate(0, 0.45, 0);
  const pampasPlumeGeo = trackGeo(createPampasPlumeGeometry());
  const pampasBladeGeo = trackGeo(new THREE.ConeGeometry(0.024, 0.56, 3));
  pampasBladeGeo.translate(0, 0.28, 0);

  const pampasStemInst = new THREE.InstancedMesh(pampasStemGeo, pampasStemMat, pampasSpots.length * stalksPerPampas);
  const pampasPlumeInst = new THREE.InstancedMesh(pampasPlumeGeo, pampasPlumeMat, pampasSpots.length * stalksPerPampas);
  const pampasBladeInst = new THREE.InstancedMesh(pampasBladeGeo, pampasBladeMat, pampasSpots.length * bladesPerPampas);

  let pi = 0;
  let bi = 0;
  for (const [px, pz, sc] of pampasSpots) {
    for (let k = 0; k < stalksPerPampas; k++) {
      const a = (k / stalksPerPampas) * Math.PI * 2 + rnd() * 0.5;
      const r = 0.06 + rnd() * 0.17;
      const sx = px + Math.cos(a) * r;
      const sz = pz + Math.sin(a) * r;
      const h = (0.8 + rnd() * 0.34) * sc;
      const rx = (rnd() - 0.5) * 0.22;
      const rz = (rnd() - 0.5) * 0.22;

      dummy.position.set(sx, 0, sz);
      dummy.rotation.set(rx, a, rz);
      dummy.scale.set(sc, h / 0.9, sc);
      dummy.updateMatrix();
      pampasStemInst.setMatrixAt(pi, dummy.matrix);

      dummy.position.set(sx + Math.sin(rz) * h * -0.94, h * 0.92, sz + Math.sin(rx) * h * 0.94);
      dummy.rotation.set(rx * 1.15, a, rz * 1.15);
      dummy.scale.setScalar(sc * (0.88 + rnd() * 0.26));
      dummy.updateMatrix();
      pampasPlumeInst.setMatrixAt(pi, dummy.matrix);
      col.setHex(k % 2 === 0 ? 0xf6efe0 : 0xefe3cb);
      pampasPlumeInst.setColorAt(pi, col);
      pi++;
    }
    for (let kb = 0; kb < bladesPerPampas; kb++) {
      const a = (kb / bladesPerPampas) * Math.PI * 2 + rnd() * 0.4;
      dummy.position.set(px + Math.cos(a) * 0.08, 0, pz + Math.sin(a) * 0.08);
      dummy.rotation.set(0.45 + rnd() * 0.3, a, (rnd() - 0.5) * 0.2);
      dummy.scale.setScalar(sc * (0.82 + rnd() * 0.35));
      dummy.updateMatrix();
      pampasBladeInst.setMatrixAt(bi, dummy.matrix);
      bi++;
    }
  }
  for (const inst of [pampasStemInst, pampasPlumeInst, pampasBladeInst]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.userData.noBatch = true;
    group.add(inst);
  }
  if (pampasPlumeInst.instanceColor) pampasPlumeInst.instanceColor.needsUpdate = true;

  // =========================================================================
  // 6. TOMODACHI SIDEWALK PROPS (Sculpted Cypress Pots, Ducks, Leaves, Papers)
  // =========================================================================
  const cypressSpots: Array<[number, number, number]> = [
    [2.12, -8.35, 0.92], [7.35, -8.35, 0.92],
    [-6.9, 8.28, 0.86], [-3.12, 8.28, 0.86], [3.15, 8.28, 0.86], [7.05, 8.28, 0.86],
    [-16.05, -16.65, 0.88], [-11.2, -16.65, 0.88], [10.45, 1.85, 0.84], [15.05, 1.85, 0.84],
  ];
  const potGeo = trackGeo(createCypressPotGeometry());
  const cypLowGeo = trackGeo(new THREE.ConeGeometry(0.22, 0.56, 8));
  cypLowGeo.translate(0, 0.52, 0);
  const cypMidGeo = trackGeo(new THREE.ConeGeometry(0.18, 0.48, 8));
  cypMidGeo.translate(0, 0.72, 0);
  const cypTopGeo = trackGeo(new THREE.ConeGeometry(0.13, 0.36, 8));
  cypTopGeo.translate(0, 0.92, 0);

  const potInst = new THREE.InstancedMesh(potGeo, potBlueMat, cypressSpots.length);
  const cypLowInst = new THREE.InstancedMesh(cypLowGeo, cypressMat, cypressSpots.length);
  const cypMidInst = new THREE.InstancedMesh(cypMidGeo, cypressMat, cypressSpots.length);
  const cypTopInst = new THREE.InstancedMesh(cypTopGeo, cypressMat, cypressSpots.length);
  cypLowInst.castShadow = enableShadows;

  cypressSpots.forEach(([x, z, sc], i) => {
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, i * 0.5, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    potInst.setMatrixAt(i, dummy.matrix);
    cypLowInst.setMatrixAt(i, dummy.matrix);
    cypMidInst.setMatrixAt(i, dummy.matrix);
    cypTopInst.setMatrixAt(i, dummy.matrix);
  });
  for (const inst of [potInst, cypLowInst, cypMidInst, cypTopInst]) {
    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingSphere();
    inst.userData.noBatch = true;
    group.add(inst);
  }

  // Cute rubber ducklings
  const duckSpots: Array<[number, number, number]> = [
    [-2.55, 2.55, 0.7],
    [35.8, 0.85, -1.1],
    [-7.15, -23.1, 0.5],
  ];
  const duckBodyGeo = trackGeo(new THREE.SphereGeometry(0.11, 10, 8));
  duckBodyGeo.scale(1.15, 0.82, 0.92);
  const duckHeadGeo = trackGeo(new THREE.SphereGeometry(0.072, 9, 8));
  const duckBeakGeo = trackGeo(new THREE.ConeGeometry(0.026, 0.055, 6));
  duckBeakGeo.rotateX(Math.PI / 2);
  const duckEyeGeo = trackGeo(new THREE.SphereGeometry(0.011, 6, 5));
  duckSpots.forEach(([dx, dz, ry]) => {
    const dg = new THREE.Group();
    const b = new THREE.Mesh(duckBodyGeo, duckYellowMat);
    b.position.y = 0.085;
    const h = new THREE.Mesh(duckHeadGeo, duckYellowMat);
    h.position.set(0, 0.165, 0.065);
    const bk = new THREE.Mesh(duckBeakGeo, duckBeakMat);
    bk.position.set(0, 0.16, 0.138);
    const el = new THREE.Mesh(duckEyeGeo, duckEyeMat);
    el.position.set(-0.028, 0.184, 0.12);
    const er = new THREE.Mesh(duckEyeGeo, duckEyeMat);
    er.position.set(0.028, 0.184, 0.12);
    dg.add(b, h, bk, el, er);
    dg.position.set(dx, 0.015, dz);
    dg.rotation.y = ry;
    group.add(dg);
  });

  // Raked leaf piles & stacked newspapers along sidewalks
  const leafPileGeo = trackGeo(new THREE.DodecahedronGeometry(0.28, 1));
  leafPileGeo.scale(1.4, 0.32, 1.1);
  for (const [lx, lz, ry] of [
    [-6.2, -5.05, 0.2],
    [6.35, -5.05, -0.4],
    [-2.05, -23.15, 0.1],
    [1.8, 8.2, 0.5],
  ] as Array<[number, number, number]>) {
    const lp = new THREE.Mesh(leafPileGeo, leafPileMat);
    lp.position.set(lx, 0.035, lz);
    lp.rotation.y = ry;
    group.add(lp);
  }

  const stackGeo = trackGeo(new THREE.BoxGeometry(0.26, 0.13, 0.19));
  for (const [nx, nz, ry] of [
    [-10.45, 7.82, 0.18],
    [3.85, 8.26, -0.2],
    [-1.45, -23.2, 0.12],
  ] as Array<[number, number, number]>) {
    const st = new THREE.Mesh(stackGeo, paperStackMat);
    st.position.set(nx, 0.065, nz);
    st.rotation.y = ry;
    group.add(st);
  }

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    texs.forEach((t) => t.dispose());
  };

  return { group, dispose };
}
