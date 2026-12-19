import { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  DanceJudgment,
  DancePartnerOption,
  DanceSongStyle,
  DanceStageTheme,
} from '../types/danceMusic';
import {
  DEFAULT_MYSIM_BOY,
  DEFAULT_MYSIM_GIRL,
  MySimConfig,
} from '../types/mysims';
import { buildMySim3D, MySimRig3D } from '../three/mysimsBuilder';
import { createSafeWebGLRenderer } from '../three/rendererSetup';

export type SoloChoreoStyle =
  | 'tiktok-see-tinh'
  | 'kpop-flower'
  | 'kpop-siren'
  | 'hiphop-two-step'
  | 'shuffle-glide'
  | 'disco-groove'
  | 'arm-wave-flow'
  | 'spin-star'
  | 'idol-heart-bloom'
  | 'moon-step'
  | 'party-bounce'
  | 'ballad-embrace';

export type DuoChoreoStyle =
  | 'duo-sync-wave'
  | 'duo-shoot-hearts'
  | 'duo-give-flower'
  | 'duo-highfive'
  | 'duo-shared-heart'
  | 'duo-couple-waltz'
  | 'duo-cheer-yeah'
  | 'duo-lover-pose';

export type DanceChoreoStyle =
  | 'idle'
  | 'countdown-ready'
  | 'break-relax'
  | 'stumble'
  | 'victory-solo'
  | 'victory-couple'
  | SoloChoreoStyle
  | DuoChoreoStyle;

export type DanceRoundPhase = 'idle' | 'countdown' | 'playing' | 'paused' | 'result';

interface MySimsDanceViewport3DProps {
  simConfig: MySimConfig;
  bpm: number;
  songStyle: DanceSongStyle;
  accentColor: string;
  stageTheme: DanceStageTheme;
  partnerOption: DancePartnerOption;
  partnerSeed: number;
  isPlaying: boolean;
  isBreak: boolean;
  roundPhase?: DanceRoundPhase;
  combo: number;
  lastJudgmentSignal: { judgment: DanceJudgment; nonce: number } | null;
}

interface RigPoseTarget {
  hipX: number;
  hipY: number;
  hipZ: number;
  hipRx: number;
  hipRy: number;
  hipRz: number;
  headRx: number;
  headRy: number;
  headRz: number;
  lArmRx: number;
  lArmRy: number;
  lArmOutZ: number; // positive = outward (-X viewer-left); negative only safe when armRx <= -0.65
  rArmRx: number;
  rArmRy: number;
  rArmOutZ: number; // positive = outward (+X viewer-right); negative only safe when armRx <= -0.65
  lLegRx: number;
  lLegOutZ: number;
  rLegRx: number;
  rLegOutZ: number;
}

const BASE_POSE: RigPoseTarget = {
  hipX: 0,
  hipY: 0,
  hipZ: 0,
  hipRx: 0,
  hipRy: 0,
  hipRz: 0,
  headRx: 0,
  headRy: 0,
  headRz: 0,
  lArmRx: -0.15,
  lArmRy: 0,
  lArmOutZ: 0.28,
  rArmRx: -0.15,
  rArmRy: 0,
  rArmOutZ: 0.28,
  lLegRx: 0,
  lLegOutZ: 0.05,
  rLegRx: 0,
  rLegOutZ: 0.05,
};

function P(partial: Partial<RigPoseTarget>): RigPoseTarget {
  return { ...BASE_POSE, ...partial };
}

function easeInOutCubic(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
}

function easeInOutSine(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return -(Math.cos(Math.PI * c) - 1) * 0.5;
}

function lerpPose(a: RigPoseTarget, b: RigPoseTarget, t: number): RigPoseTarget {
  const L = THREE.MathUtils.lerp;
  return {
    hipX: L(a.hipX, b.hipX, t),
    hipY: L(a.hipY, b.hipY, t),
    hipZ: L(a.hipZ, b.hipZ, t),
    hipRx: L(a.hipRx, b.hipRx, t),
    hipRy: L(a.hipRy, b.hipRy, t),
    hipRz: L(a.hipRz, b.hipRz, t),
    headRx: L(a.headRx, b.headRx, t),
    headRy: L(a.headRy, b.headRy, t),
    headRz: L(a.headRz, b.headRz, t),
    lArmRx: L(a.lArmRx, b.lArmRx, t),
    lArmRy: L(a.lArmRy, b.lArmRy, t),
    lArmOutZ: L(a.lArmOutZ, b.lArmOutZ, t),
    rArmRx: L(a.rArmRx, b.rArmRx, t),
    rArmRy: L(a.rArmRy, b.rArmRy, t),
    rArmOutZ: L(a.rArmOutZ, b.rArmOutZ, t),
    lLegRx: L(a.lLegRx, b.lLegRx, t),
    lLegOutZ: L(a.lLegOutZ, b.lLegOutZ, t),
    rLegRx: L(a.rLegRx, b.rLegRx, t),
    rLegOutZ: L(a.rLegOutZ, b.rLegOutZ, t),
  };
}

function mirrorPoseX(p: RigPoseTarget): RigPoseTarget {
  return {
    hipX: -p.hipX,
    hipY: p.hipY,
    hipZ: p.hipZ,
    hipRx: p.hipRx,
    hipRy: -p.hipRy,
    hipRz: -p.hipRz,
    headRx: p.headRx,
    headRy: -p.headRy,
    headRz: -p.headRz,
    lArmRx: p.rArmRx,
    lArmRy: -p.rArmRy,
    lArmOutZ: p.rArmOutZ,
    rArmRx: p.lArmRx,
    rArmRy: -p.lArmRy,
    rArmOutZ: p.lArmOutZ,
    lLegRx: p.rLegRx,
    lLegOutZ: p.rLegOutZ,
    rLegRx: p.lLegRx,
    rLegOutZ: p.lLegOutZ,
  };
}

// 12 Smooth, Trendy, Chibi-Proportioned Solo Routines (4 counts per cycle, repeated 2x per phrase)
// Note: whenever armOutZ > 2.1, keep armRx <= -0.38 so arms arch cleanly in front of the wide chibi head.
const SOLO_KEYFRAMES: Record<SoloChoreoStyle, RigPoseTarget[]> = {
  // 1. Iconic viral TikTok / V-pop "See Tình" hip-sway & cute wavy arm groove
  'tiktok-see-tinh': [
    P({
      hipX: -0.09,
      hipY: 0.025,
      hipRy: -0.18,
      hipRz: 0.08,
      headRz: 0.1,
      lArmRx: -0.82,
      lArmOutZ: 0.92,
      rArmRx: -0.95,
      rArmOutZ: -0.16,
      lLegOutZ: 0.16,
      rLegOutZ: 0.04,
    }),
    P({
      hipX: 0.09,
      hipY: 0.025,
      hipRy: 0.18,
      hipRz: -0.08,
      headRz: -0.1,
      lArmRx: -0.95,
      lArmOutZ: -0.16,
      rArmRx: -0.82,
      rArmOutZ: 0.92,
      lLegOutZ: 0.04,
      rLegOutZ: 0.16,
    }),
    P({
      hipX: -0.06,
      hipY: 0.055,
      hipRy: -0.12,
      hipRz: 0.06,
      headRz: -0.08,
      headRx: -0.05,
      lArmRx: -1.18,
      lArmOutZ: 0.42,
      rArmRx: -1.18,
      rArmOutZ: 0.42,
      lLegRx: -0.16,
      lLegOutZ: 0.12,
    }),
    P({
      hipX: 0.06,
      hipY: 0.055,
      hipRy: 0.12,
      hipRz: -0.06,
      headRz: 0.08,
      headRx: -0.05,
      lArmRx: -0.68,
      lArmOutZ: 1.65,
      rArmRx: -0.68,
      rArmOutZ: 1.65,
      rLegRx: -0.16,
      rLegOutZ: 0.12,
    }),
  ],

  // 2. K-pop "Flower" blooming hands groove — graceful, charming & clean
  'kpop-flower': [
    P({
      hipX: 0,
      hipY: 0.015,
      hipRx: 0.05,
      headRz: 0.08,
      lArmRx: -1.08,
      lArmOutZ: -0.18,
      rArmRx: -1.08,
      rArmOutZ: -0.18,
      lLegOutZ: 0.08,
      rLegOutZ: 0.08,
    }),
    P({
      hipX: -0.08,
      hipY: 0.05,
      hipRy: -0.2,
      hipRz: 0.06,
      headRz: 0.1,
      lArmRx: -0.55,
      lArmOutZ: 2.15,
      rArmRx: -0.72,
      rArmOutZ: 0.88,
      lLegOutZ: 0.16,
    }),
    P({
      hipX: 0,
      hipY: 0.015,
      hipRx: 0.05,
      headRz: -0.08,
      lArmRx: -1.08,
      lArmOutZ: -0.18,
      rArmRx: -1.08,
      rArmOutZ: -0.18,
      lLegOutZ: 0.08,
      rLegOutZ: 0.08,
    }),
    P({
      hipX: 0.08,
      hipY: 0.05,
      hipRy: 0.2,
      hipRz: -0.06,
      headRz: -0.1,
      lArmRx: -0.72,
      lArmOutZ: 0.88,
      rArmRx: -0.55,
      rArmOutZ: 2.15,
      rLegOutZ: 0.16,
    }),
  ],

  // 3. Sleek K-pop idol step-touch with stylish arm framing
  'kpop-siren': [
    P({
      hipX: -0.1,
      hipY: 0.02,
      hipRy: -0.22,
      headRy: 0.14,
      headRz: 0.08,
      lArmRx: -1.32,
      lArmOutZ: 0.36,
      rArmRx: -0.82,
      rArmOutZ: 0.72,
      lLegRx: -0.14,
      lLegOutZ: 0.16,
    }),
    P({
      hipX: 0,
      hipY: 0.0,
      hipRx: 0.07,
      headRx: -0.05,
      lArmRx: -0.72,
      lArmOutZ: 1.25,
      rArmRx: -0.72,
      rArmOutZ: 1.25,
      lLegOutZ: 0.1,
      rLegOutZ: 0.1,
    }),
    P({
      hipX: 0.1,
      hipY: 0.02,
      hipRy: 0.22,
      headRy: -0.14,
      headRz: -0.08,
      rArmRx: -1.32,
      rArmOutZ: 0.36,
      lArmRx: -0.82,
      lArmOutZ: 0.72,
      rLegRx: -0.14,
      rLegOutZ: 0.16,
    }),
    P({
      hipX: 0,
      hipY: 0.06,
      hipRx: -0.03,
      headRz: -0.1,
      lArmRx: -0.52,
      lArmOutZ: 2.18,
      rArmRx: -0.96,
      rArmOutZ: 0.28,
      lLegOutZ: 0.12,
      rLegOutZ: 0.12,
    }),
  ],

  // 4. Smooth R&B / Hip-hop classic two-step groove
  'hiphop-two-step': [
    P({
      hipX: -0.1,
      hipY: 0.012,
      hipRx: 0.08,
      hipRy: 0.16,
      hipRz: 0.06,
      headRx: 0.04,
      lArmRx: -0.72,
      lArmOutZ: 0.56,
      rArmRx: -0.98,
      rArmOutZ: -0.12,
      lLegOutZ: 0.18,
    }),
    P({
      hipX: -0.02,
      hipY: 0.042,
      hipRx: 0.04,
      hipRy: 0.06,
      headRx: -0.04,
      lArmRx: -0.62,
      lArmOutZ: 0.88,
      rArmRx: -0.62,
      rArmOutZ: 0.42,
      rLegRx: -0.16,
    }),
    P({
      hipX: 0.1,
      hipY: 0.012,
      hipRx: 0.08,
      hipRy: -0.16,
      hipRz: -0.06,
      headRx: 0.04,
      rArmRx: -0.72,
      rArmOutZ: 0.56,
      lArmRx: -0.98,
      lArmOutZ: -0.12,
      rLegOutZ: 0.18,
    }),
    P({
      hipX: 0.02,
      hipY: 0.042,
      hipRx: 0.04,
      hipRy: -0.06,
      headRx: -0.04,
      rArmRx: -0.62,
      rArmOutZ: 0.88,
      lArmRx: -0.62,
      lArmOutZ: 0.42,
      lLegRx: -0.16,
    }),
  ],

  // 5. Clean modern shuffle glide (readable running-man stride without jitter)
  'shuffle-glide': [
    P({
      hipX: -0.05,
      hipY: 0.03,
      hipRx: 0.06,
      hipRy: -0.14,
      lArmRx: -0.95,
      lArmOutZ: 0.44,
      rArmRx: 0.25,
      rArmOutZ: 0.36,
      lLegRx: -0.34,
      rLegRx: 0.26,
    }),
    P({
      hipX: 0,
      hipY: 0.06,
      hipRy: 0,
      lArmRx: -0.62,
      lArmOutZ: 1.15,
      rArmRx: -0.62,
      rArmOutZ: 1.15,
      lLegOutZ: 0.15,
      rLegOutZ: 0.15,
    }),
    P({
      hipX: 0.05,
      hipY: 0.03,
      hipRx: 0.06,
      hipRy: 0.14,
      rArmRx: -0.95,
      rArmOutZ: 0.44,
      lArmRx: 0.25,
      lArmOutZ: 0.36,
      rLegRx: -0.34,
      lLegRx: 0.26,
    }),
    P({
      hipX: 0,
      hipY: 0.06,
      hipRy: 0,
      headRz: 0.08,
      lArmRx: -0.82,
      lArmOutZ: 0.52,
      rArmRx: -0.82,
      rArmOutZ: 0.52,
      lLegOutZ: 0.14,
      rLegOutZ: 0.14,
    }),
  ],

  // 6. Smooth retro-pop disco groove (diagonal points with relaxed bounce)
  'disco-groove': [
    P({
      hipX: -0.08,
      hipY: 0.02,
      hipRy: -0.2,
      hipRz: 0.08,
      headRz: 0.08,
      lArmRx: -0.45,
      lArmOutZ: 2.25,
      rArmRx: -0.42,
      rArmOutZ: 0.42,
      lLegOutZ: 0.16,
    }),
    P({
      hipX: 0,
      hipY: 0.005,
      hipRx: 0.06,
      lArmRx: -0.88,
      lArmOutZ: 0.34,
      rArmRx: -0.88,
      rArmOutZ: 0.34,
      lLegOutZ: 0.08,
      rLegOutZ: 0.08,
    }),
    P({
      hipX: 0.08,
      hipY: 0.02,
      hipRy: 0.2,
      hipRz: -0.08,
      headRz: -0.08,
      rArmRx: -0.45,
      rArmOutZ: 2.25,
      lArmRx: -0.42,
      lArmOutZ: 0.42,
      rLegOutZ: 0.16,
    }),
    P({
      hipX: 0,
      hipY: 0.055,
      headRx: -0.06,
      lArmRx: -0.52,
      lArmOutZ: 2.05,
      rArmRx: -0.52,
      rArmOutZ: 2.05,
      lLegOutZ: 0.14,
      rLegOutZ: 0.14,
    }),
  ],

  // 7. Silky arm-wave flow (continuous liquid-like wave across both arms)
  'arm-wave-flow': [
    P({
      hipX: -0.07,
      hipY: 0.025,
      hipRz: 0.07,
      headRz: 0.08,
      lArmRx: -0.55,
      lArmOutZ: 2.05,
      rArmRx: -0.35,
      rArmOutZ: 0.65,
      lLegOutZ: 0.12,
    }),
    P({
      hipX: 0,
      hipY: 0.045,
      hipRz: 0,
      headRz: 0,
      lArmRx: -0.78,
      lArmOutZ: 1.45,
      rArmRx: -0.78,
      rArmOutZ: 1.45,
      lLegOutZ: 0.09,
      rLegOutZ: 0.09,
    }),
    P({
      hipX: 0.07,
      hipY: 0.025,
      hipRz: -0.07,
      headRz: -0.08,
      lArmRx: -0.35,
      lArmOutZ: 0.65,
      rArmRx: -0.55,
      rArmOutZ: 2.05,
      rLegOutZ: 0.12,
    }),
    P({
      hipX: 0,
      hipY: 0.015,
      hipRx: 0.04,
      lArmRx: -0.92,
      lArmOutZ: 0.46,
      rArmRx: -0.92,
      rArmOutZ: 0.46,
      lLegOutZ: 0.09,
      rLegOutZ: 0.09,
    }),
  ],

  // 8. Graceful idol 360° pirouette (extraSpinY completes smooth full turn on counts 1..2.8)
  'spin-star': [
    P({
      hipX: -0.06,
      hipY: 0.02,
      hipRy: -0.22,
      headRz: 0.08,
      lArmRx: -0.62,
      lArmOutZ: 1.55,
      rArmRx: -0.88,
      rArmOutZ: 0.35,
      lLegOutZ: 0.14,
    }),
    P({
      hipX: 0,
      hipY: 0.065,
      hipRy: 0,
      headRx: -0.04,
      lArmRx: -0.52,
      lArmOutZ: 1.85,
      rArmRx: -0.52,
      rArmOutZ: 1.85,
      lLegRx: -0.18,
    }),
    P({
      hipX: 0,
      hipY: 0.06,
      hipRy: 0,
      lArmRx: -0.68,
      lArmOutZ: 1.42,
      rArmRx: -0.68,
      rArmOutZ: 1.42,
      rLegRx: -0.16,
    }),
    P({
      hipX: 0.04,
      hipY: 0.04,
      hipRy: 0.14,
      headRz: -0.12,
      lArmRx: -0.52,
      lArmOutZ: 2.22,
      rArmRx: -0.52,
      rArmOutZ: 2.22,
      lLegOutZ: 0.14,
      rLegOutZ: 0.14,
    }),
  ],

  // 9. Cute idol heart-bloom showcase
  'idol-heart-bloom': [
    P({
      hipX: 0,
      hipY: 0.015,
      headRz: 0.1,
      lArmRx: -1.12,
      lArmOutZ: -0.22,
      rArmRx: -1.12,
      rArmOutZ: -0.22,
      lLegOutZ: 0.08,
      rLegOutZ: 0.08,
    }),
    P({
      hipX: -0.07,
      hipY: 0.045,
      hipRz: 0.06,
      headRz: -0.1,
      lArmRx: -0.78,
      lArmOutZ: 1.48,
      rArmRx: -0.78,
      rArmOutZ: 1.48,
      lLegOutZ: 0.16,
    }),
    P({
      hipX: 0,
      hipY: 0.07,
      headRx: -0.06,
      lArmRx: -0.58,
      lArmOutZ: 2.52,
      rArmRx: -0.58,
      rArmOutZ: 2.52,
      lLegOutZ: 0.12,
      rLegOutZ: 0.12,
    }),
    P({
      hipX: 0.07,
      hipY: 0.04,
      hipRz: -0.06,
      headRz: 0.12,
      lArmRx: -0.96,
      lArmOutZ: 0.36,
      rArmRx: -0.56,
      rArmOutZ: 2.1,
      rLegOutZ: 0.16,
    }),
  ],

  // 10. Smooth pop-star moon-step glide
  'moon-step': [
    P({
      hipX: -0.1,
      hipY: 0.02,
      hipRy: 0.24,
      hipRz: -0.05,
      headRy: -0.16,
      lArmRx: -1.15,
      lArmOutZ: 0.34,
      rArmRx: 0.18,
      rArmOutZ: 0.32,
      lLegRx: -0.26,
      rLegRx: 0.22,
    }),
    P({
      hipX: -0.02,
      hipY: 0.04,
      hipRy: 0.12,
      headRz: 0.08,
      lArmRx: -0.76,
      lArmOutZ: 0.68,
      rArmRx: -0.76,
      rArmOutZ: 0.68,
      lLegOutZ: 0.1,
      rLegOutZ: 0.1,
    }),
    P({
      hipX: 0.1,
      hipY: 0.02,
      hipRy: -0.24,
      hipRz: 0.05,
      headRy: 0.16,
      rArmRx: -1.15,
      rArmOutZ: 0.34,
      lArmRx: 0.18,
      lArmOutZ: 0.32,
      rLegRx: -0.26,
      lLegRx: 0.22,
    }),
    P({
      hipX: 0.02,
      hipY: 0.04,
      hipRy: -0.12,
      headRz: -0.08,
      lArmRx: -0.72,
      lArmOutZ: 1.12,
      rArmRx: -0.72,
      rArmOutZ: 1.12,
      lLegOutZ: 0.1,
      rLegOutZ: 0.1,
    }),
  ],

  // 11. Cheerful upbeat chorus party bounce
  'party-bounce': [
    P({
      hipX: -0.07,
      hipY: 0.02,
      hipRz: 0.07,
      headRz: 0.08,
      lArmRx: -0.52,
      lArmOutZ: 2.15,
      rArmRx: -0.82,
      rArmOutZ: 0.68,
      lLegOutZ: 0.14,
    }),
    P({
      hipX: 0,
      hipY: 0.005,
      hipRx: 0.05,
      lArmRx: -0.86,
      lArmOutZ: 0.56,
      rArmRx: -0.86,
      rArmOutZ: 0.56,
      lLegOutZ: 0.1,
      rLegOutZ: 0.1,
    }),
    P({
      hipX: 0.07,
      hipY: 0.02,
      hipRz: -0.07,
      headRz: -0.08,
      rArmRx: -0.52,
      rArmOutZ: 2.15,
      lArmRx: -0.82,
      lArmOutZ: 0.68,
      rLegOutZ: 0.14,
    }),
    P({
      hipX: 0,
      hipY: 0.08,
      headRx: -0.06,
      lArmRx: -0.48,
      lArmOutZ: 2.32,
      rArmRx: -0.48,
      rArmOutZ: 2.32,
      lLegOutZ: 0.18,
      rLegOutZ: 0.18,
    }),
  ],

  // 12. Dreamy, silky slow ballad embrace
  'ballad-embrace': [
    P({
      hipX: -0.06,
      hipY: 0.015,
      hipRy: -0.18,
      hipRz: 0.07,
      headRz: 0.09,
      lArmRx: -0.62,
      lArmOutZ: 1.55,
      rArmRx: -0.95,
      rArmOutZ: -0.12,
      lLegOutZ: 0.1,
    }),
    P({
      hipX: 0,
      hipY: 0.032,
      hipRx: 0.03,
      headRz: -0.06,
      lArmRx: -1.05,
      lArmOutZ: -0.18,
      rArmRx: -1.05,
      rArmOutZ: -0.18,
      lLegOutZ: 0.07,
      rLegOutZ: 0.07,
    }),
    P({
      hipX: 0.06,
      hipY: 0.015,
      hipRy: 0.18,
      hipRz: -0.07,
      headRz: -0.09,
      rArmRx: -0.62,
      rArmOutZ: 1.55,
      lArmRx: -0.95,
      lArmOutZ: -0.12,
      rLegOutZ: 0.1,
    }),
    P({
      hipX: 0,
      hipY: 0.038,
      headRx: -0.05,
      lArmRx: -0.58,
      lArmOutZ: 1.82,
      rArmRx: -0.58,
      rArmOutZ: 1.82,
      lLegOutZ: 0.08,
      rLegOutZ: 0.08,
    }),
  ],
};

// 8 Harmonized, Clip-Free Couple / Duo Routines (anchors at x = -0.58 and x = +0.58, gap = 1.16m)
// hipX is strictly bounded (<= 0.14 upright, <= 0.10 when tilting inward) AND reinforced by runtime spacing guard.
const DUO_KEYFRAMES: Record<
  DuoChoreoStyle,
  { player: RigPoseTarget[]; partner: RigPoseTarget[] }
> = {
  // 1. Mirrored K-pop duo wave — smooth synchronized ripple
  'duo-sync-wave': {
    player: [
      P({
        hipX: -0.06,
        hipY: 0.02,
        hipRy: -0.16,
        hipRz: 0.07,
        headRz: 0.08,
        lArmRx: -0.52,
        lArmOutZ: 2.15,
        rArmRx: -0.82,
        rArmOutZ: 0.52,
        lLegOutZ: 0.15,
      }),
      P({
        hipX: 0.08,
        hipY: 0.045,
        hipRy: 0.22,
        hipRz: -0.05,
        headRz: -0.06,
        lArmRx: -0.86,
        lArmOutZ: 0.85,
        rArmRx: -0.78,
        rArmOutZ: 1.38,
        rLegOutZ: 0.12,
      }),
      P({
        hipX: -0.04,
        hipY: 0.02,
        hipRy: -0.08,
        headRz: 0.08,
        lArmRx: -1.04,
        lArmOutZ: -0.14,
        rArmRx: -1.04,
        rArmOutZ: -0.14,
        lLegOutZ: 0.1,
        rLegOutZ: 0.1,
      }),
      P({
        hipX: 0.04,
        hipY: 0.055,
        hipRy: 0.12,
        headRz: -0.08,
        lArmRx: -0.52,
        lArmOutZ: 2.08,
        rArmRx: -0.52,
        rArmOutZ: 1.72,
        lLegOutZ: 0.14,
      }),
    ],
    partner: [
      P({
        hipX: 0.06,
        hipY: 0.02,
        hipRy: 0.16,
        hipRz: -0.07,
        headRz: -0.08,
        rArmRx: -0.52,
        rArmOutZ: 2.15,
        lArmRx: -0.82,
        lArmOutZ: 0.52,
        rLegOutZ: 0.15,
      }),
      P({
        hipX: -0.08,
        hipY: 0.045,
        hipRy: -0.22,
        hipRz: 0.05,
        headRz: 0.06,
        rArmRx: -0.86,
        rArmOutZ: 0.85,
        lArmRx: -0.78,
        lArmOutZ: 1.38,
        lLegOutZ: 0.12,
      }),
      P({
        hipX: 0.04,
        hipY: 0.02,
        hipRy: 0.08,
        headRz: -0.08,
        lArmRx: -1.04,
        lArmOutZ: -0.14,
        rArmRx: -1.04,
        rArmOutZ: -0.14,
        lLegOutZ: 0.1,
        rLegOutZ: 0.1,
      }),
      P({
        hipX: -0.04,
        hipY: 0.055,
        hipRy: -0.12,
        headRz: 0.08,
        rArmRx: -0.52,
        rArmOutZ: 2.08,
        lArmRx: -0.52,
        lArmOutZ: 1.72,
        rLegOutZ: 0.14,
      }),
    ],
  },

  // 2. Bắn tim qua lại: Player shoots heart -> Partner catches -> Partner shoots back -> both pose
  'duo-shoot-hearts': {
    player: [
      P({
        hipX: 0.0,
        hipY: 0.02,
        hipRy: 0.82,
        headRz: 0.08,
        lArmRx: -1.12,
        lArmOutZ: -0.2,
        rArmRx: -1.12,
        rArmOutZ: -0.2,
      }),
      P({
        hipX: 0.1,
        hipY: 0.05,
        hipRy: 0.92,
        hipRx: 0.06,
        headRz: -0.08,
        rArmRx: -1.48,
        rArmOutZ: 0.36,
        lArmRx: -0.92,
        lArmOutZ: 0.72,
        rLegRx: -0.16,
      }),
      P({
        hipX: -0.02,
        hipY: 0.07,
        hipRy: 0.76,
        hipRx: -0.05,
        headRz: 0.12,
        lArmRx: -1.08,
        lArmOutZ: -0.22,
        rArmRx: -1.08,
        rArmOutZ: -0.22,
      }),
      P({
        hipX: 0.04,
        hipY: 0.045,
        hipRy: 0.18,
        headRz: -0.1,
        lArmRx: -0.62,
        lArmOutZ: 2.28,
        rArmRx: -0.62,
        rArmOutZ: 2.28,
      }),
    ],
    partner: [
      P({
        hipX: 0.0,
        hipY: 0.02,
        hipRy: -0.82,
        headRz: -0.08,
        lArmRx: -0.92,
        lArmOutZ: -0.16,
        rArmRx: -0.92,
        rArmOutZ: 0.42,
      }),
      P({
        hipX: 0.02,
        hipY: 0.07,
        hipRy: -0.76,
        hipRx: -0.05,
        headRz: -0.12,
        lArmRx: -1.08,
        lArmOutZ: -0.22,
        rArmRx: -1.08,
        rArmOutZ: -0.22,
      }),
      P({
        hipX: -0.1,
        hipY: 0.05,
        hipRy: -0.92,
        hipRx: 0.06,
        headRz: 0.08,
        lArmRx: -1.48,
        lArmOutZ: 0.36,
        rArmRx: -0.92,
        rArmOutZ: 0.72,
        lLegRx: -0.16,
      }),
      P({
        hipX: -0.04,
        hipY: 0.045,
        hipRy: -0.18,
        headRz: 0.1,
        lArmRx: -0.62,
        lArmOutZ: 2.28,
        rArmRx: -0.62,
        rArmOutZ: 2.28,
      }),
    ],
  },

  // 3. Tặng hoa: Player offers 3D bouquet -> Partner accepts & hugs -> warm finish
  'duo-give-flower': {
    player: [
      P({
        hipX: 0.06,
        hipY: 0.01,
        hipRy: 0.9,
        hipRx: 0.12,
        headRx: 0.04,
        rArmRx: -1.32,
        rArmOutZ: 0.34,
        lArmRx: 0.16,
        lArmOutZ: 0.42,
        lLegRx: -0.12,
      }),
      P({
        hipX: 0.12,
        hipY: 0.02,
        hipRy: 0.98,
        hipRx: 0.16,
        headRx: -0.02,
        rArmRx: -1.48,
        rArmOutZ: 0.3,
        lArmRx: 0.2,
        lArmOutZ: 0.46,
      }),
      P({
        hipX: 0.04,
        hipY: 0.055,
        hipRy: 0.62,
        headRz: -0.1,
        rArmRx: -0.78,
        rArmOutZ: 1.32,
        lArmRx: -0.52,
        lArmOutZ: 1.98,
      }),
      P({
        hipX: 0.06,
        hipY: 0.035,
        hipRy: 0.22,
        headRz: -0.1,
        rArmRx: -0.92,
        rArmOutZ: -0.16,
        lArmRx: -0.52,
        lArmOutZ: 2.1,
      }),
    ],
    partner: [
      P({
        hipX: -0.04,
        hipY: 0.02,
        hipRy: -0.9,
        headRz: 0.1,
        lArmRx: -0.82,
        lArmOutZ: 0.56,
        rArmRx: -0.82,
        rArmOutZ: 0.56,
      }),
      P({
        hipX: -0.12,
        hipY: 0.04,
        hipRy: -0.98,
        headRz: -0.08,
        lArmRx: -1.32,
        lArmOutZ: 0.34,
        rArmRx: -1.04,
        rArmOutZ: 0.42,
      }),
      P({
        hipX: -0.04,
        hipY: 0.08,
        hipRy: -0.62,
        headRz: 0.12,
        lArmRx: -1.1,
        lArmOutZ: -0.2,
        rArmRx: -0.52,
        rArmOutZ: 2.05,
      }),
      P({
        hipX: -0.06,
        hipY: 0.035,
        hipRy: -0.22,
        headRz: 0.1,
        lArmRx: -1.12,
        lArmOutZ: -0.18,
        rArmRx: -0.52,
        rArmOutZ: 2.1,
      }),
    ],
  },

  // 4. Synchronized high-five meeting cleanly above center
  'duo-highfive': {
    player: [
      P({
        hipX: -0.02,
        hipY: 0.01,
        hipRx: 0.06,
        hipRy: 0.26,
        headRz: 0.06,
        rArmRx: -0.88,
        rArmOutZ: 0.62,
        lArmRx: -0.62,
        lArmOutZ: 0.52,
      }),
      P({
        hipX: 0.14,
        hipY: 0.075,
        hipRy: 0.36,
        hipRz: -0.05,
        headRz: -0.06,
        rArmRx: -0.45,
        rArmOutZ: 2.15,
        lArmRx: -0.58,
        lArmOutZ: 1.05,
        lLegOutZ: 0.14,
      }),
      P({
        hipX: -0.04,
        hipY: 0.02,
        hipRy: -0.08,
        headRz: 0.08,
        lArmRx: -0.68,
        lArmOutZ: 1.48,
        rArmRx: -0.68,
        rArmOutZ: 1.28,
      }),
      P({
        hipX: 0.02,
        hipY: 0.06,
        hipRy: 0.12,
        headRz: -0.08,
        lArmRx: -0.52,
        lArmOutZ: 2.15,
        rArmRx: -0.52,
        rArmOutZ: 2.15,
      }),
    ],
    partner: [
      P({
        hipX: 0.02,
        hipY: 0.01,
        hipRx: 0.06,
        hipRy: -0.26,
        headRz: -0.06,
        lArmRx: -0.88,
        lArmOutZ: 0.62,
        rArmRx: -0.62,
        rArmOutZ: 0.52,
      }),
      P({
        hipX: -0.14,
        hipY: 0.075,
        hipRy: -0.36,
        hipRz: 0.05,
        headRz: 0.06,
        lArmRx: -0.45,
        lArmOutZ: 2.15,
        rArmRx: -0.58,
        rArmOutZ: 1.05,
        rLegOutZ: 0.14,
      }),
      P({
        hipX: 0.04,
        hipY: 0.02,
        hipRy: 0.08,
        headRz: -0.08,
        rArmRx: -0.68,
        rArmOutZ: 1.48,
        lArmRx: -0.68,
        lArmOutZ: 1.28,
      }),
      P({
        hipX: -0.02,
        hipY: 0.06,
        hipRy: -0.12,
        headRz: 0.08,
        lArmRx: -0.52,
        lArmOutZ: 2.15,
        rArmRx: -0.52,
        rArmOutZ: 2.15,
      }),
    ],
  },

  // 5. Shared overhead heart arch (zero head clipping!)
  'duo-shared-heart': {
    player: [
      P({
        hipX: 0.08,
        hipY: 0.02,
        hipRy: 0.16,
        hipRz: -0.04,
        headRz: -0.08,
        lArmRx: -0.46,
        lArmOutZ: 2.48,
        rArmRx: -0.94,
        rArmOutZ: 0.28,
        lLegOutZ: 0.15,
      }),
      P({
        hipX: 0.1,
        hipY: 0.055,
        hipRy: 0.18,
        hipRz: -0.05,
        headRz: -0.1,
        lArmRx: -0.46,
        lArmOutZ: 2.58,
        rArmRx: -1.0,
        rArmOutZ: 0.26,
        lLegRx: -0.14,
      }),
      P({
        hipX: 0.08,
        hipY: 0.025,
        hipRy: 0.14,
        hipRz: -0.04,
        headRz: -0.08,
        lArmRx: -0.46,
        lArmOutZ: 2.52,
        rArmRx: -0.88,
        rArmOutZ: 0.34,
        lLegOutZ: 0.12,
      }),
      P({
        hipX: 0.09,
        hipY: 0.075,
        hipRy: 0.16,
        headRz: -0.09,
        lArmRx: -0.46,
        lArmOutZ: 2.58,
        rArmRx: -0.62,
        rArmOutZ: 0.78,
        lLegOutZ: 0.16,
      }),
    ],
    partner: [
      P({
        hipX: -0.08,
        hipY: 0.02,
        hipRy: -0.16,
        hipRz: 0.04,
        headRz: 0.08,
        rArmRx: -0.46,
        rArmOutZ: 2.48,
        lArmRx: -0.94,
        lArmOutZ: 0.28,
        rLegOutZ: 0.15,
      }),
      P({
        hipX: -0.1,
        hipY: 0.055,
        hipRy: -0.18,
        hipRz: 0.05,
        headRz: 0.1,
        rArmRx: -0.46,
        rArmOutZ: 2.58,
        lArmRx: -1.0,
        lArmOutZ: 0.26,
        rLegRx: -0.14,
      }),
      P({
        hipX: -0.08,
        hipY: 0.025,
        hipRy: -0.14,
        hipRz: 0.04,
        headRz: 0.08,
        rArmRx: -0.46,
        rArmOutZ: 2.52,
        lArmRx: -0.88,
        lArmOutZ: 0.34,
        rLegOutZ: 0.12,
      }),
      P({
        hipX: -0.09,
        hipY: 0.075,
        hipRy: -0.16,
        headRz: 0.09,
        rArmRx: -0.46,
        rArmOutZ: 2.58,
        lArmRx: -0.62,
        lArmOutZ: 0.78,
        rLegOutZ: 0.16,
      }),
    ],
  },

  // 6. Silky romantic synchronized waltz sway
  'duo-couple-waltz': {
    player: [
      P({
        hipX: 0.06,
        hipY: 0.015,
        hipRy: 0.46,
        hipRz: -0.06,
        headRz: 0.06,
        rArmRx: -1.08,
        rArmOutZ: 1.32,
        lArmRx: -0.68,
        lArmOutZ: 1.48,
        lLegOutZ: 0.12,
      }),
      P({
        hipX: 0.12,
        hipY: 0.045,
        hipRy: 0.56,
        hipRz: 0.07,
        headRz: -0.08,
        rArmRx: -1.04,
        rArmOutZ: 1.72,
        lArmRx: -0.82,
        lArmOutZ: 1.72,
      }),
      P({
        hipX: 0.03,
        hipY: 0.015,
        hipRy: 0.32,
        hipRz: -0.06,
        headRz: 0.07,
        rArmRx: -0.92,
        rArmOutZ: 1.28,
        lArmRx: -1.04,
        lArmOutZ: 1.68,
        rLegOutZ: 0.1,
      }),
      P({
        hipX: 0.1,
        hipY: 0.04,
        hipRy: 0.5,
        hipRz: 0.05,
        headRz: -0.06,
        rArmRx: -1.12,
        rArmOutZ: 1.88,
        lArmRx: -0.76,
        lArmOutZ: 1.38,
      }),
    ],
    partner: [
      P({
        hipX: -0.06,
        hipY: 0.015,
        hipRy: -0.46,
        hipRz: 0.06,
        headRz: -0.06,
        lArmRx: -1.08,
        lArmOutZ: 1.32,
        rArmRx: -0.68,
        rArmOutZ: 1.48,
        rLegOutZ: 0.12,
      }),
      P({
        hipX: -0.12,
        hipY: 0.045,
        hipRy: -0.56,
        hipRz: -0.07,
        headRz: 0.08,
        lArmRx: -1.04,
        lArmOutZ: 1.72,
        rArmRx: -0.82,
        rArmOutZ: 1.72,
      }),
      P({
        hipX: -0.03,
        hipY: 0.015,
        hipRy: -0.32,
        hipRz: 0.06,
        headRz: -0.07,
        lArmRx: -0.92,
        lArmOutZ: 1.28,
        rArmRx: -1.04,
        rArmOutZ: 1.68,
        lLegOutZ: 0.1,
      }),
      P({
        hipX: -0.1,
        hipY: 0.04,
        hipRy: -0.5,
        hipRz: -0.05,
        headRz: 0.06,
        lArmRx: -1.12,
        lArmOutZ: 1.88,
        rArmRx: -0.76,
        rArmOutZ: 1.38,
      }),
    ],
  },

  // 7. "Yeah!" / Hoan hô: joyful synchronized cheer jumps
  'duo-cheer-yeah': {
    player: [
      P({
        hipX: 0.02,
        hipY: 0.008,
        hipRx: 0.05,
        hipRy: 0.2,
        headRz: -0.06,
        lArmRx: -0.88,
        lArmOutZ: 0.62,
        rArmRx: -0.88,
        rArmOutZ: 0.62,
        lLegOutZ: 0.1,
        rLegOutZ: 0.1,
      }),
      P({
        hipX: 0.06,
        hipY: 0.1,
        hipRy: 0.26,
        headRx: -0.08,
        lArmRx: -0.48,
        lArmOutZ: 2.32,
        rArmRx: -0.48,
        rArmOutZ: 2.32,
        lLegOutZ: 0.16,
        rLegOutZ: 0.16,
      }),
      P({
        hipX: -0.02,
        hipY: 0.015,
        hipRy: -0.06,
        headRz: 0.08,
        lArmRx: -0.56,
        lArmOutZ: 1.88,
        rArmRx: -0.96,
        rArmOutZ: 0.48,
      }),
      P({
        hipX: 0.07,
        hipY: 0.105,
        hipRy: 0.34,
        headRz: -0.1,
        lArmRx: -0.48,
        lArmOutZ: 2.36,
        rArmRx: -0.48,
        rArmOutZ: 2.36,
        lLegRx: -0.18,
      }),
    ],
    partner: [
      P({
        hipX: -0.02,
        hipY: 0.008,
        hipRx: 0.05,
        hipRy: -0.2,
        headRz: 0.06,
        lArmRx: -0.88,
        lArmOutZ: 0.62,
        rArmRx: -0.88,
        rArmOutZ: 0.62,
        lLegOutZ: 0.1,
        rLegOutZ: 0.1,
      }),
      P({
        hipX: -0.06,
        hipY: 0.1,
        hipRy: -0.26,
        headRx: -0.08,
        lArmRx: -0.48,
        lArmOutZ: 2.32,
        rArmRx: -0.48,
        rArmOutZ: 2.32,
        lLegOutZ: 0.16,
        rLegOutZ: 0.16,
      }),
      P({
        hipX: 0.02,
        hipY: 0.015,
        hipRy: 0.06,
        headRz: -0.08,
        rArmRx: -0.56,
        rArmOutZ: 1.88,
        lArmRx: -0.96,
        lArmOutZ: 0.48,
      }),
      P({
        hipX: -0.07,
        hipY: 0.105,
        hipRy: -0.34,
        headRz: 0.1,
        lArmRx: -0.48,
        lArmOutZ: 2.36,
        rArmRx: -0.48,
        rArmOutZ: 2.36,
        rLegRx: -0.18,
      }),
    ],
  },

  // 8. Tạo dáng kết đôi tình nhân: tender side-by-side heart frame & gentle lean (clip-free!)
  'duo-lover-pose': {
    player: [
      P({
        hipX: 0.06,
        hipY: 0.02,
        hipRy: 0.42,
        hipRz: -0.04,
        headRz: -0.06,
        rArmRx: -0.82,
        rArmOutZ: 1.18,
        lArmRx: -0.68,
        lArmOutZ: 1.82,
      }),
      P({
        hipX: 0.09,
        hipY: 0.04,
        hipRy: 0.3,
        hipRz: -0.06,
        headRz: -0.1,
        rArmRx: -0.92,
        rArmOutZ: -0.16,
        lArmRx: -0.52,
        lArmOutZ: 2.46,
        lLegOutZ: 0.14,
      }),
      P({
        hipX: 0.1,
        hipY: 0.055,
        hipRy: 0.22,
        hipRz: -0.06,
        headRz: -0.1,
        rArmRx: -0.88,
        rArmOutZ: -0.2,
        lArmRx: -0.52,
        lArmOutZ: 2.52,
        lLegOutZ: 0.15,
      }),
      P({
        hipX: 0.09,
        hipY: 0.035,
        hipRy: 0.22,
        hipRz: -0.06,
        headRz: -0.09,
        rArmRx: -0.88,
        rArmOutZ: -0.2,
        lArmRx: -0.52,
        lArmOutZ: 2.52,
        lLegOutZ: 0.15,
      }),
    ],
    partner: [
      P({
        hipX: -0.06,
        hipY: 0.02,
        hipRy: -0.42,
        hipRz: 0.04,
        headRz: 0.06,
        lArmRx: -0.82,
        lArmOutZ: 1.18,
        rArmRx: -0.68,
        rArmOutZ: 1.82,
      }),
      P({
        hipX: -0.09,
        hipY: 0.04,
        hipRy: -0.3,
        hipRz: 0.06,
        headRz: 0.1,
        lArmRx: -0.92,
        lArmOutZ: -0.16,
        rArmRx: -0.52,
        rArmOutZ: 2.46,
        rLegOutZ: 0.14,
      }),
      P({
        hipX: -0.1,
        hipY: 0.055,
        hipRy: -0.22,
        hipRz: 0.06,
        headRz: 0.1,
        lArmRx: -0.88,
        lArmOutZ: -0.2,
        rArmRx: -0.52,
        rArmOutZ: 2.52,
        rLegOutZ: 0.15,
      }),
      P({
        hipX: -0.09,
        hipY: 0.035,
        hipRy: -0.22,
        hipRz: 0.06,
        headRz: 0.09,
        lArmRx: -0.88,
        lArmOutZ: -0.2,
        rArmRx: -0.52,
        rArmOutZ: 2.52,
        rLegOutZ: 0.15,
      }),
    ],
  },
};

const BALLAD_POOL: SoloChoreoStyle[] = [
  'ballad-embrace',
  'arm-wave-flow',
  'kpop-flower',
  'idol-heart-bloom',
];
const POP_KPOP_POOL: SoloChoreoStyle[] = [
  'tiktok-see-tinh',
  'kpop-flower',
  'kpop-siren',
  'hiphop-two-step',
  'spin-star',
  'idol-heart-bloom',
  'arm-wave-flow',
  'moon-step',
  'disco-groove',
  'party-bounce',
];
const UPBEAT_POOL: SoloChoreoStyle[] = [
  'tiktok-see-tinh',
  'hiphop-two-step',
  'shuffle-glide',
  'kpop-siren',
  'disco-groove',
  'spin-star',
  'party-bounce',
  'kpop-flower',
  'moon-step',
  'idol-heart-bloom',
];
const DUO_SYNC_POOL: DuoChoreoStyle[] = [
  'duo-sync-wave',
  'duo-shoot-hearts',
  'duo-highfive',
  'duo-shared-heart',
  'duo-give-flower',
  'duo-cheer-yeah',
  'duo-couple-waltz',
  'duo-lover-pose',
];
const DUO_BALLAD_POOL: DuoChoreoStyle[] = [
  'duo-couple-waltz',
  'duo-give-flower',
  'duo-shoot-hearts',
  'duo-shared-heart',
  'duo-lover-pose',
];
const DUO_CLIMAX_POOL: DuoChoreoStyle[] = [
  'duo-shoot-hearts',
  'duo-give-flower',
  'duo-lover-pose',
  'duo-cheer-yeah',
  'duo-shared-heart',
];

function isDuoChoreo(c: DanceChoreoStyle): c is DuoChoreoStyle {
  return c.startsWith('duo-');
}

function getSoloPool(songStyle: DanceSongStyle): SoloChoreoStyle[] {
  if (songStyle === 'ballad') return BALLAD_POOL;
  if (songStyle === 'pop' || songStyle === 'kpop') return POP_KPOP_POOL;
  return UPBEAT_POOL;
}

function evalKeyframeTrack(
  frames: RigPoseTarget[],
  beatFloat: number,
  mirrorSolo = false,
  smoothBallad = false
): RigPoseTarget {
  const n = frames.length;
  const safeBeat = Math.max(0, beatFloat);
  const idx = Math.floor(safeBeat) % n;
  const prevIdx = (idx - 1 + n) % n;
  const frac = safeBeat - Math.floor(safeBeat);
  // Upbeat: smooth cubic glide across 74% of the count + stylish 26% pose settle; Ballad: continuous sine flow
  const snapT = smoothBallad
    ? easeInOutSine(frac)
    : easeInOutCubic(Math.min(1, frac / 0.74));
  const pose = lerpPose(frames[prevIdx], frames[idx], snapT);

  // Soft single-count breathing groove (no frantic double-frequency head shake!)
  pose.hipY += Math.sin(frac * Math.PI) * (smoothBallad ? 0.009 : 0.015);

  return mirrorSolo ? mirrorPoseX(pose) : pose;
}

function evalChoreoPose(
  choreo: DanceChoreoStyle,
  beatFloat: number,
  tSec: number,
  role: 'player' | 'partner',
  unisonMode = false,
  smoothBallad = false
): RigPoseTarget {
  if (choreo === 'idle') {
    const gentle = Math.sin(tSec * 2.0);
    const dir = role === 'player' ? 1 : -1;
    return P({
      hipY: Math.abs(gentle) * 0.015,
      hipRy: gentle * 0.08 * dir,
      headRz: gentle * 0.05 * dir,
      lArmRx: -0.18 + gentle * 0.07,
      rArmRx: -0.18 - gentle * 0.07,
      lArmOutZ: 0.3,
      rArmOutZ: 0.3,
    });
  }

  if (choreo === 'countdown-ready') {
    const bob = Math.abs(Math.sin(tSec * 3.1));
    const sway = Math.sin(tSec * 1.55);
    const dir = role === 'player' ? 1 : -1;
    return P({
      hipY: bob * 0.028,
      hipRx: 0.06 + bob * 0.025,
      hipRy: dir * 0.14 + sway * 0.06,
      headRx: -0.04 + bob * 0.03,
      headRz: dir * -0.06,
      lArmRx: -0.72 - bob * 0.12,
      lArmOutZ: 0.56,
      rArmRx: -0.72 - bob * 0.12,
      rArmOutZ: 0.56,
      lLegOutZ: 0.12,
      rLegOutZ: 0.12,
    });
  }

  if (choreo === 'victory-solo') {
    const cheer = Math.sin(tSec * 3.2);
    return P({
      hipY: 0.045 + Math.abs(cheer) * 0.04,
      hipRy: cheer * 0.16,
      headRz: -cheer * 0.1,
      headRx: -0.06,
      lArmRx: -0.52,
      lArmOutZ: 2.28 + cheer * 0.1,
      rArmRx: -0.52,
      rArmOutZ: 2.28 - cheer * 0.1,
      lLegOutZ: 0.15,
      rLegOutZ: 0.15,
    });
  }

  if (choreo === 'victory-couple') {
    const sway = Math.sin(tSec * 2.1);
    const isP = role === 'player';
    const dir = isP ? 1 : -1;
    return P({
      hipX: dir * 0.1,
      hipY: 0.035 + Math.abs(sway) * 0.022,
      hipRy: dir * 0.2,
      hipRz: dir * -0.06 + sway * 0.025,
      headRz: dir * -0.1,
      headRx: -0.04,
      lArmRx: isP ? -0.54 : -0.9,
      lArmOutZ: isP ? 2.48 : -0.18,
      rArmRx: isP ? -0.9 : -0.54,
      rArmOutZ: isP ? -0.18 : 2.48,
      lLegOutZ: isP ? 0.15 : 0.08,
      rLegOutZ: isP ? 0.08 : 0.15,
    });
  }

  if (choreo === 'break-relax') {
    const wave = Math.sin(tSec * 3.0 + (role === 'partner' ? 0.5 : 0));
    const dir = role === 'player' ? 1 : -1;
    return P({
      hipY: 0.012 + Math.abs(Math.sin(tSec * 1.8)) * 0.014,
      hipRy: dir * 0.2,
      headRz: 0.07 * dir,
      rArmRx: -0.48,
      rArmOutZ: 1.55 + wave * 0.24,
      lArmRx: -0.2,
      lArmOutZ: 0.34,
    });
  }

  if (choreo === 'stumble') {
    const w = Math.sin(tSec * 4.8);
    return P({
      hipY: 0.004,
      hipRx: 0.11,
      hipRz: w * 0.06,
      headRx: 0.08,
      headRz: -w * 0.07,
      lArmRx: -0.36,
      lArmOutZ: 0.58 + Math.abs(w) * 0.1,
      rArmRx: -0.36,
      rArmOutZ: 0.58 + Math.abs(w) * 0.1,
    });
  }

  if (isDuoChoreo(choreo)) {
    const duoTrack = DUO_KEYFRAMES[choreo];
    return evalKeyframeTrack(
      role === 'player' ? duoTrack.player : duoTrack.partner,
      beatFloat,
      false,
      smoothBallad || choreo === 'duo-couple-waltz' || choreo === 'duo-lover-pose'
    );
  }

  const soloFrames = SOLO_KEYFRAMES[choreo] ?? SOLO_KEYFRAMES['tiktok-see-tinh'];
  const shouldMirror = !unisonMode && role === 'partner' && choreo !== 'moon-step';
  return evalKeyframeTrack(soloFrames, beatFloat, shouldMirror, smoothBallad);
}

function applySmoothPose(
  rig: MySimRig3D,
  target: RigPoseTarget,
  alpha: number,
  musicBeatPhase: number,
  extraSpinY = 0
): void {
  const L = THREE.MathUtils.lerp;
  rig.hipPivot.position.x = L(rig.hipPivot.position.x, target.hipX, alpha);
  rig.hipPivot.position.y = L(rig.hipPivot.position.y, target.hipY, alpha);
  rig.hipPivot.position.z = L(rig.hipPivot.position.z, target.hipZ, alpha);

  rig.hipPivot.rotation.x = L(rig.hipPivot.rotation.x, target.hipRx, alpha);
  const desiredYaw = target.hipRy + extraSpinY;
  // Smoothly wrap angle delta so finishing a 360° spin never rewinds backwards
  const yawDiff = Math.atan2(
    Math.sin(desiredYaw - rig.hipPivot.rotation.y),
    Math.cos(desiredYaw - rig.hipPivot.rotation.y)
  );
  rig.hipPivot.rotation.y += yawDiff * Math.min(1, alpha * 1.15);
  rig.hipPivot.rotation.z = L(rig.hipPivot.rotation.z, target.hipRz, alpha);

  rig.headPivot.rotation.x = L(rig.headPivot.rotation.x, target.headRx, alpha);
  rig.headPivot.rotation.y = L(rig.headPivot.rotation.y, target.headRy, alpha);
  rig.headPivot.rotation.z = L(rig.headPivot.rotation.z, target.headRz, alpha);

  // Anatomical clearance rule:
  // Only allow slight inward cross (outZ down to -0.35) when arm is lifted well forward (armRx <= -0.65).
  // Otherwise enforce outZ >= 0.20 so sleeves NEVER clip inside the torso!
  const lSafeOutZ =
    target.lArmRx <= -0.65 ? Math.max(-0.35, target.lArmOutZ) : Math.max(0.2, target.lArmOutZ);
  const rSafeOutZ =
    target.rArmRx <= -0.65 ? Math.max(-0.35, target.rArmOutZ) : Math.max(0.2, target.rArmOutZ);

  rig.leftArmPivot.rotation.x = L(rig.leftArmPivot.rotation.x, target.lArmRx, alpha);
  rig.leftArmPivot.rotation.y = L(rig.leftArmPivot.rotation.y, target.lArmRy, alpha);
  rig.leftArmPivot.rotation.z = L(rig.leftArmPivot.rotation.z, -lSafeOutZ, alpha);

  rig.rightArmPivot.rotation.x = L(rig.rightArmPivot.rotation.x, target.rArmRx, alpha);
  rig.rightArmPivot.rotation.y = L(rig.rightArmPivot.rotation.y, target.rArmRy, alpha);
  rig.rightArmPivot.rotation.z = L(rig.rightArmPivot.rotation.z, rSafeOutZ, alpha);

  rig.leftLegPivot.rotation.x = L(rig.leftLegPivot.rotation.x, target.lLegRx, alpha);
  rig.leftLegPivot.rotation.z = L(rig.leftLegPivot.rotation.z, -target.lLegOutZ, alpha);
  rig.rightLegPivot.rotation.x = L(rig.rightLegPivot.rotation.x, target.rLegRx, alpha);
  rig.rightLegPivot.rotation.z = L(rig.rightLegPivot.rotation.z, target.rLegOutZ, alpha);

  if (rig.pigtailLeft) {
    rig.pigtailLeft.rotation.z = -0.05 - Math.sin(musicBeatPhase * 0.5) * 0.09;
  }
  if (rig.pigtailRight) {
    rig.pigtailRight.rotation.z = 0.05 + Math.sin(musicBeatPhase * 0.5) * 0.09;
  }
}

function createHeartGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(0, -0.045);
  s.bezierCurveTo(0.055, -0.01, 0.075, 0.038, 0.038, 0.062);
  s.bezierCurveTo(0.014, 0.076, 0, 0.056, 0, 0.04);
  s.bezierCurveTo(0, 0.056, -0.014, 0.076, -0.038, 0.062);
  s.bezierCurveTo(-0.075, 0.038, -0.055, -0.01, 0, -0.045);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.007,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

function buildMiniBouquet(
  trackG: <T extends THREE.BufferGeometry>(g: T) => T,
  trackM: <T extends THREE.Material>(m: T) => T
): THREE.Group {
  const g = new THREE.Group();
  const wrapMat = trackM(new THREE.MeshStandardMaterial({ color: '#FFF4E6', roughness: 0.72 }));
  const ribbonMat = trackM(new THREE.MeshStandardMaterial({ color: '#F43F5E', roughness: 0.45 }));
  const leafMat = trackM(new THREE.MeshStandardMaterial({ color: '#34A853', roughness: 0.75 }));
  const wrap = new THREE.Mesh(trackG(new THREE.ConeGeometry(0.075, 0.17, 10)), wrapMat);
  wrap.rotation.x = Math.PI;
  wrap.position.y = 0.02;
  g.add(wrap);

  const ribbon = new THREE.Mesh(trackG(new THREE.TorusGeometry(0.034, 0.01, 6, 12)), ribbonMat);
  ribbon.rotation.x = Math.PI / 2;
  ribbon.position.y = -0.01;
  g.add(ribbon);

  const flowerGeo = trackG(new THREE.SphereGeometry(0.032, 8, 6));
  const bloomDefs: Array<[number, number, number, string]> = [
    [0, 0.125, 0, '#F43F5E'],
    [-0.038, 0.11, 0.018, '#FB7185'],
    [0.038, 0.11, 0.018, '#FDE047'],
    [-0.028, 0.112, -0.032, '#F472B6'],
    [0.028, 0.112, -0.032, '#FFFFFF'],
  ];
  for (const [fx, fy, fz, col] of bloomDefs) {
    const m = trackM(
      new THREE.MeshStandardMaterial({
        color: col,
        emissive: col,
        emissiveIntensity: 0.18,
        roughness: 0.48,
      })
    );
    const fl = new THREE.Mesh(flowerGeo, m);
    fl.position.set(fx, fy, fz);
    g.add(fl);
  }
  const leafGeo = trackG(new THREE.ConeGeometry(0.022, 0.055, 5));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const lf = new THREE.Mesh(leafGeo, leafMat);
    lf.position.set(Math.cos(a) * 0.056, 0.095, Math.sin(a) * 0.056);
    lf.rotation.z = -Math.cos(a) * 0.65;
    lf.rotation.x = Math.sin(a) * 0.65;
    g.add(lf);
  }
  g.scale.setScalar(1.15);
  return g;
}

export function MySimsDanceViewport3D({
  simConfig,
  bpm,
  songStyle,
  accentColor,
  stageTheme,
  partnerOption,
  partnerSeed,
  isPlaying,
  isBreak,
  roundPhase,
  combo,
  lastJudgmentSignal,
}: MySimsDanceViewport3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const resolvedPhase: DanceRoundPhase = roundPhase ?? (isPlaying ? 'playing' : 'idle');

  const liveRef = useRef({
    bpm,
    songStyle,
    accentColor,
    isPlaying,
    isBreak,
    roundPhase: resolvedPhase,
    combo,
    stumbleUntil: 0,
    queuedBoost: null as DanceChoreoStyle | null,
    pendingFx: null as { judgment: DanceJudgment; combo: number; nonce: number } | null,
  });

  liveRef.current.bpm = bpm;
  liveRef.current.songStyle = songStyle;
  liveRef.current.accentColor = accentColor;
  liveRef.current.isPlaying = isPlaying;
  liveRef.current.isBreak = isBreak;
  liveRef.current.roundPhase = resolvedPhase;
  liveRef.current.combo = combo;

  useEffect(() => {
    if (!lastJudgmentSignal) return;
    const now = performance.now();
    liveRef.current.pendingFx = {
      judgment: lastJudgmentSignal.judgment,
      combo,
      nonce: lastJudgmentSignal.nonce,
    };
    if (lastJudgmentSignal.judgment === 'MISS') {
      liveRef.current.stumbleUntil = now + 360;
      return;
    }
    // Queue highlight / romantic couple showcase cleanly for the next 4-count bar boundary
    if (
      lastJudgmentSignal.judgment === 'PERFECT' &&
      combo > 0 &&
      (combo === 12 || combo % 20 === 0)
    ) {
      const pool =
        partnerOption !== 'off'
          ? DUO_CLIMAX_POOL
          : songStyle === 'ballad'
          ? BALLAD_POOL
          : ([
              'spin-star',
              'tiktok-see-tinh',
              'kpop-flower',
              'idol-heart-bloom',
              'party-bounce',
            ] as SoloChoreoStyle[]);
      liveRef.current.queuedBoost = pool[Math.floor(combo / 12) % pool.length];
    }
  }, [lastJudgmentSignal, combo, songStyle, partnerOption]);

  const danceSimConfig: MySimConfig = useMemo(
    () => ({
      ...simConfig,
      handItem: 'none',
    }),
    [simConfig]
  );

  const partnerConfig: MySimConfig | null = useMemo(() => {
    if (partnerOption === 'off') return null;
    const pickBoy =
      partnerOption === 'boy'
        ? true
        : partnerOption === 'girl'
        ? false
        : partnerSeed % 2 === 0;

    if (pickBoy) {
      return {
        ...DEFAULT_MYSIM_BOY,
        id: 'boy-slot',
        displayName: 'Bạn nhảy',
        handItem: 'none',
        topColor: partnerSeed % 3 === 0 ? '#2D7EC4' : '#35496B',
        hairColor: partnerSeed % 4 === 0 ? '#6E472B' : DEFAULT_MYSIM_BOY.hairColor,
      };
    }
    return {
      ...DEFAULT_MYSIM_GIRL,
      id: 'girl-slot',
      displayName: 'Bạn nhảy',
      handItem: 'none',
      topColor: partnerSeed % 3 === 0 ? '#7EC8E3' : '#F3A6C0',
    };
  }, [partnerOption, partnerSeed]);

  const sceneKey = useMemo(
    () =>
      JSON.stringify({
        player: danceSimConfig,
        partner: partnerConfig,
        stageTheme,
      }),
    [danceSimConfig, partnerConfig, stageTheme]
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);
    const safeSetup = createSafeWebGLRenderer(width, height);
    const renderer = safeSetup.renderer;
    const canvas = renderer.domElement;
    container.appendChild(canvas);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const bgHex =
      stageTheme === 'sky-club'
        ? '#8ED2FA'
        : stageTheme === 'sunset-beach'
        ? '#F6A77A'
        : '#1E2C56';
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, stageTheme === 'neon-city' ? 0.032 : 0.022);

    const camera = new THREE.PerspectiveCamera(39, width / height, 0.1, 70);
    camera.position.set(0, 1.82, 4.9);
    camera.lookAt(0, 0.85, 0);

    const hemi = new THREE.HemisphereLight(
      stageTheme === 'sunset-beach' ? '#FFF1DC' : '#F0F9FF',
      stageTheme === 'neon-city' ? '#2A3A6A' : '#7AB8D9',
      1.18
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFFDF8', 1.48);
    keyLight.position.set(2.8, 5.4, 4.8);
    keyLight.castShadow = renderer.shadowMap.enabled;
    keyLight.shadow.mapSize.set(1024, 1024);
    scene.add(keyLight);

    const frontFill = new THREE.DirectionalLight('#DCEEFF', 0.62);
    frontFill.position.set(-2.6, 2.5, 4.5);
    scene.add(frontFill);

    const rimLight = new THREE.PointLight('#38BDF8', 1.5, 14);
    rimLight.position.set(0, 3.1, -2.1);
    scene.add(rimLight);

    const geos: THREE.BufferGeometry[] = [];
    const mats: THREE.Material[] = [];
    const trackG = <T extends THREE.BufferGeometry>(g: T) => {
      geos.push(g);
      return g;
    };
    const trackM = <T extends THREE.Material>(m: T) => {
      mats.push(m);
      return m;
    };

    const groundColor =
      stageTheme === 'sky-club'
        ? '#589ED6'
        : stageTheme === 'sunset-beach'
        ? '#E7C18E'
        : '#182447';
    const outerFloor = new THREE.Mesh(
      trackG(new THREE.PlaneGeometry(34, 34)),
      trackM(
        new THREE.MeshStandardMaterial({
          color: groundColor,
          roughness: 0.72,
          metalness: 0.1,
        })
      )
    );
    outerFloor.rotation.x = -Math.PI / 2;
    outerFloor.receiveShadow = true;
    scene.add(outerFloor);

    const podiumGroup = new THREE.Group();
    const podiumColor =
      stageTheme === 'sky-club'
        ? '#E6F4FF'
        : stageTheme === 'sunset-beach'
        ? '#A66F45'
        : '#23325E';
    const podiumBase = new THREE.Mesh(
      trackG(new THREE.CylinderGeometry(3.05, 3.25, 0.15, 12)),
      trackM(
        new THREE.MeshStandardMaterial({
          color: podiumColor,
          roughness: 0.36,
          metalness: 0.18,
        })
      )
    );
    podiumBase.position.y = 0.075;
    podiumBase.receiveShadow = true;
    podiumGroup.add(podiumBase);

    const rimColor =
      stageTheme === 'sky-club'
        ? '#38BDF8'
        : stageTheme === 'sunset-beach'
        ? '#FBBF24'
        : '#60A5FA';
    const podiumRim = new THREE.Mesh(
      trackG(new THREE.TorusGeometry(3.03, 0.048, 10, 48)),
      trackM(
        new THREE.MeshStandardMaterial({
          color: rimColor,
          emissive: new THREE.Color(rimColor),
          emissiveIntensity: 0.75,
          roughness: 0.25,
        })
      )
    );
    podiumRim.rotation.x = Math.PI / 2;
    podiumRim.position.y = 0.155;
    podiumGroup.add(podiumRim);

    const tileMats: THREE.MeshStandardMaterial[] = [];
    const tileGeo = trackG(new THREE.BoxGeometry(0.58, 0.024, 0.58));
    const gridN = 6;
    const step = 0.64;
    const halfOffset = ((gridN - 1) * step) / 2;
    for (let ix = 0; ix < gridN; ix++) {
      for (let iz = 0; iz < gridN; iz++) {
        const dx = ix * step - halfOffset;
        const dz = iz * step - halfOffset;
        if (Math.hypot(dx, dz) > 2.65) continue;
        const isEven = (ix + iz) % 2 === 0;
        const tileBaseColor =
          stageTheme === 'sky-club'
            ? isEven
              ? '#D4EEFF'
              : '#97D4FA'
            : stageTheme === 'sunset-beach'
            ? isEven
              ? '#C98A5B'
              : '#B37245'
            : isEven
            ? '#2F437E'
            : '#21315F';
        const tileGlow =
          stageTheme === 'sunset-beach'
            ? '#F59E0B'
            : isEven
            ? '#38BDF8'
            : '#818CF8';
        const mat = trackM(
          new THREE.MeshStandardMaterial({
            color: tileBaseColor,
            emissive: new THREE.Color(tileGlow),
            emissiveIntensity: stageTheme === 'sky-club' ? 0.12 : 0.18,
            roughness: 0.28,
            metalness: 0.15,
          })
        );
        tileMats.push(mat);
        const tile = new THREE.Mesh(tileGeo, mat);
        tile.position.set(dx, 0.155, dz);
        tile.receiveShadow = true;
        podiumGroup.add(tile);
      }
    }
    scene.add(podiumGroup);

    const eqBars: Array<{ mesh: THREE.Mesh; phase: number }> = [];
    let mirrorBall: THREE.Group | null = null;

    if (stageTheme === 'sky-club') {
      const archGeo = trackG(new THREE.TorusGeometry(3.35, 0.12, 12, 48, Math.PI));
      const arch = new THREE.Mesh(
        archGeo,
        trackM(
          new THREE.MeshStandardMaterial({
            color: '#FFFFFF',
            emissive: new THREE.Color('#7DD3FC'),
            emissiveIntensity: 0.35,
            roughness: 0.3,
          })
        )
      );
      arch.position.set(0, 0.2, -2.55);
      scene.add(arch);

      const eqGeo = trackG(new THREE.BoxGeometry(0.24, 1, 0.08));
      for (let i = 0; i < 12; i++) {
        const col = i % 2 === 0 ? '#38BDF8' : '#7DD3FC';
        const mat = trackM(new THREE.MeshBasicMaterial({ color: col }));
        const bar = new THREE.Mesh(eqGeo, mat);
        bar.position.set(-2.2 + i * 0.4, 0.8, -2.7);
        scene.add(bar);
        eqBars.push({ mesh: bar, phase: i * 0.55 });
      }

      mirrorBall = new THREE.Group();
      mirrorBall.position.set(0, 3.05, -0.35);
      const ball = new THREE.Mesh(
        trackG(new THREE.IcosahedronGeometry(0.30, 2)),
        trackM(
          new THREE.MeshStandardMaterial({
            color: '#E0F2FE',
            metalness: 0.82,
            roughness: 0.16,
            flatShading: true,
          })
        )
      );
      mirrorBall.add(ball);
      scene.add(mirrorBall);
    } else if (stageTheme === 'neon-city') {
      const buildingMat = trackM(
        new THREE.MeshStandardMaterial({ color: '#141D3B', roughness: 0.8 })
      );
      const winMat = trackM(new THREE.MeshBasicMaterial({ color: '#7DD3FC' }));
      const skylineCoords = [-4.8, -3.5, -2.2, 2.2, 3.5, 4.8];
      skylineCoords.forEach((bx, idx) => {
        const h = 2.8 + (idx % 3) * 1.1;
        const b = new THREE.Mesh(trackG(new THREE.BoxGeometry(1.05, h, 1.0)), buildingMat);
        b.position.set(bx, h * 0.5, -4.6);
        scene.add(b);
        for (let wy = 0.6; wy < h - 0.3; wy += 0.5) {
          const w = new THREE.Mesh(trackG(new THREE.PlaneGeometry(0.56, 0.18)), winMat);
          w.position.set(bx, wy, -4.09);
          scene.add(w);
        }
      });

      const eqGeo = trackG(new THREE.BoxGeometry(0.28, 1, 0.08));
      for (let i = 0; i < 12; i++) {
        const col = i % 3 === 0 ? '#38BDF8' : i % 3 === 1 ? '#818CF8' : '#F472B6';
        const mat = trackM(new THREE.MeshBasicMaterial({ color: col }));
        const bar = new THREE.Mesh(eqGeo, mat);
        bar.position.set(-2.2 + i * 0.4, 0.9, -2.95);
        scene.add(bar);
        eqBars.push({ mesh: bar, phase: i * 0.55 });
      }
    } else {
      const sunOrb = new THREE.Mesh(
        trackG(new THREE.CircleGeometry(1.45, 32)),
        trackM(new THREE.MeshBasicMaterial({ color: '#FFE08A' }))
      );
      sunOrb.position.set(0, 2.2, -5.5);
      scene.add(sunOrb);

      const ocean = new THREE.Mesh(
        trackG(new THREE.PlaneGeometry(34, 10)),
        trackM(new THREE.MeshStandardMaterial({ color: '#38A3C7', roughness: 0.35 }))
      );
      ocean.rotation.x = -Math.PI / 2;
      ocean.position.set(0, 0.02, -8.2);
      scene.add(ocean);

      const trunkMat = trackM(new THREE.MeshStandardMaterial({ color: '#7B4F2E', roughness: 0.85 }));
      const leafMat = trackM(new THREE.MeshStandardMaterial({ color: '#3FA44B', roughness: 0.65 }));
      for (const side of [-1, 1]) {
        const palm = new THREE.Group();
        palm.position.set(side * 3.5, 0, -2.1);
        const trunk = new THREE.Mesh(trackG(new THREE.CylinderGeometry(0.11, 0.16, 2.5, 8)), trunkMat);
        trunk.position.y = 1.25;
        trunk.rotation.z = side * -0.14;
        palm.add(trunk);
        for (let k = 0; k < 5; k++) {
          const leaf = new THREE.Mesh(trackG(new THREE.ConeGeometry(0.28, 1.05, 5)), leafMat);
          const ang = (k / 5) * Math.PI * 2;
          leaf.position.set(side * 0.18 + Math.cos(ang) * 0.35, 2.45, Math.sin(ang) * 0.35);
          leaf.rotation.set(Math.sin(ang) * 0.9, ang, -Math.cos(ang) * 0.9);
          palm.add(leaf);
        }
        scene.add(palm);
      }

      const eqGeo = trackG(new THREE.BoxGeometry(0.24, 1, 0.06));
      for (let i = 0; i < 10; i++) {
        const mat = trackM(new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? '#FBBF24' : '#FB7185' }));
        const bar = new THREE.Mesh(eqGeo, mat);
        bar.position.set(-1.8 + i * 0.4, 0.8, -2.75);
        scene.add(bar);
        eqBars.push({ mesh: bar, phase: i * 0.6 });
      }
    }

    const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy() || 1);
    const playerRig: MySimRig3D = buildMySim3D(
      danceSimConfig,
      maxAniso,
      renderer.shadowMap.enabled
    );
    const hasPartner = partnerConfig !== null;
    playerRig.group.position.set(hasPartner ? -0.58 : 0, 0.165, 0.35);
    playerRig.group.rotation.y = hasPartner ? 0.06 : 0;
    scene.add(playerRig.group);

    let partnerRig: MySimRig3D | null = null;
    if (partnerConfig) {
      partnerRig = buildMySim3D(partnerConfig, maxAniso, renderer.shadowMap.enabled);
      partnerRig.group.position.set(0.58, 0.165, 0.35);
      partnerRig.group.rotation.y = -0.06;
      scene.add(partnerRig.group);
    }

    const shadowGeo = trackG(new THREE.CircleGeometry(0.32, 24));
    const shadowMat = trackM(
      new THREE.MeshBasicMaterial({
        color: '#0B162C',
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      })
    );
    const playerShadow = new THREE.Mesh(shadowGeo, shadowMat);
    playerShadow.rotation.x = -Math.PI / 2;
    playerShadow.position.set(playerRig.group.position.x, 0.17, 0.35);
    scene.add(playerShadow);

    let partnerShadow: THREE.Mesh | null = null;
    if (partnerRig) {
      partnerShadow = new THREE.Mesh(shadowGeo, shadowMat);
      partnerShadow.rotation.x = -Math.PI / 2;
      partnerShadow.position.set(partnerRig.group.position.x, 0.17, 0.35);
      scene.add(partnerShadow);
    }

    // ==================== COUPLE BOUQUET PROPS & AUDITION VTC POOLED 3D VFX ====================
    let playerBouquet: THREE.Group | null = null;
    let partnerBouquet: THREE.Group | null = null;
    if (partnerRig) {
      playerBouquet = buildMiniBouquet(trackG, trackM);
      playerBouquet.position.set(0, -0.245, 0.045);
      playerBouquet.rotation.set(0.55, 0, -0.22);
      playerBouquet.visible = false;
      playerRig.rightArmPivot.add(playerBouquet);

      partnerBouquet = buildMiniBouquet(trackG, trackM);
      partnerBouquet.position.set(0, -0.245, 0.045);
      partnerBouquet.rotation.set(0.55, 0, 0.22);
      partnerBouquet.visible = false;
      partnerRig.leftArmPivot.add(partnerBouquet);
    }

    // 1. Steady glowing Audition floor aura ring under each dancer
    const footRingGeo = trackG(new THREE.RingGeometry(0.36, 0.44, 32));
    footRingGeo.rotateX(-Math.PI / 2);
    const footRingMat = trackM(
      new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.52,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    const playerFootRing = new THREE.Mesh(footRingGeo, footRingMat);
    playerFootRing.position.set(playerRig.group.position.x, 0.176, 0.35);
    scene.add(playerFootRing);

    let partnerFootRing: THREE.Mesh | null = null;
    if (partnerRig) {
      partnerFootRing = new THREE.Mesh(footRingGeo, footRingMat);
      partnerFootRing.position.set(partnerRig.group.position.x, 0.176, 0.35);
      scene.add(partnerFootRing);
    }

    // 2. Pooled expanding beat/judgment shockwave rings (4 reusable meshes, zero GC)
    const waveGeo = trackG(new THREE.RingGeometry(0.34, 0.41, 32));
    waveGeo.rotateX(-Math.PI / 2);
    const shockwaves = Array.from({ length: 6 }, () => {
      const mat = trackM(
        new THREE.MeshBasicMaterial({
          color: '#FDE047',
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const mesh = new THREE.Mesh(waveGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, mat, age: 1, maxAge: 0.55, x: 0, z: 0.35, maxScale: 3.1 };
    });
    const spawnShockwave = (x: number, z: number, colorHex: string, maxScale = 3.0) => {
      const slot = shockwaves.find((s) => !s.mesh.visible) ?? shockwaves[0];
      slot.age = 0;
      slot.maxAge = 0.52;
      slot.x = x;
      slot.z = z;
      slot.maxScale = maxScale;
      slot.mat.color.set(colorHex);
      slot.mat.opacity = 0.9;
      slot.mesh.position.set(x, 0.18, z);
      slot.mesh.scale.setScalar(1);
      slot.mesh.visible = true;
    };

    // 3. Soft sweeping Audition spotlight cones (2 lightweight additive cylinders)
    const beamGeo = trackG(new THREE.CylinderGeometry(0.16, 1.15, 5.2, 16, 1, true));
    beamGeo.translate(0, -2.6, 0);
    const beams = [-1, 1].map((side) => {
      const mat = trackM(
        new THREE.MeshBasicMaterial({
          color: side < 0 ? '#38BDF8' : '#F472B6',
          transparent: true,
          opacity: stageTheme === 'neon-city' ? 0.14 : 0.08,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const mesh = new THREE.Mesh(beamGeo, mat);
      mesh.position.set(side * 1.45, 4.35, -0.35);
      mesh.rotation.z = side * 0.28;
      scene.add(mesh);
      return { mesh, mat, side };
    });

    // 4. Pooled 3D beveled hearts (14 shared-geometry meshes for shooting hearts & romantic poses)
    const heartGeo = trackG(createHeartGeometry());
    interface HeartParticle {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      active: boolean;
      mode: 'float' | 'arc';
      age: number;
      maxAge: number;
      sx: number;
      sy: number;
      sz: number;
      ex: number;
      ey: number;
      ez: number;
      arcH: number;
      vx: number;
      vy: number;
      baseScale: number;
    }
    const heartPool: HeartParticle[] = Array.from({ length: 14 }, () => {
      const mat = trackM(
        new THREE.MeshBasicMaterial({
          color: '#FB7185',
          transparent: true,
          opacity: 0,
        })
      );
      const mesh = new THREE.Mesh(heartGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      return {
        mesh,
        mat,
        active: false,
        mode: 'float',
        age: 0,
        maxAge: 1,
        sx: 0,
        sy: 0,
        sz: 0,
        ex: 0,
        ey: 0,
        ez: 0,
        arcH: 0.45,
        vx: 0,
        vy: 0.8,
        baseScale: 1,
      };
    });
    const spawnFloatHeart = (x: number, y: number, z: number, color = '#FB7185', scale = 1.0) => {
      const h = heartPool.find((p) => !p.active);
      if (!h) return;
      h.active = true;
      h.mode = 'float';
      h.age = 0;
      h.maxAge = 1.15 + Math.random() * 0.45;
      h.sx = x + (Math.random() - 0.5) * 0.24;
      h.sy = y;
      h.sz = z + (Math.random() - 0.5) * 0.16;
      h.vx = (Math.random() - 0.5) * 0.28;
      h.vy = 0.68 + Math.random() * 0.35;
      h.baseScale = scale;
      h.mat.color.set(color);
      h.mat.opacity = 0.95;
      h.mesh.position.set(h.sx, h.sy, h.sz);
      h.mesh.scale.setScalar(scale * 0.4);
      h.mesh.visible = true;
    };
    const spawnArcHeart = (fromX: number, toX: number, color = '#F43F5E') => {
      const h = heartPool.find((p) => !p.active);
      if (!h) return;
      h.active = true;
      h.mode = 'arc';
      h.age = 0;
      h.maxAge = 0.72;
      h.sx = fromX;
      h.sy = 0.98;
      h.sz = 0.48;
      h.ex = toX;
      h.ey = 1.02;
      h.ez = 0.48;
      h.arcH = 0.48 + Math.random() * 0.14;
      h.baseScale = 1.35;
      h.mat.color.set(color);
      h.mat.opacity = 1;
      h.mesh.position.set(h.sx, h.sy, h.sz);
      h.mesh.visible = true;
    };

    // 5. Pooled Audition sparkle/star particles (28 shared octahedrons)
    const sparkGeo = trackG(new THREE.OctahedronGeometry(0.042, 0));
    interface SparkParticle {
      mesh: THREE.Mesh;
      mat: THREE.MeshBasicMaterial;
      active: boolean;
      age: number;
      maxAge: number;
      x: number;
      y: number;
      z: number;
      vx: number;
      vy: number;
      vz: number;
      scale: number;
    }
    const sparkPool: SparkParticle[] = Array.from({ length: 28 }, () => {
      const mat = trackM(
        new THREE.MeshBasicMaterial({
          color: '#FDE047',
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.visible = false;
      scene.add(mesh);
      return { mesh, mat, active: false, age: 0, maxAge: 0.7, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, scale: 1 };
    });
    const spawnSparkBurst = (cx: number, cy: number, cz: number, count: number, color: string, speed = 1.3) => {
      let spawned = 0;
      for (const sp of sparkPool) {
        if (sp.active) continue;
        const a = Math.random() * Math.PI * 2;
        const spd = (0.45 + Math.random() * 0.75) * speed;
        sp.active = true;
        sp.age = 0;
        sp.maxAge = 0.55 + Math.random() * 0.35;
        sp.x = cx + (Math.random() - 0.5) * 0.16;
        sp.y = cy + Math.random() * 0.18;
        sp.z = cz + (Math.random() - 0.5) * 0.16;
        sp.vx = Math.cos(a) * spd;
        sp.vy = 0.85 + Math.random() * 1.15;
        sp.vz = Math.sin(a) * spd * 0.6;
        sp.scale = 0.75 + Math.random() * 0.85;
        sp.mat.color.set(color);
        sp.mat.opacity = 1;
        sp.mesh.position.set(sp.x, sp.y, sp.z);
        sp.mesh.visible = true;
        spawned += 1;
        if (spawned >= count) break;
      }
    };

    let frameId = 0;
    let disposed = false;
    const startMs = performance.now();
    let lastMs = startMs;
    let choreoElapsedSec = 0;
    let wasPlaying = false;
    let lastFxNonce = -1;
    let lastDuoBeatKey = '';
    let lastBarIdx = -1;
    let activeBoostChoreo: DanceChoreoStyle | null = null;
    let boostBarsLeft = 0;
    let prevPlayerChoreo: DanceChoreoStyle = 'idle';
    let currPlayerChoreo: DanceChoreoStyle = 'idle';
    let prevPlayerUnison = false;
    let currPlayerUnison = false;
    let playerBlend = 1;
    let prevPartnerChoreo: DanceChoreoStyle = 'idle';
    let currPartnerChoreo: DanceChoreoStyle = 'idle';
    let prevPartnerUnison = false;
    let currPartnerUnison = false;
    let partnerBlend = 1;
    let resultFxTimer = 0;
    let auraTimer = 0;

    const animate = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastMs) / 1000));
      lastMs = now;
      const tSec = (now - startMs) / 1000;
      const state = liveRef.current;
      const phase = state.roundPhase;
      const isBallad = state.songStyle === 'ballad';

      // Reset choreography clock cleanly at the start of every new song round so both dancers lock on Beat 0
      if (phase === 'playing' && !wasPlaying) {
        choreoElapsedSec = 0;
        lastDuoBeatKey = '';
        lastBarIdx = -1;
        activeBoostChoreo = null;
        boostBarsLeft = 0;
        state.queuedBoost = null;
      }
      wasPlaying = phase === 'playing' || phase === 'paused';
      if (phase === 'playing') {
        choreoElapsedSec += dt;
      } else if (phase === 'idle' || phase === 'countdown') {
        choreoElapsedSec = 0;
        lastBarIdx = -1;
        activeBoostChoreo = null;
        boostBarsLeft = 0;
        state.queuedBoost = null;
      }

      // Normalize double-time song BPMs (e.g. 171-206 BPM) into a natural human dance groove (68-134 BPM)
      let danceBpm = Math.max(60, state.bpm || 120);
      while (danceBpm > 134) danceBpm *= 0.5;
      while (danceBpm < 68) danceBpm *= 2;
      const musicBeatsPerSec = danceBpm / 60;
      const poseBeatsPerSec = isBallad
        ? Math.min(0.68, musicBeatsPerSec * 0.42)
        : Math.min(1.08, musicBeatsPerSec * 0.52);

      const beatFloat = choreoElapsedSec * poseBeatsPerSec;
      const beatPhase = (phase === 'playing' ? choreoElapsedSec * musicBeatsPerSec : tSec * 1.05) * Math.PI * 2;
      const beatPulse = 0.5 + 0.5 * Math.sin(beatPhase);
      const feverBoost =
        state.combo >= 50 ? 1.48 : state.combo >= 20 ? 1.26 : state.combo >= 10 ? 1.12 : 1.0;

      // Consume pending judgment FX burst (Audition VTC feedback!)
      if (state.pendingFx && state.pendingFx.nonce !== lastFxNonce) {
        lastFxNonce = state.pendingFx.nonce;
        const j = state.pendingFx.judgment;
        if (j === 'PERFECT' || j === 'GREAT' || j === 'COOL' || j === 'GOOD') {
          const fxColor =
            j === 'PERFECT'
              ? state.combo >= 50
                ? '#F472B6'
                : '#FDE047'
              : j === 'GREAT'
              ? '#38BDF8'
              : j === 'COOL'
              ? '#34D399'
              : '#7DD3FC';
          const px = playerRig.group.position.x + playerRig.hipPivot.position.x;
          const pz = playerRig.group.position.z;
          const ringScale = j === 'PERFECT' ? 3.25 : j === 'GREAT' ? 2.6 : 2.1;
          spawnShockwave(px, pz, fxColor, ringScale);
          if (partnerRig) {
            spawnShockwave(
              partnerRig.group.position.x + partnerRig.hipPivot.position.x,
              partnerRig.group.position.z,
              fxColor,
              ringScale
            );
          }
          if (j === 'PERFECT' || j === 'GREAT') {
            const burstN = safeSetup.isSoftwareGl ? 3 : j === 'PERFECT' ? 7 : 4;
            spawnSparkBurst(px, 0.72, pz, burstN, fxColor, j === 'PERFECT' ? 1.45 : 1.05);
            if (partnerRig && j === 'PERFECT') {
              spawnSparkBurst(
                partnerRig.group.position.x,
                0.72,
                pz,
                safeSetup.isSoftwareGl ? 2 : 5,
                fxColor,
                1.3
              );
              if (state.combo >= 4 && state.combo % 3 === 0) {
                spawnFloatHeart(0, 1.32, 0.42, state.combo >= 20 ? '#F43F5E' : '#FB7185', 1.05);
              }
            }
          }
        }
      }

      // Stage lighting & fever tint
      const ringTint =
        phase === 'result'
          ? '#FDE047'
          : state.combo >= 50
          ? '#F472B6'
          : state.combo >= 20
          ? '#FACC15'
          : state.combo >= 10
          ? '#38BDF8'
          : state.accentColor;
      rimLight.color.set(ringTint);
      footRingMat.color.set(ringTint);
      footRingMat.opacity =
        phase === 'playing' || phase === 'result'
          ? Math.min(0.92, (0.38 + beatPulse * 0.34) * feverBoost)
          : 0.28 + beatPulse * 0.14;
      const footScale = 0.96 + beatPulse * 0.12 * feverBoost;
      playerFootRing.scale.setScalar(footScale);
      if (partnerFootRing) partnerFootRing.scale.setScalar(footScale);

      podiumRim.material.emissiveIntensity = (0.45 + beatPulse * 0.4) * feverBoost;

      // Sweeping Audition spotlights
      for (const b of beams) {
        const sweepSpeed = phase === 'playing' ? 1.15 * feverBoost : 0.45;
        b.mesh.rotation.z = b.side * (0.24 + Math.sin(tSec * sweepSpeed + b.side) * 0.26);
        b.mesh.rotation.x = Math.cos(tSec * sweepSpeed * 0.7) * 0.1;
        const baseOp = stageTheme === 'neon-city' ? 0.16 : 0.085;
        b.mat.opacity =
          phase === 'playing'
            ? baseOp * (state.combo >= 10 ? 1.85 : 1.15) + beatPulse * 0.04
            : phase === 'result'
            ? baseOp * 2.1
            : baseOp * 0.7;
        b.mat.color.set(
          phase === 'result'
            ? b.side < 0
              ? '#FDE047'
              : '#F472B6'
            : state.combo >= 50
            ? b.side < 0
              ? '#F472B6'
              : '#FDE047'
            : b.side < 0
            ? '#38BDF8'
            : state.accentColor
        );
      }

      if (mirrorBall) {
        mirrorBall.rotation.y = tSec * (0.8 * feverBoost);
      }

      for (let i = 0; i < eqBars.length; i++) {
        const b = eqBars[i];
        const amp =
          phase === 'playing'
            ? 0.35 + 1.15 * Math.abs(Math.sin(beatPhase * 0.5 + b.phase)) * feverBoost
            : phase === 'result'
            ? 0.65 + 0.75 * Math.abs(Math.sin(tSec * 4.2 + b.phase))
            : 0.22 + 0.18 * Math.abs(Math.sin(tSec * 1.8 + b.phase));
        const clampedH = Math.min(2.05, amp);
        b.mesh.scale.y = clampedH;
        b.mesh.position.y = 0.25 + clampedH * 0.5;
      }

      for (let i = 0; i < tileMats.length; i++) {
        const m = tileMats[i];
        const wave = 0.5 + 0.5 * Math.sin(beatPhase * 0.5 + i * 0.45);
        m.emissiveIntensity =
          phase === 'playing'
            ? (0.1 + wave * 0.34) * feverBoost
            : phase === 'result'
            ? 0.22 + wave * 0.28
            : 0.08 + wave * 0.08;
      }

      playerRig.setBlinking(tSec % 3.6 > 3.45);
      partnerRig?.setBlinking((tSec + 1.1) % 3.8 > 3.65);

      // Select choreography (Strictly synchronized for Duo mode!)
      let activeChoreo: DanceChoreoStyle = 'idle';
      let partnerChoreo: DanceChoreoStyle = 'idle';
      let mirrorSoloForPartner = false;

      const barIdxNow = Math.floor(beatFloat / 4);
      if (phase === 'playing' && barIdxNow !== lastBarIdx) {
        lastBarIdx = barIdxNow;
        if (boostBarsLeft > 0) {
          boostBarsLeft -= 1;
          if (boostBarsLeft === 0) activeBoostChoreo = null;
        }
        if (state.queuedBoost) {
          activeBoostChoreo = state.queuedBoost;
          boostBarsLeft = 2;
          state.queuedBoost = null;
        }
      }

      if (phase === 'countdown') {
        activeChoreo = 'countdown-ready';
        partnerChoreo = 'countdown-ready';
      } else if (phase === 'result') {
        activeChoreo = partnerRig ? 'victory-couple' : 'victory-solo';
        partnerChoreo = 'victory-couple';
      } else if (phase === 'playing' || phase === 'paused') {
        if (state.isBreak) {
          activeChoreo = 'break-relax';
          partnerChoreo = 'break-relax';
        } else {
          // Repeat each 4-count routine twice (8 counts) so dancers glide through full readable phrases
          const phraseIndex = Math.floor(beatFloat / 8);
          const soloPool = getSoloPool(state.songStyle);
          const duoPool = isBallad ? DUO_BALLAD_POOL : DUO_SYNC_POOL;

          if (activeBoostChoreo && phase === 'playing') {
            activeChoreo = activeBoostChoreo;
            partnerChoreo = activeBoostChoreo;
          } else if (partnerRig) {
            if (phraseIndex % 2 === 0) {
              // Paired interactive couple choreography (sync wave, shoot hearts, high-five, give flower, lover pose...)
              activeChoreo = duoPool[Math.floor(phraseIndex / 2) % duoPool.length];
              partnerChoreo = activeChoreo;
            } else {
              // Exact lockstep unison (or symmetric mirror every 4th phrase) on the same move & beat!
              const soloIdx = Math.floor(phraseIndex / 2) % soloPool.length;
              activeChoreo = soloPool[soloIdx];
              partnerChoreo = activeChoreo;
              mirrorSoloForPartner = phraseIndex % 4 === 3;
            }
          } else {
            activeChoreo = soloPool[phraseIndex % soloPool.length];
          }

          if (phase === 'playing' && now < state.stumbleUntil) {
            activeChoreo = 'stumble';
          }
        }
      }

      // Couple interactive VFX & Flower Bouquet prop visibility
      const beatInBar = Math.floor(beatFloat) % 4;
      const duoBeatKey = `${barIdxNow}-${beatInBar}-${partnerChoreo}`;
      if (phase === 'playing' && partnerRig && duoBeatKey !== lastDuoBeatKey) {
        lastDuoBeatKey = duoBeatKey;
        if (partnerChoreo === 'duo-shoot-hearts') {
          if (beatInBar === 1) {
            spawnArcHeart(-0.36, 0.36, '#F43F5E');
          } else if (beatInBar === 2) {
            spawnArcHeart(0.36, -0.36, '#EC4899');
          } else if (beatInBar === 3) {
            spawnFloatHeart(0, 1.4, 0.45, '#FB7185', 1.25);
          }
        } else if (partnerChoreo === 'duo-give-flower') {
          if (beatInBar === 1 || beatInBar === 2) {
            spawnFloatHeart(0, 1.18, 0.48, '#F472B6', 1.15);
            spawnSparkBurst(0.18, 0.96, 0.42, 4, '#FDE047', 1.0);
          }
        } else if (partnerChoreo === 'duo-cheer-yeah' || partnerChoreo === 'duo-highfive') {
          if (beatInBar === 1 || (partnerChoreo === 'duo-cheer-yeah' && beatInBar === 3)) {
            spawnSparkBurst(0, 1.38, 0.42, 6, '#FDE047', 1.35);
          }
        } else if (partnerChoreo === 'duo-shared-heart' || partnerChoreo === 'duo-lover-pose') {
          if (beatInBar === 1 || beatInBar === 2) {
            spawnFloatHeart(0, 1.5, 0.45, '#F43F5E', 1.35);
            spawnFloatHeart(-0.26, 1.3, 0.4, '#FB7185', 0.95);
            spawnFloatHeart(0.26, 1.3, 0.4, '#F472B6', 0.95);
          }
        }
      }

      if (playerBouquet && partnerBouquet) {
        const givingFlower = phase === 'playing' && partnerChoreo === 'duo-give-flower';
        playerBouquet.visible = givingFlower && (beatInBar === 0 || beatInBar === 1);
        partnerBouquet.visible = givingFlower && (beatInBar === 2 || beatInBar === 3);
      }

      // Gentle ambient aura sparkles at high combo (Audition Fever!)
      if (phase === 'playing' && state.combo >= 10 && !safeSetup.isSoftwareGl) {
        auraTimer += dt;
        const interval = state.combo >= 50 ? 0.14 : state.combo >= 20 ? 0.24 : 0.36;
        if (auraTimer >= interval) {
          auraTimer = 0;
          const auraColor = state.combo >= 50 ? '#F472B6' : state.combo >= 20 ? '#FDE047' : '#7DD3FC';
          spawnSparkBurst(playerRig.group.position.x, 0.25, 0.35, 1, auraColor, 0.65);
          if (partnerRig) {
            spawnSparkBurst(partnerRig.group.position.x, 0.25, 0.35, 1, auraColor, 0.65);
          }
        }
      }

      // Continuous celebratory hearts & sparkles on the result screen!
      if (phase === 'result') {
        resultFxTimer += dt;
        if (resultFxTimer >= 0.32) {
          resultFxTimer = 0;
          if (partnerRig) {
            spawnFloatHeart(0, 1.44, 0.48, Math.random() < 0.5 ? '#F43F5E' : '#F472B6', 1.2);
          }
          spawnSparkBurst(
            (Math.random() - 0.5) * 1.4,
            0.85 + Math.random() * 0.6,
            0.4,
            safeSetup.isSoftwareGl ? 2 : 4,
            Math.random() < 0.5 ? '#FDE047' : '#38BDF8',
            1.25
          );
        }
      }

      // Smooth 360° spin offset during 'spin-star' move (counts 1.0..2.8)
      const computeSpinYaw = (c: DanceChoreoStyle, dir: number): number => {
        if (c !== 'spin-star') return 0;
        const barFrac = beatFloat - Math.floor(beatFloat / 4) * 4;
        if (barFrac >= 1.0 && barFrac <= 2.8) {
          const p = (barFrac - 1.0) / 1.8;
          return easeInOutSine(p) * Math.PI * 2 * dir;
        }
        return 0;
      };

      // Silky 0.52s cross-fade whenever transitioning between choreography styles
      const unisonMode = Boolean(partnerRig) && !mirrorSoloForPartner;
      const crossFadeDur = 0.52;
      if (activeChoreo !== currPlayerChoreo || unisonMode !== currPlayerUnison) {
        prevPlayerChoreo = currPlayerChoreo;
        prevPlayerUnison = currPlayerUnison;
        currPlayerChoreo = activeChoreo;
        currPlayerUnison = unisonMode;
        playerBlend = 0;
      }
      if (partnerChoreo !== currPartnerChoreo || unisonMode !== currPartnerUnison) {
        prevPartnerChoreo = currPartnerChoreo;
        prevPartnerUnison = currPartnerUnison;
        currPartnerChoreo = partnerChoreo;
        currPartnerUnison = unisonMode;
        partnerBlend = 0;
      }
      if (phase !== 'paused') {
        playerBlend = Math.min(1, playerBlend + dt / crossFadeDur);
        partnerBlend = Math.min(1, partnerBlend + dt / crossFadeDur);
      }

      // Frame-rate-independent damping for buttery-smooth motion at any refresh rate
      const dampSpeed = isBallad ? 4.8 : 7.6;
      const dampAlpha =
        phase === 'paused'
          ? 0.02
          : THREE.MathUtils.clamp(1 - Math.exp(-dampSpeed * dt), 0.04, 0.48);

      const nextPlayerPose = evalChoreoPose(
        currPlayerChoreo,
        beatFloat,
        tSec,
        'player',
        currPlayerUnison,
        isBallad
      );
      const playerPose =
        playerBlend < 1
          ? lerpPose(
              evalChoreoPose(prevPlayerChoreo, beatFloat, tSec, 'player', prevPlayerUnison, isBallad),
              nextPlayerPose,
              easeInOutSine(playerBlend)
            )
          : nextPlayerPose;
      applySmoothPose(playerRig, playerPose, dampAlpha, beatPhase, computeSpinYaw(currPlayerChoreo, 1));

      if (partnerRig && partnerShadow && partnerFootRing) {
        const nextPartnerPose = evalChoreoPose(
          currPartnerChoreo,
          beatFloat,
          tSec,
          'partner',
          currPartnerUnison,
          isBallad
        );
        const partnerPose =
          partnerBlend < 1
            ? lerpPose(
                evalChoreoPose(prevPartnerChoreo, beatFloat, tSec, 'partner', prevPartnerUnison, isBallad),
                nextPartnerPose,
                easeInOutSine(partnerBlend)
              )
            : nextPartnerPose;
        const spinDir = currPartnerUnison ? 1 : -1;
        applySmoothPose(
          partnerRig,
          partnerPose,
          dampAlpha,
          beatPhase,
          computeSpinYaw(currPartnerChoreo, spinDir)
        );

        // Runtime anti-overlap spacing guard: keeps wide chibi heads & hair cleanly separated even during inward leans
        const inwardTilt =
          Math.max(0, -playerRig.hipPivot.rotation.z) +
          Math.max(0, partnerRig.hipPivot.rotation.z) +
          Math.max(0, -playerRig.headPivot.rotation.z) * 0.42 +
          Math.max(0, partnerRig.headPivot.rotation.z) * 0.42;
        const minSep = 0.8 + Math.min(0.2, inwardTilt * 0.55);
        const pRawX = playerRig.group.position.x + playerRig.hipPivot.position.x;
        const ptRawX = partnerRig.group.position.x + partnerRig.hipPivot.position.x;
        const dist = ptRawX - pRawX;
        if (dist < minSep) {
          const push = (minSep - dist) * 0.5;
          playerRig.hipPivot.position.x -= push;
          partnerRig.hipPivot.position.x += push;
        }

        const ptWorldX = partnerRig.group.position.x + partnerRig.hipPivot.position.x;
        const ptWorldZ = partnerRig.group.position.z + partnerRig.hipPivot.position.z;
        partnerShadow.position.set(ptWorldX, 0.17, ptWorldZ);
        partnerFootRing.position.set(ptWorldX, 0.176, ptWorldZ);
      }

      const pWorldX = playerRig.group.position.x + playerRig.hipPivot.position.x;
      const pWorldZ = playerRig.group.position.z + playerRig.hipPivot.position.z;
      playerShadow.position.set(pWorldX, 0.17, pWorldZ);
      playerFootRing.position.set(pWorldX, 0.176, pWorldZ);

      // Advance pooled shockwaves, hearts, and sparkles
      for (const s of shockwaves) {
        if (!s.mesh.visible) continue;
        s.age += dt;
        const p = s.age / s.maxAge;
        if (p >= 1) {
          s.mesh.visible = false;
        } else {
          const ease = 1 - Math.pow(1 - p, 2);
          s.mesh.scale.setScalar(1 + ease * (s.maxScale - 1));
          s.mat.opacity = (1 - p) * 0.85;
        }
      }

      for (const h of heartPool) {
        if (!h.active) continue;
        h.age += dt;
        const p = h.age / h.maxAge;
        if (p >= 1) {
          h.active = false;
          h.mesh.visible = false;
        } else if (h.mode === 'arc') {
          const x = THREE.MathUtils.lerp(h.sx, h.ex, p);
          const y = THREE.MathUtils.lerp(h.sy, h.ey, p) + Math.sin(p * Math.PI) * h.arcH;
          const z = THREE.MathUtils.lerp(h.sz, h.ez, p);
          h.mesh.position.set(x, y, z);
          h.mesh.rotation.y = p * Math.PI * 2;
          h.mesh.scale.setScalar(h.baseScale * (0.75 + Math.sin(p * Math.PI) * 0.5));
          h.mat.opacity = p > 0.8 ? (1 - p) * 5 : 1;
        } else {
          h.mesh.position.set(
            h.sx + h.vx * h.age + Math.sin(h.age * 5.2) * 0.05,
            h.sy + h.vy * h.age,
            h.sz
          );
          h.mesh.rotation.y += dt * 2.2;
          const pop = p < 0.2 ? 0.4 + (p / 0.2) * 0.7 : 1.1 - p * 0.25;
          h.mesh.scale.setScalar(h.baseScale * pop);
          h.mat.opacity = p > 0.65 ? (1 - p) / 0.35 : 0.95;
        }
      }

      for (const sp of sparkPool) {
        if (!sp.active) continue;
        sp.age += dt;
        const p = sp.age / sp.maxAge;
        if (p >= 1) {
          sp.active = false;
          sp.mesh.visible = false;
        } else {
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.z += sp.vz * dt;
          sp.vy -= 1.2 * dt;
          sp.mesh.position.set(sp.x, sp.y, sp.z);
          sp.mesh.rotation.x += dt * 5;
          sp.mesh.rotation.y += dt * 6;
          sp.mesh.scale.setScalar(sp.scale * (1 - p * 0.6));
          sp.mat.opacity = 1 - p;
        }
      }

      const camSway =
        phase === 'playing'
          ? Math.sin(tSec * 0.42) * 0.28
          : phase === 'result'
          ? Math.sin(tSec * 0.5) * 0.14
          : Math.sin(tSec * 0.25) * 0.16;
      const isRomanticDuo =
        hasPartner &&
        (partnerChoreo === 'duo-lover-pose' ||
          partnerChoreo === 'duo-shared-heart' ||
          partnerChoreo === 'duo-give-flower');
      const camZoom = hasPartner
        ? phase === 'result'
          ? 4.55
          : phase === 'playing' && isRomanticDuo
          ? 4.78
          : phase === 'playing' && state.combo >= 20
          ? 4.9
          : phase === 'countdown'
          ? 5.0
          : 5.18
        : phase === 'result'
        ? 4.05
        : phase === 'playing' && state.combo >= 20
        ? 4.38
        : phase === 'countdown'
        ? 4.55
        : 4.7;
      const camLerp = THREE.MathUtils.clamp(1 - Math.exp(-3.2 * dt), 0.02, 0.25);
      camera.position.x += (camSway - camera.position.x) * camLerp;
      camera.position.z += (camZoom - camera.position.z) * camLerp;
      camera.lookAt(0, phase === 'result' ? 0.92 : 0.85, 0.22);

      renderer.render(scene, camera);

      if (safeSetup.isSoftwareGl) {
        frameId = safeSetup.afterDraw(animate);
      } else {
        frameId = window.requestAnimationFrame(animate);
      }
    };

    animate();

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      canvas.removeEventListener('webglcontextrestored', onContextRestored);
      playerRig.dispose();
      partnerRig?.dispose();
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [sceneKey, stageTheme]);

  return (
    <div
      ref={containerRef}
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className="dance-touch-lock dance-playfield-lock relative h-full w-full select-none touch-none overflow-hidden"
    >
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#1E3A5F]/95 p-6 text-center text-sm font-bold text-white">
          Đang khôi phục sân khấu 3D...
        </div>
      )}
    </div>
  );
}
