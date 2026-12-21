import { useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useIsDesktop } from '@/ui/hooks/useIsDesktop';
import { CHANGELOG_URL } from '@/ui/version';

const TAGLINE = 'Track your miniature painting progress';

const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
  `inline-flex items-center min-h-11 px-3 rounded-lg text-base transition-colors ${
    isActive
      ? 'font-semibold text-ink bg-ground'
      : 'font-medium text-muted hover:text-ink hover:bg-ground'
  }`;

function Brand() {
  const { pathname } = useLocation();
  const isHomePage = pathname === '/';

  const content = 'MiniPaint';
  const className = 'text-xl font-bold tracking-tight text-ink';

  if (isHomePage) {
    return (
      <h1 className="text-xl font-bold">
        <Link to="/" className={className}>
          {content}
        </Link>
      </h1>
    );
  }

  return (
    <Link to="/" className={className}>
      {content}
    </Link>
  );
}

function NavLinks({
  onNavigate,
  listClassName,
}: {
  onNavigate?: () => void;
  listClassName?: string;
}) {
  return (
    <ul className={listClassName ?? 'flex items-center gap-1'}>
      <li>
        <NavLink to="/settings" className={navLinkClassName} onClick={onNavigate}>
          Settings
        </NavLink>
      </li>
      <li>
        <NavLink to="/about" className={navLinkClassName} onClick={onNavigate}>
          About
        </NavLink>
      </li>
      <li>
        <a
          href={CHANGELOG_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center min-h-11 px-3 rounded-lg text-base font-medium text-muted hover:text-ink hover:bg-ground transition-colors"
          onClick={onNavigate}
        >
          Changelog
        </a>
      </li>
    </ul>
  );
}

export function Navbar() {
  const { pathname } = useLocation();
  const isHomePage = pathname === '/';
  const isDesktop = useIsDesktop();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <nav className="sticky top-0 z-40 bg-surface border-b border-line">
      <div className="max-w-4xl mx-auto px-4 md:px-6 h-14 md:h-16 flex items-center justify-between gap-4">
        <div className="flex items-baseline gap-3 min-w-0">
          <Brand />
          {isHomePage && <p className="hidden sm:block text-sm text-muted truncate">{TAGLINE}</p>}
        </div>
        {isDesktop ? (
          <NavLinks />
        ) : (
          <button
            type="button"
            aria-expanded={isMenuOpen}
            aria-controls="navbar-menu"
            onClick={() => setIsMenuOpen((open) => !open)}
            className="-mr-2 inline-flex items-center justify-center h-11 w-11 rounded-lg text-ink hover:bg-ground transition-colors"
          >
            <span className="sr-only">{isMenuOpen ? 'Close menu' : 'Open menu'}</span>
            <svg
              className="h-6 w-6"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              aria-hidden="true"
            >
              {isMenuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 7h16M4 12h16M4 17h16"
                />
              )}
            </svg>
          </button>
        )}
      </div>
      {!isDesktop && isMenuOpen && (
        <div id="navbar-menu" className="border-t border-line px-2 py-2">
          <NavLinks
            onNavigate={() => setIsMenuOpen(false)}
            listClassName="flex flex-col items-stretch gap-1 [&_a]:w-full"
          />
        </div>
      )}
    </nav>
  );
}
