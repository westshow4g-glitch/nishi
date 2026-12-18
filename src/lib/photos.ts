/*
 * Memo photos, kept on this device in IndexedDB (localStorage is too small
 * for images). Each photo is stored twice: a reduced copy for viewing and a
 * small thumbnail for lists. Nothing is uploaded anywhere.
 */

const DB_NAME = "nishi-photos";
const STORE = "photos";
const VERSION = 1;

/** Long edge in px. Phone photos are ~4000px; 1600 keeps text on a page readable. */
const FULL_EDGE = 1600;
const THUMB_EDGE = 400;

/** Unreferenced photos younger than this are kept: a memo may still be open in another tab. */
const ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000;

export type PhotoKind = "full" | "thumb";

type PhotoRecord = {
  id: string;
  full: Blob;
  thumb: Blob;
  createdAt: number;
};

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE, { keyPath: "id" });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => {
      dbPromise = null;
      reject(req.error);
    };
  });
  return dbPromise;
}

function done<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore<T>(
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => Promise<T>,
): Promise<T> {
  const db = await openDb();
  const tx = db.transaction(STORE, mode);
  const finished = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error ?? new Error("transaction aborted"));
  });
  const result = await fn(tx.objectStore(STORE));
  await finished;
  return result;
}

function loadImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  // <img> applies the photo's EXIF rotation, so portrait shots stay upright.
  return img.decode().then(
    () => {
      URL.revokeObjectURL(url);
      return img;
    },
    (e) => {
      URL.revokeObjectURL(url);
      throw e;
    },
  );
}

function shrink(img: HTMLImageElement, edge: number, quality: number): Promise<Blob> {
  const scale = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("canvas unavailable"));
  ctx.fillStyle = "#fff"; // JPEG has no transparency
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return new Promise((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error("encode failed"))),
      "image/jpeg",
      quality,
    ),
  );
}

/** Shrinks a picked image and stores it. Returns the new photo's id. */
export async function savePhoto(file: Blob): Promise<string> {
  const img = await loadImage(file);
  const [full, thumb] = await Promise.all([
    shrink(img, FULL_EDGE, 0.82),
    shrink(img, THUMB_EDGE, 0.72),
  ]);
  const record: PhotoRecord = { id: crypto.randomUUID(), full, thumb, createdAt: Date.now() };
  await withStore("readwrite", (s) => done(s.put(record)));
  // Ask the browser not to clear the photos when space runs low (no prompt in most browsers).
  void navigator.storage?.persist?.().catch(() => {});
  return record.id;
}

export async function getPhoto(id: string, kind: PhotoKind): Promise<Blob | undefined> {
  const record = await withStore("readonly", (s) =>
    done(s.get(id) as IDBRequest<PhotoRecord | undefined>),
  );
  return record?.[kind];
}

export async function deletePhotos(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  await withStore("readwrite", async (s) => {
    await Promise.all(ids.map((id) => done(s.delete(id))));
  });
}

/** Deletes photos no memo uses any more (deleted memos, abandoned drafts). */
export async function removeOrphanPhotos(inUse: Set<string>): Promise<void> {
  const cutoff = Date.now() - ORPHAN_GRACE_MS;
  await withStore("readwrite", (s) => {
    const cursorReq = s.openCursor();
    return new Promise<void>((resolve, reject) => {
      cursorReq.onerror = () => reject(cursorReq.error);
      cursorReq.onsuccess = () => {
        const cursor = cursorReq.result;
        if (!cursor) return resolve();
        const r = cursor.value as PhotoRecord;
        if (!inUse.has(r.id) && r.createdAt < cutoff) cursor.delete();
        cursor.continue();
      };
    });
  });
}

/** Bytes this site stores on the device (all data, photos included), if the browser says. */
export async function storageUsage(): Promise<number | null> {
  try {
    const est = await navigator.storage?.estimate?.();
    return est?.usage ?? null;
  } catch {
    return null;
  }
}
