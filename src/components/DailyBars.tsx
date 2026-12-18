"use client";

import { useState } from "react";
import { subjectColor, type Session, type Subject } from "@/lib/types";
import {
  HOUR,
  MINUTE,
  addDays,
  formatDate,
  formatDuration,
  overlap,
  startOfDay,
  weekdayLabel,
} from "@/lib/time";

const W = 640;
const H = 240;
const PAD = { top: 12, right: 8, bottom: 36, left: 52 };
const GAP = 2;

/** Rect with only the top corners rounded (data end), anchored to the baseline. */
function topRoundedRect(x: number, y: number, w: number, h: number, r: number): string {
  const rr = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + rr}Q${x},${y} ${x + rr},${y}H${x + w - rr}Q${x + w},${y} ${x + w},${y + rr}V${y + h}Z`;
}

function axisScale(maxMs: number): { top: number; ticks: number[] } {
  if (maxMs <= HOUR) return { top: HOUR, ticks: [15, 30, 45, 60].map((m) => m * MINUTE) };
  const maxH = Math.ceil(maxMs / HOUR);
  const step = maxH <= 4 ? 1 : maxH <= 8 ? 2 : 4;
  const topH = Math.ceil(maxH / step) * step;
  const ticks: number[] = [];
  for (let h = step; h <= topH; h += step) ticks.push(h * HOUR);
  return { top: topH * HOUR, ticks };
}

function tickLabel(ms: number): string {
  return ms < HOUR ? `${Math.round(ms / MINUTE)}分` : `${ms / HOUR}時間`;
}

type Props = { sessions: Session[]; subjects: Subject[]; days: number; now: number };

export function DailyBars({ sessions, subjects, days, now }: Props) {
  const [hover, setHover] = useState<number | null>(null);

  const today = startOfDay(now);
  const columns = Array.from({ length: days }, (_, i) => {
    const from = addDays(today, i - (days - 1));
    const to = addDays(from, 1);
    const bySubject = subjects.map((s) => ({
      subject: s,
      ms: sessions.reduce((sum, x) => (x.subjectId === s.id ? sum + overlap(x, from, to) : sum), 0),
    }));
    return { from, bySubject, total: bySubject.reduce((a, b) => a + b.ms, 0) };
  });

  const { top, ticks } = axisScale(Math.max(...columns.map((c) => c.total), 1));
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;
  const slot = plotW / days;
  const barW = Math.min(slot * 0.62, 40);
  const y = (ms: number) => PAD.top + plotH - (ms / top) * plotH;
  const labelEvery = days <= 7 ? 1 : days <= 14 ? 2 : 5;

  const hovered = hover !== null ? columns[hover] : null;
  const legend = subjects.filter((s) =>
    columns.some((c) => c.bySubject.some((b) => b.subject.id === s.id && b.ms > 0)),
  );

  return (
    <div className="flex flex-col gap-3">
      {legend.length > 1 && (
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-2">
          {legend.map((s) => (
            <li key={s.id} className="flex items-center gap-1.5">
              <span className="inline-block size-2.5 rounded-sm" style={{ background: subjectColor(s) }} />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="w-full"
          role="img"
          aria-label={`過去${days}日間の日ごとの勉強時間`}
          onPointerLeave={() => setHover(null)}
        >
          {/* grid + y axis */}
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.left} x2={W - PAD.right} y1={y(t)} y2={y(t)} stroke="var(--line)" />
              <text
                x={PAD.left - 8}
                y={y(t)}
                textAnchor="end"
                dominantBaseline="middle"
                className="fill-ink-2 text-[11px] tabular-nums"
              >
                {tickLabel(t)}
              </text>
            </g>
          ))}
          <line
            x1={PAD.left}
            x2={W - PAD.right}
            y1={y(0)}
            y2={y(0)}
            stroke="var(--axis)"
          />

          {columns.map((c, i) => {
            const cx = PAD.left + slot * i + slot / 2;
            const x = cx - barW / 2;
            const nonZero = c.bySubject.filter((b) => b.ms > 0);
            let acc = 0;
            const isToday = i === days - 1;
            const showLabel = (days - 1 - i) % labelEvery === 0;
            return (
              <g key={c.from}>
                {hover === i && (
                  <rect
                    x={PAD.left + slot * i}
                    y={PAD.top}
                    width={slot}
                    height={plotH}
                    fill="var(--wash)"
                  />
                )}
                {nonZero.map((b, j) => {
                  const y0 = y(acc);
                  acc += b.ms;
                  const y1 = y(acc);
                  const isTop = j === nonZero.length - 1;
                  // 2px surface gap between stacked segments.
                  const bottom = j === 0 ? y0 : y0 - GAP;
                  const h = Math.max(0, bottom - y1);
                  if (h <= 0) return null;
                  return isTop ? (
                    <path
                      key={b.subject.id}
                      d={topRoundedRect(x, y1, barW, h, 4)}
                      fill={subjectColor(b.subject)}
                    />
                  ) : (
                    <rect
                      key={b.subject.id}
                      x={x}
                      y={y1}
                      width={barW}
                      height={h}
                      fill={subjectColor(b.subject)}
                    />
                  );
                })}
                {showLabel && (
                  <text
                    x={cx}
                    y={H - PAD.bottom + 16}
                    textAnchor="middle"
                    className={`text-[11px] ${isToday ? "fill-ink font-semibold" : "fill-ink-2"}`}
                  >
                    {isToday ? "今日" : `${new Date(c.from).getDate()}`}
                  </text>
                )}
                {showLabel && days <= 7 && (
                  <text
                    x={cx}
                    y={H - PAD.bottom + 30}
                    textAnchor="middle"
                    className="fill-ink-2 text-[10px]"
                  >
                    {weekdayLabel(c.from)}
                  </text>
                )}
                {/* hit target: the whole column, bigger than the bar */}
                <rect
                  x={PAD.left + slot * i}
                  y={PAD.top}
                  width={slot}
                  height={plotH + PAD.bottom}
                  fill="transparent"
                  onPointerEnter={() => setHover(i)}
                  onClick={() => setHover(i)}
                />
              </g>
            );
          })}
        </svg>

        {hovered && hover !== null && (
          <div
            className="pointer-events-none absolute top-0 z-10 min-w-36 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-md"
            style={{
              left: `${((PAD.left + slot * hover + slot / 2) / W) * 100}%`,
              transform: `translateX(${hover > days / 2 ? "-105%" : "5%"})`,
            }}
          >
            <div className="mb-1 font-semibold text-ink">{formatDate(hovered.from)}</div>
            <div className="mb-1 text-ink">合計 {formatDuration(hovered.total)}</div>
            {hovered.bySubject
              .filter((b) => b.ms > 0)
              .map((b) => (
                <div key={b.subject.id} className="flex items-center gap-1.5 text-ink-2">
                  <span
                    className="inline-block size-2 rounded-sm"
                    style={{ background: subjectColor(b.subject) }}
                  />
                  {b.subject.name}
                  <span className="ml-auto pl-3 tabular-nums">{formatDuration(b.ms)}</span>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
