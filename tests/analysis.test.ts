import { describe, expect, it } from 'vitest';
import { analyze, buildDataset, clampScores, parseTable, SAMPLE_CSV, toNumber } from '../src/lib/analysis';

describe('parseTable / toNumber', () => {
  it('detects tabs (Excel paste), commas, semicolons and quoted cells', () => {
    expect(parseTable('a\tb\n1\t2')).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseTable('a;b\n1;2')).toEqual([['a', 'b'], ['1', '2']]);
    expect(parseTable('name,q1\n"Smith, A",3')).toEqual([['name', 'q1'], ['Smith, A', '3']]);
  });
  it('reads Arabic digits and decimal commas', () => {
    expect(toNumber('٣')).toBe(3);
    expect(toNumber('2,5')).toBe(2.5);
    expect(toNumber('٢٫٥')).toBe(2.5);
    expect(toNumber('غائب')).toBeNull();
    expect(toNumber('')).toBeNull();
  });
});

describe('buildDataset', () => {
  it('uses a Max row when present and otherwise the highest observed score', () => {
    const withMax = buildDataset(parseTable('Student,Q1,Q2\nMax,2,5\nA,1,4\nB,2,5')) as any;
    expect(withMax.questions.map((q: any) => q.max)).toEqual([2, 5]);
    expect(withMax.students).toHaveLength(2);
    const noMax = buildDataset(parseTable('Student,Q1\nA,1\nB,3')) as any;
    expect(noMax.questions[0].max).toBe(3);
  });
  it('excludes absent and empty rows instead of counting them as zero, and reports them', () => {
    const ds = buildDataset(parseTable('Student,Q1,Q2\nMax,2,2\nA,2,1\nB,غائب,غائب\nC,,\nD,1,')) as any;
    expect(ds.students.map((s: any) => s.id)).toEqual(['A', 'D']);
    expect(ds.students[1].scores).toEqual([1, 0]); // a blank cell inside a sat test is a 0
    expect(ds.excluded.map((e: any) => [e.id, e.reason])).toEqual([['B', 'absent'], ['C', 'empty']]);
  });
  it('rejects tables that are too small', () => {
    expect(buildDataset([['a']])).toEqual({ error: 'tooFew' });
    expect(buildDataset([['a'], ['b']])).toEqual({ error: 'noQuestions' });
  });
  it('clamps scores above the item maximum and counts them', () => {
    const ds = buildDataset(parseTable('S,Q1\nMax,2\nA,5\nB,1')) as any;
    const r = clampScores(ds);
    expect(r.clamped).toBe(1);
    expect(r.ds.students[0].scores).toEqual([2]);
  });
});

describe('analyze', () => {
  const ds = buildDataset(parseTable(SAMPLE_CSV)) as any;
  const a = analyze(ds, 50);

  it('computes class statistics by hand-checkable values', () => {
    expect(a.n).toBe(12);
    expect(a.totalMax).toBe(15);
    // S04 and S11 score 15/15, S12 scores 2/15
    expect(a.max).toBeCloseTo(100);
    expect(a.min).toBeCloseTo((2 / 15) * 100);
    const totals = ds.students.map((s: any) => s.scores.reduce((x: number, y: number) => x + y, 0));
    expect(a.mean).toBeCloseTo((totals.reduce((x: number, y: number) => x + y, 0) / 12 / 15) * 100);
    expect(a.bands.reduce((s: number, b: any) => s + b.count, 0)).toBe(12);
  });

  it('item difficulty is mean / max and flags are consistent', () => {
    const q1 = a.items[0];
    expect(q1.p).toBeCloseTo((2 + 2 + 1 + 2 + 0 + 2 + 1 + 2 + 2 + 1 + 2 + 0) / 12 / 2);
    for (const it of a.items) {
      if (it.flag === 'hard') expect(it.p).toBeLessThan(0.3);
      if (it.flag === 'easy') expect(it.p).toBeGreaterThan(0.9);
    }
  });

  it('discrimination uses upper vs lower 27% and needs at least 10 students', () => {
    expect(a.discNeedsMore).toBe(false);
    expect(a.items.every((i: any) => i.disc !== null)).toBe(true);
    const small = analyze(buildDataset(parseTable('S,Q1,Q2,Q3\nA,1,1,1\nB,0,0,0\nC,1,0,1\nD,1,1,0\nE,0,1,1')) as any);
    expect(small.discNeedsMore).toBe(true);
    expect(small.items.every((i: any) => i.disc === null)).toBe(true);
  });

  it('puts students in support / core / challenge by percent and ranks ties together', () => {
    const byId = Object.fromEntries(a.students.map((s: any) => [s.id, s]));
    expect(byId.S12.level).toBe('support');
    expect(byId.S04.level).toBe('challenge');
    expect(byId.S04.rank).toBe(byId.S11.rank);
    expect(byId.S12.rank).toBe(12);
  });

  it('reteach groups list only students who scored under half on a class-hard item', () => {
    for (const g of a.reteach) {
      const i = g.item;
      expect(a.items[i].p).toBeLessThan(0.5);
      for (const id of g.students) expect(a.students.find((s: any) => s.id === id)!.weak).toContain(i);
    }
  });

  it('alpha is within a sane range for the sample and absent when impossible', () => {
    expect(a.alpha).not.toBeNull();
    expect(a.alpha!).toBeGreaterThan(0.3);
    expect(a.alpha!).toBeLessThanOrEqual(1);
    const flat = analyze(buildDataset(parseTable('S,Q1,Q2,Q3\nA,1,1,1\nB,1,1,1\nC,1,1,1\nD,1,1,1\nE,1,1,1')) as any);
    expect(flat.alpha).toBeNull();
  });
});
