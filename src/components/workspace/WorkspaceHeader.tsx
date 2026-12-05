import { ArrowLeft, RotateCcw } from 'lucide-react';
import type { RunStatus } from '../../types/tutoring';
import { MindmateMark } from '../graphics/MindmateMotifs';
import './WorkspaceHeader.css';

interface WorkspaceHeaderProps {
  topic: string;
  runNumber: number;
  runStatus: RunStatus;
  isBusy: boolean;
  onReturnToDashboard: () => void;
  onNewRun: () => void;
}

const STATUS_LABELS: Record<RunStatus, string> = {
  active: 'Active run',
  ended_turn_limit: 'Run ended · Turn limit',
  ended_solution: 'Run ended · Solution shown',
};

export function WorkspaceHeader({
  topic,
  runNumber,
  runStatus,
  isBusy,
  onReturnToDashboard,
  onNewRun,
}: WorkspaceHeaderProps) {
  const isEnded = runStatus !== 'active';

  return (
    <header className="ws-header">
      <div className="ws-header__inner">
        <div className="ws-header__left">
          <button
            type="button"
            className="ws-back-btn"
            onClick={onReturnToDashboard}
            aria-label="Return to Learning Dashboard"
          >
            <span className="ws-brand-mark" aria-hidden="true">
              <MindmateMark size={16} />
            </span>
            <ArrowLeft size={14} aria-hidden="true" />
            <span>Dashboard</span>
          </button>

          <span className="ws-header__divider" aria-hidden="true" />

          <div className="ws-header__topic-wrap">
            <span className="ws-header__topic display">{topic}</span>
            <span className="ws-header__run mono">Run {String(runNumber).padStart(2, '0')}</span>
          </div>
        </div>

        <div className="ws-header__right">
          <span
            className={`ws-status ${isEnded ? 'ws-status--ended' : 'ws-status--active'}`}
            aria-live="polite"
          >
            <span className="ws-status__dot" aria-hidden="true" />
            <span>{STATUS_LABELS[runStatus]}</span>
          </span>

          <button
            type="button"
            className="ws-new-run-btn"
            onClick={onNewRun}
            disabled={isBusy}
          >
            <RotateCcw size={13} aria-hidden="true" />
            <span>New Run</span>
          </button>
        </div>
      </div>
    </header>
  );
}
