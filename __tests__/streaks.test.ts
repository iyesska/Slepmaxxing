import { computeStreaks, computeWeekSummary } from '../src/domain/sleep/streaks';
import type { SleepSession } from '../src/core/types';

const mk = (daysAgo: number, duration: number): SleepSession => {
  // endAt is "daysAgo" days ago at ~07:00 local-ish; use noon UTC minus offset to be stable
  const end = new Date();
  end.setDate(end.getDate() - daysAgo);
  end.setHours(7, 0, 0, 0);
  const start = new Date(end.getTime() - duration * 60000);
  return {
    id: String(daysAgo) + '-' + duration,
    startAt: start.toISOString(),
    endAt: end.toISOString(),
    timezoneOffsetMinutes: start.getTimezoneOffset() * -1,
    durationMinutes: duration,
    timeInBedMinutes: duration + 20,
    interruptionsCount: 0,
    interruptionMinutes: 0,
    qualityRating: 4,
    source: 'manual',
    notes: '',
    createdAt: start.toISOString(),
    updatedAt: start.toISOString(),
  };
};

describe('computeStreaks', () => {
  it('counts current and best log streaks', () => {
    const sessions = [mk(0, 480), mk(1, 450), mk(2, 460), mk(4, 420)]; // gap at day 3
    const r = computeStreaks(sessions, 480);
    expect(r.currentLogStreak).toBe(3);
    expect(r.bestLogStreak).toBe(3);
  });

  it('counts goal hits in last 7/30 days', () => {
    const sessions = [mk(0, 480), mk(1, 480), mk(2, 300), mk(3, 470)];
    const r = computeStreaks(sessions, 480);
    expect(r.goalHitsLast7).toBe(3); // 90% of 480 = 432 => 480,480,300(no),470
    expect(r.goalHitsLast30).toBe(3);
  });
});

describe('computeWeekSummary', () => {
  it('compares this week vs previous week', () => {
    const sessions = [
      mk(0, 480), mk(1, 420), // this week avg 450
      mk(7, 360), mk(8, 360), // last week avg 360
    ];
    const r = computeWeekSummary(sessions, 480);
    expect(r.thisWeekAvg).toBe(450);
    expect(r.lastWeekAvg).toBe(360);
    expect(r.deltaMinutes).toBe(90);
    expect(r.thisWeekCount).toBe(2);
  });
});
