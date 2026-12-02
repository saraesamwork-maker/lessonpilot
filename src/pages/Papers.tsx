import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { newPaper, totalMarks, type PaperKind } from '../lib/quiz';
import { LABELS } from '../lib/labels';
import { usePapers } from '../lib/papers';
import { uid } from '../lib/storage';
import { useSchool } from '../lib/school';

export function Papers({ mode }: { mode: 'quiz' | 'cover' }) {
  const { t, lang } = useI18n();
  const nav = useNavigate();
  const [papers, setPapers] = usePapers();
  const [school] = useSchool();
  const kinds: PaperKind[] = mode === 'cover' ? ['exam', 'review', 'homework', 'quiz', 'worksheet'] : ['quiz', 'exam', 'worksheet', 'review', 'homework'];

  const create = (kind: PaperKind) => {
    const p = newPaper(kind, lang);
    p.teacher = '';
    if (mode === 'cover') p.showCover = true;
    if (school.name) p.useSchool = true;
    setPapers((prev) => [p, ...prev]);
    nav(`/paper/${p.id}?tab=${mode === 'cover' ? 'cover' : 'questions'}`);
  };
  const duplicate = (id: string) => setPapers((prev) => { const p = prev.find((x) => x.id === id); return p ? [{ ...p, id: uid(), title: `${p.title} (${t('papers.copy')})`, updatedAt: Date.now(), questions: p.questions.map((q) => ({ ...q, id: uid() })) }, ...prev] : prev; });
  const remove = (id: string) => { if (window.confirm(t('papers.deleteConfirm'))) setPapers((prev) => prev.filter((x) => x.id !== id)); };

  return (
    <div className="page">
      <h1>{mode === 'cover' ? t('cover.title') : t('quiz.title')}</h1>
      <p className="lead">{mode === 'cover' ? t('cover.lead') : t('quiz.lead')}</p>

      <section className="card">
        <h2>{t('papers.new')}</h2>
        <div className="chips">
          {kinds.map((k) => <button key={k} className="btn btn--primary" onClick={() => create(k)}>{LABELS[lang].kind[k]}</button>)}
        </div>
        {!school.name && <p className="field__hint">{t('papers.noSchool')}</p>}
      </section>

      <section>
        <h2>{t('papers.mine')} <span className="count">{papers.length}</span></h2>
        {papers.length === 0 && <p className="muted">{t('papers.empty')}</p>}
        <ul className="list">
          {papers.map((p) => (
            <li key={p.id} className="list__item">
              <button className="list__main" onClick={() => nav(`/paper/${p.id}`)}>
                <b>{p.title || t('papers.untitled')}</b>
                <span className="muted">{LABELS[lang].kind[p.kind]} · {t('papers.qCount', { n: p.questions.length })} · {t('papers.marks', { n: totalMarks(p) })} · {new Date(p.updatedAt).toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-GB')}</span>
              </button>
              <div className="row">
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
