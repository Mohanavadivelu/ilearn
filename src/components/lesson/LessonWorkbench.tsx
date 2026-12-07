'use client';

import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { activeCourse } from '@/content/registry';
import { StageCanvas } from '@/engine/StageCanvas';
import type { LessonSpec, LogEntry } from '@/engine/types';
import { Icon } from '@/lib/icons';
import { useAppStore } from '@/store/useAppStore';
import { SidebarTree } from '../layout/SidebarTree';
import { GoalsCard } from './GoalsCard';
import { GuideCard } from './GuideCard';
import { LiveConsole } from './LiveConsole';
import { StepTrack } from './StepTrack';

const SPEEDS = [1, 1.5, 0.65] as const;

export function LessonWorkbench({ lesson }: { lesson: LessonSpec }) {
  const router = useRouter();
  const {
    hydrated,
    seenStepsByLesson,
    lastStepByLesson,
    paletteOpen,
    markStepSeen,
    markLessonComplete,
    setSidebarOpen,
    showToast,
  } = useAppStore();

  const [stepIndex, setStepIndex] = useState(0);
  const [replayNonce, setReplayNonce] = useState(0);
  const [paused, setPaused] = useState(false);
  const [speedIdx, setSpeedIdx] = useState(0);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [live, setLive] = useState(true);
  const [initializedStep, setInitializedStep] = useState(false);

  const speed = SPEEDS[speedIdx];

  const goToStep = useCallback(
    (next: number) => {
      if (next < 0 || next >= lesson.steps.length) return;
      setStepIndex(next);
      setPaused(false);
      markStepSeen(lesson.id, next);
      if (next === lesson.steps.length - 1) {
        markLessonComplete(lesson.id);
      }
      const stepId = lesson.steps[next].id;
      if (typeof window !== 'undefined' && window.location.hash.slice(1) !== stepId) {
        try {
          window.history.replaceState(null, '', `#${stepId}`);
        } catch {
          // Ignore history error
        }
      }
    },
    [lesson, markLessonComplete, markStepSeen],
  );

  // Sync initial step from URL hash or persisted last step once hydrated
  useEffect(() => {
    if (!hydrated || initializedStep) return;
    const hash = typeof window !== 'undefined' ? window.location.hash.slice(1) : '';
    const hashIdx = lesson.steps.findIndex((s) => s.id === hash);
    const saved = lastStepByLesson[lesson.id] ?? 0;
    const target =
      hashIdx >= 0 ? hashIdx : Math.max(0, Math.min(lesson.steps.length - 1, saved));
    setStepIndex(target);
    markStepSeen(lesson.id, target);
    if (target === lesson.steps.length - 1) markLessonComplete(lesson.id);
    setInitializedStep(true);
  }, [hydrated, initializedStep, lastStepByLesson, lesson, markLessonComplete, markStepSeen]);

  // Listen for hash changes & CommandPalette jump events
  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.slice(1);
      const i = lesson.steps.findIndex((s) => s.id === h);
      if (i >= 0) goToStep(i);
    };
    const onJump = (e: Event) => {
      const detail = (e as CustomEvent<{ stepIndex: number }>).detail;
      if (typeof detail?.stepIndex === 'number') goToStep(detail.stepIndex);
    };
    window.addEventListener('hashchange', onHash);
    window.addEventListener('ai:jump-step', onJump);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('ai:jump-step', onJump);
    };
  }, [goToStep, lesson.steps]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (paletteOpen) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input,textarea,select')) return;
      if (e.key === 'ArrowRight') goToStep(stepIndex + 1);
      else if (e.key === 'ArrowLeft') goToStep(stepIndex - 1);
      else if (e.key === 'r' || e.key === 'R') {
        setPaused(false);
        setReplayNonce((n) => n + 1);
      } else if (e.key === ' ' && !target?.closest('button,a')) {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [goToStep, paletteOpen, stepIndex]);

  const seenSet = useMemo(() => {
    const list = seenStepsByLesson[lesson.id] ?? [0];
    return new Set([...list, stepIndex]);
  }, [lesson.id, seenStepsByLesson, stepIndex]);

  const step = lesson.steps[stepIndex];
  const nextStepLabel =
    stepIndex < lesson.steps.length - 1
      ? `Next: ${lesson.steps[stepIndex + 1].shortLabel}`
      : 'Practice Quiz';

  const handleLogReset = useCallback(() => setLogs([]), []);
  const handleLogLine = useCallback((entry: LogEntry) => {
    setLogs((prev) => [...prev, entry]);
  }, []);
  const handleStepComplete = useCallback(() => {
    markLessonComplete(lesson.id);
  }, [lesson.id, markLessonComplete]);

  return (
    <main className="app">
      <SidebarTree activeLessonId={lesson.id} />

      <section className="card sheet" aria-label="Interactive lesson workspace">
        <div className="sheet-hd">
          <div className="hd-top">
            <p className="crumb">
              <button className="btn sm openTree" onClick={() => setSidebarOpen(true)}>
                <Icon name="menu" />
                Course
              </button>
              {lesson.moduleTitle} <span>/</span> Lesson {lesson.lessonNumber} of{' '}
              {lesson.moduleTotal}
            </p>
          </div>
          <div className="titlerow">
            <h1>{lesson.title}</h1>
            <div className="chips">
              <span className="chip a">
                <Icon name="clock" />
                {lesson.durationMin} min
              </span>
              <span className="chip b">
                <Icon name="bars" />
                {lesson.difficulty}
              </span>
              <span className="chip c">
                <Icon name="list" />
                {lesson.steps.length} steps
              </span>
            </div>
          </div>
          <p className="sum">{lesson.summary}</p>
        </div>

        <StageCanvas
          lesson={lesson}
          stepIndex={stepIndex}
          replayNonce={replayNonce}
          paused={paused}
          speed={speed}
          onTogglePause={() => setPaused((p) => !p)}
          onReplay={() => {
            setPaused(false);
            setReplayNonce((n) => n + 1);
          }}
          onCycleSpeed={() => {
            const nextIdx = (speedIdx + 1) % SPEEDS.length;
            setSpeedIdx(nextIdx);
            showToast(`Playback speed ${SPEEDS[nextIdx]}×`);
          }}
          onLogReset={handleLogReset}
          onLogLine={handleLogLine}
          onLiveChange={setLive}
          onStepSequenceComplete={handleStepComplete}
        />

        <LiveConsole
          title={activeCourse.consolePreset.title}
          command={activeCourse.consolePreset.command}
          entries={logs}
          live={live}
        />

        <StepTrack
          steps={lesson.steps}
          activeIndex={stepIndex}
          seenSet={seenSet}
          onSelect={goToStep}
        />
      </section>

      <aside className="rail">
        <GuideCard
          step={step}
          stepIndex={stepIndex}
          totalSteps={lesson.steps.length}
          nextStepLabel={nextStepLabel}
          onBack={() => goToStep(stepIndex - 1)}
          onNext={() => {
            if (stepIndex < lesson.steps.length - 1) goToStep(stepIndex + 1);
            else router.push('/practice/');
          }}
        />
        <GoalsCard goals={lesson.goals} seenSet={seenSet} />
      </aside>
    </main>
  );
}
