"use client";

import { useEffect, useState } from "react";
import { useStudyStore } from "./store";
import { useToast } from "./toast";
import { SubjectChips } from "./SubjectChips";
import { MemoForm } from "./MemoForm";
import { PhotoThumb } from "./Photo";
import { PhotoViewer } from "./PhotoViewer";
import { storageUsage } from "@/lib/photos";
import { subjectColor, type Memo } from "@/lib/types";
import { formatDate, formatTime } from "@/lib/time";

const LAST_SUBJECT_KEY = "nishi-memo-subject";
/** Thumbnails shown per memo in the list; the rest are behind "+n". */
const LIST_THUMBS = 4;

function formatMB(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb < 1 ? "1 MB 未満" : `約 ${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB`;
}

export function MemoPanel({ onGoToSubjects }: { onGoToSubjects: () => void }) {
  const { data, saveMemo, deleteMemo } = useStudyStore();
  const toast = useToast();
  // Remember the subject between visits, so the user doesn't have to pick it again.
  const [picked, setPicked] = useState<string | null>(() =>
    localStorage.getItem(LAST_SUBJECT_KEY),
  );
  const [editing, setEditing] = useState<{ memo: Memo; isNew: boolean } | null>(null);
  const [viewing, setViewing] = useState<{ ids: string[]; index: number } | null>(null);
  const [usage, setUsage] = useState<number | null>(null);

  const subject =
    data.subjects.find((s) => s.id === picked) ?? data.subjects[0] ?? undefined;
  const memos = data.memos
    .filter((m) => m.subjectId === subject?.id)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  useEffect(() => {
    let alive = true;
    storageUsage().then((u) => alive && setUsage(u));
    return () => {
      alive = false;
    };
  }, [data.memos]);

  function pick(id: string) {
    setPicked(id);
    localStorage.setItem(LAST_SUBJECT_KEY, id);
  }

  function startNew() {
    if (!subject) return;
    const now = Date.now();
    setEditing({
      isNew: true,
      memo: {
        id: crypto.randomUUID(),
        subjectId: subject.id,
        body: "",
        photoIds: [],
        createdAt: now,
        updatedAt: now,
      },
    });
  }

  if (!subject) {
    return (
      <section className="card flex flex-col items-center gap-5 py-10 text-center">
        <p className="text-ink-2">メモは科目ごとに書きます。まず科目を登録しましょう。</p>
        <button onClick={onGoToSubjects} className="btn-primary">
          科目を追加する
        </button>
      </section>
    );
  }

  if (editing) {
    return (
      <section className="card relative overflow-hidden">
        <span
          aria-hidden
          className="absolute inset-x-0 top-0 h-[3px]"
          style={{ background: subjectColor(subject) }}
        />
        <h2 className="heading mb-5">
          {subject.name}のメモを{editing.isNew ? "書く" : "編集"}
        </h2>
        <MemoForm
          initial={editing.memo}
          isNew={editing.isNew}
          subjectName={subject.name}
          onCancel={() => setEditing(null)}
          onSave={(memo) => {
            saveMemo(memo);
            toast(editing.isNew ? "メモを保存しました" : "メモを更新しました");
            setEditing(null);
          }}
          onDelete={() => {
            const original = editing.memo;
            deleteMemo(original.id);
            setEditing(null);
            toast("メモを削除しました", {
              label: "元に戻す",
              onClick: () => saveMemo(original),
            });
          }}
        />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <SubjectChips subjects={data.subjects} selectedId={subject.id} onSelect={pick} />

      <div className="flex items-center justify-between gap-3">
        <h2 className="heading flex items-center gap-2">
          <span className="string" style={{ background: subjectColor(subject) }} />
          {subject.name}のメモ
          <span className="font-normal text-ink-2">{memos.length} 件</span>
        </h2>
        {memos.length > 0 && (
          <button onClick={startNew} className="btn-secondary">
            ＋ メモを書く
          </button>
        )}
      </div>

      {memos.length === 0 && (
        <div className="card flex flex-col items-center gap-4 py-10 text-center">
          <p className="text-ink-2">{subject.name}のメモはまだありません。</p>
          <p className="text-sm text-ink-2">
            授業で大事だったところや、ノート・黒板の写真を残しておけます。
          </p>
          <button onClick={startNew} className="btn-primary">
            メモを書く
          </button>
        </div>
      )}

      {memos.map((m) => {
        const extra = m.photoIds.length - LIST_THUMBS;
        return (
          <article key={m.id} className="card flex flex-col gap-3">
            <p className="text-xs tracking-[0.06em] text-ink-2">
              {formatDate(m.updatedAt)} {formatTime(m.updatedAt)}
              {m.updatedAt !== m.createdAt && " 更新"}
            </p>
            {m.body && <p className="line-clamp-6 whitespace-pre-wrap">{m.body}</p>}
            {m.photoIds.length > 0 && (
              <ul className="grid grid-cols-4 gap-2">
                {m.photoIds.slice(0, LIST_THUMBS).map((id, i) => (
                  <li key={id} className="relative">
                    <PhotoThumb
                      id={id}
                      alt={`写真 ${i + 1}枚目`}
                      onOpen={() => setViewing({ ids: m.photoIds, index: i })}
                    />
                    {i === LIST_THUMBS - 1 && extra > 0 && (
                      <span
                        aria-hidden
                        className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-md bg-ink/55 text-sm text-surface"
                      >
                        +{extra}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {extra > 0 && <p className="sr-only">ほかに写真が {extra} 枚あります。</p>}
            <div className="-mx-3 -mb-2 flex">
              <button onClick={() => setEditing({ memo: m, isNew: false })} className="btn-link">
                編集
              </button>
            </div>
          </article>
        );
      })}

      <p className="text-xs leading-relaxed text-ink-2">
        メモと写真は、この端末のブラウザの中にだけ保存されます。ほかの端末とは共有されず、ブラウザのデータを消すと消えます。
        {usage !== null && ` 使用中の容量：${formatMB(usage)}`}
      </p>

      {viewing && (
        <PhotoViewer
          ids={viewing.ids}
          index={viewing.index}
          onIndex={(index) => setViewing((v) => (v ? { ...v, index } : v))}
          onClose={() => setViewing(null)}
        />
      )}
    </section>
  );
}
