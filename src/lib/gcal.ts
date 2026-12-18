import type { Session, Subject } from "./types";
import { formatDuration } from "./time";

/** 20261218T093000Z */
function toGoogleDate(t: number): string {
  return new Date(t).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/**
 * Link that opens Google Calendar's "new event" screen with the session filled in.
 * Needs no API key or sign-in in this app: the user presses Save in Google Calendar.
 */
export function googleCalendarUrl(session: Session, subject: Subject | undefined): string {
  const name = subject?.name ?? "勉強";
  const details = [`勉強時間: ${formatDuration(session.end - session.start)}`];
  if (session.memo.trim()) details.push("", session.memo.trim());

  const params: Record<string, string> = {
    action: "TEMPLATE",
    text: `勉強: ${name}`,
    dates: `${toGoogleDate(session.start)}/${toGoogleDate(session.end)}`,
    details: details.join("\n"),
  };
  // encodeURIComponent (spaces as %20) rather than URLSearchParams (spaces as "+").
  const query = Object.entries(params)
    .map(([k, v]) => `${k}=${encodeURIComponent(v)}`)
    .join("&");
  return `https://calendar.google.com/calendar/render?${query}`;
}
