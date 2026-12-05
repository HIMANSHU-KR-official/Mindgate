import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Circle,
  ExternalLink,
  MessageSquare,
} from 'lucide-react';
import type { TopicSession } from '../../types/platform';
import { MindmateMark } from '../graphics/MindmateMotifs';
import './StudyNotesScreen.css';

interface StudyNotesScreenProps {
  session: TopicSession;
  isBusy: boolean;
  onReturnToDashboard: () => void;
  onToggleSaveNotes: () => void;
  onToggleCompleteNotes: () => void;
  onStartPractice: () => void;
  onStartQuizFlow: () => void;
}

export function StudyNotesScreen({
  session,
  isBusy,
  onReturnToDashboard,
  onToggleSaveNotes,
  onToggleCompleteNotes,
  onStartPractice,
  onStartQuizFlow,
}: StudyNotesScreenProps) {
  const { notes, notesSaved, notesCompleted } = session;

  return (
    <div className="notes-shell">
      <header className="notes-header">
        <div className="notes-header__inner">
          <div className="notes-header__left">
            <button
              type="button"
              className="ws-back-btn"
              onClick={onReturnToDashboard}
            >
              <span className="ws-brand-mark" aria-hidden="true">
                <MindmateMark size={16} />
              </span>
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Dashboard</span>
            </button>

            <span className="ws-header__divider" aria-hidden="true" />
            <div className="notes-header__topic-meta">
              <span className="notes-header__topic display">{notes.topicTitle}</span>
              <span className="notes-header__cat">{notes.category}</span>
            </div>
          </div>

          <div className="notes-header__actions">
            <button
              type="button"
              className={`notes-action-btn ${notesSaved ? 'is-active' : ''}`}
              onClick={onToggleSaveNotes}
              aria-pressed={notesSaved}
            >
              {notesSaved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
              <span>{notesSaved ? 'Saved' : 'Save Notes'}</span>
            </button>

            <button
              type="button"
              className={`notes-action-btn ${notesCompleted ? 'is-done' : ''}`}
              onClick={onToggleCompleteNotes}
              aria-pressed={notesCompleted}
            >
              {notesCompleted ? <CheckCircle2 size={14} /> : <Circle size={14} />}
              <span>{notesCompleted ? 'Completed' : 'Mark as Completed'}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="notes-main">
        <div className="notes-container">
          <div className="notes-banner" role="note">
            <span className="notes-banner__badge">
              {notes.isCuratedReference ? 'Curated reference' : 'Study scaffold'}
            </span>
            <p className="notes-banner__text">{notes.researchNotice}</p>
          </div>

          <div className="notes-grid">
            <article className="notes-article">
              <section className="notes-hero">
                <span className="notes-kicker">Research &amp; Concise Study Notes</span>
                <h1 className="notes-title display">{notes.topicTitle}</h1>
                <p className="notes-intro">{notes.introduction}</p>

                <div className="notes-objectives">
                  <span className="notes-subhead">Learning objectives</span>
                  <ul className="notes-bullets">
                    {notes.learningObjectives.map((obj) => (
                      <li key={obj} className="notes-bullet-item">
                        <span className="notes-dot" aria-hidden="true" />
                        <span>{obj}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>

              <section className="notes-section" aria-labelledby="concepts-h">
                <h2 id="concepts-h" className="notes-h2 display">
                  Core concepts
                </h2>
                <div className="concepts-list">
                  {notes.coreConcepts.map((concept) => (
                    <div key={concept.title} className="concept-item">
                      <h3 className="concept-item__title">{concept.title}</h3>
                      <p className="concept-item__body">{concept.explanation}</p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="notes-section" aria-labelledby="definitions-h">
                <h2 id="definitions-h" className="notes-h2 display">
                  Important definitions &amp; key points
                </h2>
                <dl className="definitions-list">
                  {notes.definitions.map((item) => (
                    <div key={item.term} className="definition-row">
                      <dt className="definition-term">{item.term}</dt>
                      <dd className="definition-desc">{item.definition}</dd>
                    </div>
                  ))}
                </dl>
                <ul className="notes-bullets notes-bullets--spaced">
                  {notes.keyPoints.map((pt) => (
                    <li key={pt} className="notes-bullet-item">
                      <span className="notes-dot" aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="notes-section" aria-labelledby="examples-h">
                <h2 id="examples-h" className="notes-h2 display">
                  Practical examples
                </h2>
                <div className="examples-list">
                  {notes.practicalExamples.map((ex) => (
                    <div key={ex.title} className="example-block">
                      <h3 className="example-block__title">{ex.title}</h3>
                      <p className="example-block__desc">{ex.description}</p>
                      {ex.code && (
                        <pre className="example-code mono">
                          <code>{ex.code}</code>
                        </pre>
                      )}
                    </div>
                  ))}
                </div>
              </section>

              {notes.comparisonTable && (
                <section className="notes-section" aria-labelledby="table-h">
                  <h2 id="table-h" className="notes-h2 display">
                    {notes.comparisonTable.caption}
                  </h2>
                  <div className="table-scroll">
                    <table className="notes-table">
                      <thead>
                        <tr>
                          {notes.comparisonTable.headers.map((header) => (
                            <th key={header} scope="col">
                              {header}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {notes.comparisonTable.rows.map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className={cIdx === 0 ? 'mono' : ''}>
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              <section className="notes-section" aria-labelledby="mistakes-h">
                <h2 id="mistakes-h" className="notes-h2 display">
                  Common mistakes &amp; misconceptions
                </h2>
                <ul className="notes-bullets">
                  {notes.commonMistakes.map((mistake) => (
                    <li key={mistake} className="notes-bullet-item">
                      <span className="notes-dot notes-dot--warn" aria-hidden="true" />
                      <span>{mistake}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </article>

            <aside className="notes-rail" aria-label="Revision summary, actions, and sources">
              <div className="notes-rail__card">
                <span className="notes-subhead">Next steps</span>
                <h2 className="notes-rail__title display">Test &amp; practice</h2>
                <p className="notes-rail__copy">
                  Apply what you reviewed with a 20–22 question assessment or explore concepts in the Socratic AI Tutor.
                </p>

                <div className="notes-rail__buttons">
                  <button
                    type="button"
                    className="notes-cta-primary"
                    onClick={onStartQuizFlow}
                    disabled={isBusy}
                  >
                    <span>{isBusy ? 'Preparing questions…' : 'Start Quiz'}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className="notes-cta-secondary"
                    onClick={onStartPractice}
                    disabled={isBusy}
                  >
                    <MessageSquare size={14} aria-hidden="true" />
                    <span>Start Practice (AI Tutor)</span>
                  </button>
                </div>
              </div>

              <div className="notes-rail__section">
                <h3 className="notes-rail__h3">Quick revision summary</h3>
                <ul className="notes-bullets">
                  {notes.quickRevisionSummary.map((item) => (
                    <li key={item} className="notes-bullet-item">
                      <span className="notes-dot" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="notes-rail__section">
                <h3 className="notes-rail__h3">Sources &amp; citations</h3>
                {notes.sources.length === 0 ? (
                  <p className="notes-sources-empty">
                    No external citations were invented for this custom topic. Connect a live research backend to fetch official documentation links.
                  </p>
                ) : (
                  <ul className="sources-list">
                    {notes.sources.map((src) => (
                      <li key={src.url} className="source-item">
                        <a
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="source-link"
                        >
                          <span className="source-link__title">{src.title}</span>
                          <ExternalLink size={13} aria-hidden="true" />
                        </a>
                        <span className="source-meta">
                          {src.publisher} · {src.priority}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}
