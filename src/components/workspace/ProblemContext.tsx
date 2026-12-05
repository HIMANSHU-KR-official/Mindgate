import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { TutoringProblem, VisualLearningContext } from '../../types/tutoring';
import { WorkspaceSliceStrip } from '../graphics/MindmateMotifs';
import './ProblemContext.css';

interface ProblemContextProps {
  problem: TutoringProblem;
  visualContext?: VisualLearningContext;
}

export function ProblemContext({ problem, visualContext }: ProblemContextProps) {
  const [detailsOpen, setDetailsOpen] = useState(true);

  return (
    <section className="problem-ctx" aria-labelledby="problem-ctx-heading">
      <div className="problem-ctx__head">
        <div>
          <span className="problem-ctx__kicker">
            01 · {problem.category}
          </span>
          <h1 id="problem-ctx-heading" className="problem-ctx__title display">
            {problem.topic}
          </h1>
        </div>

        <button
          type="button"
          className="problem-ctx__toggle"
          aria-expanded={detailsOpen}
          aria-controls="problem-ctx-body"
          onClick={() => setDetailsOpen((prev) => !prev)}
        >
          <span>{detailsOpen ? 'Hide' : 'Details'}</span>
          <ChevronDown
            size={13}
            className={detailsOpen ? 'is-rotated' : ''}
            aria-hidden="true"
          />
        </button>
      </div>

      <div className="problem-ctx__objective">
        <span className="problem-ctx__obj-label">Learning objective</span>
        <p className="problem-ctx__obj-text">{problem.learningObjective}</p>
      </div>

      <div
        id="problem-ctx-body"
        className={`problem-ctx__body ${detailsOpen ? 'is-open' : 'is-collapsed'}`}
      >
        <p className="problem-ctx__statement">{problem.problemStatement}</p>

        {visualContext ? (
          <WorkspaceSliceStrip context={visualContext} />
        ) : problem.sampleArray && problem.sampleTarget !== undefined ? (
          <div className="problem-ctx__specimen">
            <span className="problem-ctx__spec-label">Reference input</span>
            <code className="problem-ctx__spec-code mono">
              A = [{problem.sampleArray.join(', ')}] · target = {problem.sampleTarget}
            </code>
          </div>
        ) : null}

        <div className="problem-ctx__block">
          <h2 className="problem-ctx__subhead">What to understand</h2>
          <ul className="problem-ctx__goals">
            {problem.understandingGoals.map((goal) => (
              <li key={goal} className="problem-ctx__goal-item">
                <span className="problem-ctx__bullet" aria-hidden="true" />
                <span>{goal}</span>
              </li>
            ))}
          </ul>
        </div>

        <dl className="problem-ctx__meta">
          <div className="problem-ctx__meta-row">
            <dt className="problem-ctx__meta-key">Constraints</dt>
            <dd className="problem-ctx__meta-val">{problem.constraints.join(' · ')}</dd>
          </div>
          <div className="problem-ctx__meta-row">
            <dt className="problem-ctx__meta-key">Prerequisites</dt>
            <dd className="problem-ctx__meta-val">{problem.prerequisites.join(' · ')}</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
