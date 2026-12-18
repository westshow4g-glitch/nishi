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

export type StudyData = {
  subjects: Subject[];
  sessions: Session[];
  running: RunningTimer | null;
};

export const MAX_SUBJECTS = 8;

export function subjectColor(subject: Subject | undefined): string {
  if (!subject) return "var(--ink-2)";
  return `var(--series-${subject.colorSlot + 1})`;
}
