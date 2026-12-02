import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import JSZip from 'jszip';
import { buildPaperDocx } from '../src/lib/docx';
import { formatDate, LABELS, termShort } from '../src/lib/labels';
import { newPaper, newQuestion, type Paper } from '../src/lib/quiz';

const bg = {
  quiz: { data: new Uint8Array(fs.readFileSync('src/assets/templates/quiz-bg.jpg')), type: 'jpg' as const },
  exam: { data: new Uint8Array(fs.readFileSync('src/assets/templates/exam-bg.png')), type: 'png' as const },
};
const q = (type: 'mcq' | 'tf' | 'short', text: string, marks = 1) => ({ ...newQuestion(type), text, marks, options: type === 'mcq' ? ['one', 'two', 'three'] : [], correct: type === 'mcq' ? 1 : null, tf: type === 'tf' ? false : null, answer: type === 'short' ? 'model' : '' });
const paper = (kind: Paper['kind'], over: Partial<Paper> = {}): Paper => ({ ...newPaper(kind, 'en'), grade: 'Grade 7', subject: 'Science', term: 'First Term', year: '2026-2027', questions: [q('mcq', 'Q one'), q('tf', 'Q two'), q('short', 'Q three', 2)], ...over });
const read = async (blob: Blob) => { const z = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer())); return { z, xml: await z.file('word/document.xml')!.async('string'), names: Object.keys(z.files) }; };

describe('labels', () => {
  it('formats dates and terms for the sheet header', () => {
    expect(formatDate('2026-12-01')).toBe('01 / 12 / 2026');
    expect(formatDate('1447/05/10')).toBe('1447/05/10');
    expect(termShort('en', 'Second Term')).toBe('Term 2');
    expect(termShort('ar', 'الفصل الدراسي الأول')).toBe('الفصل الأول');
    expect(termShort('en', '')).toBe('');
    expect(LABELS.en.cover.examName('final', 'First Term')).toBe('( First ) Semester Final Exam');
    expect(LABELS.ar.cover.examName('midterm', 'الفصل الدراسي الثاني')).toContain('( الثاني )');
  });
});

describe('Word export uses the school templates', () => {
  it('final exam: cover section + question section + key, both backgrounds embedded, signers resolved', async () => {
    const { names, xml } = await read(await buildPaperDocx(paper('final', { track: 'international' }), 'all', bg));
    expect(names.filter((n) => n.startsWith('word/media/')).length).toBe(2); // one image per section type (cover, quiz sheet)... shared by the two quiz-sheet sections
    expect(xml).toContain('EXAMINATION COVER SHEET');
    expect(xml).toContain('International Department');
    expect(xml).toContain('Ms. Peryhan Mohamed');
    expect(xml).toContain('Ms. Najlaa Almulhim'); // grade 7 → upper-school principal
    expect(xml).toContain('Question No. 3');
    expect(xml).toContain('Answer key');
  });
  it('national section and a primary grade give Fatimah AlAsaaf and Maryam Abdulqader', async () => {
    const { xml } = await read(await buildPaperDocx(paper('midterm', { track: 'general', grade: 'Grade 4' }), 'student', bg));
    expect(xml).toContain('Ms. Fatimah AlAsaaf');
    expect(xml).toContain('Ms. Maryam Abdulqader');
    expect(xml).toContain('National Department');
    expect(xml).not.toContain('Answer key');
  });
  it('quiz has no cover; Arabic paper is bidirectional', async () => {
    const r = await read(await buildPaperDocx(paper('quiz', { lang: 'ar', track: 'general', grade: 'الصف الحادي عشر', term: 'الفصل الدراسي الأول', quizNo: '2', questions: [q('mcq', 'س')] }), 'student', bg));
    expect(r.xml).not.toContain('غلاف ورقة الاختبار');
    expect(r.xml).toContain('اختبار قصير رقم 2');
    expect(r.xml).toContain('الفصل الأول');
    expect((r.xml.match(/<w:bidi\/>|<w:bidi w:val="true"\/>/g) || []).length).toBeGreaterThan(3);
    const footer = await Promise.all(r.names.filter((n) => /word\/footer\d*\.xml$/.test(n)).map((n) => r.z.file(n)!.async('string')));
    expect(footer.join('')).toContain('مديرة المدرسة');
    expect(footer.join('')).toContain('أ. نجلاء الملحم');
    expect(footer.join('')).toContain('وكيلة الشؤون التعليمية'); // grade 11
  });
});
