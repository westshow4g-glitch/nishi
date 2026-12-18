"use client";

import { useState } from "react";
import { useStudyStore } from "./store";
import { SessionForm } from "./SessionForm";
import { subjectColor, type Session } from "@/lib/types";
import { HOUR, formatDate, formatDuration, formatTime, startOfDay } from "@/lib/time";
import { googleCalendarUrl } from "@/lib/gcal";

export function HistoryPanel() {
  const { data, addSession, updateSession, deleteSession } = useStudyStore();
  type Draft = Omit<Session, "id"> & { id?: string };
  const [editing, setEditing] = useState<Draft | null>(null);

  const subjectsById = new Map(data.subjects.map((s) => [s.id, s]));
  const sorted = [...data.sessions].sort((a, b) => b.start - a.start);
  const groups: { day: number; items: Session[] }[] = [];
  for (const s of sorted) {
    const day = startOfDay(s.start);
    const last = groups.at(-1);
    if (last && last.day === day) last.items.push(s);
    else groups.push({ day, items: [s] });
  }

  if (editing) {
    return (
      <section className="card">
        <h2 className="mb-4 font-semibold">{editing.id ? "記録を編集" : "記録を追加"}</h2>
        <SessionForm
          subjects={data.subjects}
          initial={editing}
          onCancel={() => setEditing(null)}
          onSave={(s) => {
            if (s.id) updateSession(s as Session);
            else addSession(s);
            setEditing(null);
          }}
        />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">記録一覧</h2>
        <button
          onClick={() => {
            const end = Date.now();
            setEditing({ subjectId: data.subjects[0]?.id ?? "", start: end - HOUR, end, memo: "" });
          }}
          disabled={data.subjects.length === 0}
          className="btn-ghost border border-line"
        >
          ＋ 手動で追加
        </button>
      </div>

      {groups.length === 0 && (
        <p className="card text-center text-ink-2">まだ記録がありません。</p>
      )}

      {groups.map((g) => (
        <div key={g.day} className="card p-0">
          <div className="flex justify-between border-b border-line px-4 py-2 text-sm text-ink-2">
            <span>{formatDate(g.day)}</span>
            <span className="tabular-nums">
              {formatDuration(g.items.reduce((sum, s) => sum + (s.end - s.start), 0))}
            </span>
          </div>
          <ul>
            {g.items.map((s) => {
              const subject = subjectsById.get(s.subjectId);
              return (
                <li key={s.id} className="flex flex-col gap-2 border-b border-line px-4 py-3 last:border-0">
                  <div className="flex items-center gap-3">
                    <span
                      className="inline-block size-2.5 shrink-0 rounded-full"
                      style={{ background: subjectColor(subject) }}
                    />
                    <span className="font-medium">{subject?.name ?? "（削除された科目）"}</span>
                    <span className="ml-auto text-sm tabular-nums text-ink-2">
                      {formatTime(s.start)}–{formatTime(s.end)}・{formatDuration(s.end - s.start)}
                    </span>
                  </div>
                  {s.memo && <p className="whitespace-pre-wrap pl-5 text-sm text-ink-2">{s.memo}</p>}
                  <div className="flex gap-1 pl-4 text-sm">
                    <a
                      href={googleCalendarUrl(s, subject)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-link"
                    >
                      カレンダーに追加
                    </a>
                    <button onClick={() => setEditing(s)} className="btn-link">
                      編集
                    </button>
                    <button
                      onClick={() => {
                        if (confirm("この記録を削除しますか？")) deleteSession(s.id);
                      }}
                      className="btn-link text-[var(--critical)]"
                    >
                      削除
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}
