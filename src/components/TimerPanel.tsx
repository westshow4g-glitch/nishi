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
      <section className="card flex flex-col items-center gap-5 py-10 text-center">
        <p className="text-ink-2">まず、勉強する科目を登録しましょう。</p>
        <button onClick={onGoToSubjects} className="btn-primary">
          科目を追加する
        </button>
      </section>
    );
  }

  if (finished) {
    const subject = data.subjects.find((s) => s.id === finished.subjectId);
    return (
      <section className="card relative flex flex-col items-center gap-5 overflow-hidden py-10 text-center">
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-[3px]"
          style={{ background: subjectColor(subject) }}
        />
        <p className="text-sm tracking-[0.2em] text-ink-2">お疲れさまでした</p>
        <p className="flex items-baseline gap-2">
          <span className="text-ink-2">{subject?.name}</span>
          <span className="text-3xl font-light tracking-wide">
            {formatDuration(finished.end - finished.start)}
          </span>
        </p>
        <p className="text-sm text-ink-2">記録しました。</p>
        <div className="flex w-full flex-col items-center gap-2 pt-2">
          <a
            href={googleCalendarUrl(finished, subject)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-primary w-full sm:w-72"
          >
            Google カレンダーに追加
          </a>
          <p className="text-xs text-ink-2">開いた画面で「保存」を押すと登録されます</p>
        </div>
        <button onClick={() => setFinished(null)} className="btn-ghost">
          閉じる
        </button>
      </section>
    );
  }

  if (running) {
    return (
      <section className="card relative flex flex-col items-center gap-6 overflow-hidden py-8">
        {/* The subject's thin coloured "string". */}
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-[3px]"
          style={{ background: subjectColor(runningSubject) }}
        />
        <p className="text-sm tracking-[0.15em] text-ink-2">
          {runningSubject?.name ?? "（削除された科目）"} を勉強中
        </p>
        <div className="text-6xl font-extralight tabular-nums tracking-wider sm:text-7xl">
          {formatClock(now - running.start)}
        </div>
        <label className="flex w-full flex-col gap-1 text-xs text-ink-2">
          メモ（任意）
          <textarea
            value={running.memo}
            onChange={(e) => setRunningMemo(e.target.value)}
            rows={2}
            placeholder="例：単語帳 p.30〜45"
            className="field text-sm"
          />
        </label>
        <button
          onClick={() => {
            const session = finishTimer(Date.now());
            if (session) setFinished(session);
          }}
          className="btn-primary w-full py-3 text-base sm:w-72"
        >
          終了して記録
        </button>
        <p className="text-sm text-ink-2">今日の合計 {formatDuration(todayTotal)}</p>
        {/* Kept apart from the main button so it is not tapped by mistake. */}
        <div className="w-full border-t border-line pt-3 text-center">
          <button
            onClick={() => {
              if (confirm("この勉強時間を記録せずに取り消しますか？")) cancelTimer();
            }}
            className="btn-link text-critical"
          >
            記録せずに取り消す
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="card flex flex-col items-center gap-6 py-8">
      <h2 className="heading">何を勉強しますか？</h2>
      <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label="科目">
        {data.subjects.map((s) => {
          const active = s.id === selectedId;
          return (
            <button
              key={s.id}
              role="radio"
              aria-checked={active}
              onClick={() => setPicked(s.id)}
              className={`flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm tracking-[0.06em] transition-colors ${
                active
                  ? "border-ink bg-surface font-medium text-ink"
                  : "border-line bg-sunken text-ink-2 hover:bg-wash"
              }`}
            >
              <span className="string" style={{ background: subjectColor(s) }} />
              {s.name}
            </button>
          );
        })}
      </div>
      <div className="text-6xl font-extralight tabular-nums tracking-wider text-ink-2 sm:text-7xl">
        00:00:00
      </div>
      <button
        onClick={() => selectedId && startTimer(selectedId, Date.now())}
        className="btn-primary w-full py-3 text-base sm:w-72"
      >
        開始
      </button>
      <p className="text-sm text-ink-2">今日の合計 {formatDuration(todayTotal)}</p>
    </section>
  );
}
