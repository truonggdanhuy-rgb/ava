import * as THREE from 'three';
import {
  COOP_FOOTPRINT,
  CropKind,
  CropStage,
  DishKind,
  FarmAnimalSpecies,
  FarmAnimalStage,
  FarmProductKind,
  FarmSupplyKind,
  getYardCatalogItem,
  YardItemKind,
} from '../types/mysimsYardFarm';

export type CoopBadgeStatus = 'none' | 'sick' | 'ready-egg' | 'ready-milk';

export interface YardItemMeshHandle {
  group: THREE.Group;
  setSelected: (selected: boolean) => void;
  setStatusBadge?: (status: CoopBadgeStatus) => void;
  setReadyBadge?: (ready: boolean) => void;
  updateBadge?: (elapsed: number) => void;
  dispose: () => void;
}

export interface FarmAnimalMeshHandle {
  group: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  tailPivot?: THREE.Group;
  sickBubble?: THREE.Group;
  dispose: () => void;
}

export interface FarmPreviewHandle {
  group: THREE.Group;
  dispose: () => void;
}

function createTracker() {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];
  return {
    geo: <T extends THREE.BufferGeometry>(g: T): T => {
      geometries.push(g);
      return g;
    },
    mat: <T extends THREE.Material>(m: T): T => {
      if (m instanceof THREE.MeshStandardMaterial && m.envMapIntensity === 1) {
        m.envMapIntensity = 0.2;
      }
      materials.push(m);
      return m;
    },
    tex: <T extends THREE.Texture>(t: T): T => {
      textures.push(t);
      return t;
    },
    dispose: () => {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}

function makeSelectionRect(
  t: ReturnType<typeof createTracker>,
  width: number,
  depth: number
): THREE.Group {
  const g = new THREE.Group();
  g.name = 'select_ring_group';
  const mat = t.mat(
    new THREE.MeshBasicMaterial({
      color: '#34C759',
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    })
  );
  const pad = new THREE.Mesh(t.geo(new THREE.PlaneGeometry(width + 0.14, depth + 0.14)), mat);
  pad.name = 'select_highlight';
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.025;
  g.add(pad);

  const borderMat = t.mat(
    new THREE.MeshBasicMaterial({
      color: '#1F9D45',
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    })
  );
  const bw = width + 0.18;
  const bd = depth + 0.18;
  const th = 0.045;
  const hGeo = t.geo(new THREE.PlaneGeometry(bw, th));
  const vGeo = t.geo(new THREE.PlaneGeometry(th, bd));
  const mk = (geo: THREE.PlaneGeometry, x: number, z: number) => {
    const m = new THREE.Mesh(geo, borderMat);
    m.name = 'select_highlight_edge';
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.028, z);
    g.add(m);
  };
  mk(hGeo, 0, -bd / 2);
  mk(hGeo, 0, bd / 2);
  mk(vGeo, -bw / 2, 0);
  mk(vGeo, bw / 2, 0);

  g.visible = false;
  return g;
}

/**
 * Shared pretty white picket enclosure used identically by BOTH chicken-coop & cow-pen.
 */
function buildWhiteCoopFence(
  t: ReturnType<typeof createTracker>,
  root: THREE.Group,
  castShadows: boolean
) {
  const w = COOP_FOOTPRINT.width - 0.1;
  const d = COOP_FOOTPRINT.depth - 0.1;
  const hw = w / 2;
  const hd = d / 2;

  const whiteFenceMat = t.mat(
    new THREE.MeshStandardMaterial({ color: '#FAF6EC', roughness: 0.62, metalness: 0.0 })
  );
  const capMat = t.mat(
    new THREE.MeshStandardMaterial({ color: '#FFFDF7', roughness: 0.52, metalness: 0.0 })
  );
  const dirtPadMat = t.mat(
    new THREE.MeshStandardMaterial({ color: '#D4B07A', roughness: 0.94, metalness: 0.0 })
  );
  const latchMat = t.mat(
    new THREE.MeshStandardMaterial({ color: '#5A402A', roughness: 0.55, metalness: 0.25 })
  );

  // Subtle warm earth/straw ground pad inside the pen
  const pad = new THREE.Mesh(t.geo(new THREE.BoxGeometry(w - 0.04, 0.026, d - 0.04)), dirtPadMat);
  pad.position.y = 0.013;
  pad.receiveShadow = castShadows;
  root.add(pad);

  // Corner posts + pyramid caps (low cozy height so animals stay clearly visible)
  const postGeo = t.geo(new THREE.BoxGeometry(0.105, 0.36, 0.105));
  const capGeo = t.geo(new THREE.ConeGeometry(0.082, 0.052, 4));
  capGeo.rotateY(Math.PI / 4);
  const corners: Array<[number, number]> = [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ];
  for (const [cx, cz] of corners) {
    const post = new THREE.Mesh(postGeo, whiteFenceMat);
    post.position.set(cx, 0.18, cz);
    post.castShadow = castShadows;
    post.receiveShadow = castShadows;
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.set(cx, 0.386, cz);
    cap.castShadow = castShadows;
    root.add(post, cap);
  }

  // Gate posts flanking the front double-gate opening
  const gateHalf = 0.44;
  const gatePostGeo = t.geo(new THREE.BoxGeometry(0.09, 0.34, 0.09));
  const gateCapGeo = t.geo(new THREE.ConeGeometry(0.072, 0.048, 4));
  gateCapGeo.rotateY(Math.PI / 4);
  for (const gx of [-gateHalf, gateHalf]) {
    const gp = new THREE.Mesh(gatePostGeo, whiteFenceMat);
    gp.position.set(gx, 0.17, hd);
    gp.castShadow = castShadows;
    const gc = new THREE.Mesh(gateCapGeo, capMat);
    gc.position.set(gx, 0.364, hd);
    root.add(gp, gc);
  }

  // Horizontal rails (back, left, right, front-left, front-right)
  const railYs = [0.11, 0.25];
  const backRailGeo = t.geo(new THREE.BoxGeometry(w, 0.038, 0.036));
  const sideRailGeo = t.geo(new THREE.BoxGeometry(0.036, 0.038, d));
  const frontSegLen = hw - gateHalf;
  const frontRailGeo = t.geo(new THREE.BoxGeometry(frontSegLen, 0.038, 0.036));

  for (const ry of railYs) {
    const br = new THREE.Mesh(backRailGeo, whiteFenceMat);
    br.position.set(0, ry, -hd);
    br.castShadow = castShadows;
    root.add(br);

    for (const sx of [-hw, hw]) {
      const sr = new THREE.Mesh(sideRailGeo, whiteFenceMat);
      sr.position.set(sx, ry, 0);
      sr.castShadow = castShadows;
      root.add(sr);
    }

    for (const sgn of [-1, 1]) {
      const fr = new THREE.Mesh(frontRailGeo, whiteFenceMat);
      fr.position.set(sgn * (gateHalf + frontSegLen / 2), ry, hd);
      fr.castShadow = castShadows;
      root.add(fr);
    }
  }

  // Crisp pointed vertical pickets along all four sides
  const picketBodyGeo = t.geo(new THREE.BoxGeometry(0.066, 0.28, 0.028));
  const picketTipGeo = t.geo(new THREE.ConeGeometry(0.046, 0.046, 4));
  picketTipGeo.rotateY(Math.PI / 4);

  const addPicket = (x: number, z: number, rotY = 0, scaleY = 1) => {
    const b = new THREE.Mesh(picketBodyGeo, whiteFenceMat);
    b.scale.y = scaleY;
    b.position.set(x, 0.14 * scaleY, z);
    b.rotation.y = rotY;
    b.castShadow = castShadows;
    const tip = new THREE.Mesh(picketTipGeo, capMat);
    tip.position.set(x, 0.28 * scaleY + 0.021, z);
    tip.rotation.y = rotY + Math.PI / 4;
    root.add(b, tip);
  };

  // Back pickets
  const backCount = 15;
  for (let i = 1; i < backCount; i++) {
    const px = -hw + (i / backCount) * w;
    addPicket(px, -hd);
  }
  // Side pickets
  const sideCount = 12;
  for (let i = 1; i < sideCount; i++) {
    const pz = -hd + (i / sideCount) * d;
    addPicket(-hw, pz, Math.PI / 2);
    addPicket(hw, pz, Math.PI / 2);
  }
  // Front side pickets
  for (const sgn of [-1, 1]) {
    for (let i = 1; i <= 5; i++) {
      const px = sgn * (gateHalf + (i / 6) * frontSegLen);
      addPicket(px, hd);
    }
  }
  // Closed low double-gate bars at front center
  const gateRailGeo = t.geo(new THREE.BoxGeometry(gateHalf * 1.9, 0.036, 0.03));
  for (const ry of [0.1, 0.22]) {
    const gr = new THREE.Mesh(gateRailGeo, whiteFenceMat);
    gr.position.set(0, ry, hd);
    root.add(gr);
  }
  for (const px of [-0.3, -0.18, -0.06, 0.06, 0.18, 0.3]) {
    addPicket(px, hd, 0, 0.88);
  }
  const latch = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.1, 0.03, 0.05)), latchMat);
  latch.position.set(0, 0.22, hd + 0.015);
  root.add(latch);
}

function buildCoopStatusBadge(t: ReturnType<typeof createTracker>, yBase: number) {
  const badgeRoot = new THREE.Group();
  badgeRoot.name = 'select_status_badge';
  badgeRoot.position.set(0, yBase, 0.12);
  badgeRoot.visible = false;

  // Sick icon: glowing purple sphere
  const sickGroup = new THREE.Group();
  const sickOrb = new THREE.Mesh(
    t.geo(new THREE.SphereGeometry(0.14, 14, 12)),
    t.mat(
      new THREE.MeshStandardMaterial({
        color: '#A966F5',
        emissive: '#7E22CE',
        emissiveIntensity: 0.65,
        roughness: 0.3,
      })
    )
  );
  const crossMat = t.mat(new THREE.MeshBasicMaterial({ color: '#FFFDF8' }));
  const c1 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.12, 0.038, 0.3)), crossMat);
  const c2 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.038, 0.12, 0.3)), crossMat);
  sickGroup.add(sickOrb, c1, c2);
  sickGroup.visible = false;

  // Egg ready icon
  const eggGroup = new THREE.Group();
  const eggMesh = new THREE.Mesh(
    t.geo(new THREE.SphereGeometry(0.12, 14, 12)),
    t.mat(
      new THREE.MeshStandardMaterial({
        color: '#FFF9E8',
        emissive: '#F59E0B',
        emissiveIntensity: 0.25,
        roughness: 0.25,
      })
    )
  );
  eggMesh.scale.set(0.86, 1.18, 0.86);
  eggGroup.add(eggMesh);
  eggGroup.visible = false;

  // Milk ready icon
  const milkGroup = new THREE.Group();
  const bottle = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(0.085, 0.095, 0.2, 12)),
    t.mat(
      new THREE.MeshStandardMaterial({
        color: '#FFFFFF',
        emissive: '#60A5FA',
        emissiveIntensity: 0.25,
        roughness: 0.2,
      })
    )
  );
  const neck = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(0.055, 0.07, 0.06, 10)),
    bottle.material
  );
  neck.position.y = 0.125;
  const cap = new THREE.Mesh(
    t.geo(new THREE.CylinderGeometry(0.062, 0.062, 0.04, 10)),
    t.mat(new THREE.MeshStandardMaterial({ color: '#3B82F6', roughness: 0.35 }))
  );
  cap.position.y = 0.165;
  milkGroup.add(bottle, neck, cap);
  milkGroup.visible = false;

  badgeRoot.add(sickGroup, eggGroup, milkGroup);

  const setStatus = (status: CoopBadgeStatus) => {
    badgeRoot.visible = status !== 'none';
    sickGroup.visible = status === 'sick';
    eggGroup.visible = status === 'ready-egg';
    milkGroup.visible = status === 'ready-milk';
  };

  const update = (elapsed: number) => {
    if (!badgeRoot.visible) return;
    badgeRoot.position.y = yBase + Math.sin(elapsed * 3.4) * 0.08;
    badgeRoot.rotation.y = elapsed * 1.8;
  };

  return { badgeRoot, setStatus, update };
}

function buildPotReadyBadge(t: ReturnType<typeof createTracker>, yBase: number) {
  const badgeRoot = new THREE.Group();
  badgeRoot.name = 'select_pot_ready_badge';
  badgeRoot.position.set(0, yBase, 0);
  badgeRoot.visible = false;

  const goldMat = t.mat(
    new THREE.MeshStandardMaterial({
      color: '#FFE055',
      emissive: '#F59E0B',
      emissiveIntensity: 0.78,
      roughness: 0.22,
    })
  );
  const starA = new THREE.Mesh(t.geo(new THREE.OctahedronGeometry(0.105, 0)), goldMat);
  starA.scale.set(0.75, 1.35, 0.75);
  const starB = new THREE.Mesh(t.geo(new THREE.OctahedronGeometry(0.08, 0)), goldMat);
  starB.scale.set(1.35, 0.55, 0.55);
  const starC = new THREE.Mesh(t.geo(new THREE.OctahedronGeometry(0.08, 0)), goldMat);
  starC.scale.set(0.55, 0.55, 1.35);
  badgeRoot.add(starA, starB, starC);

  const setReady = (ready: boolean) => {
    badgeRoot.visible = ready;
  };
  const update = (elapsed: number) => {
    if (!badgeRoot.visible) return;
    badgeRoot.position.y = yBase + Math.sin(elapsed * 3.8) * 0.065;
    badgeRoot.rotation.y = elapsed * 2.2;
    const pulse = 0.92 + Math.sin(elapsed * 5.2) * 0.1;
    badgeRoot.scale.setScalar(pulse);
  };
  return { badgeRoot, setReady, update };
}

function buildTerracottaPot(
  t: ReturnType<typeof createTracker>,
  root: THREE.Group,
  castShadows: boolean
) {
  const clayMat = t.mat(
    new THREE.MeshStandardMaterial({ color: '#C8754F', roughness: 0.68, metalness: 0.0 })
  );
  const clayRimMat = t.mat(
    new THREE.MeshStandardMaterial({ color: '#D4835C', roughness: 0.62, metalness: 0.0 })
  );
  const soilMat = t.mat(
    new THREE.MeshStandardMaterial({ color: '#5A3A24', roughness: 0.96, metalness: 0.0 })
  );
  const soilDarkMat = t.mat(
    new THREE.MeshStandardMaterial({ color: '#462C1A', roughness: 0.98, metalness: 0.0 })
  );

  // Sculpted terracotta body via LatheGeometry
  const pts = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.175, 0.0),
    new THREE.Vector2(0.228, 0.255),
    new THREE.Vector2(0.222, 0.268),
    new THREE.Vector2(0.195, 0.268),
    new THREE.Vector2(0.19, 0.24),
  ];
  const body = new THREE.Mesh(t.geo(new THREE.LatheGeometry(pts, 20)), clayMat);
  body.castShadow = castShadows;
  body.receiveShadow = castShadows;
  root.add(body);

  // Thick rolled terracotta collar rim
  const rim = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.248, 0.24, 0.072, 20)), clayRimMat);
  rim.position.y = 0.285;
  rim.castShadow = castShadows;
  rim.receiveShadow = castShadows;
  root.add(rim);

  // Rich dark soil bed ready for planting (with subtle soft mound)
  const soil = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.215, 0.205, 0.045, 16)), soilMat);
  soil.position.y = 0.302;
  soil.receiveShadow = castShadows;
  root.add(soil);

  const mound = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.16, 12, 8)), soilDarkMat);
  mound.scale.set(1.15, 0.14, 1.15);
  mound.position.y = 0.322;
  mound.receiveShadow = castShadows;
  root.add(mound);

  const clodGeo = t.geo(new THREE.DodecahedronGeometry(0.022, 0));
  for (const [cx, cz, sc] of [
    [-0.085, 0.055, 0.9],
    [0.09, -0.04, 1.05],
    [-0.02, -0.1, 0.78],
  ] as const) {
    const clod = new THREE.Mesh(clodGeo, soilDarkMat);
    clod.position.set(cx, 0.33, cz);
    clod.scale.set(sc, sc * 0.55, sc);
    root.add(clod);
  }
}

export function buildYardItemMesh(
  kind: YardItemKind,
  _maxAnisotropy = 2,
  castShadows = true
): YardItemMeshHandle {
  const t = createTracker();
  const group = new THREE.Group();
  const cat = getYardCatalogItem(kind);

  const woodOakMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D6995C', roughness: 0.72 }));
  const darkWoodMat = t.mat(new THREE.MeshStandardMaterial({ color: '#7A4E2A', roughness: 0.78 }));
  const creamWallMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFF5DF', roughness: 0.82 }));
  const barnRoofMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D26042', roughness: 0.74 }));
  const whiteTrimMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FAF6EC', roughness: 0.65 }));
  const hayMat = t.mat(new THREE.MeshStandardMaterial({ color: '#ECC85A', roughness: 0.92 }));
  const waterMat = t.mat(
    new THREE.MeshStandardMaterial({ color: '#58B9EA', roughness: 0.18, metalness: 0.08 })
  );
  const foliageMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4B9638', roughness: 0.78 }));
  const stoneMat = t.mat(new THREE.MeshStandardMaterial({ color: '#B7B0A4', roughness: 0.9 }));

  let setStatusBadge: ((status: CoopBadgeStatus) => void) | undefined;
  let setReadyBadge: ((ready: boolean) => void) | undefined;
  let updateBadge: ((elapsed: number) => void) | undefined;

  if (kind === 'terracotta-pot') {
    buildTerracottaPot(t, group, castShadows);
    const readyBadge = buildPotReadyBadge(t, 1.06);
    group.add(readyBadge.badgeRoot);
    setReadyBadge = readyBadge.setReady;
    updateBadge = readyBadge.update;
  } else if (kind === 'chicken-coop') {
    buildWhiteCoopFence(t, group, castShadows);
    const darkDoorMat = t.mat(new THREE.MeshStandardMaterial({ color: '#382314', roughness: 0.95 }));
    const brassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E8BC54', roughness: 0.3, metalness: 0.72 }));
    const ceramicBlueMat = t.mat(new THREE.MeshStandardMaterial({ color: '#589BE0', roughness: 0.34 }));
    const ceramicRimMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F5EFE4', roughness: 0.42 }));

    // Cozy storybook chicken coop pushed back-left so the pen stays wide & roomy
    const house = new THREE.Group();
    house.position.set(-0.62, 0.026, -0.68);
    house.scale.setScalar(1.08);

    // Stone corner footing pads + stilt legs
    const padGeo = t.geo(new THREE.BoxGeometry(0.125, 0.04, 0.125));
    const legGeo = t.geo(new THREE.BoxGeometry(0.075, 0.16, 0.075));
    for (const lx of [-0.38, 0.38]) {
      for (const lz of [-0.26, 0.26]) {
        const pad = new THREE.Mesh(padGeo, stoneMat);
        pad.position.set(lx, 0.02, lz);
        const leg = new THREE.Mesh(legGeo, darkWoodMat);
        leg.position.set(lx, 0.11, lz);
        leg.castShadow = castShadows;
        house.add(pad, leg);
      }
    }

    // Main timber floor skirt + cream cottage body
    const skirt = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.94, 0.055, 0.7)), woodOakMat);
    skirt.position.y = 0.19;
    const body = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.88, 0.54, 0.64)), creamWallMat);
    body.position.y = 0.47;
    body.castShadow = castShadows;
    body.receiveShadow = castShadows;
    house.add(skirt, body);

    // Corner pilasters & horizontal wainscot trim
    const trimGeo = t.geo(new THREE.BoxGeometry(0.058, 0.56, 0.058));
    for (const tx of [-0.435, 0.435]) {
      for (const tz of [-0.315, 0.315]) {
        const tr = new THREE.Mesh(trimGeo, whiteTrimMat);
        tr.position.set(tx, 0.47, tz);
        house.add(tr);
      }
    }
    const bandFront = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.9, 0.04, 0.03)), woodOakMat);
    bandFront.position.set(0, 0.35, 0.322);
    const bandBack = bandFront.clone();
    bandBack.position.z = -0.322;
    house.add(bandFront, bandBack);

    // Pitched overhanging terracotta roof + crisp white fascia eaves + ridge cap
    const roofPanelGeo = t.geo(new THREE.BoxGeometry(1.06, 0.055, 0.5));
    const rFront = new THREE.Mesh(roofPanelGeo, barnRoofMat);
    rFront.position.set(0, 0.855, 0.195);
    rFront.rotation.x = 0.48;
    rFront.castShadow = castShadows;
    const rBack = new THREE.Mesh(roofPanelGeo, barnRoofMat);
    rBack.position.set(0, 0.855, -0.195);
    rBack.rotation.x = -0.48;
    rBack.castShadow = castShadows;
    const fasciaGeo = t.geo(new THREE.BoxGeometry(1.08, 0.065, 0.036));
    const fFront = new THREE.Mesh(fasciaGeo, whiteTrimMat);
    fFront.position.set(0, 0.745, 0.425);
    const fBack = fFront.clone();
    fBack.position.z = -0.425;
    const ridge = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.038, 0.038, 1.09, 10)), whiteTrimMat);
    ridge.rotation.z = Math.PI * 0.5;
    ridge.position.set(0, 0.968, 0);
    // Tiny copper roof finial balls
    const finGeo = t.geo(new THREE.SphereGeometry(0.034, 8, 6));
    const finL = new THREE.Mesh(finGeo, brassMat);
    finL.position.set(-0.545, 0.985, 0);
    const finR = finL.clone();
    finR.position.x = 0.545;
    house.add(rFront, rBack, fFront, fBack, ridge, finL, finR);

    // Gable triangles
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-0.32, 0);
    gableShape.lineTo(0.32, 0);
    gableShape.lineTo(0, 0.24);
    gableShape.closePath();
    const gableGeo = t.geo(new THREE.ExtrudeGeometry(gableShape, { depth: 0.88, bevelEnabled: false }));
    gableGeo.rotateY(Math.PI / 2);
    gableGeo.translate(-0.44, 0.735, 0);
    const gable = new THREE.Mesh(gableGeo, creamWallMat);
    gable.castShadow = castShadows;
    house.add(gable);

    // Framed round upper loft vent on right & left gable faces
    const ventRingGeo = t.geo(new THREE.TorusGeometry(0.075, 0.018, 6, 14));
    const ventHoleGeo = t.geo(new THREE.CircleGeometry(0.068, 12));
    for (const side of [-1, 1]) {
      const vr = new THREE.Mesh(ventRingGeo, whiteTrimMat);
      vr.rotation.y = Math.PI * 0.5;
      vr.position.set(side * 0.448, 0.82, 0);
      const vh = new THREE.Mesh(ventHoleGeo, darkDoorMat);
      vh.rotation.y = side > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      vh.position.set(side * 0.443, 0.82, 0);
      house.add(vr, vh);
    }

    // Framed arched front coop doorway + cozy wooden ramp
    const doorFrame = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.3, 0.34, 0.042)), whiteTrimMat);
    doorFrame.position.set(0, 0.35, 0.312);
    const door = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.22, 0.29, 0.032)), darkDoorMat);
    door.position.set(0, 0.33, 0.326);
    const doorArchTop = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.11, 0.032, 12)), darkDoorMat);
    doorArchTop.rotation.x = Math.PI * 0.5;
    doorArchTop.position.set(0, 0.475, 0.326);
    const doorLintel = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.15, 0.15, 0.042, 12)), whiteTrimMat);
    doorLintel.rotation.x = Math.PI * 0.5;
    doorLintel.position.set(0, 0.51, 0.312);
    house.add(doorFrame, doorLintel, door, doorArchTop);

    // Mini shuttered side window on front-left of coop
    const winFrame = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.16, 0.15, 0.03)), whiteTrimMat);
    winFrame.position.set(-0.27, 0.52, 0.324);
    const winPane = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.11, 0.1, 0.032)), waterMat);
    winPane.position.set(-0.27, 0.52, 0.328);
    house.add(winFrame, winPane);

    const ramp = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.24, 0.03, 0.36)), woodOakMat);
    ramp.position.set(0, 0.1, 0.47);
    ramp.rotation.x = 0.54;
    ramp.castShadow = castShadows;
    house.add(ramp);
    for (let i = 0; i < 4; i++) {
      const rung = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.22, 0.018, 0.022)), darkWoodMat);
      rung.position.set(0, 0.045 + i * 0.052, 0.57 - i * 0.075);
      house.add(rung);
    }

    // Detailed overhanging nest box with hinged terracotta lid & straw cushion
    const nestBox = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.26, 0.22, 0.46)), woodOakMat);
    nestBox.position.set(0.54, 0.34, 0);
    nestBox.castShadow = castShadows;
    const nestTrim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.28, 0.03, 0.48)), whiteTrimMat);
    nestTrim.position.set(0.54, 0.23, 0);
    const nestLid = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.32, 0.04, 0.52)), barnRoofMat);
    nestLid.position.set(0.555, 0.48, 0);
    nestLid.rotation.z = -0.22;
    nestLid.castShadow = castShadows;
    const nestKnob = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 6, 5)), brassMat);
    nestKnob.position.set(0.68, 0.44, 0);
    const nestStraw = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.18, 0.06, 0.38)), hayMat);
    nestStraw.position.set(0.56, 0.43, 0);
    house.add(nestBox, nestTrim, nestStraw, nestLid, nestKnob);
    group.add(house);

    // Lipped wooden seed feeder trough with plump grain mound
    const feeder = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.58, 0.12, 0.26)), darkWoodMat);
    feeder.position.set(0.76, 0.086, -0.78);
    feeder.castShadow = castShadows;
    const fLip = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.61, 0.03, 0.29)), woodOakMat);
    fLip.position.set(0.76, 0.146, -0.78);
    const grain = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.16, 10, 8)), hayMat);
    grain.scale.set(1.55, 0.32, 0.62);
    grain.position.set(0.76, 0.15, -0.78);
    group.add(feeder, fLip, grain);

    // Glazed two-tone ceramic water bowl
    const bowl = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.165, 0.135, 0.09, 16)), ceramicBlueMat);
    bowl.position.set(0.86, 0.071, -0.42);
    bowl.castShadow = castShadows;
    const bowlRim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.162, 0.016, 8, 16)), ceramicRimMat);
    bowlRim.rotation.x = Math.PI * 0.5;
    bowlRim.position.set(0.86, 0.114, -0.42);
    const water = new THREE.Mesh(t.geo(new THREE.CircleGeometry(0.148, 14)), waterMat);
    water.rotation.x = -Math.PI * 0.5;
    water.position.set(0.86, 0.112, -0.42);
    group.add(bowl, bowlRim, water);

    const badge = buildCoopStatusBadge(t, 1.54);
    group.add(badge.badgeRoot);
    setStatusBadge = badge.setStatus;
    updateBadge = badge.update;
  } else if (kind === 'cow-pen') {
    buildWhiteCoopFence(t, group, castShadows);
    const ironHoopMat = t.mat(new THREE.MeshStandardMaterial({ color: '#383E46', roughness: 0.45, metalness: 0.65 }));
    const lanternGlowMat = t.mat(
      new THREE.MeshStandardMaterial({ color: '#FFF6CF', emissive: '#FFBE42', emissiveIntensity: 0.9, roughness: 0.2 })
    );
    const darkHoleMat = t.mat(new THREE.MeshStandardMaterial({ color: '#3A2315', roughness: 0.95 }));
    const brassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E8BC54', roughness: 0.3, metalness: 0.72 }));

    // Cozy open-front dairy barn with pitched gable roof, cross-bracing & lantern
    const barn = new THREE.Group();
    barn.position.set(0, 0.026, -0.74);
    barn.scale.set(1.22, 1.06, 1.04);

    // Stone plinth footing blocks + stout timber posts
    const footGeo = t.geo(new THREE.BoxGeometry(0.15, 0.06, 0.15));
    const postGeo = t.geo(new THREE.BoxGeometry(0.1, 0.92, 0.1));
    for (const px of [-0.78, 0.78]) {
      for (const pz of [0.24, -0.26]) {
        const ft = new THREE.Mesh(footGeo, stoneMat);
        ft.position.set(px, 0.03, pz);
        const post = new THREE.Mesh(postGeo, darkWoodMat);
        post.position.set(px, 0.5, pz);
        post.castShadow = castShadows;
        barn.add(ft, post);
      }
      // Subtle knee-braces supporting the front beam
      const brace = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.055, 0.24, 0.055)), darkWoodMat);
      brace.position.set(px > 0 ? px - 0.1 : px + 0.1, 0.84, 0.24);
      brace.rotation.z = px > 0 ? -0.78 : 0.78;
      barn.add(brace);
    }
    const headerBeam = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.68, 0.085, 0.11)), darkWoodMat);
    headerBeam.position.set(0, 0.94, 0.24);
    barn.add(headerBeam);

    // Cream & oak back wall with horizontal rails & rustic white X-bracing
    const backWall = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.58, 0.92, 0.07)), creamWallMat);
    backWall.position.set(0, 0.48, -0.28);
    backWall.castShadow = castShadows;
    backWall.receiveShadow = castShadows;
    const backBase = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.6, 0.34, 0.09)), woodOakMat);
    backBase.position.set(0, 0.2, -0.275);
    barn.add(backWall, backBase);

    for (const bx of [-0.42, 0.42]) {
      const b1 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.48, 0.04, 0.03)), whiteTrimMat);
      b1.position.set(bx, 0.62, -0.238);
      b1.rotation.z = 0.58;
      const b2 = b1.clone();
      b2.rotation.z = -0.58;
      barn.add(b1, b2);
    }

    // Side half-walls capped with white rail trims
    const sideWallGeo = t.geo(new THREE.BoxGeometry(0.065, 0.52, 0.52));
    const sideCapGeo = t.geo(new THREE.BoxGeometry(0.095, 0.04, 0.55));
    for (const sx of [-0.79, 0.79]) {
      const sw = new THREE.Mesh(sideWallGeo, woodOakMat);
      sw.position.set(sx, 0.28, -0.02);
      sw.castShadow = castShadows;
      const sc = new THREE.Mesh(sideCapGeo, whiteTrimMat);
      sc.position.set(sx, 0.55, -0.02);
      barn.add(sw, sc);
    }

    // Proper pitched gable barn roof + overhanging white fascia + ridge beam
    const roofSlopeGeo = t.geo(new THREE.BoxGeometry(1.88, 0.065, 0.56));
    const rF = new THREE.Mesh(roofSlopeGeo, barnRoofMat);
    rF.position.set(0, 1.11, 0.22);
    rF.rotation.x = 0.42;
    rF.castShadow = castShadows;
    const rB = new THREE.Mesh(roofSlopeGeo, barnRoofMat);
    rB.position.set(0, 1.11, -0.22);
    rB.rotation.x = -0.42;
    rB.castShadow = castShadows;
    const fF = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.9, 0.07, 0.036)), whiteTrimMat);
    fF.position.set(0, 0.99, 0.48);
    const fB = fF.clone();
    fB.position.z = -0.48;
    const ridge = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.042, 0.042, 1.92, 10)), whiteTrimMat);
    ridge.rotation.z = Math.PI * 0.5;
    ridge.position.set(0, 1.24, 0);
    // Front gable infill + round barn loft window
    const gShape = new THREE.Shape();
    gShape.moveTo(-0.46, 0);
    gShape.lineTo(0.46, 0);
    gShape.lineTo(0, 0.26);
    gShape.closePath();
    const gGeo = t.geo(new THREE.ExtrudeGeometry(gShape, { depth: 0.07, bevelEnabled: false }));
    const gFront = new THREE.Mesh(gGeo, creamWallMat);
    gFront.position.set(-0.79, 0.95, 0);
    gFront.rotation.y = Math.PI * 0.5;
    const gBack = gFront.clone();
    gBack.position.x = 0.72;
    const loftFrame = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.24, 0.2, 0.04)), whiteTrimMat);
    loftFrame.position.set(0, 0.76, -0.235);
    const loftHole = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.18, 0.14, 0.042)), darkHoleMat);
    loftHole.position.set(0, 0.76, -0.232);
    // Warm hanging barn lantern at front header center
    const lChain = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.12, 6)), ironHoopMat);
    lChain.position.set(0, 0.85, 0.25);
    const lCap = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.065, 0.04, 8)), brassMat);
    lCap.position.set(0, 0.79, 0.25);
    const lGlobe = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.048, 8, 8)), lanternGlowMat);
    lGlobe.position.set(0, 0.745, 0.25);
    barn.add(rF, rB, fF, fB, ridge, gFront, gBack, loftFrame, loftHole, lChain, lCap, lGlobe);
    group.add(barn);

    // Stacked rounded golden hay bales inside back-left
    const baleGeo = t.geo(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 12));
    baleGeo.rotateZ(Math.PI * 0.5);
    const twineGeo = t.geo(new THREE.TorusGeometry(0.162, 0.01, 6, 14));
    twineGeo.rotateY(Math.PI * 0.5);
    const addBale = (bx: number, by: number, bz: number, ry = 0) => {
      const bg = new THREE.Group();
      bg.position.set(bx, by, bz);
      bg.rotation.y = ry;
      const b = new THREE.Mesh(baleGeo, hayMat);
      b.castShadow = castShadows;
      bg.add(b);
      for (const tx of [-0.09, 0.09]) {
        const tw = new THREE.Mesh(twineGeo, darkWoodMat);
        tw.position.x = tx;
        bg.add(tw);
      }
      group.add(bg);
    };
    addBale(-0.68, 0.186, -0.78, 0.1);
    addBale(-0.62, 0.45, -0.8, -0.18);
    addBale(-0.18, 0.186, -0.82, -0.06);

    // Framed wooden hay trough with plump layered hay mound
    const trough = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.76, 0.22, 0.34)), darkWoodMat);
    trough.position.set(0.48, 0.136, -0.78);
    trough.castShadow = castShadows;
    const tLip = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.8, 0.036, 0.38)), woodOakMat);
    tLip.position.set(0.48, 0.252, -0.78);
    const hayFill = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.22, 12, 8)), hayMat);
    hayFill.scale.set(1.62, 0.48, 0.66);
    hayFill.position.set(0.48, 0.26, -0.78);
    group.add(trough, tLip, hayFill);

    // Iron-hooped oak water barrel tub near right side
    const tub = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.245, 0.21, 0.24, 16)), woodOakMat);
    tub.position.set(1.02, 0.146, -0.2);
    tub.castShadow = castShadows;
    for (const [hy, hr] of [
      [0.09, 0.224],
      [0.21, 0.242],
    ]) {
      const hoop = new THREE.Mesh(t.geo(new THREE.TorusGeometry(hr, 0.011, 6, 18)), ironHoopMat);
      hoop.rotation.x = Math.PI * 0.5;
      hoop.position.set(1.02, hy, -0.2);
      group.add(hoop);
    }
    const tubWater = new THREE.Mesh(t.geo(new THREE.CircleGeometry(0.22, 16)), waterMat);
    tubWater.rotation.x = -Math.PI * 0.5;
    tubWater.position.set(1.02, 0.258, -0.2);
    group.add(tub, tubWater);

    const badge = buildCoopStatusBadge(t, 1.72);
    group.add(badge.badgeRoot);
    setStatusBadge = badge.setStatus;
    updateBadge = badge.update;
  } else if (kind === 'yard-lantern') {
    const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 8)), stoneMat);
    base.position.y = 0.08;
    base.castShadow = castShadows;
    const post = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.11, 1.18, 0.11)), darkWoodMat);
    post.position.y = 0.72;
    post.castShadow = castShadows;
    const arm = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.36, 0.075, 0.08)), darkWoodMat);
    arm.position.set(0.14, 1.24, 0);
    arm.castShadow = castShadows;
    const cap = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.16, 0.11, 6)), darkWoodMat);
    cap.position.set(0.24, 1.14, 0);
    const glass = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.1, 0.08, 0.2, 6)),
      t.mat(
        new THREE.MeshStandardMaterial({
          color: '#FFF6D4',
          emissive: '#FBBF24',
          emissiveIntensity: 1.0,
          roughness: 0.22,
        })
      )
    );
    glass.position.set(0.24, 0.99, 0);
    const bottomCap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.09, 0.05, 0.04, 6)), darkWoodMat);
    bottomCap.position.set(0.24, 0.87, 0);
    group.add(base, post, arm, cap, glass, bottomCap);
  } else if (kind === 'yard-flower-box') {
    const box = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.98, 0.34, 0.44)), woodOakMat);
    box.position.y = 0.17;
    box.castShadow = castShadows;
    const rim = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.04, 0.06, 0.5)), darkWoodMat);
    rim.position.y = 0.35;
    const soil = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(0.9, 0.05, 0.36)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#5A3A24', roughness: 0.95 }))
    );
    soil.position.y = 0.36;
    group.add(box, rim, soil);

    const bushGeo = t.geo(new THREE.DodecahedronGeometry(0.19, 0));
    const bloomGeo = t.geo(new THREE.SphereGeometry(0.06, 10, 8));
    const flowerCols = ['#F07FA8', '#F7D859', '#F07449', '#B78BE6'];
    const flowerMats = flowerCols.map((c) =>
      t.mat(new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }))
    );
    [-0.3, 0, 0.3].forEach((bx, i) => {
      const bush = new THREE.Mesh(bushGeo, foliageMat);
      bush.position.set(bx, 0.48, 0);
      bush.scale.set(1.15, 0.82, 0.95);
      bush.castShadow = castShadows;
      group.add(bush);
      for (let f = 0; f < 3; f++) {
        const fl = new THREE.Mesh(bloomGeo, flowerMats[(i + f) % flowerMats.length]);
        fl.position.set(bx + (f - 1) * 0.1, 0.59 + (f % 2) * 0.05, (f - 1) * 0.06);
        group.add(fl);
      }
    });
  } else if (kind === 'yard-bench') {
    const seat = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.24, 0.07, 0.44)), woodOakMat);
    seat.position.y = 0.38;
    seat.castShadow = castShadows;
    const back = new THREE.Mesh(t.geo(new THREE.BoxGeometry(1.24, 0.34, 0.06)), woodOakMat);
    back.position.set(0, 0.64, -0.19);
    back.rotation.x = -0.14;
    back.castShadow = castShadows;
    const legGeo = t.geo(new THREE.BoxGeometry(0.08, 0.38, 0.4));
    const armGeo = t.geo(new THREE.BoxGeometry(0.08, 0.06, 0.44));
    for (const lx of [-0.52, 0.52]) {
      const leg = new THREE.Mesh(legGeo, whiteTrimMat);
      leg.position.set(lx, 0.19, 0);
      leg.castShadow = castShadows;
      const arm = new THREE.Mesh(armGeo, whiteTrimMat);
      arm.position.set(lx, 0.54, 0);
      group.add(leg, arm);
    }
    group.add(seat, back);
  } else if (kind === 'yard-tea-table') {
    const top = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 18)), woodOakMat);
    top.position.y = 0.58;
    top.castShadow = castShadows;
    const stem = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.07, 0.09, 0.56, 12)), whiteTrimMat);
    stem.position.y = 0.28;
    stem.castShadow = castShadows;
    const foot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 14)), whiteTrimMat);
    foot.position.y = 0.03;
    const cup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.055, 0.045, 0.07, 10)), creamWallMat);
    cup.position.set(-0.1, 0.645, 0.06);
    const teapot = new THREE.Mesh(
      t.geo(new THREE.SphereGeometry(0.085, 12, 10)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#6FB8AA', roughness: 0.32 }))
    );
    teapot.position.set(0.08, 0.675, -0.04);
    group.add(top, stem, foot, cup, teapot);

    for (const sx of [-0.46, 0.46]) {
      const sTop = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 14)), woodOakMat);
      sTop.position.set(sx, 0.34, 0.12);
      sTop.castShadow = castShadows;
      const sLeg = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.06, 0.08, 0.32, 10)), whiteTrimMat);
      sLeg.position.set(sx, 0.16, 0.12);
      group.add(sTop, sLeg);
    }
  } else if (kind === 'yard-hedge-arch') {
    const postGeo = t.geo(new THREE.BoxGeometry(0.14, 1.32, 0.26));
    for (const px of [-0.66, 0.66]) {
      const p = new THREE.Mesh(postGeo, whiteTrimMat);
      p.position.set(px, 0.66, 0);
      p.castShadow = castShadows;
      group.add(p);
    }
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.66, 1.28, 0),
      new THREE.Vector3(-0.48, 1.78, 0),
      new THREE.Vector3(0, 1.98, 0),
      new THREE.Vector3(0.48, 1.78, 0),
      new THREE.Vector3(0.66, 1.28, 0),
    ]);
    const archTube = new THREE.Mesh(
      t.geo(new THREE.TubeGeometry(archCurve, 20, 0.08, 10, false)),
      whiteTrimMat
    );
    archTube.castShadow = castShadows;
    group.add(archTube);

    const leafGeo = t.geo(new THREE.DodecahedronGeometry(0.17, 0));
    const flowerGeo = t.geo(new THREE.SphereGeometry(0.058, 8, 6));
    const pinkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F07FA8', roughness: 0.5 }));
    const yelMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F7D859', roughness: 0.5 }));
    const samplePts = archCurve.getPoints(8);
    samplePts.forEach((pt, idx) => {
      const lf = new THREE.Mesh(leafGeo, foliageMat);
      lf.position.set(pt.x, pt.y + 0.04, (idx % 2 === 0 ? 1 : -1) * 0.08);
      lf.scale.set(1.15, 0.9, 1.15);
      lf.castShadow = castShadows;
      group.add(lf);
      if (idx % 2 === 0) {
        const fl = new THREE.Mesh(flowerGeo, idx % 4 === 0 ? pinkMat : yelMat);
        fl.position.set(pt.x, pt.y + 0.14, 0.16);
        group.add(fl);
      }
    });
  } else if (kind === 'yard-well') {
    const wall = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.48, 0.52, 0.48, 16)), stoneMat);
    wall.position.y = 0.24;
    wall.castShadow = castShadows;
    const rim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.46, 0.065, 10, 18)), stoneMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.48;
    const water = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.39, 0.39, 0.04, 14)), waterMat);
    water.position.y = 0.41;
    group.add(wall, rim, water);

    const pGeo = t.geo(new THREE.BoxGeometry(0.08, 0.96, 0.08));
    for (const px of [-0.42, 0.42]) {
      const p = new THREE.Mesh(pGeo, darkWoodMat);
      p.position.set(px, 0.92, 0);
      p.castShadow = castShadows;
      group.add(p);
    }
    const bar = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.035, 0.035, 0.96, 10)), woodOakMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.y = 1.02;
    const bucket = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.11, 0.09, 0.15, 10)), woodOakMat);
    bucket.position.y = 0.72;
    const roofGeo = t.geo(new THREE.BoxGeometry(1.06, 0.065, 0.56));
    const rf = new THREE.Mesh(roofGeo, barnRoofMat);
    rf.position.set(0, 1.5, 0.2);
    rf.rotation.x = 0.56;
    rf.castShadow = castShadows;
    const rb = new THREE.Mesh(roofGeo, barnRoofMat);
    rb.position.set(0, 1.5, -0.2);
    rb.rotation.x = -0.56;
    rb.castShadow = castShadows;
    group.add(bar, bucket, rf, rb);
  }

  const selectRect = makeSelectionRect(t, cat.width, cat.depth);
  group.add(selectRect);

  return {
    group,
    setSelected: (selected: boolean) => {
      selectRect.visible = selected;
    },
    setStatusBadge,
    setReadyBadge,
    updateBadge,
    dispose: t.dispose,
  };
}

export function buildFarmAnimalMesh(
  species: FarmAnimalSpecies,
  stage: FarmAnimalStage,
  isSick: boolean,
  castShadows = true
): FarmAnimalMeshHandle {
  const t = createTracker();
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  const headPivot = new THREE.Group();
  let tailPivot: THREE.Group | undefined;
  let sickBubble: THREE.Group | undefined;
  group.add(bodyPivot);

  const eyeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#1F1A17', roughness: 0.2 }));

  if (species === 'chicken') {
    const isBaby = stage === 'baby';
    const scale = isBaby ? 0.68 : 1.0;
    const mainColor = isSick ? '#9D5CE6' : isBaby ? '#FFE055' : '#FFFDF5';
    const wingColor = isSick ? '#8442CF' : isBaby ? '#F5CC3B' : '#F3ECE0';
    const combColor = isSick ? '#6B28B5' : '#E54848';
    const beakColor = isSick ? '#B58AE8' : '#F29A2E';

    const bodyMat = t.mat(new THREE.MeshStandardMaterial({ color: mainColor, roughness: 0.62 }));
    const wingMat = t.mat(new THREE.MeshStandardMaterial({ color: wingColor, roughness: 0.65 }));
    const combMat = t.mat(new THREE.MeshStandardMaterial({ color: combColor, roughness: 0.5 }));
    const beakMat = t.mat(new THREE.MeshStandardMaterial({ color: beakColor, roughness: 0.45 }));

    // Plump oval body
    const body = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.145, 16, 12)), bodyMat);
    body.scale.set(0.95, 0.92, 1.18);
    body.position.set(0, 0.21, 0);
    body.castShadow = castShadows;
    bodyPivot.add(body);

    // Folded wings
    const wingGeo = t.geo(new THREE.SphereGeometry(0.085, 12, 10));
    wingGeo.scale(0.45, 0.78, 1.12);
    for (const sgn of [-1, 1]) {
      const w = new THREE.Mesh(wingGeo, wingMat);
      w.position.set(sgn * 0.135, 0.22, -0.01);
      w.castShadow = castShadows;
      bodyPivot.add(w);
    }

    // Tail feather puff
    const tail = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.065, 0.14, 8)), wingMat);
    tail.position.set(0, 0.28, -0.17);
    tail.rotation.x = -0.65;
    tail.castShadow = castShadows;
    bodyPivot.add(tail);

    // Head
    headPivot.position.set(0, 0.34, 0.11);
    const head = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.105, 14, 12)), bodyMat);
    head.castShadow = castShadows;
    headPivot.add(head);

    const beak = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.036, 0.085, 8)), beakMat);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.01, 0.125);
    headPivot.add(beak);

    const eyeGeo = t.geo(new THREE.SphereGeometry(0.019, 8, 6));
    for (const sgn of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(sgn * 0.065, 0.02, 0.078);
      headPivot.add(eye);
    }

    if (!isBaby) {
      // Red scalloped comb & tiny wattle
      for (let i = 0; i < 3; i++) {
        const c = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.028 - i * 0.003, 8, 6)), combMat);
        c.position.set(0, 0.105 - i * 0.006, 0.03 - i * 0.034);
        headPivot.add(c);
      }
      const wattle = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.022, 8, 6)), combMat);
      wattle.position.set(0, -0.055, 0.095);
      headPivot.add(wattle);
    }
    bodyPivot.add(headPivot);

    // Legs
    const legGeo = t.geo(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8));
    for (const sgn of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, beakMat);
      leg.position.set(sgn * 0.055, 0.06, 0.01);
      group.add(leg);
    }

    group.scale.setScalar(scale);
  } else {
    // Dairy cow (baby calf or adult)
    const isBaby = stage === 'baby';
    const scale = isBaby ? 0.66 : 1.0;
    const coatColor = isSick ? '#A366EC' : '#FFFDF8';
    const spotColor = isSick ? '#6D28B8' : isBaby ? '#4A3F38' : '#2D2724';
    const snoutColor = isSick ? '#C69CF4' : '#F4B4BC';
    const hornColor = isSick ? '#D7B9F8' : '#EADBB8';

    const coatMat = t.mat(new THREE.MeshStandardMaterial({ color: coatColor, roughness: 0.68 }));
    const spotMat = t.mat(new THREE.MeshStandardMaterial({ color: spotColor, roughness: 0.72 }));
    const snoutMat = t.mat(new THREE.MeshStandardMaterial({ color: snoutColor, roughness: 0.52 }));
    const hornMat = t.mat(new THREE.MeshStandardMaterial({ color: hornColor, roughness: 0.45 }));

    // Plump torso
    const torso = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.32, 0.27, 0.48)), coatMat);
    torso.position.set(0, 0.34, 0);
    torso.castShadow = castShadows;
    bodyPivot.add(torso);

    // Rounded belly/back cap for cute softness
    const capGeo = t.geo(new THREE.SphereGeometry(0.16, 12, 10));
    capGeo.scale(1.02, 0.86, 1.48);
    const torsoSoft = new THREE.Mesh(capGeo, coatMat);
    torsoSoft.position.set(0, 0.34, 0);
    bodyPivot.add(torsoSoft);

    // Holstein cow spots
    const spotSpecs: Array<[number, number, number, number, number, number]> = [
      [-0.145, 0.36, -0.06, 0.04, 0.1, 0.13],
      [0.145, 0.35, 0.09, 0.04, 0.09, 0.11],
      [0.02, 0.465, -0.04, 0.12, 0.03, 0.13],
      [-0.08, 0.34, 0.16, 0.06, 0.07, 0.06],
    ];
    for (const [sx, sy, sz, rx, ry, rz] of spotSpecs) {
      const sp = new THREE.Mesh(t.geo(new THREE.SphereGeometry(1, 10, 8)), spotMat);
      sp.scale.set(rx, ry, rz);
      sp.position.set(sx, sy, sz);
      bodyPivot.add(sp);
    }

    if (!isBaby) {
      const udder = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.085, 10, 8)), snoutMat);
      udder.scale.set(1.0, 0.72, 1.15);
      udder.position.set(0, 0.2, -0.1);
      bodyPivot.add(udder);
    }

    // Head
    headPivot.position.set(0, 0.42, 0.28);
    const head = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.24, 0.22, 0.24)), coatMat);
    head.castShadow = castShadows;
    headPivot.add(head);

    const snout = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.23, 0.12, 0.13)), snoutMat);
    snout.position.set(0, -0.048, 0.14);
    snout.castShadow = castShadows;
    headPivot.add(snout);

    const nostrilGeo = t.geo(new THREE.SphereGeometry(0.016, 6, 6));
    const eyeGeo = t.geo(new THREE.SphereGeometry(0.024, 8, 6));
    for (const sgn of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(sgn * 0.078, 0.032, 0.118);
      const nos = new THREE.Mesh(nostrilGeo, spotMat);
      nos.position.set(sgn * 0.055, -0.042, 0.205);
      const ear = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.11, 0.055, 0.045)), spotMat);
      ear.position.set(sgn * 0.155, 0.055, -0.01);
      ear.rotation.z = sgn * -0.35;
      headPivot.add(eye, nos, ear);

      if (!isBaby) {
        const horn = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.024, 0.09, 8)), hornMat);
        horn.position.set(sgn * 0.088, 0.14, -0.03);
        horn.rotation.z = sgn * -0.4;
        headPivot.add(horn);
      }
    }
    bodyPivot.add(headPivot);

    // Swishing tail
    tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0.36, -0.24);
    const tailStr = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.014, 0.012, 0.22, 6)), coatMat);
    tailStr.position.y = -0.1;
    const tuft = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.032, 8, 6)), spotMat);
    tuft.position.y = -0.21;
    tailPivot.add(tailStr, tuft);
    bodyPivot.add(tailPivot);

    // 4 sturdy legs with hooves
    const legGeo = t.geo(new THREE.CylinderGeometry(0.042, 0.036, 0.22, 8));
    const hoofGeo = t.geo(new THREE.CylinderGeometry(0.038, 0.04, 0.05, 8));
    for (const lx of [-0.1, 0.1]) {
      for (const lz of [-0.15, 0.15]) {
        const leg = new THREE.Mesh(legGeo, coatMat);
        leg.position.set(lx, 0.12, lz);
        leg.castShadow = castShadows;
        const hoof = new THREE.Mesh(hoofGeo, spotMat);
        hoof.position.set(lx, 0.025, lz);
        group.add(leg, hoof);
      }
    }

    group.scale.setScalar(scale);
  }

  if (isSick) {
    sickBubble = new THREE.Group();
    sickBubble.name = 'select_sick_bubble';
    sickBubble.position.set(0, species === 'cow' ? 0.72 : 0.58, 0.08);
    const bMat = t.mat(
      new THREE.MeshStandardMaterial({
        color: '#C084FC',
        emissive: '#7E22CE',
        emissiveIntensity: 0.55,
        roughness: 0.25,
      })
    );
    const b1 = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.042, 10, 8)), bMat);
    const b2 = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.026, 8, 6)), bMat);
    b2.position.set(0.06, 0.05, 0);
    sickBubble.add(b1, b2);
    group.add(sickBubble);
  }

  return {
    group,
    bodyPivot,
    headPivot,
    tailPivot,
    sickBubble,
    dispose: t.dispose,
  };
}

export function animateFarmAnimal(
  handle: FarmAnimalMeshHandle,
  elapsed: number,
  isSick: boolean,
  isWalking: boolean,
  seed: number
) {
  const phase = elapsed + seed;
  if (isSick) {
    handle.bodyPivot.position.y = Math.sin(phase * 1.4) * 0.006;
    handle.headPivot.rotation.x = 0.28 + Math.sin(phase * 1.6) * 0.05;
    handle.headPivot.rotation.y = Math.sin(phase * 0.9) * 0.06;
    if (handle.sickBubble) {
      handle.sickBubble.position.y =
        (handle.tailPivot ? 0.72 : 0.58) + Math.sin(phase * 3.0) * 0.035;
      handle.sickBubble.rotation.y = phase * 1.5;
    }
    return;
  }

  if (isWalking) {
    handle.bodyPivot.position.y = Math.abs(Math.sin(phase * 8.5)) * 0.022;
    handle.bodyPivot.rotation.z = Math.sin(phase * 8.5) * 0.05;
    handle.headPivot.rotation.x = Math.sin(phase * 4.2) * 0.08;
    handle.headPivot.rotation.y = 0;
  } else {
    handle.bodyPivot.position.y = Math.sin(phase * 2.2) * 0.008;
    handle.bodyPivot.rotation.z = 0;
    // Occasional cute gentle peck / graze dip
    const peck = Math.max(0, Math.sin(phase * 1.15) - 0.72) * 1.6;
    handle.headPivot.rotation.x = peck * 0.55;
    handle.headPivot.rotation.y = Math.sin(phase * 0.85) * 0.22;
  }

  if (handle.tailPivot) {
    handle.tailPivot.rotation.z = Math.sin(phase * 3.2) * 0.28;
  }
}

export function buildFarmProductPreview(
  kind: FarmProductKind | FarmSupplyKind
): FarmPreviewHandle {
  const t = createTracker();
  const group = new THREE.Group();

  if (kind === 'egg') {
    const nestMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E2B659', roughness: 0.92 }));
    const nest = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.18, 0.055, 10, 18)), nestMat);
    nest.rotation.x = Math.PI / 2;
    nest.position.y = 0.06;
    const nestBase = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.17, 0.14, 0.05, 14)), nestMat);
    nestBase.position.y = 0.03;
    const eggMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFF7E2', roughness: 0.24 }));
    const egg1 = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.11, 16, 14)), eggMat);
    egg1.scale.set(0.84, 1.18, 0.84);
    egg1.position.set(-0.06, 0.17, 0.02);
    egg1.rotation.z = 0.2;
    const egg2 = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.105, 16, 14)), eggMat);
    egg2.scale.set(0.84, 1.18, 0.84);
    egg2.position.set(0.075, 0.16, -0.03);
    egg2.rotation.z = -0.25;
    group.add(nestBase, nest, egg1, egg2);
  } else if (kind === 'milk') {
    const glassMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.16 }));
    const labelMat = t.mat(new THREE.MeshStandardMaterial({ color: '#60A5FA', roughness: 0.45 }));
    const capMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.32 }));
    const body = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.125, 0.135, 0.28, 18)), glassMat);
    body.position.y = 0.14;
    const label = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.131, 0.134, 0.11, 18)), labelMat);
    label.position.y = 0.14;
    const shoulder = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.068, 0.125, 0.09, 16)), glassMat);
    shoulder.position.y = 0.325;
    const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.078, 0.078, 0.055, 14)), capMat);
    cap.position.y = 0.395;
    group.add(body, label, shoulder, cap);
  } else if (kind === 'chickenFeed' || kind === 'cowFeed') {
    const isChicken = kind === 'chickenFeed';
    const sackMat = t.mat(
      new THREE.MeshStandardMaterial({
        color: isChicken ? '#D8A866' : '#C9C49E',
        roughness: 0.88,
      })
    );
    const ropeMat = t.mat(
      new THREE.MeshStandardMaterial({
        color: isChicken ? '#D9534F' : '#2563EB',
        roughness: 0.55,
      })
    );
    const badgeMat = t.mat(
      new THREE.MeshStandardMaterial({
        color: isChicken ? '#F5C83D' : '#3AB553',
        roughness: 0.62,
      })
    );
    const ringMat = t.mat(
      new THREE.MeshStandardMaterial({
        color: '#FFF9EC',
        roughness: 0.72,
      })
    );
    const sack = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.2, 16, 14)), sackMat);
    sack.scale.set(1.0, 1.15, 0.78);
    sack.position.y = 0.21;
    const tie = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.105, 0.024, 8, 14)), ropeMat);
    tie.rotation.x = Math.PI / 2;
    tie.position.y = 0.38;
    const frill = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.15, 0.09, 0.09, 12)), sackMat);
    frill.position.y = 0.43;
    const ring = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.088, 0.088, 0.016, 14)), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.21, 0.15);
    const badge = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.068, 0.068, 0.024, 14)), badgeMat);
    badge.rotation.x = Math.PI / 2;
    badge.position.set(0, 0.21, 0.154);
    group.add(sack, tie, frill, ring, badge);
    if (isChicken) {
      // Tiny golden grain ear pips on badge
      const pipMat = t.mat(new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.6 }));
      for (const [px, py] of [
        [0, 0.24],
        [-0.024, 0.21],
        [0.024, 0.21],
        [0, 0.18],
      ] as const) {
        const pip = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.015, 8, 6)), pipMat);
        pip.position.set(px, py, 0.168);
        group.add(pip);
      }
    } else {
      // Tiny 3-leaf clover pips on badge
      const cloverMat = t.mat(new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.6 }));
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
        const lf = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.02, 8, 6)), cloverMat);
        lf.position.set(Math.cos(a) * 0.024, 0.21 + Math.sin(a) * 0.024, 0.168);
        group.add(lf);
      }
    }
  } else {
    // Veterinary medicine vial
    const vialMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E0F7FA', roughness: 0.18 }));
    const liquidMat = t.mat(new THREE.MeshStandardMaterial({ color: '#26C6DA', roughness: 0.22 }));
    const capMat = t.mat(new THREE.MeshStandardMaterial({ color: '#10B981', roughness: 0.35 }));
    const crossMat = t.mat(new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.4 }));
    const vial = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.115, 0.115, 0.26, 16)), vialMat);
    vial.position.y = 0.13;
    const liq = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.1, 0.1, 0.16, 14)), liquidMat);
    liq.position.y = 0.1;
    const cap = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.09, 0.09, 0.075, 14)), capMat);
    cap.position.y = 0.295;
    const c1 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.1, 0.032, 0.02)), crossMat);
    c1.position.set(0, 0.145, 0.112);
    const c2 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.032, 0.1, 0.02)), crossMat);
    c2.position.set(0, 0.145, 0.112);
    group.add(vial, liq, cap, c1, c2);
  }

  return { group, dispose: t.dispose };
}

/**
 * Builds lush stylized 3D crop meshes (mounted on terracotta-pot soil at y = 0.315,
 * and also used in the 3D thumbnail studio for the radial seed picker & Farm Bag).
 */
export function buildCropStageMesh(
  cropKind: CropKind,
  stage: CropStage,
  castShadows = true
): FarmPreviewHandle {
  const t = createTracker();
  const group = new THREE.Group();

  const sproutMat = t.mat(new THREE.MeshStandardMaterial({ color: '#65C445', roughness: 0.52 }));
  const leafMidMat = t.mat(new THREE.MeshStandardMaterial({ color: '#45A33A', roughness: 0.56 }));
  const leafDeepMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2B7D35', roughness: 0.6 }));
  const leafBrightMat = t.mat(new THREE.MeshStandardMaterial({ color: '#78D456', roughness: 0.5 }));
  const stemMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4F9E3C', roughness: 0.62 }));

  const soilMossMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4A7D32', roughness: 0.85 }));

  if (stage === 'seedling') {
    // Grounded subtle moss & rich soil tufts so young plants never look bare or floating
    const tuftGeo = t.geo(new THREE.DodecahedronGeometry(0.036, 0));
    for (let m = 0; m < 5; m++) {
      const ma = (m / 5) * Math.PI * 2 + 0.4;
      const mf = new THREE.Mesh(tuftGeo, m % 2 === 0 ? soilMossMat : leafDeepMat);
      mf.position.set(Math.cos(ma) * 0.085, 0.012, Math.sin(ma) * 0.085);
      mf.scale.set(1.2, 0.45, 1.0);
      group.add(mf);
    }

    if (
      cropKind === 'scallion' ||
      cropKind === 'wheat' ||
      cropKind === 'sticky-rice' ||
      cropKind === 'sugarcane'
    ) {
      const isCane = cropKind === 'sugarcane';
      const bladeCount = isCane ? 8 : 11;
      const bladeH = isCane ? 0.16 : cropKind === 'scallion' ? 0.17 : 0.15;
      const bladeGeo = t.geo(new THREE.ConeGeometry(isCane ? 0.016 : 0.011, bladeH, 7));
      bladeGeo.translate(0, bladeH * 0.5, 0);
      for (let i = 0; i < bladeCount; i++) {
        const ring = i < 4 ? 0.018 : 0.052 + (i % 2) * 0.018;
        const a = (i / bladeCount) * Math.PI * 2 + (i % 2) * 0.25;
        const pivot = new THREE.Group();
        pivot.position.set(Math.cos(a) * ring, 0.0, Math.sin(a) * ring);
        pivot.rotation.y = -a;
        pivot.rotation.z = -(i < 4 ? 0.14 : 0.28 + (i % 3) * 0.09);
        const blade = new THREE.Mesh(
          bladeGeo,
          i % 3 === 0 ? leafBrightMat : i % 3 === 1 ? sproutMat : leafMidMat
        );
        blade.scale.set(isCane ? 1.15 : 0.9, 0.72 + (i % 3) * 0.22, isCane ? 0.75 : 0.9);
        blade.castShadow = castShadows;
        pivot.add(blade);
        group.add(pivot);
      }
      if (isCane) {
        const shootMat = t.mat(new THREE.MeshStandardMaterial({ color: '#8BC95E', roughness: 0.48 }));
        for (const [sx, sz, sh] of [[-0.025, 0.015, 0.12], [0.028, -0.018, 0.09]] as const) {
          const st = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.012, 0.016, sh, 8)), shootMat);
          st.position.set(sx, sh * 0.5, sz);
          st.castShadow = castShadows;
          group.add(st);
        }
      }
    } else if (cropKind === 'dong-leaf' || cropKind === 'lotus') {
      // Unfurling baby rolled leaf shoots + miniature cupped pads
      const padGeo = t.geo(new THREE.SphereGeometry(0.058, 12, 8));
      padGeo.scale(cropKind === 'dong-leaf' ? 0.85 : 1.05, 0.22, cropKind === 'dong-leaf' ? 1.38 : 1.05);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.35;
        const h = 0.08 + (i % 2) * 0.035;
        const st = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.012, h, 7)), stemMat);
        st.position.set(Math.cos(a) * 0.028, h * 0.5, Math.sin(a) * 0.028);
        st.rotation.z = -Math.cos(a) * 0.28;
        st.rotation.x = Math.sin(a) * 0.28;
        st.castShadow = castShadows;
        const lf = new THREE.Mesh(padGeo, i % 2 === 0 ? leafMidMat : sproutMat);
        lf.position.set(Math.cos(a) * 0.062, h + 0.008, Math.sin(a) * 0.062);
        lf.rotation.y = -a + Math.PI / 2;
        lf.rotation.x = 0.48;
        lf.castShadow = castShadows;
        group.add(st, lf);
      }
      // Central unfurling leaf cone
      const curl = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.018, 0.13, 8)), leafBrightMat);
      curl.position.set(0, 0.07, 0);
      curl.rotation.z = 0.14;
      group.add(curl);
    } else {
      // Tomato & Strawberry: lush multi-stem baby rosettes with serrated-feel leaf clusters
      const leafGeo = t.geo(new THREE.SphereGeometry(0.056, 10, 8));
      leafGeo.scale(1.38, 0.32, 0.88);
      const count = cropKind === 'strawberry' ? 8 : 7;
      for (let i = 0; i < count; i++) {
        const tier = i < 4 ? 0 : 1;
        const a = (i / (tier === 0 ? 4 : count - 4)) * Math.PI * 2 + tier * 0.55;
        const h = tier === 0 ? 0.055 : 0.115;
        const r = tier === 0 ? 0.055 : 0.026;
        const st = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.007, 0.01, h, 6)), stemMat);
        st.position.set(Math.cos(a) * (r * 0.45), h * 0.5, Math.sin(a) * (r * 0.45));
        st.rotation.z = -Math.cos(a) * 0.25;
        st.rotation.x = Math.sin(a) * 0.25;
        const lf = new THREE.Mesh(
          leafGeo,
          tier === 0 ? leafMidMat : i % 2 === 0 ? leafBrightMat : sproutMat
        );
        lf.position.set(Math.cos(a) * r, h + 0.006, Math.sin(a) * r);
        lf.rotation.y = -a;
        lf.rotation.z = tier === 0 ? -0.35 : -0.22;
        lf.scale.setScalar(tier === 0 ? 1.0 : 0.78);
        lf.castShadow = castShadows;
        group.add(st, lf);
      }
      if (cropKind === 'tomato') {
        const miniStake = new THREE.Mesh(
          t.geo(new THREE.CylinderGeometry(0.011, 0.014, 0.24, 6)),
          t.mat(new THREE.MeshStandardMaterial({ color: '#B58D54', roughness: 0.85 }))
        );
        miniStake.position.set(0.02, 0.12, -0.02);
        group.add(miniStake);
      }
    }
    return { group, dispose: t.dispose };
  }

  if (stage === 'growing') {
    if (cropKind === 'scallion') {
      const bulbMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F7F5EA', roughness: 0.58 }));
      for (let i = 0; i < 10; i++) {
        const r = i === 0 ? 0 : 0.042 + (i % 2) * 0.028;
        const a = (i / 9) * Math.PI * 2 + 0.2;
        const h = 0.22 + (i % 3) * 0.055;
        const pivot = new THREE.Group();
        pivot.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
        pivot.rotation.y = -a;
        pivot.rotation.z = -(i === 0 ? 0.05 : 0.18 + (i % 2) * 0.14);
        const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.013, 0.017, 0.055, 8)), bulbMat);
        base.position.y = 0.027;
        const shaft = new THREE.Mesh(
          t.geo(new THREE.CylinderGeometry(0.01, 0.013, h, 8)),
          i % 2 === 0 ? leafMidMat : sproutMat
        );
        shaft.position.y = 0.05 + h * 0.5;
        shaft.castShadow = castShadows;
        const tip = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.01, 0.06, 7)), leafBrightMat);
        tip.position.y = 0.05 + h + 0.03;
        pivot.add(base, shaft, tip);
        group.add(pivot);
      }
    } else if (cropKind === 'wheat' || cropKind === 'sticky-rice') {
      const greenTipMat = t.mat(
        new THREE.MeshStandardMaterial({
          color: cropKind === 'wheat' ? '#A4C847' : '#8AD151',
          roughness: 0.58,
        })
      );
      const bladeGeo = t.geo(new THREE.ConeGeometry(0.017, 0.28, 6));
      bladeGeo.scale(0.55, 1, 1);
      for (let i = 0; i < 14; i++) {
        const tier = i < 6 ? 0 : 1;
        const a = (i / (tier === 0 ? 6 : 8)) * Math.PI * 2 + tier * 0.35;
        const r = tier === 0 ? 0.032 : 0.068 + (i % 2) * 0.018;
        const b = new THREE.Mesh(
          bladeGeo,
          tier === 0 ? greenTipMat : i % 2 === 0 ? leafMidMat : leafDeepMat
        );
        b.scale.y = (tier === 0 ? 1.08 : 0.88) + (i % 3) * 0.1;
        b.position.set(Math.cos(a) * r, 0.11 * b.scale.y, Math.sin(a) * r);
        b.rotation.y = -a + Math.PI / 2;
        b.rotation.x = tier === 0 ? 0.22 : 0.48 + (i % 2) * 0.14;
        b.castShadow = castShadows;
        group.add(b);
      }
      // Early green grain buds emerging at center
      const budGeo = t.geo(new THREE.SphereGeometry(0.018, 7, 6));
      budGeo.scale(0.85, 1.55, 0.85);
      for (let k = 0; k < 5; k++) {
        const ka = (k / 5) * Math.PI * 2;
        const bud = new THREE.Mesh(budGeo, greenTipMat);
        bud.position.set(Math.cos(ka) * 0.035, 0.27 + (k % 2) * 0.04, Math.sin(ka) * 0.035);
        bud.rotation.z = -Math.cos(ka) * 0.24;
        group.add(bud);
      }
    } else if (cropKind === 'sugarcane') {
      const caneMat = t.mat(new THREE.MeshStandardMaterial({ color: '#78BD4E', roughness: 0.48 }));
      const nodeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#97B85A', roughness: 0.56 }));
      const bladeGeo = t.geo(new THREE.ConeGeometry(0.022, 0.24, 5));
      bladeGeo.scale(0.38, 1, 1);
      for (const [cx, cz, h, rz, rx] of [
        [-0.045, 0.025, 0.34, 0.08, -0.05],
        [0.048, 0.015, 0.31, -0.08, -0.04],
        [0.0, -0.045, 0.38, 0.02, 0.08],
      ] as const) {
        const cg = new THREE.Group();
        cg.position.set(cx, 0, cz);
        cg.rotation.set(rx, 0, rz);
        const st = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.019, 0.024, h, 9)), caneMat);
        st.position.y = h * 0.5;
        st.castShadow = castShadows;
        cg.add(st);
        for (let ny = 0.09; ny < h - 0.04; ny += 0.1) {
          const ring = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.022, 0.0045, 5, 10)), nodeMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.y = ny;
          cg.add(ring);
        }
        for (let l = 0; l < 4; l++) {
          const la = (l / 4) * Math.PI * 2 + 0.3;
          const lf = new THREE.Mesh(bladeGeo, l % 2 === 0 ? leafMidMat : leafBrightMat);
          lf.position.set(Math.cos(la) * 0.06, h + 0.01, Math.sin(la) * 0.06);
          lf.rotation.y = -la + Math.PI / 2;
          lf.rotation.x = 0.92;
          lf.castShadow = castShadows;
          cg.add(lf);
        }
        group.add(cg);
      }
    } else if (cropKind === 'dong-leaf') {
      const dongMidMat = t.mat(new THREE.MeshStandardMaterial({ color: '#27883E', roughness: 0.38 }));
      const veinMat = t.mat(new THREE.MeshStandardMaterial({ color: '#8DE07A', roughness: 0.45 }));
      const bladeGeo = t.geo(new THREE.SphereGeometry(0.088, 12, 8));
      bladeGeo.scale(0.68, 0.14, 1.48);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const h = 0.16 + (i % 2) * 0.05;
        const pivot = new THREE.Group();
        pivot.position.set(Math.cos(a) * 0.02, 0, Math.sin(a) * 0.02);
        pivot.rotation.y = -a + Math.PI / 2;
        const st = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.009, 0.013, h, 7)), stemMat);
        st.position.set(0, h * 0.5, 0.025);
        st.rotation.x = 0.25;
        st.castShadow = castShadows;
        const lf = new THREE.Mesh(bladeGeo, i % 2 === 0 ? dongMidMat : leafMidMat);
        lf.position.set(0, h + 0.025, 0.095);
        lf.rotation.x = 0.58;
        lf.castShadow = castShadows;
        const vein = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.003, 0.006, 0.21, 5)), veinMat);
        vein.rotation.x = Math.PI * 0.5 + 0.58;
        vein.position.set(0, h + 0.032, 0.095);
        pivot.add(st, lf, vein);
        group.add(pivot);
      }
    } else if (cropKind === 'lotus') {
      const padMat = t.mat(new THREE.MeshStandardMaterial({ color: '#338C4E', roughness: 0.48 }));
      const budPinkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F48FB1', roughness: 0.38 }));
      const padGeo = t.geo(new THREE.CylinderGeometry(0.115, 0.078, 0.02, 16, 1, false, 0.2, Math.PI * 1.88));
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const h = 0.17 + (i % 2) * 0.055;
        const st = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.009, 0.013, h, 7)), stemMat);
        st.position.set(Math.cos(a) * 0.042, h * 0.5, Math.sin(a) * 0.042);
        st.rotation.z = -Math.cos(a) * 0.3;
        st.rotation.x = Math.sin(a) * 0.3;
        st.castShadow = castShadows;
        const pad = new THREE.Mesh(padGeo, i % 2 === 0 ? padMat : leafMidMat);
        pad.position.set(Math.cos(a) * 0.095, h + 0.01, Math.sin(a) * 0.095);
        pad.rotation.y = -a;
        pad.rotation.z = -0.22;
        pad.castShadow = castShadows;
        group.add(st, pad);
      }
      // Emerging tight pink lotus bud
      const bStem = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.01, 0.013, 0.32, 7)), stemMat);
      bStem.position.y = 0.16;
      const bud = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.038, 10, 8)), budPinkMat);
      bud.scale.set(0.75, 1.5, 0.75);
      bud.position.y = 0.33;
      bud.castShadow = castShadows;
      group.add(bStem, bud);
    } else if (cropKind === 'strawberry') {
      const petalMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.4 }));
      const pollenMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.48 }));
      const leafGeo = t.geo(new THREE.SphereGeometry(0.074, 10, 8));
      leafGeo.scale(1.24, 0.28, 0.9);
      for (let i = 0; i < 9; i++) {
        const tier = i < 5 ? 0 : 1;
        const a = (i / (tier === 0 ? 5 : 4)) * Math.PI * 2 + tier * 0.48;
        const r = tier === 0 ? 0.095 : 0.045;
        const lf = new THREE.Mesh(leafGeo, tier === 0 ? leafDeepMat : leafMidMat);
        lf.position.set(Math.cos(a) * r, tier === 0 ? 0.07 : 0.135, Math.sin(a) * r);
        lf.rotation.y = -a;
        lf.rotation.z = tier === 0 ? -0.38 : -0.2;
        lf.castShadow = castShadows;
        group.add(lf);
      }
      // Cute white blossoms signaling fruit soon
      const pGeo = t.geo(new THREE.SphereGeometry(0.016, 7, 6));
      pGeo.scale(1, 0.35, 1);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.6;
        const fg = new THREE.Group();
        fg.position.set(Math.cos(a) * 0.082, 0.175 + (i % 2) * 0.02, Math.sin(a) * 0.082);
        for (let p = 0; p < 5; p++) {
          const pa = (p / 5) * Math.PI * 2;
          const pet = new THREE.Mesh(pGeo, petalMat);
          pet.position.set(Math.cos(pa) * 0.018, 0, Math.sin(pa) * 0.018);
          fg.add(pet);
        }
        fg.add(new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.012, 6, 6)), pollenMat));
        group.add(fg);
      }
    } else {
      // Tomato growing: stake + layered foliage + tiny green baby tomatoes
      const stakeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#B0874E', roughness: 0.8 }));
      const greenTomMat = t.mat(new THREE.MeshStandardMaterial({ color: '#8ED147', roughness: 0.32 }));
      const stake = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.014, 0.017, 0.44, 7)), stakeMat);
      stake.position.y = 0.22;
      stake.castShadow = castShadows;
      group.add(stake);
      const puffGeo = t.geo(new THREE.DodecahedronGeometry(0.088, 1));
      const leafSpots: Array<[number, number, number, number]> = [
        [0, 0.12, 0, 1.15],
        [-0.07, 0.16, 0.05, 0.92],
        [0.075, 0.16, 0.04, 0.92],
        [0.02, 0.19, -0.07, 0.95],
        [-0.045, 0.26, -0.02, 0.85],
        [0.048, 0.27, 0.025, 0.82],
      ];
      leafSpots.forEach(([lx, ly, lz, sc], idx) => {
        const p = new THREE.Mesh(puffGeo, idx % 2 === 0 ? leafDeepMat : leafMidMat);
        p.position.set(lx, ly, lz);
        p.scale.set(sc * 1.1, sc * 0.84, sc * 1.1);
        p.castShadow = castShadows;
        group.add(p);
      });
      const tinyTomGeo = t.geo(new THREE.SphereGeometry(0.032, 10, 8));
      for (const [tx, ty, tz] of [[-0.09, 0.15, 0.08], [0.09, 0.19, 0.075], [0, 0.25, 0.1]] as const) {
        const gt = new THREE.Mesh(tinyTomGeo, greenTomMat);
        gt.position.set(tx, ty, tz);
        gt.castShadow = castShadows;
        group.add(gt);
      }
    }
    return { group, dispose: t.dispose };
  }

  // ==================== MATURE LUSH 3D CROPS ====================
  if (cropKind === 'scallion') {
    const bulbMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FAF8F0', roughness: 0.55 }));
    const tipMat = t.mat(new THREE.MeshStandardMaterial({ color: '#6CD44E', roughness: 0.44 }));
    for (let i = 0; i < 9; i++) {
      const ring = i === 0 ? 0 : 0.048 + (i % 2) * 0.034;
      const ang = (i / 8) * Math.PI * 2 + 0.2;
      const h = i === 0 ? 0.5 : 0.38 + (i % 3) * 0.055;
      const tilt = i === 0 ? 0.04 : 0.22 + (i % 2) * 0.14;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(ang) * ring, 0, Math.sin(ang) * ring);
      pivot.rotation.y = -ang;
      pivot.rotation.z = -tilt;

      const whiteBase = new THREE.Mesh(
        t.geo(new THREE.CylinderGeometry(0.016, 0.022, 0.1, 8)),
        bulbMat
      );
      whiteBase.position.y = 0.05;
      const greenMid = new THREE.Mesh(
        t.geo(new THREE.CylinderGeometry(0.013, 0.016, h * 0.58, 8)),
        i % 2 === 0 ? leafMidMat : tipMat
      );
      greenMid.position.y = 0.095 + h * 0.29;
      greenMid.castShadow = castShadows;
      const topTip = new THREE.Mesh(
        t.geo(new THREE.ConeGeometry(0.013, h * 0.28, 8)),
        tipMat
      );
      topTip.position.y = 0.095 + h * 0.58 + h * 0.14;
      topTip.rotation.z = -0.18;
      topTip.castShadow = castShadows;
      pivot.add(whiteBase, greenMid, topTip);
      group.add(pivot);
    }
    return { group, dispose: t.dispose };
  }

  if (cropKind === 'wheat') {
    const strawMat = t.mat(new THREE.MeshStandardMaterial({ color: '#DDB142', roughness: 0.72 }));
    const grainMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F9D35C', roughness: 0.48 }));
    const leafGoldMat = t.mat(new THREE.MeshStandardMaterial({ color: '#C59B34', roughness: 0.74 }));
    const beadGeo = t.geo(new THREE.SphereGeometry(0.022, 8, 6));
    beadGeo.scale(0.85, 1.45, 0.85);

    for (let i = 0; i < 11; i++) {
      const isCenter = i === 0;
      const ang = (i / 10) * Math.PI * 2 + 0.15;
      const r = isCenter ? 0 : 0.04 + (i % 3) * 0.026;
      const h = isCenter ? 0.46 : 0.34 + (i % 3) * 0.05;
      const tilt = isCenter ? 0.05 : 0.2 + (i % 3) * 0.1;

      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
      pivot.rotation.y = -ang;
      pivot.rotation.z = -tilt;

      const stalk = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.008, 0.011, h, 6)), strawMat);
      stalk.position.y = h * 0.5;
      stalk.castShadow = castShadows;
      pivot.add(stalk);

      // Plump beaded golden wheat ear nodding slightly outward
      const ear = new THREE.Group();
      ear.position.set(0, h, 0);
      ear.rotation.z = -0.32;
      for (let k = 0; k < 5; k++) {
        for (const sgn of [-1, 1]) {
          const bead = new THREE.Mesh(beadGeo, grainMat);
          bead.position.set(sgn * 0.016, k * 0.028, (k % 2 === 0 ? 1 : -1) * 0.006);
          bead.rotation.z = sgn * -0.45;
          bead.castShadow = castShadows;
          ear.add(bead);
        }
      }
      const crown = new THREE.Mesh(beadGeo, grainMat);
      crown.position.y = 5 * 0.028;
      ear.add(crown);
      pivot.add(ear);

      if (i % 2 === 1) {
        const bl = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.018, 0.18, 5)), leafGoldMat);
        bl.position.set(0.04, h * 0.42, 0);
        bl.rotation.z = -0.88;
        pivot.add(bl);
      }
      group.add(pivot);
    }
    return { group, dispose: t.dispose };
  }

  if (cropKind === 'sticky-rice') {
    const riceGoldMat = t.mat(new THREE.MeshStandardMaterial({ color: '#EEDB6C', roughness: 0.54 }));
    const riceStemMat = t.mat(new THREE.MeshStandardMaterial({ color: '#78B647', roughness: 0.64 }));
    const bladeGeo = t.geo(new THREE.ConeGeometry(0.022, 0.36, 5));
    bladeGeo.scale(0.45, 1, 1);
    const grainGeo = t.geo(new THREE.SphereGeometry(0.019, 8, 6));
    grainGeo.scale(0.82, 1.38, 0.82);

    // Lush emerald rice-grass tuft at base
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const b = new THREE.Mesh(bladeGeo, i % 2 === 0 ? leafDeepMat : leafMidMat);
      b.position.set(Math.cos(a) * 0.055, 0.13, Math.sin(a) * 0.055);
      b.rotation.y = -a + Math.PI / 2;
      b.rotation.x = 0.58 + (i % 2) * 0.16;
      b.castShadow = castShadows;
      group.add(b);
    }

    // 8 graceful drooping golden sticky-rice panicles
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.25;
      const r = 0.035 + (i % 2) * 0.022;
      const h = 0.38 + (i % 3) * 0.04;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      pivot.rotation.y = -a;

      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.04, h * 0.68, 0),
        new THREE.Vector3(0.14, h * 0.98, 0),
        new THREE.Vector3(0.24, h * 0.72, 0),
      ]);
      const st = new THREE.Mesh(t.geo(new THREE.TubeGeometry(curve, 12, 0.008, 6, false)), riceStemMat);
      st.castShadow = castShadows;
      pivot.add(st);

      for (let k = 0; k < 6; k++) {
        const u = 0.48 + (k / 5) * 0.5;
        const pt = curve.getPoint(u);
        for (const dz of [-0.015, 0.015]) {
          const g = new THREE.Mesh(grainGeo, riceGoldMat);
          g.position.set(pt.x, pt.y - 0.008, dz);
          g.rotation.z = 0.5;
          g.castShadow = castShadows;
          pivot.add(g);
        }
      }
      group.add(pivot);
    }
    return { group, dispose: t.dispose };
  }

  if (cropKind === 'tomato') {
    const stakeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#B0874E', roughness: 0.8 }));
    const tomatoMat = t.mat(new THREE.MeshStandardMaterial({ color: '#EC362C', roughness: 0.2 }));
    const calyxMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2F8232', roughness: 0.55 }));

    const stake = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.016, 0.02, 0.58, 7)), stakeMat);
    stake.position.y = 0.29;
    stake.castShadow = castShadows;
    group.add(stake);

    const bushGeo = t.geo(new THREE.DodecahedronGeometry(0.115, 1));
    const bushSpecs: Array<[number, number, number, number]> = [
      [0, 0.16, 0, 1.25],
      [-0.085, 0.22, 0.06, 0.95],
      [0.09, 0.21, 0.04, 0.95],
      [0.02, 0.24, -0.085, 1.0],
      [-0.06, 0.34, -0.03, 0.9],
      [0.065, 0.35, 0.02, 0.88],
      [0, 0.44, 0, 0.82],
    ];
    bushSpecs.forEach(([bx, by, bz, sc], idx) => {
      const m = new THREE.Mesh(bushGeo, idx % 2 === 0 ? leafDeepMat : leafMidMat);
      m.position.set(bx, by, bz);
      m.scale.set(sc * 1.1, sc * 0.86, sc * 1.1);
      m.castShadow = castShadows;
      group.add(m);
    });

    const tomGeo = t.geo(new THREE.SphereGeometry(0.056, 12, 10));
    tomGeo.scale(1.06, 0.92, 1.06);
    const calGeo = t.geo(new THREE.ConeGeometry(0.028, 0.02, 5));
    const tomSpots: Array<[number, number, number]> = [
      [-0.125, 0.17, 0.11],
      [0.12, 0.19, 0.105],
      [0.0, 0.27, 0.145],
      [-0.135, 0.32, -0.05],
      [0.135, 0.31, -0.06],
      [-0.02, 0.21, -0.145],
      [0.03, 0.43, 0.095],
    ];
    for (const [tx, ty, tz] of tomSpots) {
      const tom = new THREE.Mesh(tomGeo, tomatoMat);
      tom.position.set(tx, ty, tz);
      tom.castShadow = castShadows;
      const cal = new THREE.Mesh(calGeo, calyxMat);
      cal.position.set(tx, ty + 0.052, tz);
      group.add(tom, cal);
    }
    return { group, dispose: t.dispose };
  }

  if (cropKind === 'strawberry') {
    const berryMat = t.mat(new THREE.MeshStandardMaterial({ color: '#EA264D', roughness: 0.22 }));
    const petalMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.42 }));
    const pollenMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.5 }));
    const leafGeo = t.geo(new THREE.SphereGeometry(0.088, 10, 8));
    leafGeo.scale(1.22, 0.28, 0.92);

    // Rich lush rosette spilling slightly over pot edge
    for (let i = 0; i < 10; i++) {
      const tier = i < 6 ? 0 : 1;
      const a = (i / (tier === 0 ? 6 : 4)) * Math.PI * 2 + tier * 0.45;
      const r = tier === 0 ? 0.115 : 0.055;
      const lf = new THREE.Mesh(leafGeo, tier === 0 ? leafDeepMat : leafMidMat);
      lf.position.set(Math.cos(a) * r, tier === 0 ? 0.085 : 0.165, Math.sin(a) * r);
      lf.rotation.y = -a;
      lf.rotation.z = tier === 0 ? -0.42 : -0.25;
      lf.castShadow = castShadows;
      group.add(lf);
    }

    // Plump heart-shaped ruby strawberries with leafy caps
    const berryPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.028, 0.025),
      new THREE.Vector2(0.048, 0.068),
      new THREE.Vector2(0.044, 0.098),
      new THREE.Vector2(0.0, 0.106),
    ];
    const berryGeo = t.geo(new THREE.LatheGeometry(berryPts, 12));
    const capGeo = t.geo(new THREE.CylinderGeometry(0.042, 0.014, 0.016, 6));
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + 0.18;
      const r = 0.155 + (i % 2) * 0.025;
      const bg = new THREE.Group();
      bg.position.set(Math.cos(a) * r, 0.045 + (i % 2) * 0.045, Math.sin(a) * r);
      bg.rotation.y = -a;
      bg.rotation.z = 0.35;
      const b = new THREE.Mesh(berryGeo, berryMat);
      b.castShadow = castShadows;
      const cap = new THREE.Mesh(capGeo, leafBrightMat);
      cap.position.y = 0.102;
      bg.add(b, cap);
      group.add(bg);
    }

    // 3 cute white strawberry blossoms
    const pGeo = t.geo(new THREE.SphereGeometry(0.018, 7, 6));
    pGeo.scale(1, 0.35, 1);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + 0.9;
      const fg = new THREE.Group();
      fg.position.set(Math.cos(a) * 0.085, 0.22 + (i % 2) * 0.025, Math.sin(a) * 0.085);
      for (let p = 0; p < 5; p++) {
        const pa = (p / 5) * Math.PI * 2;
        const pet = new THREE.Mesh(pGeo, petalMat);
        pet.position.set(Math.cos(pa) * 0.02, 0, Math.sin(pa) * 0.02);
        fg.add(pet);
      }
      const mid = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.014, 7, 6)), pollenMat);
      mid.position.y = 0.005;
      fg.add(mid);
      group.add(fg);
    }
    return { group, dispose: t.dispose };
  }

  if (cropKind === 'sugarcane') {
    const caneMat = t.mat(new THREE.MeshStandardMaterial({ color: '#7AC452', roughness: 0.42 }));
    const nodeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#9D7BB0', roughness: 0.55 }));
    const caneSpecs: Array<[number, number, number, number, number]> = [
      [-0.055, 0.035, 0.62, 0.09, -0.06],
      [0.058, 0.02, 0.56, -0.1, -0.04],
      [-0.01, -0.06, 0.66, 0.02, 0.09],
      [0.02, 0.055, 0.48, -0.05, -0.11],
    ];
    const bladeGeo = t.geo(new THREE.ConeGeometry(0.028, 0.34, 5));
    bladeGeo.scale(0.35, 1, 1);

    caneSpecs.forEach(([cx, cz, h, rz, rx]) => {
      const cg = new THREE.Group();
      cg.position.set(cx, 0, cz);
      cg.rotation.set(rx, 0, rz);
      const stalk = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.026, 0.032, h, 10)), caneMat);
      stalk.position.y = h * 0.5;
      stalk.castShadow = castShadows;
      cg.add(stalk);

      // Distinctive bamboo-like sugarcane joint rings
      for (let ny = 0.12; ny < h - 0.06; ny += 0.13) {
        const ring = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.029, 0.006, 6, 10)), nodeMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = ny;
        cg.add(ring);
      }

      // Arching sword-leaf plume on top
      for (let l = 0; l < 5; l++) {
        const la = (l / 5) * Math.PI * 2;
        const lf = new THREE.Mesh(bladeGeo, l % 2 === 0 ? leafDeepMat : leafBrightMat);
        lf.position.set(Math.cos(la) * 0.08, h + 0.02, Math.sin(la) * 0.08);
        lf.rotation.y = -la + Math.PI / 2;
        lf.rotation.x = 1.05 + (l % 2) * 0.22;
        lf.castShadow = castShadows;
        cg.add(lf);
      }
      group.add(cg);
    });
    return { group, dispose: t.dispose };
  }

  if (cropKind === 'dong-leaf') {
    // Iconic Vietnamese lá dong (broad glossy emerald paddle leaves with bright central midrib)
    const dongMat = t.mat(new THREE.MeshStandardMaterial({ color: '#1F7A36', roughness: 0.34 }));
    const dongAltMat = t.mat(new THREE.MeshStandardMaterial({ color: '#2B9142', roughness: 0.34 }));
    const veinMat = t.mat(new THREE.MeshStandardMaterial({ color: '#8DE07A', roughness: 0.42 }));

    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.bezierCurveTo(0.085, 0.04, 0.115, 0.16, 0.092, 0.28);
    leafShape.bezierCurveTo(0.068, 0.37, 0.022, 0.42, 0, 0.45);
    leafShape.bezierCurveTo(-0.022, 0.42, -0.068, 0.37, -0.092, 0.28);
    leafShape.bezierCurveTo(-0.115, 0.16, -0.085, 0.04, 0, 0);
    const leafGeo = t.geo(
      new THREE.ExtrudeGeometry(leafShape, {
        depth: 0.012,
        bevelEnabled: true,
        bevelThickness: 0.004,
        bevelSize: 0.004,
        bevelSegments: 2,
      })
    );
    leafGeo.translate(0, 0, -0.006);

    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.2;
      const isInner = i % 2 === 0;
      const stemH = isInner ? 0.25 : 0.19;
      const pivot = new THREE.Group();
      pivot.position.set(Math.cos(ang) * 0.028, 0, Math.sin(ang) * 0.028);
      pivot.rotation.y = -ang + Math.PI / 2;

      const petiole = new THREE.Mesh(
        t.geo(new THREE.CylinderGeometry(0.011, 0.015, stemH, 7)),
        stemMat
      );
      petiole.position.set(0, stemH * 0.5, 0.025);
      petiole.rotation.x = 0.22;
      petiole.castShadow = castShadows;
      pivot.add(petiole);

      const bladeGroup = new THREE.Group();
      bladeGroup.position.set(0, stemH - 0.01, 0.05);
      bladeGroup.rotation.x = isInner ? 0.52 : 0.78;
      bladeGroup.scale.setScalar(isInner ? 1.04 : 0.92);

      const blade = new THREE.Mesh(leafGeo, isInner ? dongMat : dongAltMat);
      blade.castShadow = castShadows;
      const vein = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.004, 0.009, 0.41, 6)), veinMat);
      vein.position.set(0, 0.21, 0.009);
      bladeGroup.add(blade, vein);
      pivot.add(bladeGroup);
      group.add(pivot);
    }
    return { group, dispose: t.dispose };
  }

  // ==================== LOTUS (HOA SEN — 8-HOUR CROWN JEWEL) ====================
  const padMat = t.mat(new THREE.MeshStandardMaterial({ color: '#338C4E', roughness: 0.48 }));
  const padCenterMat = t.mat(new THREE.MeshStandardMaterial({ color: '#8BE07B', roughness: 0.5 }));
  const outerPetalMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F06296', roughness: 0.36 }));
  const midPetalMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FB92B8', roughness: 0.34 }));
  const innerPetalMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFC7DC', roughness: 0.32 }));
  const podMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F6CB3E', roughness: 0.48 }));
  const seedMat = t.mat(new THREE.MeshStandardMaterial({ color: '#658F32', roughness: 0.6 }));

  // 3 broad round cupped lotus pads
  const padGeo = t.geo(new THREE.CylinderGeometry(0.155, 0.095, 0.026, 18, 1, false, 0.22, Math.PI * 1.88));
  for (const [ang, h, sc] of [
    [0.5, 0.26, 1.05],
    [2.65, 0.32, 0.96],
    [4.65, 0.22, 0.9],
  ] as const) {
    const pg = new THREE.Group();
    pg.rotation.y = ang;
    const st = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.011, 0.014, h, 7)), stemMat);
    st.position.set(0.055, h * 0.5, 0);
    st.rotation.z = -0.32;
    st.castShadow = castShadows;
    const pad = new THREE.Mesh(padGeo, padMat);
    pad.position.set(0.125, h + 0.01, 0);
    pad.scale.setScalar(sc);
    pad.rotation.z = -0.18;
    pad.castShadow = castShadows;
    const dot = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.018, 8, 6)), padCenterMat);
    dot.position.set(0.125, h + 0.022, 0);
    pg.add(st, pad, dot);
    group.add(pg);
  }

  // Tall graceful main lotus blossom
  const flowerStem = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.013, 0.017, 0.48, 8)), stemMat);
  flowerStem.position.y = 0.24;
  flowerStem.castShadow = castShadows;
  group.add(flowerStem);

  const bloom = new THREE.Group();
  bloom.position.set(0, 0.48, 0);
  const petalGeo = t.geo(new THREE.SphereGeometry(0.062, 10, 8));
  petalGeo.scale(0.62, 1.48, 0.32);

  const tiers: Array<{ count: number; tilt: number; r: number; y: number; sc: number; mat: THREE.Material }> = [
    { count: 8, tilt: 1.08, r: 0.072, y: 0.01, sc: 1.08, mat: outerPetalMat },
    { count: 7, tilt: 0.68, r: 0.052, y: 0.032, sc: 0.94, mat: midPetalMat },
    { count: 5, tilt: 0.32, r: 0.03, y: 0.048, sc: 0.76, mat: innerPetalMat },
  ];
  tiers.forEach((tier, ti) => {
    for (let i = 0; i < tier.count; i++) {
      const a = (i / tier.count) * Math.PI * 2 + ti * 0.38;
      const pet = new THREE.Mesh(petalGeo, tier.mat);
      pet.position.set(Math.cos(a) * tier.r, tier.y, Math.sin(a) * tier.r);
      pet.rotation.y = -a + Math.PI / 2;
      pet.rotation.x = tier.tilt;
      pet.scale.setScalar(tier.sc);
      pet.castShadow = castShadows;
      bloom.add(pet);
    }
  });

  const pod = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.042, 0.024, 0.048, 12)), podMat);
  pod.position.y = 0.052;
  bloom.add(pod);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const sd = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.008, 6, 6)), seedMat);
    sd.position.set(Math.cos(a) * 0.022, 0.078, Math.sin(a) * 0.022);
    bloom.add(sd);
  }
  group.add(bloom);

  // Delicate closed pink lotus bud beside the bloom
  const budGroup = new THREE.Group();
  budGroup.rotation.y = -0.95;
  const budStem = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.009, 0.012, 0.38, 7)), stemMat);
  budStem.position.set(0.05, 0.19, 0);
  budStem.rotation.z = -0.24;
  const bud = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.042, 10, 8)), outerPetalMat);
  bud.scale.set(0.75, 1.48, 0.75);
  bud.position.set(0.105, 0.4, 0);
  bud.rotation.z = -0.24;
  bud.castShadow = castShadows;
  budGroup.add(budStem, bud);
  group.add(budGroup);

  return { group, dispose: t.dispose };
}

/**
 * Builds crisp stylized 3D dish miniatures for the Wood-Fire Stove, Farm Bag, and Delivery Cart UI.
 */
export function buildDishPreview(dishKind: DishKind): FarmPreviewHandle {
  const t = createTracker();
  const group = new THREE.Group();

  const plateWhiteMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.24 }));
  const plateRimMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D6E4EC', roughness: 0.32 }));
  const bowlCeramicMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FAF3E3', roughness: 0.26 }));
  const bowlBlueMat = t.mat(new THREE.MeshStandardMaterial({ color: '#3F6F9E', roughness: 0.38 }));
  const scallionMat = t.mat(new THREE.MeshStandardMaterial({ color: '#4CAF50', roughness: 0.45 }));
  const eggWhiteMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFFBF0', roughness: 0.28 }));
  const yolkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.2 }));
  const tomatoMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E53935', roughness: 0.26 }));
  const riceMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F7F1DA', roughness: 0.58 }));
  const leafMat = t.mat(new THREE.MeshStandardMaterial({ color: '#247A37', roughness: 0.46 }));
  const cordMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D9C08C', roughness: 0.7 }));
  const berryMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E91E63', roughness: 0.22 }));
  const creamMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFF7ED', roughness: 0.34 }));
  const goldMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F4C44E', roughness: 0.38 }));
  const lotusMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F48FB1', roughness: 0.34 }));
  const glassMat = t.mat(
    new THREE.MeshStandardMaterial({
      color: '#F1FAFF',
      transparent: true,
      opacity: 0.48,
      roughness: 0.12,
    })
  );

  const addPlate = (r = 0.23, rimColor?: THREE.Material) => {
    const base = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(r, r * 0.72, 0.036, 22)), plateWhiteMat);
    base.position.y = 0.018;
    const rim = new THREE.Mesh(
      t.geo(new THREE.TorusGeometry(r * 0.94, 0.014, 8, 22)),
      rimColor ?? plateRimMat
    );
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = 0.038;
    group.add(base, rim);
  };

  const addBowl = (r = 0.19, h = 0.125, outerMat: THREE.Material = bowlCeramicMat) => {
    const body = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(r, r * 0.58, h, 20)),
      outerMat
    );
    body.position.y = h * 0.5 + 0.016;
    const foot = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(r * 0.56, r * 0.6, 0.022, 16)), bowlBlueMat);
    foot.position.y = 0.011;
    const rim = new THREE.Mesh(t.geo(new THREE.TorusGeometry(r * 0.98, 0.012, 8, 20)), bowlBlueMat);
    rim.rotation.x = Math.PI * 0.5;
    rim.position.y = h + 0.016;
    group.add(body, foot, rim);
  };

  if (dishKind === 'trung-chien-hanh') {
    addPlate(0.24);
    const ome = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.165, 0.155, 0.044, 18)), goldMat);
    ome.position.y = 0.056;
    const crisp = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.158, 0.014, 7, 18)), t.mat(new THREE.MeshStandardMaterial({ color: '#CE8E2B', roughness: 0.6 })));
    crisp.rotation.x = Math.PI * 0.5;
    crisp.position.y = 0.052;
    group.add(ome, crisp);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3;
      const r = 0.045 + (i % 2) * 0.055;
      const sc = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 8)), scallionMat);
      sc.position.set(Math.cos(a) * r, 0.081, Math.sin(a) * r);
      group.add(sc);
    }
  } else if (dishKind === 'banh-mi-trung') {
    addPlate(0.25);
    const crustMat = t.mat(new THREE.MeshStandardMaterial({ color: '#D48C3B', roughness: 0.62 }));
    const bread = new THREE.Mesh(t.geo(new THREE.CapsuleGeometry(0.082, 0.19, 8, 14)), crustMat);
    bread.rotation.z = Math.PI * 0.5;
    bread.rotation.y = 0.15;
    bread.position.set(0, 0.095, -0.02);
    bread.scale.set(0.84, 1, 1.05);
    const eggW = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.088, 0.082, 0.018, 16)), eggWhiteMat);
    eggW.position.set(0.01, 0.165, -0.01);
    const yolk = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.042, 12, 10)), yolkMat);
    yolk.scale.set(1, 0.62, 1);
    yolk.position.set(0.01, 0.184, -0.01);
    group.add(bread, eggW, yolk);
    for (let i = 0; i < 4; i++) {
      const sc = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.036, 0.012, 0.014)), scallionMat);
      sc.position.set(-0.08 + i * 0.05, 0.172, 0.048);
      sc.rotation.y = i * 0.6;
      group.add(sc);
    }
  } else if (dishKind === 'sup-ca-chua') {
    addBowl(0.2, 0.13);
    const soup = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.184, 0.184, 0.022, 18)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#E64A2E', roughness: 0.18 }))
    );
    soup.position.y = 0.125;
    group.add(soup);
    // Egg ribbons swirling inside tomato soup
    for (let i = 0; i < 5; i++) {
      const rib = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.095, 0.012, 0.022)), eggWhiteMat);
      const a = (i / 5) * Math.PI * 2;
      rib.position.set(Math.cos(a) * 0.065, 0.138, Math.sin(a) * 0.065);
      rib.rotation.y = a + 0.5;
      group.add(rib);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const sc = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 8)), scallionMat);
      sc.position.set(Math.cos(a) * 0.05, 0.143, Math.sin(a) * 0.05);
      group.add(sc);
    }
    const spoon = new THREE.Mesh(
      t.geo(new THREE.BoxGeometry(0.028, 0.012, 0.22)),
      bowlCeramicMat
    );
    spoon.position.set(0.13, 0.185, -0.05);
    spoon.rotation.set(0.6, 0.4, 0);
    group.add(spoon);
  } else if (dishKind === 'xoi-nep-hanh') {
    addBowl(0.19, 0.115, t.mat(new THREE.MeshStandardMaterial({ color: '#E5DCC5', roughness: 0.45 })));
    const leafLin = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.21, 0.18, 0.015, 12)), leafMat);
    leafLin.position.y = 0.128;
    const mound = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.155, 16, 12)), riceMat);
    mound.scale.set(1, 0.62, 1);
    mound.position.y = 0.135;
    group.add(leafLin, mound);
    const oilMat = t.mat(new THREE.MeshStandardMaterial({ color: '#45A049', roughness: 0.25 }));
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const r = 0.025 + (i % 3) * 0.032;
      const sc = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.018, 7, 6)), oilMat);
      sc.scale.set(1.2, 0.48, 0.9);
      sc.position.set(Math.cos(a) * r, 0.218 - r * 0.2, Math.sin(a) * r);
      group.add(sc);
    }
  } else if (dishKind === 'mi-y-sot-ca') {
    addPlate(0.24);
    const pastaMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F5CB64', roughness: 0.46 }));
    for (let i = 0; i < 5; i++) {
      const ring = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.095 - i * 0.012, 0.018, 8, 18)), pastaMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 0.056 + i * 0.018;
      group.add(ring);
    }
    const sauce = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.088, 14, 10)), tomatoMat);
    sauce.scale.set(1.1, 0.42, 1.1);
    sauce.position.y = 0.145;
    const basil = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.028, 8, 6)), scallionMat);
    basil.scale.set(1.3, 0.3, 0.8);
    basil.position.set(0.01, 0.18, 0.01);
    group.add(sauce, basil);
  } else if (dishKind === 'sua-tuoi-dau') {
    const milkMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FFD6E0', roughness: 0.22 }));
    const strawMat = t.mat(new THREE.MeshStandardMaterial({ color: '#EC407A', roughness: 0.35 }));
    const cup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.118, 0.086, 0.28, 18)), glassMat);
    cup.position.y = 0.14;
    const liq = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.106, 0.078, 0.21, 16)), milkMat);
    liq.position.y = 0.115;
    const foam = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.108, 14, 10)), creamMat);
    foam.scale.set(1, 0.42, 1);
    foam.position.y = 0.225;
    const berry = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.038, 0.078, 10)), berryMat);
    berry.rotation.x = Math.PI;
    berry.position.set(-0.025, 0.275, 0.02);
    const straw = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 8)), strawMat);
    straw.position.set(0.04, 0.24, -0.02);
    straw.rotation.z = -0.18;
    group.add(liq, foam, berry, straw, cup);
  } else if (dishKind === 'nuoc-mia-sen') {
    const teaMat = t.mat(new THREE.MeshStandardMaterial({ color: '#E2C964', roughness: 0.18 }));
    const cup = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.116, 0.084, 0.27, 18)), glassMat);
    cup.position.y = 0.135;
    const liq = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.104, 0.076, 0.215, 16)), teaMat);
    liq.position.y = 0.116;
    const lotusFloater = new THREE.Group();
    lotusFloater.position.set(0, 0.23, 0);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pet = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 8, 6)), lotusMat);
      pet.scale.set(0.65, 0.28, 1.25);
      pet.position.set(Math.cos(a) * 0.038, 0.01, Math.sin(a) * 0.038);
      pet.rotation.y = -a + Math.PI * 0.5;
      lotusFloater.add(pet);
    }
    const seed = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.02, 8, 6)), goldMat);
    seed.position.y = 0.018;
    lotusFloater.add(seed);
    const caneStick = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.014, 0.016, 0.34, 8)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#8BC34A', roughness: 0.5 }))
    );
    caneStick.position.set(0.052, 0.22, -0.02);
    caneStick.rotation.z = -0.22;
    group.add(liq, lotusFloater, caneStick, cup);
  } else if (dishKind === 'banh-crepe-sen') {
    addPlate(0.24, t.mat(new THREE.MeshStandardMaterial({ color: '#F3C7D5', roughness: 0.3 })));
    const crepeMat = t.mat(new THREE.MeshStandardMaterial({ color: '#F9E5BA', roughness: 0.48 }));
    for (let i = 0; i < 4; i++) {
      const layer = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.145, 0.145, 0.022, 18)), i % 2 === 0 ? crepeMat : creamMat);
      layer.position.y = 0.048 + i * 0.026;
      group.add(layer);
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const pet = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.042, 9, 7)), lotusMat);
      pet.scale.set(0.62, 0.32, 1.32);
      pet.position.set(Math.cos(a) * 0.045, 0.158, Math.sin(a) * 0.045);
      pet.rotation.y = -a + Math.PI * 0.5;
      pet.rotation.x = 0.22;
      group.add(pet);
    }
    const pod = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.025, 8, 6)), goldMat);
    pod.position.y = 0.168;
    group.add(pod);
  } else if (dishKind === 'banh-kem-dau') {
    addPlate(0.24);
    const sponge = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.145, 0.148, 0.125, 22)),
      creamMat
    );
    sponge.position.y = 0.098;
    const icing = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.15, 0.146, 0.036, 22)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#FF9EB5', roughness: 0.28 }))
    );
    icing.position.y = 0.16;
    group.add(sponge, icing);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const r = i === 0 ? 0 : 0.078;
      const b = new THREE.Mesh(t.geo(new THREE.ConeGeometry(0.03, 0.06, 9)), berryMat);
      b.rotation.x = Math.PI;
      b.position.set(Math.cos(a) * r, 0.205, Math.sin(a) * r);
      const lf = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.022, 0.008, 0.012, 6)), scallionMat);
      lf.position.set(Math.cos(a) * r, 0.236, Math.sin(a) * r);
      group.add(b, lf);
    }
  } else if (dishKind === 'banh-chung') {
    addPlate(0.25);
    const chung = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.24, 0.105, 0.24)), leafMat);
    chung.position.y = 0.088;
    chung.rotation.y = 0.25;
    group.add(chung);
    for (const off of [-0.055, 0.055]) {
      const c1 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.014, 0.112, 0.248)), cordMat);
      c1.position.set(off, 0.088, 0);
      c1.rotation.y = 0.25;
      const c2 = new THREE.Mesh(t.geo(new THREE.BoxGeometry(0.248, 0.112, 0.014)), cordMat);
      c2.position.set(0, 0.088, off);
      c2.rotation.y = 0.25;
      group.add(c1, c2);
    }
  } else if (dishKind === 'che-hat-sen') {
    addBowl(0.19, 0.135);
    const syrup = new THREE.Mesh(
      t.geo(new THREE.CylinderGeometry(0.175, 0.175, 0.02, 18)),
      t.mat(new THREE.MeshStandardMaterial({ color: '#F5E0A0', roughness: 0.16 }))
    );
    syrup.position.y = 0.132;
    group.add(syrup);
    const seedMat = t.mat(new THREE.MeshStandardMaterial({ color: '#FAF0CA', roughness: 0.32 }));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = i < 3 ? 0.042 : 0.095;
      const sd = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.028, 10, 8)), seedMat);
      sd.position.set(Math.cos(a) * r, 0.145, Math.sin(a) * r);
      group.add(sd);
    }
    const pet = new THREE.Mesh(t.geo(new THREE.SphereGeometry(0.036, 8, 6)), lotusMat);
    pet.scale.set(0.7, 0.26, 1.3);
    pet.position.set(0.06, 0.158, -0.04);
    pet.rotation.y = 0.5;
    group.add(pet);
  } else {
    // banh-tet-sua
    addPlate(0.25);
    const log = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.072, 0.072, 0.25, 16)), leafMat);
    log.rotation.z = Math.PI * 0.5;
    log.rotation.y = 0.35;
    log.position.set(-0.02, 0.105, -0.02);
    group.add(log);
    for (const dx of [-0.07, 0, 0.07]) {
      const cord = new THREE.Mesh(t.geo(new THREE.TorusGeometry(0.074, 0.008, 6, 16)), cordMat);
      cord.rotation.y = Math.PI * 0.5 + 0.35;
      cord.position.set(-0.02 + dx * Math.cos(0.35), 0.105, -0.02 - dx * Math.sin(0.35));
      group.add(cord);
    }
    // Cut slice showing sweet sticky rice & milk cream center
    const slice = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.066, 0.066, 0.03, 16)), riceMat);
    slice.rotation.x = Math.PI * 0.25;
    slice.position.set(0.11, 0.065, 0.085);
    const core = new THREE.Mesh(t.geo(new THREE.CylinderGeometry(0.028, 0.028, 0.034, 12)), creamMat);
    core.rotation.x = Math.PI * 0.25;
    core.position.set(0.11, 0.065, 0.085);
    group.add(slice, core);
  }

  return { group, dispose: t.dispose };
}
