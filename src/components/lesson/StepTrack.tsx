'use client';

import React from 'react';
import type { StepSpec } from '@/engine/types';

export function StepTrack({
  steps,
  activeIndex,
  seenSet,
  onSelect,
}: {
  steps: StepSpec[];
  activeIndex: number;
  seenSet: Set<number>;
  onSelect: (index: number) => void;
}) {
  const pct = steps.length > 1 ? (activeIndex / (steps.length - 1)) * 100 : 100;

  return (
    <div className="track-bar" aria-label="Steps in this lesson">
      <div className="trackhd">
        In this lesson
        <span>
          Step {activeIndex + 1} of {steps.length}
        </span>
      </div>
      <ol className="steps" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        <div className="steps-rail">
          <i style={{ width: `${pct}%` }} />
        </div>
        {steps.map((s, i) => {
          const isCur = i === activeIndex;
          const isSeen = seenSet.has(i) && !isCur;
          return (
            <li key={s.id}>
              <button
                className={`${isCur ? 'cur' : ''}${isSeen ? ' seen' : ''}`.trim()}
                aria-label={`Step ${i + 1}: ${s.shortLabel}`}
                aria-current={isCur ? 'step' : undefined}
                onClick={() => onSelect(i)}
              >
                <i className="num">{i + 1}</i>
                <span>{s.shortLabel}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
