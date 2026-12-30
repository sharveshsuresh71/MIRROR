import { create } from 'zustand';

export type SimStatus = 'idle' | 'running' | 'paused' | 'completed';

interface SimState {
  status: SimStatus;
  speed: number;
  elapsed: number;
  frame: number;
  stepRequest: number;
  start: () => void;
  pause: () => void;
  stop: () => void;
  reset: () => void;
  step: () => void;
  setSpeed: (s: number) => void;
  advance: (dt: number) => void;
  tick: (dt: number) => void;
}

export const FIXED_DT = 1 / 60;
export const MAX_SIM_SECONDS = 60;
/** Upper bound on solver steps in one rendered frame; drops backlog after a long stall. */
export const MAX_STEPS_PER_FRAME = 12;

/**
 * Decides how many fixed solver steps to run this frame. Pure so it can be tested.
 * The clock owns time: Rapier is stepped only by these steps, so `elapsed` is exactly
 * `frame * FIXED_DT` for a run that was not stopped.
 */
export function planFrame(input: {
  status: SimStatus;
  speed: number;
  stepRequest: number;
  acc: number;
  delta: number;
}): { steps: number; acc: number } {
  const { status, speed, stepRequest, acc, delta } = input;
  if (status !== 'running') return { steps: stepRequest, acc: 0 };
  const total = acc + delta * speed;
  const whole = Math.floor(total / FIXED_DT);
  if (whole > MAX_STEPS_PER_FRAME) return { steps: MAX_STEPS_PER_FRAME + stepRequest, acc: 0 };
  return { steps: whole + stepRequest, acc: total - whole * FIXED_DT };
}

export const useSim = create<SimState>((set, get) => ({
  status: 'idle',
  speed: 1,
  elapsed: 0,
  frame: 0,
  stepRequest: 0,
  start: () => set((s) => (s.status === 'running' || s.status === 'completed' ? {} : { status: 'running' })),
  pause: () => set((s) => (s.status === 'running' ? { status: 'paused' } : {})),
  stop: () => set({ status: 'idle', elapsed: 0, frame: 0, stepRequest: 0 }),
  reset: () => set({ status: 'idle', elapsed: 0, frame: 0, stepRequest: 0 }),
  step: () =>
    set((s) =>
      s.status === 'completed'
        ? {}
        : { stepRequest: s.stepRequest + 1, status: s.status === 'running' ? 'running' : 'paused' },
    ),
  setSpeed: (speed) => set({ speed: Math.min(4, Math.max(0.1, speed)) }),
  /** Advances time by one solver step. Called by the driver after each Rapier step. */
  advance: (dt) =>
    set((s) => {
      const elapsed = s.elapsed + dt;
      if (elapsed >= MAX_SIM_SECONDS) return { elapsed: MAX_SIM_SECONDS, frame: s.frame + 1, status: 'completed' };
      return { elapsed, frame: s.frame + 1 };
    }),
  tick: (dt) => {
    if (get().status !== 'running') return;
    get().advance(dt);
  },
}));
