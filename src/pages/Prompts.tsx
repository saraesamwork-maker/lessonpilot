import { Link, useSearchParams } from 'react-router-dom';
import { useI18n } from '../i18n';
import { Notice } from '../components/ui';
import { PromptBuilder } from '../components/PromptBuilder';
import { TEMPLATES } from '../lib/prompts';

/** All prompt types except the game (which has its own page). */
export function Prompts() {
  const { t, lang } = useI18n();
  const [sp, setSp] = useSearchParams();
  const list = TEMPLATES.filter((x) => x.id !== 'game');
  const tpl = list.find((x) => x.id === sp.get('t')) ?? list[0];
  return (
    <div className="page">
      <h1>{t('prompts.title')}</h1>
      <p className="lead">{t('prompts.lead')}</p>
      <div className="chips" role="tablist" aria-label={t('prompts.types')}>
        {list.map((x) => <button key={x.id} role="tab" aria-selected={x.id === tpl.id} className={`btn ${x.id === tpl.id ? 'btn--primary' : ''}`} onClick={() => setSp({ t: x.id })}>{x.title[lang]}</button>)}
      </div>
      <p className="muted">{tpl.desc[lang]}</p>
      <PromptBuilder key={tpl.id} tpl={tpl} extra={<>
        <p className="field__hint">{t('prompts.noNames')}</p>
        {tpl.id === 'quiz' && <Notice kind="info">{t('prompts.quizNext')} <Link to="/exam">{t('nav.exam')}</Link></Notice>}
      </>} />
    </div>
  );
}
