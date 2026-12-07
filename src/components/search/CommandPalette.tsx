'use client';

import { useRouter } from 'next/navigation';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { activeCourse, getAllLessons, getLesson } from '@/content/registry';
import { Icon } from '@/lib/icons';
import { useAppStore } from '@/store/useAppStore';

type PaletteEntry =
  | {
      kind: 'recent' | 'step';
      lessonId: string;
      lessonTitle: string;
      stepIndex: number;
      stepId: string;
      title: string;
      sub: string;
      badge: string;
      badgeColor: string;
    }
  | {
      kind: 'lesson';
      lessonId: string;
      available: boolean;
      title: string;
      sub: string;
    };

function HighlightMatch({ text, query }: { text: string; query: string }) {
  const q = query.trim();
  if (!q) return <>{text}</>;
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <mark>{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  );
}

export function CommandPalette() {
  const router = useRouter();
  const { paletteOpen, setPaletteOpen, lastStepByLesson, showToast } = useAppStore();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const lessons = getAllLessons();
  const defaultLesson = getLesson(activeCourse.defaultLessonId)!;
  const lastStepIdx = lastStepByLesson[defaultLesson.id] ?? 0;

  useEffect(() => {
    if (paletteOpen) {
      setQuery('');
      setSelected(0);
      setTimeout(() => inputRef.current?.focus(), 15);
    }
  }, [paletteOpen]);

  const { items, stepCount, lessonCount } = useMemo(() => {
    const qq = query.trim().toLowerCase();
    const list: PaletteEntry[] = [];

    const allStepHits = lessons.flatMap((lesson) =>
      lesson.steps
        .map((s, i) => ({
          lesson,
          step: s,
          i,
          haystack: [
            lesson.title,
            s.title,
            s.shortLabel,
            s.tag[0],
            ...(s.body ?? []),
            ...(s.recap ?? []),
          ]
            .join(' ')
            .toLowerCase(),
        }))
        .filter((x) => !qq || x.haystack.includes(qq)),
    );

    const lessonHits: Array<{
      id: string;
      title: string;
      available: boolean;
      sub: string;
    }> = [];
    for (const mod of activeCourse.modules) {
      for (const l of mod.lessons) {
        if (
          !qq ||
          l.title.toLowerCase().includes(qq) ||
          mod.title.toLowerCase().includes(qq)
        ) {
          lessonHits.push({
            id: l.id,
            title: l.title,
            available: l.available,
            sub: `${mod.number}. ${mod.title}${l.available ? ' · Available' : ' · Planned'}`,
          });
        }
      }
    }

    if (!qq) {
      const curStep = defaultLesson.steps[lastStepIdx] ?? defaultLesson.steps[0];
      list.push({
        kind: 'recent',
        lessonId: defaultLesson.id,
        lessonTitle: defaultLesson.title,
        stepIndex: lastStepIdx,
        stepId: curStep.id,
        title: `Continue: ${curStep.title}`,
        sub: `${defaultLesson.title} · Step ${lastStepIdx + 1} of ${defaultLesson.steps.length}`,
        badge: 'RESUME',
        badgeColor: 'var(--mint-d)',
      });
    }

    const shownSteps = qq ? allStepHits.slice(0, 12) : allStepHits.slice(0, 6);
    for (const hit of shownSteps) {
      list.push({
        kind: 'step',
        lessonId: hit.lesson.id,
        lessonTitle: hit.lesson.title,
        stepIndex: hit.i,
        stepId: hit.step.id,
        title: hit.step.title,
        sub: `${hit.lesson.title} · Step ${hit.i + 1} (${hit.step.shortLabel})`,
        badge: hit.step.tag[0],
        badgeColor: hit.step.tag[1],
      });
    }

    const shownLessons = qq ? lessonHits : lessonHits.slice(0, 6);
    for (const l of shownLessons) {
      list.push({
        kind: 'lesson',
        lessonId: l.id,
        available: l.available,
        title: l.title,
        sub: l.sub,
      });
    }

    return { items: list, stepCount: allStepHits.length, lessonCount: lessonHits.length };
  }, [defaultLesson, lastStepIdx, lessons, query]);

  useEffect(() => {
    setSelected(0);
  }, [query]);

  const choose = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    setPaletteOpen(false);
    if (entry.kind === 'recent' || entry.kind === 'step') {
      router.push(`/lessons/${entry.lessonId}/#${entry.stepId}`);
      window.dispatchEvent(
        new CustomEvent('ai:jump-step', {
          detail: { lessonId: entry.lessonId, stepIndex: entry.stepIndex },
        }),
      );
    } else if (entry.kind === 'lesson' && entry.available) {
      router.push(`/lessons/${entry.lessonId}/`);
    } else {
      showToast(`"${entry.title}" is a planned lesson in the full course`);
    }
  };

  if (!paletteOpen) return null;

  const recentItems = items.filter((i) => i.kind === 'recent');
  const stepItems = items.filter((i) => i.kind === 'step');
  const lessonItems = items.filter((i) => i.kind === 'lesson');

  const renderEntry = (entry: PaletteEntry, globalIndex: number) => {
    const isSel = globalIndex === selected;
    if (entry.kind === 'lesson') {
      return (
        <button
          key={`l-${entry.lessonId}`}
          className={`pal-item${isSel ? ' sel' : ''}`}
          onMouseEnter={() => setSelected(globalIndex)}
          onClick={() => choose(entry)}
        >
          <Icon name="file" />
          <span className="pmain">
            <span className="ptitle">
              <HighlightMatch text={entry.title} query={query} />
            </span>
            <span className="psub">{entry.sub}</span>
          </span>
          {entry.available ? (
            <span className="tag" style={{ color: 'var(--mint-d)' }}>
              OPEN
            </span>
          ) : (
            <span style={{ fontSize: 11, color: 'var(--mut)' }}>soon</span>
          )}
        </button>
      );
    }

    const isSolid = entry.badgeColor === 'solid';
    return (
      <button
        key={`${entry.kind}-${entry.lessonId}-${entry.stepIndex}`}
        className={`pal-item${isSel ? ' sel' : ''}`}
        onMouseEnter={() => setSelected(globalIndex)}
        onClick={() => choose(entry)}
      >
        <span className="pal-num">{entry.stepIndex + 1}</span>
        <span className="pmain">
          <span className="ptitle">
            <HighlightMatch text={entry.title} query={query} />
          </span>
          <span className="psub">{entry.sub}</span>
        </span>
        <span
          className={`tag${isSolid ? ' solid' : ''}`}
          style={isSolid ? undefined : { color: entry.badgeColor }}
        >
          {entry.badge}
        </span>
      </button>
    );
  };

  let cursor = 0;

  return (
    <div
      className="modal-bg open"
      role="dialog"
      aria-modal="true"
      aria-label="Search lessons and steps"
      onClick={(e) => {
        if (e.target === e.currentTarget) setPaletteOpen(false);
      }}
    >
      <div className="palette">
        <div className="pal-in">
          <Icon name="search" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search across all 5 lessons, steps & APIs…"
            autoComplete="off"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (items.length) setSelected((s) => (s + 1) % items.length);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (items.length) setSelected((s) => (s - 1 + items.length) % items.length);
              } else if (e.key === 'Enter') {
                e.preventDefault();
                choose(items[selected]);
              } else if (e.key === 'Escape') {
                setPaletteOpen(false);
              }
            }}
          />
          <kbd>Esc</kbd>
        </div>

        <div className="pal-res">
          {recentItems.length > 0 && (
            <>
              <div className="pal-grp">Recent</div>
              {recentItems.map((it) => renderEntry(it, cursor++))}
            </>
          )}

          {stepItems.length > 0 && (
            <>
              <div className="pal-grp">Interactive Steps ({stepCount})</div>
              {stepItems.map((it) => renderEntry(it, cursor++))}
            </>
          )}

          {lessonItems.length > 0 && (
            <>
              <div className="pal-grp">Course Lessons ({lessonCount})</div>
              {lessonItems.map((it) => renderEntry(it, cursor++))}
            </>
          )}

          {items.length === 0 && (
            <div style={{ padding: 26, textAlign: 'center', color: 'var(--mut)', fontSize: 12.5 }}>
              No matching steps or lessons for “{query}”.
            </div>
          )}
        </div>

        <div className="pal-ft">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> move · <kbd>↵</kbd> open · <kbd>Esc</kbd> close
          </span>
          <span>
            {stepCount} {stepCount === 1 ? 'step' : 'steps'} · {lessonCount}{' '}
            {lessonCount === 1 ? 'lesson' : 'lessons'}
          </span>
        </div>
      </div>
    </div>
  );
}
