import { create } from 'zustand';
import type { CollisionEvent, Sample } from './types';

/** Live recording: one sample every 6 solver steps (10 Hz at the 60 Hz step). */
export const SAMPLE_EVERY = 6;
const MAX_SAMPLES = 6000;
const MAX_COLLISIONS = 500;

interface LogState {
  samples: Sample[];
  collisions: CollisionEvent[];
  record: (s: Sample) => void;
  collide: (c: CollisionEvent) => void;
  clear: () => void;
}

/** Holds the live run's recording. Cleared when a new run starts from idle. */
export const useLog = create<LogState>((set, get) => ({
  samples: [],
  collisions: [],
  record: (s) => {
    if (get().samples.length >= MAX_SAMPLES) return;
    set((st) => ({ samples: [...st.samples, s] }));
  },
  collide: (c) => {
    if (get().collisions.length >= MAX_COLLISIONS) return;
    set((st) => ({ collisions: [...st.collisions, c] }));
  },
  clear: () => set({ samples: [], collisions: [] }),
}));
