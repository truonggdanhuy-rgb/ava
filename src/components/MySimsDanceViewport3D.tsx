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
  | 'tiktok-point'
  | 'shuffle-step'
  | 'kpop-crown'
  | 'dab-hit'
  | 'arm-wave'
  | 'hiphop-freeze'
  | 'disco-fever'
  | 'crisscross-hop'
  | 'idol-heart'
  | 'ballad-embrace'
  | 'moon-slide'
  | 'party-cheer';

export type DuoChoreoStyle =
  | 'duo-mua-sap'
  | 'duo-chan-sao'
  | 'duo-highfive'
  | 'duo-shared-heart'
  | 'duo-back2back'
  | 'duo-shoulder-bump'
  | 'duo-spotlight'
  | 'duo-idol-duo';

export type DanceChoreoStyle =
  | 'idle'
  | 'break-relax'
  | 'stumble'
  | SoloChoreoStyle
  | DuoChoreoStyle;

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
  lArmOutZ: number; // positive = outward (-X for left arm); negative only safe when armRx <= -0.65
  rArmRx: number;
  rArmRy: number;
  rArmOutZ: number; // positive = outward (+X for right arm); negative only safe when armRx <= -0.65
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

function easeOutSnappy(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return 1 - Math.pow(1 - c, 2.6);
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

// 12 Crisp, Trendy Solo/Group Keyframed Phrases (4 beats per cycle, snappy pose-hit + hold)
const SOLO_KEYFRAMES: Record<SoloChoreoStyle, RigPoseTarget[]> = {
  'tiktok-point': [
    // Beat 1: Point forward-left + tilt head + step out
    P({
      hipX: -0.10,
      hipY: 0.04,
      hipRy: -0.25,
      headRz: 0.14,
      lArmRx: -1.45,
      lArmOutZ: 0.38,
      rArmRx: -0.82,
      rArmOutZ: -0.18,
      lLegRx: -0.22,
      lLegOutZ: 0.18,
    }),
    // Beat 2: Snap double finger-up pose + bounce
    P({
      hipX: 0,
      hipY: 0.0,
      hipRx: 0.06,
      headRx: -0.08,
      lArmRx: -1.55,
      lArmOutZ: 1.45,
      rArmRx: -1.55,
      rArmOutZ: 1.45,
      lLegOutZ: 0.12,
      rLegOutZ: 0.12,
    }),
    // Beat 3: Point forward-right + cool head tilt
    P({
      hipX: 0.10,
      hipY: 0.04,
      hipRy: 0.25,
      headRz: -0.14,
      rArmRx: -1.45,
      rArmOutZ: 0.38,
      lArmRx: -0.82,
      lArmOutZ: -0.18,
      rLegRx: -0.22,
      rLegOutZ: 0.18,
    }),
    // Beat 4: Crisp chest pop freeze
    P({
      hipY: 0.07,
      hipRx: -0.08,
      headRy: 0.18,
      lArmRx: -1.05,
      lArmOutZ: -0.28,
      rArmRx: -1.05,
      rArmOutZ: -0.28,
    }),
  ],

  'shuffle-step': [
    // Running Man crisp 4-beat footwork
    P({
      hipX: -0.06,
      hipY: 0.07,
      hipRy: 0.18,
      lArmRx: -1.0,
      lArmOutZ: 0.34,
      rArmRx: 0.38,
      rArmOutZ: 0.32,
      lLegRx: -0.58,
      rLegRx: 0.44,
    }),
    P({
      hipY: 0.0,
      hipRy: 0.06,
      lArmRx: -0.35,
      lArmOutZ: 0.42,
      rArmRx: -0.35,
      rArmOutZ: 0.42,
      lLegRx: 0.08,
      rLegRx: -0.08,
    }),
    P({
      hipX: 0.06,
      hipY: 0.07,
      hipRy: -0.18,
      rArmRx: -1.0,
      rArmOutZ: 0.34,
      lArmRx: 0.38,
      lArmOutZ: 0.32,
      rLegRx: -0.58,
      lLegRx: 0.44,
    }),
    P({
      hipY: 0.02,
      hipRy: -0.06,
      lArmRx: -0.42,
      lArmOutZ: 0.65,
      rArmRx: -0.42,
      rArmOutZ: 0.65,
      lLegOutZ: 0.18,
      rLegOutZ: 0.18,
    }),
  ],

  'kpop-crown': [
    // Hands frame face like K-Pop crown -> hip snap -> V salute
    P({
      hipY: 0.03,
      hipRz: -0.07,
      headRz: 0.12,
      lArmRx: -1.05,
      lArmOutZ: 2.38,
      rArmRx: -1.05,
      rArmOutZ: 2.38,
      lLegOutZ: 0.14,
    }),
    P({
      hipX: 0.12,
      hipY: 0.01,
      hipRy: 0.24,
      headRz: -0.10,
      lArmRx: -0.85,
      lArmOutZ: 0.72,
      rArmRx: -1.2,
      rArmOutZ: 2.1,
      rLegRx: -0.26,
    }),
    P({
      hipX: -0.12,
      hipY: 0.04,
      hipRy: -0.24,
      headRz: 0.10,
      rArmRx: -0.85,
      rArmOutZ: 0.72,
      lArmRx: -1.2,
      lArmOutZ: 2.1,
      lLegRx: -0.26,
    }),
    P({
      hipY: 0.08,
      hipRx: -0.05,
      headRx: -0.06,
      lArmRx: -0.55,
      lArmOutZ: 2.25,
      rArmRx: -0.55,
      rArmOutZ: 2.25,
      lLegOutZ: 0.16,
      rLegOutZ: 0.16,
    }),
  ],

  'dab-hit': [
    // Crisp Dab Left!
    P({
      hipX: -0.08,
      hipY: 0.03,
      hipRy: 0.35,
      headRx: 0.28,
      headRy: -0.35,
      lArmRx: -0.75,
      lArmOutZ: 1.95,
      rArmRx: -1.35,
      rArmOutZ: -0.32,
      lLegOutZ: 0.16,
      rLegRx: 0.22,
    }),
    // Snap center bounce
    P({
      hipY: 0.0,
      lArmRx: -0.75,
      lArmOutZ: 0.52,
      rArmRx: -0.75,
      rArmOutZ: 0.52,
    }),
    // Crisp Dab Right!
    P({
      hipX: 0.08,
      hipY: 0.03,
      hipRy: -0.35,
      headRx: 0.28,
      headRy: 0.35,
      rArmRx: -0.75,
      rArmOutZ: 1.95,
      lArmRx: -1.35,
      lArmOutZ: -0.32,
      rLegOutZ: 0.16,
      lLegRx: 0.22,
    }),
    // Power stance hit
    P({
      hipY: 0.06,
      hipRx: 0.06,
      lArmRx: -0.45,
      lArmOutZ: 1.25,
      rArmRx: -0.45,
      rArmOutZ: 1.25,
      lLegOutZ: 0.2,
      rLegOutZ: 0.2,
    }),
  ],

  'arm-wave': [
    // Flowing asymmetric wave across shoulders
    P({
      hipX: -0.09,
      hipRz: -0.08,
      lArmRx: -0.35,
      lArmOutZ: 1.55,
      rArmRx: -0.30,
      rArmOutZ: 0.42,
      lLegOutZ: 0.14,
    }),
    P({
      hipX: -0.03,
      hipY: 0.05,
      hipRz: -0.03,
      headRx: -0.1,
      lArmRx: -0.5,
      lArmOutZ: 2.1,
      rArmRx: -0.5,
      rArmOutZ: 1.2,
    }),
    P({
      hipX: 0.09,
      hipRz: 0.08,
      lArmRx: -0.30,
      lArmOutZ: 0.42,
      rArmRx: -0.35,
      rArmOutZ: 1.55,
      rLegOutZ: 0.14,
    }),
    P({
      hipX: 0.03,
      hipY: 0.04,
      hipRz: 0.03,
      headRx: 0.08,
      lArmRx: -0.5,
      lArmOutZ: 1.2,
      rArmRx: -0.5,
      rArmOutZ: 2.1,
    }),
  ],

  'hiphop-freeze': [
    // Groove low -> Cross-Arm Freeze -> Pop!
    P({
      hipY: -0.02,
      hipRx: 0.14,
      hipRy: -0.22,
      headRx: 0.12,
      lArmRx: -1.1,
      lArmOutZ: 0.45,
      rArmRx: -0.7,
      rArmOutZ: 0.4,
      lLegRx: -0.28,
      rLegRx: 0.24,
    }),
    // Sharp Cross-Arm Cool Freeze (arms angled safely forward -1.18!)
    P({
      hipY: 0.03,
      hipRx: 0.04,
      hipRy: 0.18,
      headRy: -0.18,
      headRz: 0.1,
      lArmRx: -1.2,
      lArmOutZ: -0.35,
      rArmRx: -1.2,
      rArmOutZ: -0.35,
      lLegOutZ: 0.16,
      rLegOutZ: 0.16,
    }),
    // Hold freeze with head nod
    P({
      hipY: 0.03,
      hipRx: 0.04,
      hipRy: 0.18,
      headRx: 0.16,
      headRy: -0.18,
      lArmRx: -1.2,
      lArmOutZ: -0.35,
      rArmRx: -1.2,
      rArmOutZ: -0.35,
      lLegOutZ: 0.16,
      rLegOutZ: 0.16,
    }),
    // Pop burst outward!
    P({
      hipY: 0.11,
      hipRx: -0.08,
      lArmRx: -0.45,
      lArmOutZ: 1.85,
      rArmRx: -0.45,
      rArmOutZ: 1.85,
      lLegOutZ: 0.24,
      rLegOutZ: 0.24,
    }),
  ],

  'disco-fever': [
    // Diagonal Sky Point Right-Up / Left-Hip
    P({
      hipX: 0.09,
      hipY: 0.05,
      hipRy: -0.24,
      headRz: -0.1,
      rArmRx: -0.55,
      rArmOutZ: 2.38,
      lArmRx: -0.45,
      lArmOutZ: 0.52,
      lLegRx: 0.18,
      rLegOutZ: 0.16,
    }),
    // Diagonal Down-Hip Groove
    P({
      hipX: -0.07,
      hipY: 0.0,
      hipRx: 0.1,
      hipRy: 0.15,
      rArmRx: -1.25,
      rArmOutZ: 0.35,
      lArmRx: -0.25,
      lArmOutZ: 0.85,
      lLegOutZ: 0.15,
    }),
    // Diagonal Sky Point Left-Up / Right-Hip
    P({
      hipX: -0.09,
      hipY: 0.05,
      hipRy: 0.24,
      headRz: 0.1,
      lArmRx: -0.55,
      lArmOutZ: 2.38,
      rArmRx: -0.45,
      rArmOutZ: 0.52,
      rLegRx: 0.18,
      lLegOutZ: 0.16,
    }),
    // Funky clap
    P({
      hipY: 0.04,
      lArmRx: -1.35,
      lArmOutZ: -0.22,
      rArmRx: -1.35,
      rArmOutZ: -0.22,
    }),
  ],

  'crisscross-hop': [
    P({
      hipY: 0.14,
      lArmRx: -0.35,
      lArmOutZ: 1.75,
      rArmRx: -0.35,
      rArmOutZ: 1.75,
      lLegOutZ: 0.28,
      rLegOutZ: 0.28,
    }),
    P({
      hipY: 0.01,
      hipRy: 0.2,
      lArmRx: -1.25,
      lArmOutZ: -0.32,
      rArmRx: -1.25,
      rArmOutZ: -0.32,
      lLegRx: -0.3,
      rLegRx: 0.22,
    }),
    P({
      hipY: 0.14,
      lArmRx: -0.35,
      lArmOutZ: 1.75,
      rArmRx: -0.35,
      rArmOutZ: 1.75,
      lLegOutZ: 0.28,
      rLegOutZ: 0.28,
    }),
    P({
      hipY: 0.01,
      hipRy: -0.2,
      lArmRx: -1.25,
      lArmOutZ: -0.32,
      rArmRx: -1.25,
      rArmOutZ: -0.32,
      rLegRx: -0.3,
      lLegRx: 0.22,
    }),
  ],

  'idol-heart': [
    // Giant solo overhead heart -> side cute lean -> hop cheer
    P({
      hipY: 0.06,
      headRz: 0.1,
      lArmRx: -0.32,
      lArmOutZ: 2.68,
      rArmRx: -0.32,
      rArmOutZ: 2.68,
      lLegOutZ: 0.12,
      rLegOutZ: 0.12,
    }),
    P({
      hipX: 0.08,
      hipY: 0.02,
      hipRz: 0.08,
      headRz: 0.16,
      lArmRx: -0.32,
      lArmOutZ: 2.68,
      rArmRx: -0.32,
      rArmOutZ: 2.68,
      rLegRx: 0.34,
    }),
    P({
      hipX: -0.08,
      hipY: 0.02,
      hipRz: -0.08,
      headRz: -0.16,
      lArmRx: -0.32,
      lArmOutZ: 2.68,
      rArmRx: -0.32,
      rArmOutZ: 2.68,
      lLegRx: 0.34,
    }),
    P({
      hipY: 0.12,
      lArmRx: -0.45,
      lArmOutZ: 1.95,
      rArmRx: -0.45,
      rArmOutZ: 1.95,
      lLegOutZ: 0.22,
      rLegOutZ: 0.22,
    }),
  ],

  'ballad-embrace': [
    // Hand to chest -> sweeping reach -> graceful pivot -> open heart
    P({
      hipX: -0.06,
      hipY: 0.01,
      hipRy: 0.22,
      headRz: 0.1,
      lArmRx: -1.15,
      lArmOutZ: -0.22,
      rArmRx: -0.35,
      rArmOutZ: 0.72,
      lLegOutZ: 0.12,
    }),
    P({
      hipX: 0.06,
      hipY: 0.03,
      hipRy: -0.18,
      headRx: -0.08,
      lArmRx: -1.35,
      lArmOutZ: 0.65,
      rArmRx: -0.55,
      rArmOutZ: 1.15,
      rLegRx: 0.2,
    }),
    P({
      hipX: 0.08,
      hipY: 0.02,
      hipRy: -0.28,
      headRz: -0.12,
      rArmRx: -1.15,
      rArmOutZ: -0.22,
      lArmRx: -0.35,
      lArmOutZ: 0.72,
      rLegOutZ: 0.12,
    }),
    P({
      hipY: 0.04,
      headRx: -0.06,
      lArmRx: -0.65,
      lArmOutZ: 1.45,
      rArmRx: -0.65,
      rArmOutZ: 1.45,
    }),
  ],

  'moon-slide': [
    // Smooth sideways glide steps + cool lean
    P({
      hipX: -0.22,
      hipY: 0.02,
      hipRy: 0.32,
      hipRz: -0.07,
      headRy: -0.26,
      lArmRx: -0.45,
      lArmOutZ: 0.88,
      rArmRx: -1.15,
      rArmOutZ: 0.34,
      lLegRx: 0.26,
      rLegRx: -0.22,
    }),
    P({
      hipX: -0.06,
      hipY: 0.06,
      hipRy: 0.1,
      headRx: 0.12,
      lArmRx: -0.9,
      lArmOutZ: 0.45,
      rArmRx: -0.9,
      rArmOutZ: 0.45,
    }),
    P({
      hipX: 0.22,
      hipY: 0.02,
      hipRy: -0.32,
      hipRz: 0.07,
      headRy: 0.26,
      rArmRx: -0.45,
      rArmOutZ: 0.88,
      lArmRx: -1.15,
      lArmOutZ: 0.34,
      rLegRx: 0.26,
      lLegRx: -0.22,
    }),
    P({
      hipX: 0.06,
      hipY: 0.06,
      hipRy: -0.1,
      headRx: -0.08,
      lArmRx: -0.45,
      lArmOutZ: 1.55,
      rArmRx: -0.45,
      rArmOutZ: 1.55,
    }),
  ],

  'party-cheer': [
    // High-energy festival pump
    P({
      hipY: 0.12,
      hipRy: -0.16,
      lArmRx: -0.45,
      lArmOutZ: 2.35,
      rArmRx: -0.4,
      rArmOutZ: 0.6,
      lLegRx: -0.35,
      rLegOutZ: 0.16,
    }),
    P({
      hipY: 0.01,
      hipRx: 0.08,
      lArmRx: -0.8,
      lArmOutZ: 0.65,
      rArmRx: -0.8,
      rArmOutZ: 0.65,
    }),
    P({
      hipY: 0.12,
      hipRy: 0.16,
      rArmRx: -0.45,
      rArmOutZ: 2.35,
      lArmRx: -0.4,
      lArmOutZ: 0.6,
      rLegRx: -0.35,
      lLegOutZ: 0.16,
    }),
    P({
      hipY: 0.15,
      lArmRx: -0.4,
      lArmOutZ: 2.4,
      rArmRx: -0.4,
      rArmOutZ: 2.4,
      lLegOutZ: 0.22,
      rLegOutZ: 0.22,
    }),
  ],
};

// 8 Real Interactive Duo Choreographies (Player is at X=-0.46, Partner at X=+0.46)
// Tight synchronized movement on beat, diverging ONLY during Freestyle bars!
const DUO_KEYFRAMES: Record<
  DuoChoreoStyle,
  { player: RigPoseTarget[]; partner: RigPoseTarget[] }
> = {
  // Múa Sạp: Rhythmic synchronized bamboo-dance clap -> inward hop -> other-side clap -> jump out!
  'duo-mua-sap': {
    player: [
      // Beat 1: Side step & crisp clap together
      P({
        hipX: -0.06,
        hipY: 0.01,
        hipRx: 0.06,
        lArmRx: -1.15,
        lArmOutZ: -0.32,
        rArmRx: -1.15,
        rArmOutZ: -0.32,
        lLegOutZ: 0.16,
      }),
      // Beat 2: Quick hop inward over bamboo poles with arms gracefully raised in unison
      P({
        hipX: 0.13,
        hipY: 0.13,
        hipRz: -0.05,
        lArmRx: -0.35,
        lArmOutZ: 1.72,
        rArmRx: -0.35,
        rArmOutZ: 1.72,
        lLegRx: -0.45,
        rLegRx: -0.45,
      }),
      // Beat 3: Step opposite side & crisp clap in unison
      P({
        hipX: -0.06,
        hipY: 0.01,
        hipRx: 0.06,
        lArmRx: -1.15,
        lArmOutZ: -0.32,
        rArmRx: -1.15,
        rArmOutZ: -0.32,
        rLegOutZ: 0.16,
      }),
      // Beat 4: Leap out over bamboo poles with cheerful synchronized open arms!
      P({
        hipX: -0.14,
        hipY: 0.14,
        hipRz: 0.05,
        lArmRx: -0.4,
        lArmOutZ: 2.05,
        rArmRx: -0.4,
        rArmOutZ: 2.05,
        lLegRx: -0.38,
        rLegRx: -0.38,
      }),
    ],
    partner: [
      // Beat 1: Exact mirrored/unison clap step
      P({
        hipX: 0.06,
        hipY: 0.01,
        hipRx: 0.06,
        lArmRx: -1.15,
        lArmOutZ: -0.32,
        rArmRx: -1.15,
        rArmOutZ: -0.32,
        rLegOutZ: 0.16,
      }),
      // Beat 2: Simultaneous hop inward over bamboo poles!
      P({
        hipX: -0.13,
        hipY: 0.13,
        hipRz: 0.05,
        lArmRx: -0.35,
        lArmOutZ: 1.72,
        rArmRx: -0.35,
        rArmOutZ: 1.72,
        lLegRx: -0.45,
        rLegRx: -0.45,
      }),
      // Beat 3: Unison clap step
      P({
        hipX: 0.06,
        hipY: 0.01,
        hipRx: 0.06,
        lArmRx: -1.15,
        lArmOutZ: -0.32,
        rArmRx: -1.15,
        rArmOutZ: -0.32,
        lLegOutZ: 0.16,
      }),
      // Beat 4: Simultaneous leap out!
      P({
        hipX: 0.14,
        hipY: 0.14,
        hipRz: -0.05,
        lArmRx: -0.4,
        lArmOutZ: 2.05,
        rArmRx: -0.4,
        rArmOutZ: 2.05,
        lLegRx: -0.38,
        rLegRx: -0.38,
      }),
    ],
  },

  // Nhảy Chân Sáo: Cheerful 100% locked-in skipping knee hops side-by-side!
  'duo-chan-sao': {
    player: [
      P({
        hipY: 0.14,
        hipRy: 0.08,
        headRz: -0.08,
        lLegRx: -0.74,
        rLegRx: 0.22,
        lArmRx: -0.35,
        lArmOutZ: 1.45,
        rArmRx: -0.95,
        rArmOutZ: 0.42,
      }),
      P({
        hipY: 0.01,
        lLegRx: 0.05,
        rLegRx: -0.05,
        lArmRx: -0.32,
        lArmOutZ: 0.45,
        rArmRx: -0.32,
        rArmOutZ: 0.45,
      }),
      P({
        hipY: 0.14,
        hipRy: -0.08,
        headRz: 0.08,
        rLegRx: -0.74,
        lLegRx: 0.22,
        rArmRx: -0.35,
        rArmOutZ: 1.45,
        lArmRx: -0.95,
        lArmOutZ: 0.42,
      }),
      P({
        hipY: 0.16,
        headRx: -0.06,
        lArmRx: -0.42,
        lArmOutZ: 2.15,
        rArmRx: -0.42,
        rArmOutZ: 2.15,
        lLegOutZ: 0.2,
        rLegOutZ: 0.2,
      }),
    ],
    partner: [
      P({
        hipY: 0.14,
        hipRy: 0.08,
        headRz: -0.08,
        lLegRx: -0.74,
        rLegRx: 0.22,
        lArmRx: -0.35,
        lArmOutZ: 1.45,
        rArmRx: -0.95,
        rArmOutZ: 0.42,
      }),
      P({
        hipY: 0.01,
        lLegRx: 0.05,
        rLegRx: -0.05,
        lArmRx: -0.32,
        lArmOutZ: 0.45,
        rArmRx: -0.32,
        rArmOutZ: 0.45,
      }),
      P({
        hipY: 0.14,
        hipRy: -0.08,
        headRz: 0.08,
        rLegRx: -0.74,
        lLegRx: 0.22,
        rArmRx: -0.35,
        rArmOutZ: 1.45,
        lArmRx: -0.95,
        lArmOutZ: 0.42,
      }),
      P({
        hipY: 0.16,
        headRx: -0.06,
        lArmRx: -0.42,
        lArmOutZ: 2.15,
        rArmRx: -0.42,
        rArmOutZ: 2.15,
        lLegOutZ: 0.2,
        rLegOutZ: 0.2,
      }),
    ],
  },

  // 1. High-Five Clap! Both step inward (+0.15 / -0.15), turn to face each other, wind up, then SLAP hands!
  'duo-highfive': {
    player: [
      // Beat 1: Step closer + turn right (+0.65) toward partner + wind up right arm
      P({
        hipX: 0.14,
        hipY: 0.02,
        hipRy: 0.68,
        headRy: -0.12,
        rArmRx: 0.22,
        rArmOutZ: 0.65,
        lArmRx: -0.25,
        lArmOutZ: 0.36,
        rLegRx: -0.18,
      }),
      // Beat 2: JUMP & HIGH-FIVE! Right arm reaches forward-up (+1.55 out, -1.35 rx) meeting partner's left hand!
      P({
        hipX: 0.19,
        hipY: 0.12,
        hipRy: 0.78,
        rArmRx: -1.15,
        rArmOutZ: 1.55,
        lArmRx: -0.2,
        lArmOutZ: 0.55,
        lLegOutZ: 0.14,
        rLegOutZ: 0.14,
      }),
      // Beat 3: Step back bounce cheering
      P({
        hipX: 0.05,
        hipY: 0.02,
        hipRy: 0.32,
        rArmRx: -0.5,
        rArmOutZ: 1.9,
        lArmRx: -0.4,
        lArmOutZ: 0.7,
      }),
      // Beat 4: Double-hand clap / second high-five!
      P({
        hipX: 0.19,
        hipY: 0.11,
        hipRy: 0.74,
        rArmRx: -1.15,
        rArmOutZ: 1.55,
        lArmRx: -1.1,
        lArmOutZ: 0.35,
      }),
    ],
    partner: [
      P({
        hipX: -0.14,
        hipY: 0.02,
        hipRy: -0.68,
        headRy: 0.12,
        lArmRx: 0.22,
        lArmOutZ: 0.65,
        rArmRx: -0.25,
        rArmOutZ: 0.36,
        lLegRx: -0.18,
      }),
      P({
        hipX: -0.19,
        hipY: 0.12,
        hipRy: -0.78,
        lArmRx: -1.15,
        lArmOutZ: 1.55,
        rArmRx: -0.2,
        rArmOutZ: 0.55,
        lLegOutZ: 0.14,
        rLegOutZ: 0.14,
      }),
      P({
        hipX: -0.05,
        hipY: 0.02,
        hipRy: -0.32,
        lArmRx: -0.5,
        lArmOutZ: 1.9,
        rArmRx: -0.4,
        rArmOutZ: 0.7,
      }),
      P({
        hipX: -0.19,
        hipY: 0.11,
        hipRy: -0.74,
        lArmRx: -1.15,
        lArmOutZ: 1.55,
        rArmRx: -1.1,
        rArmOutZ: 0.35,
      }),
    ],
  },

  // 2. Giant Shared Overhead Heart! Outer arms arch overhead inward, heads tilt affectionately together!
  'duo-shared-heart': {
    player: [
      // Move closer toward center, lean right, raise LEFT outer arm high overhead curving inward!
      P({
        hipX: 0.14,
        hipY: 0.02,
        hipRz: -0.06,
        headRz: -0.14,
        lArmRx: -0.25,
        lArmOutZ: 2.68,
        rArmRx: -0.95,
        rArmOutZ: 0.32,
        lLegOutZ: 0.24,
      }),
      // Beat 2: Little bounce together holding heart arch!
      P({
        hipX: 0.16,
        hipY: 0.07,
        hipRz: -0.08,
        headRz: -0.16,
        lArmRx: -0.25,
        lArmOutZ: 2.74,
        rArmRx: -1.05,
        rArmOutZ: 0.34,
        lLegRx: 0.32,
      }),
      // Beat 3: Sway gently in sync
      P({
        hipX: 0.14,
        hipY: 0.02,
        hipRz: -0.05,
        headRz: -0.12,
        lArmRx: -0.25,
        lArmOutZ: 2.66,
        rArmRx: -0.85,
        rArmOutZ: 0.38,
        lLegOutZ: 0.18,
      }),
      // Beat 4: Joyful jump keeping heart arch!
      P({
        hipX: 0.15,
        hipY: 0.12,
        headRz: -0.14,
        lArmRx: -0.25,
        lArmOutZ: 2.72,
        rArmRx: -0.5,
        rArmOutZ: 0.85,
        lLegOutZ: 0.26,
      }),
    ],
    partner: [
      P({
        hipX: -0.14,
        hipY: 0.02,
        hipRz: 0.06,
        headRz: 0.14,
        rArmRx: -0.25,
        rArmOutZ: 2.68,
        lArmRx: -0.95,
        lArmOutZ: 0.32,
        rLegOutZ: 0.24,
      }),
      P({
        hipX: -0.16,
        hipY: 0.07,
        hipRz: 0.08,
        headRz: 0.16,
        rArmRx: -0.25,
        rArmOutZ: 2.74,
        lArmRx: -1.05,
        lArmOutZ: 0.34,
        rLegRx: 0.32,
      }),
      P({
        hipX: -0.14,
        hipY: 0.02,
        hipRz: 0.05,
        headRz: 0.12,
        rArmRx: -0.25,
        rArmOutZ: 2.66,
        lArmRx: -0.85,
        lArmOutZ: 0.38,
        rLegOutZ: 0.18,
      }),
      P({
        hipX: -0.15,
        hipY: 0.12,
        headRz: 0.14,
        rArmRx: -0.25,
        rArmOutZ: 2.72,
        lArmRx: -0.5,
        lArmOutZ: 0.85,
        rLegOutZ: 0.26,
      }),
    ],
  },

  // 3. Back-to-Back Cool Pose! Both stand close back-to-back & look stylishly toward camera
  'duo-back2back': {
    player: [
      P({
        hipX: 0.18,
        hipY: 0.02,
        hipRy: -Math.PI * 0.45,
        headRy: 0.62,
        headRz: 0.06,
        lArmRx: -1.15,
        lArmOutZ: -0.32,
        rArmRx: -1.15,
        rArmOutZ: -0.32,
        lLegOutZ: 0.16,
        rLegOutZ: 0.16,
      }),
      P({
        hipX: 0.18,
        hipY: 0.05,
        hipRy: -Math.PI * 0.45,
        headRy: 0.62,
        headRx: -0.1,
        lArmRx: -1.45,
        lArmOutZ: 0.52,
        rArmRx: -1.1,
        rArmOutZ: -0.25,
        lLegRx: -0.22,
      }),
      P({
        hipX: 0.18,
        hipY: 0.02,
        hipRy: -Math.PI * 0.45,
        headRy: 0.62,
        lArmRx: -1.15,
        lArmOutZ: -0.32,
        rArmRx: -1.15,
        rArmOutZ: -0.32,
      }),
      P({
        hipX: 0.04,
        hipY: 0.08,
        hipRy: 0.0,
        headRy: 0.0,
        lArmRx: -0.45,
        lArmOutZ: 1.85,
        rArmRx: -0.45,
        rArmOutZ: 1.85,
      }),
    ],
    partner: [
      P({
        hipX: -0.18,
        hipY: 0.02,
        hipRy: Math.PI * 0.45,
        headRy: -0.62,
        headRz: -0.06,
        lArmRx: -1.15,
        lArmOutZ: -0.32,
        rArmRx: -1.15,
        rArmOutZ: -0.32,
        lLegOutZ: 0.16,
        rLegOutZ: 0.16,
      }),
      P({
        hipX: -0.18,
        hipY: 0.05,
        hipRy: Math.PI * 0.45,
        headRy: -0.62,
        headRx: -0.1,
        rArmRx: -1.45,
        rArmOutZ: 0.52,
        lArmRx: -1.1,
        lArmOutZ: -0.25,
        rLegRx: -0.22,
      }),
      P({
        hipX: -0.18,
        hipY: 0.02,
        hipRy: Math.PI * 0.45,
        headRy: -0.62,
        lArmRx: -1.15,
        lArmOutZ: -0.32,
        rArmRx: -1.15,
        rArmOutZ: -0.32,
      }),
      P({
        hipX: -0.04,
        hipY: 0.08,
        hipRy: 0.0,
        headRy: 0.0,
        lArmRx: -0.45,
        lArmOutZ: 1.85,
        rArmRx: -0.45,
        rArmOutZ: 1.85,
      }),
    ],
  },

  // 4. Playful Shoulder Bump! Bounce inward colliding lightly on beats 1 & 3, jump apart on 2 & 4
  'duo-shoulder-bump': {
    player: [
      P({
        hipX: 0.21,
        hipY: 0.05,
        hipRz: -0.12,
        headRz: 0.1,
        lArmRx: -0.6,
        lArmOutZ: 1.15,
        rArmRx: -0.9,
        rArmOutZ: 0.24,
        lLegOutZ: 0.2,
      }),
      P({
        hipX: -0.05,
        hipY: 0.11,
        hipRz: 0.08,
        lArmRx: -0.45,
        lArmOutZ: 1.75,
        rArmRx: -0.45,
        rArmOutZ: 1.45,
        rLegRx: -0.28,
      }),
      P({
        hipX: 0.21,
        hipY: 0.05,
        hipRz: -0.12,
        headRz: 0.1,
        lArmRx: -0.6,
        lArmOutZ: 1.15,
        rArmRx: -0.9,
        rArmOutZ: 0.24,
      }),
      P({
        hipX: -0.04,
        hipY: 0.04,
        hipRy: 0.25,
        rArmRx: -1.4,
        rArmOutZ: 0.45,
        lArmRx: -0.5,
        lArmOutZ: 0.85,
      }),
    ],
    partner: [
      P({
        hipX: -0.21,
        hipY: 0.05,
        hipRz: 0.12,
        headRz: -0.1,
        rArmRx: -0.6,
        rArmOutZ: 1.15,
        lArmRx: -0.9,
        lArmOutZ: 0.24,
        rLegOutZ: 0.2,
      }),
      P({
        hipX: 0.05,
        hipY: 0.11,
        hipRz: -0.08,
        lArmRx: -0.45,
        lArmOutZ: 1.45,
        rArmRx: -0.45,
        rArmOutZ: 1.75,
        lLegRx: -0.28,
      }),
      P({
        hipX: -0.21,
        hipY: 0.05,
        hipRz: 0.12,
        headRz: -0.1,
        rArmRx: -0.6,
        rArmOutZ: 1.15,
        lArmRx: -0.9,
        lArmOutZ: 0.24,
      }),
      P({
        hipX: 0.04,
        hipY: 0.04,
        hipRy: -0.25,
        lArmRx: -1.4,
        lArmOutZ: 0.45,
        rArmRx: -0.5,
        rArmOutZ: 0.85,
      }),
    ],
  },

  // 5. Call-and-Response Spotlight! Sim A hypes/claps toward Sim B jumping center, then swaps!
  'duo-spotlight': {
    player: [
      // Beat 1-2: Player hypes Partner (points + leans right cheering!)
      P({
        hipX: -0.1,
        hipY: 0.01,
        hipRx: 0.1,
        hipRy: 0.65,
        rArmRx: -1.45,
        rArmOutZ: 0.45,
        lArmRx: -0.9,
        lArmOutZ: 0.7,
        lLegOutZ: 0.16,
      }),
      P({
        hipX: -0.1,
        hipY: 0.05,
        hipRy: 0.65,
        lArmRx: -0.5,
        lArmOutZ: 1.95,
        rArmRx: -1.45,
        rArmOutZ: 0.45,
      }),
      // Beat 3-4: Player leaps forward into center spotlight!
      P({
        hipX: 0.22,
        hipZ: 0.26,
        hipY: 0.14,
        hipRy: 0,
        lArmRx: -0.4,
        lArmOutZ: 2.35,
        rArmRx: -0.4,
        rArmOutZ: 2.35,
        lLegOutZ: 0.25,
        rLegOutZ: 0.25,
      }),
      P({
        hipX: 0.18,
        hipZ: 0.22,
        hipY: 0.04,
        hipRy: -0.22,
        lArmRx: -1.4,
        lArmOutZ: 0.42,
        rArmRx: -0.6,
        rArmOutZ: 1.2,
      }),
    ],
    partner: [
      // Beat 1-2: Partner leaps into center spotlight!
      P({
        hipX: -0.22,
        hipZ: 0.26,
        hipY: 0.14,
        hipRy: 0,
        lArmRx: -0.4,
        lArmOutZ: 2.35,
        rArmRx: -0.4,
        rArmOutZ: 2.35,
        lLegOutZ: 0.25,
        rLegOutZ: 0.25,
      }),
      P({
        hipX: -0.18,
        hipZ: 0.22,
        hipY: 0.04,
        hipRy: 0.22,
        rArmRx: -1.4,
        rArmOutZ: 0.42,
        lArmRx: -0.6,
        lArmOutZ: 1.2,
      }),
      // Beat 3-4: Partner steps aside clapping & hyping Player!
      P({
        hipX: 0.1,
        hipY: 0.01,
        hipRx: 0.1,
        hipRy: -0.65,
        lArmRx: -1.45,
        lArmOutZ: 0.45,
        rArmRx: -0.9,
        rArmOutZ: 0.7,
        rLegOutZ: 0.16,
      }),
      P({
        hipX: 0.1,
        hipY: 0.05,
        hipRy: -0.65,
        rArmRx: -0.5,
        rArmOutZ: 1.95,
        lArmRx: -1.45,
        lArmOutZ: 0.45,
      }),
    ],
  },

  // 6. Idol Duo Finale: Face each other wave -> synchronized bow -> camera V-pose!
  'duo-idol-duo': {
    player: [
      P({
        hipX: 0.12,
        hipY: 0.02,
        hipRy: 0.62,
        headRz: 0.12,
        rArmRx: -0.45,
        rArmOutZ: 2.1,
        lArmRx: -0.35,
        lArmOutZ: 0.45,
      }),
      P({
        hipX: 0.12,
        hipY: 0.0,
        hipRx: 0.28,
        hipRy: 0.62,
        headRx: 0.22,
        lArmRx: -0.8,
        lArmOutZ: -0.18,
        rArmRx: -0.3,
        rArmOutZ: 0.45,
      }),
      P({
        hipX: -0.06,
        hipY: 0.07,
        hipRy: -0.12,
        lArmRx: -0.5,
        lArmOutZ: 2.25,
        rArmRx: -0.5,
        rArmOutZ: 1.45,
        lLegOutZ: 0.18,
      }),
      P({
        hipX: -0.04,
        hipY: 0.1,
        headRz: -0.1,
        lArmRx: -1.1,
        lArmOutZ: 2.2,
        rArmRx: -1.1,
        rArmOutZ: 2.2,
      }),
    ],
    partner: [
      P({
        hipX: -0.12,
        hipY: 0.02,
        hipRy: -0.62,
        headRz: -0.12,
        lArmRx: -0.45,
        lArmOutZ: 2.1,
        rArmRx: -0.35,
        rArmOutZ: 0.45,
      }),
      P({
        hipX: -0.12,
        hipY: 0.0,
        hipRx: 0.28,
        hipRy: -0.62,
        headRx: 0.22,
        rArmRx: -0.8,
        rArmOutZ: -0.18,
        lArmRx: -0.3,
        lArmOutZ: 0.45,
      }),
      P({
        hipX: 0.06,
        hipY: 0.07,
        hipRy: 0.12,
        rArmRx: -0.5,
        rArmOutZ: 2.25,
        lArmRx: -0.5,
        lArmOutZ: 1.45,
        rLegOutZ: 0.18,
      }),
      P({
        hipX: 0.04,
        hipY: 0.1,
        headRz: 0.1,
        lArmRx: -1.1,
        lArmOutZ: 2.2,
        rArmRx: -1.1,
        rArmOutZ: 2.2,
      }),
    ],
  },
};

const BALLAD_POOL: SoloChoreoStyle[] = ['ballad-embrace', 'arm-wave', 'idol-heart', 'moon-slide'];
const POP_KPOP_POOL: SoloChoreoStyle[] = [
  'kpop-crown',
  'tiktok-point',
  'idol-heart',
  'arm-wave',
  'crisscross-hop',
  'moon-slide',
];
const UPBEAT_POOL: SoloChoreoStyle[] = [
  'shuffle-step',
  'dab-hit',
  'hiphop-freeze',
  'disco-fever',
  'party-cheer',
  'tiktok-point',
];
const DUO_SYNC_POOL: DuoChoreoStyle[] = [
  'duo-mua-sap',
  'duo-chan-sao',
  'duo-shared-heart',
  'duo-highfive',
  'duo-idol-duo',
  'duo-shoulder-bump',
  'duo-back2back',
];

function isDuoChoreo(c: DanceChoreoStyle): c is DuoChoreoStyle {
  return c.startsWith('duo-');
}

function getSoloPool(songStyle: DanceSongStyle): SoloChoreoStyle[] {
  if (songStyle === 'ballad') return BALLAD_POOL;
  if (songStyle === 'pop' || songStyle === 'kpop') return POP_KPOP_POOL;
  return UPBEAT_POOL;
}

function evalKeyframeTrack(frames: RigPoseTarget[], beatFloat: number, mirrorSolo = false): RigPoseTarget {
  const n = frames.length;
  const idx = Math.floor(beatFloat) % n;
  const prevIdx = (idx - 1 + n) % n;
  const frac = beatFloat - Math.floor(beatFloat);
  // Crisp snap during first 50% of the beat, then clean pose hold for the rest of the beat
  const snapT = easeOutSnappy(Math.min(1, frac / 0.50));
  const pose = lerpPose(frames[prevIdx], frames[idx], snapT);
  return mirrorSolo ? mirrorPoseX(pose) : pose;
}

function evalChoreoPose(
  choreo: DanceChoreoStyle,
  beatFloat: number,
  tSec: number,
  role: 'player' | 'partner',
  unisonMode = false
): RigPoseTarget {
  if (choreo === 'idle') {
    const gentle = Math.sin(tSec * 2.2);
    const dir = role === 'player' ? 1 : -1;
    return P({
      hipY: Math.abs(gentle) * 0.016,
      hipRy: gentle * 0.1 * dir,
      headRz: gentle * 0.06 * dir,
      lArmRx: -0.18 + gentle * 0.08,
      rArmRx: -0.18 - gentle * 0.08,
      lArmOutZ: 0.30,
      rArmOutZ: 0.30,
    });
  }

  if (choreo === 'break-relax') {
    const wave = Math.sin(tSec * 4.2 + (role === 'partner' ? 0.6 : 0));
    const dir = role === 'player' ? 1 : -1;
    return P({
      hipY: 0.012 + Math.abs(Math.sin(tSec * 2.0)) * 0.016,
      hipRy: dir * 0.25,
      headRz: 0.08 * dir,
      rArmRx: -0.48,
      rArmOutZ: 1.65 + wave * 0.35,
      lArmRx: -0.2,
      lArmOutZ: 0.36,
    });
  }

  if (choreo === 'stumble') {
    const w = Math.sin(tSec * 15);
    return P({
      hipY: 0.006,
      hipRx: 0.20,
      hipRz: w * 0.14,
      headRz: -w * 0.16,
      lArmRx: -0.4,
      lArmOutZ: 0.78 + Math.abs(w) * 0.22,
      rArmRx: -0.4,
      rArmOutZ: 0.78 + Math.abs(w) * 0.22,
    });
  }

  if (isDuoChoreo(choreo)) {
    const duoTrack = DUO_KEYFRAMES[choreo];
    return evalKeyframeTrack(role === 'player' ? duoTrack.player : duoTrack.partner, beatFloat, false);
  }

  const soloFrames = SOLO_KEYFRAMES[choreo] ?? SOLO_KEYFRAMES['tiktok-point'];
  // Synchronized troupe unison moves stay 100% locked together unless in Freestyle
  const shouldMirror = !unisonMode && role === 'partner' && choreo !== 'moon-slide';
  return evalKeyframeTrack(soloFrames, beatFloat, shouldMirror);
}

function applySmoothPose(
  rig: MySimRig3D,
  target: RigPoseTarget,
  alpha: number,
  beatPhase: number
): void {
  const L = THREE.MathUtils.lerp;
  rig.hipPivot.position.x = L(rig.hipPivot.position.x, target.hipX, alpha);
  rig.hipPivot.position.y = L(rig.hipPivot.position.y, target.hipY, alpha);
  rig.hipPivot.position.z = L(rig.hipPivot.position.z, target.hipZ, alpha);

  rig.hipPivot.rotation.x = L(rig.hipPivot.rotation.x, target.hipRx, alpha);
  rig.hipPivot.rotation.y = L(rig.hipPivot.rotation.y, target.hipRy, alpha);
  rig.hipPivot.rotation.z = L(rig.hipPivot.rotation.z, target.hipRz, alpha);

  rig.headPivot.rotation.x = L(rig.headPivot.rotation.x, target.headRx, alpha);
  rig.headPivot.rotation.y = L(rig.headPivot.rotation.y, target.headRy, alpha);
  rig.headPivot.rotation.z = L(rig.headPivot.rotation.z, target.headRz, alpha);

  // Anatomical clearance rule:
  // Only allow slight inward cross (outZ down to -0.38) when arm is lifted well forward (armRx <= -0.65).
  // Otherwise enforce outZ >= 0.20 so sleeves NEVER clip inside the torso!
  const lSafeOutZ =
    target.lArmRx <= -0.65 ? Math.max(-0.38, target.lArmOutZ) : Math.max(0.20, target.lArmOutZ);
  const rSafeOutZ =
    target.rArmRx <= -0.65 ? Math.max(-0.38, target.rArmOutZ) : Math.max(0.20, target.rArmOutZ);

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
    rig.pigtailLeft.rotation.z = -0.06 - Math.sin(beatPhase * 0.5) * 0.1;
  }
  if (rig.pigtailRight) {
    rig.pigtailRight.rotation.z = 0.06 + Math.sin(beatPhase * 0.5) * 0.1;
  }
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
  combo,
  lastJudgmentSignal,
}: MySimsDanceViewport3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);

  const liveRef = useRef({
    bpm,
    songStyle,
    accentColor,
    isPlaying,
    isBreak,
    combo,
    stumbleUntil: 0,
    boostChoreo: null as DanceChoreoStyle | null,
    boostUntil: 0,
  });

  liveRef.current.bpm = bpm;
  liveRef.current.songStyle = songStyle;
  liveRef.current.accentColor = accentColor;
  liveRef.current.isPlaying = isPlaying;
  liveRef.current.isBreak = isBreak;
  liveRef.current.combo = combo;

  useEffect(() => {
    if (!lastJudgmentSignal) return;
    const now = performance.now();
    if (lastJudgmentSignal.judgment === 'MISS') {
      liveRef.current.stumbleUntil = now + 700;
      return;
    }
    // Let combo streaks cleanly elevate into hype or duo moves without constantly interrupting mid-phrase!
    if (lastJudgmentSignal.judgment === 'PERFECT' && combo > 0 && combo % 20 === 0) {
      const pool =
        partnerOption !== 'off'
          ? DUO_SYNC_POOL
          : getSoloPool(songStyle);
      liveRef.current.boostChoreo = pool[(combo / 20) % pool.length];
      liveRef.current.boostUntil = now + 2600;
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
    playerRig.group.position.set(hasPartner ? -0.46 : 0, 0.165, 0.35);
    playerRig.group.rotation.y = hasPartner ? 0.08 : 0;
    scene.add(playerRig.group);

    let partnerRig: MySimRig3D | null = null;
    if (partnerConfig) {
      partnerRig = buildMySim3D(partnerConfig, maxAniso, renderer.shadowMap.enabled);
      partnerRig.group.position.set(0.46, 0.165, 0.35);
      partnerRig.group.rotation.y = -0.08;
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

    let rafId = 0;
    const startMs = performance.now();

    const animate = () => {
      rafId = window.requestAnimationFrame(animate);
      const now = performance.now();
      const tSec = (now - startMs) / 1000;
      const state = liveRef.current;

      // Keep crisp dance beat pacing (~75-95 visual beats/min regardless of 148-190 BPM double-time charts)
      const beatsPerSec = state.bpm / 60;
      const choreoBeatRate =
        state.songStyle === 'ballad'
          ? beatsPerSec * 0.44
          : state.bpm >= 165
          ? beatsPerSec * 0.50
          : beatsPerSec * 0.58;
      const beatFloat = tSec * choreoBeatRate;
      const beatPhase = beatFloat * Math.PI * 2;
      const beatPulse = 0.5 + 0.5 * Math.sin(beatPhase);
      const feverBoost = state.combo >= 50 ? 1.4 : state.combo >= 20 ? 1.2 : 1.0;

      rimLight.color.set(state.accentColor);
      podiumRim.material.emissiveIntensity = (0.45 + beatPulse * 0.4) * feverBoost;

      if (mirrorBall) {
        mirrorBall.rotation.y = tSec * 0.8;
      }

      for (let i = 0; i < eqBars.length; i++) {
        const b = eqBars[i];
        const amp = state.isPlaying
          ? 0.35 + 1.15 * Math.abs(Math.sin(beatPhase * 0.5 + b.phase)) * feverBoost
          : 0.22 + 0.18 * Math.abs(Math.sin(tSec * 1.8 + b.phase));
        const clampedH = Math.min(2.05, amp);
        b.mesh.scale.y = clampedH;
        b.mesh.position.y = 0.25 + clampedH * 0.5;
      }

      for (let i = 0; i < tileMats.length; i++) {
        const m = tileMats[i];
        const wave = 0.5 + 0.5 * Math.sin(beatPhase * 0.5 + i * 0.45);
        m.emissiveIntensity = state.isPlaying
          ? (0.10 + wave * 0.34) * feverBoost
          : 0.08 + wave * 0.08;
      }

      const blinkSlot = tSec % 3.6;
      const isBlink = blinkSlot > 3.45;
      playerRig.setBlinking(isBlink);
      partnerRig?.setBlinking((tSec + 1.1) % 3.8 > 3.65);

      let activeChoreo: DanceChoreoStyle = 'idle';
      let partnerChoreo: DanceChoreoStyle = 'idle';
      let isFreestyleBar = false;

      if (state.isPlaying) {
        if (state.isBreak) {
          activeChoreo = 'break-relax';
          partnerChoreo = 'break-relax';
        } else if (now < state.stumbleUntil) {
          activeChoreo = 'stumble';
          partnerChoreo = getSoloPool(state.songStyle)[0];
        } else if (now < state.boostUntil && state.boostChoreo) {
          activeChoreo = state.boostChoreo;
          partnerChoreo = state.boostChoreo;
        } else {
          const barIndex = Math.floor(beatFloat / 4);
          const soloPool = getSoloPool(state.songStyle);
          if (partnerRig) {
            // Bars 0,1,2: Strictly tight unison & paired Duo actions (Múa Sạp, Chân Sáo, Heart, Highfive...)
            // Bar 3 (every 4th bar): FREESTYLE break where both characters perform distinct free moves!
            if (barIndex % 4 === 3) {
              isFreestyleBar = true;
              if (Math.floor(barIndex / 4) % 2 === 0) {
                activeChoreo = 'duo-spotlight';
                partnerChoreo = 'duo-spotlight';
              } else {
                activeChoreo = soloPool[barIndex % soloPool.length];
                partnerChoreo = soloPool[(barIndex + 2) % soloPool.length];
              }
            } else if (barIndex % 2 === 0) {
              activeChoreo = DUO_SYNC_POOL[Math.floor(barIndex / 2) % DUO_SYNC_POOL.length];
              partnerChoreo = activeChoreo;
            } else {
              // Troupe unison solo step: both perform exact same step in lockstep!
              activeChoreo = soloPool[barIndex % soloPool.length];
              partnerChoreo = activeChoreo;
            }
          } else {
            activeChoreo = soloPool[barIndex % soloPool.length];
          }
        }
      }

      const unisonMode = Boolean(partnerRig) && !isFreestyleBar;
      const playerPose = evalChoreoPose(activeChoreo, beatFloat, tSec, 'player', unisonMode);
      applySmoothPose(playerRig, playerPose, 0.28, beatPhase);
      playerShadow.position.x =
        playerRig.group.position.x + playerRig.hipPivot.position.x;
      playerShadow.position.z =
        playerRig.group.position.z + playerRig.hipPivot.position.z;

      if (partnerRig && partnerShadow) {
        const partnerPose = evalChoreoPose(partnerChoreo, beatFloat, tSec, 'partner', unisonMode);
        applySmoothPose(partnerRig, partnerPose, 0.28, beatPhase);
        partnerShadow.position.x =
          partnerRig.group.position.x + partnerRig.hipPivot.position.x;
        partnerShadow.position.z =
          partnerRig.group.position.z + partnerRig.hipPivot.position.z;
      }

      const camSway = state.isPlaying
        ? Math.sin(tSec * 0.42) * 0.28
        : Math.sin(tSec * 0.25) * 0.16;
      const camZoom = state.isPlaying && state.combo >= 20 ? 4.55 : 4.92;
      camera.position.x += (camSway - camera.position.x) * 0.04;
      camera.position.z += (camZoom - camera.position.z) * 0.04;
      camera.lookAt(0, 0.85, 0.22);

      renderer.render(scene, camera);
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
      window.cancelAnimationFrame(rafId);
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
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      {contextLost && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#1E3A5F]/95 p-6 text-center text-sm font-bold text-white">
          Đang khôi phục sân khấu 3D...
        </div>
      )}
    </div>
  );
}
