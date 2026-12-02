import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { Notice } from './ui';
import { parseQuestions, type Paper } from '../lib/quiz';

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

type Upd = (patch: Partial<Paper> | ((p: Paper) => Partial<Paper>)) => void;

/** One box: paste or upload all the questions, they become the paper. */
export function PasteQuestions({ paper, update, done }: { paper: Paper; update: Upd; done: () => void }) {
  const { t } = useI18n();
  const [raw, setRaw] = useState('');
  const [err, setErr] = useState('');
  const [showFmt, setShowFmt] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const res = useMemo(() => (raw.trim() ? parseQuestions(raw) : null), [raw]);
  const have = paper.questions.some((q) => q.text.trim());

  const apply = (replace: boolean) => {
    if (!res) return;
    update((p) => ({ questions: [...(replace ? [] : p.questions.filter((q) => q.text.trim())), ...res.questions] }));
    setRaw(''); done();
  };
  const upload = async (f?: File) => {
    if (!f) return;
    setErr('');
    try {
      if (/\.docx$/i.test(f.name)) {
        const mammoth = await import('mammoth/mammoth.browser');
        setRaw((await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value);
      } else if (/\.(txt|md)$/i.test(f.name)) setRaw(await f.text());
      else setErr(t('paste.fileType'));
    } catch { setErr(t('paste.fileFail')); }
  };

  return (
    <div className="stack">
      <div className="card">
        <p className="lead-sm">{t('paste.lead')}</p>
        <textarea rows={12} dir="auto" value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={EXAMPLE} aria-label={t('paste.label')} />
        <div className="row">
          <button className="btn" onClick={() => fileRef.current?.click()}>{t('paste.upload')}</button>
          <button className="btn btn--ghost" onClick={() => setShowFmt((v) => !v)} aria-expanded={showFmt}>{t('paste.format')}</button>
          <Link className="btn btn--ghost" to="/prompts?t=quiz">{t('paste.getPrompt')}</Link>
        </div>
        <input ref={fileRef} type="file" accept=".docx,.txt,.md" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ''; }} />
        {err && <Notice kind="err">{err}</Notice>}
        {showFmt && <pre className="sample" dir="auto">{EXAMPLE}</pre>}
      </div>
      {res && (
        <div className="card">
          <h3>{t('import.found', { n: res.questions.length })}</h3>
          {res.questions.length === 0 && <Notice kind="warn">{t('import.none')}</Notice>}
          {res.warnings.length > 0 && <Notice kind="warn"><b>{t('import.warnings')}</b><ul className="issues">{res.warnings.map((w, i) => <li key={i}>{t(('import.warn.' + w.code) as 'import.warn.noAnswer', { n: w.n })}</li>)}</ul></Notice>}
          <ol className="preview-list">{res.questions.map((q) => <li key={q.id}><span className="tag">{t(('qtype.' + q.type) as 'qtype.mcq')}</span> {q.text}</li>)}</ol>
          <div className="row">
            <button className="btn btn--primary" disabled={!res.questions.length} onClick={() => apply(!have)}>{have ? t('import.append') : t('paste.use')}</button>
            {have && <button className="btn" disabled={!res.questions.length} onClick={() => apply(true)}>{t('import.replace')}</button>}
          </div>
        </div>
      )}
    </div>
  );
}
