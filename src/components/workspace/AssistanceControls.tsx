import { Eye, HelpCircle, Lightbulb } from 'lucide-react';
import type { RunStatus } from '../../types/tutoring';
import './AssistanceControls.css';

interface AssistanceControlsProps {
  hintsRemaining: number;
  clarificationsRemaining: number;
  runStatus: RunStatus;
  isBusy: boolean;
  onRequestHint: () => void;
  onRequestClarification: () => void;
  onShowSolution: () => void;
}

export function AssistanceControls({
  hintsRemaining,
  clarificationsRemaining,
  runStatus,
  isBusy,
  onRequestHint,
  onRequestClarification,
  onShowSolution,
}: AssistanceControlsProps) {
  const isActive = runStatus === 'active';
  const solutionShown = runStatus === 'ended_solution';

  return (
    <div className="assist-controls" role="group" aria-label="Learning assistance controls">
      <button
        type="button"
        className="assist-btn"
        onClick={onRequestHint}
        disabled={!isActive || hintsRemaining === 0 || isBusy}
      >
        <Lightbulb size={13} aria-hidden="true" />
        <span>Hint</span>
        <span className="assist-btn__count mono">{hintsRemaining}</span>
      </button>

      <button
        type="button"
        className="assist-btn"
        onClick={onRequestClarification}
        disabled={!isActive || clarificationsRemaining === 0 || isBusy}
      >
        <HelpCircle size={13} aria-hidden="true" />
        <span>Clarify</span>
        <span className="assist-btn__count mono">{clarificationsRemaining}</span>
      </button>

      <button
        type="button"
        className="assist-btn assist-btn--solution"
        onClick={onShowSolution}
        disabled={solutionShown || isBusy}
      >
        <Eye size={13} aria-hidden="true" />
        <span>Show Solution</span>
      </button>
    </div>
  );
}
