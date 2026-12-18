import * as THREE from 'three';
import { TOWN_EMPTY_LOTS, TownEmptyLot } from '../types/mysimsTown';

export interface TownSceneHandle {
  group: THREE.Group;
  lampGlowMeshes: THREE.Mesh[];
  lotHighlightRings: Map<string, THREE.Mesh>;
  interactables: THREE.Object3D[];
  dispose: () => void;
}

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

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const rad = Math.min(r, w * 0.5, h * 0.5);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}

function createHalfArchExtrude(radius: number, depth: number): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-radius, 0);
  s.absarc(0, 0, radius, Math.PI, 0, true);
  s.lineTo(-radius, 0);
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: false,
    curveSegments: 16,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function tagInteractable(
  obj: THREE.Object3D,
  kind: 'lot' | 'bench' | 'picnic' | 'landmark',
  id: string,
  title: string,
  subtitle: string
) {
  obj.userData.townInteract = { kind, id, title, subtitle };
  obj.traverse((child) => {
    child.userData.townInteract = { kind, id, title, subtitle };
  });
}

function buildFlowerCluster(colors: string[], count: number, spread: number): THREE.Group {
  const g = new THREE.Group();
  const stemMat = new THREE.MeshStandardMaterial({ color: '#4B8E38', roughness: 0.85 });
  const centerMat = new THREE.MeshStandardMaterial({ color: '#F6D85B', roughness: 0.65 });
  const petalGeo = new THREE.SphereGeometry(0.052, 8, 6);
  petalGeo.scale(1, 0.52, 1);

  for (let i = 0; i < count; i++) {
    const fx = (((i * 73) % 100) / 100 - 0.5) * spread;
    const fz = (((i * 137) % 100) / 100 - 0.5) * spread * 0.65;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), stemMat);
    leaf.scale.set(1.2, 0.44, 1.2);
    leaf.position.set(fx, 0.03, fz);
    g.add(leaf);

    const col = colors[i % colors.length];
    const petalMat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.7 });
    const fl = new THREE.Group();
    fl.position.set(fx, 0.085, fz);
    for (let p = 0; p < 4; p++) {
      const a = (p * Math.PI) / 2;
      const pet = new THREE.Mesh(petalGeo, petalMat);
      pet.position.set(Math.cos(a) * 0.04, 0, Math.sin(a) * 0.04);
      fl.add(pet);
    }
    const ctr = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), centerMat);
    ctr.position.y = 0.015;
    fl.add(ctr);
    g.add(fl);
  }
  return g;
}

function buildAwning(
  width: number,
  depth: number,
  height: number,
  stripes: string[],
  maxAnisotropy: number
): THREE.Group {
  const g = new THREE.Group();
  const tex = makeCanvasTexture(
    256,
    128,
    (ctx) => {
      const sw = 256 / stripes.length;
      stripes.forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.fillRect(i * sw, 0, sw + 1, 128);
      });
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(0, 108, 256, 20);
    },
    maxAnisotropy
  );

  const geo = new THREE.CylinderGeometry(
    depth * 0.45,
    depth * 0.72,
    width,
    12,
    1,
    false,
    0,
    Math.PI
  );
  geo.rotateZ(Math.PI / 2);
  geo.scale(1, height / (depth * 0.62), 1);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.72 });
  const canopy = new THREE.Mesh(geo, mat);
  g.add(canopy);

  const bar = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.04, 0.06, 0.05),
    new THREE.MeshStandardMaterial({ color: stripes[0], roughness: 0.7 })
  );
  bar.position.set(0, -height * 0.04, depth * 0.68);
  g.add(bar);

  return g;
}

function buildDetailedWindow(
  width: number,
  height: number,
  trimMat: THREE.Material,
  glassMat: THREE.Material,
  boxMat: THREE.Material,
  stripes: string[],
  flowerColors: string[],
  maxAnisotropy: number,
  withAwning = true
): THREE.Group {
  const wg = new THREE.Group();

  // Sink frame back slightly (-0.015) into wall so NO coplanar edge Z-fighting
  const frame = new THREE.Mesh(new THREE.BoxGeometry(width, height, 0.08), trimMat);
  frame.position.z = 0.025;
  wg.add(frame);

  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.12, 0.07, 0.15), trimMat);
  sill.position.set(0, -height * 0.5 - 0.035, 0.075);
  wg.add(sill);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, height - 0.14, 0.03), glassMat);
  glass.position.z = 0.075;
  wg.add(glass);

  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.04, height - 0.14, 0.025), trimMat);
  mullionV.position.z = 0.1;
  wg.add(mullionV);
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(width - 0.14, 0.04, 0.025), trimMat);
  mullionH.position.z = 0.1;
  wg.add(mullionH);

  if (withAwning) {
    const awning = buildAwning(width + 0.16, 0.36, 0.24, stripes, maxAnisotropy);
    awning.position.set(0, height * 0.5 + 0.03, 0.16);
    wg.add(awning);
  }

  const box = new THREE.Mesh(new THREE.BoxGeometry(width + 0.04, 0.15, 0.22), boxMat);
  box.position.set(0, -height * 0.5 - 0.15, 0.16);
  wg.add(box);

  const blossoms = buildFlowerCluster(flowerColors, 5, width * 0.68);
  blossoms.position.set(0, -height * 0.5 - 0.07, 0.16);
  wg.add(blossoms);

  return wg;
}

function buildItalianRestaurant(maxAnisotropy: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();

  const plasterTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#F2EDE2';
      ctx.fillRect(0, 0, 256, 256);
      ctx.fillStyle = '#E6DFD1';
      for (let i = 0; i < 40; i++) {
        ctx.fillRect((i * 53) % 240, (i * 89) % 240, 14, 7);
      }
    },
    maxAnisotropy,
    2,
    2
  );
  const wallMat = new THREE.MeshStandardMaterial({ map: plasterTex, roughness: 0.86 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#D6D2C7', roughness: 0.78 });
  const darkWoodMat = new THREE.MeshStandardMaterial({ color: '#6E472B', roughness: 0.76 });
  const greenDoorMat = new THREE.MeshStandardMaterial({ color: '#2F723F', roughness: 0.6 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#E8BC44', metalness: 0.68, roughness: 0.28 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#9ED8F2',
    emissive: '#3D7E9D',
    emissiveIntensity: 0.18,
    roughness: 0.18,
  });

  const roofTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#D7683B';
      ctx.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 32) {
        ctx.fillStyle = '#B84D24';
        ctx.fillRect(x, 0, 6, 256);
        ctx.fillStyle = '#EB875A';
        ctx.fillRect(x + 10, 0, 8, 256);
      }
      for (let y = 0; y < 256; y += 42) {
        ctx.fillStyle = 'rgba(85, 28, 10, 0.24)';
        ctx.fillRect(0, y, 256, 5);
      }
    },
    maxAnisotropy,
    3,
    2
  );
  const roofMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.72 });

  // 1. Stone foundation plinth (y = 0 .. 0.24)
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.55, 0.24, 4.0), stoneMat);
  plinth.position.set(0, 0.12, -0.1);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  // Two non-overlapping front steps strictly ahead of plinth
  const stepLower = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.1, 0.28), stoneMat);
  stepLower.position.set(-0.85, 0.05, 2.22);
  g.add(stepLower);
  const stepUpper = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.22), stoneMat);
  stepUpper.position.set(-0.85, 0.08, 1.98);
  g.add(stepUpper);

  // 2. Main 2-story Left/Center Hall (sunk cleanly into plinth y = 0.20..3.34)
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.14, 3.4), wallMat);
  mainBody.position.set(-0.85, 1.77, -0.15);
  mainBody.castShadow = enableShadows;
  mainBody.receiveShadow = enableShadows;
  g.add(mainBody);

  // Mid-level stone belt wraps outside wall cleanly; pilasters sit strictly below/above belt
  const midBelt = new THREE.Mesh(new THREE.BoxGeometry(3.56, 0.12, 3.56), stoneMat);
  midBelt.position.set(-0.85, 1.92, -0.15);
  g.add(midBelt);

  for (const px of [-2.48, 0.78]) {
    const pLower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.56, 0.1), stoneMat);
    pLower.position.set(px, 1.06, 1.57);
    g.add(pLower);
    const pUpper = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.32, 0.1), stoneMat);
    pUpper.position.set(px, 2.66, 1.57);
    g.add(pUpper);
  }

  // 3. Right 1.5-story Bistro Wing (x: +0.86 .. +2.56, strictly separated from mainBody)
  const rightWing = new THREE.Mesh(new THREE.BoxGeometry(1.7, 2.14, 2.95), wallMat);
  rightWing.position.set(1.71, 1.27, -0.05);
  rightWing.castShadow = enableShadows;
  rightWing.receiveShadow = enableShadows;
  g.add(rightWing);

  const wingLedge = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.14, 3.12), stoneMat);
  wingLedge.position.set(1.71, 2.41, -0.05);
  g.add(wingLedge);

  const railMat = new THREE.MeshStandardMaterial({ color: '#4B5754', metalness: 0.35, roughness: 0.5 });
  const railFront = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.05, 0.05), railMat);
  railFront.position.set(1.71, 2.74, 1.44);
  g.add(railFront);
  for (let rx = 0.96; rx <= 2.46; rx += 0.3) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.26, 6), railMat);
    post.position.set(rx, 2.61, 1.44);
    g.add(post);
  }

  // 4. Pitched Terracotta Gable Roof
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-1.98, 0);
  roofShape.lineTo(1.98, 0);
  roofShape.lineTo(0, 1.38);
  roofShape.closePath();

  const gableGeo = new THREE.ExtrudeGeometry(roofShape, {
    depth: 3.9,
    bevelEnabled: false,
  });
  gableGeo.translate(0, 0, -1.95);
  const gableRoof = new THREE.Mesh(gableGeo, roofMat);
  gableRoof.position.set(-0.85, 3.34, -0.15);
  gableRoof.castShadow = enableShadows;
  g.add(gableRoof);

  const chimney = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 1.15, 0.46),
    new THREE.MeshStandardMaterial({ color: '#A54834', roughness: 0.84 })
  );
  chimney.position.set(-2.05, 4.42, -0.75);
  chimney.castShadow = enableShadows;
  g.add(chimney);
  const chimneyRim = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.54), stoneMat);
  chimneyRim.position.set(-2.05, 5.04, -0.75);
  g.add(chimneyRim);

  // Front Roof Dormer Window
  const dormer = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.68, 0.8), wallMat);
  dormer.position.set(-0.85, 3.98, 0.92);
  g.add(dormer);
  const dormerRoof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.44, 4), roofMat);
  dormerRoof.rotation.y = Math.PI / 4;
  dormerRoof.position.set(-0.85, 4.54, 0.92);
  g.add(dormerRoof);
  const dormerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.46, 0.08), stoneMat);
  dormerFrame.position.set(-0.85, 3.96, 1.34);
  g.add(dormerFrame);
  const dormerGlass = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.04), glassMat);
  dormerGlass.position.set(-0.85, 3.96, 1.39);
  g.add(dormerGlass);

  // 5. Recessed Arched Front Entrance Doorway (True Upper-Half Arch Fanlight ABOVE Transom -> ZERO Z-fighting!)
  const doorSurround = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.26, 0.14), stoneMat);
  doorSurround.position.set(-0.85, 0.87, 1.58);
  g.add(doorSurround);

  const archStone = new THREE.Mesh(createHalfArchExtrude(0.58, 0.14), stoneMat);
  archStone.position.set(-0.85, 1.5, 1.58);
  g.add(archStone);

  // Green double doors strictly below y = 1.44
  const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.18, 0.08), greenDoorMat);
  doorPanel.position.set(-0.85, 0.83, 1.67);
  g.add(doorPanel);
  const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 1.14, 0.03), darkWoodMat);
  doorSeam.position.set(-0.85, 0.83, 1.72);
  g.add(doorSeam);
  for (const hx of [-0.95, -0.75]) {
    const handle = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), brassMat);
    handle.position.set(hx, 0.82, 1.73);
    g.add(handle);
  }

  // Stone transom lintel separating green door (y <= 1.42) from glass arch (y >= 1.50)
  const transomBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.1), stoneMat);
  transomBar.position.set(-0.85, 1.46, 1.67);
  g.add(transomBar);

  // Clean half-disc fanlight strictly above y = 1.50
  const fanlight = new THREE.Mesh(createHalfArchExtrude(0.39, 0.06), glassMat);
  fanlight.position.set(-0.85, 1.5, 1.67);
  g.add(fanlight);

  // 6. Detailed Windows
  const italianStripes = ['#2E753F', '#F7F5EE', '#C83B32', '#2E753F', '#F7F5EE', '#C83B32'];
  const winSpots: Array<{ x: number; y: number; z: number }> = [
    { x: -1.88, y: 1.15, z: 1.55 },
    { x: -1.88, y: 2.6, z: 1.55 },
    { x: 0.16, y: 2.6, z: 1.55 },
    { x: 1.71, y: 1.24, z: 1.425 },
  ];
  for (const w of winSpots) {
    const win = buildDetailedWindow(
      0.7,
      0.74,
      stoneMat,
      glassMat,
      greenDoorMat,
      italianStripes,
      ['#DF4C4C', '#F4D862', '#FFFFFF'],
      maxAnisotropy
    );
    win.position.set(w.x, w.y, w.z);
    g.add(win);
  }

  // Side Bistro Table
  const sideAwning = buildAwning(1.55, 0.72, 0.36, italianStripes, maxAnisotropy);
  sideAwning.rotation.y = -Math.PI / 2;
  sideAwning.position.set(-2.65, 1.78, -0.15);
  g.add(sideAwning);

  const cafeTable = new THREE.Group();
  cafeTable.position.set(-3.02, 0, 0.45);
  const tPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.56, 10), railMat);
  tPole.position.y = 0.28;
  cafeTable.add(tPole);
  const tBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.05, 14), railMat);
  tBase.position.y = 0.025;
  cafeTable.add(tBase);
  const tTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.06, 18),
    new THREE.MeshStandardMaterial({ color: '#FAF4EA', roughness: 0.5 })
  );
  tTop.position.y = 0.58;
  cafeTable.add(tTop);
  const tCloth = new THREE.Mesh(
    new THREE.CylinderGeometry(0.34, 0.34, 0.02, 18),
    new THREE.MeshStandardMaterial({ color: '#CE3E36', roughness: 0.75 })
  );
  tCloth.position.y = 0.625;
  cafeTable.add(tCloth);
  g.add(cafeTable);

  // 7. Signature Giant 3D Spaghetti & Meatballs + Teal Wine Bottle on Right Wing Terrace
  const signGroup = new THREE.Group();
  signGroup.position.set(1.71, 2.48, 0.28);

  const plate = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.5, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: '#FAF8F4', roughness: 0.28 })
  );
  plate.position.y = 0.06;
  signGroup.add(plate);

  const pastaMat = new THREE.MeshStandardMaterial({ color: '#F0DA8E', roughness: 0.68 });
  const pastaBase = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 12), pastaMat);
  pastaBase.scale.set(1.06, 0.52, 1.06);
  pastaBase.position.y = 0.18;
  signGroup.add(pastaBase);

  for (let n = 0; n < 4; n++) {
    const noodle = new THREE.Mesh(new THREE.TorusGeometry(0.28 - n * 0.04, 0.042, 8, 18), pastaMat);
    noodle.rotation.x = Math.PI / 2 + (n % 2 === 0 ? 0.14 : -0.14);
    noodle.rotation.y = n * 0.6;
    noodle.position.y = 0.26 + n * 0.035;
    signGroup.add(noodle);
  }

  const sauceMat = new THREE.MeshStandardMaterial({ color: '#B43828', roughness: 0.46 });
  for (const [mx, my, mz] of [
    [-0.15, 0.36, 0.08],
    [0.14, 0.38, -0.05],
    [0.02, 0.4, 0.16],
  ]) {
    const meatball = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), sauceMat);
    meatball.position.set(mx, my, mz);
    signGroup.add(meatball);
  }

  const forkMat = new THREE.MeshStandardMaterial({ color: '#CFD8E2', metalness: 0.78, roughness: 0.22 });
  const forkHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.038, 0.68, 10), forkMat);
  forkHandle.position.set(-0.24, 0.56, 0.1);
  forkHandle.rotation.z = 0.34;
  signGroup.add(forkHandle);

  const bottleMat = new THREE.MeshStandardMaterial({ color: '#469799', roughness: 0.18, metalness: 0.08 });
  const bottleBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.62, 16), bottleMat);
  bottleBody.position.set(0.3, 0.36, -0.62);
  signGroup.add(bottleBody);
  const bottleNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 0.34, 14), bottleMat);
  bottleNeck.position.set(0.3, 0.78, -0.62);
  signGroup.add(bottleNeck);
  const cork = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.08, 0.1, 12),
    new THREE.MeshStandardMaterial({ color: '#D6B06E', roughness: 0.75 })
  );
  cork.position.set(0.3, 0.99, -0.62);
  signGroup.add(cork);

  g.add(signGroup);

  // 8. Giant Red Apple Statue beside front doorway
  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.2, 16), stoneMat);
  ped.position.set(0.38, 0.34, 1.88);
  g.add(ped);
  const appleMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.33, 18, 14),
    new THREE.MeshStandardMaterial({ color: '#D12E2E', roughness: 0.28 })
  );
  appleMesh.scale.set(1.06, 0.95, 1.06);
  appleMesh.position.set(0.38, 0.72, 1.88);
  appleMesh.castShadow = enableShadows;
  g.add(appleMesh);
  const appleStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.14, 8), darkWoodMat);
  appleStem.position.set(0.38, 1.04, 1.88);
  g.add(appleStem);

  return g;
}

function buildShoppingMall(maxAnisotropy: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();

  const creamWall = new THREE.MeshStandardMaterial({ color: '#F5EDD0', roughness: 0.82 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#FAF8F2', roughness: 0.62 });
  const lavenderRoofMat = new THREE.MeshStandardMaterial({ color: '#9D6AB8', roughness: 0.68 });
  const lavenderDarkMat = new THREE.MeshStandardMaterial({ color: '#74438F', roughness: 0.66 });
  const purpleBoxMat = new THREE.MeshStandardMaterial({ color: '#B469D1', roughness: 0.62 });
  const mintDoorMat = new THREE.MeshStandardMaterial({ color: '#6FB8AA', roughness: 0.48 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#F0C84B', metalness: 0.68, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#AEE4F8',
    emissive: '#3D84A3',
    emissiveIntensity: 0.18,
    roughness: 0.16,
  });

  // 1. Symmetrical Stepped Limestone Plinth + Centered Front Steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.24, 3.8), trimMat);
  plinth.position.set(0, 0.12, -0.05);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  const entryStepLower = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.08, 0.36), trimMat);
  entryStepLower.position.set(0, 0.04, 2.02);
  g.add(entryStepLower);
  const entryStepUpper = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 0.24), trimMat);
  entryStepUpper.position.set(0, 0.08, 1.84);
  g.add(entryStepUpper);

  // 2. Symmetrical 2-Story Rectangular Boutique Mall Block
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(4.7, 3.16, 2.95), creamWall);
  mainBody.position.set(0, 1.82, -0.15);
  mainBody.castShadow = enableShadows;
  mainBody.receiveShadow = enableShadows;
  g.add(mainBody);

  // Balanced vertical pilasters (purely symmetrical)
  for (const px of [-2.26, -0.78, 0.78, 2.26]) {
    const pLower = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.56, 0.1), trimMat);
    pLower.position.set(px, 1.02, 1.33);
    g.add(pLower);
    const pUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.4, 0.1), trimMat);
    pUpper.position.set(px, 2.66, 1.33);
    g.add(pUpper);
  }

  const midTrim = new THREE.Mesh(new THREE.BoxGeometry(4.86, 0.12, 3.12), trimMat);
  midTrim.position.set(0, 1.88, -0.15);
  g.add(midTrim);

  const topTrim = new THREE.Mesh(new THREE.BoxGeometry(4.94, 0.16, 3.2), trimMat);
  topTrim.position.set(0, 3.44, -0.15);
  g.add(topTrim);

  // 3. Clean Symmetrical Mansard Roof + Two Even Front Dormers
  const mansardGeo = new THREE.CylinderGeometry(2.15, 3.0, 0.94, 4);
  mansardGeo.rotateY(Math.PI / 4);
  mansardGeo.scale(1.16, 1, 0.78);
  const mansardRoof = new THREE.Mesh(mansardGeo, lavenderRoofMat);
  mansardRoof.position.set(0, 3.96, -0.15);
  mansardRoof.castShadow = enableShadows;
  g.add(mansardRoof);

  const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 2.15), lavenderDarkMat);
  roofCrown.position.set(0, 4.46, -0.15);
  g.add(roofCrown);

  for (const dx of [-1.42, 1.42]) {
    const dm = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.56, 0.68), creamWall);
    dm.position.set(dx, 3.82, 0.94);
    g.add(dm);
    const dCap = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.36, 4), lavenderDarkMat);
    dCap.rotation.y = Math.PI / 4;
    dCap.position.set(dx, 4.26, 0.94);
    g.add(dCap);
    const dFrame = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.06), trimMat);
    dFrame.position.set(dx, 3.82, 1.29);
    g.add(dFrame);
    const dGlass = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.28, 0.03), glassMat);
    dGlass.position.set(dx, 3.82, 1.335);
    g.add(dGlass);
  }

  // 4. Centered Symmetrical Double Glass Entrance Doorway
  const doorSurround = new THREE.Mesh(new THREE.BoxGeometry(1.36, 1.54, 0.14), trimMat);
  doorSurround.position.set(0, 1.01, 1.34);
  g.add(doorSurround);

  const doorBody = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.38, 0.08), mintDoorMat);
  doorBody.position.set(0, 0.95, 1.41);
  g.add(doorBody);

  const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.36, 0.04), trimMat);
  doorSeam.position.set(0, 0.95, 1.46);
  g.add(doorSeam);

  for (const gx of [-0.28, 0.28]) {
    const doorWin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.88, 0.03), glassMat);
    doorWin.position.set(gx, 1.06, 1.465);
    g.add(doorWin);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), brassMat);
    knob.position.set(gx * 0.32, 0.78, 1.49);
    g.add(knob);
  }

  const purpleStripes = ['#B569D2', '#FAF2FF', '#B569D2', '#FAF2FF', '#B569D2'];
  const doorAwning = buildAwning(1.54, 0.48, 0.28, purpleStripes, maxAnisotropy);
  doorAwning.position.set(0, 1.88, 1.56);
  g.add(doorAwning);

  // 5. Perfectly Aligned Symmetrical Windows (Zero Crooked Angles!)
  const winSpots: Array<{ x: number; y: number; z: number; w: number; h: number }> = [
    { x: -1.52, y: 1.08, z: 1.33, w: 0.78, h: 0.82 },
    { x: 1.52, y: 1.08, z: 1.33, w: 0.78, h: 0.82 },
    { x: -1.52, y: 2.66, z: 1.33, w: 0.72, h: 0.74 },
    { x: 0, y: 2.66, z: 1.33, w: 0.72, h: 0.74 },
    { x: 1.52, y: 2.66, z: 1.33, w: 0.72, h: 0.74 },
  ];
  for (const w of winSpots) {
    const win = buildDetailedWindow(
      w.w,
      w.h,
      trimMat,
      glassMat,
      purpleBoxMat,
      purpleStripes,
      ['#F4B8D8', '#98C4EE', '#F7DF6D', '#C586E4'],
      maxAnisotropy
    );
    win.position.set(w.x, w.y, w.z);
    g.add(win);
  }

  // 6. Centered "SHOPPING · COMING SOON" Rooftop Fascia Signboard
  const signTex = makeCanvasTexture(
    640,
    208,
    (ctx) => {
      ctx.fillStyle = '#3B1D5A';
      ctx.fillRect(0, 0, 640, 208);

      ctx.strokeStyle = '#F0C84B';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 620, 188);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 66px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SHOPPING', 320, 74);

      ctx.fillStyle = '#FACC15';
      drawRoundedRectPath(ctx, 145, 122, 350, 52, 26);
      ctx.fill();

      ctx.fillStyle = '#3B1D5A';
      ctx.font = '900 30px sans-serif';
      ctx.fillText('COMING SOON', 320, 149);
    },
    maxAnisotropy
  );

  const signBoardBack = new THREE.Mesh(
    new THREE.BoxGeometry(2.58, 0.86, 0.14),
    lavenderDarkMat
  );
  signBoardBack.position.set(0, 3.86, 1.38);
  signBoardBack.castShadow = enableShadows;
  g.add(signBoardBack);

  const signFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.42, 0.74),
    new THREE.MeshBasicMaterial({ map: signTex })
  );
  signFace.position.set(0, 3.86, 1.46);
  g.add(signFace);

  return g;
}

function buildDanceClubBuilding(maxAnisotropy: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();

  const wallMat = new THREE.MeshStandardMaterial({ color: '#EFF6FF', roughness: 0.78 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.56 });
  const royalMat = new THREE.MeshStandardMaterial({ color: '#1E64B5', roughness: 0.58 });
  const neonBlueMat = new THREE.MeshStandardMaterial({
    color: '#38BDF8',
    emissive: '#0EA5E9',
    emissiveIntensity: 0.48,
    roughness: 0.28,
  });
  const neonPinkMat = new THREE.MeshStandardMaterial({
    color: '#F472B6',
    emissive: '#EC4899',
    emissiveIntensity: 0.42,
    roughness: 0.3,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#BAE6FD',
    emissive: '#38BDF8',
    emissiveIntensity: 0.26,
    roughness: 0.14,
  });
  const speakerMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.65 });

  // 1. Sleek Stepped Stage Plinth + Sky-Blue Carpeted Entry Steps
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 3.6), trimMat);
  plinth.position.set(0, 0.12, -0.05);
  plinth.receiveShadow = enableShadows;
  g.add(plinth);

  const stepLower = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.09, 0.36), trimMat);
  stepLower.position.set(0, 0.045, 1.92);
  g.add(stepLower);
  const stepCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(1.32, 0.04, 0.48),
    new THREE.MeshStandardMaterial({ color: '#2186D4', roughness: 0.72 })
  );
  stepCarpet.position.set(0, 0.13, 1.82);
  g.add(stepCarpet);

  // 2. Main 2-Story Dance Studio Hall
  const mainBody = new THREE.Mesh(new THREE.BoxGeometry(3.84, 3.06, 2.75), wallMat);
  mainBody.position.set(0, 1.77, -0.15);
  mainBody.castShadow = enableShadows;
  mainBody.receiveShadow = enableShadows;
  g.add(mainBody);

  for (const px of [-1.84, 1.84]) {
    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.18, 3.06, 0.18), royalMat);
    pilaster.position.set(px, 1.77, 1.24);
    g.add(pilaster);
  }

  const midBand = new THREE.Mesh(new THREE.BoxGeometry(3.98, 0.14, 2.9), royalMat);
  midBand.position.set(0, 1.9, -0.15);
  g.add(midBand);

  const neonStrip = new THREE.Mesh(new THREE.BoxGeometry(4.02, 0.06, 2.94), neonBlueMat);
  neonStrip.position.set(0, 1.98, -0.15);
  g.add(neonStrip);

  // 3. Rooftop Terrace Crown + Twin Spotlights
  const roofCornice = new THREE.Mesh(new THREE.BoxGeometry(4.12, 0.22, 3.02), royalMat);
  roofCornice.position.set(0, 3.4, -0.15);
  roofCornice.castShadow = enableShadows;
  g.add(roofCornice);

  const roofNeon = new THREE.Mesh(new THREE.BoxGeometry(4.16, 0.07, 3.06), neonBlueMat);
  roofNeon.position.set(0, 3.53, -0.15);
  g.add(roofNeon);

  const roofDeck = new THREE.Mesh(
    new THREE.BoxGeometry(3.65, 0.24, 2.55),
    new THREE.MeshStandardMaterial({ color: '#144480', roughness: 0.72 })
  );
  roofDeck.position.set(0, 3.63, -0.15);
  g.add(roofDeck);

  // 4. Prominent Rooftop Signboard: "VŨ ĐẠO"
  for (const tx of [-1.08, 1.08]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.68, 8), trimMat);
    post.position.set(tx, 3.92, 0.75);
    g.add(post);
  }

  const vuDaoTex = makeCanvasTexture(
    768,
    256,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 768, 256);
      grad.addColorStop(0, '#0F2E66');
      grad.addColorStop(0.5, '#1D5BB8');
      grad.addColorStop(1, '#0F2E66');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 768, 256);

      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 12;
      drawRoundedRectPath(ctx, 12, 12, 744, 232, 26);
      ctx.stroke();

      ctx.strokeStyle = '#FACC15';
      ctx.lineWidth = 5;
      drawRoundedRectPath(ctx, 26, 26, 716, 204, 18);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#38BDF8';
      ctx.shadowBlur = 18;
      ctx.font = '900 108px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VŨ ĐẠO', 384, 128);
      ctx.shadowBlur = 0;

      // Decorative left/right stars
      ctx.fillStyle = '#FACC15';
      ctx.font = 'bold 48px sans-serif';
      ctx.fillText('★', 92, 128);
      ctx.fillText('★', 676, 128);
    },
    maxAnisotropy
  );

  const roofSignHousing = new THREE.Mesh(new THREE.BoxGeometry(3.08, 1.04, 0.16), royalMat);
  roofSignHousing.position.set(0, 4.46, 0.75);
  roofSignHousing.castShadow = enableShadows;
  g.add(roofSignHousing);

  const roofSignFront = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 0.88),
    new THREE.MeshBasicMaterial({ map: vuDaoTex })
  );
  roofSignFront.position.set(0, 4.46, 0.84);
  g.add(roofSignFront);

  const roofSignBack = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 0.88),
    new THREE.MeshBasicMaterial({ map: vuDaoTex })
  );
  roofSignBack.rotation.y = Math.PI;
  roofSignBack.position.set(0, 4.46, 0.66);
  g.add(roofSignBack);

  // 5. Glowing Studio Double Entrance + Canopies
  const doorSurround = new THREE.Mesh(new THREE.BoxGeometry(1.38, 1.5, 0.14), trimMat);
  doorSurround.position.set(0, 0.99, 1.24);
  g.add(doorSurround);

  const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(1.16, 1.32, 0.06), glassMat);
  doorGlass.position.set(0, 0.94, 1.31);
  g.add(doorGlass);

  const doorCenterBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.32, 0.08), royalMat);
  doorCenterBar.position.set(0, 0.94, 1.34);
  g.add(doorCenterBar);

  const clubStripes = ['#2186D4', '#FFFFFF', '#38BDF8', '#FFFFFF', '#2186D4'];
  const clubAwning = buildAwning(1.62, 0.52, 0.28, clubStripes, maxAnisotropy);
  clubAwning.position.set(0, 1.82, 1.5);
  g.add(clubAwning);

  // 6. Symmetrical Upper Dance Studio Windows + Flanking Stage Speakers
  for (const wx of [-1.02, 1.02]) {
    const winFrame = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.92, 0.1), trimMat);
    winFrame.position.set(wx, 2.66, 1.23);
    g.add(winFrame);
    const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.76, 0.04), glassMat);
    winGlass.position.set(wx, 2.66, 1.29);
    g.add(winGlass);
    const winBar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.76, 0.04), trimMat);
    winBar.position.set(wx, 2.66, 1.32);
    g.add(winBar);
  }

  for (const sx of [-1.24, 1.24]) {
    const spk = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.92, 0.44), speakerMat);
    spk.position.set(sx, 0.7, 1.44);
    spk.castShadow = enableShadows;
    g.add(spk);

    const woofer = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16), neonBlueMat);
    woofer.rotation.x = Math.PI / 2;
    woofer.position.set(sx, 0.54, 1.66);
    g.add(woofer);

    const tweeter = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 14), neonPinkMat);
    tweeter.rotation.x = Math.PI / 2;
    tweeter.position.set(sx, 0.92, 1.66);
    g.add(tweeter);
  }

  return g;
}

function buildAppleTreeMonument(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();

  const brickMat = new THREE.MeshStandardMaterial({ color: '#D78452', roughness: 0.8 });
  const ringRadius = 1.66;
  const brickCount = 24;
  for (let i = 0; i < brickCount; i++) {
    const a = (i / brickCount) * Math.PI * 2;
    const brick = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.4), brickMat);
    brick.position.set(Math.cos(a) * ringRadius, 0.09, Math.sin(a) * ringRadius);
    brick.rotation.y = -a + Math.PI / 2;
    brick.castShadow = enableShadows;
    brick.receiveShadow = enableShadows;
    g.add(brick);
  }

  const mossTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#537C35';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#73A648';
      ctx.lineWidth = 8;
      ctx.lineCap = 'round';
      for (let r = 28; r <= 108; r += 26) {
        ctx.beginPath();
        ctx.arc(128, 128, r, 0, Math.PI * 1.65);
        ctx.stroke();
      }
    },
    maxAnisotropy
  );
  const mossDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 0.12, 28),
    new THREE.MeshStandardMaterial({ map: mossTex, roughness: 0.9 })
  );
  mossDisc.position.y = 0.06;
  mossDisc.receiveShadow = enableShadows;
  g.add(mossDisc);

  const barkTex = makeCanvasTexture(
    128,
    256,
    (ctx) => {
      ctx.fillStyle = '#8C6A48';
      ctx.fillRect(0, 0, 128, 256);
      ctx.fillStyle = '#6A4C30';
      for (let x = 6; x < 128; x += 18) {
        ctx.fillRect(x, 0, 5, 256);
      }
    },
    maxAnisotropy
  );
  const barkMat = new THREE.MeshStandardMaterial({ map: barkTex, roughness: 0.88 });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.45, 1.54, 12), barkMat);
  trunk.position.y = 0.88;
  trunk.castShadow = enableShadows;
  g.add(trunk);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    const root = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.22, 0.56, 8), barkMat);
    root.position.set(Math.cos(a) * 0.34, 0.28, Math.sin(a) * 0.34);
    root.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
    g.add(root);
  }

  const branchL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 10), barkMat);
  branchL.position.set(-0.34, 1.66, 0.15);
  branchL.rotation.z = 0.58;
  g.add(branchL);

  const branchR = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.9, 10), barkMat);
  branchR.position.set(0.36, 1.68, -0.1);
  branchR.rotation.z = -0.52;
  g.add(branchR);

  const leafTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#4CA93D';
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 48; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#5FC14D' : '#3C8E2F';
        const lx = (i * 67) % 256;
        const ly = (i * 113) % 256;
        ctx.beginPath();
        ctx.arc(lx, ly, 22, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy,
    2,
    2
  );
  const canopyMat = new THREE.MeshStandardMaterial({ map: leafTex, roughness: 0.78 });

  const lobes: Array<[number, number, number, number]> = [
    [0, 2.6, 0, 1.26],
    [-0.86, 2.3, 0.35, 0.92],
    [0.82, 2.35, 0.32, 0.95],
    [0.1, 2.38, -0.82, 0.96],
    [-0.18, 2.88, 0.38, 0.88],
  ];
  for (const [cx, cy, cz, r] of lobes) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), canopyMat);
    puff.scale.set(1.05, 0.86, 1.05);
    puff.position.set(cx, cy, cz);
    puff.castShadow = enableShadows;
    puff.receiveShadow = enableShadows;
    g.add(puff);
  }

  const appleMat = new THREE.MeshStandardMaterial({ color: '#D63232', roughness: 0.28 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#614127', roughness: 0.85 });
  const appleSpots: Array<[number, number, number]> = [
    [0.95, 2.35, 0.88],
    [1.12, 2.7, 0.42],
    [-0.88, 2.1, 0.95],
    [0.38, 2.02, 1.05],
    [-0.3, 2.72, 1.02],
  ];
  for (const [ax, ay, az] of appleSpots) {
    const app = new THREE.Group();
    app.position.set(ax, ay, az);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.23, 14, 12), appleMat);
    body.scale.set(1.06, 0.96, 1.06);
    app.add(body);
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.1, 6), stemMat);
    st.position.y = 0.21;
    app.add(st);
    g.add(app);
  }

  return g;
}

function buildPicnicBlanketSet(maxAnisotropy: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();

  const blanketTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#E89BC4';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#F5CEE2';
      ctx.lineWidth = 10;
      ctx.strokeRect(14, 14, 228, 228);

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(128, 28);
      ctx.lineTo(228, 128);
      ctx.lineTo(128, 228);
      ctx.lineTo(28, 128);
      ctx.closePath();
      ctx.stroke();

      ctx.fillStyle = '#F3B8D8';
      ctx.beginPath();
      ctx.arc(128, 128, 26, 0, Math.PI * 2);
      ctx.fill();
    },
    maxAnisotropy
  );

  // Cozy miniature picnic mat (1.42m x 1.42m, top at y = 0.045)
  const matMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.03, 1.42),
    new THREE.MeshStandardMaterial({ map: blanketTex, roughness: 0.88 })
  );
  matMesh.position.y = 0.03;
  matMesh.receiveShadow = enableShadows;
  g.add(matMesh);

  const potMat = new THREE.MeshStandardMaterial({ color: '#E8CE52', roughness: 0.38 });
  const pot = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), potMat);
  pot.scale.set(1.05, 0.86, 1.05);
  pot.position.set(0.04, 0.12, -0.03);
  g.add(pot);

  const cupMat = new THREE.MeshStandardMaterial({ color: '#EDE9D7', roughness: 0.35 });
  for (const [cx, cz] of [
    [-0.14, 0.12],
    [0.02, 0.19],
    [0.16, 0.11],
  ]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.03, 0.06, 12), cupMat);
    cup.position.set(cx, 0.075, cz);
    g.add(cup);
  }

  return g;
}

function buildCurvedHedgeAndBench(
  maxAnisotropy: number,
  enableShadows: boolean
): { hedgeGroup: THREE.Group; benchGroup: THREE.Group } {
  const hedgeGroup = new THREE.Group();
  const leafTex = makeCanvasTexture(
    128,
    128,
    (ctx) => {
      ctx.fillStyle = '#4B7B42';
      ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 28; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#598D4F' : '#3E6A36';
        ctx.beginPath();
        ctx.arc((i * 53) % 128, (i * 89) % 128, 16, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    maxAnisotropy,
    3,
    1
  );
  const hedgeMat = new THREE.MeshStandardMaterial({ map: leafTex, roughness: 0.86 });

  // Compact chibi hedge arc (height ~0.50m, inner radius 0.58m, outer radius 0.90m)
  const arcShape = new THREE.Shape();
  const innerR = 0.58;
  const outerR = 0.90;
  const startA = -Math.PI * 0.42;
  const endA = Math.PI * 0.42;
  arcShape.absarc(0, 0, outerR, startA, endA, false);
  arcShape.lineTo(Math.cos(endA) * innerR, Math.sin(endA) * innerR);
  arcShape.absarc(0, 0, innerR, endA, startA, true);
  arcShape.closePath();

  const hedgeGeo = new THREE.ExtrudeGeometry(arcShape, {
    depth: 0.46,
    bevelEnabled: true,
    bevelThickness: 0.04,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 20,
  });
  hedgeGeo.rotateX(-Math.PI / 2);
  const hedgeMesh = new THREE.Mesh(hedgeGeo, hedgeMat);
  hedgeMesh.position.y = 0.04;
  hedgeMesh.castShadow = enableShadows;
  hedgeMesh.receiveShadow = enableShadows;
  hedgeGroup.add(hedgeMesh);

  // Cozy proportional chibi Wooden Park Bench (seat slat TOP = 0.25m!)
  const benchGroup = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#C98548', roughness: 0.72 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#6E7F7A', metalness: 0.45, roughness: 0.44 });

  for (const sx of [-0.44, 0.44]) {
    const legF = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.06), ironMat);
    legF.position.set(sx, 0.12, 0.14);
    benchGroup.add(legF);
    const legB = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 0.06), ironMat);
    legB.position.set(sx, 0.24, -0.13);
    legB.rotation.x = -0.14;
    benchGroup.add(legB);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.045, 0.32), ironMat);
    arm.position.set(sx, 0.31, 0.01);
    benchGroup.add(arm);
  }

  // Seat slats: centered at y = 0.234, height = 0.032 -> exact top surface = 0.250m!
  for (let s = 0; s < 3; s++) {
    const seatSlat = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.032, 0.085), woodMat);
    seatSlat.position.set(0, 0.234, -0.055 + s * 0.095);
    seatSlat.castShadow = enableShadows;
    benchGroup.add(seatSlat);
  }
  for (let b = 0; b < 3; b++) {
    const backSlat = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.065, 0.034), woodMat);
    backSlat.position.set(0, 0.34 + b * 0.082, -0.14 - b * 0.011);
    backSlat.rotation.x = -0.15;
    backSlat.castShadow = enableShadows;
    benchGroup.add(backSlat);
  }

  return { hedgeGroup, benchGroup };
}

function buildStreetlampWithFlowerPlinth(enableShadows: boolean): {
  group: THREE.Group;
  glowMesh: THREE.Mesh;
} {
  const g = new THREE.Group();

  const stoneMat = new THREE.MeshStandardMaterial({ color: '#E3E1DC', roughness: 0.78 });
  const stoneTrimMat = new THREE.MeshStandardMaterial({ color: '#BFC2C7', roughness: 0.82 });
  const postMat = new THREE.MeshStandardMaterial({ color: '#6A847F', metalness: 0.28, roughness: 0.48 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#4E6560', metalness: 0.32, roughness: 0.46 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: '#73D5E8',
    emissive: '#4DC4DA',
    emissiveIntensity: 0.52,
    roughness: 0.18,
  });

  const basePlate = new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.12, 0.78), stoneTrimMat);
  basePlate.position.y = 0.06;
  basePlate.receiveShadow = enableShadows;
  g.add(basePlate);

  for (const fx of [-0.76, 0.76]) {
    const trough = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.24, 0.64), stoneMat);
    trough.position.set(fx, 0.24, 0);
    trough.castShadow = enableShadows;
    trough.receiveShadow = enableShadows;
    g.add(trough);

    const dirt = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.06, 0.5),
      new THREE.MeshStandardMaterial({ color: '#5A7B3B', roughness: 0.9 })
    );
    dirt.position.set(fx, 0.39, 0);
    g.add(dirt);

    const fl = buildFlowerCluster(['#E888B5', '#88BBE8', '#F2D664', '#BA8AE0'], 6, 0.5);
    fl.position.set(fx, 0.42, 0);
    g.add(fl);
  }

  const centerPlinth = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.68), stoneMat);
  centerPlinth.position.y = 0.33;
  centerPlinth.castShadow = enableShadows;
  g.add(centerPlinth);

  const plinthCap = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.1, 0.76), stoneTrimMat);
  plinthCap.position.y = 0.59;
  g.add(plinthCap);

  const postBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.34, 12), postMat);
  postBase.position.y = 0.81;
  g.add(postBase);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.125, 1.92, 12), postMat);
  shaft.position.y = 1.94;
  shaft.castShadow = enableShadows;
  g.add(shaft);

  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.08), postMat);
    arm.position.set(side * 0.29, 2.38, 0);
    arm.rotation.z = side * 0.12;
    g.add(arm);
    const curl = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.036, 8, 12, Math.PI * 1.4), postMat);
    curl.position.set(side * 0.56, 2.32, 0);
    curl.rotation.z = side * 0.4;
    g.add(curl);
  }

  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.12, 0.12, 4), capMat);
  lanternBase.rotation.y = Math.PI / 4;
  lanternBase.position.y = 2.94;
  g.add(lanternBase);

  const glowMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.19, 0.44, 4), glassMat);
  glowMesh.rotation.y = Math.PI / 4;
  glowMesh.position.y = 3.22;
  g.add(glowMesh);

  const roofCap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.24, 4), capMat);
  roofCap.rotation.y = Math.PI / 4;
  roofCap.position.y = 3.55;
  g.add(roofCap);

  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), capMat);
  finial.position.y = 3.7;
  g.add(finial);

  return { group: g, glowMesh };
}

function buildEmptyLotWithSignboard(
  lot: TownEmptyLot,
  maxAnisotropy: number,
  enableShadows: boolean
): { group: THREE.Group; highlightRing: THREE.Mesh } {
  const g = new THREE.Group();
  g.position.set(lot.x, 0, lot.z);

  const padTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#8CD25D';
      ctx.fillRect(0, 0, 256, 256);
      ctx.strokeStyle = '#EFE9CF';
      ctx.lineWidth = 10;
      ctx.setLineDash([18, 12]);
      ctx.strokeRect(12, 12, 232, 232);
      ctx.setLineDash([]);
    },
    maxAnisotropy
  );

  const padMesh = new THREE.Mesh(
    new THREE.BoxGeometry(lot.width, 0.04, lot.depth),
    new THREE.MeshStandardMaterial({ map: padTex, roughness: 0.9 })
  );
  padMesh.position.y = 0.02;
  padMesh.receiveShadow = enableShadows;
  g.add(padMesh);

  const highlightRing = new THREE.Mesh(
    new THREE.RingGeometry(
      Math.min(lot.width, lot.depth) * 0.47,
      Math.min(lot.width, lot.depth) * 0.53,
      4
    ),
    new THREE.MeshBasicMaterial({
      color: '#FFD447',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.92,
    })
  );
  highlightRing.rotation.x = -Math.PI / 2;
  highlightRing.rotation.z = Math.PI / 4;
  highlightRing.position.y = 0.06;
  highlightRing.visible = false;
  g.add(highlightRing);

  const stakeMat = new THREE.MeshStandardMaterial({ color: '#9E6E42', roughness: 0.82 });
  const hw = lot.width * 0.46;
  const hd = lot.depth * 0.46;
  for (const [cx, cz] of [
    [-hw, -hd],
    [hw, -hd],
    [-hw, hd],
    [hw, hd],
  ]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.34, 8), stakeMat);
    post.position.set(cx, 0.19, cz);
    post.castShadow = enableShadows;
    g.add(post);
  }

  // Cute compact signboard
  const signGroup = new THREE.Group();
  signGroup.position.set(lot.signOffsetX, 0, lot.signOffsetZ);
  signGroup.rotation.y = lot.signRotY;
  signGroup.scale.setScalar(0.72);

  const legL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.96, 8), stakeMat);
  legL.position.set(-0.34, 0.48, 0);
  legL.castShadow = enableShadows;
  signGroup.add(legL);

  const legR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.96, 8), stakeMat);
  legR.position.set(0.34, 0.48, 0);
  legR.castShadow = enableShadows;
  signGroup.add(legR);

  const boardFrame = new THREE.Mesh(
    new THREE.BoxGeometry(1.36, 0.86, 0.08),
    new THREE.MeshStandardMaterial({ color: '#7A502C', roughness: 0.78 })
  );
  boardFrame.position.set(0, 1.0, 0);
  boardFrame.castShadow = enableShadows;
  signGroup.add(boardFrame);

  const signFaceTex = makeCanvasTexture(
    512,
    320,
    (ctx) => {
      ctx.fillStyle = '#FFF9E8';
      ctx.fillRect(0, 0, 512, 320);

      ctx.strokeStyle = '#C99B5E';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, 492, 300);

      ctx.fillStyle = '#36A652';
      drawRoundedRectPath(ctx, 28, 24, 456, 56, 12);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 28px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KHU ĐẤT TRỐNG', 256, 54);

      ctx.fillStyle = '#3B2816';
      ctx.font = '900 84px sans-serif';
      ctx.fillText(lot.code, 256, 160);

      ctx.fillStyle = '#7A5B3A';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText(lot.locationNote, 256, 256);
    },
    maxAnisotropy
  );

  const boardFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.74),
    new THREE.MeshStandardMaterial({ map: signFaceTex, roughness: 0.55 })
  );
  boardFace.position.set(0, 1.0, 0.065);
  signGroup.add(boardFace);

  const boardBack = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.74),
    new THREE.MeshStandardMaterial({ map: signFaceTex, roughness: 0.55 })
  );
  boardBack.rotation.y = Math.PI;
  boardBack.position.set(0, 1.0, -0.065);
  signGroup.add(boardBack);

  g.add(signGroup);
  tagInteractable(g, 'lot', lot.id, lot.title, lot.locationNote);

  return { group: g, highlightRing };
}

function buildPerimeterTree(x: number, z: number, scale: number, enableShadows: boolean): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale * 0.74);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.28, 1.25, 10),
    new THREE.MeshStandardMaterial({ color: '#835E3F', roughness: 0.88 })
  );
  trunk.position.y = 0.62;
  trunk.castShadow = enableShadows;
  g.add(trunk);

  const leafMat = new THREE.MeshStandardMaterial({ color: '#4EA63F', roughness: 0.8 });
  const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.88, 12, 10), leafMat);
  c1.position.y = 1.72;
  c1.castShadow = enableShadows;
  g.add(c1);
  const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), leafMat);
  c2.position.set(0.45, 1.48, 0.25);
  g.add(c2);
  const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), leafMat);
  c3.position.set(-0.44, 1.52, -0.2);
  g.add(c3);

  return g;
}

function buildUnifiedCobblestoneRoad(
  maxAnisotropy: number,
  enableShadows: boolean
): THREE.Group {
  const g = new THREE.Group();

  const cobbleTex = makeCanvasTexture(
    256,
    256,
    (ctx) => {
      ctx.fillStyle = '#8B806F';
      ctx.fillRect(0, 0, 256, 256);
      const tones = ['#C5BBA6', '#B7AD98', '#CFC6B3', '#ACA18C'];
      const rows = 5;
      const cols = 4;
      const cw = 256 / cols;
      const ch = 256 / rows;
      for (let r = 0; r < rows; r++) {
        const shift = r % 2 === 0 ? 0 : cw * 0.5;
        for (let c = -1; c <= cols; c++) {
          ctx.fillStyle = tones[(r * 3 + c + 5) % tones.length];
          const x = c * cw + shift + 5;
          const y = r * ch + 5;
          const rw = cw - 10;
          const rh = ch - 10;
          drawRoundedRectPath(ctx, x, y, rw, rh, 14);
          ctx.fill();
        }
      }
    },
    maxAnisotropy,
    0.85,
    0.85
  );

  // Compact chibi cobblestone plaza & cross-avenues (forecourts stop at -2.08 cleanly ahead of building steps!)
  const pts: Array<[number, number]> = [
    [-0.82, -8.5],
    [0.82, -8.5],
    [0.82, -1.72],
    [2.15, -1.72],
    [2.15, -2.08],
    [3.85, -2.08],
    [3.85, -1.62],
    [6.55, -1.62],
    [6.55, -2.08],
    [8.15, -2.08],
    [8.15, -1.62],
    [9.4, -1.62],
    [9.4, -0.4],
    [1.42, -0.4],
    [0.82, 0.2],
    [0.82, 8.5],
    [-0.82, 8.5],
    [-0.82, 0.2],
    [-1.42, -0.4],
    [-8.6, -0.4],
    [-8.6, -1.62],
    [-3.85, -1.62],
    [-3.85, -2.08],
    [-2.15, -2.08],
    [-2.15, -1.72],
    [-0.82, -1.72],
  ];

  const roadShape = new THREE.Shape();
  roadShape.moveTo(pts[0][0], -pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    roadShape.lineTo(pts[i][0], -pts[i][1]);
  }
  roadShape.closePath();

  const roadGeo = new THREE.ExtrudeGeometry(roadShape, {
    depth: 0.032,
    bevelEnabled: false,
  });
  roadGeo.rotateX(-Math.PI / 2);

  const roadMesh = new THREE.Mesh(
    roadGeo,
    new THREE.MeshStandardMaterial({ map: cobbleTex, roughness: 0.86 })
  );
  roadMesh.position.y = 0.022;
  roadMesh.receiveShadow = enableShadows;
  g.add(roadMesh);

  return g;
}

export function buildMySimsTownScene(
  maxAnisotropy: number,
  enableShadows: boolean
): TownSceneHandle {
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const lotHighlightRings = new Map<string, THREE.Mesh>();

  // 1. Vibrant MySims Clover-Lawn Meadow Ground (y = 0)
  const grassTex = makeCanvasTexture(
    512,
    512,
    (ctx) => {
      ctx.fillStyle = '#6CC242';
      ctx.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 65; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#79CC4E' : '#5DB236';
        ctx.globalAlpha = 0.55;
        const cx = (i * 97) % 512;
        const cy = (i * 151) % 512;
        ctx.beginPath();
        ctx.arc(cx, cy, 22 + (i % 4) * 8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
    maxAnisotropy,
    12,
    12
  );

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(32, 48),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = enableShadows;
  group.add(ground);

  const valleyPoints = [
    new THREE.Vector2(13.5, 0.02),
    new THREE.Vector2(16.5, 0.35),
    new THREE.Vector2(21.0, 1.25),
    new THREE.Vector2(27.0, 1.85),
    new THREE.Vector2(31.5, 0.02),
  ];
  const valleyMesh = new THREE.Mesh(
    new THREE.LatheGeometry(valleyPoints, 40),
    new THREE.MeshStandardMaterial({ color: '#61B539', roughness: 0.92 })
  );
  group.add(valleyMesh);

  // 2. Unified Seamless Cobblestone Cross-Plaza Road
  group.add(buildUnifiedCobblestoneRoad(maxAnisotropy, enableShadows));

  // 3. Upper-Left Italian Bistro "Bella Pasta" (cozy miniature scale 0.64x!)
  const restaurant = buildItalianRestaurant(maxAnisotropy, enableShadows);
  restaurant.position.set(-2.95, 0, -3.55);
  restaurant.scale.setScalar(0.64);
  tagInteractable(
    restaurant,
    'landmark',
    'italian-bistro',
    'Nhà hàng Mì Ý Bella',
    'Quán pasta & bánh táo đặc sản quảng trường'
  );
  group.add(restaurant);
  interactables.push(restaurant);

  // 4. Upper-Right Symmetrical Shopping Boutique ("SHOPPING · COMING SOON")
  const shoppingMall = buildShoppingMall(maxAnisotropy, enableShadows);
  shoppingMall.position.set(3.0, 0, -3.55);
  shoppingMall.scale.setScalar(0.64);
  tagInteractable(
    shoppingMall,
    'landmark',
    'shopping-mall',
    'Trung Tâm Shopping',
    'Coming soon · Khu mua sắm sắp khai trương!'
  );
  group.add(shoppingMall);
  interactables.push(shoppingMall);

  // 4B. Shifted East Lot A2 -> "VŨ ĐẠO" Dance Club (Click building to enter Dance Room!)
  const danceClub = buildDanceClubBuilding(maxAnisotropy, enableShadows);
  danceClub.position.set(7.35, 0, -3.45);
  danceClub.scale.setScalar(0.66);
  tagInteractable(
    danceClub,
    'landmark',
    'dance-club',
    'Phòng Nhảy Vũ Đạo',
    'Bấm để vào Phòng Nhảy ngay!'
  );
  group.add(danceClub);
  interactables.push(danceClub);

  // 5. Giant Apple Tree & Terracotta Brick Planter (cozy miniature scale 0.64x!)
  const appleTree = buildAppleTreeMonument(maxAnisotropy, enableShadows);
  appleTree.position.set(-3.45, 0, 2.25);
  appleTree.scale.setScalar(0.64);
  tagInteractable(
    appleTree,
    'landmark',
    'apple-tree',
    'Cây Táo Quảng Trường',
    'Cây táo cổ thụ biểu tượng của thị trấn'
  );
  group.add(appleTree);
  interactables.push(appleTree);

  // 6. Pink Picnic Blanket & Tea Set
  const picnic = buildPicnicBlanketSet(maxAnisotropy, enableShadows);
  picnic.position.set(-1.45, 0, 1.42);
  tagInteractable(
    picnic,
    'picnic',
    'picnic-mat',
    'Thảm Picnic Hồng',
    'Bấm để ngồi xuống thưởng trà chiều cùng mọi người'
  );
  group.add(picnic);
  interactables.push(picnic);

  // 7. Smooth Curved Hedge & Proportional Chibi Park Bench
  const { hedgeGroup, benchGroup } = buildCurvedHedgeAndBench(
    maxAnisotropy,
    enableShadows
  );
  hedgeGroup.position.set(1.75, 0, 2.35);
  group.add(hedgeGroup);

  benchGroup.position.set(1.68, 0, 2.35);
  benchGroup.rotation.y = -Math.PI / 2;
  tagInteractable(
    benchGroup,
    'bench',
    'park-bench',
    'Ghế Gỗ Công Viên',
    'Bấm để ngồi nghỉ ngắm quảng trường'
  );
  group.add(benchGroup);
  interactables.push(benchGroup);

  // 8. Symmetrical Twin MySims Streetlamps (cozy miniature scale 0.64x!)
  const lampGlowMeshes: THREE.Mesh[] = [];
  const leftLamp = buildStreetlampWithFlowerPlinth(enableShadows);
  leftLamp.group.position.set(-1.65, 0, 0.22);
  leftLamp.group.scale.setScalar(0.64);
  group.add(leftLamp.group);
  lampGlowMeshes.push(leftLamp.glowMesh);

  const rightLamp = buildStreetlampWithFlowerPlinth(enableShadows);
  rightLamp.group.position.set(1.65, 0, 0.22);
  rightLamp.group.scale.setScalar(0.64);
  group.add(rightLamp.group);
  lampGlowMeshes.push(rightLamp.glowMesh);

  // Scattered wildflower accents on open lawn
  for (const [fx, fz] of [
    [2.9, 0.7],
    [3.4, 2.5],
    [-2.7, 0.6],
    [-4.3, 0.45],
    [2.9, 3.6],
  ]) {
    const cl = buildFlowerCluster(['#E888B5', '#88BBE8', '#F2D664'], 4, 0.42);
    cl.position.set(fx, 0, fz);
    group.add(cl);
  }

  // 9. Four Clearly Marked Empty Buildable Lots Facing the Road (LÔ A1, A2, B1, B2)
  for (const lot of TOWN_EMPTY_LOTS) {
    const { group: lotGroup, highlightRing } = buildEmptyLotWithSignboard(
      lot,
      maxAnisotropy,
      enableShadows
    );
    group.add(lotGroup);
    lotHighlightRings.set(lot.id, highlightRing);
    interactables.push(lotGroup);
  }

  // 10. Natural Perimeter Trees Framing the Miniature Town
  const perimeterTrees: Array<[number, number, number]> = [
    [-9.2, -5.2, 1.1],
    [-6.6, -6.9, 1.0],
    [-1.2, -7.8, 1.15],
    [6.8, -6.9, 1.05],
    [9.9, -4.9, 1.12],
    [-9.1, 3.2, 1.05],
    [9.2, 3.1, 1.08],
    [-3.8, 7.6, 1.1],
    [4.4, 7.4, 1.05],
  ];
  for (const [tx, tz, sc] of perimeterTrees) {
    group.add(buildPerimeterTree(tx, tz, sc, enableShadows));
  }

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          m.map?.dispose();
          m.dispose();
        });
      }
    });
  };

  return {
    group,
    lampGlowMeshes,
    lotHighlightRings,
    interactables,
    dispose,
  };
}
