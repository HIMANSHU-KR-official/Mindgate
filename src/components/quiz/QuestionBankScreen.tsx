import { ArrowLeft, ArrowRight, Clock, Layers, ShieldCheck } from 'lucide-react';
import type { QuestionBankSet, QuestionDifficulty, QuestionType } from '../../types/platform';
import { MindmateMark } from '../graphics/MindmateMotifs';
import './QuestionBankScreen.css';

interface QuestionBankScreenProps {
  bank: QuestionBankSet;
  hasInProgressQuiz: boolean;
  onBackToNotes: () => void;
  onStartQuiz: () => void;
}

const DIFFICULTIES: Array<{ key: QuestionDifficulty; desc: string }> = [
  { key: 'Easy', desc: 'Core definitions and basic comprehension' },
  { key: 'Medium', desc: 'Conceptual application and trace reasoning' },
  { key: 'Hard', desc: 'Problem solving and edge-case analysis' },
  { key: 'Advanced', desc: 'Challenging invariants and trade-offs' },
];

const TYPE_LABELS: Record<QuestionType, string> = {
  mcq: 'Multiple choice',
  conceptual: 'Conceptual (text / optional voice)',
  output: 'Output-based code trace',
  short_answer: 'Short answer',
  coding: 'Coding / problem solving',
};

export function QuestionBankScreen({
  bank,
  hasInProgressQuiz,
  onBackToNotes,
  onStartQuiz,
}: QuestionBankScreenProps) {
  const activeTypes = (Object.keys(bank.typeCounts) as QuestionType[]).filter(
    (key) => bank.typeCounts[key] > 0
  );

  return (
    <div className="qb-shell">
      <header className="qb-header">
        <div className="qb-header__inner">
          <button type="button" className="ws-back-btn" onClick={onBackToNotes}>
            <span className="ws-brand-mark" aria-hidden="true">
              <MindmateMark size={16} />
            </span>
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Back to Notes</span>
          </button>

          <span className="qb-header__topic display">{bank.topicTitle}</span>
        </div>
      </header>

      <main className="qb-main">
        <div className="qb-container">
          <section className="qb-hero">
            <span className="qb-kicker">AI Question Bank</span>
            <h1 className="qb-title display">
              {bank.topicTitle} — Assessment Set
            </h1>
            <p className="qb-subtitle">
              A balanced {bank.totalQuestions}-question set built around your study notes. Answers, hints, and explanations remain locked until you submit the quiz.
            </p>
          </section>

          <div className="qb-summary-strip">
            <div className="qb-stat">
              <Layers size={16} aria-hidden="true" />
              <div>
                <span className="qb-stat__label">Total questions</span>
                <span className="qb-stat__val mono">{bank.totalQuestions} questions</span>
              </div>
            </div>

            <div className="qb-stat">
              <Clock size={16} aria-hidden="true" />
              <div>
                <span className="qb-stat__label">Estimated duration</span>
                <span className="qb-stat__val mono">{bank.estimatedMinutes} minutes</span>
              </div>
            </div>

            <div className="qb-stat">
              <ShieldCheck size={16} aria-hidden="true" />
              <div>
                <span className="qb-stat__label">Learning rule</span>
                <span className="qb-stat__val">Teach, Don&apos;t Tell · Review after submit</span>
              </div>
            </div>
          </div>

          <div className="qb-grid">
            <section className="qb-panel" aria-labelledby="diff-heading">
              <h2 id="diff-heading" className="qb-panel__title display">
                Difficulty distribution
              </h2>
              <div className="diff-list">
                {DIFFICULTIES.map((item) => {
                  const count = bank.difficultyCounts[item.key];
                  const pct =
                    bank.totalQuestions > 0
                      ? Math.round((count / bank.totalQuestions) * 100)
                      : 0;
                  return (
                    <div key={item.key} className="diff-row">
                      <div className="diff-row__top">
                        <span className="diff-row__name">{item.key}</span>
                        <span className="diff-row__count mono">{count} questions</span>
                      </div>
                      <div className="diff-bar" aria-hidden="true">
                        <div className="diff-bar__fill" style={{ width: `${pct}%` }} />
                      </div>
                      <p className="diff-row__desc">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="qb-panel" aria-labelledby="types-heading">
              <h2 id="types-heading" className="qb-panel__title display">
                Question format mix
              </h2>
              <dl className="type-ledger">
                {activeTypes.map((typeKey) => (
                  <div key={typeKey} className="type-ledger__row">
                    <dt className="type-ledger__key">{TYPE_LABELS[typeKey]}</dt>
                    <dd className="type-ledger__val mono">
                      {bank.typeCounts[typeKey]}
                    </dd>
                  </div>
                ))}
              </dl>

              <div className="qb-cta-box">
                <p className="qb-cta-note">
                  Your answers are saved as you move between questions. Hints and detailed explanations unlock immediately after submission.
                </p>
                <button type="button" className="qb-start-btn" onClick={onStartQuiz}>
                  <span>{hasInProgressQuiz ? 'Resume Quiz' : 'Start Quiz'}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </button>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
