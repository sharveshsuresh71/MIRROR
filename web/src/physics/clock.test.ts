import { describe, it, expect, beforeEach } from 'vitest';
import { useSim, MAX_SIM_SECONDS, FIXED_DT, MAX_STEPS_PER_FRAME, planFrame } from './clock';

describe('simulation clock', () => {
  beforeEach(() => useSim.getState().reset());

  it('only advances while running', () => {
    useSim.getState().tick(1 / 60);
    expect(useSim.getState().elapsed).toBe(0);
    useSim.getState().start();
    useSim.getState().tick(1 / 60);
    expect(useSim.getState().elapsed).toBeCloseTo(1 / 60);
    expect(useSim.getState().frame).toBe(1);
  });

  it('pauses and resumes without losing elapsed time', () => {
    const s = useSim.getState;
    s().start();
    s().tick(0.5);
    s().pause();
    expect(s().status).toBe('paused');
    s().tick(0.5);
    expect(s().elapsed).toBeCloseTo(0.5);
    s().start();
    expect(s().status).toBe('running');
  });

  it('reset returns to idle at zero', () => {
    useSim.getState().start();
    useSim.getState().tick(2);
    useSim.getState().reset();
    expect(useSim.getState().status).toBe('idle');
    expect(useSim.getState().elapsed).toBe(0);
  });

  it('stop also clears elapsed time, so the next run starts at zero', () => {
    useSim.getState().start();
    useSim.getState().tick(2);
    useSim.getState().stop();
    expect(useSim.getState().status).toBe('idle');
    expect(useSim.getState().elapsed).toBe(0);
    expect(useSim.getState().frame).toBe(0);
  });

  it('completes at the time limit and cannot be restarted without a reset', () => {
    useSim.getState().start();
    useSim.getState().tick(MAX_SIM_SECONDS + 1);
    expect(useSim.getState().status).toBe('completed');
    useSim.getState().start();
    expect(useSim.getState().status).toBe('completed');
  });

  it('a step from pause advances exactly one fixed step', () => {
    useSim.getState().start();
    useSim.getState().pause();
    useSim.getState().step();
    expect(useSim.getState().stepRequest).toBe(1);
    expect(useSim.getState().status).toBe('paused');
  });
});

describe('planFrame', () => {
  const base = { speed: 1, stepRequest: 0, acc: 0 };

  it('runs no steps while paused, so pausing stops the physics', () => {
    expect(planFrame({ ...base, status: 'paused', delta: 1 })).toEqual({ steps: 0, acc: 0 });
    expect(planFrame({ ...base, status: 'idle', delta: 1 })).toEqual({ steps: 0, acc: 0 });
  });

  it('converts elapsed frame time into whole fixed steps and keeps the remainder', () => {
    const plan = planFrame({ ...base, status: 'running', delta: FIXED_DT * 2.5 });
    expect(plan.steps).toBe(2);
    expect(plan.acc).toBeCloseTo(FIXED_DT * 0.5);
  });

  it('speed scales the number of steps per frame', () => {
    const plan = planFrame({ ...base, status: 'running', speed: 4, delta: FIXED_DT });
    expect(plan.steps).toBe(4);
  });

  it('a single requested step runs once even while paused', () => {
    expect(planFrame({ ...base, status: 'paused', stepRequest: 1, delta: 0 }).steps).toBe(1);
  });

  it('caps the steps in one frame after a long stall', () => {
    const plan = planFrame({ ...base, status: 'running', delta: 5 });
    expect(plan.steps).toBe(MAX_STEPS_PER_FRAME);
    expect(plan.acc).toBe(0);
  });
});
