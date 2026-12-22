import { computeSleepScore } from '../src/domain/score/sleepScore';
import type { SleepSession } from '../src/core/types';

const mk = (i: number, duration: number, startHour = 23, startMin = 0): SleepSession => {
  const start = new Date(2026, 11, 10 - i, startHour, startMin);
  const end = new Date(start.getTime() + duration * 60000);
  return {
    id: String(i), startAt: start.toISOString(), endAt: end.toISOString(), timezoneOffsetMinutes: -360,
    durationMinutes: duration, timeInBedMinutes: duration + 20, interruptionsCount: 1, interruptionMinutes: 10,
    qualityRating: 4, source: 'manual', notes: '', createdAt: start.toISOString(), updatedAt: start.toISOString(),
  };
};

describe('computeSleepScore', () => {
  it('returns null score when no sessions', () => {
    const r = computeSleepScore([], 480);
    expect(r.total).toBeNull();
    expect(r.insufficientData).toBe(true);
  });
  it('returns high score for consistent goal-meeting sleep', () => {
    const sessions = [0,1,2,3,4,5,6].map((i) => mk(i, 480));
    const r = computeSleepScore(sessions, 480);
    expect(r.total).not.toBeNull();
    expect((r.total as number)).toBeGreaterThan(75);
  });
  it('penalizes very short sleep', () => {
    const sessions = [0,1,2].map((i) => mk(i, 300));
    const r = computeSleepScore(sessions, 480);
    expect((r.total as number)).toBeLessThan(60);
  });
});
