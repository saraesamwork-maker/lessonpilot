import { Link } from 'react-router-dom';
import { useI18n } from '../i18n';
import { IconChart, IconGame, IconQuiz, IconSheet } from '../components/icons';
import { HeroArt } from '../components/HeroArt';

export function Home() {
  const { t } = useI18n();
  const cards = [
    { to: '/exam', icon: <IconQuiz />, title: t('home.exam.title'), text: t('home.exam.text') },
    { to: '/worksheet', icon: <IconSheet />, title: t('home.ws.title'), text: t('home.ws.text') },
    { to: '/game', icon: <IconGame />, title: t('home.game.title'), text: t('home.game.text') },
    { to: '/results', icon: <IconChart />, title: t('home.results.title'), text: t('home.results.text') },
  ];
  return (
    <div className="home">
      <section className="hero">
        <HeroArt />
        <div className="hero__shade" />
        <div className="hero__text">
          <p className="hero__quote">{t('home.quote')}</p>
          <p className="hero__sub">{t('home.sub')}</p>
        </div>
      </section>
      <section aria-label={t('home.tools')} className="cards">
        {cards.map((c) => (
          <Link key={c.to} to={c.to} className="card tool">
            <span className="tool__icon">{c.icon}</span>
            <h2>{c.title}</h2>
            <p>{c.text}</p>
          </Link>
        ))}
      </section>
      <p className="home__more muted">{t('home.more')} <Link to="/prompts">{t('home.more.prompts')}</Link> · <Link to="/school">{t('nav.school')}</Link></p>
    </div>
  );
}
