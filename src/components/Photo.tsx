"use client";

import { useEffect, useState } from "react";
import { getPhoto, type PhotoKind } from "@/lib/photos";

type PhotoState = { key: string; url: string | null };

/** Object URL for a stored photo: undefined while loading, null if it is gone. */
export function usePhotoUrl(id: string, kind: PhotoKind): string | null | undefined {
  const key = `${kind}:${id}`;
  const [state, setState] = useState<PhotoState | null>(null);

  useEffect(() => {
    let alive = true;
    let url: string | null = null;
    getPhoto(id, kind)
      .then((blob) => {
        if (!alive) return;
        url = blob ? URL.createObjectURL(blob) : null;
        setState({ key, url });
      })
      .catch(() => alive && setState({ key, url: null }));
    return () => {
      alive = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [id, kind, key]);

  return state?.key === key ? state.url : undefined;
}

/** A square thumbnail that opens the photo when tapped. */
export function PhotoThumb({
  id,
  alt,
  onOpen,
}: {
  id: string;
  alt: string;
  onOpen: () => void;
}) {
  const url = usePhotoUrl(id, "thumb");
  return (
    <button
      type="button"
      onClick={onOpen}
      disabled={url === null}
      aria-label={`${alt}を大きく表示`}
      className="block aspect-square w-full overflow-hidden rounded-md bg-sunken"
    >
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element -- local blob URL; next/image cannot optimise it
        <img src={url} alt={alt} className="h-full w-full object-cover" />
      ) : url === null ? (
        <span className="flex h-full items-center justify-center p-1 text-xs text-ink-2">
          写真が見つかりません
        </span>
      ) : null}
    </button>
  );
}
