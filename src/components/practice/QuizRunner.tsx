'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import React, { useMemo, useState } from 'react';
import { getAllLessons, getAllQuizQuestions } from '@/content/registry';
import { Icon } from '@/lib/icons';
import { useAppStore } from '@/store/useAppStore';

const LETTERS = ['A', 'B', 'C', 'D'];

export function QuizRunner() {
  const router = useRouter();
  const { quizAnswers, setQuizAnswer, resetQuizAnswers } = useAppStore();
  const lessons = getAllLessons();
  const allQuestions = useMemo(() => getAllQuizQuestions(), []);

  const [filterLessonId, setFilterLessonId] = useState<string>('all');
  const [qIdx, setQIdx] = useState(0);

  const questions = useMemo(
    () =>
      filterLessonId === 'all'
        ? allQuestions
        : allQuestions.filter((q) => q.lessonId === filterLessonId),
    [allQuestions, filterLessonId],
  );

  const safeIdx = Math.min(qIdx, Math.max(0, questions.length - 1));
  const item = questions[safeIdx];
  const picked = quizAnswers[item.id] ?? null;
  const totalScore = allQuestions.filter((q) => quizAnswers[q.id] === q.answerIndex).length;
  const filteredScore = questions.filter((q) => quizAnswers[q.id] === q.answerIndex).length;

  return (
    <main className="subpage">
      <div className="sp-hd">
        <div>
          <p className="crumb">01. Components / Scenario Practice</p>
          <h1>Components Scenario Practice</h1>
          <p>
            Test your intuition across all 5 Android components ({allQuestions.length} real-world
            scenarios). Every question links straight back to the animated step that proves it.
          </p>
        </div>
        <Link className="btn" href="/lessons/activity-lifecycle/">
          <Icon name="left" />
          Back to Lessons
        </Link>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7, marginBottom: 14 }}>
        <button
          className={`btn sm${filterLessonId === 'all' ? ' pri' : ''}`}
          onClick={() => {
            setFilterLessonId('all');
            setQIdx(0);
          }}
        >
          All Module 01 ({allQuestions.length})
        </button>
        {lessons.map((l) => (
          <button
            key={l.id}
            className={`btn sm${filterLessonId === l.id ? ' pri' : ''}`}
            onClick={() => {
              setFilterLessonId(l.id);
              setQIdx(0);
            }}
          >
            {l.title} ({l.quiz.length})
          </button>
        ))}
      </div>

      <div className="quiz-grid">
        <div className="card qcard">
          <div className="stephd">
            <span>
              QUESTION {safeIdx + 1} / {questions.length} · {item.lessonTitle.toUpperCase()}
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
                  router.push(`/lessons/${item.lessonId}/#${item.reviewStepId}`);
                }}
              >
                <Icon name="book" />
                Review Step {item.reviewStep + 1} in {item.lessonTitle}
              </button>
            </div>
          </div>

          <div className="qfoot">
            <button
              className="btn sm"
              disabled={safeIdx === 0}
              onClick={() => setQIdx((n) => Math.max(0, n - 1))}
            >
              <Icon name="left" />
              Previous
            </button>
            <button
              className="btn sm pri"
              onClick={() => {
                if (safeIdx < questions.length - 1) setQIdx((n) => n + 1);
                else router.push(`/lessons/${item.lessonId}/`);
              }}
            >
              {safeIdx < questions.length - 1 ? 'Next Question' : 'Back to Lesson'}
              <Icon name="right" />
            </button>
          </div>
        </div>

        <div className="card score-card">
          <div className="stephd">
            <span>MODULE 01 SCORE</span>
            <span className="tag" style={{ color: 'var(--mint-d)' }}>
              {totalScore} / {allQuestions.length}
            </span>
          </div>
          <div className="score-big">
            {filteredScore} / {questions.length}
          </div>
          <p style={{ margin: 0, color: 'var(--mut)', fontSize: 12 }}>
            {filterLessonId === 'all'
              ? 'All 5 Components lessons combined. Jump to any scenario below.'
              : `Showing ${questions.length} scenarios for ${item.lessonTitle}.`}
          </p>
          <div className="qdots" style={{ flexWrap: 'wrap' }}>
            {questions.map((q, i) => {
              const ans = quizAnswers[q.id] ?? null;
              const cls = [
                i === safeIdx ? 'cur' : '',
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
            Reset All Scores
          </button>
        </div>
      </div>
    </main>
  );
}
