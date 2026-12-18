import * as THREE from 'three';
import {
  createMirrorGlassTexture,
  createMySimRugTexture,
  createTerracottaFloorTexture,
} from './mysimsTextures';

export interface MySimsStageHandle {
  group: THREE.Group;
  shadowDisc: THREE.Mesh;
  dispose: () => void;
}

export function buildMySimsDressingRoom(
  maxAnisotropy: number,
  receiveShadows: boolean
): MySimsStageHandle {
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

  const group = new THREE.Group();

  // ---------------- TERRACOTTA TILED BOUTIQUE FLOOR ----------------
  const floorTex = trackTex(createTerracottaFloorTexture(maxAnisotropy));
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: floorTex,
      roughness: 0.85,
      metalness: 0.02,
    })
  );
  const floor = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(6.5, 48)), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = receiveShadows;
  group.add(floor);

  // ---------------- ICONIC STRIPED CIRCULAR RUG ----------------
  const rugTex = trackTex(createMySimRugTexture(maxAnisotropy));
  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rugTex,
      roughness: 0.90,
      metalness: 0.0,
    })
  );
  const rug = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.76, 0.78, 0.018, 48)), rugMat);
  rug.position.y = 0.009;
  rug.receiveShadow = receiveShadows;
  group.add(rug);

  // Soft contact shadow directly under sneakers
  const shadowMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: '#462614',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    })
  );
  const shadowDisc = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.28, 28)), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.020;
  group.add(shadowDisc);

  // ---------------- STANDING WOODEN CHEVAL MIRROR BEHIND CHARACTER ----------------
  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#634E2F',
      roughness: 0.72,
      metalness: 0.04,
    })
  );
  const darkWoodMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#493821',
      roughness: 0.76,
      metalness: 0.04,
    })
  );
  const glassTex = trackTex(createMirrorGlassTexture(maxAnisotropy));
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: glassTex,
      roughness: 0.25,
      metalness: 0.16,
    })
  );

  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(0, 0, -0.78);

  // Frame panel + mirror glass
  const frameOuter = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.92, 1.56, 0.075)),
    woodMat
  );
  frameOuter.position.set(0, 1.02, 0);
  frameOuter.castShadow = receiveShadows;
  mirrorGroup.add(frameOuter);

  const glass = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(0.76, 1.38)),
    glassMat
  );
  glass.position.set(0, 1.02, 0.041);
  mirrorGroup.add(glass);

  // Turned wooden side posts with spherical finials & pedestal feet (matching image_d5d24381.png!)
  for (const side of [-1, 1]) {
    const post = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.055, 0.068, 1.32, 14)),
      woodMat
    );
    post.position.set(side * 0.56, 0.70, 0);
    post.castShadow = receiveShadows;
    mirrorGroup.add(post);

    const bulb = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.082, 14, 12)),
      darkWoodMat
    );
    bulb.scale.set(1.0, 1.32, 1.0);
    bulb.position.set(side * 0.56, 0.68, 0);
    mirrorGroup.add(bulb);

    const finial = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.072, 14, 12)),
      woodMat
    );
    finial.position.set(side * 0.56, 1.40, 0);
    mirrorGroup.add(finial);

    const foot = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.22, 0.08, 0.36)),
      darkWoodMat
    );
    foot.position.set(side * 0.56, 0.04, 0.04);
    mirrorGroup.add(foot);
  }

  group.add(mirrorGroup);

  // ---------------- COZY OLIVE-GREEN WOOD-PANELED BOUTIQUE BACKDROP ----------------
  const wallGreenMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#465438',
      roughness: 0.88,
      metalness: 0.0,
    })
  );
  const wallUpperMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#63533D',
      roughness: 0.90,
      metalness: 0.0,
    })
  );

  const backWall = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11, 5.2)), wallUpperMat);
  backWall.position.set(0, 2.6, -2.15);
  group.add(backWall);

  const wainscot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 1.35, 0.06)), wallGreenMat);
  wainscot.position.set(0, 0.67, -2.10);
  group.add(wainscot);

  const trimRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(11, 0.09, 0.11)), darkWoodMat);
  trimRail.position.set(0, 1.34, -2.08);
  group.add(trimRail);

  // Subtle hanging wardrobe shelf + garments on left & right walls for cozy shop depth
  const garmentColors = ['#5B373E', '#7A5442', '#3F4B5C'];
  for (let i = 0; i < 3; i++) {
    const rackShirt = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(0.16, 0.52, 6)),
      trackMat(new THREE.MeshStandardMaterial({ color: garmentColors[i], roughness: 0.82 }))
    );
    rackShirt.position.set(-1.75 + i * 0.28, 1.52, -1.75);
    group.add(rackShirt);
  }

  const shelfBar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.1, 0.08, 0.42)), darkWoodMat);
  shelfBar.position.set(-1.45, 1.85, -1.85);
  group.add(shelfBar);

  const dispose = () => {
    for (const item of disposables) {
      item.dispose();
    }
  };

  return {
    group,
    shadowDisc,
    dispose,
  };
}
