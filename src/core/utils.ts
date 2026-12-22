import * as Crypto from 'expo-crypto';

export const uuid = (): string => Crypto.randomUUID();

export const nowIso = (): string => new Date().toISOString();

export const todayLocalDate = (d = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export const round = (n: number, digits = 0) => {
  const p = 10 ** digits;
  return Math.round(n * p) / p;
};

export const minutesBetween = (startIso: string, endIso: string): number => {
  const ms = new Date(endIso).getTime() - new Date(startIso).getTime();
  return Math.max(0, Math.round(ms / 60000));
};

export const parseHHMM = (hhmm: string): { hour: number; minute: number } => {
  const [h, m] = hhmm.split(':').map(Number);
  return { hour: h || 0, minute: m || 0 };
};

export const hhmmToMinutes = (hhmm: string): number => {
  const { hour, minute } = parseHHMM(hhmm);
  return hour * 60 + minute;
};

export const minutesToHHMM = (total: number): string => {
  const t = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(t / 60);
  const m = Math.round(t % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

export const formatDuration = (minutes: number): string => {
  const m = Math.max(0, Math.round(minutes));
  const h = Math.floor(m / 60);
  const rem = m % 60;
  if (h <= 0) return `${rem}m`;
  if (rem === 0) return `${h}h`;
  return `${h}h ${rem}m`;
};

export const formatClock = (iso: string): string => {
  const d = new Date(iso);
  return d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit', hour12: false });
};

export const formatDateLong = (dateStr: string): string => {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
};

export const formatDateShort = (dateStr: string): string => {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
};

export const dateStrFromIso = (iso: string): string => todayLocalDate(new Date(iso));

export const localDateFromIso = (iso: string): string => todayLocalDate(new Date(iso));

export const addDays = (dateStr: string, days: number): string => {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return todayLocalDate(d);
};

export const lastNDates = (n: number, endDate = todayLocalDate()): string[] => {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(endDate, -i));
  return out;
};

export const average = (nums: number[]): number | null => {
  if (!nums.length) return null;
  return nums.reduce((a, b) => a + b, 0) / nums.length;
};

export const stdDev = (nums: number[]): number | null => {
  if (nums.length < 2) return null;
  const mean = average(nums)!;
  const variance = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0) / nums.length;
  return Math.sqrt(variance);
};

export const circularMeanMinutes = (minutesOfDay: number[]): number | null => {
  if (!minutesOfDay.length) return null;
  let sinSum = 0;
  let cosSum = 0;
  for (const m of minutesOfDay) {
    const angle = (m / 1440) * 2 * Math.PI;
    sinSum += Math.sin(angle);
    cosSum += Math.cos(angle);
  }
  const meanAngle = Math.atan2(sinSum / minutesOfDay.length, cosSum / minutesOfDay.length);
  const normalized = meanAngle < 0 ? meanAngle + 2 * Math.PI : meanAngle;
  return (normalized / (2 * Math.PI)) * 1440;
};

// Shortest distance between two clock times in minutes (0..720)
export const circularDiffMinutes = (a: number, b: number): number => {
  const diff = Math.abs(a - b) % 1440;
  return diff > 720 ? 1440 - diff : diff;
};

export const circularStdDevMinutes = (minutesOfDay: number[]): number | null => {
  if (minutesOfDay.length < 2) return null;
  const mean = circularMeanMinutes(minutesOfDay);
  if (mean == null) return null;
  const sq = minutesOfDay.map((m) => circularDiffMinutes(m, mean) ** 2);
  return Math.sqrt(sq.reduce((a, b) => a + b, 0) / sq.length);
};

export const timeOfDayMinutesFromIso = (iso: string): number => {
  const d = new Date(iso);
  return d.getHours() * 60 + d.getMinutes();
};

export const dayOfWeekLabel = (dateStr: string): string => {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '');
};

export const toCsvCell = (value: unknown): string => {
  const s = value == null ? '' : String(value);
  if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
};

