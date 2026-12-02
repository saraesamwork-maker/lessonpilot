/* Class results analysis. Pure functions: everything runs in the browser, nothing is uploaded. */

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const latin = (s: string) => s.replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/٫/g, '.').replace(/٬/g, '');

/** Splits pasted text / CSV into rows. Delimiter is detected (tab from Excel, comma or semicolon from CSV). */
export function parseTable(raw: string): string[][] {
  const text = raw.replace(/^﻿/, '').replace(/\r\n?/g, '\n').trim();
  if (!text) return [];
  const first = text.split('\n')[0];
  const count = (c: string) => first.split(c).length - 1;
  const delim = count('\t') > 0 ? '\t' : count(';') > count(',') ? ';' : ',';
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (ch === '"') quoted = false; else cell += ch;
    } else if (ch === '"' && cell === '') quoted = true;
    else if (ch === delim) { row.push(cell.trim()); cell = ''; }
    else if (ch === '\n') { row.push(cell.trim()); rows.push(row); row = []; cell = ''; }
    else cell += ch;
  }
  row.push(cell.trim()); rows.push(row);
  return rows.filter((r) => r.some((c) => c !== ''));
}

export function toNumber(s: string): number | null {
  const t = latin(s).replace(/\s/g, '').replace(/,(?=\d{1,2}$)/, '.').replace(/,/g, '');
  if (t === '' || !/^-?\d+(\.\d+)?$/.test(t)) return null;
  return Number(t);
}

export interface Dataset {
  questions: { name: string; max: number }[];
  students: { id: string; scores: number[] }[];
  excluded: { id: string; reason: 'absent' | 'empty' | 'negative' }[];
  maxFromFile: boolean;
}

const MAX_LABELS = /^(max|maximum|full|full marks|total marks|الدرجة|الدرجة العظمى|العظمى|الدرجة الكلية|النهاية العظمى)$/i;
const ABSENT = /^(abs|absent|a|غ|غائب|غائبة|غياب|—|-)$/i;

export function buildDataset(rows: string[][]): Dataset | { error: 'tooFew' | 'noQuestions' } {
  if (rows.length < 2) return { error: 'tooFew' };
  const header = rows[0];
  const qCount = header.length - 1;
  if (qCount < 1) return { error: 'noQuestions' };
  const questions = header.slice(1).map((h, i) => ({ name: h || `Q${i + 1}`, max: 0 }));
  let body = rows.slice(1);
  let maxFromFile = false;
  if (body.length && MAX_LABELS.test(body[0][0] ?? '')) {
    const nums = body[0].slice(1).map(toNumber);
    if (nums.every((n) => n !== null && n > 0)) { nums.forEach((n, i) => (questions[i].max = n as number)); maxFromFile = true; body = body.slice(1); }
  }
  const students: Dataset['students'] = [];
  const excluded: Dataset['excluded'] = [];
  body.forEach((r, i) => {
    const id = r[0] || `#${i + 1}`;
    const cells = Array.from({ length: qCount }, (_, k) => r[k + 1] ?? '');
    if (cells.every((c) => c === '')) { excluded.push({ id, reason: 'empty' }); return; }
    if (cells.some((c) => ABSENT.test(c.trim())) && cells.every((c) => c === '' || ABSENT.test(c.trim()))) { excluded.push({ id, reason: 'absent' }); return; }
    const nums = cells.map((c) => (c === '' ? 0 : toNumber(c)));
    if (nums.some((n) => n === null)) { excluded.push({ id, reason: 'absent' }); return; }
    if ((nums as number[]).some((n) => n < 0)) { excluded.push({ id, reason: 'negative' }); return; }
    students.push({ id, scores: nums as number[] });
  });
  if (!maxFromFile) questions.forEach((q, i) => (q.max = Math.max(1, Math.ceil(Math.max(0, ...students.map((s) => s.scores[i]))))));
  return { questions, students, excluded, maxFromFile };
}

/** Scores above an item's max are clamped for analysis and reported. */
export function clampScores(ds: Dataset): { ds: Dataset; clamped: number } {
  let clamped = 0;
  const students = ds.students.map((s) => ({ ...s, scores: s.scores.map((v, i) => { if (v > ds.questions[i].max) { clamped++; return ds.questions[i].max; } return v; }) }));
  return { ds: { ...ds, students }, clamped };
}

const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
const mean = (a: number[]) => (a.length ? sum(a) / a.length : 0);
const variance = (a: number[], sample = true) => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return sum(a.map((x) => (x - m) ** 2)) / (sample ? a.length - 1 : a.length);
};
export const median = (a: number[]) => {
  if (!a.length) return 0;
  const s = a.slice().sort((x, y) => x - y), h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};

export type ItemFlag = 'hard' | 'easy' | 'lowDisc' | 'negDisc' | null;
export type Level = 'support' | 'core' | 'challenge';

export interface Analysis {
  n: number;
  totalMax: number;
  mean: number; median: number; sd: number; min: number; max: number; // in percent
  passRate: number; // fraction at or above pass %
  bands: { label: '90' | '80' | '70' | '60' | '0'; count: number }[];
  items: { name: string; max: number; mean: number; p: number; disc: number | null; flag: ItemFlag }[];
  alpha: number | null;
  students: { id: string; total: number; pct: number; rank: number; level: Level; weak: number[] }[];
  reteach: { item: number; students: string[] }[];
  discNeedsMore: boolean;
}

export function analyze(ds: Dataset, passPct = 50): Analysis {
  const n = ds.students.length;
  const k = ds.questions.length;
  const totalMax = sum(ds.questions.map((q) => q.max));
  const totals = ds.students.map((s) => sum(s.scores));
  const pct = totals.map((t) => (totalMax ? (t / totalMax) * 100 : 0));
  const sorted = totals.map((_, i) => i).sort((a, b) => totals[b] - totals[a]);
  const grp = Math.max(1, Math.ceil(n * 0.27));
  const upper = sorted.slice(0, grp), lower = sorted.slice(-grp);
  const discOk = n >= 10;

  const items = ds.questions.map((q, i) => {
    const col = ds.students.map((s) => s.scores[i]);
    const m = mean(col), p = q.max ? m / q.max : 0;
    let disc: number | null = null;
    if (discOk && q.max) disc = (mean(upper.map((s) => ds.students[s].scores[i])) - mean(lower.map((s) => ds.students[s].scores[i]))) / q.max;
    let flag: ItemFlag = null;
    if (disc !== null && disc < 0) flag = 'negDisc';
    else if (p < 0.3) flag = 'hard';
    else if (p > 0.9) flag = 'easy';
    else if (disc !== null && disc < 0.2) flag = 'lowDisc';
    return { name: q.name, max: q.max, mean: m, p, disc, flag };
  });

  let alpha: number | null = null;
  const vt = variance(totals);
  if (k >= 3 && n >= 5 && vt > 0) {
    const vi = sum(ds.questions.map((_, i) => variance(ds.students.map((s) => s.scores[i]))));
    alpha = (k / (k - 1)) * (1 - vi / vt);
  }

  const order = pct.map((_, i) => i).sort((a, b) => pct[b] - pct[a]);
  const rankOf = new Array<number>(n);
  order.forEach((idx, r) => { rankOf[idx] = r > 0 && pct[idx] === pct[order[r - 1]] ? rankOf[order[r - 1]] : r + 1; });

  const students = ds.students.map((s, i) => {
    const level: Level = pct[i] < passPct ? 'support' : pct[i] >= 85 ? 'challenge' : 'core';
    const weak = s.scores.map((v, q) => ({ q, r: ds.questions[q].max ? v / ds.questions[q].max : 0 }))
      .filter((x) => x.r < 0.5).sort((a, b) => items[a.q].p - items[b.q].p).map((x) => x.q);
    return { id: s.id, total: totals[i], pct: pct[i], rank: rankOf[i], level, weak };
  });

  const reteach = items.map((it, i) => ({ it, i })).filter((x) => x.it.p < 0.5)
    .sort((a, b) => a.it.p - b.it.p)
    .map((x) => ({ item: x.i, students: students.filter((s) => s.weak.includes(x.i)).map((s) => s.id) }))
    .filter((g) => g.students.length > 0);

  const bandOf = (p: number): Analysis['bands'][number]['label'] => (p >= 90 ? '90' : p >= 80 ? '80' : p >= 70 ? '70' : p >= 60 ? '60' : '0');
  const bands = (['90', '80', '70', '60', '0'] as const).map((label) => ({ label, count: pct.filter((p) => bandOf(p) === label).length }));

  return {
    n, totalMax, mean: mean(pct), median: median(pct), sd: Math.sqrt(variance(pct)), min: n ? Math.min(...pct) : 0, max: n ? Math.max(...pct) : 0,
    passRate: n ? pct.filter((p) => p >= passPct).length / n : 0, bands, items, alpha, students, reteach, discNeedsMore: !discOk,
  };
}

export const SAMPLE_CSV = `Student,Q1,Q2,Q3,Q4,Q5
Max,2,2,3,3,5
S01,2,2,3,2,4
S02,2,1,3,3,5
S03,1,2,2,1,3
S04,2,2,3,3,5
S05,0,1,1,0,1
S06,2,2,2,2,4
S07,1,1,1,0,2
S08,2,2,3,3,4
S09,2,0,3,1,3
S10,1,2,2,2,3
S11,2,2,3,3,5
S12,0,1,0,0,1
`;
