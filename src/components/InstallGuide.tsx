"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

/*
 * Explains how to put the app on the home screen. Started from there it
 * opens full-screen, works offline, and Safari no longer clears its data
 * after a week without visits.
 */

type InstallPromptEvent = Event & { prompt: () => Promise<void> };

// Chrome / Edge on Android fire this once, early, so listen at module load.
let deferred: InstallPromptEvent | null = null;
const listeners = new Set<() => void>();
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as InstallPromptEvent;
    listeners.forEach((l) => l());
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    listeners.forEach((l) => l());
  });
}
function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

const DISMISS_KEY = "nishi-install-guide-dismissed";

export function isStandalone(): boolean {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function isIOS(): boolean {
  return (
    /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    // iPadOS reports itself as a Mac
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

/** Registers the service worker (production builds only) and, once installed, asks to keep data. */
export function usePwaSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {});
    // Files loaded before the worker took over were not saved by it; hand it the list.
    navigator.serviceWorker.ready.then((reg) => {
      const urls = performance
        .getEntriesByType("resource")
        .map((e) => e.name)
        .filter((u) => u.startsWith(`${location.origin}/_next/static/`));
      reg.active?.postMessage({ type: "cache-urls", urls });
    });
    if (isStandalone()) navigator.storage?.persist?.().catch(() => {});
  }, []);
}

export function InstallGuide({ dismissible = true }: { dismissible?: boolean }) {
  const prompt = useSyncExternalStore(subscribe, () => deferred, () => null);
  const [standalone] = useState(isStandalone);
  const [ios] = useState(isIOS);
  const [dismissed, setDismissed] = useState(
    () => dismissible && localStorage.getItem(DISMISS_KEY) === "1",
  );

  if (standalone || dismissed) return null;

  return (
    <section className="card flex flex-col gap-3" aria-labelledby="install-heading">
      <h2 id="install-heading" className="heading">
        ホーム画面に追加しませんか？
      </h2>
      <p className="text-sm text-ink-2">
        ホーム画面から開くと、アプリのように全画面で使えて、電波がなくても開けます。記録も消えにくくなります。
      </p>
      {prompt ? (
        <button
          onClick={async () => {
            await prompt.prompt();
            deferred = null;
            listeners.forEach((l) => l());
          }}
          className="btn-primary"
        >
          ホーム画面に追加
        </button>
      ) : ios ? (
        <ol className="flex list-decimal flex-col gap-1 pl-5 text-sm">
          <li>Safari の画面下（または上）にある共有ボタン（四角から矢印が出ている形）をタップ</li>
          <li>メニューを下へスクロールして「ホーム画面に追加」をタップ</li>
          <li>右上の「追加」をタップ</li>
        </ol>
      ) : (
        <p className="text-sm">
          ブラウザのメニュー（︙ など）から「ホーム画面に追加」または「アプリをインストール」を選んでください。
        </p>
      )}
      {dismissible && (
        <div className="-mx-3 -mb-2 flex">
          <button
            onClick={() => {
              localStorage.setItem(DISMISS_KEY, "1");
              setDismissed(true);
            }}
            className="btn-link"
          >
            今はしない
          </button>
        </div>
      )}
      {dismissible && <p className="sr-only">あとで「科目」タブから、もう一度この案内を見られます。</p>}
    </section>
  );
}
