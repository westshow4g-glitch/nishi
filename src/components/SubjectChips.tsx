"use client";

import { subjectColor, type Subject } from "@/lib/types";

/** Pick one subject: a row of radio chips, each marked with the subject's thin string. */
export function SubjectChips({
  subjects,
  selectedId,
  onSelect,
  label = "科目",
}: {
  subjects: Subject[];
  selectedId: string | undefined;
  onSelect: (id: string) => void;
  label?: string;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-2" role="radiogroup" aria-label={label}>
      {subjects.map((s) => {
        const active = s.id === selectedId;
        return (
          <button
            key={s.id}
            role="radio"
            aria-checked={active}
            onClick={() => onSelect(s.id)}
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
  );
}
