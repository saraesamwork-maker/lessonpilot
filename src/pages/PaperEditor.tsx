import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useI18n } from '../i18n';
import { Field, Notice, Tabs } from '../components/ui';
import { PaperView, type Part } from '../components/Paper';
import { usePapers } from '../lib/papers';
import { useSchool } from '../lib/school';
import { BLOOM, checkQuestions, COVER_STYLES, newQuestion, PAPER_KINDS, parseQuestions, QTYPES, totalMarks, type Paper, type QType, type Question } from '../lib/quiz';
import { LABELS } from '../lib/labels';
import { saveBlob, safeName } from '../lib/download';
import { uid } from '../lib/storage';

type Tab = 'questions' | 'cover' | 'import' | 'preview';
const EXAMPLE = `1. What gas do plants take in for photosynthesis?
a) Oxygen
b) Carbon dioxide
c) Nitrogen
d) Hydrogen
Answer: b

2. [T/F] The roots of a plant make its food.
Answer: False

3. [Short] Name the green pigment found in leaves.
Answer: Chlorophyll`;

export function PaperEditor() {
  const { id } = useParams();
  const nav = useNavigate();
  const { t } = useI18n();
  const [sp, setSp] = useSearchParams();
  const [papers, setPapers] = usePapers();
  const [school] = useSchool();
  const paper = papers.find((p) => p.id === id);
  const tab = (sp.get('tab') as Tab) || 'questions';
  const setTab = (v: Tab) => setSp({ tab: v }, { replace: true });

  const update = (patch: Partial<Paper> | ((p: Paper) => Partial<Paper>)) =>
    setPapers((prev) => prev.map((p) => (p.id === id ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch), updatedAt: Date.now() } : p)));

  if (!paper) {
    return (<div className="page"><Notice kind="warn">{t('editor.notFound')}</Notice><Link className="btn" to="/quiz">{t('editor.back')}</Link></div>);
  }

  return (
    <div className="page">
      <div className="editor-head no-print">
        <div>
          <Link to="/quiz" className="muted">← {t('editor.back')}</Link>
          <h1>{paper.title || t('papers.untitled')}</h1>
        </div>
        <div className="muted editor-total">{t('papers.qCount', { n: paper.questions.length })} · {t('papers.marks', { n: totalMarks(paper) })}</div>
      </div>
      <div className="no-print">
        <Tabs<Tab> value={tab} onChange={setTab} items={[
          { id: 'questions', label: t('editor.tab.questions') }, { id: 'cover', label: t('editor.tab.cover') },
          { id: 'import', label: t('editor.tab.import') }, { id: 'preview', label: t('editor.tab.preview') }]} />
      </div>
      {tab === 'questions' && <Questions paper={paper} update={update} />}
      {tab === 'cover' && <CoverTab paper={paper} update={update} />}
      {tab === 'import' && <ImportTab paper={paper} update={update} done={() => setTab('questions')} />}
      {tab === 'preview' && <PreviewTab paper={paper} school={school} onDelete={() => { setPapers((p) => p.filter((x) => x.id !== paper.id)); nav('/quiz'); }} />}
    </div>
  );
}

type Upd = (patch: Partial<Paper> | ((p: Paper) => Partial<Paper>)) => void;

/* ------------------------------------------------------------------ questions */
function Questions({ paper, update }: { paper: Paper; update: Upd }) {
  const { t } = useI18n();
  const issues = useMemo(() => checkQuestions(paper.questions), [paper.questions]);
  const setQ = (qid: string, patch: Partial<Question>) => update((p) => ({ questions: p.questions.map((q) => (q.id === qid ? { ...q, ...patch } : q)) }));
  const move = (i: number, d: -1 | 1) => update((p) => { const a = p.questions.slice(); const j = i + d; if (j < 0 || j >= a.length) return {}; [a[i], a[j]] = [a[j], a[i]]; return { questions: a }; });
  const add = (type: QType) => update((p) => ({ questions: [...p.questions, newQuestion(type)] }));

  return (
    <div className="stack no-print">
      <Field label={t('editor.title')} htmlFor="ptitle"><input id="ptitle" value={paper.title} dir="auto" onChange={(e) => update({ title: e.target.value })} placeholder={t('editor.titlePh')} /></Field>
      {issues.length > 0 && (
        <Notice kind="warn">
          <b>{t('editor.issues', { n: issues.length })}</b>
          <ul className="issues">{issues.slice(0, 8).map((i, k) => <li key={k}>{t('editor.issue.' + i.code as 'editor.issue.noText', { n: i.n })}</li>)}</ul>
        </Notice>
      )}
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
              <span className="field__hint">{t('editor.correctHint')}</span>
            </div>
          )}
          {(q.type === 'short' || q.type === 'fill' || q.type === 'essay') && (
            <Field label={t('editor.modelAnswer')}><textarea value={q.answer} dir="auto" rows={q.type === 'essay' ? 3 : 1} onChange={(e) => setQ(q.id, { answer: e.target.value })} /></Field>
          )}
          <div className="row row--wrap">
            <label className="mini"><span>{t('editor.marks')}</span><input type="number" min={0} step={0.5} value={q.marks} onChange={(e) => setQ(q.id, { marks: Number(e.target.value) })} /></label>
            <label className="mini"><span>{t('editor.bloom')}</span>
              <select value={q.bloom} onChange={(e) => setQ(q.id, { bloom: e.target.value as Question['bloom'] })}><option value="">—</option>{BLOOM.map((b) => <option key={b} value={b}>{t(('bloom.' + b) as 'bloom.remember')}</option>)}</select></label>
            {(q.type === 'short' || q.type === 'essay') && <label className="mini"><span>{t('editor.lines')}</span><input type="number" min={1} max={20} value={q.lines} onChange={(e) => setQ(q.id, { lines: Math.max(1, Math.min(20, Number(e.target.value) || 1)) })} /></label>}
          </div>
        </article>
      ))}
      <div className="card">
        <b>{t('editor.add')}</b>
        <div className="chips">{QTYPES.map((x) => <button key={x} className="btn" onClick={() => add(x)}>+ {t(('qtype.' + x) as 'qtype.mcq')}</button>)}</div>
        <p className="field__hint">{t('editor.bloomTip')}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ cover & details */
function CoverTab({ paper, update }: { paper: Paper; update: Upd }) {
  const { t, lang } = useI18n();
  const [school] = useSchool();
  const text = (key: keyof Paper, label: string, extra?: { ph?: string; id: string }) => (
    <Field label={label} htmlFor={extra?.id}><input id={extra?.id} value={String(paper[key] ?? '')} dir="auto" placeholder={extra?.ph} onChange={(e) => update({ [key]: e.target.value } as Partial<Paper>)} /></Field>
  );
  const L = LABELS[paper.lang];
  return (
    <div className="grid grid--2 no-print">
      <div className="card">
        <h2>{t('cover.details')}</h2>
        <Field label={t('cover.kind')}><select value={paper.kind} onChange={(e) => update({ kind: e.target.value as Paper['kind'] })}>{PAPER_KINDS.map((k) => <option key={k} value={k}>{LABELS[lang].kind[k]}</option>)}</select></Field>
        {text('title', t('editor.title'), { id: 'c-title' })}
        <div className="grid grid--2 tight">{text('subject', t('cover.subject'), { id: 'c-sub' })}{text('grade', t('cover.grade'), { id: 'c-gr' })}</div>
        <div className="grid grid--2 tight">{text('section', t('cover.section'), { id: 'c-sec' })}{text('term', t('cover.term'), { id: 'c-term' })}</div>
        <div className="grid grid--2 tight">{text('date', t('cover.date'), { id: 'c-date' })}{text('duration', t('cover.duration'), { id: 'c-dur', ph: '45' })}</div>
        {text('teacher', t('cover.teacher'), { id: 'c-teach', ph: school.teacher })}
        <Field label={t('cover.instructions')} hint={t('cover.instructionsHint')}>
          <textarea rows={4} dir="auto" value={paper.instructions.join('\n')} onChange={(e) => update({ instructions: e.target.value.split('\n') })} placeholder={L.defaultInstructions.join('\n')} />
        </Field>
      </div>
      <div className="card">
        <h2>{t('cover.design')}</h2>
        <Field label={t('cover.paperLang')}>
          <select value={paper.lang} onChange={(e) => update({ lang: e.target.value as 'ar' | 'en' })}><option value="ar">العربية</option><option value="en">English</option></select>
        </Field>
        <div className="styles" role="radiogroup" aria-label={t('cover.style')}>
          {COVER_STYLES.map((s) => (
            <button key={s} role="radio" aria-checked={paper.coverStyle === s} className={`style style--${s} ${paper.coverStyle === s ? 'on' : ''}`} onClick={() => update({ coverStyle: s })}>
              <span className="style__thumb"><i /><i /><i /></span>{t(('cover.style.' + s) as 'cover.style.classic')}
            </button>
          ))}
        </div>
        <label className="check"><input type="checkbox" checked={paper.showCover} onChange={(e) => update({ showCover: e.target.checked })} /> {t('cover.showCover')}</label>
        <label className="check"><input type="checkbox" checked={paper.showNameLine} onChange={(e) => update({ showNameLine: e.target.checked })} /> {t('cover.showName')}</label>
        <label className="check"><input type="checkbox" checked={paper.showScoreBox} onChange={(e) => update({ showScoreBox: e.target.checked })} /> {t('cover.showScore')}</label>
        <label className="check"><input type="checkbox" checked={paper.useSchool} onChange={(e) => update({ useSchool: e.target.checked })} /> {t('cover.useSchool')}{!school.name && !school.logo && <> — <Link to="/school">{t('cover.setSchool')}</Link></>}</label>
        <Field label={t('cover.version')} hint={t('cover.versionHint')}>
          <select value={paper.version} onChange={(e) => update({ version: e.target.value as Paper['version'] })}>
            <option value="">{t('cover.version.none')}</option>{(['A', 'B', 'C', 'D'] as const).map((v) => <option key={v} value={v}>{t('cover.version.n', { v })}</option>)}
          </select>
        </Field>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ import */
function ImportTab({ paper, update, done }: { paper: Paper; update: Upd; done: () => void }) {
  const { t } = useI18n();
  const [raw, setRaw] = useState('');
  const res = useMemo(() => (raw.trim() ? parseQuestions(raw) : null), [raw]);
  const apply = (replace: boolean) => {
    if (!res) return;
    const keep = replace ? [] : paper.questions.filter((q) => q.text.trim() || q.options.some((o) => o.trim()));
    update({ questions: [...keep, ...res.questions] });
    done();
  };
  return (
    <div className="stack no-print">
      <div className="card">
        <h2>{t('import.title')}</h2>
        <p>{t('import.lead')}</p>
        <div className="row"><Link className="btn" to="/prompts?t=quiz">{t('import.getPrompt')}</Link><button className="btn btn--ghost" onClick={() => setRaw(EXAMPLE)}>{t('import.example')}</button></div>
        <Field label={t('import.paste')} htmlFor="imp"><textarea id="imp" rows={12} dir="auto" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={EXAMPLE} /></Field>
      </div>
      {res && (
        <div className="card">
          <h2>{t('import.found', { n: res.questions.length })}</h2>
          {res.questions.length === 0 && <Notice kind="warn">{t('import.none')}</Notice>}
          {res.warnings.length > 0 && <Notice kind="warn"><b>{t('import.warnings')}</b><ul className="issues">{res.warnings.map((w, i) => <li key={i}>{t(('import.warn.' + w.code) as 'import.warn.noAnswer', { n: w.n })}</li>)}</ul></Notice>}
          <ol className="preview-list">{res.questions.map((q) => <li key={q.id}><span className="tag">{t(('qtype.' + q.type) as 'qtype.mcq')}</span> {q.text}</li>)}</ol>
          <div className="row">
            <button className="btn btn--primary" disabled={!res.questions.length} onClick={() => apply(false)}>{t('import.append')}</button>
            <button className="btn" disabled={!res.questions.length} onClick={() => apply(true)}>{t('import.replace')}</button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ preview / export */
function PreviewTab({ paper, school, onDelete }: { paper: Paper; school: ReturnType<typeof useSchool>[0]; onDelete: () => void }) {
  const { t } = useI18n();
  const [part, setPart] = useState<Part>(paper.showCover ? 'all' : 'student');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const issues = checkQuestions(paper.questions);
  const parts: [Part, string][] = [['all', t('preview.all')], ['student', t('preview.student')], ['key', t('preview.key')], ['cover', t('preview.cover')]];
  const docx = async () => {
    setBusy(true); setErr('');
    try {
      const { buildPaperDocx, loadLogo } = await import('../lib/docx'); // loaded only when needed to keep the first page fast
      const logo = school.logo ? await loadLogo(school.logo) : null;
      saveBlob(await buildPaperDocx(paper, school, part, logo), `${safeName(paper.title || LABELS[paper.lang].kind[paper.kind])}${part === 'key' ? '-key' : part === 'cover' ? '-cover' : ''}.docx`);
    } catch { setErr(t('preview.docxFail')); } finally { setBusy(false); }
  };
  return (
    <div className="stack">
      <div className="no-print stack">
        {issues.length > 0 && <Notice kind="warn">{t('preview.issues', { n: issues.length })}</Notice>}
        <div className="toolbar">
          <div className="segment" role="group" aria-label={t('preview.part')}>
            {parts.map(([id, label]) => <button key={id} className={part === id ? 'on' : ''} aria-pressed={part === id} onClick={() => setPart(id)}>{label}</button>)}
          </div>
          <span className="grow" />
          <button className="btn btn--primary" onClick={() => window.print()}>{t('preview.print')}</button>
          <button className="btn" onClick={docx} disabled={busy}>{busy ? t('preview.working') : t('preview.word')}</button>
        </div>
        <p className="field__hint">{t('preview.printHint')}</p>
        {err && <Notice kind="err">{err}</Notice>}
      </div>
      <div className="preview-frame"><PaperView paper={paper} school={school} part={part} /></div>
      <div className="no-print"><button className="btn btn--ghost" onClick={() => { if (window.confirm(t('papers.deleteConfirm'))) onDelete(); }}>{t('papers.delete')}</button></div>
    </div>
  );
}
