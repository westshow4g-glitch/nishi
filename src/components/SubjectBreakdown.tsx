"use client";

import { useState } from "react";
import { subjectColor, type Session, type Subject } from "@/lib/types";
import { formatDuration, totalIn } from "@/lib/time";

type Props = { sessions: Session[]; subjects: Subject[]; from: number; to: number };

const R = 70;
const STROKE = 20;
const C = 2 * Math.PI * R;
const GAP = 2;

export function SubjectBreakdown({ sessions, subjects, from, to }: Props) {
  const [hover, setHover] = useState<string | null>(null);

  const rows = subjects
    .map((s) => ({ subject: s, ms: totalIn(sessions, from, to, s.id) }))
    .filter((r) => r.ms > 0)
    .sort((a, b) => b.ms - a.ms);
  const total = rows.reduce((a, b) => a + b.ms, 0);

  if (total === 0) {
    return <p className="py-8 text-center text-sm text-ink-2">この期間の記録はまだありません。</p>;
  }

  const hovered = rows.find((r) => r.subject.id === hover);
  const gap = rows.length > 1 ? GAP : 0;
  const arcs = rows.map((r, i) => {
    const before = rows.slice(0, i).reduce((sum, x) => sum + x.ms, 0);
    const len = (r.ms / total) * C;
    return { ...r, offset: (before / total) * C, dash: Math.max(0.5, len - gap) };
  });

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <div className="relative shrink-0">
        <svg
          viewBox="0 0 180 180"
          className="size-44"
          role="img"
          aria-label="科目ごとの勉強時間の割合"
          onPointerLeave={() => setHover(null)}
        >
          <g transform="rotate(-90 90 90)">
            {arcs.map((r) => (
              <circle
                key={r.subject.id}
                cx={90}
                cy={90}
                r={R}
                fill="none"
                stroke={subjectColor(r.subject)}
                strokeWidth={hover === r.subject.id ? STROKE + 4 : STROKE}
                strokeDasharray={`${r.dash} ${C - r.dash}`}
                strokeDashoffset={-r.offset}
                onPointerEnter={() => setHover(r.subject.id)}
                onClick={() => setHover(r.subject.id)}
                className="cursor-pointer transition-[stroke-width]"
              />
            ))}
          </g>
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xs text-ink-2">{hovered ? hovered.subject.name : "合計"}</span>
          <span className="text-lg font-semibold">{formatDuration(hovered ? hovered.ms : total)}</span>
        </div>
      </div>

      <table className="w-full text-sm">
        <thead className="sr-only">
          <tr>
            <th>科目</th>
            <th>時間</th>
            <th>割合</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.subject.id}
              onPointerEnter={() => setHover(r.subject.id)}
              onPointerLeave={() => setHover(null)}
              className={`border-b border-line last:border-0 ${hover === r.subject.id ? "bg-wash" : ""}`}
            >
              <td className="py-2 pl-1">
                <span className="flex items-center gap-2">
                  <span
                    className="inline-block size-2.5 rounded-sm"
                    style={{ background: subjectColor(r.subject) }}
                  />
                  {r.subject.name}
                </span>
              </td>
              <td className="py-2 text-right tabular-nums">{formatDuration(r.ms)}</td>
              <td className="w-14 py-2 pr-1 text-right tabular-nums text-ink-2">
                {Math.round((r.ms / total) * 100)}%
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
