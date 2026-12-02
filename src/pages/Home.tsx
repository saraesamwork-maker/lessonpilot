import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { IconChart, IconCover, IconLock, IconPrompt, IconQuiz } from '../components/icons';

export function Home() {
  const { t } = useI18n();
  const tools = [
    { to: '/quiz', icon: <IconQuiz />, title: t('home.quiz.title'), text: t('home.quiz.text'), cta: t('home.quiz.cta') },
    { to: '/cover', icon: <IconCover />, title: t('home.cover.title'), text: t('home.cover.text'), cta: t('home.cover.cta') },
    { to: '/prompts', icon: <IconPrompt />, title: t('home.prompts.title'), text: t('home.prompts.text'), cta: t('home.prompts.cta') },
    { to: '/results', icon: <IconChart />, title: t('home.results.title'), text: t('home.results.text'), cta: t('home.results.cta') },
  ];
  const steps = [t('home.flow.1'), t('home.flow.2'), t('home.flow.3'), t('home.flow.4'), t('home.flow.5')];
  return (
    <div className="home">
      <section className="hero">
        <h1>{t('home.title')}</h1>
        <p className="lead">{t('home.lead')}</p>
        <div className="hero__cta">
          <Link className="btn btn--primary" to="/quiz">{t('home.start')}</Link>
          <Link className="btn" to="/school">{t('home.school')}</Link>
        </div>
        <p className="hero__priv"><IconLock /> {t('home.private')}</p>
      </section>

      <section aria-labelledby="tools-h">
        <h2 id="tools-h" className="sr-only">{t('home.tools')}</h2>
        <div className="grid grid--4">
          {tools.map((x) => (
            <Link key={x.to} to={x.to} className="card tool">
              <span className="tool__icon">{x.icon}</span>
              <h3>{x.title}</h3>
              <p>{x.text}</p>
              <span className="tool__cta">{x.cta} →</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="flow">
        <h2>{t('home.flow.title')}</h2>
        <ol className="flow__steps">{steps.map((s, i) => <li key={i}><b>{i + 1}</b><span>{s}</span></li>)}</ol>
        <p className="muted">{t('home.flow.note')}</p>
      </section>
    </div>
  );
}
