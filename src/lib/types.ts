export type Subject = {
  id: string;
  name: string;
  /** 0-7: index into the fixed categorical palette. Never reused while the subject exists. */
  colorSlot: number;
};

export type Session = {
  id: string;
  subjectId: string;
  /** epoch ms */
  start: number;
  /** epoch ms */
  end: number;
  memo: string;
};

export type RunningTimer = {
  subjectId: string;
  start: number;
  memo: string;
};

/** A note for one subject. Photos live in IndexedDB (src/lib/photos.ts), keyed by id. */
export type Memo = {
  id: string;
  subjectId: string;
  body: string;
  photoIds: string[];
  /** epoch ms */
  createdAt: number;
  /** epoch ms */
  updatedAt: number;
};

export type StudyData = {
  subjects: Subject[];
  sessions: Session[];
  memos: Memo[];
  running: RunningTimer | null;
};

export const MAX_PHOTOS_PER_MEMO = 12;

export const MAX_SUBJECTS = 8;

export function subjectColor(subject: Subject | undefined): string {
  if (!subject) return "var(--ink-2)";
  return `var(--series-${subject.colorSlot + 1})`;
}
