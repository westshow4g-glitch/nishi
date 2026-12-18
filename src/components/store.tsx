"use client";

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { MAX_SUBJECTS, type Session, type StudyData, type Subject } from "@/lib/types";

const STORAGE_KEY = "nishi-study-v1";

function newId(): string {
  return crypto.randomUUID();
}

function defaultData(): StudyData {
  return {
    subjects: [
      { id: newId(), name: "英語", colorSlot: 0 },
      { id: newId(), name: "数学", colorSlot: 1 },
      { id: newId(), name: "国語", colorSlot: 2 },
    ],
    sessions: [],
    running: null,
  };
}

function load(): StudyData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultData();
    const parsed = JSON.parse(raw) as Partial<StudyData>;
    return {
      subjects: parsed.subjects ?? [],
      sessions: parsed.sessions ?? [],
      running: parsed.running ?? null,
    };
  } catch {
    return defaultData();
  }
}

type Actions = {
  addSubject: (name: string) => void;
  renameSubject: (id: string, name: string) => void;
  deleteSubject: (id: string) => void;
  startTimer: (subjectId: string, start: number) => void;
  setRunningMemo: (memo: string) => void;
  cancelTimer: () => void;
  /** Saves the running timer as a session ending at `end` and returns it. */
  finishTimer: (end: number) => Session | null;
  addSession: (session: Omit<Session, "id">) => void;
  updateSession: (session: Session) => void;
  deleteSession: (id: string) => void;
  /** Puts back a deleted session (for "元に戻す"). */
  restoreSession: (session: Session) => void;
};

type Store = { data: StudyData } & Actions;

const StoreContext = createContext<Store | null>(null);

/** Must render in the browser only: it reads localStorage on first render. */
export function StudyStoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<StudyData>(load);
  const dataRef = useRef(data);

  useEffect(() => {
    dataRef.current = data;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }, [data]);

  // Keep several open tabs in step.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setData(load());
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const actions = useMemo<Actions>(
    () => ({
      addSubject(name) {
        setData((d) => {
          if (d.subjects.length >= MAX_SUBJECTS) return d;
          const used = new Set(d.subjects.map((s) => s.colorSlot));
          let slot = 0;
          while (used.has(slot)) slot++;
          const subject: Subject = { id: newId(), name, colorSlot: slot };
          return { ...d, subjects: [...d.subjects, subject] };
        });
      },
      renameSubject(id, name) {
        setData((d) => ({
          ...d,
          subjects: d.subjects.map((s) => (s.id === id ? { ...s, name } : s)),
        }));
      },
      deleteSubject(id) {
        setData((d) => ({
          subjects: d.subjects.filter((s) => s.id !== id),
          sessions: d.sessions.filter((s) => s.subjectId !== id),
          running: d.running?.subjectId === id ? null : d.running,
        }));
      },
      startTimer(subjectId, start) {
        setData((d) => ({ ...d, running: { subjectId, start, memo: "" } }));
      },
      setRunningMemo(memo) {
        setData((d) => (d.running ? { ...d, running: { ...d.running, memo } } : d));
      },
      cancelTimer() {
        setData((d) => ({ ...d, running: null }));
      },
      finishTimer(end) {
        const running = dataRef.current.running;
        if (!running) return null;
        const created: Session = {
          id: newId(),
          subjectId: running.subjectId,
          start: running.start,
          end: Math.max(end, running.start),
          memo: running.memo,
        };
        setData((d) => ({ ...d, sessions: [...d.sessions, created], running: null }));
        return created;
      },
      addSession(session) {
        setData((d) => ({ ...d, sessions: [...d.sessions, { ...session, id: newId() }] }));
      },
      updateSession(session) {
        setData((d) => ({
          ...d,
          sessions: d.sessions.map((s) => (s.id === session.id ? session : s)),
        }));
      },
      deleteSession(id) {
        setData((d) => ({ ...d, sessions: d.sessions.filter((s) => s.id !== id) }));
      },
      restoreSession(session) {
        setData((d) =>
          d.sessions.some((s) => s.id === session.id)
            ? d
            : { ...d, sessions: [...d.sessions, session] },
        );
      },
    }),
    [],
  );

  const store = useMemo(() => ({ data, ...actions }), [data, actions]);
  return <StoreContext value={store}>{children}</StoreContext>;
}

export function useStudyStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStudyStore must be used inside StudyStoreProvider");
  return store;
}

/** Current time, refreshed every `intervalMs`. Browser-only tree. */
export function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
