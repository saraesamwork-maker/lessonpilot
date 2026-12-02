/* Who signs the school's papers. These rules come from the school (principal by grade band, head of department by section);
   the Arabic spellings of names that were only given in English are transliterations and should be confirmed by the school. */
import type { Paper, Track } from './quiz';

type Bi = { ar: string; en: string };
export const PEOPLE = {
  principalPrimary: { ar: 'أ. مريم عبدالقادر', en: 'Ms. Maryam Abdulqader' } as Bi, // grades 1-6
  principalUpper: { ar: 'أ. نجلاء الملحم', en: 'Ms. Najlaa Almulhim' } as Bi, // grades 7-12
  hodNational: { ar: 'أ. فاطمة العساف', en: 'Ms. Fatimah AlAsaaf' } as Bi,
  hodInternational: { ar: 'أ. بريهان محمد', en: 'Ms. Peryhan Mohamed' } as Bi,
  /** Vice principal printed on the quiz footer of the school's own sample (grade 11). Used for grades 7-12 only. */
  viceUpper: { ar: 'أ. مريم الملحم', en: 'Ms. Maryam Almulhim' } as Bi,
};

const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
const ORD_AR: [RegExp, number][] = [
  [/الثاني\s*عشر|الثانى\s*عشر/, 12], [/الحادي\s*عشر|الحادى\s*عشر/, 11], [/العاشر/, 10], [/التاسع/, 9], [/الثامن/, 8], [/السابع/, 7], [/السادس/, 6],
  [/الخامس/, 5], [/الرابع/, 4], [/الثالث/, 3], [/الثاني|الثانى/, 2], [/الأول|الاول/, 1],
];
const ORD_EN: [RegExp, number][] = [
  [/twelfth/i, 12], [/eleventh/i, 11], [/tenth/i, 10], [/ninth/i, 9], [/eighth/i, 8], [/seventh/i, 7], [/sixth/i, 6], [/fifth/i, 5], [/fourth/i, 4], [/third/i, 3], [/second/i, 2], [/first/i, 1],
];

/** 1..12 from text such as "Grade 7", "الصف السابع", "7th", "Grade 11 - A". null when it is not a school grade (e.g. KG). */
export function gradeNumber(text: string): number | null {
  const t = (text || '').replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).trim();
  if (!t || /kg|روضة|تمهيدي/i.test(t)) return null;
  const m = t.match(/\d{1,2}/);
  if (m) { const n = Number(m[0]); return n >= 1 && n <= 12 ? n : null; }
  for (const [re, n] of [...ORD_AR, ...ORD_EN]) if (re.test(t)) return n;
  return null;
}

export type Stage = 'primary' | 'intermediate' | 'secondary';
export const STAGE_LABEL: Record<Stage, Bi> = {
  primary: { ar: 'الابتدائية', en: 'Primary' }, intermediate: { ar: 'المتوسطة', en: 'Intermediate' }, secondary: { ar: 'الثانوية', en: 'Secondary' },
};
export const stageOf = (grade: number | null): Stage | null => (grade === null ? null : grade <= 6 ? 'primary' : grade <= 9 ? 'intermediate' : 'secondary');

export interface Signers { principal: Bi | null; hod: Bi; vice: Bi | null; stage: Bi | null }
export function signersFor(grade: string, track: Track): Signers {
  const n = gradeNumber(grade);
  const stage = stageOf(n);
  return {
    principal: n === null ? null : n <= 6 ? PEOPLE.principalPrimary : PEOPLE.principalUpper,
    hod: track === 'international' ? PEOPLE.hodInternational : PEOPLE.hodNational,
    vice: n !== null && n >= 7 ? PEOPLE.viceUpper : null,
    stage: stage ? STAGE_LABEL[stage] : null,
  };
}

/** Names that are printed: what the teacher typed, otherwise the school's rule for the grade / section. */
export function resolveSigners(p: Paper) {
  const auto: Signers = signersFor(p.grade, p.track);
  const lang = p.lang;
  return {
    principal: p.principal.trim() || auto.principal?.[lang] || '',
    principalAr: p.principal.trim() || auto.principal?.ar || '',
    hod: p.hod.trim() || auto.hod[lang],
    vice: p.vice.trim() || auto.vice?.[lang] || '',
    viceAr: p.vice.trim() || auto.vice?.ar || '',
    stage: p.stage.trim() || auto.stage?.[lang] || '',
  };
}

