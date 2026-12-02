import type { Question, QType } from './quiz';

export interface Group { n: number; type: QType; items: Question[]; marks: number; mixedMarks: boolean }

/** Consecutive questions of the same type form one "Q1/ Select the correct answer: ... / 4" block, like the school's quiz sheet. */
export function groupQuestions(qs: Question[]): Group[] {
  const out: Group[] = [];
  for (const q of qs) {
    const last = out[out.length - 1];
    if (last && last.type === q.type) last.items.push(q);
    else out.push({ n: out.length + 1, type: q.type, items: [q], marks: 0, mixedMarks: false });
  }
  for (const g of out) {
    g.marks = g.items.reduce((s, q) => s + (Number.isFinite(q.marks) ? q.marks : 0), 0);
    g.mixedMarks = new Set(g.items.map((q) => q.marks)).size > 1;
  }
  return out;
}

/** True when a fill-in or short question already shows its own blank, so no extra answer line is needed. */
export const hasInlineBlank = (text: string) => /(\.{3,}|…{2,}|_{3,}|…)/.test(text);
