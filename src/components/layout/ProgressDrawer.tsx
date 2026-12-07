'use client';

import React from 'react';
import { activeCourse, getTotalPlannedLessonCount } from '@/content/registry';
import { Icon } from '@/lib/icons';
import { useAppStore } from '@/store/useAppStore';

export function ProgressDrawer() {
  const { completedLessons, progressDrawerOpen, setProgressDrawerOpen } = useAppStore();
  const total = getTotalPlannedLessonCount(activeCourse);
  const doneCount = completedLessons.length;
  const pct = total > 0 ? (doneCount / total) * 100 : 0;

  return (
    <div className={`card prog${progressDrawerOpen ? ' open' : ''}`}>
      <button
        className="prog-btn"
        aria-expanded={progressDrawerOpen}
        onClick={() => setProgressDrawerOpen(!progressDrawerOpen)}
      >
        <span>PROGRESS</span>
        <span className="p-right">
          <span>
            {doneCount} / {total}
          </span>
          <Icon name="chev" className="chev" />
        </span>
      </button>
      <div className="meter">
        <i style={{ width: `${pct}%` }} />
      </div>
      <ul className="prog-list">
        {activeCourse.modules.map((mod) => {
          const modDone = mod.lessons.filter((l) => completedLessons.includes(l.id)).length;
          return (
            <li key={mod.id} className={modDone > 0 ? 'has' : ''}>
              <span className="pdot">{modDone > 0 && <Icon name="check" />}</span>
              <span>
                {mod.number}. {mod.title}
              </span>
              <span>
                {modDone}/{mod.lessons.length}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
