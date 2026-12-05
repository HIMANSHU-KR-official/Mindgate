import { ArrowUpRight, BookmarkCheck, CheckCircle2 } from 'lucide-react';
import type { TopicSession } from '../types/platform';
import './LearningSessionsBand.css';

interface LearningSessionsBandProps {
  sessions: TopicSession[];
  onOpenSession: (session: TopicSession) => void;
}

function getStageLabel(session: TopicSession): string {
  if (session.quizAttempt?.results) {
    return `Quiz submitted · ${session.quizAttempt.results.correctCount}/${session.quizAttempt.results.totalQuestions}`;
  }
  if (session.quizAttempt && !session.quizAttempt.submittedAt) {
    return 'Quiz in progress';
  }
  if (session.questionBank) {
    return `Question bank ready (${session.questionBank.totalQuestions})`;
  }
  if (session.notesCompleted) {
    return 'Notes completed';
  }
  return 'Study notes ready';
}

export function LearningSessionsBand({
  sessions,
  onOpenSession,
}: LearningSessionsBandProps) {
  return (
    <section className="sessions-band" aria-labelledby="sessions-heading">
      <div className="sessions-band__head">
        <div>
          <span className="section-index">03 · Active workspace history</span>
          <h2 id="sessions-heading" className="section-heading display">
            Ongoing Sessions &amp; Recent Topics
          </h2>
        </div>
        <span className="sessions-band__count mono">
          {sessions.length} {sessions.length === 1 ? 'session' : 'sessions'}
        </span>
      </div>

      {sessions.length === 0 ? (
        <div className="sessions-empty">
          <p className="sessions-empty__title">No topic sessions started yet.</p>
          <p className="sessions-empty__copy">
            Search any topic above or click a suggested topic to generate study notes and start practicing.
          </p>
        </div>
      ) : (
        <ul className="sessions-list">
          {sessions.map((session) => (
            <li key={session.sessionId} className="session-item">
              <button
                type="button"
                className="session-row"
                onClick={() => onOpenSession(session)}
              >
                <div className="session-row__main">
                  <div className="session-row__top">
                    <span className="session-row__title">{session.topicTitle}</span>
                    <span className="session-row__cat">{session.category}</span>
                  </div>
                  <div className="session-row__meta">
                    <span className="session-row__status">{getStageLabel(session)}</span>
                    {session.notesSaved && (
                      <span className="session-row__badge">
                        <BookmarkCheck size={12} aria-hidden="true" />
                        <span>Saved</span>
                      </span>
                    )}
                    {session.notesCompleted && (
                      <span className="session-row__badge session-row__badge--done">
                        <CheckCircle2 size={12} aria-hidden="true" />
                        <span>Completed</span>
                      </span>
                    )}
                  </div>
                </div>
                <span className="session-row__action">
                  <span>Resume</span>
                  <ArrowUpRight size={14} aria-hidden="true" />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
