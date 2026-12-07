'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import React, { useEffect, useRef, useState } from 'react';
import { activeCourse, getLesson } from '@/content/registry';
import { Icon } from '@/lib/icons';
import { useAppStore } from '@/store/useAppStore';

const LANGUAGES = [
  { code: 'EN', name: 'English', active: true },
  { code: 'ES', name: 'Español', active: false },
  { code: 'DE', name: 'Deutsch', active: false },
  { code: 'JA', name: '日本語', active: false },
  { code: 'HI', name: 'हिन्दी', active: false },
];

export function Topbar() {
  const pathname = usePathname();
  const {
    theme,
    toggleTheme,
    setPaletteOpen,
    setSidebarOpen,
    showToast,
    quizAnswers,
  } = useAppStore();

  const [langOpen, setLangOpen] = useState(false);
  const [isDarkIcon, setIsDarkIcon] = useState(false);
  const langRef = useRef<HTMLDivElement | null>(null);

  const defaultLesson = getLesson(activeCourse.defaultLessonId);
  const totalQ = defaultLesson?.quiz.length ?? 4;
  const correctQ =
    defaultLesson?.quiz.filter((q) => quizAnswers[q.id] === q.answerIndex).length ?? 0;

  useEffect(() => {
    const dark = theme
      ? theme === 'dark'
      : typeof window !== 'undefined' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
    setIsDarkIcon(dark);
  }, [theme]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const isPractice = pathname?.startsWith('/practice');
  const isCheatsheets = pathname?.startsWith('/cheatsheets');
  const isLearn = !isPractice && !isCheatsheets;

  return (
    <header className="top">
      <Link className="brand" href="/" aria-label="Android Internals home">
        <svg width="28" height="28" viewBox="0 0 34 34" aria-hidden="true">
          <g stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
            <path d="M3 24l6-3 6 3-6 3z" fill="#e8e0d5" />
            <path d="M3 24v4l6 3v-4zM9 27v4l6-3v-4z" fill="#cfc4b5" />
            <path d="M11 17l6-3 6 3-6 3z" fill="#cddff5" />
            <path d="M11 17v7l6 3v-7zM17 20v7l6-3v-7z" fill="#9fbbe0" />
            <path d="M19 9l6-3 6 3-6 3z" fill="#cfe6b8" />
            <path d="M19 9v11l6 3V12zM25 12v11l6-3V9z" fill="#8ccfa7" />
          </g>
        </svg>
        <span className="wd">
          {activeCourse.brandPrefix} <mark>{activeCourse.brandHighlight}</mark>
        </span>
      </Link>

      <nav className="tabs" aria-label="Sections">
        <Link className={`tab${isLearn ? ' on' : ''}`} href="/">
          <Icon name="book" />
          <span>Learn</span>
        </Link>
        <Link className={`tab${isPractice ? ' on' : ''}`} href="/practice/">
          <Icon name="gear" />
          <span>Practice</span>
          <span className="badge">
            {correctQ}/{totalQ}
          </span>
        </Link>
        <Link className={`tab${isCheatsheets ? ' on' : ''}`} href="/cheatsheets/">
          <Icon name="grid" />
          <span>Cheatsheets</span>
        </Link>
      </nav>

      <div className="top-mid">
        <button
          className="search-btn"
          onClick={() => setPaletteOpen(true)}
          aria-label="Search lessons and concepts"
        >
          <Icon name="search" />
          <span>Search lessons &amp; concepts…</span>
          <kbd>Ctrl K</kbd>
        </button>
      </div>

      <div className="tools">
        <div className="lang-wrap" ref={langRef}>
          <button
            className="tool"
            aria-expanded={langOpen}
            aria-label="Language"
            onClick={(e) => {
              e.stopPropagation();
              setLangOpen((o) => !o);
            }}
          >
            <Icon name="globe" />
            <span>EN</span>
          </button>
          <div className={`lang-pop${langOpen ? ' open' : ''}`} role="menu">
            <div className="lhd">LANGUAGE</div>
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                className={`lang-item${l.active ? ' on' : ''}`}
                onClick={() => {
                  setLangOpen(false);
                  showToast(
                    l.active
                      ? 'English is active'
                      : `${l.name} translation planned in full course`,
                  );
                }}
              >
                {l.name} <small>{l.active ? 'Active' : 'Planned'}</small>
              </button>
            ))}
          </div>
        </div>

        <button className="tool" onClick={toggleTheme} aria-label="Switch theme">
          <Icon name={isDarkIcon ? 'sun' : 'moon'} />
        </button>

        {isLearn && (
          <button
            className="tool menu"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open course tree"
          >
            <Icon name="menu" />
          </button>
        )}
      </div>
    </header>
  );
}
