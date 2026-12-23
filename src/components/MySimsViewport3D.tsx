import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createSafeWebGLRenderer } from '../three/rendererSetup';
import { buildMySim3D, MySimRig3D } from '../three/mysimsBuilder';
import { buildMySimsDressingRoom } from '../three/mysimsStage';
import {
  MySimAction,
  MySimCameraView,
  MySimConfig,
} from '../types/mysims';

interface MySimsViewport3DProps {
  config: MySimConfig;
  action: MySimAction;
  cameraView: MySimCameraView;
  panelOpen: boolean;
  onWebGLReady?: (modeLabel: string) => void;
  onSceneReady?: () => void;
}

function getMySimCameraFraming(
  view: MySimCameraView,
  panelOpen: boolean,
  viewportW: number,
  viewportH: number
): { pos: [number, number, number]; target: [number, number, number] } {
  const isWide = viewportW >= 640;
  const aspect = viewportW / Math.max(1, viewportH);
  const narrowBoost = aspect < 1 ? 0.55 : 0;

  const xOffset = panelOpen && isWide ? 0.34 : 0.0;
  const yPortraitOffset = panelOpen && !isWide ? -0.22 : 0.0;

  if (view === 'face') {
    return {
      pos: [xOffset + 0.08, 0.90 + yPortraitOffset * 0.4, 1.18 + narrowBoost * 0.38],
      target: [xOffset, 0.87 + yPortraitOffset * 0.4, 0],
    };
  }

  if (view === 'back') {
    return {
      pos: [xOffset - 0.16, 0.88 + yPortraitOffset, -(2.15 + narrowBoost)],
      target: [xOffset, 0.58 + yPortraitOffset, 0],
    };
  }

  return {
    pos: [xOffset + 0.14, 0.86 + yPortraitOffset, 2.15 + narrowBoost],
    target: [xOffset, 0.56 + yPortraitOffset, 0],
  };
}

function animateMySimRig(
  rig: MySimRig3D,
  elapsed: number,
  action: MySimAction,
  shadowDisc: THREE.Mesh
) {
  const blinkCycle = elapsed % 3.7;
  const isBlinking = blinkCycle > 3.58 && blinkCycle < 3.69;
  rig.setBlinking(isBlinking);

  const hairSway = Math.sin(elapsed * 2.4) * 0.035;
  if (rig.pigtailLeft) {
    rig.pigtailLeft.rotation.z = hairSway;
    rig.pigtailLeft.rotation.x = Math.cos(elapsed * 1.9) * 0.025;
  }
  if (rig.pigtailRight) {
    rig.pigtailRight.rotation.z = -hairSway;
    rig.pigtailRight.rotation.x = Math.cos(elapsed * 1.9 + 0.5) * 0.025;
  }

  if (action === 'idle') {
    const breath = Math.sin(elapsed * 2.2);
    rig.hipPivot.position.y = Math.abs(breath) * 0.010;
    rig.hipPivot.rotation.set(0, Math.sin(elapsed * 0.85) * 0.04, 0);
    rig.headPivot.rotation.set(
      Math.sin(elapsed * 1.4) * 0.025,
      Math.sin(elapsed * 0.9) * 0.055,
      Math.sin(elapsed * 1.1) * 0.025
    );
    const itemOut = rig.hasHandItem ? 0.22 : 0;
    const itemFwd = rig.hasHandItem ? -0.10 : 0;
    rig.leftArmPivot.rotation.set(0.05, 0, -0.26 - breath * 0.02);
    rig.rightArmPivot.rotation.set(0.05 + itemFwd, 0, 0.26 + itemOut + breath * 0.02);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
    shadowDisc.scale.setScalar(1.0);
  } else if (action === 'wave') {
    const wave = Math.sin(elapsed * 7.2);
    rig.hipPivot.position.y = Math.abs(Math.sin(elapsed * 3.6)) * 0.018;
    rig.hipPivot.rotation.set(0, 0.08, Math.sin(elapsed * 3.6) * 0.02);
    rig.headPivot.rotation.set(-0.04, 0.06, -0.06 + wave * 0.03);
    rig.leftArmPivot.rotation.set(0.06, 0, -0.36);
    rig.rightArmPivot.rotation.set(-0.22, 0, 2.35 + wave * 0.25);
    rig.leftLegPivot.rotation.set(0, 0, 0);
    rig.rightLegPivot.rotation.set(0, 0, 0);
    shadowDisc.scale.setScalar(1.0);
  } else if (action === 'cheer') {
    const bounce = Math.abs(Math.sin(elapsed * 5.6));
    const sway = Math.sin(elapsed * 2.8);
    rig.hipPivot.position.y = bounce * 0.085;
    rig.hipPivot.rotation.set(0, sway * 0.14, sway * 0.05);
    rig.headPivot.rotation.set(bounce * 0.05, -sway * 0.08, -sway * 0.06);
    rig.leftArmPivot.rotation.set(0.12, 0, -2.35 + Math.sin(elapsed * 5.6) * 0.22);
    rig.rightArmPivot.rotation.set(0.12, 0, 2.35 + Math.sin(elapsed * 5.6) * 0.22);
    rig.leftLegPivot.rotation.set(Math.max(0, sway) * 0.24, 0, -0.04);
    rig.rightLegPivot.rotation.set(Math.max(0, -sway) * 0.24, 0, 0.04);
    shadowDisc.scale.setScalar(1.0 - bounce * 0.16);
  } else if (action === 'walk') {
    const stride = elapsed * 7.4;
    const swing = Math.sin(stride);
    const hop = Math.abs(Math.cos(stride));
    rig.hipPivot.position.y = hop * 0.035;
    rig.hipPivot.rotation.set(0.03, swing * 0.06, 0);
    rig.headPivot.rotation.set(-0.02, 0, swing * 0.03);
    const itemOut = rig.hasHandItem ? 0.20 : 0;
    rig.leftArmPivot.rotation.set(swing * 0.55, 0, -0.34);
    rig.rightArmPivot.rotation.set(-swing * (rig.hasHandItem ? 0.34 : 0.55) - (rig.hasHandItem ? 0.12 : 0), 0, 0.34 + itemOut);
    rig.leftLegPivot.rotation.set(-swing * 0.52, 0, 0);
    rig.rightLegPivot.rotation.set(swing * 0.52, 0, 0);
    shadowDisc.scale.setScalar(1.0 - hop * 0.10);
  }
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

export function MySimsViewport3D({
  config,
  action,
  cameraView,
  panelOpen,
  onWebGLReady,
  onSceneReady,
}: MySimsViewport3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const actionRef = useRef<MySimAction>(action);
  actionRef.current = action;

  const configRef = useRef<MySimConfig>(config);
  configRef.current = config;

  const onWebGLReadyRef = useRef(onWebGLReady);
  onWebGLReadyRef.current = onWebGLReady;
  const onSceneReadyRef = useRef(onSceneReady);
  onSceneReadyRef.current = onSceneReady;

  const rebuildCharRef = useRef<(() => void) | null>(null);
  const transitionActiveRef = useRef<boolean>(false);
  const desiredCamRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 }>({
    pos: new THREE.Vector3(0.48, 0.86, 2.15),
    target: new THREE.Vector3(0.34, 0.56, 0),
  });

  useEffect(() => {
    const w = mountRef.current?.clientWidth || window.innerWidth;
    const h = mountRef.current?.clientHeight || window.innerHeight;
    const framing = getMySimCameraFraming(cameraView, panelOpen, w, h);
    desiredCamRef.current.pos.set(...framing.pos);
    desiredCamRef.current.target.set(...framing.target);
    transitionActiveRef.current = true;
  }, [cameraView, panelOpen]);

  useEffect(() => {
    rebuildCharRef.current?.();
  }, [config]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    let setup: ReturnType<typeof createSafeWebGLRenderer>;
    try {
      setup = createSafeWebGLRenderer(width, height);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Thiết bị không hỗ trợ WebGL để hiển thị phòng thay đồ MySims 3D.';
      setErrorMsg(msg);
      return;
    }

    const { renderer, isWebGL2, isSoftwareGl, modeLabel, afterDraw } = setup;
    const enableShadows = renderer.shadowMap.enabled;
    const maxAnisotropy = isWebGL2 ? renderer.capabilities.getMaxAnisotropy() : 2;
    const shadowMapSize = 1024;
    const canvasEl = renderer.domElement;
    container.innerHTML = '';
    container.appendChild(canvasEl);
    onWebGLReadyRef.current?.(modeLabel);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setErrorMsg('Kết nối đồ họa 3D tạm gián đoạn. Vui lòng tải lại trang.');
    };
    const handleContextRestored = () => {
      setErrorMsg(null);
    };
    canvasEl.addEventListener('webglcontextlost', handleContextLost);
    canvasEl.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#473A2C');
    scene.fog = new THREE.Fog('#473A2C', 4.5, 11.5);

    let pmrem: THREE.PMREMGenerator | null = null;
    let envTarget: THREE.WebGLRenderTarget | null = null;
    try {
      pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTarget = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envTarget.texture;
      roomEnv.dispose();
    } catch {
      // Fallback safely on older WebGL1 drivers
    }

    const camera = new THREE.PerspectiveCamera(36, width / Math.max(1, height), 0.1, 40);

    const initialFraming = getMySimCameraFraming(cameraView, panelOpen, width, height);
    camera.position.set(...initialFraming.pos);
    desiredCamRef.current.pos.set(...initialFraming.pos);
    desiredCamRef.current.target.set(...initialFraming.target);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialFraming.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 0.85;
    controls.maxDistance = 4.2;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI * 0.49;

    const stopCamTransition = () => {
      transitionActiveRef.current = false;
    };
    controls.addEventListener('start', stopCamTransition);

    // Warm Cozy Boutique Lighting (soft Wii-style fill so chin & hair stay bright)
    const hemiLight = new THREE.HemisphereLight('#FFF8EB', '#C79F7A', 1.25);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF6E3', 1.10);
    keyLight.position.set(1.6, 3.2, 2.8);
    if (enableShadows) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 10;
      keyLight.shadow.camera.left = -2.2;
      keyLight.shadow.camera.right = 2.2;
      keyLight.shadow.camera.top = 2.2;
      keyLight.shadow.camera.bottom = -2.2;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#FFF1DC', 0.62);
    fillLight.position.set(-0.6, 0.85, 2.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight('#9DD9F3', 0.42);
    rimLight.position.set(-2.0, 2.2, -1.8);
    scene.add(rimLight);

    const stage = buildMySimsDressingRoom(maxAnisotropy, enableShadows);
    scene.add(stage.group);

    let currentRig: MySimRig3D | null = null;
    const mountCharacter = () => {
      if (currentRig) {
        scene.remove(currentRig.group);
        currentRig.dispose();
        currentRig = null;
      }
      currentRig = buildMySim3D(configRef.current, maxAnisotropy, enableShadows);
      scene.add(currentRig.group);
    };

    rebuildCharRef.current = mountCharacter;
    mountCharacter();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let disposed = false;

    const renderTick = () => {
      if (disposed) return;

      const elapsed = clock.getElapsedTime();

      if (transitionActiveRef.current) {
        _targetPos.copy(desiredCamRef.current.pos);
        _targetLook.copy(desiredCamRef.current.target);
        camera.position.lerp(_targetPos, 0.12);
        controls.target.lerp(_targetLook, 0.12);
        if (
          camera.position.distanceTo(_targetPos) < 0.008 &&
          controls.target.distanceTo(_targetLook) < 0.008
        ) {
          camera.position.copy(_targetPos);
          controls.target.copy(_targetLook);
          transitionActiveRef.current = false;
        }
      }

      if (currentRig) {
        animateMySimRig(currentRig, elapsed, actionRef.current, stage.shadowDisc);
      }

      controls.update();
      renderer.render(scene, camera);
      if (!(renderer.domElement as HTMLCanvasElement & { __readyFired?: boolean }).__readyFired) {
        (renderer.domElement as HTMLCanvasElement & { __readyFired?: boolean }).__readyFired = true;
        onSceneReadyRef.current?.();
      }

      if (isSoftwareGl) {
        rafId = afterDraw(renderTick);
      } else {
        rafId = requestAnimationFrame(renderTick);
      }
    };

    rafId = requestAnimationFrame(renderTick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(rafId);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('start', stopCamTransition);
      canvasEl.removeEventListener('webglcontextlost', handleContextLost);
      canvasEl.removeEventListener('webglcontextrestored', handleContextRestored);
      controls.dispose();
      if (currentRig) {
        scene.remove(currentRig.group);
        currentRig.dispose();
      }
      stage.dispose();
      envTarget?.dispose();
      pmrem?.dispose();
      renderer.dispose();
    };
  }, []);

  if (errorMsg) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#473A2C] p-6 text-center text-[#FBF5E6]">
        <div className="max-w-sm rounded-2xl border border-[#8A7355] bg-[#362C21] p-6">
          <h2 className="font-display text-lg font-bold">Không thể khởi tạo 3D</h2>
          <p className="mt-2 text-sm text-[#DDD1BE]">{errorMsg}</p>
        </div>
      </div>
    );
  }

  return <div ref={mountRef} className="h-full w-full touch-none select-none" />;
}
