"use client";

import { useEffect, useRef } from "react";
import { usePhotoUrl } from "./Photo";

/** Full-screen view of one memo's photos, with previous / next. */
export function PhotoViewer({
  ids,
  index,
  onIndex,
  onClose,
}: {
  ids: string[];
  index: number;
  onIndex: (i: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const url = usePhotoUrl(ids[index], "full");
  const many = ids.length > 1;
  const prev = () => onIndex((index - 1 + ids.length) % ids.length);
  const next = () => onIndex((index + 1) % ids.length);

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onKeyDown={(e) => {
        if (!many) return;
        if (e.key === "ArrowLeft") prev();
        if (e.key === "ArrowRight") next();
      }}
      aria-label={`写真 ${index + 1} / ${ids.length}`}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-viewer p-0 text-viewer-ink backdrop:bg-black/80"
    >
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between px-2 pt-2">
          <span className="px-3 text-sm">
            {index + 1} / {ids.length}
          </span>
          <button
            onClick={() => ref.current?.close()}
            className="min-h-11 rounded-lg px-4 text-sm hover:bg-white/10"
          >
            閉じる
          </button>
        </div>
        <div className="flex min-h-0 flex-1 items-center justify-center p-2">
          {url ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob URL
            <img
              src={url}
              alt={`写真 ${index + 1}枚目`}
              className="max-h-full max-w-full object-contain"
            />
          ) : (
            <p className="text-sm">{url === null ? "写真が見つかりません" : "読み込み中…"}</p>
          )}
        </div>
        {many && (
          <div className="flex justify-between gap-2 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
            <button onClick={prev} className="min-h-12 flex-1 rounded-lg text-sm hover:bg-white/10">
              ← 前へ
            </button>
            <button onClick={next} className="min-h-12 flex-1 rounded-lg text-sm hover:bg-white/10">
              次へ →
            </button>
          </div>
        )}
      </div>
    </dialog>
  );
}
