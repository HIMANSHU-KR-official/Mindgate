import { useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  Code2,
  Lightbulb,
  MessageSquare,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { isVisualizableQuestion } from '../../services/codeVisualizerService';
import type { EvaluatedQuestionResult, QuizResultsSummary } from '../../types/platform';
import { formatDurationSeconds } from '../../utils/quizEvaluation';
import { MindmateMark } from '../graphics/MindmateMotifs';
import './QuizResultsScreen.css';

interface QuizResultsScreenProps {
  topicTitle: string;
  results: QuizResultsSummary;
  onReturnToDashboard: () => void;
  onReturnToNotes: () => void;
  onPracticeAgain: () => void;
  onAskTutorForQuestion: (item: EvaluatedQuestionResult) => void;
  onVisualizeQuestion: (item: EvaluatedQuestionResult) => void;
}

export function QuizResultsScreen({
  topicTitle,
  results,
  onReturnToDashboard,
  onReturnToNotes,
  onPracticeAgain,
  onAskTutorForQuestion,
  onVisualizeQuestion,
}: QuizResultsScreenProps) {
  const [reviewFilter, setReviewFilter] = useState<'all' | 'missed'>('all');
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [openDeep, setOpenDeep] = useState<Record<string, boolean>>({});
  const reviewSectionRef = useRef<HTMLElement>(null);

  const visibleItems =
    reviewFilter === 'missed'
      ? results.evaluatedItems.filter((item) => !item.isCorrect)
      : results.evaluatedItems;

  const scrollToReview = (filter: 'all' | 'missed') => {
    setReviewFilter(filter);
    reviewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="res-shell">
      <header className="res-header">
        <div className="res-header__inner">
          <button
            type="button"
            className="ws-back-btn"
            onClick={onReturnToDashboard}
          >
            <span className="ws-brand-mark" aria-hidden="true">
              <MindmateMark size={16} />
            </span>
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Dashboard</span>
          </button>

          <span className="res-header__topic display">{topicTitle} · Results</span>
        </div>
      </header>

      <main className="res-main">
        <div className="res-container">
          <section className="res-hero" aria-labelledby="res-heading">
            <div>
              <span className="res-kicker">Results &amp; Understanding Summary</span>
              <h1 id="res-heading" className="res-title display">
                {topicTitle} — Quiz Review
              </h1>
              <p className="res-subtitle">
                Calculated directly from your submitted responses. Review explanations, inspect concepts you missed, or open the Socratic AI Tutor on any challenging question.
              </p>
            </div>

            <div className="res-actions">
              <button
                type="button"
                className="res-btn-primary"
                onClick={() => scrollToReview('all')}
              >
                <span>Review All Questions</span>
              </button>
              <button
                type="button"
                className="res-btn-secondary"
                onClick={onReturnToNotes}
              >
                <BookOpen size={14} aria-hidden="true" />
                <span>Revise Weak Concepts / Notes</span>
              </button>
              <button
                type="button"
                className="res-btn-secondary"
                onClick={onPracticeAgain}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Practice Again</span>
              </button>
            </div>
          </section>

          <section className="res-metrics" aria-label="Score overview">
            <div className="res-metric">
              <span className="res-metric__label">Total score</span>
              <span className="res-metric__val mono">
                {results.correctCount} / {results.totalQuestions}
              </span>
            </div>
            <div className="res-metric">
              <span className="res-metric__label">Accuracy</span>
              <span className="res-metric__val mono">{results.accuracyPercent}%</span>
            </div>
            <div className="res-metric">
              <span className="res-metric__label">Correct / Needs review</span>
              <span className="res-metric__val mono">
                {results.correctCount} · {results.incorrectCount}
              </span>
            </div>
            <div className="res-metric">
              <span className="res-metric__label">Time taken</span>
              <span className="res-metric__val mono">
                {formatDurationSeconds(results.timeTakenSeconds)}
              </span>
            </div>
          </section>

          <div className="res-grid">
            <section className="res-panel" aria-labelledby="diff-perf-h">
              <h2 id="diff-perf-h" className="res-panel__title display">
                Difficulty-wise performance
              </h2>
              <div className="res-diff-list">
                {results.difficultyBreakdown.map((row) => {
                  const pct =
                    row.total > 0 ? Math.round((row.correct / row.total) * 100) : 0;
                  return (
                    <div key={row.difficulty} className="res-diff-row">
                      <div className="res-diff-row__top">
                        <span className="res-diff-row__name">{row.difficulty}</span>
                        <span className="res-diff-row__val mono">
                          {row.correct} / {row.total} ({pct}%)
                        </span>
                      </div>
                      <div className="diff-bar" aria-hidden="true">
                        <div className="diff-bar__fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="res-panel" aria-labelledby="concepts-summary-h">
              <h2 id="concepts-summary-h" className="res-panel__title display">
                Concept breakdown &amp; next steps
              </h2>

              <div className="concept-group">
                <span className="concept-group__label">Strong concepts</span>
                {results.strongConcepts.length === 0 ? (
                  <p className="concept-group__empty">
                    None fully cleared in this attempt—use the review cards below to reinforce fundamentals.
                  </p>
                ) : (
                  <div className="concept-tags">
                    {results.strongConcepts.map((c) => (
                      <span key={c} className="concept-tag concept-tag--strong">
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="concept-group">
                <span className="concept-group__label">Concepts needing revision</span>
                {results.weakConcepts.length === 0 ? (
                  <p className="concept-group__empty">
                    All tested concepts answered accurately in this attempt.
                  </p>
                ) : (
                  <div className="concept-tags">
                    {results.weakConcepts.map((c) => (
                      <span key={c} className="concept-tag concept-tag--weak">
                        {c}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="concept-group">
                <span className="concept-group__label">Recommended next steps</span>
                <ul className="res-rec-list">
                  {results.recommendations.map((rec) => (
                    <li key={rec} className="res-rec-item">
                      <span className="notes-dot" aria-hidden="true" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          <section
            ref={reviewSectionRef}
            className="res-review"
            aria-labelledby="review-list-h"
          >
            <div className="res-review__head">
              <div>
                <h2 id="review-list-h" className="res-review__title display">
                  Post-submission Question Review
                </h2>
                <p className="res-review__sub">
                  Understand why each answer works—or launch the AI Tutor to reason through a question interactively.
                </p>
              </div>

              <div className="res-filter-tabs" role="tablist" aria-label="Filter reviewed questions">
                <button
                  type="button"
                  role="tab"
                  aria-selected={reviewFilter === 'all'}
                  className={`res-filter-tab ${reviewFilter === 'all' ? 'is-active' : ''}`}
                  onClick={() => setReviewFilter('all')}
                >
                  All ({results.totalQuestions})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={reviewFilter === 'missed'}
                  className={`res-filter-tab ${reviewFilter === 'missed' ? 'is-active' : ''}`}
                  onClick={() => setReviewFilter('missed')}
                >
                  Needs revision ({results.incorrectCount})
                </button>
              </div>
            </div>

            {visibleItems.length === 0 ? (
              <div className="res-empty-filter">
                Every question in this quiz was answered accurately.
              </div>
            ) : (
              <div className="review-cards">
                {visibleItems.map((item) => {
                  const hintOpen = Boolean(openHints[item.questionId]);
                  const deepOpen = Boolean(openDeep[item.questionId]);
                  return (
                    <article
                      key={item.questionId}
                      className={`review-card ${
                        item.isCorrect ? 'is-correct' : 'is-missed'
                      }`}
                    >
                      <header className="review-card__head">
                        <div className="review-card__meta">
                          <span className="review-card__num mono">
                            Q{item.questionNumber}
                          </span>
                          <span className="review-card__diff">{item.difficulty}</span>
                          <span className="review-card__concept">{item.conceptTag}</span>
                        </div>
                        <span
                          className={`review-status ${
                            item.isCorrect ? 'is-correct' : 'is-missed'
                          }`}
                        >
                          {item.isCorrect ? (
                            <CheckCircle2 size={14} aria-hidden="true" />
                          ) : (
                            <XCircle size={14} aria-hidden="true" />
                          )}
                          <span>{item.isCorrect ? 'Correct' : 'Needs review'}</span>
                        </span>
                      </header>

                      <p className="review-card__prompt">{item.prompt}</p>

                      {item.codeSnippet && (
                        <pre className="review-card__code mono">
                          <code>{item.codeSnippet}</code>
                        </pre>
                      )}

                      <div className="review-answers">
                        <div className="review-answer-box">
                          <span className="review-answer-label">Your answer</span>
                          <span className="review-answer-val">
                            {item.isAnswered ? item.submittedAnswer : 'No answer submitted'}
                          </span>
                        </div>
                        <div className="review-answer-box">
                          <span className="review-answer-label">Reference answer</span>
                          <span className="review-answer-val">{item.correctAnswer}</span>
                        </div>
                      </div>

                      <div className="review-explanation">
                        <span className="review-exp-label">
                          Explanation · Concept: {item.coreConceptBehind}
                        </span>
                        <p className="review-exp-text">{item.explanation}</p>
                      </div>

                      <div className="review-card__actions">
                        <button
                          type="button"
                          className="review-toggle-btn"
                          aria-expanded={hintOpen}
                          onClick={() =>
                            setOpenHints((prev) => ({
                              ...prev,
                              [item.questionId]: !prev[item.questionId],
                            }))
                          }
                        >
                          <Lightbulb size={13} aria-hidden="true" />
                          <span>{hintOpen ? 'Hide Hint' : 'Guided Hint'}</span>
                          <ChevronDown
                            size={13}
                            className={hintOpen ? 'is-rotated' : ''}
                            aria-hidden="true"
                          />
                        </button>

                        {item.deeperExplanation && (
                          <button
                            type="button"
                            className="review-toggle-btn"
                            aria-expanded={deepOpen}
                            onClick={() =>
                              setOpenDeep((prev) => ({
                                ...prev,
                                [item.questionId]: !prev[item.questionId],
                              }))
                            }
                          >
                            <span>{deepOpen ? 'Hide Deeper Note' : 'Deeper Explanation'}</span>
                            <ChevronDown
                              size={13}
                              className={deepOpen ? 'is-rotated' : ''}
                              aria-hidden="true"
                            />
                          </button>
                        )}

                        {isVisualizableQuestion(topicTitle, item) && (
                          <button
                            type="button"
                            className="review-viz-btn"
                            onClick={() => onVisualizeQuestion(item)}
                          >
                            <Code2 size={13} aria-hidden="true" />
                            <span>Visualize Code</span>
                          </button>
                        )}

                        <button
                          type="button"
                          className="review-tutor-btn"
                          onClick={() => onAskTutorForQuestion(item)}
                        >
                          <MessageSquare size={13} aria-hidden="true" />
                          <span>Ask AI Tutor (Teach, Don&apos;t Tell)</span>
                        </button>
                      </div>

                      {hintOpen && (
                        <div className="review-drawer">
                          <span className="review-drawer__label">Guided hint</span>
                          <p className="review-drawer__text">{item.guidedHint}</p>
                        </div>
                      )}

                      {deepOpen && item.deeperExplanation && (
                        <div className="review-drawer review-drawer--deep">
                          <span className="review-drawer__label">Deeper explanation</span>
                          <p className="review-drawer__text">{item.deeperExplanation}</p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
