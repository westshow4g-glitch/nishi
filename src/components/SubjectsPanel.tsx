"use client";

import { useState } from "react";
import { useStudyStore } from "./store";
import { useToast } from "./toast";
import { MAX_SUBJECTS, subjectColor } from "@/lib/types";

export function SubjectsPanel() {
  const { data, addSubject, renameSubject, deleteSubject } = useStudyStore();
  const toast = useToast();
  const [name, setName] = useState("");
  const full = data.subjects.length >= MAX_SUBJECTS;

  function add(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed || full) return;
    addSubject(trimmed);
    setName("");
    toast(`「${trimmed}」を追加しました`);
  }

  return (
    <section className="card flex flex-col gap-4">
      <h2 className="heading">科目</h2>
      <ul className="flex flex-col gap-2">
        {data.subjects.map((s) => {
          const count = data.sessions.filter((x) => x.subjectId === s.id).length;
          const memoCount = data.memos.filter((x) => x.subjectId === s.id).length;
          return (
            <li key={s.id} className="flex items-center gap-3">
              <span className="string" style={{ background: subjectColor(s) }} />
              <input
                defaultValue={s.name}
                aria-label="科目名"
                onBlur={(e) => {
                  const v = e.target.value.trim();
                  if (v && v !== s.name) {
                    renameSubject(s.id, v);
                    toast("科目名を変更しました");
                  } else e.target.value = s.name;
                }}
                className="min-h-11 min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 hover:border-line focus:border-line"
              />
              <button
                onClick={() => {
                  const parts = [
                    count > 0 && `記録 ${count} 件`,
                    memoCount > 0 && `メモ ${memoCount} 件（写真も含む）`,
                  ].filter(Boolean);
                  const msg =
                    parts.length > 0
                      ? `「${s.name}」と、その${parts.join("・")}を削除しますか？元に戻せません。`
                      : `「${s.name}」を削除しますか？`;
                  if (confirm(msg)) {
                    deleteSubject(s.id);
                    toast(`「${s.name}」を削除しました`);
                  }
                }}
                className="btn-link text-critical"
              >
                削除
              </button>
            </li>
          );
        })}
      </ul>
      <form onSubmit={add} className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={full ? `科目は ${MAX_SUBJECTS} つまでです` : "新しい科目名"}
          disabled={full}
          aria-label="新しい科目名"
          className="field min-w-0 flex-1"
        />
        <button type="submit" disabled={full || !name.trim()} className="btn-primary">
          追加
        </button>
      </form>
      <p className="text-xs text-ink-2">
        科目名はタップして書き換えられます。グラフの色を見分けやすく保つため、科目は {MAX_SUBJECTS} つまでです。
      </p>
    </section>
  );
}
