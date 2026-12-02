import {
  AlignmentType, BorderStyle, Document, Footer, Header, HeightRule, HorizontalPositionRelativeFrom, ImageRun, LeaderType, LineRuleType, Packer, Paragraph, ShadingType, Tab, TabStopType,
  Table, TableCell, TableLayoutType, TableRow, TextRun, TextWrappingType, VerticalAlign, VerticalPositionRelativeFrom, WidthType, convertMillimetersToTwip as mm,
  type ParagraphChild,
} from 'docx';
import { LABELS, formatDate, termShort, type PaperLabels } from './labels';
import { groupQuestions, hasInlineBlank, type Group } from './groups';
import { applyVersion, hasCoverPage, totalMarks, type Paper, type Question } from './quiz';
import { resolveSigners } from './people';

export type Part = 'all' | 'student' | 'key';
export interface Backgrounds { quiz: { data: Uint8Array; type: 'jpg' | 'png' }; exam: { data: Uint8Array; type: 'jpg' | 'png' } }

const NAVY = '1A2D4C', GOLD = 'D3B471', SAND = 'F2F0EA', BLUE = 'EAEEF4', GREY = '555555';
const PX_W = Math.round((210 / 25.4) * 96), PX_H = Math.round((297 / 25.4) * 96);

/** Fetches the two page backgrounds (the school's own templates) so they can be embedded in the Word file. */
export async function loadBackgrounds(urls: { quiz: string; exam: string }): Promise<Backgrounds> {
  const get = async (u: string, type: 'jpg' | 'png') => ({ data: new Uint8Array(await (await fetch(u)).arrayBuffer()), type });
  return { quiz: await get(urls.quiz, 'jpg'), exam: await get(urls.exam, 'png') };
}

export async function buildPaperDocx(paper: Paper, part: Part, bg: Backgrounds): Promise<Blob> {
  const L: PaperLabels = LABELS[paper.lang];
  const C = L.cover;
  const rtl = paper.lang === 'ar';
  const sg = resolveSigners(paper);
  const qs = applyVersion(paper);
  const groups = groupQuestions(qs);
  const total = totalMarks(paper);
  const START = AlignmentType.START, END = AlignmentType.END, CENTER = AlignmentType.CENTER;

  const font = (face: string) => ({ ascii: face, hAnsi: face, cs: face, eastAsia: face });
  const run = (text: string, o: { bold?: boolean; size?: number; color?: string; italics?: boolean; face?: string } = {}) =>
    new TextRun({ text, font: font(o.face ?? 'Calibri'), rightToLeft: rtl, bold: o.bold, boldComplexScript: o.bold, italics: o.italics, size: Math.round((o.size ?? 11) * 2), sizeComplexScript: Math.round((o.size ?? 11) * 2), color: o.color });
  const para = (children: string | ParagraphChild[], o: { align?: (typeof AlignmentType)[keyof typeof AlignmentType]; before?: number; after?: number; indent?: number; size?: number; bold?: boolean; color?: string; italics?: boolean; keepNext?: boolean; face?: string; tabs?: boolean } = {}) =>
    new Paragraph({
      bidirectional: rtl, alignment: o.align ?? START, keepNext: o.keepNext,
      spacing: { before: Math.round((o.before ?? 0) * 20), after: Math.round((o.after ?? 4) * 20), line: 276, lineRule: LineRuleType.AUTO },
      indent: o.indent ? { start: mm(o.indent) } : undefined,
      children: typeof children === 'string' ? [run(children, { size: o.size, bold: o.bold, color: o.color, italics: o.italics, face: o.face })] : children,
    });

  /* ---- page background: the school's template image, behind the text, on every page of the section ---- */
  const background = (b: Backgrounds['quiz']) => new Header({ children: [new Paragraph({ spacing: { before: 0, after: 0 }, children: [new ImageRun({
    type: b.type, data: b.data, transformation: { width: PX_W, height: PX_H },
    floating: { horizontalPosition: { relative: HorizontalPositionRelativeFrom.PAGE, offset: 0 }, verticalPosition: { relative: VerticalPositionRelativeFrom.PAGE, offset: 0 }, behindDocument: true, allowOverlap: true, lockAnchor: true, wrap: { type: TextWrappingType.NONE } },
  })] })] });

  const line = { style: BorderStyle.SINGLE, size: 4, color: '4A4F5A' };
  const box = { top: line, bottom: line, left: line, right: line };
  const cell = (children: Paragraph[], o: { fill?: string; w: number; span?: number; h?: number } = { w: 25 }) =>
    new TableCell({ children, width: { size: o.w, type: WidthType.PERCENTAGE }, columnSpan: o.span, shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: 'auto' } : undefined, verticalAlign: VerticalAlign.CENTER, margins: { top: 50, bottom: 50, left: 90, right: 90 }, borders: box });
  const row = (cells: TableCell[], h?: number) => new TableRow({ children: cells, cantSplit: true, height: h ? { value: mm(h), rule: HeightRule.ATLEAST } : undefined });
  const table = (rows: TableRow[]) => new Table({ rows, width: { size: 100, type: WidthType.PERCENTAGE }, layout: TableLayoutType.FIXED, visuallyRightToLeft: rtl });
  const lab = (t: string, fill: string, w = 25) => cell([para(t, { bold: true, size: 9, color: NAVY, after: 0 })], { fill, w });
  const val = (t: string, w = 25, span?: number) => cell([para(t, { size: 9, after: 0 })], { w, span });

  /* ---- examination cover sheet ---- */
  const coverChildren = (): (Paragraph | Table)[] => {
    const out: (Paragraph | Table)[] = [];
    if (C.vision) out.push(para(C.vision, { align: CENTER, size: 8, italics: true, color: GREY, after: 8 }));
    out.push(para(C.ministry, { align: CENTER, size: 12, bold: true, color: NAVY, after: 2 }));
    out.push(para(`${C.school} – ${C.section(sg.stage)}`, { align: CENTER, size: 11, bold: true, color: NAVY, after: 2 }));
    out.push(para(C.department[paper.track], { align: CENTER, size: 11, bold: true, color: NAVY, after: 8 }));
    out.push(table([row([cell([para(C.sheet, { align: CENTER, size: 11, bold: true, color: 'FFFFFF', after: 0 })], { fill: NAVY, w: 100 })])]));
    out.push(para('', { after: 6 }));
    out.push(table([
      row([lab(C.subject, SAND), val(paper.subject, 75, 3)], 7),
      row([lab(C.grade, SAND), val(paper.grade), lab(C.year, SAND), val(paper.year)], 7),
      row([lab(C.examination, SAND), val(C.examName(paper.kind as 'midterm' | 'final', paper.term), 75, 3)], 7),
      row([lab(C.pages, SAND), val(paper.pages), lab(C.duration, SAND), val(paper.duration ? `${paper.duration} ${L.minutes}` : `………… ${L.minutes}`)], 7),
      row([lab(C.date, SAND), val(paper.date ? formatDate(paper.date) : '…… / …… / 20……'), lab(C.totalMarks, SAND), val(total ? String(total) : '')], 7),
    ]));
    out.push(para(C.pagesNote, { size: 7.5, italics: true, color: GREY, before: 2, after: 8 }));
    out.push(table([
      row([lab(C.firstName, BLUE), val(''), lab(C.lastName, BLUE), val('')], 9),
      row([lab(C.studentNumber, BLUE), val(''), lab(C.signature, BLUE), val('')], 9),
    ]));
    out.push(para(C.instructionsTitle, { size: 11, bold: true, color: NAVY, before: 10, after: 3 }));
    C.instructions.forEach((x, i) => out.push(para(`${i + 1}.  ${x}`, { size: 9.5, bold: true, indent: 4, after: 2 })));
    out.push(para(C.examiner, { size: 10, bold: true, italics: true, before: 8, after: 3 }));
    const head = row([cell([para(C.question, { bold: true, size: 9, color: 'FFFFFF', after: 0 })], { fill: NAVY, w: 46 }), cell([para(C.totalMark, { bold: true, size: 9, color: 'FFFFFF', align: CENTER, after: 0 })], { fill: NAVY, w: 27 }), cell([para(C.studentMark, { bold: true, size: 9, color: 'FFFFFF', align: CENTER, after: 0 })], { fill: NAVY, w: 27 })]);
    const rows = groups.map((g) => row([cell([para(C.questionNo(g.n), { bold: true, size: 9, color: NAVY, after: 0 })], { w: 46 }), cell([para(String(g.marks), { size: 9, align: CENTER, after: 0 })], { w: 27 }), cell([para('', { after: 0 })], { w: 27 })], 6.5));
    rows.push(row([cell([para(C.bonus, { bold: true, size: 9, color: NAVY, after: 0 })], { w: 46 }), cell([para('', { after: 0 })], { w: 27 }), cell([para('', { after: 0 })], { w: 27 })], 6.5));
    rows.push(row([cell([para(C.total, { bold: true, size: 9, color: NAVY, after: 0 })], { fill: GOLD, w: 46 }), cell([para(String(total), { bold: true, size: 9, color: NAVY, align: CENTER, after: 0 })], { fill: GOLD, w: 27 }), cell([para('', { after: 0 })], { fill: GOLD, w: 27 })], 6.5));
    out.push(table([head, ...rows]));
    out.push(para('', { after: 8 }));
    const sign = (t: string) => cell([para(t, { bold: true, size: 8.5, color: NAVY, align: CENTER, after: 0 })], { w: 25 });
    out.push(table([row([sign(`${C.correctedBy} …………`), sign(`${C.revisedBy} …………`), sign(`${C.supervisor} ${sg.hod}`), sign(`${C.principal} ${sg.principal || '…………'}`)], 14)]));
    return out;
  };

  /* ---- quiz sheet pieces ---- */
  const face = rtl ? 'Arial' : 'Times New Roman';
  const noBorder = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const cellNB = (t: string, align: (typeof AlignmentType)[keyof typeof AlignmentType], w: number) => new TableCell({ width: { size: w, type: WidthType.PERCENTAGE }, borders: { top: noBorder, left: noBorder, right: noBorder, bottom: { style: BorderStyle.SINGLE, size: 10, color: '111111' } }, margins: { bottom: 40 }, children: [para(t, { bold: true, size: 17, align, after: 0, face })] });
  const quizHead = (): (Paragraph | Table)[] => {
    const no = paper.quizNo.trim();
    const center = paper.kind === 'quiz' ? (no ? `${L.quizNo} ${no}` : L.kind.quiz) : paper.kind === 'worksheet' ? (no ? `${L.worksheetNo} ${no}` : L.kind.worksheet) : (no ? `${L.reviewNo} ${no}` : L.kind.review);
    const out: (Paragraph | Table)[] = [new Table({ rows: [new TableRow({ children: [cellNB(termShort(paper.lang, paper.term), START, 28), cellNB(center, CENTER, 44), cellNB(paper.grade, END, 28)] })], width: { size: 100, type: WidthType.PERCENTAGE }, layout: TableLayoutType.FIXED, visuallyRightToLeft: rtl })];
    out.push(new Paragraph({ bidirectional: rtl, spacing: { before: 280, after: 120 }, tabStops: [{ type: TabStopType.RIGHT, position: mm(154), leader: LeaderType.DOT }], children: [run(`${L.studentName}: `, { bold: true, size: 12.5, face }), new TextRun({ children: [new Tab()] })] }));
    const small = [paper.subject && `${L.subject}: ${paper.subject}`, paper.title && `${L.topic}: ${paper.title}`, paper.date && `${L.date}: ${formatDate(paper.date)}`, paper.version && `${L.version} ${paper.version}`].filter(Boolean) as string[];
    if (small.length) out.push(para(small.join('      '), { size: 10.5, color: '444444', after: 6, face }));
    return out;
  };
  const examStrip = (): Paragraph[] => [para(`${C.examName(paper.kind as 'midterm' | 'final', paper.term)}      ${paper.subject}      ${paper.grade}`, { bold: true, size: 12, after: 8, face })];

  const ruleLine = (i: number) => [new Paragraph({ bidirectional: rtl, spacing: { before: 120, after: 60, line: 300, lineRule: LineRuleType.AUTO }, indent: { start: mm(14) }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '9AA7B0', space: 1 + (i % 2) } }, children: [run(' ')] }),
    new Paragraph({ spacing: { before: 0, after: 0, line: 40, lineRule: LineRuleType.EXACT }, children: [new TextRun({ text: '', size: 2 })] })];

  const groupHead = (g: Group): Paragraph => new Paragraph({
    bidirectional: rtl, keepNext: true, spacing: { before: 200, after: 100 }, tabStops: [{ type: TabStopType.RIGHT, position: mm(154) }],
    children: [run(`${L.q}${g.n}/ ${L.groupTitle[g.type]}`, { bold: true, size: 14.5, face }), new TextRun({ children: [new Tab()] }), run(`______ / ${g.marks}`, { bold: true, size: 14, face })],
  });
  const item = (q: Question, n: number, g: Group): Paragraph[] => {
    const marks = g.mixedMarks && q.marks > 0 ? `  (${q.marks})` : '';
    const out: Paragraph[] = [new Paragraph({ bidirectional: rtl, keepNext: q.type === 'mcq', spacing: { before: 80, after: 40 }, indent: { start: mm(7), hanging: mm(7) }, tabStops: [{ type: TabStopType.LEFT, position: mm(7) }],
      children: [run(`${n}.`, { size: 11.5, face }), new TextRun({ children: [new Tab()] }), ...(q.type === 'tf' ? [run('(          )  ', { size: 11.5, face })] : []), run(q.text || '—', { size: 11.5, face }), run(marks, { size: 10, color: GREY, face })] })];
    if (q.type === 'mcq') q.options.forEach((o, i) => out.push(new Paragraph({ bidirectional: rtl, keepNext: i < q.options.length - 1, spacing: { before: 0, after: 20 }, indent: { start: mm(14), hanging: mm(7) }, tabStops: [{ type: TabStopType.LEFT, position: mm(14) }], children: [run(`${L.letters[i]}.`, { size: 11.5, face }), new TextRun({ children: [new Tab()] }), run(o, { size: 11.5, face })] })));
    const lines = q.type === 'short' ? q.lines || 2 : q.type === 'essay' ? q.lines || 6 : q.type === 'fill' && !hasInlineBlank(q.text) ? 1 : 0;
    for (let i = 0; i < lines; i++) out.push(...ruleLine(i));
    return out;
  };
  const questionChildren = (): (Paragraph | Table)[] => {
    const out: (Paragraph | Table)[] = hasCoverPage(paper.kind) ? examStrip() : quizHead();
    groups.forEach((g) => { out.push(groupHead(g)); g.items.forEach((q, i) => out.push(...item(q, i + 1, g))); });
    return out;
  };
  const keyChildren = (): (Paragraph | Table)[] => {
    const ans = (q: Question) => (q.type === 'mcq' ? (q.correct === null ? '' : `${L.letters[q.correct]}. ${q.options[q.correct] ?? ''}`) : q.type === 'tf' ? (q.tf ? L.tf[0] : L.tf[1]) : q.answer);
    const th = (t: string, w: number) => cell([para(t, { bold: true, size: 9, color: 'FFFFFF', after: 0 })], { fill: NAVY, w });
    const head = row([th('#', 18), th(L.model, 68), th(L.marks, 14)]);
    const rows: TableRow[] = [];
    groups.forEach((g) => g.items.forEach((q, i) => rows.push(row([val(L.keyOrdinal(g.n, i + 1), 18), val(ans(q) || '—', 68), val(String(q.marks), 14)]))));
    rows.push(row([cell([para(L.total, { bold: true, size: 9, after: 0 })], { fill: BLUE, w: 86, span: 2 }), cell([para(String(total), { bold: true, size: 9, after: 0 })], { fill: BLUE, w: 14 })]));
    return [para(`${L.answerKey} — ${paper.title || paper.subject || L.kind[paper.kind]}${paper.version ? ` (${L.version} ${paper.version})` : ''}`, { size: 14, bold: true, color: NAVY, after: 8, face }), table([head, ...rows])];
  };

  /* ---- footer of the quiz sheet: vice principal and principal, as on the school's sample ---- */
  const footerLine = (t: string) => new Paragraph({ spacing: { before: 0, after: 0 }, indent: { left: mm(30) }, children: [new TextRun({ text: t, font: font('Arial'), rightToLeft: true, size: 21, sizeComplexScript: 21 })] });
  const quizFooter = new Footer({ children: [
    ...(sg.viceAr ? [footerLine(`${LABELS.ar.vice}: ${sg.viceAr}`)] : []),
    footerLine(`${LABELS.ar.principal}: ${sg.principalAr || '……………'}`),
  ] });

  const A4 = { width: 11906, height: 16838 };
  const sections = [];
  const wantStudent = part === 'all' || part === 'student';
  const wantKey = part === 'all' || part === 'key';
  if (wantStudent && hasCoverPage(paper.kind)) {
    sections.push({ properties: { page: { size: A4, margin: { top: mm(29), bottom: mm(24), left: mm(19), right: mm(19), header: 0, footer: 0 } } }, headers: { default: background(bg.exam) }, children: coverChildren() });
  }
  const bodyPage = { size: A4, margin: { top: mm(44), bottom: mm(48), left: mm(28), right: mm(28), header: 0, footer: mm(12) } };
  if (wantStudent && groups.length) sections.push({ properties: { page: bodyPage }, headers: { default: background(bg.quiz) }, footers: { default: quizFooter }, children: questionChildren() });
  if (wantKey && groups.length) sections.push({ properties: { page: bodyPage }, headers: { default: background(bg.quiz) }, footers: { default: quizFooter }, children: keyChildren() });
  if (!sections.length) sections.push({ properties: { page: bodyPage }, children: [para('—')] });

  const doc = new Document({ creator: 'LessonPilot', title: paper.title || paper.subject || L.kind[paper.kind], styles: { default: { document: { run: { font: font('Calibri'), size: 22 } } } }, sections });
  return Packer.toBlob(doc);
}
