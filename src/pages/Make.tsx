import { useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useI18n } from '../i18n';
import { Field, Notice, Tabs } from '../components/ui';
import { PaperView, TEMPLATE_BG, type Part } from '../components/Paper';
import { QuestionsEditor } from '../components/QuestionsEditor';
import { PasteQuestions } from '../components/PasteQuestions';
import { usePapers } from '../lib/papers';
import { checkQuestions, hasCoverPage, totalMarks, type Paper, type Track } from '../lib/quiz';
import { LABELS } from '../lib/labels';
import { resolveSigners } from '../lib/people';
import { GRADES, SUBJECTS, TERMS, yearOptions, type L } from '../lib/options';
import { saveBlob, safeName } from '../lib/download';
import { readJson, writeJson } from '../lib/storage';
import { DEFAULTS_KEY, type Defaults } from './Start';

type Step = 'details' | 'questions' | 'download';
type Upd = (patch: Partial<Paper> | ((p: Paper) => Partial<Paper>)) => void;

/** When the paper language changes, translate values that came from the suggestion lists. */
function translate(value: string, to: L): string {
  for (const list of [GRADES, SUBJECTS, TERMS]) {
    for (const from of ['ar', 'en'] as const) {
      const i = list[from].indexOf(value);
      if (i >= 0) return list[to][i];
    }
  }
  return value;
}

export function Make() {
  const { id } = useParams();
  const { t, lang } = useI18n();
  const [sp, setSp] = useSearchParams();
  const [papers, setPapers] = usePapers();
  const paper = papers.find((p) => p.id === id);
  const step = (sp.get('step') as Step) || 'details';
  const go = (s: Step) => setSp({ step: s }, { replace: true });

  if (!paper) return (<div className="page"><Notice kind="warn">{t('editor.notFound')}</Notice><Link className="btn" to="/exam">{t('editor.back')}</Link></div>);

  const update: Upd = (patch) => setPapers((prev) => prev.map((p) => (p.id === id ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch), updatedAt: Date.now() } : p)));
  const back = paper.kind === 'worksheet' ? '/worksheet' : '/exam';
  const steps: [Step, string][] = [['details', t('make.step.details')], ['questions', t('make.step.questions')], ['download', t('make.step.download')]];

  return (
    <div className="page">
      <div className="make-head no-print">
        <Link to={back} className="muted">← {t('editor.back')}</Link>
        <h1>{LABELS[lang].kind[paper.kind]}</h1>
        <ol className="steps" aria-label={t('make.steps')}>
          {steps.map(([s, label], i) => (
            <li key={s}><button className={step === s ? 'on' : ''} aria-current={step === s ? 'step' : undefined} onClick={() => go(s)}><b>{i + 1}</b>{label}</button></li>
          ))}
        </ol>
      </div>
      {step === 'details' && <Details paper={paper} update={update} next={() => go('questions')} />}
      {step === 'questions' && <QuestionsStep paper={paper} update={update} next={() => go('download')} />}
      {step === 'download' && <Download paper={paper} update={update} fix={() => go('questions')} />}
    </div>
  );
}

/* ------------------------------------------------------------------ step 1: details */
function Combo({ id, label, value, options, onChange, ph }: { id: string; label: string; value: string; options: string[]; onChange: (v: string) => void; ph?: string }) {
  return (
    <Field label={label} htmlFor={id}>
      <input id={id} list={`${id}-list`} value={value} dir="auto" placeholder={ph} onChange={(e) => onChange(e.target.value)} autoComplete="off" />
      <datalist id={`${id}-list`}>{options.map((o) => <option key={o} value={o} />)}</datalist>
    </Field>
  );
}

function Details({ paper, update, next }: { paper: Paper; update: Upd; next: () => void }) {
  const { t } = useI18n();
  const exam = hasCoverPage(paper.kind);
  const L = paper.lang;
  const years = yearOptions();
  const sg = resolveSigners(paper);
  const remember = (patch: Partial<Paper>) => {
    const keep = (['track', 'lang', 'year', 'term'] as const).filter((k) => k in patch);
    if (keep.length) writeJson(DEFAULTS_KEY, { ...readJson<Defaults>(DEFAULTS_KEY, {}), ...Object.fromEntries(keep.map((k) => [k, patch[k]])) });
  };
  const set = (patch: Partial<Paper>) => { update(patch); remember(patch); };
  const switchLang = (lang: L, extra: Partial<Paper> = {}) => set({ lang, ...extra, grade: translate(paper.grade, lang), subject: translate(paper.subject, lang), term: translate(paper.term, lang) });
  const setTrack = (track: Track) => switchLang(track === 'international' ? 'en' : 'ar', { track });
  return (
    <div className="card form-grid">
      <Field label={t('make.track')} htmlFor="m-track" hint={t('make.trackHint')}>
        <select id="m-track" value={paper.track} onChange={(e) => setTrack(e.target.value as Track)}>
          <option value="general">{t('make.track.general')}</option><option value="international">{t('make.track.international')}</option>
        </select>
      </Field>
      <Field label={t('make.lang')} htmlFor="m-lang" hint={t('make.langHint')}>
        <select id="m-lang" value={paper.lang} onChange={(e) => switchLang(e.target.value as L)}><option value="ar">العربية</option><option value="en">English</option></select>
      </Field>
      <Combo id="m-year" label={t('make.year')} value={paper.year} options={years} ph={years[1]} onChange={(v) => set({ year: v })} />
      <Combo id="m-term" label={t('make.term')} value={paper.term} options={TERMS[L]} onChange={(v) => set({ term: v })} />
      <Combo id="m-grade" label={t('make.grade')} value={paper.grade} options={GRADES[L]} onChange={(v) => set({ grade: v })} />
      <Combo id="m-subject" label={t('make.subject')} value={paper.subject} options={SUBJECTS[L]} onChange={(v) => set({ subject: v })} />
      <Field label={t('make.date')} htmlFor="m-date"><input id="m-date" type="date" value={/^\d{4}-\d{2}-\d{2}$/.test(paper.date) ? paper.date : ''} onChange={(e) => set({ date: e.target.value })} /></Field>
      {exam ? (
        <>
          <Field label={t('make.duration')} htmlFor="m-dur"><input id="m-dur" inputMode="numeric" value={paper.duration} onChange={(e) => set({ duration: e.target.value })} placeholder="45" /></Field>
          <Field label={t('make.pages')} htmlFor="m-pages" hint={t('make.pagesHint')}><input id="m-pages" inputMode="numeric" value={paper.pages} onChange={(e) => set({ pages: e.target.value })} /></Field>
        </>
      ) : (
        <>
          <Field label={t('make.number')} htmlFor="m-no"><input id="m-no" inputMode="numeric" value={paper.quizNo} onChange={(e) => set({ quizNo: e.target.value })} placeholder="1" /></Field>
          <Field label={t('make.topic')} htmlFor="m-title"><input id="m-title" value={paper.title} dir="auto" onChange={(e) => set({ title: e.target.value })} /></Field>
        </>
      )}
      <div className="form-grid__wide signers" aria-label={t('make.signers')}>
        <b>{t('make.signers')}</b>
        <span>{t('make.principal')}: <em>{sg.principal || t('make.unknown')}</em></span>
        {exam && <span>{t('make.hod')}: <em>{sg.hod}</em></span>}
        {!exam && sg.vice && <span>{t('make.vice')}: <em>{sg.vice}</em></span>}
      </div>
      <details className="form-grid__wide more">
        <summary>{t('make.more')}</summary>
        <div className="form-grid">
          <Field label={t('make.principal')} htmlFor="m-pr"><input id="m-pr" value={paper.principal} dir="auto" placeholder={sg.principal} onChange={(e) => set({ principal: e.target.value })} /></Field>
          {exam && <Field label={t('make.hod')} htmlFor="m-hod"><input id="m-hod" value={paper.hod} dir="auto" placeholder={sg.hod} onChange={(e) => set({ hod: e.target.value })} /></Field>}
          {exam && <Field label={t('make.stage')} htmlFor="m-stage"><input id="m-stage" value={paper.stage} dir="auto" placeholder={sg.stage} onChange={(e) => set({ stage: e.target.value })} /></Field>}
          {!exam && <Field label={t('make.vice')} htmlFor="m-vice"><input id="m-vice" value={paper.vice} dir="auto" placeholder={sg.vice} onChange={(e) => set({ vice: e.target.value })} /></Field>}
        </div>
      </details>
      <div className="form-grid__wide row row--end"><button className="btn btn--primary" onClick={next}>{t('make.next')}</button></div>
    </div>
  );
}

/* ------------------------------------------------------------------ step 2: questions */
function QuestionsStep({ paper, update, next }: { paper: Paper; update: Upd; next: () => void }) {
  const { t } = useI18n();
  const [tab, setTab] = useState<'paste' | 'edit'>(paper.questions.some((q) => q.text.trim()) ? 'edit' : 'paste');
  return (
    <div className="stack">
      <Tabs<'paste' | 'edit'> value={tab} onChange={setTab} items={[{ id: 'paste', label: t('make.paste') }, { id: 'edit', label: t('make.edit', { n: paper.questions.length }) }]} />
      {tab === 'paste' ? <PasteQuestions paper={paper} update={update} done={() => setTab('edit')} /> : <QuestionsEditor paper={paper} update={update} />}
      <div className="row row--end"><button className="btn btn--primary" onClick={next} disabled={paper.questions.length === 0}>{t('make.next')}</button></div>
    </div>
  );
}

/* ------------------------------------------------------------------ step 3: download */
function Download({ paper, update, fix }: { paper: Paper; update: Upd; fix: () => void }) {
  const { t } = useI18n();
  const [part, setPart] = useState<Part>('all');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const issues = checkQuestions(paper.questions);
  const parts: [Part, string][] = [['all', t('preview.all')], ['student', t('preview.student')], ['key', t('preview.key')]];
  const docx = async () => {
    setBusy(true); setErr('');
    try {
      const { buildPaperDocx, loadBackgrounds } = await import('../lib/docx'); // loaded only when needed to keep the first page fast
      const bg = await loadBackgrounds(TEMPLATE_BG);
      saveBlob(await buildPaperDocx(paper, part, bg), `${safeName(paper.title || paper.subject || LABELS[paper.lang].kind[paper.kind])}${part === 'key' ? '-key' : ''}.docx`);
    } catch { setErr(t('preview.docxFail')); } finally { setBusy(false); }
  };
  if (paper.questions.length === 0) return (<Notice kind="warn">{t('make.noQuestions')} <button className="btn btn--sm" onClick={fix}>{t('make.addQuestions')}</button></Notice>);
  return (
    <div className="stack">
      <div className="no-print stack">
        {issues.length > 0 && <Notice kind="warn">{t('preview.issues', { n: issues.length })} <button className="btn btn--sm" onClick={fix}>{t('make.fix')}</button></Notice>}
        <div className="toolbar">
          <div className="segment" role="group" aria-label={t('preview.part')}>
            {parts.map(([id, label]) => <button key={id} className={part === id ? 'on' : ''} aria-pressed={part === id} onClick={() => setPart(id)}>{label}</button>)}
          </div>
          <label className="mini inline"><span>{t('make.version')}</span>
            <select value={paper.version} onChange={(e) => update({ version: e.target.value as Paper['version'] })}><option value="">—</option>{(['A', 'B', 'C', 'D'] as const).map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
          <span className="grow" />
          <button className="btn btn--primary" onClick={() => window.print()}>{t('preview.print')}</button>
          <button className="btn" onClick={docx} disabled={busy}>{busy ? t('preview.working') : t('preview.word')}</button>
        </div>
        <p className="field__hint">{t('preview.printHint')} · {t('papers.qCount', { n: paper.questions.length })} · {t('papers.marks', { n: totalMarks(paper) })}</p>
        {err && <Notice kind="err">{err}</Notice>}
      </div>
      <div className="preview-frame"><PaperView paper={paper} part={part} /></div>
    </div>
  );
}
