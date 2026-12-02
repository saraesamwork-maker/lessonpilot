import { useMemo, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { Field, Notice } from '../components/ui';
import { ColumnChart } from '../components/ColumnChart';
import { analyze, buildDataset, clampScores, parseTable, SAMPLE_CSV, type Analysis, type Dataset, type ItemFlag, type Level } from '../lib/analysis';
import { saveText } from '../lib/download';

/** Students per 10% band (0-9, 10-19 ... 90-100). */
function histogram(a: Analysis) {
  const bins = Array.from({ length: 10 }, (_, i) => ({ label: i === 9 ? '90+' : `${i * 10}`, value: 0, color: i < 5 ? '#d6603f' : i < 8 ? '#008F83' : '#0B3048' }));
  for (const s of a.students) bins[Math.min(9, Math.floor(s.pct / 10))].value++;
  return bins;
}
const pct = (x: number) => `${Math.round(x)}%`;
const f1 = (x: number) => (Math.round(x * 10) / 10).toString();

export function Results() {
  const { t, lang } = useI18n();
  const [raw, setRaw] = useState('');
  const [fileErr, setFileErr] = useState('');
  const [passPct, setPassPct] = useState(50);
  const [maxes, setMaxes] = useState<Record<number, number>>({});
  const fileRef = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);

  const parsed = useMemo(() => (raw.trim() ? buildDataset(parseTable(raw)) : null), [raw]);
  const base: Dataset | null = parsed && !('error' in parsed) ? parsed : null;
  const eff = useMemo(() => {
    if (!base) return null;
    const ds: Dataset = { ...base, questions: base.questions.map((q, i) => ({ ...q, max: maxes[i] > 0 ? maxes[i] : q.max })) };
    return clampScores(ds);
  }, [base, maxes]);
  const a = useMemo(() => (eff && eff.ds.students.length ? analyze(eff.ds, passPct) : null), [eff, passPct]);

  const load = async (f?: File) => {
    if (!f) return;
    setFileErr(''); setMaxes({});
    try {
      if (/\.xlsx$/i.test(f.name)) {
        const { default: readXlsxFile } = await import('read-excel-file');
        const rows = await readXlsxFile(f);
        setRaw(rows.map((r) => r.map((c) => (c === null || c === undefined ? '' : String(c)).replace(/\t/g, ' ')).join('\t')).join('\n'));
      } else if (/\.(csv|tsv|txt)$/i.test(f.name)) setRaw(await f.text());
      else setFileErr(t('results.fileType'));
    } catch { setFileErr(t('results.fileFail')); }
  };

  const summaryForAi = (x: Analysis, ds: Dataset) => {
    const L = (ar: string, en: string) => (lang === 'ar' ? ar : en);
    const rows = x.items.map((i) => `- ${i.name}: ${L('سهولة', 'facility')} ${pct(i.p * 100)}${i.disc !== null ? `, ${L('تمييز', 'discrimination')} ${i.disc.toFixed(2)}` : ''}`).join('\n');
    const lv = (l: Level) => x.students.filter((s) => s.level === l).length;
    return [L('هذه نتائج صف في اختبار (بدون أسماء). حلّل لي الأداء واقترح خطة إعادة تدريس قصيرة لحصة الغد وأسئلة تشخيصية.', 'These are class test results (no names). Analyse performance and suggest a short reteaching plan for tomorrow plus diagnostic questions.'),
      `${L('عدد الطلاب', 'Students')}: ${x.n}; ${L('المتوسط', 'mean')}: ${pct(x.mean)}; ${L('الوسيط', 'median')}: ${pct(x.median)}; ${L('نسبة النجاح', 'pass rate')}: ${pct(x.passRate * 100)}`,
      `${L('تحتاج دعمًا', 'Need support')}: ${lv('support')}; ${L('في المسار', 'On track')}: ${lv('core')}; ${L('جاهزون للتحدي', 'Ready for challenge')}: ${lv('challenge')}`,
      L('الأسئلة (السهولة = متوسط الدرجة ÷ الدرجة العظمى):', 'Items (facility = mean score ÷ max score):'), rows,
      `${L('عدد الأسئلة', 'Items')}: ${ds.questions.length}`].join('\n');
  };
  const copySummary = async () => { if (!a || !eff) return; try { await navigator.clipboard.writeText(summaryForAi(a, eff.ds)); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { /* ignore */ } };
  const csv = () => {
    if (!a || !eff) return;
    const head = ['id', 'total', 'percent', 'rank', 'level', 'weak_items'];
    const lines = a.students.map((s) => [s.id, f1(s.total), f1(s.pct), s.rank, s.level, s.weak.map((i) => eff.ds.questions[i].name).join(' | ')].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
    saveText([head.join(','), ...lines].join('\n'), 'results-report.csv', 'text/csv');
  };

  const flagNote = (f: ItemFlag) => (f ? t(('results.flag.' + f) as 'results.flag.hard') : '');
  const levelName = (l: Level) => t(('results.level.' + l) as 'results.level.support');
  const alphaNote = (v: number) => (v >= 0.8 ? t('results.alpha.good') : v >= 0.6 ? t('results.alpha.ok') : t('results.alpha.low'));

  return (
    <div className="page">
      <div className="no-print">
        <h1>{t('results.title')}</h1>
        <p className="lead">{t('results.lead')}</p>
        <Notice kind="info">{t('results.privacy')}</Notice>

        <section className="card">
          <h2>{t('results.step1')}</h2>
          <p>{t('results.format')}</p>
          <pre className="sample" dir="ltr">{SAMPLE_CSV.split('\n').slice(0, 5).join('\n')}</pre>
          <div className="row row--wrap">
            <button className="btn" onClick={() => fileRef.current?.click()}>{t('results.upload')}</button>
            <button className="btn btn--ghost" onClick={() => { setRaw(SAMPLE_CSV); setMaxes({}); }}>{t('results.useSample')}</button>
            <button className="btn btn--ghost" onClick={() => saveText(SAMPLE_CSV.split('\n').slice(0, 2).join('\n') + '\n', 'results-template.csv', 'text/csv')}>{t('results.template')}</button>
            {raw && <button className="btn btn--ghost" onClick={() => { setRaw(''); setMaxes({}); }}>{t('results.clear')}</button>}
          </div>
          <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,.xlsx" hidden onChange={(e) => { load(e.target.files?.[0]); e.target.value = ''; }} />
          {fileErr && <Notice kind="err">{fileErr}</Notice>}
          <Field label={t('results.paste')} htmlFor="rp"><textarea id="rp" rows={7} dir="ltr" value={raw} onChange={(e) => { setRaw(e.target.value); setMaxes({}); }} placeholder={t('results.pastePh')} /></Field>
          {parsed && 'error' in parsed && <Notice kind="warn">{t(parsed.error === 'tooFew' ? 'results.err.tooFew' : 'results.err.noQuestions')}</Notice>}
        </section>

        {eff && (
          <section className="card">
            <h2>{t('results.step2')}</h2>
            <div className="row row--wrap">
              <label className="mini"><span>{t('results.pass')}</span><input type="number" min={1} max={100} value={passPct} onChange={(e) => setPassPct(Math.max(1, Math.min(100, Number(e.target.value) || 50)))} /></label>
            </div>
            <p className="field__hint">{base?.maxFromFile ? t('results.maxFile') : t('results.maxGuess')}</p>
            <div className="maxes">{eff.ds.questions.map((q, i) => (
              <label key={i} className="mini"><span>{q.name}</span><input type="number" min={1} step={0.5} value={maxes[i] ?? q.max} onChange={(e) => setMaxes((m) => ({ ...m, [i]: Number(e.target.value) }))} aria-label={`${t('results.max')} ${q.name}`} /></label>
            ))}</div>
            {eff.clamped > 0 && <Notice kind="warn">{t('results.clamped', { n: eff.clamped })}</Notice>}
            {base && base.excluded.length > 0 && <Notice kind="info">{t('results.excluded', { n: base.excluded.length, ids: base.excluded.map((e) => e.id).join('، ') })}</Notice>}
          </section>
        )}
      </div>

      {a && eff && (
        <div className="report">
          <div className="report__head only-print"><h1>{t('results.reportTitle')}</h1><p>{new Date().toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-GB')}</p></div>

          <section className="stats">
            {[[t('results.n'), String(a.n)], [t('results.mean'), pct(a.mean)], [t('results.median'), pct(a.median)], [t('results.sd'), f1(a.sd)], [t('results.passRate'), pct(a.passRate * 100)], [t('results.range'), `${pct(a.min)} – ${pct(a.max)}`]]
              .map(([k, v]) => <div key={k} className="stat"><span>{k}</span><b>{v}</b></div>)}
          </section>

          <section className="grid grid--2 charts">
            <div className="card">
              <h2>{t('results.dist')}</h2>
              <ColumnChart title={t('results.dist')} data={histogram(a)} />
              <p className="field__hint">{t('results.distHint')}</p>
            </div>
            <div className="card">
              <h2>{t('results.itemChart')}</h2>
              <ColumnChart title={t('results.itemChart')} unit="%" max={100} data={a.items.map((i) => ({ label: i.name, value: i.p * 100, color: i.flag === 'hard' || i.flag === 'negDisc' ? '#d6603f' : i.flag === 'easy' || i.flag === 'lowDisc' ? '#F4B942' : '#008F83' }))} />
              <p className="field__hint">{t('results.itemChartHint')}</p>
            </div>
          </section>

          <section className="card">
            <h2>{t('results.items')}</h2>
            <p className="muted">{t('results.itemsHelp')}</p>
            {a.discNeedsMore && <Notice kind="info">{t('results.discNeeds')}</Notice>}
            <div className="table-wrap"><table className="tbl">
              <thead><tr><th>{t('results.q')}</th><th>{t('results.max')}</th><th>{t('results.facility')}</th><th>{t('results.disc')}</th><th>{t('results.note')}</th></tr></thead>
              <tbody>{a.items.map((i) => (
                <tr key={i.name} className={i.flag ? `flag flag--${i.flag}` : ''}>
                  <td><b>{i.name}</b></td><td>{i.max}</td>
                  <td><span className="meter"><i style={{ width: `${i.p * 100}%` }} /></span> {pct(i.p * 100)}</td>
                  <td>{i.disc === null ? '—' : i.disc.toFixed(2)}</td><td>{flagNote(i.flag)}</td>
                </tr>))}</tbody>
            </table></div>
            {a.alpha !== null && <p className="muted"><b>{t('results.alpha')}: {a.alpha.toFixed(2)}</b> — {alphaNote(a.alpha)}</p>}
          </section>

          <section className="grid grid--3 groups">
            {(['support', 'core', 'challenge'] as const).map((l) => {
              const list = a.students.filter((s) => s.level === l);
              return (
                <div key={l} className={`card group group--${l}`}>
                  <h3>{levelName(l)} <span className="count">{list.length}</span></h3>
                  <p className="muted">{t(('results.level.' + l + '.help') as 'results.level.support.help', { pass: passPct })}</p>
                  <ul>{list.map((s) => <li key={s.id}><b>{s.id}</b> <span className="muted">{pct(s.pct)}</span></li>)}</ul>
                </div>);
            })}
          </section>

          <section className="card">
            <h2>{t('results.reteach')}</h2>
            {a.reteach.length === 0 ? <p>{t('results.reteachNone')}</p> : (
              <ul className="reteach">{a.reteach.map((g) => (
                <li key={g.item}><b>{a.items[g.item].name}</b> ({pct(a.items[g.item].p * 100)}): {g.students.join('، ')}</li>))}</ul>)}
            <p className="field__hint">{t('results.reteachHelp')}</p>
          </section>

          <section className="card">
            <h2>{t('results.students')}</h2>
            <div className="table-wrap"><table className="tbl">
              <thead><tr><th>{t('results.rank')}</th><th>{t('results.student')}</th><th>{t('results.total')}</th><th>%</th><th>{t('results.group')}</th><th>{t('results.weak')}</th></tr></thead>
              <tbody>{a.students.slice().sort((x, y) => x.rank - y.rank).map((s) => (
                <tr key={s.id}><td>{s.rank}</td><td><b>{s.id}</b></td><td>{f1(s.total)} / {a.totalMax}</td><td><span className="meter"><i style={{ width: `${s.pct}%` }} /></span> {pct(s.pct)}</td>
                  <td><span className={`chip chip--${s.level}`}>{levelName(s.level)}</span></td><td>{s.weak.map((i) => a.items[i].name).join('، ') || '—'}</td></tr>))}</tbody>
            </table></div>
          </section>

          <p className="muted only-print">{t('results.disclaimer')}</p>
          <div className="row no-print">
            <button className="btn btn--primary" onClick={() => window.print()}>{t('results.print')}</button>
            <button className="btn" onClick={csv}>{t('results.csv')}</button>
            <button className="btn" onClick={copySummary}>{copied ? t('prompts.copied') : t('results.copyAi')}</button>
          </div>
          <p className="field__hint no-print">{t('results.disclaimer')} {t('results.copyAiHint')}</p>
        </div>
      )}
    </div>
  );
}
