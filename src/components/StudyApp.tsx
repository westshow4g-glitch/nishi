"use client";

import { use, useState } from "react";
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
  const [tab, setTab] = useState<Tab>("timer");
  usePwaSetup();

  return (
    <StudyStoreProvider>
      <ToastProvider>
        <nav className="sticky top-0 z-20 bg-page/90 backdrop-blur">
          <div className="mx-auto flex max-w-2xl px-2" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`min-h-12 flex-1 border-b-2 text-sm tracking-[0.08em] ${
                  tab === t.id ? "border-ink font-medium text-ink" : "border-line text-ink-2"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </nav>
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 pt-6 pb-24">
          {tab === "timer" && (
            <div className="flex flex-col gap-5">
              <TimerPanel onGoToSubjects={() => setTab("subjects")} />
              <InstallGuide />
            </div>
          )}
          {tab === "memos" && <MemoPanel onGoToSubjects={() => setTab("subjects")} />}
          {tab === "stats" && <StatsPanel />}
          {tab === "history" && <HistoryPanel />}
          {tab === "subjects" && (
            <div className="flex flex-col gap-5">
              <SubjectsPanel />
              <InstallGuide dismissible={false} />
            </div>
          )}
        </main>
      </ToastProvider>
    </StudyStoreProvider>
  );
}
