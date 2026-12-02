import { useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { Notice } from '../components/ui';
import { readJson, writeJson } from '../lib/storage';
import { saveText } from '../lib/download';
import { normalizePaper } from '../lib/quiz';

/** Backup, restore and erase. The school identity itself lives in the templates, so there is nothing else to set up here. */
export function SchoolPage() {
  const { t } = useI18n();
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const backupRef = useRef<HTMLInputElement>(null);

  const backup = () => saveText(JSON.stringify({ app: 'lessonpilot', v: 2, papers: readJson('lp.papers', []) }, null, 2), 'lessonpilot-backup.json', 'application/json');
  const restore = async (f?: File) => {
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d?.app !== 'lessonpilot' || !Array.isArray(d.papers)) throw new Error('bad');
      writeJson('lp.papers', d.papers.map(normalizePaper));
      setMsg({ kind: 'ok', text: t('school.restored', { n: d.papers.length }) });
    } catch { setMsg({ kind: 'err', text: t('school.restoreBad') }); }
  };
  const wipe = () => {
    if (!window.confirm(t('school.wipeConfirm'))) return;
    try { Object.keys(localStorage).filter((k) => k.startsWith('lp.') && k !== 'lp.lang').forEach((k) => localStorage.removeItem(k)); } catch { /* ignore */ }
    window.location.reload();
  };

  return (
    <div className="page">
      <h1>{t('school.title')}</h1>
      <p className="lead">{t('school.lead')}</p>
      {msg && <Notice kind={msg.kind}>{msg.text}</Notice>}
      <div className="card">
        <p>{t('school.dataText')}</p>
        <div className="row">
          <button className="btn" onClick={backup}>{t('school.backup')}</button>
          <button className="btn" onClick={() => backupRef.current?.click()}>{t('school.restore')}</button>
          <button className="btn btn--danger" onClick={wipe}>{t('school.wipe')}</button>
        </div>
        <input ref={backupRef} type="file" accept="application/json,.json" hidden onChange={(e) => { restore(e.target.files?.[0]); e.target.value = ''; }} />
      </div>
    </div>
  );
}
