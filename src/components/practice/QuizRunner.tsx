'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useState } from 'react';
import type { LessonSpec } from '@/engine/types';
import { Icon } from '@/lib/icons';
import { useAppStore } from '@/store/useAppStore';

const LETTERS = ['A', 'B', 'C', 'D'];

export function QuizRunner({ lesson }: { lesson: LessonSpec }) {
  const router = useRouter();
  const { quizAnswers, setQuizAnswer, resetQuizAnswers } = useAppStore();
  const [qIdx, setQIdx] = useState(0);

  const item = lesson.quiz[qIdx];
  const picked = quizAnswers[item.id] ?? null;
  const score = lesson.quiz.filter((q) => quizAnswers[q.id] === q.answerIndex).length;

  return (
    <main className="subpage">
      <div className="sp-hd">
        <div>
          <p className="crumb">
            {lesson.moduleTitle} / {lesson.title}
          </p>
          <h1>Lifecycle Scenario Practice</h1>
          <p>
            Test your intuition on real Android edge cases. Each question links straight back to
            the animated step that proves it.
          </p>
        </div>
        <Link className="btn" href={`/lessons/${lesson.id}/`}>
          <Icon name="left" />
          Back to Lesson
        </Link>
      </div>

      <div className="quiz-grid">
        <div className="card qcard">
          <div className="stephd">
            <span>
              QUESTION {qIdx + 1} / {lesson.quiz.length}
            </span>
            <span className="tag" style={{ color: 'var(--sky-d)' }}>
              SCENARIO
            </span>
          </div>
          <h2>{item.question}</h2>

          <div className="qopts">
            {item.options.map((opt, i) => {
              let cls = '';
              if (picked !== null) {
                if (i === item.answerIndex) cls = 'ok';
                else if (i === picked) cls = 'bad';
              }
              return (
                <button
                  key={opt}
                  className={`qopt ${cls}`.trim()}
                  disabled={picked !== null}
                  onClick={() => setQuizAnswer(item.id, i)}
                >
                  <span className="key">{LETTERS[i]}</span>
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          <div className={`qexp${picked !== null ? ' show' : ''}`}>
            <strong>{picked === item.answerIndex ? 'Correct!' : 'Not quite —'}</strong>{' '}
            <span dangerouslySetInnerHTML={{ __html: item.explanationHtml }} />
            <div style={{ marginTop: 8 }}>
              <button
                className="btn sm"
                onClick={() => {
                  const targetStep = lesson.steps[item.reviewStep]?.id ?? 'launch';
                  router.push(`/lessons/${lesson.id}/#${targetStep}`);
                }}
              >
                <Icon name="book" />
                Review Step {item.reviewStep + 1} in Lesson
              </button>
            </div>
          </div>

          <div className="qfoot">
            <button
              className="btn sm"
              disabled={qIdx === 0}
              onClick={() => setQIdx((n) => n - 1)}
            >
              <Icon name="left" />
              Previous
            </button>
            <button
              className="btn sm pri"
              onClick={() => {
                if (qIdx < lesson.quiz.length - 1) setQIdx((n) => n + 1);
                else router.push(`/lessons/${lesson.id}/`);
              }}
            >
              {qIdx < lesson.quiz.length - 1 ? 'Next Question' : 'Back to Lesson'}
              <Icon name="right" />
            </button>
          </div>
        </div>

        <div className="card score-card">
          <div className="stephd">
            <span>YOUR SCORE</span>
            <span className="tag" style={{ color: 'var(--mint-d)' }}>
              SCENARIOS
            </span>
          </div>
          <div className="score-big">
            {score} / {lesson.quiz.length}
          </div>
          <p style={{ margin: 0, color: 'var(--mut)', fontSize: 12 }}>
            Answer all {lesson.quiz.length} scenarios to verify your mental model of callbacks,
            ViewModels, and process death.
          </p>
          <div className="qdots">
            {lesson.quiz.map((q, i) => {
              const ans = quizAnswers[q.id] ?? null;
              const cls = [
                i === qIdx ? 'cur' : '',
                ans === null ? '' : ans === q.answerIndex ? 'ok' : 'bad',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <button key={q.id} className={cls} onClick={() => setQIdx(i)}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <button
            className="btn sm"
            style={{ marginTop: 14, width: '100%' }}
            onClick={() => {
              resetQuizAnswers();
              setQIdx(0);
            }}
          >
            <Icon name="replay" />
            Reset Quiz
          </button>
        </div>
      </div>
    </main>
  );
}
