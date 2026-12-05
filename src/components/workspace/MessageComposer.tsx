import { useState, type FormEvent, type KeyboardEvent } from 'react';
import { CornerDownLeft, Eye, RotateCcw } from 'lucide-react';
import type { AssistanceLimits, AssistanceUsage, RunStatus } from '../../types/tutoring';
import { AssistanceControls } from './AssistanceControls';
import './MessageComposer.css';

interface MessageComposerProps {
  runStatus: RunStatus;
  limits: AssistanceLimits;
  usage: AssistanceUsage;
  isBusy: boolean;
  onSubmitTurn: (text: string) => Promise<boolean>;
  onRequestHint: () => void;
  onRequestClarification: () => void;
  onShowSolution: () => void;
  onNewRun: () => void;
}

export function MessageComposer({
  runStatus,
  limits,
  usage,
  isBusy,
  onSubmitTurn,
  onRequestHint,
  onRequestClarification,
  onShowSolution,
  onNewRun,
}: MessageComposerProps) {
  const [draft, setDraft] = useState('');

  const turnsRemaining = Math.max(0, limits.maxLearnerTurns - usage.learnerTurnsUsed);
  const hintsRemaining = Math.max(0, limits.maxHints - usage.hintsUsed);
  const clarificationsRemaining = Math.max(
    0,
    limits.maxClarifications - usage.clarificationsUsed
  );

  const submitCurrentDraft = async () => {
    const succeeded = await onSubmitTurn(draft);
    if (succeeded) {
      setDraft('');
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitCurrentDraft();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      void submitCurrentDraft();
    }
  };

  if (runStatus !== 'active') {
    return (
      <div className="composer-ended" role="region" aria-label="Run completed controls">
        <div className="composer-ended__info">
          <span className="composer-ended__badge">Run ended</span>
          <p className="composer-ended__text">
            {runStatus === 'ended_solution'
              ? 'The full solution has been revealed. Further turns are disabled for this run.'
              : 'You have used all 3 guided turns for this run. View the full solution or begin a fresh run.'}
          </p>
        </div>

        <div className="composer-ended__actions">
          {runStatus === 'ended_turn_limit' && (
            <button
              type="button"
              className="composer-ended__solution-btn"
              onClick={onShowSolution}
              disabled={isBusy}
            >
              <Eye size={14} aria-hidden="true" />
              <span>Show Solution</span>
            </button>
          )}
          <button
            type="button"
            className="composer-ended__reset-btn"
            onClick={onNewRun}
            disabled={isBusy}
          >
            <RotateCcw size={14} aria-hidden="true" />
            <span>Start New Run</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="composer" onSubmit={handleSubmit}>
      <div className="composer__top">
        <label htmlFor="learner-response-input" className="composer__label">
          Your reasoning
        </label>
        <span className="composer__turns mono">
          {turnsRemaining} {turnsRemaining === 1 ? 'turn' : 'turns'} remaining
        </span>
      </div>

      <textarea
        id="learner-response-input"
        className="composer__textarea"
        rows={3}
        placeholder="Explain your reasoning in your own words… (Enter to send, Shift+Enter for new line)"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={handleKeyDown}
        disabled={isBusy}
      />

      <div className="composer__footer">
        <AssistanceControls
          hintsRemaining={hintsRemaining}
          clarificationsRemaining={clarificationsRemaining}
          runStatus={runStatus}
          isBusy={isBusy}
          onRequestHint={onRequestHint}
          onRequestClarification={onRequestClarification}
          onShowSolution={onShowSolution}
        />

        <button
          type="submit"
          className="composer__send-btn"
          disabled={isBusy}
        >
          <span>Send Response</span>
          <CornerDownLeft size={14} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
