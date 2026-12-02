import { uid } from './storage';

export const BLOOM = ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'] as const;
export type Bloom = (typeof BLOOM)[number];
export type QType = 'mcq' | 'tf' | 'short' | 'fill' | 'essay';
export const QTYPES: QType[] = ['mcq', 'tf', 'short', 'fill', 'essay'];

export interface Question {
  id: string;
  type: QType;
  text: string;
  options: string[]; // mcq
  correct: number | null; // mcq: index of the right option
  tf: boolean | null; // true/false
  answer: string; // model answer for short / fill / essay
  marks: number;
  bloom: '' | Bloom;
  lines: number; // blank answer lines printed for short / essay
}

export type PaperKind = 'quiz' | 'midterm' | 'final' | 'review' | 'worksheet';
export const PAPER_KINDS: PaperKind[] = ['quiz', 'midterm', 'final', 'review', 'worksheet'];
/** Midterm and final exams get the school's examination cover sheet; quizzes, worksheets and review sheets use the school's quiz sheet. */
export const hasCoverPage = (k: PaperKind) => k === 'midterm' || k === 'final';
/** The school's two sections: general = national (Arabic curriculum), international. Language is chosen separately. */
export type Track = 'general' | 'international';

export interface Paper {
  id: string;
  title: string;
  kind: PaperKind;
  subject: string;
  grade: string;
  section: string;
  teacher: string;
  date: string;
  duration: string;
  term: string;
  year: string;
  department: string; // legacy (replaced by the section); kept so old papers still load
  principal: string; // empty = automatic from the grade
  hod: string; // head of department / academic supervisor; empty = automatic from the section
  vice: string; // vice principal for the quiz footer; empty = automatic
  stage: string; // the "( ... ) Section" on the exam cover; empty = automatic from the grade
  quizNo: string;
  pages: string; // number of pages of the exam, excluding the cover
  track: Track;
  instructions: string[];
  showNameLine: boolean;
  showScoreBox: boolean;
  version: '' | 'A' | 'B' | 'C' | 'D';
  lang: 'ar' | 'en';
  questions: Question[];
  updatedAt: number;
}

export const newQuestion = (type: QType = 'mcq'): Question => ({
  id: uid(), type, text: '', options: type === 'mcq' ? ['', '', '', ''] : [], correct: type === 'mcq' ? 0 : null,
  tf: type === 'tf' ? true : null, answer: '', marks: 1, bloom: '', lines: type === 'essay' ? 6 : 2,
});

export const newPaper = (kind: PaperKind = 'quiz', lang: 'ar' | 'en' = 'ar'): Paper => ({
  id: uid(), title: '', kind, subject: '', grade: '', section: '', teacher: '', date: '', duration: '', term: '', year: '', department: '', principal: '', hod: '', vice: '', stage: '', quizNo: '', pages: '',
  track: lang === 'en' ? 'international' : 'general', instructions: [], showNameLine: true,
  showScoreBox: kind !== 'worksheet', version: '', lang, questions: [], updatedAt: Date.now(),
});

/** Brings papers saved by an older version up to date (kinds were renamed, fields added). */
export function normalizePaper(raw: unknown): Paper {
  const r = (raw ?? {}) as Record<string, unknown> & Partial<Paper>;
  const kindMap: Record<string, PaperKind> = { exam: 'final', homework: 'worksheet' };
  const kind = (kindMap[String(r.kind)] ?? r.kind ?? 'quiz') as PaperKind;
  const lang = r.lang === 'en' ? 'en' : 'ar';
  const base = newPaper(PAPER_KINDS.includes(kind) ? kind : 'quiz', lang);
  const { showCover: _a, coverStyle: _b, useSchool: _c, ...rest } = r as Record<string, unknown>;
  void _a; void _b; void _c;
  return { ...base, ...(rest as Partial<Paper>), kind: base.kind, lang, track: r.track === 'international' || r.track === 'general' ? r.track : base.track, questions: Array.isArray(r.questions) ? (r.questions as Question[]) : [] };
}

export const totalMarks = (p: Pick<Paper, 'questions'>) => p.questions.reduce((s, q) => s + (Number.isFinite(q.marks) ? q.marks : 0), 0);

/** Problems the teacher should fix before printing. Returns i18n-free codes plus the question number. */
export type QuizIssue = { code: 'noText' | 'fewOptions' | 'emptyOption' | 'noCorrect' | 'noTf' | 'noMarks'; n: number };
export function checkQuestions(qs: Question[]): QuizIssue[] {
  const out: QuizIssue[] = [];
  qs.forEach((q, i) => {
    const n = i + 1;
    if (!q.text.trim()) out.push({ code: 'noText', n });
    if (q.type === 'mcq') {
      const filled = q.options.filter((o) => o.trim());
      if (q.options.length < 2) out.push({ code: 'fewOptions', n });
      else if (filled.length < q.options.length) out.push({ code: 'emptyOption', n });
      if (q.correct === null || q.correct < 0 || q.correct >= q.options.length) out.push({ code: 'noCorrect', n });
    }
    if (q.type === 'tf' && q.tf === null) out.push({ code: 'noTf', n });
    if (!(q.marks > 0)) out.push({ code: 'noMarks', n });
  });
  return out;
}

/* ---------- seeded shuffle for exam versions A/B/C/D ---------- */
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled<T>(arr: T[], rnd: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Version '' keeps the teacher's order. A/B/C/D reorder questions and MCQ options deterministically, remapping the answer key. */
export function applyVersion(p: Paper): Question[] {
  if (!p.version) return p.questions;
  const rnd = mulberry32(hash(p.id + p.version));
  const qs = shuffled(p.questions, rnd);
  return qs.map((q) => {
    if (q.type !== 'mcq' || q.correct === null) return q;
    const order = shuffled(q.options.map((_, i) => i), rnd);
    return { ...q, options: order.map((i) => q.options[i]), correct: order.indexOf(q.correct) };
  });
}

/* ---------- import questions from plain text (e.g. pasted from ChatGPT / Gemini) ---------- */
const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const toLatinDigits = (s: string) => s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)));
const OPT_LETTERS = ['a', 'b', 'c', 'd', 'e', 'f'];
const AR_LETTERS = ['أ', 'ب', 'ج', 'د', 'هـ', 'و'];

const Q_START = /^\s*(?:#+\s*)?(?:Q(?:uestion)?\s*)?(\d{1,3})\s*[.)\-–:]\s*(.*)$/i;
const OPT_START = /^\s*(?:[-*]\s*)?([a-fA-F]|أ|ب|ج|د|هـ|ه|و|[1-6])\s*[.)\-–]\s+(.*)$/;
const ANS_START = /^\s*(?:\*\*)?(?:answer|ans|correct answer|الإجابة الصحيحة|الإجابة|الاجابة|الجواب)(?:\*\*)?\s*[:：]\s*(.*)$/i;
const TAGS: [RegExp, QType][] = [
  [/^\s*\[\s*(t\s*\/\s*f|tf|true\s*\/\s*false|صح\s*\/\s*خطأ|صح\s*أو\s*خطأ)\s*\]\s*/i, 'tf'],
  [/^\s*\[\s*(short|قصير|إجابة قصيرة)\s*\]\s*/i, 'short'],
  [/^\s*\[\s*(essay|مقالي|مقال)\s*\]\s*/i, 'essay'],
  [/^\s*\[\s*(fill|blank|أكمل|املأ الفراغ)\s*\]\s*/i, 'fill'],
  [/^\s*\[\s*(mcq|multiple|اختيار من متعدد|اختيار)\s*\]\s*/i, 'mcq'],
];
const TRUE_WORDS = ['true', 't', 'yes', 'صح', 'صحيحة', 'صواب', '✓'];
const FALSE_WORDS = ['false', 'f', 'no', 'خطأ', 'خاطئة', 'خطا', '✗'];

function letterIndex(token: string): number {
  const t = token.trim().replace(/[.)]/g, '');
  const l = t.toLowerCase();
  const i = OPT_LETTERS.indexOf(l);
  if (i >= 0) return i;
  const a = AR_LETTERS.indexOf(t === 'ه' ? 'هـ' : t);
  if (a >= 0) return a;
  const n = Number(toLatinDigits(t));
  return Number.isInteger(n) && n >= 1 && n <= 6 ? n - 1 : -1;
}

export interface ImportResult { questions: Question[]; warnings: { n: number; code: 'noAnswer' | 'badAnswer' | 'noOptions' }[] }

export function parseQuestions(raw: string): ImportResult {
  const lines = toLatinDigits(raw.replace(/\r/g, '')).split('\n');
  type Draft = { text: string[]; options: string[]; answer: string; tag: QType | null; marks: number };
  const drafts: Draft[] = [];
  let cur: Draft | null = null;
  for (const line of lines) {
    if (!line.trim()) continue;
    const ans = line.match(ANS_START);
    if (ans && cur) { cur.answer = ans[1].trim(); continue; }
    const q = line.match(Q_START);
    // "2." right after question 1 is the next question; digit-labelled options (1. 2. 3.) only count when the number is NOT the next question number.
    const isNextNumber = q ? drafts.length === 0 || Number(q[1]) === drafts.length + 1 : false;
    if (q && (isNextNumber || !(cur && cur.options.length && !cur.answer && OPT_START.test(line)))) {
      cur = { text: [q[2].trim()], options: [], answer: '', tag: null, marks: 1 };
      drafts.push(cur);
      continue;
    }
    if (!cur) continue;
    const opt = line.match(OPT_START);
    if (opt && !cur.answer) { cur.options.push(opt[2].trim()); continue; }
    if (cur.options.length === 0 && !cur.answer) cur.text.push(line.trim());
    else if (cur.options.length > 0 && !cur.answer) cur.options[cur.options.length - 1] += ' ' + line.trim();
    else cur.answer += ' ' + line.trim();
  }
  const warnings: ImportResult['warnings'] = [];
  const questions = drafts.map((d, idx): Question => {
    let text = d.text.join(' ').replace(/\s+/g, ' ').trim();
    for (const [re, t] of TAGS) { const m = text.match(re); if (m) { d.tag = t; text = text.replace(re, ''); break; } }
    const mk = text.match(/[(\[]\s*(\d+(?:\.\d+)?)\s*(?:marks?|points?|pts?|درجات?|علامات?)?\s*[)\]]\s*$/i);
    if (mk && /marks?|points?|pts?|درجات?|علامات?/i.test(mk[0])) { d.marks = Number(mk[1]); text = text.replace(mk[0], '').trim(); }
    const n = idx + 1;
    const ansLower = d.answer.toLowerCase().replace(/[.\s]+$/g, '');
    const isTf = d.tag === 'tf' || (!d.tag && d.options.length === 0 && (TRUE_WORDS.includes(ansLower) || FALSE_WORDS.includes(ansLower)));
    const base = { ...newQuestion(), id: uid(), text, marks: d.marks > 0 ? d.marks : 1 };
    if (isTf) {
      const tf = TRUE_WORDS.includes(ansLower) ? true : FALSE_WORDS.includes(ansLower) ? false : null;
      if (!d.answer) warnings.push({ n, code: 'noAnswer' }); else if (tf === null) warnings.push({ n, code: 'badAnswer' });
      return { ...base, type: 'tf', options: [], correct: null, tf: tf ?? true };
    }
    if (d.options.length >= 2 && (!d.tag || d.tag === 'mcq')) {
      const firstToken = d.answer.match(/^\(?\s*([A-Fa-f]|أ|ب|ج|د|هـ|ه|و|[1-6])\s*[.)]?(?:\s|$)/);
      let correct = firstToken ? letterIndex(firstToken[1]) : -1;
      if (correct < 0 || correct >= d.options.length) {
        const byText = d.options.findIndex((o) => o.trim() && d.answer.toLowerCase().includes(o.trim().toLowerCase()));
        correct = byText;
      }
      if (!d.answer) warnings.push({ n, code: 'noAnswer' }); else if (correct < 0) warnings.push({ n, code: 'badAnswer' });
      return { ...base, type: 'mcq', options: d.options, correct: correct >= 0 ? correct : 0 };
    }
    if (d.tag === 'mcq') warnings.push({ n, code: 'noOptions' });
    const type: QType = d.tag === 'essay' ? 'essay' : d.tag === 'fill' ? 'fill' : 'short';
    if (!d.answer && type !== 'essay') warnings.push({ n, code: 'noAnswer' });
    return { ...base, type, options: [], correct: null, tf: null, answer: d.answer.trim(), lines: type === 'essay' ? 6 : 2 };
  });
  return { questions: questions.filter((q) => q.text), warnings };
}
