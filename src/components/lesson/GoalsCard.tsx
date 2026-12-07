'use client';

import React from 'react';
import type { GoalItem } from '@/engine/types';
import { Icon } from '@/lib/icons';

export function GoalsCard({
  goals,
  seenSet,
}: {
  goals: GoalItem[];
  seenSet: Set<number>;
}) {
  const doneCount = goals.filter((g) => seenSet.has(g.unlockStep)).length;

  return (
    <section className="card learn">
      <h3>
        You&apos;ll learn{' '}
        <span>
          {doneCount} / {goals.length}
        </span>
      </h3>
      <ul>
        {goals.map((g) => {
          const done = seenSet.has(g.unlockStep);
          return (
            <li key={g.text} className={done ? 'done' : ''}>
              <i>
                <Icon name="check" />
              </i>
              <span>{g.text}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
