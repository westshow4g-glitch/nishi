import type { Session } from "./types";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;

export function startOfDay(t: number): number {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function addDays(t: number, n: number): number {
  const d = new Date(t);
  d.setDate(d.getDate() + n);
  return d.getTime();
}

/** Week starts on Monday. */
export function startOfWeek(t: number): number {
  const d = new Date(startOfDay(t));
  const offset = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - offset);
  return d.getTime();
}

export function startOfMonth(t: number): number {
  const d = new Date(startOfDay(t));
  d.setDate(1);
  return d.getTime();
}

export function addMonths(t: number, n: number): number {
  const d = new Date(t);
  d.setMonth(d.getMonth() + n);
  return d.getTime();
}

/** Time of a session that falls inside [from, to). */
export function overlap(s: Session, from: number, to: number): number {
  return Math.max(0, Math.min(s.end, to) - Math.max(s.start, from));
}

export function totalIn(
  sessions: Session[],
  from: number,
  to: number,
  subjectId?: string,
): number {
  let sum = 0;
  for (const s of sessions) {
    if (subjectId && s.subjectId !== subjectId) continue;
    sum += overlap(s, from, to);
  }
  return sum;
}

/** "1時間23分" / "45分" */
export function formatDuration(ms: number): string {
  if (ms > 0 && ms < MINUTE) return "1分未満";
  const totalMin = Math.round(ms / MINUTE);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}分`;
  return m === 0 ? `${h}時間` : `${h}時間${m}分`;
}

/** [hours, minutes], rounded to the minute */
export function splitDuration(ms: number): [number, number] {
  const totalMin = Math.round(ms / MINUTE);
  return [Math.floor(totalMin / 60), totalMin % 60];
}

/** "01:23:45" */
export function formatClock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];

/** "12月18日(金)" */
export function formatDate(t: number): string {
  const d = new Date(t);
  return `${d.getMonth() + 1}月${d.getDate()}日(${WEEKDAYS[d.getDay()]})`;
}

export function weekdayLabel(t: number): string {
  return WEEKDAYS[new Date(t).getDay()];
}

/** "09:05" */
export function formatTime(t: number): string {
  const d = new Date(t);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Value for <input type="date"> */
export function toDateInput(t: number): string {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Value for <input type="time"> */
export function toTimeInput(t: number): string {
  return formatTime(t);
}

/** Local date ("2026-12-18") + time ("09:05") -> epoch ms */
export function fromInputs(date: string, time: string): number {
  const [y, mo, d] = date.split("-").map(Number);
  const [h, mi] = time.split(":").map(Number);
  return new Date(y, mo - 1, d, h, mi, 0, 0).getTime();
}
