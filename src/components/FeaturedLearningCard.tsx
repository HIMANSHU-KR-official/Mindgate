import { ArrowRight } from 'lucide-react';
import type { FeaturedTopic } from '../data/dashboardData';
import { BinarySearchStage } from './graphics/MindmateMotifs';
import './FeaturedLearningCard.css';

interface FeaturedLearningCardProps {
  topic: FeaturedTopic;
  onStartLearning: () => void;
}

export function FeaturedLearningCard({ topic, onStartLearning }: FeaturedLearningCardProps) {
  const arrayValues = topic.sampleArray.map((cell) => cell.value);

  return (
    <section className="featured-band" aria-labelledby="featured-topic-heading">
      <div className="featured-band__brief">
        <div className="featured-band__kicker">
          <span className="mono">Module 01</span>
          <span aria-hidden="true">·</span>
          <span>{topic.category}</span>
        </div>

        <h2 id="featured-topic-heading" className="featured-band__title display">
          {topic.title}
        </h2>

        <div className="featured-band__objective">
          <span className="featured-band__objective-label">Learning objective</span>
          <p className="featured-band__objective-text">{topic.learningObjective}</p>
        </div>

        <p className="featured-band__description">{topic.description}</p>

        <dl className="spec-ledger" aria-label="Module specifications">
          <div className="spec-ledger__row">
            <dt className="spec-ledger__key">Complexity</dt>
            <dd className="spec-ledger__val mono">{topic.complexity}</dd>
          </div>
          <div className="spec-ledger__row">
            <dt className="spec-ledger__key">Format</dt>
            <dd className="spec-ledger__val">{topic.instructionMode}</dd>
          </div>
          <div className="spec-ledger__row">
            <dt className="spec-ledger__key">Estimated window</dt>
            <dd className="spec-ledger__val">{topic.estimatedDuration}</dd>
          </div>
        </dl>

        <div className="featured-band__actions">
          <button type="button" className="btn-primary" onClick={onStartLearning}>
            <span>Start Learning</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <BinarySearchStage values={arrayValues} target={topic.sampleTarget} />
    </section>
  );
}
