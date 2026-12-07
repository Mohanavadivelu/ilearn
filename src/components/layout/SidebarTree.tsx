'use client';

import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import { activeCourse, getTotalPlannedLessonCount } from '@/content/registry';
import { Icon } from '@/lib/icons';
import { useAppStore } from '@/store/useAppStore';
import { ProgressDrawer } from './ProgressDrawer';

export function SidebarTree({ activeLessonId }: { activeLessonId: string }) {
  const router = useRouter();
  const { completedLessons, sidebarOpen, setSidebarOpen, showToast } = useAppStore();
  const [openMods, setOpenMods] = useState<Record<string, boolean>>({ components: true });
  const total = getTotalPlannedLessonCount(activeCourse);

  const toggleMod = (id: string) =>
    setOpenMods((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <aside
      className={`side${sidebarOpen ? ' open' : ''}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) setSidebarOpen(false);
      }}
    >
      <div className="sideIn">
        <div className="card tree">
          <div className="treehd">
            <b>
              <Icon name="folder" />
              Course
            </b>
            <span>{total} lessons</span>
          </div>
          <div className="mods-scroll">
            {activeCourse.modules.map((mod) => {
              const isOpen = Boolean(openMods[mod.id]);
              const modDone = mod.lessons.filter((l) => completedLessons.includes(l.id)).length;
              return (
                <div key={mod.id} className={`mod${isOpen ? ' open' : ''}`}>
                  <button aria-expanded={isOpen} onClick={() => toggleMod(mod.id)}>
                    <Icon name="chev" className="chev" />
                    <Icon
                      name="folder"
                      className="fill"
                      style={{ color: mod.colorVar, fill: mod.colorVar }}
                    />
                    {mod.number}. {mod.title}
                    <span className="n">
                      {modDone}/{mod.lessons.length}
                    </span>
                  </button>
                  <ul>
                    {mod.lessons.map((l) => {
                      const isCur = l.id === activeLessonId;
                      const isDone = completedLessons.includes(l.id);
                      return (
                        <li
                          key={l.id}
                          className={isCur ? 'cur' : ''}
                          onClick={() => {
                            if (l.available) {
                              setSidebarOpen(false);
                              router.push(`/lessons/${l.id}/`);
                            } else {
                              showToast(`"${l.title}" is a planned lesson in the full course`);
                            }
                          }}
                        >
                          <Icon name="file" />
                          <span>{l.title}</span>
                          {l.available ? (
                            <span className="ok">{isDone && <Icon name="check" />}</span>
                          ) : (
                            <span className="soon">soon</span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
        <ProgressDrawer />
      </div>
    </aside>
  );
}
