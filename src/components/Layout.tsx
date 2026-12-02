import type { ReactNode } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { useI18n } from '../i18n';

export const Logo = ({ size = 34 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="#0B3048" /><path d="M12 40c8-4 14-3 20 1 6-4 12-5 20-1V22c-8-4-14-3-20 1-6-4-12-5-20-1z" fill="#FAF9F4" /><path d="M32 23v18" stroke="#0B3048" strokeWidth="2" /><path d="M22 20c0-6 4-9 10-10-1 6-4 9-10 10z" fill="#008F83" /><path d="M42 20c0-6-4-9-10-10 1 6 4 9 10 10z" fill="#008F83" /><path d="M50 12l1.6 3.4L55 17l-3.4 1.6L50 22l-1.6-3.4L45 17l3.4-1.6z" fill="#F4B942" /></svg>
);

export function Layout({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useI18n();
  const links: [string, Parameters<typeof t>[0]][] = [['/exam', 'nav.exam'], ['/worksheet', 'nav.worksheet'], ['/game', 'nav.game'], ['/results', 'nav.results']];
  return (
    <div className="app">
      <a className="skip" href="#main">{t('a11y.skip')}</a>
      <header className="nav no-print">
        <div className="container nav__in">
          <Link to="/" className="brand"><Logo /><span className="brand__name">Lesson<b>Pilot</b></span></Link>
          <nav className="nav__links" aria-label={t('a11y.nav')}>
            {links.map(([to, k]) => <NavLink key={to} to={to} className={({ isActive }) => (isActive ? 'active' : '')}>{t(k)}</NavLink>)}
          </nav>
          <NavLink to="/school" className="nav__gear" aria-label={t('nav.school')} title={t('nav.school')}>⚙</NavLink>
          <button className="btn btn--ghost btn--sm" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')} aria-label={t('a11y.lang')}>{lang === 'ar' ? 'English' : 'العربية'}</button>
        </div>
      </header>
      <main id="main" className="container main">{children}</main>
      <footer className="footer no-print">
        <div className="container footer__in">
          <div><div className="brand brand--light"><Logo size={28} /><span className="brand__name">Lesson<b>Pilot</b></span></div><p>{t('footer.tagline')}</p></div>
          <div className="footer__meta"><p>{t('footer.credits')}</p><p>{t('footer.privacy')}</p></div>
        </div>
      </footer>
    </div>
  );
}
