import {
  AlignmentType, BorderStyle, Document, ImageRun, LineRuleType, Packer, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType, PageBreak, type ParagraphChild,
} from 'docx';
import { LABELS, OPTION_LETTERS } from './labels';
import { applyVersion, hasCoverPage, totalMarks, type Paper, type Question } from './quiz';
import type { School } from './school';

export type Part = 'all' | 'student' | 'key';
const FONT = 'Arial';
const hex = (c: string) => (/^#[0-9a-f]{6}$/i.test(c) ? c.slice(1).toUpperCase() : '0B3048');

interface Logo { data: Uint8Array; w: number; h: number }

export async function loadLogo(dataUrl: string): Promise<Logo | null> {
  if (!dataUrl.startsWith('data:image/png')) return null;
  try {
    const bin = atob(dataUrl.split(',')[1]);
    const data = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    const dims = await new Promise<{ w: number; h: number }>((res, rej) => { const i = new Image(); i.onload = () => res({ w: i.width, h: i.height }); i.onerror = rej; i.src = dataUrl; });
    return { data, ...dims };
  } catch { return null; }
}

export async function buildPaperDocx(paper: Paper, school: School, part: Part, logo: Logo | null): Promise<Blob> {
  const L = LABELS[paper.lang];
  const rtl = paper.lang === 'ar';
  const accent = hex(school.accent);
  const sc = { name: school.name, teacher: paper.teacher || school.teacher, principal: paper.principal || school.principal };
  const useLogo = logo;
  const start = AlignmentType.START, end = AlignmentType.END;

  const run = (text: string, o: { bold?: boolean; size?: number; color?: string; italics?: boolean } = {}) =>
    new TextRun({ text, font: { ascii: FONT, hAnsi: FONT, cs: FONT, eastAsia: FONT }, rightToLeft: rtl, bold: o.bold, boldComplexScript: o.bold, size: (o.size ?? 11) * 2, sizeComplexScript: (o.size ?? 11) * 2, color: o.color, italics: o.italics });
  const p = (children: string | ParagraphChild[], o: { align?: (typeof AlignmentType)[keyof typeof AlignmentType]; before?: number; after?: number; indent?: number; size?: number; bold?: boolean; color?: string; keepNext?: boolean; pageBreakBefore?: boolean } = {}) =>
    new Paragraph({
      bidirectional: rtl, alignment: o.align ?? start, keepNext: o.keepNext, pageBreakBefore: o.pageBreakBefore,
      spacing: { before: (o.before ?? 0) * 20, after: (o.after ?? 6) * 20, line: 300, lineRule: LineRuleType.AUTO },
      indent: o.indent ? { start: o.indent * 20 } : undefined,
      children: typeof children === 'string' ? [run(children, { size: o.size, bold: o.bold, color: o.color })] : children,
    });

  const border = { style: BorderStyle.SINGLE, size: 4, color: 'C9D3DA' };
  const cell = (children: Paragraph[], o: { fill?: string; w?: number } = {}) =>
    new TableCell({ children, width: o.w ? { size: o.w, type: WidthType.PERCENTAGE } : undefined, shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: 'auto' } : undefined, margins: { top: 80, bottom: 80, left: 120, right: 120 }, borders: { top: border, bottom: border, left: border, right: border } });
  const table = (rows: TableRow[]) => new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE }, visuallyRightToLeft: rtl });

  const metaPairs = ([[L.year, paper.year], [L.term, paper.term], [L.department, paper.department], [L.grade, paper.grade], [L.subject, paper.subject], [L.section, paper.section], [L.date, paper.date], [L.duration, paper.duration ? `${paper.duration} ${L.minutes}` : ''], [L.totalMarks, String(totalMarks(paper) || '')], [L.teacher, sc.teacher]] as [string, string][]).filter(([, v]) => v);

  const logoPara = (w = 90) => useLogo ? [new Paragraph({ alignment: rtl ? end : start, bidirectional: rtl, spacing: { after: 120 }, children: [new ImageRun({ type: 'png', data: useLogo.data, transformation: { width: w, height: Math.round((w * useLogo.h) / useLogo.w) } })] })] : [];

  const qs = applyVersion(paper);

  /* ---------- cover ---------- */
  const cover = (): (Paragraph | Table)[] => {
    const out: (Paragraph | Table)[] = [];
    const bandFill = accent, bandText = 'FFFFFF';
    out.push(...logoPara());
    if (sc.name) out.push(p([sc.name, paper.year, paper.term].filter(Boolean).join(' · '), { size: 16, bold: true, color: accent, after: 18 }));
    out.push(table([new TableRow({ children: [cell([
      p(`${L.kind[paper.kind]}${paper.version ? ` · ${L.version} ${paper.version}` : ''}`, { size: 12, bold: true, color: bandText, align: AlignmentType.CENTER, before: 10, after: 4 }),
      p(paper.title || paper.subject || L.kind[paper.kind], { size: 26, bold: true, color: bandText, align: AlignmentType.CENTER, after: 10 })], { fill: bandFill })] })]));
    out.push(p('', { after: 14 }));
    if (metaPairs.length) {
      out.push(table(Array.from({ length: Math.ceil(metaPairs.length / 2) }, (_, r) => new TableRow({ children: [0, 1].flatMap((c) => {
        const m = metaPairs[r * 2 + c];
        return m ? [cell([p(m[0], { size: 10, color: '5B6B76', after: 2 })], { fill: 'F3F6F8', w: 18 }), cell([p(m[1], { bold: true, after: 2 })], { w: 32 })] : [cell([p('')], { w: 18 }), cell([p('')], { w: 32 })];
      }) }))));
    }
    if (paper.showNameLine) {
      out.push(p('', { after: 14 }));
      out.push(p([run(`${L.name}: `, { bold: true }), run('_'.repeat(34)), run(`    ${L.number}: `, { bold: true }), run('_'.repeat(8))], { after: 14 }));
    }
    if (paper.showScoreBox) out.push(p([run(`${L.score}:  `, { bold: true, size: 14 }), run(`______ / ${totalMarks(paper) || ''}`, { size: 14 })], { after: 14 }));
    const given = paper.instructions.filter((x) => x.trim());
    const instr = given.length ? given : paper.kind === 'review' ? [] : L.defaultInstructions;
    if (instr.length) { out.push(p(L.instructions, { bold: true, size: 13, color: accent, before: 8, after: 4 })); instr.forEach((x, i) => out.push(p(`${i + 1}. ${x}`, { indent: 10, after: 3 }))); }
    if (sc.principal || paper.kind === 'midterm' || paper.kind === 'final') out.push(p([run(`${L.principal}: `, { bold: true }), run(sc.principal || ''), run(`        ${L.signature}: `, { bold: true }), run('_'.repeat(20))], { before: 40, after: 6 }));
    return out;
  };

  /* ---------- questions ---------- */
  /** A blank answer line: an empty paragraph with a bottom border (an underscore run would wrap and leave stray marks). */
  const ruleLine = (i: number) => [new Paragraph({ bidirectional: rtl, spacing: { before: 120, after: 60, line: 300, lineRule: LineRuleType.AUTO }, indent: { start: 18 * 20 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '9AA7B0', space: 1 + (i % 2) } }, children: [run(' ')] }),
    // a borderless spacer between ruled lines: Word and LibreOffice merge the borders of adjacent identical paragraphs into a single line otherwise
    new Paragraph({ spacing: { before: 0, after: 0, line: 40, lineRule: LineRuleType.EXACT }, children: [new TextRun({ text: '', size: 2 })] })];
  const questionBlock = (q: Question, n: number): Paragraph[] => {
    const marks = q.marks > 0 ? ` (${q.marks} ${q.marks === 1 ? L.mark : L.marks})` : '';
    const out: Paragraph[] = [p([run(`${n}. `, { bold: true }), run(q.text || '—'), run(marks, { italics: true, color: '5B6B76', size: 10 })], { before: 8, after: 4, keepNext: true })];
    if (q.type === 'mcq') q.options.forEach((o, i) => out.push(p(`☐  ${OPTION_LETTERS[paper.lang][i]}) ${o}`, { indent: 18, after: 2, keepNext: i < q.options.length - 1 })));
    if (q.type === 'tf') out.push(p(`☐  ${L.tf[0]}        ☐  ${L.tf[1]}`, { indent: 18, after: 4 }));
    if (q.type === 'short' || q.type === 'fill' || q.type === 'essay') for (let i = 0; i < (q.type === 'fill' ? 1 : q.lines || 2); i++) out.push(...ruleLine(i));
    return out;
  };
  const questionsSection = (): Paragraph[] => {
    const out: Paragraph[] = [];
    if (!hasCoverPage(paper.kind)) {
      out.push(...logoPara(70));
      if (sc.name) out.push(p([sc.name, paper.year, paper.term].filter(Boolean).join(' · '), { bold: true, color: accent, after: 2 }));
      out.push(p(`${paper.title || paper.subject || L.kind[paper.kind]}${paper.version ? ` · ${L.version} ${paper.version}` : ''}`, { size: 18, bold: true, after: 4 }));
      out.push(p([L.kind[paper.kind], paper.subject, paper.grade, paper.section, paper.date, paper.duration ? `${paper.duration} ${L.minutes}` : '', paper.showScoreBox ? `${L.score}: ___ / ${totalMarks(paper)}` : ''].filter(Boolean).join('   |   '), { size: 10, color: '5B6B76', after: 8 }));
      if (paper.showNameLine) out.push(p([run(`${L.name}: `, { bold: true }), run('_'.repeat(34)), run(`   ${L.number}: `, { bold: true }), run('_'.repeat(8))], { after: 10 }));
    }
    qs.forEach((q, i) => out.push(...questionBlock(q, i + 1)));
    return out;
  };

  /* ---------- answer key ---------- */
  const keySection = (): (Paragraph | Table)[] => {
    const letters = OPTION_LETTERS[paper.lang];
    const ans = (q: Question) => (q.type === 'mcq' ? (q.correct === null ? '' : `${letters[q.correct]}) ${q.options[q.correct] ?? ''}`) : q.type === 'tf' ? (q.tf ? L.tf[0] : L.tf[1]) : q.answer);
    const head = new TableRow({ tableHeader: true, children: ['#', L.model, L.marks].map((h, i) => cell([p(h, { bold: true, color: 'FFFFFF', after: 2 })], { fill: accent, w: i === 1 ? 70 : 15 })) });
    const rows = qs.map((q, i) => new TableRow({ cantSplit: true, children: [cell([p(String(i + 1), { after: 2 })], { w: 15 }), cell([p(ans(q) || '—', { after: 2 })], { w: 70 }), cell([p(String(q.marks), { after: 2 })], { w: 15 })] }));
    rows.push(new TableRow({ children: [cell([p(L.totalMarks, { bold: true, after: 2 })], { fill: 'F3F6F8', w: 85 }), cell([p(String(totalMarks(paper)), { bold: true, after: 2 })], { fill: 'F3F6F8', w: 15 })] }));
    return [p(`${L.answerKey} — ${paper.title || L.kind[paper.kind]}${paper.version ? ` (${L.version} ${paper.version})` : ''}`, { size: 16, bold: true, color: accent, after: 10 }), table([head, ...rows])];
  };

  const children: (Paragraph | Table)[] = [];
  const wantCover = (part === 'all' || part === 'student') && hasCoverPage(paper.kind);
  const wantQs = (part === 'all' || part === 'student') && qs.length > 0;
  const wantKey = (part === 'all' || part === 'key') && qs.length > 0;
  if (wantCover) children.push(...cover());
  if (wantQs) { if (children.length) children.push(new Paragraph({ children: [new PageBreak()] })); children.push(...questionsSection()); }
  if (wantKey) { if (children.length) children.push(new Paragraph({ children: [new PageBreak()] })); children.push(...keySection()); }

  const doc = new Document({
    creator: sc.teacher || 'LessonPilot', title: paper.title || L.kind[paper.kind],
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } }, children }],
  });
  return Packer.toBlob(doc);
}
