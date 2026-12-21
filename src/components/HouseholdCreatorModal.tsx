import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  ArrowRight,
  Check,
  Dog,
  Heart,
  PawPrint,
  RotateCcw,
  Sparkles,
  User,
  Users,
} from 'lucide-react';
import { ItemThumbnail3D } from './ItemThumbnail3D';
import { MySimsViewport3D } from './MySimsViewport3D';
import { createSafeWebGLRenderer } from '../three/rendererSetup';
import { animatePuppyRig, buildPuppy3D, PuppyRig3D } from '../three/mysimsPuppy';
import {
  MYSIM_BOTTOM_OPTIONS,
  MYSIM_BOTTOM_PALETTES,
  MYSIM_EYE_PALETTES,
  MYSIM_HAIR_PALETTES,
  MYSIM_HAIRSTYLE_OPTIONS,
  MYSIM_MASCOT_OPTIONS,
  MYSIM_PRESET_OUTFITS,
  MYSIM_SET_OPTIONS,
  MYSIM_SHOE_OPTIONS,
  MYSIM_SKIN_PALETTES,
  MYSIM_SOCK_OPTIONS,
  MYSIM_TOP_OPTIONS,
  MYSIM_TOP_PALETTES,
  MySimCameraView,
  MySimConfig,
  resolveSimOutfitParts,
} from '../types/mysims';
import {
  createPresetSim,
  HouseholdState,
  PUPPY_COAT_PALETTES,
  PUPPY_COLLAR_PALETTES,
  PuppyConfig,
  SIM_PERSONALITY_OPTIONS,
  SimPersonality,
} from '../types/simsLife';

interface HouseholdCreatorModalProps {
  initialHousehold: HouseholdState;
  allowCancel: boolean;
  onCancel: () => void;
  onComplete: (result: {
    player: MySimConfig;
    playerPersonality: SimPersonality;
    partner: MySimConfig;
    partnerPersonality: SimPersonality;
    puppy: PuppyConfig;
  }) => void;
}

function PuppyPreviewViewport({ config }: { config: PuppyConfig }) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const configRef = useRef(config);
  configRef.current = config;
  const rebuildRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    rebuildRef.current?.();
  }, [config]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;
    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    let setup: ReturnType<typeof createSafeWebGLRenderer>;
    try {
      setup = createSafeWebGLRenderer(width, height);
    } catch {
      return;
    }

    const { renderer, isSoftwareGl, afterDraw } = setup;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#473A2C');
    scene.fog = new THREE.Fog('#473A2C', 3.5, 9.0);

    const camera = new THREE.PerspectiveCamera(36, width / Math.max(1, height), 0.1, 20);
    camera.position.set(0.56, 0.44, 0.92);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.19, 0);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 0.55;
    controls.maxDistance = 1.65;

    scene.add(new THREE.HemisphereLight('#FFF8EB', '#A67F5A', 1.35));
    const dir = new THREE.DirectionalLight('#FFF5DF', 1.15);
    dir.position.set(1.4, 2.5, 2.0);
    scene.add(dir);

    const stageMat = new THREE.MeshStandardMaterial({ color: '#D2AA76', roughness: 0.78 });
    const stageGeo = new THREE.CylinderGeometry(0.42, 0.46, 0.05, 28);
    const stageMesh = new THREE.Mesh(stageGeo, stageMat);
    stageMesh.position.y = -0.025;
    scene.add(stageMesh);

    let rig: PuppyRig3D | null = null;
    const mountPuppy = () => {
      if (rig) {
        scene.remove(rig.group);
        rig.dispose();
      }
      rig = buildPuppy3D(configRef.current, false);
      scene.add(rig.group);
    };
    rebuildRef.current = mountPuppy;
    mountPuppy();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 400;
      const h = container.clientHeight || 400;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      if (rig) {
        animatePuppyRig(rig, elapsed, 'sit');
      }
      controls.update();
      renderer.render(scene, camera);
      rafId = isSoftwareGl ? afterDraw(tick) : requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(rafId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      rig?.dispose();
      stageGeo.dispose();
      stageMat.dispose();
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="h-full w-full touch-none select-none" />;
}

export function HouseholdCreatorModal({
  initialHousehold,
  allowCancel,
  onCancel,
  onComplete,
}: HouseholdCreatorModalProps) {
  const [tab, setTab] = useState<'player' | 'partner' | 'puppy'>('player');
  const [clothTab, setClothTab] = useState<'preset' | 'top' | 'bottom' | 'set' | 'shoe'>('preset');
  const [cameraView, setCameraView] = useState<MySimCameraView>('full');

  const [player, setPlayer] = useState<MySimConfig>(initialHousehold.player);
  const [playerPersonality, setPlayerPersonality] = useState<SimPersonality>(
    initialHousehold.playerPersonality
  );
  const [partner, setPartner] = useState<MySimConfig>(initialHousehold.partner);
  const [partnerPersonality, setPartnerPersonality] = useState<SimPersonality>(
    initialHousehold.partnerPersonality
  );
  const [puppy, setPuppy] = useState<PuppyConfig>(initialHousehold.puppy);

  const activeSim = tab === 'player' ? player : partner;
  const activeParts = resolveSimOutfitParts(activeSim);
  const activePersonality = tab === 'player' ? playerPersonality : partnerPersonality;

  const updateActiveSim = (patch: Partial<MySimConfig>) => {
    if (tab === 'player') {
      setPlayer((prev) => ({ ...prev, ...patch }));
    } else if (tab === 'partner') {
      setPartner((prev) => ({ ...prev, ...patch }));
    }
  };

  const applyGenderPreset = (body: 'boy' | 'girl') => {
    const slot = tab === 'player' ? 'girl-slot' : 'boy-slot';
    const preset = createPresetSim(slot, body);
    if (tab === 'player') {
      setPlayer(preset);
    } else {
      setPartner(preset);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-[#382C21] lg:flex-row">
      {/* Left 3D Stage */}
      <div className="relative h-[44vh] w-full shrink-0 lg:h-full lg:flex-1">
        {tab === 'puppy' ? (
          <PuppyPreviewViewport config={puppy} />
        ) : (
          <MySimsViewport3D
            config={activeSim}
            action="wave"
            cameraView={cameraView}
            panelOpen={false}
          />
        )}

        {/* Top-left Brand & Step Switcher */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between p-4">
          <div className="pointer-events-auto rounded-xl border border-[#7E6346] bg-[#2D2218]/90 px-3.5 py-2 text-[#FAF1DE] shadow-lg backdrop-blur-sm">
            <div className="text-sm font-extrabold tracking-tight">MySims 3D · Tạo Gia Đình</div>
            <div className="text-[11px] text-[#E6D4B8]">
              Tùy chỉnh nhân vật của bạn, người yêu và thú cưng
            </div>
          </div>

          {tab !== 'puppy' && (
            <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[#7E6346] bg-[#FAF1DE]/95 p-1 shadow-md">
              {(
                [
                  { id: 'full', label: 'Toàn thân' },
                  { id: 'face', label: 'Mặt' },
                  { id: 'back', label: 'Sau' },
                ] as const
              ).map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setCameraView(v.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold whitespace-nowrap transition-colors ${
                    cameraView === v.id
                      ? 'bg-[#4B3723] text-white'
                      : 'text-[#5E4730] hover:bg-[#EFE1C4]'
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bottom-left Couple Summary Tag */}
        <div className="pointer-events-none absolute bottom-3 left-4 hidden items-center gap-2 rounded-xl border border-[#7E6346]/70 bg-[#2D2218]/85 px-3 py-1.5 text-xs font-semibold text-[#FAF1DE] backdrop-blur-sm lg:flex">
          <Heart className="h-3.5 w-3.5 text-[#F07D95]" />
          <span>
            {player.displayName || 'Bạn'} &amp; {partner.displayName || 'Người yêu'} · {puppy.species === 'dog' ? 'Cún' : 'Mèo'}{' '}
            {puppy.name || 'Mochi'}
          </span>
        </div>
      </div>

      {/* Right Customization Drawer */}
      <div className="flex flex-1 flex-col overflow-hidden border-t border-[#6B5038] bg-[#FBF6EC] text-[#43311F] lg:h-full lg:max-w-[440px] lg:border-l lg:border-t-0">
        {/* 3 Member Tabs */}
        <div className="grid grid-cols-3 gap-1.5 border-b border-[#E5D7BE] bg-[#F3E9D6] p-2.5">
          <button
            type="button"
            onClick={() => setTab('player')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
              tab === 'player'
                ? 'bg-[#4B3723] text-white shadow-sm'
                : 'bg-white/75 text-[#5E4730] hover:bg-white'
            }`}
          >
            <User className="h-3.5 w-3.5" />
            <span>Bản thân</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('partner')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
              tab === 'partner'
                ? 'bg-[#D6638E] text-white shadow-sm'
                : 'bg-white/75 text-[#5E4730] hover:bg-white'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Người yêu</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('puppy')}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-xs font-extrabold whitespace-nowrap transition-colors ${
              tab === 'puppy'
                ? 'bg-[#D87D36] text-white shadow-sm'
                : 'bg-white/75 text-[#5E4730] hover:bg-white'
            }`}
          >
            <Dog className="h-3.5 w-3.5" />
            <span>{puppy.species === 'dog' ? 'Cún con' : 'Mèo con'}</span>
          </button>
        </div>

        {/* Form Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
          {tab !== 'puppy' ? (
            <>
              {/* Name + Quick Body Preset */}
              <div className="space-y-2">
                <label className="block font-bold text-[#5E4730]">
                  {tab === 'player' ? 'Tên của bạn' : 'Tên người yêu'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={20}
                    value={activeSim.displayName}
                    onChange={(e) => updateActiveSim({ displayName: e.target.value })}
                    placeholder="Nhập tên Sim..."
                    className="flex-1 rounded-xl border border-[#D4C09E] bg-white px-3 py-2 text-sm font-bold text-[#43311F] focus:border-[#2996CE] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => applyGenderPreset('boy')}
                    className={`rounded-xl border px-3 py-2 font-bold whitespace-nowrap transition-colors ${
                      activeSim.bodyType === 'boy'
                        ? 'border-[#2996CE] bg-[#2996CE] text-white'
                        : 'border-[#D4C09E] bg-white text-[#5E4730] hover:bg-[#EFE3C8]'
                    }`}
                  >
                    Mẫu Nam
                  </button>
                  <button
                    type="button"
                    onClick={() => applyGenderPreset('girl')}
                    className={`rounded-xl border px-3 py-2 font-bold whitespace-nowrap transition-colors ${
                      activeSim.bodyType === 'girl'
                        ? 'border-[#E36596] bg-[#E36596] text-white'
                        : 'border-[#D4C09E] bg-white text-[#5E4730] hover:bg-[#EFE3C8]'
                    }`}
                  >
                    Mẫu Nữ
                  </button>
                </div>
              </div>

              {/* Personality */}
              <div className="space-y-1.5">
                <div className="font-bold text-[#5E4730]">Tính cách</div>
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                  {SIM_PERSONALITY_OPTIONS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      title={p.desc}
                      onClick={() =>
                        tab === 'player'
                          ? setPlayerPersonality(p.id)
                          : setPartnerPersonality(p.id)
                      }
                      className={`min-h-[34px] rounded-xl border px-2 py-1.5 font-bold whitespace-nowrap transition-colors ${
                        activePersonality === p.id
                          ? 'border-[#36A652] bg-[#36A652] text-white'
                          : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hair Style */}
              <div className="space-y-1.5">
                <div className="font-bold text-[#5E4730]">Kiểu tóc</div>
                <div className="grid grid-cols-3 gap-1.5">
                  {MYSIM_HAIRSTYLE_OPTIONS.map((opt) => {
                    const active =
                      activeSim.hairStyle === opt.id && (activeSim.mascot || 'none') === 'none';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => updateActiveSim({ hairStyle: opt.id, mascot: 'none' })}
                        className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                          active
                            ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82] shadow-sm'
                            : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:border-[#C5AD82] hover:bg-[#FCF7EC]'
                        }`}
                      >
                        <div className="aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                          <ItemThumbnail3D
                            spec={{
                              kind: 'hair',
                              hairStyle: opt.id,
                              hairColor: activeSim.hairColor,
                              hairTieColor: activeSim.hairTieColor,
                            }}
                            alt={opt.label}
                            className="h-full w-full"
                          />
                        </div>
                        <span className="line-clamp-2 w-full text-center text-[10px] font-bold leading-tight">
                          {opt.label}
                        </span>
                        {active && (
                          <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white shadow-sm">
                            <Check className="h-2.5 w-2.5" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Hair / Skin / Eye Swatches */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 font-bold text-[#5E4730]">Màu tóc</div>
                  <div className="flex flex-wrap gap-1.5">
                    {MYSIM_HAIR_PALETTES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        aria-label={sw.label}
                        onClick={() => updateActiveSim({ hairColor: sw.hex })}
                        className={`h-7 w-7 rounded-full border-2 ${
                          activeSim.hairColor === sw.hex
                            ? 'scale-110 border-[#2996CE] ring-2 ring-[#2996CE]/30'
                            : 'border-[#B9A486]'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="mb-1.5 font-bold text-[#5E4730]">Màu da &amp; Mắt</div>
                  <div className="flex flex-wrap gap-1.5">
                    {MYSIM_SKIN_PALETTES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        aria-label={sw.label}
                        onClick={() => updateActiveSim({ skinColor: sw.hex })}
                        className={`h-7 w-7 rounded-full border-2 ${
                          activeSim.skinColor === sw.hex
                            ? 'scale-110 border-[#2996CE] ring-2 ring-[#2996CE]/30'
                            : 'border-[#B9A486]'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                    <span className="mx-0.5 self-center text-[#B9A486]">·</span>
                    {MYSIM_EYE_PALETTES.map((sw) => (
                      <button
                        key={sw.id}
                        type="button"
                        aria-label={sw.label}
                        onClick={() => updateActiveSim({ eyeColor: sw.hex })}
                        className={`h-6 w-6 self-center rounded-full border-2 ${
                          activeSim.eyeColor === sw.hex
                            ? 'scale-110 border-[#2996CE] ring-2 ring-[#2996CE]/30'
                            : 'border-[#B9A486]'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Separated Wardrobe Tabs */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-5 gap-1 rounded-xl bg-[#EFE3C8] p-1">
                  {(
                    [
                      { id: 'preset', label: 'Phối sẵn' },
                      { id: 'top', label: 'Áo' },
                      { id: 'bottom', label: 'Quần/Váy' },
                      { id: 'set', label: 'Set' },
                      { id: 'shoe', label: 'Chân' },
                    ] as const
                  ).map((ct) => (
                    <button
                      key={ct.id}
                      type="button"
                      onClick={() => setClothTab(ct.id)}
                      className={`rounded-lg py-1.5 text-[10px] font-extrabold transition-colors ${
                        clothTab === ct.id
                          ? 'bg-[#4B3723] text-white shadow-sm'
                          : 'text-[#5E4730] hover:bg-[#E7D8B6]'
                      }`}
                    >
                      {ct.label}
                    </button>
                  ))}
                </div>

                {clothTab === 'preset' && (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {MYSIM_PRESET_OUTFITS.map((preset) => {
                      const pMascot = preset.patch.mascot ?? 'none';
                      const curMascot = activeSim.mascot || 'none';
                      const active =
                        pMascot !== 'none'
                          ? curMascot === pMascot
                          : curMascot === 'none' &&
                            (preset.patch.setOutfit !== undefined
                              ? activeParts.setOutfit === preset.patch.setOutfit
                              : true) &&
                            (preset.patch.top === undefined || activeParts.top === preset.patch.top) &&
                            (preset.patch.bottom === undefined ||
                              activeParts.bottom === preset.patch.bottom) &&
                            (preset.patch.shoeStyle === undefined ||
                              activeParts.shoeStyle === preset.patch.shoeStyle);
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => updateActiveSim(preset.patch)}
                          className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                            active
                              ? 'border-2 border-[#7A4B9E] bg-[#F5EEFB] text-[#4C2869] shadow-sm'
                              : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:border-[#C5AD82] hover:bg-[#FCF7EC]'
                          }`}
                        >
                          <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                            <ItemThumbnail3D
                              spec={{
                                kind: 'preset',
                                id: preset.id,
                                patch: preset.patch,
                                bodyType: activeSim.bodyType,
                                skinColor: activeSim.skinColor,
                                eyeColor: activeSim.eyeColor,
                                hairColor: activeSim.hairColor,
                                hairStyle: activeSim.hairStyle,
                              }}
                              alt={preset.label}
                              className="h-full w-full"
                            />
                            <span className="absolute bottom-1 left-1 rounded bg-[#3D2E5E]/90 px-1 py-0.5 text-[8px] font-extrabold leading-none text-[#FBE8A6]">
                              {preset.tag}
                            </span>
                          </div>
                          <span className="line-clamp-2 w-full text-center text-[10px] font-bold leading-tight">
                            {preset.label}
                          </span>
                          {active && (
                            <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#7A4B9E] text-white shadow-sm">
                              <Check className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {clothTab === 'top' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {MYSIM_TOP_OPTIONS.map((opt) => {
                        const active =
                          (activeSim.mascot || 'none') === 'none' &&
                          activeParts.setOutfit === 'none' &&
                          activeParts.top === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              updateActiveSim({
                                top: opt.id,
                                setOutfit: 'none',
                                mascot: 'none',
                                topColor: opt.defaultTopColor,
                              })
                            }
                            className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                              active
                                ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82] shadow-sm'
                                : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                            }`}
                          >
                            <div className="aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                              <ItemThumbnail3D
                                spec={{
                                  kind: 'top',
                                  top: opt.id,
                                  topColor: opt.defaultTopColor,
                                  bodyType: activeSim.bodyType,
                                  bowColor: activeSim.bowColor,
                                }}
                                alt={opt.label}
                                className="h-full w-full"
                              />
                            </div>
                            <span className="line-clamp-2 w-full text-center text-[10px] font-bold leading-tight">
                              {opt.label}
                            </span>
                            {active && (
                              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white shadow-sm">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {MYSIM_TOP_PALETTES.map((sw) => (
                        <button
                          key={sw.id}
                          type="button"
                          aria-label={sw.label}
                          onClick={() => updateActiveSim({ topColor: sw.hex })}
                          className={`h-6 w-6 rounded-full border-2 ${
                            activeSim.topColor === sw.hex
                              ? 'scale-110 border-[#2996CE]'
                              : 'border-[#B9A486]'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {clothTab === 'bottom' && (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {MYSIM_BOTTOM_OPTIONS.map((opt) => {
                        const active =
                          (activeSim.mascot || 'none') === 'none' &&
                          activeParts.setOutfit === 'none' &&
                          activeParts.bottom === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              updateActiveSim({
                                bottom: opt.id,
                                setOutfit: 'none',
                                mascot: 'none',
                                bottomColor: opt.defaultBottomColor,
                              })
                            }
                            className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                              active
                                ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82] shadow-sm'
                                : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                            }`}
                          >
                            <div className="aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                              <ItemThumbnail3D
                                spec={{
                                  kind: 'bottom',
                                  bottom: opt.id,
                                  bottomColor: opt.defaultBottomColor,
                                  bodyType: activeSim.bodyType,
                                }}
                                alt={opt.label}
                                className="h-full w-full"
                              />
                            </div>
                            <span className="line-clamp-2 w-full text-center text-[10px] font-bold leading-tight">
                              {opt.label}
                            </span>
                            {active && (
                              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white shadow-sm">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {MYSIM_BOTTOM_PALETTES.map((sw) => (
                        <button
                          key={sw.id}
                          type="button"
                          aria-label={sw.label}
                          onClick={() => updateActiveSim({ bottomColor: sw.hex })}
                          className={`h-6 w-6 rounded-full border-2 ${
                            activeSim.bottomColor === sw.hex
                              ? 'scale-110 border-[#2996CE]'
                              : 'border-[#B9A486]'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {clothTab === 'set' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2">
                      {MYSIM_SET_OPTIONS.map((opt) => {
                        const active =
                          (activeSim.mascot || 'none') === 'none' &&
                          activeParts.setOutfit === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              updateActiveSim({
                                setOutfit: opt.id,
                                mascot: 'none',
                                topColor: opt.defaultTopColor,
                                bottomColor: opt.defaultBottomColor,
                                shoeStyle: opt.defaultShoeStyle,
                              })
                            }
                            className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                              active
                                ? 'border-2 border-[#D6638E] bg-[#FCECF2] text-[#8F2851] shadow-sm'
                                : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                            }`}
                          >
                            <div className="aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                              <ItemThumbnail3D
                                spec={{
                                  kind: 'set',
                                  setOutfit: opt.id,
                                  shoeStyle: opt.defaultShoeStyle,
                                  bodyType: activeSim.bodyType,
                                }}
                                alt={opt.label}
                                className="h-full w-full"
                              />
                            </div>
                            <span className="line-clamp-2 w-full text-center text-[10px] font-bold leading-tight">
                              {opt.label}
                            </span>
                            {active && (
                              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#D6638E] text-white shadow-sm">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 font-bold text-[#5E4730]">
                        <PawPrint className="h-3.5 w-3.5 text-[#D97D24]" />
                        <span>Mascot toàn thân</span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        {MYSIM_MASCOT_OPTIONS.filter((m) => m.id !== 'none').map((opt) => {
                          const active = (activeSim.mascot || 'none') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => updateActiveSim({ mascot: opt.id })}
                              className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                                active
                                  ? 'border-2 border-[#D97D24] bg-[#FFF2E0] text-[#7D3E08] shadow-sm'
                                  : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                              }`}
                            >
                              <div className="aspect-square w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                                <ItemThumbnail3D
                                  spec={{
                                    kind: 'mascot',
                                    mascot: opt.id,
                                    skinColor: activeSim.skinColor,
                                    eyeColor: activeSim.eyeColor,
                                  }}
                                  alt={opt.label}
                                  className="h-full w-full"
                                />
                              </div>
                              <span className="line-clamp-1 w-full text-center text-[10px] font-extrabold">
                                {opt.label}
                              </span>
                              {active && (
                                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#EA9A3E] text-white shadow-sm">
                                  <Check className="h-2.5 w-2.5" />
                                </span>
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {clothTab === 'shoe' && (
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap gap-1.5">
                      {MYSIM_SOCK_OPTIONS.map((sk) => {
                        const active = (activeSim.sockStyle || 'auto') === sk.id;
                        return (
                          <button
                            key={sk.id}
                            type="button"
                            onClick={() => updateActiveSim({ sockStyle: sk.id })}
                            className={`rounded-lg px-2 py-1 text-[10px] font-bold transition-colors ${
                              active
                                ? 'bg-[#2996CE] text-white shadow-sm'
                                : 'bg-[#EFE3C8] text-[#5E4730] hover:bg-[#E4D3AF]'
                            }`}
                          >
                            {sk.label}
                          </button>
                        );
                      })}
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {MYSIM_SHOE_OPTIONS.map((opt) => {
                        const active =
                          (activeSim.mascot || 'none') === 'none' &&
                          activeParts.shoeStyle === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              updateActiveSim({
                                shoeStyle: opt.id,
                                shoeColor: opt.defaultColor,
                                mascot: 'none',
                              })
                            }
                            className={`relative flex flex-col items-center gap-1 rounded-xl border p-1.5 transition-colors ${
                              active
                                ? 'border-2 border-[#2996CE] bg-[#E8F6FE] text-[#145B82] shadow-sm'
                                : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#FCF7EC]'
                            }`}
                          >
                            <div className="aspect-[4/3] w-full overflow-hidden rounded-lg bg-gradient-to-b from-[#FAF3E4] to-[#EFE2C6] p-0.5">
                              <ItemThumbnail3D
                                spec={{
                                  kind: 'shoe',
                                  shoeStyle: opt.id,
                                  sockStyle: activeSim.sockStyle || 'auto',
                                  skinColor: activeSim.skinColor,
                                }}
                                alt={opt.label}
                                className="h-full w-full"
                              />
                            </div>
                            <span className="line-clamp-2 w-full text-center text-[9.5px] font-bold leading-tight">
                              {opt.label}
                            </span>
                            {active && (
                              <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2996CE] text-white shadow-sm">
                                <Check className="h-2.5 w-2.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <div className="font-bold text-[#5E4730]">Loài thú cưng</div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPuppy((p) => ({ ...p, species: 'cat' }))}
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 font-bold transition-colors ${
                      puppy.species !== 'dog'
                        ? 'border-[#D87D36] bg-[#FFF2E3] text-[#8F4712]'
                        : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                    }`}
                  >
                    Mèo con
                  </button>
                  <button
                    type="button"
                    onClick={() => setPuppy((p) => ({ ...p, species: 'dog' }))}
                    className={`min-h-[38px] rounded-xl border px-3 py-1.5 font-bold transition-colors ${
                      puppy.species === 'dog'
                        ? 'border-[#D87D36] bg-[#FFF2E3] text-[#8F4712]'
                        : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                    }`}
                  >
                    Cún con
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[#5E4730]">
                  Tên bé {puppy.species === 'dog' ? 'cún' : 'mèo'}
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={puppy.name}
                  onChange={(e) => setPuppy((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Ví dụ: Mochi, Bơ, Miu, Bông..."
                  className="w-full rounded-xl border border-[#D4C09E] bg-white px-3 py-2 text-sm font-bold text-[#43311F] focus:border-[#D87D36] focus:outline-none"
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {['Mochi', 'Miu', 'Bơ', 'Cà Phê', 'Sữa'].map((presetName) => (
                    <button
                      key={presetName}
                      type="button"
                      onClick={() => setPuppy((p) => ({ ...p, name: presetName }))}
                      className="rounded-lg border border-[#DFCFAF] bg-white px-2.5 py-1 font-bold text-[#5E4730] hover:bg-[#EFE3C8]"
                    >
                      {presetName}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-[#5E4730]">Màu lông</div>
                <div className="grid grid-cols-2 gap-2">
                  {PUPPY_COAT_PALETTES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setPuppy((p) => ({ ...p, coatColor: sw.hex }))}
                      className={`flex min-h-[38px] items-center gap-2 rounded-xl border px-3 py-1.5 font-bold transition-colors ${
                        puppy.coatColor === sw.hex
                          ? 'border-[#D87D36] bg-[#FFF2E3] text-[#8F4712]'
                          : 'border-[#DFCFAF] bg-white text-[#4B3723] hover:bg-[#EFE3C8]'
                      }`}
                    >
                      <span
                        className="h-4 w-4 rounded-full border border-black/20"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span>{sw.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="font-bold text-[#5E4730]">Màu vòng cổ chuông</div>
                <div className="flex flex-wrap gap-2">
                  {PUPPY_COLLAR_PALETTES.map((sw) => (
                    <button
                      key={sw.id}
                      type="button"
                      onClick={() => setPuppy((p) => ({ ...p, collarColor: sw.hex }))}
                      className={`flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1 font-bold ${
                        puppy.collarColor === sw.hex
                          ? 'border-[#2996CE] bg-[#E8F5FD] text-[#1A5D85]'
                          : 'border-[#DFCFAF] bg-white text-[#4B3723]'
                      }`}
                    >
                      <span
                        className="h-3.5 w-3.5 rounded-full border border-black/20"
                        style={{ backgroundColor: sw.hex }}
                      />
                      <span>{sw.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5D7BE] bg-white/80 p-3 text-[#5E4730]">
                <div className="flex items-center gap-1.5 font-bold text-[#43311F]">
                  <Sparkles className="h-4 w-4 text-[#D87D36]" />
                  <span>Cuộc sống cùng nhau trong căn nhà 5 phòng</span>
                </div>
                <p className="mt-1 leading-relaxed text-[11px]">
                  {player.displayName || 'Bạn'} và {partner.displayName || 'Người yêu'} có thể tự do sinh hoạt khắp 5 phòng, nấu ăn, ôm hôn, khiêu vũ, tựa vai trên sofa và chăm sóc bé {puppy.species === 'dog' ? 'cún' : 'mèo'} {puppy.name || 'Mochi'}.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-2 border-t border-[#E5D7BE] bg-[#F3E9D6] p-3">
          {allowCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CBB99E] bg-white px-4 py-2 text-xs font-bold text-[#5E4730] hover:bg-[#EFE3C8]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Quay lại</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() =>
              onComplete({
                player: {
                  ...player,
                  displayName: player.displayName.trim() || 'An',
                },
                playerPersonality,
                partner: {
                  ...partner,
                  displayName: partner.displayName.trim() || 'Minh',
                },
                partnerPersonality,
                puppy: {
                  ...puppy,
                  name: puppy.name.trim() || 'Mochi',
                },
              })
            }
            className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border-b-4 border-[#277E3D] bg-[#36A652] px-4 py-2 text-sm font-extrabold text-white shadow-md transition-transform hover:bg-[#2F9749] active:scale-[0.98]"
          >
            {tab !== 'puppy' ? <Check className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            <span>Vào nhà sống cùng nhau</span>
          </button>
        </div>
      </div>
    </div>
  );
}
