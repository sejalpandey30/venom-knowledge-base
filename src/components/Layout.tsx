import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import {
  BookOpenText,
  FlaskConical,
  GitCompareArrows,
  LayoutDashboard,
  Moon,
  PlusCircle,
  Library,
  Network,
  Search,
  Sun,
  Syringe,
} from 'lucide-react';
import { Icon } from '@astryxdesign/core/Icon';
import { DATASET, getReferenceStatusSummary } from '@/lib/dataset';
import { useColorMode } from '@/color-mode';
import { useScrollReveal } from '@/lib/reveal';
import { AppLink } from '@/components/AppLink';
import { BrandMark } from '@/components/BrandMark';

const NAV_ITEMS = [
  { to: '/', label: 'Overview', index: '01', icon: LayoutDashboard, isEnd: true },
  { to: '/explorer', label: 'Explorer', index: '02', icon: Search },
  { to: '/compare', label: 'Compare', index: '03', icon: GitCompareArrows },
  { to: '/toxins', label: 'Toxins', index: '04', icon: FlaskConical },
  { to: '/antivenoms', label: 'Antivenoms', index: '05', icon: Syringe },
  { to: '/sources', label: 'Sources', index: '06', icon: BookOpenText },
  { to: '/publications', label: 'Publications', index: '07', icon: Library },
  { to: '/contribute', label: 'Add Species', index: '08', icon: PlusCircle },
  { to: '/knowledge-graph', label: 'Knowledge Graph', index: '09', icon: Network },
];

export function Layout() {
  const { pathname } = useLocation();
  const { mode, toggleMode } = useColorMode();
  const { stats } = DATASET;
  const referenceStatus = getReferenceStatusSummary();
  const isDark = mode === 'dark';
  const modeLabel = isDark ? 'Light mode' : 'Dark mode';
  const mainRef = useRef<HTMLElement | null>(null);
  const navRef = useRef<HTMLElement | null>(null);
  const [navIndicator, setNavIndicator] = useState<{ top: number; height: number } | null>(
    null
  );

  useScrollReveal(mainRef, pathname);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active) {
      setNavIndicator(null);
      return;
    }
    setNavIndicator({ top: active.offsetTop + 7, height: active.offsetHeight - 14 });
  }, [pathname]);

  const isActive = (to: string, isEnd?: boolean) =>
    isEnd ? pathname === '/' : pathname === to || pathname.startsWith(`${to}/`);

  const renderNavLinks = (className: string) =>
    NAV_ITEMS.map(({ to, label, index, icon, isEnd }) => (
      <AppLink
        key={to}
        to={to}
        className={className}
        aria-current={isActive(to, isEnd) ? 'page' : undefined}
      >
        <Icon icon={icon} size="sm" />
        <span className="lab-nav-label">{label}</span>
        <span className="lab-nav-index" aria-hidden="true">
          {index}
        </span>
      </AppLink>
    ));

  return (
    <div className="lab-shell">
      <a
        className="lab-skip-link"
        href="#main"
        onClick={(event) => {
          // HashRouter owns the URL fragment, so move focus without touching it.
          event.preventDefault();
          document.getElementById('main')?.focus();
        }}
      >
        Skip to content
      </a>

      <aside className="lab-rail">
        <AppLink to="/" className="lab-brand">
          <BrandMark className="lab-brand-mark" />
          <span className="lab-brand-text">
            <span className="lab-brand-title">Venom Knowledge Base</span>
            <span className="lab-brand-sub">
              {stats.speciesCount} species · {referenceStatus.verified} verified /{' '}
              {referenceStatus.secondary} secondary
            </span>
          </span>
        </AppLink>

        <div className="lab-rail-section">
          <span className="lab-rail-label">Console</span>
          <nav className="lab-nav" aria-label="Main navigation" ref={navRef}>
            <span
              className="lab-nav-indicator"
              aria-hidden="true"
              style={
                navIndicator
                  ? {
                      transform: `translateY(${navIndicator.top}px)`,
                      height: `${navIndicator.height}px`,
                    }
                  : undefined
              }
            />
            {renderNavLinks('lab-nav-link')}
          </nav>
        </div>

        <div className="lab-rail-foot">
          <div className="lab-status">
            <span className="lab-pulse" aria-hidden="true" />
            <span>
              <strong>Reference metadata</strong>
              <br />
              {referenceStatus.verified} verified · {referenceStatus.secondary} secondary ·{' '}
              {referenceStatus.withVerificationDate}/{stats.referenceCount} dates recorded ·{' '}
              {stats.regionCount} regions mapped
            </span>
          </div>
          <button
            type="button"
            className="lab-mode-btn"
            onClick={toggleMode}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
          >
            <span className="lab-mode-icon" key={isDark ? 'sun' : 'moon'} aria-hidden="true">
              <Icon icon={isDark ? Sun : Moon} size="sm" />
            </span>
            <span>{modeLabel}</span>
          </button>
        </div>
      </aside>

      <div className="lab-column">
        <header className="lab-mobilebar">
          <AppLink to="/" className="lab-brand">
            <BrandMark className="lab-brand-mark" />
            <span className="lab-brand-text">
              <span className="lab-brand-title">Venom Knowledge Base</span>
              <span className="lab-brand-sub">
                {stats.speciesCount} species · {referenceStatus.verified} verified /{' '}
                {referenceStatus.secondary} secondary
              </span>
            </span>
          </AppLink>
          <button
            type="button"
            className="lab-mode-btn lab-mode-btn-icon"
            onClick={toggleMode}
            aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
            title={modeLabel}
          >
            <span className="lab-mode-icon" key={isDark ? 'sun' : 'moon'} aria-hidden="true">
              <Icon icon={isDark ? Sun : Moon} size="sm" />
            </span>
          </button>
        </header>

        <nav className="lab-mobilenav" aria-label="Main navigation">
          {renderNavLinks('lab-nav-link lab-mobilenav-link')}
        </nav>

        <main id="main" className="lab-main" tabIndex={-1} ref={mainRef}>
          <div className="lab-container">
            <div key={pathname} className="lab-page">
              <Outlet />
            </div>
          </div>
        </main>

        <footer className="lab-footer">
          <div className="lab-container">
            <div className="atlas-footer-row">
              <div className="atlas-footer-note">
                <Icon icon="warning" color="warning" size="sm" />
                <span>
                  <strong>Research &amp; educational reference only — not medical advice.</strong>{' '}
                  Summaries link to cited sources where available. Citation status and recorded
                  verification dates are shown in the Sources library; some references are
                  secondary or have no recorded verification date. Always consult primary
                  literature and emergency medical care for any envenoming.
                </span>
              </div>
              <div className="atlas-footer-date">
                Data compiled: {DATASET.generatedAt.slice(0, 10)}
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}
