import type { AssistanceLimits, AssistanceUsage, RunStatus } from '../../types/tutoring';
import './LearningProgress.css';

interface LearningProgressProps {
  limits: AssistanceLimits;
  usage: AssistanceUsage;
  runStatus: RunStatus;
  isPreviewMode: boolean;
}

const RUN_STATUS_TEXT: Record<RunStatus, string> = {
  active: 'Active · Guided inquiry open',
  ended_turn_limit: 'Ended · 3-turn limit reached',
  ended_solution: 'Ended · Solution revealed',
};

export function LearningProgress({
  limits,
  usage,
  runStatus,
  isPreviewMode,
}: LearningProgressProps) {
  const hintsRemaining = Math.max(0, limits.maxHints - usage.hintsUsed);
  const clarificationsRemaining = Math.max(
    0,
    limits.maxClarifications - usage.clarificationsUsed
  );

  return (
    <section className="progress-panel" aria-labelledby="progress-heading">
      <div className="progress-panel__head">
        <span className="progress-panel__kicker">02 · Run constraints</span>
        <h2 id="progress-heading" className="progress-panel__title display">
          Session Progress
        </h2>
      </div>

      <dl className="progress-ledger">
        <div className="progress-ledger__row">
          <dt className="progress-ledger__key">Learner turns</dt>
          <dd className="progress-ledger__val">
            <span className="progress-ledger__count mono">
              {usage.learnerTurnsUsed} / {limits.maxLearnerTurns} used
            </span>
            <span className="turn-ticks" aria-hidden="true">
              {Array.from({ length: limits.maxLearnerTurns }).map((_, index) => (
                <span
                  key={index}
                  className={`turn-tick ${
                    index < usage.learnerTurnsUsed ? 'is-used' : ''
                  }`}
                />
              ))}
            </span>
          </dd>
        </div>

        <div className="progress-ledger__row">
          <dt className="progress-ledger__key">Hints remaining</dt>
          <dd className="progress-ledger__val">
            <span className="mono">{hintsRemaining} / {limits.maxHints}</span>
            <span className="node-dots" aria-hidden="true">
              {Array.from({ length: limits.maxHints }).map((_, index) => (
                <span
                  key={index}
                  className={`node-dot ${index < hintsRemaining ? 'is-available' : ''}`}
                />
              ))}
            </span>
          </dd>
        </div>

        <div className="progress-ledger__row">
          <dt className="progress-ledger__key">Clarification</dt>
          <dd className="progress-ledger__val">
            <span className="mono">{clarificationsRemaining} / {limits.maxClarifications}</span>
            <span className="node-dots" aria-hidden="true">
              {Array.from({ length: limits.maxClarifications }).map((_, index) => (
                <span
                  key={index}
                  className={`node-dot ${
                    index < clarificationsRemaining ? 'is-available' : ''
                  }`}
                />
              ))}
            </span>
          </dd>
        </div>

        <div className="progress-ledger__row">
          <dt className="progress-ledger__key">Run status</dt>
          <dd className="progress-ledger__val">{RUN_STATUS_TEXT[runStatus]}</dd>
        </div>
      </dl>

      {isPreviewMode && (
        <p className="progress-panel__note">
          Local guided preview active. Backend API will enforce run limits in production.
        </p>
      )}
    </section>
  );
}
