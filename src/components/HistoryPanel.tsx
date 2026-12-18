"use client";

import { useState } from "react";
import { useStudyStore } from "./store";
import { useToast } from "./toast";
import { SessionForm } from "./SessionForm";
import { subjectColor, type Session } from "@/lib/types";
import { HOUR, formatDate, formatDuration, formatTime, startOfDay } from "@/lib/time";
import { googleCalendarUrl } from "@/lib/gcal";

type Draft = Omit<Session, "id"> & { id?: string };

export function HistoryPanel() {
  const { data, addSession, updateSession, deleteSession, restoreSession } = useStudyStore();
  const toast = useToast();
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

  function startNew() {
    const end = Date.now();
    setEditing({ subjectId: data.subjects[0]?.id ?? "", start: end - HOUR, end, memo: "" });
  }

  if (editing) {
    return (
      <section className="card">
        <h2 className="heading mb-5">{editing.id ? "記録を編集" : "記録を追加"}</h2>
        <SessionForm
          subjects={data.subjects}
          initial={editing}
          onCancel={() => setEditing(null)}
          onSave={(s) => {
            if (s.id) {
              updateSession(s as Session);
              toast("保存しました");
            } else {
              addSession(s);
              toast("記録を追加しました");
            }
            setEditing(null);
          }}
        />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="heading">記録一覧</h2>
        <button onClick={startNew} disabled={data.subjects.length === 0} className="btn-secondary">
          ＋ 手動で追加
        </button>
      </div>

      {groups.length === 0 && (
        <div className="card flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-ink-2">まだ記録がありません。</p>
          <p className="text-sm text-ink-2">
            タイマーで計るか、「手動で追加」から過去の勉強を記録できます。
          </p>
        </div>
      )}

      {groups.map((g) => (
        <div key={g.day} className="card p-0">
          <div className="flex justify-between px-5 pt-4 pb-2 text-sm text-ink-2">
            <span className="tracking-[0.08em]">{formatDate(g.day)}</span>
            <span className="tabular-nums">
              {formatDuration(g.items.reduce((sum, s) => sum + (s.end - s.start), 0))}
            </span>
          </div>
          <ul>
            {g.items.map((s) => {
              const subject = subjectsById.get(s.subjectId);
              return (
                <li key={s.id} className="flex flex-col gap-1 border-t border-line px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="string" style={{ background: subjectColor(subject) }} />
                    <span className="font-medium">{subject?.name ?? "（削除された科目）"}</span>
                    <span className="ml-auto text-sm tabular-nums text-ink-2">
                      {formatTime(s.start)}–{formatTime(s.end)}・{formatDuration(s.end - s.start)}
                    </span>
                  </div>
                  {s.memo && (
                    <p className="whitespace-pre-wrap pl-8 text-sm text-ink-2">{s.memo}</p>
                  )}
                  <div className="-mx-3 flex items-center">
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
                    {/* Delete sits apart, at the far right, and can be undone. */}
                    <button
                      onClick={() => {
                        deleteSession(s.id);
                        toast("記録を削除しました", {
                          label: "元に戻す",
                          onClick: () => restoreSession(s),
                        });
                      }}
                      className="btn-link ml-auto text-critical"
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
