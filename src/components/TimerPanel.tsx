"use client";

import { useState } from "react";
import { useNow, useStudyStore } from "./store";
import { subjectColor, type Session } from "@/lib/types";
import { addDays, formatClock, formatDuration, startOfDay, totalIn } from "@/lib/time";
import { googleCalendarUrl } from "@/lib/gcal";

export function TimerPanel({ onGoToSubjects }: { onGoToSubjects: () => void }) {
  const { data, startTimer, setRunningMemo, cancelTimer, finishTimer } = useStudyStore();
  const now = useNow(1000);
  const [picked, setPicked] = useState<string | null>(null);
  const [finished, setFinished] = useState<Session | null>(null);

  const selectedId =
    picked && data.subjects.some((s) => s.id === picked) ? picked : data.subjects[0]?.id;
  const running = data.running;
  const runningSubject = data.subjects.find((s) => s.id === running?.subjectId);

  const todayStart = startOfDay(now);
  const todayTotal =
    totalIn(data.sessions, todayStart, addDays(todayStart, 1)) +
    (running ? Math.max(0, now - Math.max(running.start, todayStart)) : 0);

  if (data.subjects.length === 0) {
    return (
      <section className="card text-center">
        <p className="mb-4 text-ink-2">まず科目を登録しましょう。</p>
        <button onClick={onGoToSubjects} className="btn-primary">
          科目を追加する
        </button>
      </section>
    );
  }

  if (finished) {
    const subject = data.subjects.find((s) => s.id === finished.subjectId);
    return (
      <section className="card flex flex-col items-center gap-4 text-center">
        <p className="text-lg font-semibold">お疲れさまでした！</p>
        <p className="text-ink-2">
          <span className="font-medium text-ink">{subject?.name}</span> を{" "}
          <span className="font-medium text-ink">{formatDuration(finished.end - finished.start)}</span>{" "}
          記録しました
        </p>
        <a
          href={googleCalendarUrl(finished, subject)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-primary"
        >
          Google カレンダーに追加
        </a>
        <p className="text-xs text-ink-2">
          Google カレンダーが開くので「保存」を押してください
        </p>
        <button onClick={() => setFinished(null)} className="btn-ghost">
          閉じる
        </button>
      </section>
    );
  }

  if (running) {
    return (
      <section className="card flex flex-col items-center gap-5">
        <div className="flex items-center gap-2 text-ink-2">
          <span
            className="inline-block size-3 rounded-full"
            style={{ background: subjectColor(runningSubject) }}
          />
          {runningSubject?.name ?? "（削除された科目）"} を勉強中
        </div>
        <div className="text-6xl font-semibold tabular-nums tracking-tight sm:text-7xl">
          {formatClock(now - running.start)}
        </div>
        <textarea
          value={running.memo}
          onChange={(e) => setRunningMemo(e.target.value)}
          rows={2}
          placeholder="メモ（任意）：例 単語帳 p.30〜45"
          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-ink"
        />
        <div className="flex w-full flex-col gap-2 sm:flex-row-reverse">
          <button
            onClick={() => {
              const session = finishTimer(Date.now());
              if (session) setFinished(session);
            }}
            className="btn-primary flex-1 py-3 text-lg"
          >
            終了して記録
          </button>
          <button
            onClick={() => {
              if (confirm("この勉強時間を記録せずに取り消しますか？")) cancelTimer();
            }}
            className="btn-ghost"
          >
            取り消し
          </button>
        </div>
        <p className="text-sm text-ink-2">今日の合計 {formatDuration(todayTotal)}</p>
      </section>
    );
  }

  return (
    <section className="card flex flex-col items-center gap-5">
      <p className="text-sm text-ink-2">何を勉強しますか？</p>
      <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="科目">
        {data.subjects.map((s) => {
          const active = s.id === selectedId;
          return (
            <button
              key={s.id}
              role="radio"
              aria-checked={active}
              onClick={() => setPicked(s.id)}
              className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors ${
                active ? "border-ink bg-ink text-surface" : "border-line hover:bg-wash"
              }`}
            >
              <span className="inline-block size-2.5 rounded-full" style={{ background: subjectColor(s) }} />
              {s.name}
            </button>
          );
        })}
      </div>
      <div className="text-6xl font-semibold tabular-nums tracking-tight text-ink-2 sm:text-7xl">
        00:00:00
      </div>
      <button
        onClick={() => selectedId && startTimer(selectedId, Date.now())}
        className="btn-primary w-full py-3 text-lg sm:w-64"
      >
        開始
      </button>
      <p className="text-sm text-ink-2">今日の合計 {formatDuration(todayTotal)}</p>
    </section>
  );
}
