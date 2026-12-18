import { SimBubbleIconId, SocialActionId } from '../types/simsLife';

export function getSocialActionIcons(actionId: SocialActionId): {
  playerIcon: SimBubbleIconId;
  partnerIcon: SimBubbleIconId;
} {
  switch (actionId) {
    case 'hold-hands':
      return { playerIcon: 'heart', partnerIcon: 'smile' };
    case 'hug':
      return { playerIcon: 'heart', partnerIcon: 'double-heart' };
    case 'kiss':
      return { playerIcon: 'double-heart', partnerIcon: 'double-heart' };
    case 'sofa-lean':
      return { playerIcon: 'double-heart', partnerIcon: 'sparkles' };
    case 'slow-dance':
      return { playerIcon: 'dance', partnerIcon: 'music' };
    case 'whisper':
      return { playerIcon: 'chat', partnerIcon: 'double-heart' };
    case 'compliment':
      return { playerIcon: 'star', partnerIcon: 'heart' };
    case 'chat':
      return { playerIcon: 'chat', partnerIcon: 'smile' };
    case 'joke':
      return { playerIcon: 'laugh', partnerIcon: 'laugh' };
    case 'cook-together':
      return { playerIcon: 'cook', partnerIcon: 'food' };
    case 'pet-puppy-together':
      return { playerIcon: 'pet', partnerIcon: 'heart' };
  }
}

let sharedAudioCtx: AudioContext | null = null;

export function playSimSound(
  type: 'click' | 'cook' | 'happy' | 'puppy' | 'sleep',
  enabled: boolean
): void {
  if (!enabled || typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }
    const ctx = sharedAudioCtx;
    const now = ctx.currentTime;

    const playNote = (
      freq: number,
      start: number,
      dur: number,
      vol = 0.05,
      wave: OscillatorType = 'sine'
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(vol, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.01);
    };

    if (type === 'click') {
      playNote(620, now, 0.07, 0.035, 'triangle');
    } else if (type === 'cook') {
      playNote(523.25, now, 0.11, 0.045, 'triangle');
      playNote(659.25, now + 0.09, 0.12, 0.045, 'triangle');
      playNote(783.99, now + 0.18, 0.18, 0.05, 'sine');
    } else if (type === 'happy') {
      playNote(587.33, now, 0.1, 0.04, 'sine');
      playNote(880, now + 0.09, 0.16, 0.045, 'triangle');
    } else if (type === 'puppy') {
      playNote(740, now, 0.08, 0.04, 'triangle');
      playNote(987.77, now + 0.08, 0.11, 0.04, 'triangle');
    } else if (type === 'sleep') {
      playNote(440, now, 0.16, 0.035, 'sine');
      playNote(349.23, now + 0.14, 0.24, 0.035, 'sine');
    }
  } catch {
    // Ignore audio context restriction errors
  }
}
