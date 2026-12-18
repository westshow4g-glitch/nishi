"use client";

import { useRef, useState } from "react";
import { PhotoThumb } from "./Photo";
import { PhotoViewer } from "./PhotoViewer";
import { deletePhotos, savePhoto } from "@/lib/photos";
import { MAX_PHOTOS_PER_MEMO, type Memo } from "@/lib/types";

export function MemoForm({
  initial,
  isNew,
  subjectName,
  onSave,
  onCancel,
  onDelete,
}: {
  initial: Memo;
  isNew: boolean;
  subjectName: string;
  onSave: (memo: Memo) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [body, setBody] = useState(initial.body);
  const [photoIds, setPhotoIds] = useState(initial.photoIds);
  const [busy, setBusy] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [viewing, setViewing] = useState<number | null>(null);
  // Photos stored during this edit; dropped again if the edit is cancelled.
  const added = useRef<string[]>([]);
  const cameraInput = useRef<HTMLInputElement>(null);
  const albumInput = useRef<HTMLInputElement>(null);

  const room = MAX_PHOTOS_PER_MEMO - photoIds.length;

  async function addFiles(files: FileList | null) {
    if (!files || files.length === 0) return;
    setError(null);
    const list = Array.from(files).slice(0, Math.max(0, room));
    const skipped = files.length - list.length;
    setBusy((n) => n + list.length);
    let failed = 0;
    for (const file of list) {
      try {
        const id = await savePhoto(file);
        added.current.push(id);
        setPhotoIds((ids) => [...ids, id]);
      } catch {
        failed++;
      } finally {
        setBusy((n) => n - 1);
      }
    }
    if (failed > 0) {
      setError(
        `写真を ${failed} 枚読み込めませんでした。別の写真を選ぶか、JPEG か PNG の形式で保存し直してから選んでください。端末の空き容量が少ない場合も保存できません。`,
      );
    } else if (skipped > 0) {
      setError(`写真は 1 つのメモに ${MAX_PHOTOS_PER_MEMO} 枚までです。${skipped} 枚は追加しませんでした。`);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy > 0) return;
    if (!body.trim() && photoIds.length === 0) {
      setError("メモの文章か写真を、どちらか 1 つ以上入れてください。");
      return;
    }
    // Photos taken out of the memo are freed once it is saved.
    const removed = initial.photoIds.filter((id) => !photoIds.includes(id));
    deletePhotos(removed).catch(() => {});
    onSave({ ...initial, body: body.trim(), photoIds, updatedAt: Date.now() });
  }

  function cancel() {
    deletePhotos(added.current).catch(() => {});
    onCancel();
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <label className="flex flex-col gap-1 text-sm text-ink-2">
        メモ
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          rows={6}
          placeholder={`例：${subjectName}の授業で大事だったところ、まちがえた問題、覚えること`}
          className="field text-ink"
        />
      </label>

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm text-ink-2">
          写真（{photoIds.length} / {MAX_PHOTOS_PER_MEMO} 枚）
        </legend>
        {photoIds.length > 0 && (
          <ul className="grid grid-cols-3 gap-3">
            {photoIds.map((id, i) => (
              <li key={id} className="flex flex-col gap-1">
                <PhotoThumb id={id} alt={`写真 ${i + 1}枚目`} onOpen={() => setViewing(i)} />
                <button
                  type="button"
                  onClick={() => setPhotoIds((ids) => ids.filter((x) => x !== id))}
                  aria-label={`写真 ${i + 1}枚目をメモから外す`}
                  className="btn-link justify-center text-xs"
                >
                  外す
                </button>
              </li>
            ))}
          </ul>
        )}
        {busy > 0 && (
          <p role="status" className="text-sm text-ink-2">
            写真を準備しています…（残り {busy} 枚）
          </p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => cameraInput.current?.click()}
            disabled={room <= 0}
            className="btn-secondary"
          >
            カメラで撮る
          </button>
          <button
            type="button"
            onClick={() => albumInput.current?.click()}
            disabled={room <= 0}
            className="btn-secondary"
          >
            アルバムから選ぶ
          </button>
        </div>
        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <input
          ref={albumInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            void addFiles(e.target.files);
            e.target.value = "";
          }}
        />
        <p className="text-xs text-ink-2">
          写真は小さくしてから、この端末の中にだけ保存します。
        </p>
      </fieldset>

      {error && (
        <p role="alert" className="text-sm text-critical">
          {error}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        <button type="submit" disabled={busy > 0} className="btn-primary sm:w-40">
          {busy > 0 ? "写真を準備中…" : "保存"}
        </button>
        <button type="button" onClick={cancel} className="btn-ghost">
          キャンセル
        </button>
      </div>

      {/* Kept apart from 保存 so it is not tapped by mistake; can be undone. */}
      {!isNew && onDelete && (
        <div className="border-t border-line pt-3 text-center">
          <button type="button" onClick={onDelete} className="btn-link text-critical">
            このメモを削除
          </button>
        </div>
      )}

      {viewing !== null && photoIds.length > 0 && (
        <PhotoViewer
          ids={photoIds}
          index={Math.min(viewing, photoIds.length - 1)}
          onIndex={setViewing}
          onClose={() => setViewing(null)}
        />
      )}
    </form>
  );
}
