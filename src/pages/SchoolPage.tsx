import { useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { Field, Notice } from '../components/ui';
import { fileToLogo, useSchool } from '../lib/school';
import { readJson, writeJson } from '../lib/storage';
import { saveText } from '../lib/download';

const ACCENTS = ['#0B3048', '#008F83', '#1F4E8C', '#7A2E4D', '#2F6B3E', '#B4572A'];

export function SchoolPage() {
  const { t } = useI18n();
  const [school, setSchool] = useSchool();
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);

  const onLogo = async (f?: File) => {
    if (!f) return;
    try { setSchool({ ...school, logo: await fileToLogo(f) }); setMsg({ kind: 'ok', text: t('school.logoOk') }); }
    catch (e) { setMsg({ kind: 'err', text: (e as Error).message === 'size' ? t('school.logoSize') : t('school.logoType') }); }
  };
  const backup = () => saveText(JSON.stringify({ app: 'lessonpilot', v: 1, school, papers: readJson('lp.papers', []) }, null, 2), 'lessonpilot-backup.json', 'application/json');
  const restore = async (f?: File) => {
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      if (d?.app !== 'lessonpilot' || !Array.isArray(d.papers)) throw new Error('bad');
      writeJson('lp.papers', d.papers); if (d.school) setSchool(d.school);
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
      <div className="grid grid--2">
        <div className="card">
          <h2>{t('school.identity')}</h2>
          <Field label={t('school.name')} htmlFor="sn"><input id="sn" value={school.name} onChange={(e) => setSchool({ ...school, name: e.target.value })} dir="auto" /></Field>
          <Field label={t('school.principal')} htmlFor="sp" hint={t('school.principalHint')}><input id="sp" value={school.principal} onChange={(e) => setSchool({ ...school, principal: e.target.value })} dir="auto" /></Field>
          <Field label={t('school.teacher')} htmlFor="st" hint={t('school.teacherHint')}><input id="st" value={school.teacher} onChange={(e) => setSchool({ ...school, teacher: e.target.value })} dir="auto" /></Field>
          <div className="field">
            <span className="field__label">{t('school.accent')}</span>
            <div className="swatches">{ACCENTS.map((c) => <button key={c} className={`swatch ${school.accent === c ? 'on' : ''}`} style={{ background: c }} onClick={() => setSchool({ ...school, accent: c })} aria-label={c} aria-pressed={school.accent === c} />)}</div>
          </div>
        </div>
        <div className="card">
          <h2>{t('school.logo')}</h2>
          <div className="logo-box">{school.logo ? <img src={school.logo} alt={t('school.logo')} /> : <span className="muted">{t('school.noLogo')}</span>}</div>
          <div className="row">
            <button className="btn" onClick={() => fileRef.current?.click()}>{t('school.upload')}</button>
            {school.logo && <button className="btn btn--ghost" onClick={() => setSchool({ ...school, logo: '' })}>{t('school.removeLogo')}</button>}
          </div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={(e) => { onLogo(e.target.files?.[0]); e.target.value = ''; }} />
          <p className="field__hint">{t('school.logoHint')}</p>
        </div>
      </div>
      <div className="card">
        <h2>{t('school.data')}</h2>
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
