import { Link, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { LABELS } from '../lib/labels';
import { hasCoverPage, newPaper, totalMarks, type Paper, type PaperKind } from '../lib/quiz';
import { usePapers } from '../lib/papers';
import { readJson, uid } from '../lib/storage';
import { defaultYear } from '../lib/options';

export type Defaults = Partial<Pick<Paper, 'track' | 'year' | 'term' | 'department' | 'principal' | 'teacher'>>;
export const DEFAULTS_KEY = 'lp.defaults';

const KIND_ICON: Record<PaperKind, string> = { quiz: '✎', midterm: '◐', final: '●', review: '↻', worksheet: '▤' };

export function Start({ group }: { group: 'exam' | 'worksheet' }) {
  const { t, lang } = useI18n();
  const nav = useNavigate();
  const [papers, setPapers] = usePapers();
  const kinds: PaperKind[] = group === 'exam' ? ['quiz', 'midterm', 'final', 'review'] : ['worksheet'];
  const mine = papers.filter((p) => (group === 'exam' ? p.kind !== 'worksheet' : p.kind === 'worksheet'));

  const create = (kind: PaperKind) => {
    const d = readJson<Defaults>(DEFAULTS_KEY, {});
    const track = d.track ?? (lang === 'en' ? 'international' : 'general');
    const p = { ...newPaper(kind, track === 'international' ? 'en' : 'ar'), year: defaultYear(), ...d, track };
    setPapers((prev) => [p, ...prev]);
    nav(`/make/${p.id}`);
  };
  const duplicate = (id: string) => setPapers((prev) => { const p = prev.find((x) => x.id === id); return p ? [{ ...p, id: uid(), title: `${p.title} (${t('papers.copy')})`, updatedAt: Date.now(), questions: p.questions.map((q) => ({ ...q, id: uid() })) }, ...prev] : prev; });
  const remove = (id: string) => { if (window.confirm(t('papers.deleteConfirm'))) setPapers((prev) => prev.filter((x) => x.id !== id)); };

  return (
    <div className="page">
      <div><h1>{group === 'exam' ? t('start.exam.title') : t('start.ws.title')}</h1><p className="lead">{group === 'exam' ? t('start.exam.lead') : t('start.ws.lead')}</p></div>
      <div className={`grid ${kinds.length > 1 ? 'grid--4' : 'grid--1'}`}>
        {kinds.map((k) => (
          <button key={k} className="card tile" onClick={() => create(k)}>
            <span className="tile__icon" aria-hidden>{KIND_ICON[k]}</span>
            <b>{LABELS[lang].kind[k]}</b>
            <span className="muted">{t(('start.kind.' + k) as 'start.kind.quiz')}</span>
            <span className="tile__cta">{t('start.new')}</span>
          </button>
        ))}
      </div>
      <section>
        <h2>{t('start.saved')} <span className="count">{mine.length}</span></h2>
        {mine.length === 0 && <p className="muted">{t('start.none')}</p>}
        <ul className="list">
          {mine.map((p) => (
            <li key={p.id} className="list__item">
              <Link className="list__main" to={`/make/${p.id}`}>
                <b>{p.title || p.subject || t('papers.untitled')}</b>
                <span className="muted">{LABELS[lang].kind[p.kind]}{hasCoverPage(p.kind) ? '' : ''} · {t('papers.qCount', { n: p.questions.length })} · {t('papers.marks', { n: totalMarks(p) })} · {new Date(p.updatedAt).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-GB')}</span>
              </Link>
              <div className="row">
                <Link className="btn btn--sm" to={`/make/${p.id}`}>{t('start.edit')}</Link>
                <button className="btn btn--ghost btn--sm" onClick={() => duplicate(p.id)}>{t('papers.duplicate')}</button>
                <button className="btn btn--ghost btn--sm" onClick={() => remove(p.id)}>{t('papers.delete')}</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
