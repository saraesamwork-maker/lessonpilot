import { useMemo } from 'react';
import { useI18n } from '../i18n';
import { Notice } from './ui';
import { BLOOM, checkQuestions, newQuestion, QTYPES, type Paper, type QType, type Question } from '../lib/quiz';
import { uid } from '../lib/storage';

type Upd = (patch: Partial<Paper> | ((p: Paper) => Partial<Paper>)) => void;

export function QuestionsEditor({ paper, update }: { paper: Paper; update: Upd }) {
  const { t } = useI18n();
  const issues = useMemo(() => checkQuestions(paper.questions), [paper.questions]);
  const setQ = (qid: string, patch: Partial<Question>) => update((p) => ({ questions: p.questions.map((q) => (q.id === qid ? { ...q, ...patch } : q)) }));
  const move = (i: number, d: -1 | 1) => update((p) => { const a = p.questions.slice(); const j = i + d; if (j < 0 || j >= a.length) return {}; [a[i], a[j]] = [a[j], a[i]]; return { questions: a }; });
  const add = (type: QType) => update((p) => ({ questions: [...p.questions, newQuestion(type)] }));

  return (
    <div className="stack">
      {issues.length > 0 && (
        <Notice kind="warn">
          <b>{t('editor.issues', { n: issues.length })}</b>
          <ul className="issues">{issues.slice(0, 8).map((i, k) => <li key={k}>{t('editor.issue.' + i.code as 'editor.issue.noText', { n: i.n })}</li>)}</ul>
        </Notice>
      )}
      {paper.questions.length === 0 && <p className="muted">{t('editor.empty')}</p>}
      {paper.questions.map((q, i) => (
        <article key={q.id} className="card q-edit" aria-label={t('editor.questionN', { n: i + 1 })}>
          <div className="q-edit__bar">
            <b>{t('editor.questionN', { n: i + 1 })}</b>
            <select value={q.type} onChange={(e) => { const type = e.target.value as QType; const f = newQuestion(type); setQ(q.id, { type, options: type === 'mcq' ? (q.options.length >= 2 ? q.options : f.options) : [], correct: type === 'mcq' ? (q.correct ?? 0) : null, tf: type === 'tf' ? (q.tf ?? true) : null, lines: type === 'essay' ? 6 : 2 }); }} aria-label={t('editor.type')}>
              {QTYPES.map((x) => <option key={x} value={x}>{t(('qtype.' + x) as 'qtype.mcq')}</option>)}
            </select>
            <span className="grow" />
            <button className="btn btn--ghost btn--sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label={t('editor.up')}>↑</button>
            <button className="btn btn--ghost btn--sm" onClick={() => move(i, 1)} disabled={i === paper.questions.length - 1} aria-label={t('editor.down')}>↓</button>
            <button className="btn btn--ghost btn--sm" onClick={() => update((p) => { const a = p.questions.slice(); a.splice(i + 1, 0, { ...q, id: uid(), options: [...q.options] }); return { questions: a }; })}>{t('editor.duplicate')}</button>
            <button className="btn btn--ghost btn--sm" onClick={() => update((p) => ({ questions: p.questions.filter((x) => x.id !== q.id) }))}>{t('editor.remove')}</button>
          </div>
          <textarea value={q.text} dir="auto" rows={2} onChange={(e) => setQ(q.id, { text: e.target.value })} placeholder={t('editor.questionPh')} aria-label={t('editor.questionText')} />

          {q.type === 'mcq' && (
            <div className="opts">
              {q.options.map((o, k) => (
                <div key={k} className="opt">
                  <input type="radio" name={`c-${q.id}`} checked={q.correct === k} onChange={() => setQ(q.id, { correct: k })} aria-label={t('editor.markCorrect')} />
                  <input value={o} dir="auto" onChange={(e) => setQ(q.id, { options: q.options.map((x, j) => (j === k ? e.target.value : x)) })} placeholder={t('editor.optionPh', { n: k + 1 })} aria-label={t('editor.optionPh', { n: k + 1 })} />
                  <button className="btn btn--ghost btn--sm" disabled={q.options.length <= 2} onClick={() => setQ(q.id, { options: q.options.filter((_, j) => j !== k), correct: q.correct === null ? null : q.correct === k ? 0 : q.correct > k ? q.correct - 1 : q.correct })} aria-label={t('editor.removeOption')}>×</button>
                </div>
              ))}
              <div className="row"><button className="btn btn--ghost btn--sm" disabled={q.options.length >= 6} onClick={() => setQ(q.id, { options: [...q.options, ''] })}>+ {t('editor.addOption')}</button><span className="field__hint">{t('editor.correctHint')}</span></div>
            </div>
          )}
          {q.type === 'tf' && (
            <div className="row">
              <label className="radio"><input type="radio" name={`tf-${q.id}`} checked={q.tf === true} onChange={() => setQ(q.id, { tf: true })} /> {t('editor.true')}</label>
              <label className="radio"><input type="radio" name={`tf-${q.id}`} checked={q.tf === false} onChange={() => setQ(q.id, { tf: false })} /> {t('editor.false')}</label>
            </div>
          )}
          {(q.type === 'short' || q.type === 'fill' || q.type === 'essay') && (
            <label className="field"><span className="field__label">{t('editor.modelAnswer')}</span><textarea value={q.answer} dir="auto" rows={q.type === 'essay' ? 3 : 1} onChange={(e) => setQ(q.id, { answer: e.target.value })} /></label>
          )}
          <div className="row row--wrap">
            <label className="mini"><span>{t('editor.marks')}</span><input type="number" min={0} step={0.5} value={q.marks} onChange={(e) => setQ(q.id, { marks: Number(e.target.value) })} /></label>
            <label className="mini"><span>{t('editor.bloom')}</span>
              <select value={q.bloom} onChange={(e) => setQ(q.id, { bloom: e.target.value as Question['bloom'] })}><option value="">—</option>{BLOOM.map((b) => <option key={b} value={b}>{t(('bloom.' + b) as 'bloom.remember')}</option>)}</select></label>
            {(q.type === 'short' || q.type === 'essay') && <label className="mini"><span>{t('editor.lines')}</span><input type="number" min={1} max={20} value={q.lines} onChange={(e) => setQ(q.id, { lines: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })} /></label>}
          </div>
        </article>
      ))}
      <div className="chips">{QTYPES.map((x) => <button key={x} className="btn" onClick={() => add(x)}>+ {t(('qtype.' + x) as 'qtype.mcq')}</button>)}</div>
    </div>
  );
}
