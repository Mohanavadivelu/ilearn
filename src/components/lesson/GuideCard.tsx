'use client';

import React, { useEffect, useRef } from 'react';
import type { StepSpec } from '@/engine/types';
import { Icon, type IconName } from '@/lib/icons';

const CALLOUT_ICONS: Record<StepSpec['callout']['kind'], IconName> = {
  warn: 'alert',
  tip: 'bulb',
  why: 'info',
  nextup: 'right',
};

const DIFF_SYMBOLS = {
  add: '+',
  chg: '~',
  del: '−',
} as const;

export function GuideCard({
  step,
  stepIndex,
  totalSteps,
  nextStepLabel,
  onBack,
  onNext,
}: {
  step: StepSpec;
  stepIndex: number;
  totalSteps: number;
  nextStepLabel: string;
  onBack: () => void;
  onNext: () => void;
}) {
  const bodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [stepIndex]);

  const isSolidTag = step.tag[1] === 'solid';

  return (
    <section className="card guide" aria-live="polite">
      <div className="stephd">
        <span>
          STEP {stepIndex + 1} / {totalSteps}
        </span>
        <span
          className={`tag${isSolidTag ? ' solid' : ''}`}
          style={isSolidTag ? undefined : { color: step.tag[1] }}
        >
          {step.tag[0]}
        </span>
      </div>

      <div className="guide-body" ref={bodyRef}>
        <h2>{step.title}</h2>

        {step.recap ? (
          <ul className="recap-list">
            {step.recap.map((html, idx) => (
              <li key={idx}>
                <i>
                  <Icon name="check" />
                </i>
                <span dangerouslySetInnerHTML={{ __html: html }} />
              </li>
            ))}
          </ul>
        ) : (
          <div>
            {step.body?.map((html, idx) => (
              <p key={idx} dangerouslySetInnerHTML={{ __html: html }} />
            ))}
          </div>
        )}

        <div className={`call ${step.callout.kind}`}>
          <span className="ico">
            <Icon name={CALLOUT_ICONS[step.callout.kind]} />
          </span>
          <div>
            <b>{step.callout.label}</b>
            <span dangerouslySetInnerHTML={{ __html: step.callout.html }} />
          </div>
        </div>

        {step.diff && step.diff.length > 0 && (
          <div className="diff">
            <h4>What changed</h4>
            <ul>
              {step.diff.map((d, idx) => (
                <li key={idx}>
                  <span className={`dmk ${d.kind}`}>{DIFF_SYMBOLS[d.kind]}</span>
                  <span>{d.text}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="guide-ft">
        <div className="stepnav">
          <button className="btn" disabled={stepIndex === 0} onClick={onBack}>
            <Icon name="left" />
            Back
          </button>
          <button className="btn pri" onClick={onNext}>
            <span>{nextStepLabel}</span>
            <Icon name="right" />
          </button>
        </div>
        <div className="keys">
          <kbd>←</kbd>
          <kbd>→</kbd> step · <kbd>R</kbd> replay · <kbd>Space</kbd> pause
        </div>
      </div>
    </section>
  );
}
