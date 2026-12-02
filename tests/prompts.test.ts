import { describe, expect, it } from 'vitest';
import { TEMPLATES, defaultValues, missingRequired } from '../src/lib/prompts';

describe('prompt templates', () => {
  it('every template builds in both languages with required fields filled, without leftover undefined/placeholders', () => {
    for (const t of TEMPLATES) {
      const v = defaultValues(t);
      for (const f of t.fields) if (f.type !== 'select') v[f.key] = f.type === 'number' ? '10' : `TEST-${f.key}`;
      for (const L of ['ar', 'en'] as const) {
        const out = t.build(v, L);
        expect(out, `${t.id}/${L}`).not.toMatch(/undefined|\[object|\{\w+\}/);
        expect(out.length).toBeGreaterThan(100);
        for (const f of t.fields) if (f.required && f.type !== 'select') expect(out, `${t.id}/${L} must contain ${f.key}`).toContain(`TEST-${f.key}`.replace(/TEST-.*/, f.type === 'number' ? '10' : `TEST-${f.key}`));
      }
    }
  });
  it('reports missing required fields', () => {
    const t = TEMPLATES.find((x) => x.id === 'lesson')!;
    expect(missingRequired(t, defaultValues(t))).toEqual(expect.arrayContaining(['subject', 'grade', 'topic', 'minutes']));
  });
  it('the quiz prompt asks for the exact format the importer reads', async () => {
    const { parseQuestions } = await import('../src/lib/quiz');
    const t = TEMPLATES.find((x) => x.id === 'quiz')!;
    const v = { ...defaultValues(t), subject: 'S', grade: 'G', topic: 'T', count: '3' };
    for (const L of ['ar', 'en'] as const) {
      const out = t.build(v, L);
      const sample = out.slice(out.indexOf(L === 'ar' ? '1. نص السؤال' : '1. Question text'), out.indexOf(L === 'ar' ? 'القواعد' : 'Rules'));
      const r = parseQuestions(sample);
      expect(r.questions.map((q) => q.type), L).toEqual(['mcq', 'tf', 'short']);
      expect(r.warnings, L).toEqual([]);
    }
  });
  it('game prompt adapts to the chosen format and always asks for accurate content', () => {
    const t = TEMPLATES.find((x) => x.id === 'game')!;
    const base = { ...defaultValues(t), subject: 'Science', grade: 'Grade 5', topic: 'Plants', minutes: '10' };
    const web = t.build({ ...base, format: 'web', style: 'escape' }, 'en');
    expect(web).toContain('ONE self-contained HTML file');
    expect(web).toContain('Escape room');
    expect(web).toContain('do not invent facts');
    const mv = t.build({ ...base, format: 'movement' }, 'en');
    expect(mv).toContain('no-tech movement activity');
    expect(mv).not.toContain('HTML file');
    expect(t.build({ ...base, format: 'web' }, 'ar')).toContain('ملف HTML واحد');
  });
  it('lesson prompt carries the school methodology and the exact duration', () => {
    const t = TEMPLATES[0];
    const out = t.build({ ...defaultValues(t), subject: 'Math', grade: '5', topic: 'Fractions', minutes: '50', method: 'fiveE' }, 'en');
    expect(out).toContain('Engage');
    expect(out).toContain('50 minutes');
    expect(out).toContain('do not invent standards');
  });
});
