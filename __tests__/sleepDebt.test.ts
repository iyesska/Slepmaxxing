import { computeSleepDebt } from '../src/domain/debt/sleepDebt';
import type { SleepSession } from '../src/core/types';

const mk = (i: number, duration: number): SleepSession => {
  const start = new Date(Date.now() - i * 24 * 60 * 60 * 1000 - 8 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + duration * 60000);
  return { id: String(i), startAt: start.toISOString(), endAt: end.toISOString(), timezoneOffsetMinutes: 0, durationMinutes: duration, timeInBedMinutes: duration + 10, interruptionsCount: 0, interruptionMinutes: 0, source: 'manual', createdAt: start.toISOString(), updatedAt: start.toISOString() };
};

test('computes debt for short nights', () => {
  const sessions = [0,1,2,3,4,5,6].map((i) => mk(i, 360)); // 6h vs 8h goal
  const r = computeSleepDebt(sessions, 480);
  expect(r.last7DeficitMinutes).toBeGreaterThan(0);
  expect(r.avg7Minutes).toBeCloseTo(360, 0);
});
