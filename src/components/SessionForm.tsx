"use client";

import { useState } from "react";
import type { Session, Subject } from "@/lib/types";
import { addDays, fromInputs, toDateInput, toTimeInput } from "@/lib/time";

type Props = {
  subjects: Subject[];
  initial: Omit<Session, "id"> & { id?: string };
  onSave: (session: Omit<Session, "id"> & { id?: string }) => void;
  onCancel: () => void;
};

export function SessionForm({ subjects, initial, onSave, onCancel }: Props) {
  const [subjectId, setSubjectId] = useState(initial.subjectId || subjects[0]?.id || "");
  const [date, setDate] = useState(toDateInput(initial.start));
  const [startTime, setStartTime] = useState(toTimeInput(initial.start));
  const [endTime, setEndTime] = useState(toTimeInput(initial.end));
  const [memo, setMemo] = useState(initial.memo);
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!subjectId) return setError("科目が選ばれていません。科目を選んでください。");
    if (!date || !startTime || !endTime)
      return setError("日付か時刻が空になっています。すべて入れてください。");
    const start = fromInputs(date, startTime);
    let end = fromInputs(date, endTime);
    // An end time earlier than the start means the session ran past midnight.
    if (end <= start) end = addDays(end, 1);
    onSave({ id: initial.id, subjectId, start, end, memo });
  }

  const field = "field";

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm text-ink-2">
        科目
        <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className={field}>
          {subjects.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-sm text-ink-2">
        日付
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={field} />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1 text-sm text-ink-2">
          開始
          <input
            type="time"
            value={startTime}
            onChange={(e) => setStartTime(e.target.value)}
            className={field}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm text-ink-2">
          終了
          <input
            type="time"
            value={endTime}
            onChange={(e) => setEndTime(e.target.value)}
            className={field}
          />
        </label>
      </div>
      <label className="flex flex-col gap-1 text-sm text-ink-2">
        メモ（任意）
        <textarea
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
          rows={2}
          placeholder="例：単語帳 p.30〜45"
          className={field}
        />
      </label>
      {error && (
        <p role="alert" className="text-sm text-critical">
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2 pt-2">
        <button type="button" onClick={onCancel} className="btn-ghost">
          キャンセル
        </button>
        <button type="submit" className="btn-primary">
          保存
        </button>
      </div>
    </form>
  );
}
