import { useMemo, useState } from 'react';
import { useI18n } from '../i18n';
import { Field, Notice } from './ui';
import { defaultValues, missingRequired, type Field as F, type Template, type Values } from '../lib/prompts';
import { saveText } from '../lib/download';

/** Form on one side, the finished prompt on the other. */
export function PromptBuilder({ tpl, extra }: { tpl: Template; extra?: React.ReactNode }) {
  const { lang } = useI18n();
  const { t } = useI18n();
  const [all, setAll] = useState<Record<string, Values>>({});
  const values = all[tpl.id] ?? defaultValues(tpl);
  const [pl, setPl] = useState(lang);
  const [copied, setCopied] = useState(false);
  const setV = (k: string, v: string) => setAll((a) => ({ ...a, [tpl.id]: { ...(a[tpl.id] ?? defaultValues(tpl)), [k]: v } }));
  const missing = missingRequired(tpl, values);
  const prompt = useMemo(() => tpl.build({ ...values, outLang: values.outLang || pl }, pl), [tpl, values, pl]);

  const copy = async () => {
    try { await navigator.clipboard.writeText(prompt); } catch {
      const ta = document.createElement('textarea'); ta.value = prompt; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch { /* ignore */ } ta.remove();
    }
    setCopied(true); setTimeout(() => setCopied(false), 2200);
  };

  const input = (f: F) => {
    const id = `f-${tpl.id}-${f.key}`;
    const hint = f.hint?.[pl];
    const label = f.label[pl];
    if (f.type === 'select') return (
      <Field key={f.key} label={label} required={f.required} hint={hint} htmlFor={id}>
        <select id={id} value={values[f.key] ?? ''} onChange={(e) => setV(f.key, e.target.value)}>{f.options.map((o) => <option key={o.value} value={o.value}>{o.label[pl]}</option>)}</select>
      </Field>);
    if (f.type === 'textarea') return (
      <Field key={f.key} label={label} required={f.required} hint={hint} htmlFor={id}>
        <textarea id={id} rows={3} dir="auto" value={values[f.key] ?? ''} placeholder={f.placeholder?.[pl]} onChange={(e) => setV(f.key, e.target.value)} />
      </Field>);
    return (
      <Field key={f.key} label={label} required={f.required} hint={hint} htmlFor={id}>
        <input id={id} type={f.type === 'number' ? 'number' : 'text'} min={f.type === 'number' ? 1 : undefined} dir="auto" value={values[f.key] ?? ''} placeholder={f.placeholder?.[pl]} onChange={(e) => setV(f.key, e.target.value)} />
      </Field>);
  };

  return (
    <div className="grid grid--2 prompts">
      <div className="card">
        <div className="row row--between"><h2>{t('prompts.fill')}</h2>
          <label className="mini"><span>{t('prompts.promptLang')}</span><select value={pl} onChange={(e) => setPl(e.target.value as 'ar' | 'en')}><option value="ar">العربية</option><option value="en">English</option></select></label></div>
        {tpl.fields.map(input)}
      </div>
      <div className="card">
        <h2>{t('prompts.result')}</h2>
        {missing.length > 0 && <Notice kind="warn">{t('prompts.missing')}</Notice>}
        <textarea className="prompt-out" readOnly rows={16} dir="auto" value={prompt} aria-label={t('prompts.result')} />
        <div className="row">
          <button className="btn btn--primary" onClick={copy}>{copied ? t('prompts.copied') : t('prompts.copy')}</button>
          <button className="btn" onClick={() => saveText(prompt, `prompt-${tpl.id}.txt`)}>{t('prompts.download')}</button>
        </div>
        <p className="field__hint">{t('prompts.where')}</p>
        {extra}
      </div>
    </div>
  );
}
