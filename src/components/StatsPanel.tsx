"use client";

import { useState } from "react";
import { useNow, useStudyStore } from "./store";
import { DailyBars } from "./DailyBars";
import { SubjectBreakdown } from "./SubjectBreakdown";
import type { Session } from "@/lib/types";
import {
  addDays,
  addMonths,
  splitDuration,
  startOfDay,
  startOfMonth,
  startOfWeek,
  totalIn,
} from "@/lib/time";

type Period = "week" | "month" | "all";

/** Big numbers, small units, so "36時間26分" fits a phone-width tile. */
function BigDuration({ ms }: { ms: number }) {
  const [h, m] = splitDuration(ms);
  const unit = "text-xs font-normal text-ink-2 sm:text-sm";
  return (
    <span className="whitespace-nowrap text-2xl font-light tabular-nums sm:text-3xl">
      {h > 0 && (
        <>
          {h}
          <span className={unit}>時間</span>
        </>
      )}
      {m}
      <span className={unit}>分</span>
    </span>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="inline-flex rounded-lg bg-sunken p-0.5 text-xs">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={`min-h-11 rounded-md px-3 tracking-[0.06em] ${
            value === o.value
              ? "bg-surface font-medium text-ink shadow-sm"
              : "text-ink-2 hover:bg-wash"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function StatsPanel() {
  const { data } = useStudyStore();
  const now = useNow(30_000);
  const [days, setDays] = useState<"7" | "30">("7");
  const [period, setPeriod] = useState<Period>("week");

  // Count a running timer as studied time so far.
  const sessions: Session[] = data.running
    ? [
        ...data.sessions,
        { id: "running", subjectId: data.running.subjectId, start: data.running.start, end: now, memo: "" },
      ]
    : data.sessions;

  const today = startOfDay(now);
  const week = startOfWeek(now);
  const month = startOfMonth(now);
  const tiles = [
    { label: "今日", ms: totalIn(sessions, today, addDays(today, 1)) },
    { label: "今週", ms: totalIn(sessions, week, addDays(week, 7)) },
    { label: "今月", ms: totalIn(sessions, month, addMonths(month, 1)) },
  ];

  const range =
    period === "week"
      ? { from: week, to: addDays(week, 7) }
      : period === "month"
        ? { from: month, to: addMonths(month, 1) }
        : { from: 0, to: Number.MAX_SAFE_INTEGER };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-3">
        {tiles.map((t) => (
          <div key={t.label} className="card px-3 py-3 sm:p-5">
            <div className="text-xs tracking-[0.15em] text-ink-2">{t.label}</div>
            <div className="mt-1">
              <BigDuration ms={t.ms} />
            </div>
          </div>
        ))}
      </div>

      <section className="card flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="heading">日ごとの勉強時間</h2>
          <Segmented
            value={days}
            onChange={setDays}
            options={[
              { value: "7", label: "7日" },
              { value: "30", label: "30日" },
            ]}
          />
        </div>
        <DailyBars sessions={sessions} subjects={data.subjects} days={Number(days)} now={now} />
      </section>

      <section className="card flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <h2 className="heading">科目ごとの割合</h2>
          <Segmented
            value={period}
            onChange={setPeriod}
            options={[
              { value: "week", label: "今週" },
              { value: "month", label: "今月" },
              { value: "all", label: "全期間" },
            ]}
          />
        </div>
        <SubjectBreakdown sessions={sessions} subjects={data.subjects} {...range} />
      </section>
    </div>
  );
}
