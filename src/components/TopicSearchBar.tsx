import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Search } from 'lucide-react';
import type { StudentProfile } from '../types/platform';
import './TopicSearchBar.css';

interface TopicSearchBarProps {
  profile: StudentProfile;
  isLoading: boolean;
  onStartTopic: (topic: string) => void;
}

const DEFAULT_SUGGESTIONS = [
  'Java Data Types',
  'Java Arrays',
  'Python Loops',
  'Binary Search',
  'Operating System Scheduling',
  'DBMS Normalization',
];

function getPersonalizedSuggestions(profile: StudentProfile): string[] {
  const ordered = new Set<string>();

  for (const interest of profile.interests) {
    const lower = interest.toLowerCase();
    if (lower.includes('java')) {
      ordered.add('Java Data Types');
      ordered.add('Java Arrays');
    } else if (lower.includes('python')) {
      ordered.add('Python Loops');
    } else if (lower.includes('algorithm') || lower.includes('data struct')) {
      ordered.add('Binary Search');
    } else if (lower.includes('operating')) {
      ordered.add('Operating System Scheduling');
    } else if (lower.includes('dbms') || lower.includes('database')) {
      ordered.add('DBMS Normalization');
    } else {
      ordered.add(interest);
    }
  }

  for (const fallback of DEFAULT_SUGGESTIONS) {
    ordered.add(fallback);
  }

  return Array.from(ordered).slice(0, 6);
}

export function TopicSearchBar({
  profile,
  isLoading,
  onStartTopic,
}: TopicSearchBarProps) {
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const suggestions = getPersonalizedSuggestions(profile);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setError('Enter any topic you want to research and practice.');
      return;
    }
    setError(null);
    onStartTopic(trimmed);
  };

  return (
    <section className="topic-search" aria-labelledby="topic-search-heading">
      <div className="topic-search__head">
        <div>
          <span className="topic-search__kicker">Explore any subject</span>
          <h2 id="topic-search-heading" className="topic-search__title display">
            Start a topic study session
          </h2>
        </div>
        <span className="topic-search__level mono">
          Level: {profile.preferredLevel}
        </span>
      </div>

      <form className="topic-search__form" onSubmit={handleSubmit} noValidate>
        <div className="topic-search__input-wrap">
          <Search size={16} className="topic-search__icon" aria-hidden="true" />
          <input
            id="topic-search-input"
            type="text"
            className="topic-search__input"
            placeholder="Type any topic — e.g., Java Data Types, Python Loops, DBMS Normalization…"
            aria-label="Search any topic to learn"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              if (error) setError(null);
            }}
            disabled={isLoading}
          />
        </div>
        <button
          type="submit"
          className="topic-search__submit"
          disabled={isLoading}
        >
          <span>{isLoading ? 'Preparing…' : 'Start Learning'}</span>
          <ArrowRight size={15} aria-hidden="true" />
        </button>
      </form>

      {error && (
        <div className="topic-search__error" role="alert">
          <AlertCircle size={14} aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <div className="topic-search__suggestions">
        <span className="topic-search__sug-label">
          Suggested for your {profile.educationCategory.toLowerCase()} profile:
        </span>
        <div className="topic-search__chips">
          {suggestions.map((topic) => (
            <button
              key={topic}
              type="button"
              className="topic-chip"
              onClick={() => {
                setError(null);
                onStartTopic(topic);
              }}
              disabled={isLoading}
            >
              {topic}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
