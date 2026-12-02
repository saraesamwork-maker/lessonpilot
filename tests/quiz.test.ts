import { describe, expect, it } from 'vitest';
import { applyVersion, checkQuestions, hasCoverPage, newPaper, newQuestion, normalizePaper, parseQuestions, totalMarks } from '../src/lib/quiz';

describe('parseQuestions', () => {
  it('parses English MCQ, true/false and short answers with the exact format we ask the AI for', () => {
    const r = parseQuestions(`1. What gas do plants absorb?
a) Oxygen
b) Carbon dioxide
c) Nitrogen
d) Helium
Answer: b

2. [T/F] Roots make food for the plant.
Answer: False

3. [Short] Name the green pigment in leaves.
Answer: Chlorophyll`);
    expect(r.questions.map((q) => q.type)).toEqual(['mcq', 'tf', 'short']);
    expect(r.questions[0]).toMatchObject({ text: 'What gas do plants absorb?', correct: 1 });
    expect(r.questions[0].options).toEqual(['Oxygen', 'Carbon dioxide', 'Nitrogen', 'Helium']);
    expect(r.questions[1].tf).toBe(false);
    expect(r.questions[2].answer).toBe('Chlorophyll');
    expect(r.warnings).toEqual([]);
  });

  it('parses Arabic labels, Arabic digits and Arabic answer words', () => {
    const r = parseQuestions(`١. ما عاصمة السعودية؟
أ) جدة
ب) الرياض
ج) الدمام
د) مكة
الإجابة: ب

٢. [صح/خطأ] الشمس نجم.
الإجابة: صح

٣. [قصير] ما ناتج ٢ + ٣؟
الإجابة: ٥`);
    expect(r.questions).toHaveLength(3);
    expect(r.questions[0]).toMatchObject({ type: 'mcq', correct: 1 });
    expect(r.questions[1]).toMatchObject({ type: 'tf', tf: true });
    expect(r.questions[2].answer).toBe('5');
  });

  it('reads marks, multi-line questions and answers given as option text', () => {
    const r = parseQuestions(`1. Which is a prime number? (2 marks)
A. 4
B. 9
C. 7
Answer: 7`);
    expect(r.questions[0].marks).toBe(2);
    expect(r.questions[0].correct).toBe(2);
    const m = parseQuestions('1. Explain why the sky\nlooks blue.\nAnswer: scattering');
    expect(m.questions[0].text).toBe('Explain why the sky looks blue.');
  });

  it('warns instead of guessing when the answer is missing or unreadable', () => {
    const r = parseQuestions(`1. Pick one
a) x
b) y

2. Pick again
a) x
b) y
Answer: z`);
    expect(r.warnings).toEqual([{ n: 1, code: 'noAnswer' }, { n: 2, code: 'badAnswer' }]);
  });

  it('ignores introductory chatter before the first question', () => {
    const r = parseQuestions('Sure! Here are your questions:\n\n1. 2+2?\nAnswer: 4');
    expect(r.questions).toHaveLength(1);
  });
});

describe('papers', () => {
  it('sums marks and flags problems before printing', () => {
    const p = newPaper('quiz');
    p.questions = [{ ...newQuestion('mcq'), text: 'Q', options: ['a', ''], correct: 5, marks: 2 }, { ...newQuestion('short'), text: '', marks: 0 }];
    expect(totalMarks(p)).toBe(2);
    const codes = checkQuestions(p.questions).map((i) => `${i.n}:${i.code}`);
    expect(codes).toContain('1:emptyOption');
    expect(codes).toContain('1:noCorrect');
    expect(codes).toContain('2:noText');
    expect(codes).toContain('2:noMarks');
  });

  it('versions are deterministic and keep the answer key correct after shuffling options', () => {
    const p = newPaper('final');
    p.questions = Array.from({ length: 6 }, (_, i) => ({ ...newQuestion('mcq'), text: `Q${i}`, options: ['A', 'B', 'C', 'D'], correct: i % 4 }));
    p.version = 'B';
    const a = applyVersion(p), b = applyVersion(p);
    expect(a.map((q) => q.text)).toEqual(b.map((q) => q.text));
    for (const q of a) {
      const orig = p.questions.find((o) => o.text === q.text)!;
      expect(q.options[q.correct!]).toBe(orig.options[orig.correct!]);
    }
    p.version = '';
    expect(applyVersion(p)).toBe(p.questions);
  });
});

describe('paper kinds and migration', () => {
  it('only midterm and final exams get the examination cover; quizzes, worksheets and review sheets use the quiz sheet', () => {
    expect(['midterm', 'final'].every((k) => hasCoverPage(k as never))).toBe(true);
    expect(['quiz', 'worksheet', 'review'].some((k) => hasCoverPage(k as never))).toBe(false);
  });
  it('papers saved by the first version are upgraded (kinds renamed, new fields added, old cover fields dropped)', () => {
    const old = { id: 'x', title: 'Old', kind: 'exam', lang: 'en', subject: 'Science', showCover: true, coverStyle: 'modern', useSchool: false, questions: [{ ...newQuestion('tf'), text: 'q' }], updatedAt: 1 };
    const p = normalizePaper(old) as unknown as Record<string, unknown>;
    expect(p.kind).toBe('final');
    expect(p.track).toBe('international');
    expect(p.year).toBe(''); expect(p.principal).toBe('');
    expect(p).not.toHaveProperty('coverStyle'); expect(p).not.toHaveProperty('useSchool');
    expect(p.subject).toBe('Science');
    expect(normalizePaper({ kind: 'homework' }).kind).toBe('worksheet');
    expect(normalizePaper(null).questions).toEqual([]);
  });
});
