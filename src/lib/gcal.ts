import type { Session, Subject } from "./types";
import { addDays, formatDuration, formatTime, startOfDay, totalIn } from "./time";

/** 20261218T093000Z */
function toGoogleDate(t: number): string {
  return new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** 2026.12.18 16:26 */
function formatStamp(t: number): string {
  const d = new Date(t);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())} ${formatTime(t)}`;
}

/**
 * Link that opens Google Calendar's "new event" screen with the session filled in.
 * Needs no API key or sign-in in this app: the user presses Save in Google Calendar.
 * The text follows the owner's workout app (BodyBASE), so both read alike in the calendar.
 */
export function googleCalendarUrl(
  session: Session,
  subject: Subject | undefined,
  sessions: Session[],
): string {
  const name = subject?.name ?? "勉強";
  const dayStart = startOfDay(session.start);
  const dayEnd = addDays(dayStart, 1);
  const sameDay = sessions.filter((s) => s.start < dayEnd && s.end > dayStart);
  const subjectTotal = totalIn(
    sameDay.filter((s) => s.subjectId === session.subjectId),
    dayStart,
    dayEnd,
  );
  const dayTotal = totalIn(sameDay, dayStart, dayEnd);

  const details = [
    "【学習メモ】",
    session.memo.trim() || "（なし）",
    "",
    `・勉強時間: ${formatDuration(session.end - session.start)}`,
    `・この日の${name}: ${formatDuration(subjectTotal)}`,
    `・この日の合計: ${formatDuration(dayTotal)}（${sameDay.length} 回）`,
    `・記録日: ${formatStamp(session.end)}`,
  ];

  const params: Record<string, string> = {
    action: "TEMPLATE",
    text: `📚 STUDYBASE: ${name} 勉強`,
    dates: `${toGoogleDate(session.start)}/${toGoogleDate(session.end)}`,
    details: details.join("\n"),
  };
  // encodeURIComponent (spaces as %20) rather than URLSearchParams (spaces as "+").
  const query = Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");
  return `https://calendar.google.com/calendar/render?${query}`;
}
