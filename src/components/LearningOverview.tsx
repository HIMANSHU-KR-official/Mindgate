import type { LearningOverviewData } from '../data/dashboardData';
import './LearningOverview.css';

interface LearningOverviewProps {
  overview: LearningOverviewData;
}

export function LearningOverview({ overview }: LearningOverviewProps) {
  return (
    <section className="overview-section" aria-labelledby="overview-heading">
      <div className="section-head">
        <div>
          <span className="section-index">01 · Session readiness</span>
          <h2 id="overview-heading" className="section-heading display">
            Learning Overview
          </h2>
        </div>
        <span className="status-indicator" aria-label={`Session status: ${overview.sessionStatus}`}>
          <span className="status-indicator__dot" aria-hidden="true" />
          <span>{overview.sessionStatus}</span>
        </span>
      </div>

      <dl className="ledger-table">
        <div className="ledger-row">
          <dt className="ledger-key">Current topic</dt>
          <dd className="ledger-val">
            {overview.currentTopic} <span className="ledger-muted">· {overview.category}</span>
          </dd>
        </div>
        <div className="ledger-row">
          <dt className="ledger-key">Session status</dt>
          <dd className="ledger-val">{overview.statusLabel}</dd>
        </div>
        <div className="ledger-row">
          <dt className="ledger-key">Instruction mode</dt>
          <dd className="ledger-val">{overview.instructionMode}</dd>
        </div>
        <div className="ledger-row">
          <dt className="ledger-key">Prerequisites</dt>
          <dd className="ledger-val">{overview.prerequisites.join(' · ')}</dd>
        </div>
      </dl>

      <div className="checkpoints">
        <div className="checkpoints__header">
          <h3 className="checkpoints__title">Guided checkpoints</h3>
          <span className="checkpoints__count mono">0 / {overview.checkpoints.length} explored</span>
        </div>

        <ol className="checkpoint-path">
          {overview.checkpoints.map((cp, index) => {
            const isLast = index === overview.checkpoints.length - 1;
            return (
              <li key={cp.id} className="checkpoint-node">
                <div className="checkpoint-node__rail" aria-hidden="true">
                  <span className="checkpoint-node__marker mono">{cp.step}</span>
                  {!isLast && <span className="checkpoint-node__line" />}
                </div>
                <div className="checkpoint-node__body">
                  <div className="checkpoint-node__top">
                    <span className="checkpoint-node__title">{cp.title}</span>
                    <span className="checkpoint-node__status">{cp.status}</span>
                  </div>
                  <p className="checkpoint-node__summary">{cp.summary}</p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
