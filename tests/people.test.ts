import { describe, expect, it } from 'vitest';
import { gradeNumber, signersFor, PEOPLE } from '../src/lib/people';
import { groupQuestions } from '../src/lib/groups';
import { newQuestion } from '../src/lib/quiz';

describe('grade parsing', () => {
  it('reads digits, Arabic digits and ordinal words in both languages', () => {
    expect(gradeNumber('Grade 7')).toBe(7);
    expect(gradeNumber('الصف السابع')).toBe(7);
    expect(gradeNumber('الصف الحادي عشر')).toBe(11);
    expect(gradeNumber('الصف الثاني عشر')).toBe(12);
    expect(gradeNumber('الصف الثاني')).toBe(2);
    expect(gradeNumber('الصف ١٠')).toBe(10);
    expect(gradeNumber('Grade 11 - A')).toBe(11);
    expect(gradeNumber('Twelfth grade')).toBe(12);
  });
  it('returns null for kindergarten, empty and out-of-range values', () => {
    for (const v of ['KG 1', 'الروضة الأولى', '', 'Grade 13', 'hello']) expect(gradeNumber(v), v).toBeNull();
  });
});

describe('who signs', () => {
  it('principal depends on the grade band: 1-6 Maryam Abdulqader, 7-12 Najlaa Almulhim', () => {
    for (const g of ['Grade 1', 'Grade 6', 'الصف الثالث']) expect(signersFor(g, 'general').principal).toBe(PEOPLE.principalPrimary);
    for (const g of ['Grade 7', 'Grade 12', 'الصف التاسع']) expect(signersFor(g, 'general').principal).toBe(PEOPLE.principalUpper);
    expect(signersFor('KG 2', 'general').principal).toBeNull();
  });
  it('head of department depends on the section: national Fatimah AlAsaaf, international Peryhan Mohamed', () => {
    expect(signersFor('Grade 5', 'general').hod.en).toContain('Fatimah');
    expect(signersFor('Grade 5', 'international').hod.en).toContain('Peryhan');
    expect(signersFor('', 'international').hod.en).toContain('Peryhan');
  });
  it('vice principal is only suggested for grades 7-12 and the stage follows the grade', () => {
    expect(signersFor('Grade 3', 'general').vice).toBeNull();
    expect(signersFor('Grade 11', 'general').vice?.ar).toBe('أ. مريم الملحم');
    expect(signersFor('Grade 4', 'general').stage?.en).toBe('Primary');
    expect(signersFor('Grade 8', 'general').stage?.en).toBe('Intermediate');
    expect(signersFor('Grade 10', 'general').stage?.en).toBe('Secondary');
  });
});

describe('question groups', () => {
  it('groups consecutive questions of the same type and totals their marks', () => {
    const q = (type: 'mcq' | 'tf' | 'short', marks: number) => ({ ...newQuestion(type), text: 'x', marks });
    const g = groupQuestions([q('mcq', 1), q('mcq', 1), q('tf', 2), q('short', 3), q('short', 2), q('mcq', 1)]);
    expect(g.map((x) => [x.n, x.type, x.items.length, x.marks, x.mixedMarks])).toEqual([[1, 'mcq', 2, 2, false], [2, 'tf', 1, 2, false], [3, 'short', 2, 5, true], [4, 'mcq', 1, 1, false]]);
  });
});
