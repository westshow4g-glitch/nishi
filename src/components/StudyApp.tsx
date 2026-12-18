"use client";

import {
  ViewTransition,
  addTransitionType,
  startTransition,
  use,
  useState,
} from "react";
import { browser } from "react-dom";
import { StudyStoreProvider } from "./store";
import { ToastProvider } from "./toast";
import { TimerPanel } from "./TimerPanel";
import { StatsPanel } from "./StatsPanel";
import { HistoryPanel } from "./HistoryPanel";
import { SubjectsPanel } from "./SubjectsPanel";
import { MemoPanel } from "./MemoPanel";
import { InstallGuide, usePwaSetup } from "./InstallGuide";

type Tab = "timer" | "memos" | "stats" | "history" | "subjects";

const TABS: { id: Tab; label: string }[] = [
  { id: "timer", label: "タイマー" },
  { id: "memos", label: "メモ" },
  { id: "stats", label: "分析" },
  { id: "history", label: "履歴" },
  { id: "subjects", label: "科目" },
];

export default function StudyApp() {
  // Records live in this browser's localStorage, so render only in the browser.
  use(browser("Study records are stored in localStorage."));
  const [tab, setTabState] = useState<Tab>("timer");
  usePwaSetup();

  /** Switches tabs as a transition, so the content slides in from the side of the new tab. */
  function setTab(next: Tab) {
    if (next === tab) return;
    const from = TABS.findIndex((t) => t.id === tab);
    const to = TABS.findIndex((t) => t.id === next);
    const go = () =>
      startTransition(() => {
        addTransitionType(to > from ? "tab-forward" : "tab-back");
        setTabState(next);
      });
    // A new tab opens at the top. Jump there first, so the slide starts from
    // the same place it ends and the underline moves straight across.
    if (window.scrollY > 0) {
      window.scrollTo({ top: 0, behavior: "instant" });
      requestAnimationFrame(go);
    } else go();
  }

  return (
    <StudyStoreProvider>
      <ToastProvider>
        <nav
          className="sticky top-0 z-20 bg-page"
          // Pinned during tab animations, so the sliding content never passes over it.
          style={{ viewTransitionName: "app-nav" }}
        >
          <div
            className="mx-auto flex max-w-2xl border-b-2 border-line px-2"
            role="tablist"
            onKeyDown={(e) => {
              // ← → move between tabs, as in the standard tabs pattern.
              if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
              const i = TABS.findIndex((t) => t.id === tab);
              const n =
                (i + (e.key === "ArrowRight" ? 1 : -1) + TABS.length) %
                TABS.length;
              setTab(TABS[n].id);
              e.currentTarget
                .querySelectorAll<HTMLElement>("[role=tab]")
                [n]?.focus();
            }}
          >
            {TABS.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setTab(t.id)}
                  className={`relative -mb-[2px] min-h-12 flex-1 text-sm tracking-[0.08em] active:bg-wash ${
                    active ? "font-medium text-ink" : "text-ink-2"
                  }`}
                >
                  {t.label}
                  {/* One underline, shared by name: it glides from the old tab to the new one. */}
                  {active && (
                    <ViewTransition
                      name="tab-indicator"
                      share="tab-indicator"
                      default="none"
                    >
                      <span
                        aria-hidden
                        className="absolute inset-x-0 bottom-0 h-[2px] bg-ink"
                      />
                    </ViewTransition>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
        <main className="mx-auto w-full max-w-2xl flex-1 overflow-x-clip px-4 pt-6 pb-24">
          <ViewTransition
            key={tab}
            enter={{
              "tab-forward": "tab-forward",
              "tab-back": "tab-back",
              default: "none",
            }}
            exit={{
              "tab-forward": "tab-forward",
              "tab-back": "tab-back",
              default: "none",
            }}
            default="none"
          >
            <div>
              {tab === "timer" && (
                <div className="flex flex-col gap-5">
                  <TimerPanel onGoToSubjects={() => setTab("subjects")} />
                  <InstallGuide />
                </div>
              )}
              {tab === "memos" && (
                <MemoPanel onGoToSubjects={() => setTab("subjects")} />
              )}
              {tab === "stats" && <StatsPanel />}
              {tab === "history" && <HistoryPanel />}
              {tab === "subjects" && (
                <div className="flex flex-col gap-5">
                  <SubjectsPanel />
                  <InstallGuide dismissible={false} />
                </div>
              )}
            </div>
          </ViewTransition>
        </main>
      </ToastProvider>
    </StudyStoreProvider>
  );
}
