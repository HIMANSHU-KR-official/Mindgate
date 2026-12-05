import { RotateCcw } from 'lucide-react';
import type { TutoringSolution } from '../../types/tutoring';
import './SolutionView.css';

interface SolutionViewProps {
  topicTitle?: string;
  solution: TutoringSolution;
  onNewRun: () => void;
  isBusy: boolean;
}

export function SolutionView({
  topicTitle = 'Binary Search',
  solution,
  onNewRun,
  isBusy,
}: SolutionViewProps) {
  return (
    <section className="solution-plate" aria-labelledby="solution-heading">
      <div className="solution-plate__header">
        <div>
          <span className="solution-plate__kicker">
            Solution specimen · Run ended
          </span>
          <h2 id="solution-heading" className="solution-plate__title display">
            {topicTitle} — Step-by-Step Reasoning
          </h2>
        </div>
        <span className="solution-plate__complexity mono">
          {solution.complexitySummary}
        </span>
      </div>

      <div className="solution-plate__body">
        <div className="solution-callout">
          <span className="solution-callout__label">Core insight</span>
          <p className="solution-callout__text">{solution.coreInsight}</p>
        </div>

        <div className="solution-block">
          <h3 className="solution-block__title">Step-by-step derivation</h3>
          <ol className="solution-steps">
            {solution.steps.map((item) => (
              <li key={item.step} className="solution-step">
                <span className="solution-step__num mono">{item.step}</span>
                <div>
                  <h4 className="solution-step__title">{item.title}</h4>
                  <p className="solution-step__desc">{item.explanation}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <div className="solution-block">
          <h3 className="solution-block__title">Reference implementation</h3>
          <pre className="solution-code mono">
            <code>{solution.code}</code>
          </pre>
        </div>

        <div className="solution-block">
          <h3 className="solution-block__title">Why this works</h3>
          <p className="solution-prose">{solution.whyItWorks}</p>
        </div>

        <div className="solution-block">
          <h3 className="solution-block__title">Boundary cases to verify</h3>
          <ul className="solution-edges">
            {solution.edgeCases.map((edge) => (
              <li key={edge} className="solution-edge">
                <span className="solution-edge__dot" aria-hidden="true" />
                <span>{edge}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <footer className="solution-plate__footer">
        <span className="solution-plate__status">
          Current run locked · Start a new run to practice independently
        </span>
        <button
          type="button"
          className="solution-plate__reset"
          onClick={onNewRun}
          disabled={isBusy}
        >
          <RotateCcw size={13} aria-hidden="true" />
          <span>New Run</span>
        </button>
      </footer>
    </section>
  );
}
