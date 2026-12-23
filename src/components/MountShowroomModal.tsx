import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Bike, Check, Coins, Gem, Snowflake, Sparkles, User, X } from 'lucide-react';
import { buildMySim3D } from '../three/mysimsBuilder';
import {
  applyCarpetRiderPose,
  applyStagRiderPose,
  applyVespaRiderPose,
  buildMount3D,
  MountRig3D,
} from '../three/mysimsMounts';
import { createSafeWebGLRenderer } from '../three/rendererSetup';
import { MOUNT_CATALOG, MountId, MountSpec } from '../types/mounts';
import { MySimConfig } from '../types/mysims';

interface MountShowroomModalProps {
  open: boolean;
  coins: number;
  gems: number;
  simConfig: MySimConfig;
  ownedMounts: MountId[];
  activeMount: MountId | null;
  onClose: () => void;
  onBuyMount: (spec: MountSpec) => boolean;
  onEquipMount: (id: MountId) => void;
  onRideNow: (id: MountId) => void;
}

function MountPreviewStage({
  spec,
  simConfig,
  showRider,
}: {
  spec: MountSpec;
  simConfig: MySimConfig;
  showRider: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const specRef = useRef(spec);
  specRef.current = spec;
  const simConfigRef = useRef(simConfig);
  simConfigRef.current = simConfig;
  const showRiderRef = useRef(showRider);
  showRiderRef.current = showRider;

  const rebuildRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const width = el.clientWidth || 520;
    const height = el.clientHeight || 340;
    const { renderer, isSoftwareGl, afterDraw } = createSafeWebGLRenderer(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.innerHTML = '';
    el.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#F5EDE0');
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
    camera.position.set(1.85, 1.08, 1.85);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.45, 0);
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 1.3;
    controls.maxDistance = 5.6;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.20;
    controls.update();

    const hemi = new THREE.HemisphereLight('#FFFBF2', '#D8C7AE', 0.95);
    scene.add(hemi);
    const key = new THREE.DirectionalLight('#FFF5E0', 1.65);
    key.position.set(3.2, 4.6, 2.8);
    key.castShadow = !isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 12;
    const d = 2.0;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);

    const rim = new THREE.DirectionalLight('#BFE3FF', 0.85);
    rim.position.set(-2.8, 2.2, -2.5);
    scene.add(rim);

    // Sleek circular gallery podium
    const podiumMat = new THREE.MeshStandardMaterial({ color: '#FAF6EE', roughness: 0.28, metalness: 0.08 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#DFAD4A', roughness: 0.24, metalness: 0.82 });
    const baseMat = new THREE.MeshStandardMaterial({ color: '#2B2520', roughness: 0.42, metalness: 0.35 });
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      emissive: specRef.current.bodyColor,
      emissiveIntensity: 0.82,
      roughness: 0.2,
    });

    const podBase = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.18, 0.09, 40), baseMat);
    podBase.position.y = -0.09;
    const podTop = new THREE.Mesh(new THREE.CylinderGeometry(1.06, 1.08, 0.05, 40), podiumMat);
    podTop.position.y = -0.025;
    podTop.receiveShadow = !isSoftwareGl;
    const podRing = new THREE.Mesh(new THREE.TorusGeometry(1.09, 0.014, 10, 44), ringMat);
    podRing.rotation.x = Math.PI * 0.5;
    podRing.position.y = -0.035;
    const goldLip = new THREE.Mesh(new THREE.TorusGeometry(1.02, 0.008, 8, 42), trimMat);
    goldLip.rotation.x = Math.PI * 0.5;
    goldLip.position.y = 0.002;
    scene.add(podBase, podTop, podRing, goldLip);

    const showcaseGroup = new THREE.Group();
    scene.add(showcaseGroup);

    let activeMountRig: MountRig3D | null = null;
    let activeRider: ReturnType<typeof buildMySim3D> | null = null;

    const mountContent = () => {
      if (activeMountRig) {
        showcaseGroup.remove(activeMountRig.group);
        activeMountRig.dispose();
        activeMountRig = null;
      }
      if (activeRider) {
        showcaseGroup.remove(activeRider.group);
        activeRider.dispose();
        activeRider = null;
      }
      const isStag = specRef.current.kind === 'stag';
      if (scene.background instanceof THREE.Color) {
        scene.background.set(isStag ? '#061124' : '#F5EDE0');
      }
      podiumMat.color.set(isStag ? '#122645' : '#FAF6EE');
      podiumMat.roughness = isStag ? 0.22 : 0.28;
      trimMat.color.set(isStag ? '#AEE2FF' : '#DFAD4A');
      ringMat.emissive.set(isStag ? '#8CD8FF' : specRef.current.bodyColor);
      ringMat.emissiveIntensity = isStag ? 0.95 : 0.82;
      activeMountRig = buildMount3D(
        specRef.current,
        renderer.capabilities.getMaxAnisotropy(),
        !isSoftwareGl
      );
      showcaseGroup.add(activeMountRig.group);

      if (showRiderRef.current) {
        activeRider = buildMySim3D(
          simConfigRef.current,
          renderer.capabilities.getMaxAnisotropy(),
          !isSoftwareGl
        );
        if (specRef.current.kind === 'carpet') {
          applyCarpetRiderPose(activeRider, 0, specRef.current.hoverHeight, 0.1, 0);
          controls.target.set(0, 0.62, 0);
          camera.position.set(1.95, 1.25, 2.05);
        } else if (isStag) {
          applyStagRiderPose(activeRider, 0, 0, 0);
          controls.target.set(0, 1.15, 0.06);
          camera.position.set(3.25, 1.65, 3.05);
        } else {
          applyVespaRiderPose(activeRider, 0, 0.2, 0);
          controls.target.set(0, 0.48, 0);
          camera.position.set(1.62, 0.88, 1.62);
        }
        showcaseGroup.add(activeRider.group);
      } else {
        if (specRef.current.kind === 'carpet') {
          controls.target.set(0, 0.46, 0);
          camera.position.set(1.85, 1.18, 1.95);
        } else if (isStag) {
          controls.target.set(0, 1.08, 0.06);
          camera.position.set(3.05, 1.55, 2.85);
        } else {
          controls.target.set(0, 0.38, 0);
          camera.position.set(1.52, 0.82, 1.52);
        }
      }
      controls.update();
    };
    rebuildRef.current = mountContent;
    mountContent();

    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();
    let userDragging = false;
    const onStart = () => {
      userDragging = true;
    };
    const onEnd = () => {
      userDragging = false;
    };
    controls.addEventListener('start', onStart);
    controls.addEventListener('end', onEnd);

    const onResize = () => {
      if (!el || disposed) return;
      const w = el.clientWidth || 520;
      const h = el.clientHeight || 340;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const ro = new ResizeObserver(onResize);
    ro.observe(el);

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      if (!userDragging && !isSoftwareGl) {
        showcaseGroup.rotation.y += dt * 0.30;
      }
      if (activeMountRig?.updateAnimation) {
        activeMountRig.updateAnimation(elapsed, specRef.current.kind === 'stag' ? 0 : 0.12, 0);
      }
      if (activeRider) {
        if (specRef.current.kind === 'carpet') {
          applyCarpetRiderPose(activeRider, elapsed, specRef.current.hoverHeight, 0.12, 0);
        } else if (specRef.current.kind === 'stag') {
          applyStagRiderPose(activeRider, elapsed, 0, 0);
        } else {
          applyVespaRiderPose(activeRider, elapsed, 0.2, 0);
        }
      }
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) frameId = afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('end', onEnd);
      controls.dispose();
      if (activeMountRig) activeMountRig.dispose();
      if (activeRider) activeRider.dispose();
      podiumMat.dispose();
      trimMat.dispose();
      baseMat.dispose();
      ringMat.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    rebuildRef.current?.();
  }, [spec.id, showRider, simConfig]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full cursor-grab touch-none active:cursor-grabbing"
    />
  );
}

export function MountShowroomModal({
  open,
  coins,
  gems,
  simConfig,
  ownedMounts,
  activeMount,
  onClose,
  onBuyMount,
  onEquipMount,
  onRideNow,
}: MountShowroomModalProps) {
  const [selectedId, setSelectedId] = useState<MountId>('vespa-pink');
  const [showRider, setShowRider] = useState<boolean>(true);

  if (!open) return null;

  const selectedSpec =
    MOUNT_CATALOG.find((m) => m.id === selectedId) ?? MOUNT_CATALOG[0];
  const isOwned = ownedMounts.includes(selectedSpec.id);
  const isEquipped = activeMount === selectedSpec.id;
  const canAfford = coins >= selectedSpec.price;

  return (
    <div className="pointer-events-auto fixed inset-0 z-30 flex flex-col bg-[#FAF4E8] text-[#3B2B1C]">
      {/* Compact Slim Header Bar */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E4D5B8] bg-[#F2E6D0] px-3 py-1.5 sm:px-4">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2D241E] text-[#F5C451]">
            <Bike className="h-4 w-4" />
          </div>
          <h1 className="text-sm font-extrabold leading-none sm:text-[15px]">
            Showroom Tọa Kỵ
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="flex items-center gap-2.5 rounded-lg border border-[#DFCFAF] bg-white px-2.5 py-1">
            <span className="flex items-center gap-1 text-[11px] font-extrabold text-[#43311F]">
              <Coins className="h-3.5 w-3.5 text-[#E39B1D]" />
              <span className="tabular-nums">{coins.toLocaleString('vi-VN')}</span>
            </span>
            <span className="flex items-center gap-1 text-[11px] font-extrabold text-[#236D94]">
              <Gem className="h-3.5 w-3.5 text-[#37B2EC]" />
              <span className="tabular-nums">{gems}</span>
            </span>
          </div>
          <button
            type="button"
            aria-label="Đóng Showroom"
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#D8C5A0] bg-white text-[#43311F] hover:bg-[#EFE1C4]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Interactive 3D Stage (fills main viewport cleanly!) */}
      <div className="relative min-h-[240px] flex-1 bg-[#F5EDE0]">
        <MountPreviewStage
          spec={selectedSpec}
          simConfig={simConfig}
          showRider={showRider}
        />

        {/* Minimal Tier Badge */}
        <div
          className={`pointer-events-none absolute top-3 left-3 flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-extrabold shadow-sm ${
            selectedSpec.tier === 'S'
              ? 'bg-gradient-to-r from-[#8C152B] to-[#16346B] text-[#FDE68A]'
              : 'bg-[#2B231E] text-[#FDE68A]'
          }`}
        >
          {selectedSpec.tier === 'S' && <Sparkles className="h-3 w-3 text-[#F5C451]" />}
          <span>{selectedSpec.name} · Bậc {selectedSpec.tier}</span>
        </div>

        {/* Toggle rider pose preview */}
        <button
          type="button"
          onClick={() => setShowRider((v) => !v)}
          className={`absolute top-3 right-3 flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-extrabold shadow-sm transition-colors ${
            showRider
              ? 'border-[#36A652] bg-[#36A652] text-white'
              : 'border-[#D8C5A0] bg-white text-[#4B3723] hover:bg-[#F9F2E4]'
          }`}
        >
          <User className="h-3.5 w-3.5" />
          <span>{showRider ? 'Ẩn NV' : 'Xem lái'}</span>
        </button>

        {/* Bottom Action CTA pill floating cleanly over stage bottom */}
        <div className="absolute right-3 bottom-3 left-3 flex items-center justify-end gap-2">
          {isOwned ? (
            <>
              <button
                type="button"
                onClick={() => onEquipMount(selectedSpec.id)}
                className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold shadow-md ${
                  isEquipped
                    ? 'border border-[#36A652] bg-[#EAF7ED] text-[#1E6330]'
                    : 'bg-[#4E3A28] text-white hover:bg-[#3B2B1C]'
                }`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>{isEquipped ? 'Đang chọn' : 'Chọn'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onRideNow(selectedSpec.id);
                  onClose();
                }}
                className="flex items-center gap-1.5 rounded-xl bg-[#36A652] px-4 py-2 text-xs font-extrabold text-white shadow-md hover:bg-[#2C8D44] active:scale-95"
              >
                <Bike className="h-3.5 w-3.5" />
                <span>Lái ngay</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onBuyMount(selectedSpec)}
              className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold shadow-md transition-all ${
                canAfford
                  ? 'bg-[#2B231E] text-[#FDE68A] hover:bg-[#3F332B] active:scale-95'
                  : 'bg-[#E9E0D1] text-[#8F7F6B]'
              }`}
            >
              <Coins className="h-3.5 w-3.5 text-[#F5C451]" />
              <span>
                {canAfford
                  ? `Mua · ${selectedSpec.price.toLocaleString('vi-VN')}`
                  : `Thiếu (${selectedSpec.price.toLocaleString('vi-VN')})`}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Bottom Catalog Strip — 6 Mounts per Row! */}
      <div className="shrink-0 border-t border-[#E4D5B8] bg-[#F7EFE0] p-2.5 sm:px-4">
        <div className="mx-auto grid max-w-[1440px] grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">
          {MOUNT_CATALOG.map((item) => {
            const itemOwned = ownedMounts.includes(item.id);
            const itemEquipped = activeMount === item.id;
            const isSelected = item.id === selectedSpec.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`relative flex items-center gap-2 rounded-xl border-2 p-2 text-left transition-all ${
                  isSelected
                    ? 'border-[#C8942E] bg-white shadow-sm'
                    : 'border-[#E2D3B5] bg-[#FFFBF2] hover:border-[#D4BE92]'
                }`}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white shadow-sm ring-1 ring-[#D7C4A2]"
                  style={{
                    background: item.swatchGradient ?? item.swatchHex,
                  }}
                >
                  {item.kind === 'carpet' ? (
                    <Sparkles className="h-4 w-4 text-[#FDE68A]" />
                  ) : item.kind === 'stag' ? (
                    <Snowflake className="h-4 w-4 text-[#EAF7FF]" />
                  ) : (
                    <Bike className="h-4 w-4 text-white" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <span className="truncate text-[11px] font-extrabold text-[#3B2B1C]">
                      {item.shortName}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1 py-0.2 text-[9px] font-extrabold text-white ${
                        item.tier === 'S' ? 'bg-[#8C152B]' : 'bg-[#2B231E]'
                      }`}
                    >
                      {item.tier}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-0.5 text-[10px] font-extrabold text-[#A76E16]">
                    {itemOwned ? (
                      <span className="text-[#25733A]">
                        {itemEquipped ? 'Đang dùng' : 'Đã có'}
                      </span>
                    ) : (
                      <>
                        <Coins className="h-2.5 w-2.5 text-[#E39B1D]" />
                        <span className="tabular-nums">
                          {item.price.toLocaleString('vi-VN')}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {itemEquipped && (
                  <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#36A652] text-white shadow-sm">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
