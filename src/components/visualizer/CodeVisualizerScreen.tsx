import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Code2,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Send,
  SkipBack,
  SkipForward,
  Terminal,
} from 'lucide-react';
import {
  answerStepFollowUp,
  buildContextualFollowUpQuestions,
  LANGUAGE_PRESETS,
  traceCode,
} from '../../services/codeVisualizerService';
import type { EvaluatedQuestionResult } from '../../types/platform';
import type {
  SupportedLanguage,
  VisualizerLaunchContext,
} from '../../types/visualizer';
import { MindmateMark } from '../graphics/MindmateMotifs';
import './CodeVisualizerScreen.css';

interface CodeVisualizerScreenProps {
  launchContext: VisualizerLaunchContext;
  onBack: () => void;
  onAskTutor?: (question: EvaluatedQuestionResult) => void;
  onRetrySimilar?: () => void;
}

const SPEED_MS: Record<'0.5x' | '1x' | '2x', number> = {
  '0.5x': 1500,
  '1x': 900,
  '2x': 450,
};

export function CodeVisualizerScreen({
  launchContext,
  onBack,
  onAskTutor,
  onRetrySimilar,
}: CodeVisualizerScreenProps) {
  const [language, setLanguage] = useState<SupportedLanguage>(launchContext.language);
  const [code, setCode] = useState(launchContext.code);
  const [isEditing, setIsEditing] = useState(false);
  const [draftCode, setDraftCode] = useState(launchContext.code);
  const [currentStepIdx, setCurrentStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState<'0.5x' | '1x' | '2x'>('1x');
  const [followUpInput, setFollowUpInput] = useState('');
  const [followUpLog, setFollowUpLog] = useState<
    Array<{ id: string; q: string; a: string }>
  >([]);

  const trace = useMemo(() => traceCode(language, code), [language, code]);
  const totalSteps = trace.steps.length;
  const safeStepIdx = totalSteps > 0 ? Math.min(currentStepIdx, totalSteps - 1) : 0;
  const currentStep = trace.steps[safeStepIdx];
  const isActivelyPlaying = isPlaying && safeStepIdx < totalSteps - 1;

  const executedLines = useMemo(() => {
    const set = new Set<number>();
    for (let i = 0; i < safeStepIdx; i++) {
      set.add(trace.steps[i].lineNumber);
    }
    return set;
  }, [safeStepIdx, trace.steps]);

  const contextualQuestions = useMemo(
    () => buildContextualFollowUpQuestions(currentStep, trace.languageNote),
    [currentStep, trace.languageNote]
  );

  useEffect(() => {
    if (!isPlaying || totalSteps <= 1) return;

    const timer = window.setInterval(() => {
      setCurrentStepIdx((prev) => {
        if (prev >= totalSteps - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, SPEED_MS[speed]);

    return () => {
      window.clearInterval(timer);
    };
  }, [isPlaying, speed, totalSteps]);

  const handleLanguageChange = (nextLang: SupportedLanguage) => {
    setIsPlaying(false);
    setLanguage(nextLang);
    const presetCode = LANGUAGE_PRESETS[nextLang].code;
    setCode(presetCode);
    setDraftCode(presetCode);
    setIsEditing(false);
    setCurrentStepIdx(0);
    setFollowUpLog([]);
  };

  const handleApplyEditedCode = () => {
    setIsPlaying(false);
    setCode(draftCode);
    setIsEditing(false);
    setCurrentStepIdx(0);
    setFollowUpLog([]);
  };

  const handleAskFollowUp = (questionText: string) => {
    if (!currentStep || !questionText.trim()) return;
    const answer = answerStepFollowUp(
      currentStep,
      trace.languageNote,
      questionText.trim()
    );
    setFollowUpLog((prev) => [
      ...prev,
      {
        id: `qa-${Date.now()}-${prev.length}`,
        q: questionText.trim(),
        a: answer,
      },
    ]);
    setFollowUpInput('');
  };

  const handleFollowUpSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    handleAskFollowUp(followUpInput);
  };

  const showCallStack =
    trace.steps.some((s) => s.callStack.length > 1) ||
    trace.language === 'java' ||
    trace.mode === 'Method Call Visualizer' ||
    trace.mode === 'Recursion Tree';

  const showArrays = Boolean(currentStep && currentStep.arrays.length > 0);
  const showHeap = Boolean(currentStep && currentStep.heapObjects.length > 0);
  const showRecursion = Boolean(
    currentStep && currentStep.recursionNodes.length > 1
  );

  return (
    <div className="viz-shell">
      <header className="viz-header">
        <div className="viz-header__inner">
          <div className="viz-header__left">
            <button type="button" className="ws-back-btn" onClick={onBack}>
              <span className="ws-brand-mark" aria-hidden="true">
                <MindmateMark size={16} />
              </span>
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{launchContext.questionContext ? 'Results' : 'Dashboard'}</span>
            </button>

            <span className="ws-header__divider" aria-hidden="true" />
            <div className="viz-header__titles">
              <span className="viz-header__brand display">MINDMATE Code Visualizer</span>
              <span className="viz-header__sub">See how code thinks · {launchContext.title}</span>
            </div>
          </div>

          <div className="viz-header__right">
            <span className="viz-mode-badge">{trace.mode}</span>

            {launchContext.questionContext && onAskTutor && (
              <button
                type="button"
                className="viz-tutor-btn"
                onClick={() => onAskTutor(launchContext.questionContext!)}
              >
                <MessageSquare size={13} aria-hidden="true" />
                <span>Ask AI Tutor</span>
              </button>
            )}

            {onRetrySimilar && (
              <button
                type="button"
                className="viz-retry-btn"
                onClick={onRetrySimilar}
              >
                <RotateCcw size={13} aria-hidden="true" />
                <span>Retry Similar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="viz-main">
        <div className="viz-container">
          {launchContext.questionContext && (
            <section className="viz-q-context" aria-label="Related quiz question">
              <div className="viz-q-context__head">
                <span className="viz-q-tag">
                  Post-submission review · Q{launchContext.questionContext.questionNumber} ({launchContext.questionContext.difficulty})
                </span>
                <span className="viz-q-concept">
                  Concept: {launchContext.questionContext.conceptTag}
                </span>
              </div>
              <p className="viz-q-prompt">{launchContext.questionContext.prompt}</p>
            </section>
          )}

          <div className="viz-toolbar">
            <div className="viz-lang-tabs" role="tablist" aria-label="Programming language">
              {(Object.keys(LANGUAGE_PRESETS) as SupportedLanguage[]).map((langKey) => (
                <button
                  key={langKey}
                  type="button"
                  role="tab"
                  aria-selected={language === langKey}
                  className={`viz-lang-tab ${language === langKey ? 'is-active' : ''}`}
                  onClick={() => handleLanguageChange(langKey)}
                >
                  {LANGUAGE_PRESETS[langKey].label}
                </button>
              ))}
            </div>

            <div className="viz-runtime-chip">
              <span className="viz-runtime-chip__lang">{trace.languageNote.displayName} model:</span>
              <span>{trace.languageNote.runtimeModel}</span>
            </div>
          </div>

          <div className="viz-grid">
            {/* LEFT: CODE PANEL + LANGUAGE SEMANTIC NOTE */}
            <section className="viz-code-col" aria-label="Source code panel">
              <div className="viz-code-card">
                <div className="viz-code-card__head">
                  <div className="viz-code-card__title">
                    <Code2 size={15} aria-hidden="true" />
                    <span>Execution Source</span>
                  </div>

                  <button
                    type="button"
                    className="viz-edit-toggle"
                    onClick={() => {
                      if (isEditing) {
                        setDraftCode(code);
                        setIsEditing(false);
                      } else {
                        setIsPlaying(false);
                        setDraftCode(code);
                        setIsEditing(true);
                      }
                    }}
                  >
                    {isEditing ? 'Cancel Edit' : 'Edit & Trace'}
                  </button>
                </div>

                {isEditing ? (
                  <div className="viz-editor-wrap">
                    <textarea
                      className="viz-code-textarea mono"
                      aria-label="Edit code to trace"
                      rows={14}
                      value={draftCode}
                      onChange={(event) => setDraftCode(event.target.value)}
                    />
                    <div className="viz-editor-actions">
                      <span className="viz-editor-hint">
                        Runs inside MINDMATE’s safe bounded interpreter (max 160 steps).
                      </span>
                      <button
                        type="button"
                        className="viz-apply-btn"
                        onClick={handleApplyEditedCode}
                      >
                        Run Safe Trace
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="viz-code-lines" role="region" aria-label="Code lines with execution highlights">
                    {trace.sourceLines.map((lineText, idx) => {
                      const lineNum = idx + 1;
                      const isCurrent = currentStep?.lineNumber === lineNum;
                      const isExecuted = !isCurrent && executedLines.has(lineNum);
                      const firstStepOnLine = trace.steps.findIndex(
                        (s) => s.lineNumber === lineNum
                      );

                      return (
                        <button
                          key={lineNum}
                          type="button"
                          disabled={firstStepOnLine === -1}
                          onClick={() => {
                            if (firstStepOnLine !== -1) {
                              setIsPlaying(false);
                              setCurrentStepIdx(firstStepOnLine);
                            }
                          }}
                          className={`code-line mono ${
                            isCurrent
                              ? 'is-current'
                              : isExecuted
                                ? 'is-executed'
                                : 'is-upcoming'
                          }`}
                        >
                          <span className="code-line__marker" aria-hidden="true">
                            {isCurrent ? '▶' : isExecuted ? '·' : ''}
                          </span>
                          <span className="code-line__num">{lineNum}</span>
                          <span className="code-line__text">{lineText || ' '}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="viz-code-legend">
                  <span className="legend-item">
                    <span className="legend-dot legend-dot--current" />
                    Current line
                  </span>
                  <span className="legend-item">
                    <span className="legend-dot legend-dot--executed" />
                    Executed
                  </span>
                  <span className="legend-item">
                    <span className="legend-dot legend-dot--upcoming" />
                    Upcoming
                  </span>
                </div>
              </div>

              <div className="viz-semantic-note">
                <span className="viz-semantic-note__title">
                  {trace.languageNote.displayName} execution semantics
                </span>
                <p className="viz-semantic-note__body">
                  {trace.languageNote.keySemantic}
                </p>
              </div>
            </section>

            {/* RIGHT: CONTROLS, EXPLANATION & STATE PANELS */}
            <section className="viz-state-col" aria-label="Execution state and inspection">
              {trace.status === 'unsupported' ? (
                <div className="viz-unsupported" role="alert">
                  <div className="viz-unsupported__head">
                    <AlertCircle size={18} aria-hidden="true" />
                    <h2 className="display">Cannot trace this snippet reliably</h2>
                  </div>
                  <p className="viz-unsupported__reason">{trace.unsupportedReason}</p>
                  {trace.supportedConstructs && (
                    <div className="viz-unsupported__list-wrap">
                      <span className="viz-unsupported__sub">
                        Reliably supported constructs in the safe trace sandbox:
                      </span>
                      <ul className="viz-unsupported__list">
                        {trace.supportedConstructs.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : currentStep ? (
                <>
                  {/* F. Execution Controls */}
                  <div className="viz-controls-card">
                    <div className="viz-controls-top">
                      <div className="viz-btn-group">
                        <button
                          type="button"
                          className="viz-ctrl-btn"
                          onClick={() => {
                            setIsPlaying(false);
                            setCurrentStepIdx((prev) => Math.max(0, prev - 1));
                          }}
                          disabled={safeStepIdx === 0}
                          aria-label="Previous step"
                        >
                          <SkipBack size={14} aria-hidden="true" />
                          <span>Prev</span>
                        </button>

                        <button
                          type="button"
                          className="viz-ctrl-btn viz-ctrl-btn--play"
                          onClick={() => {
                            if (safeStepIdx >= totalSteps - 1) {
                              setCurrentStepIdx(0);
                              setIsPlaying(true);
                            } else {
                              setIsPlaying((prev) => !prev);
                            }
                          }}
                        >
                          {isActivelyPlaying ? <Pause size={14} /> : <Play size={14} />}
                          <span>{isActivelyPlaying ? 'Pause' : 'Play'}</span>
                        </button>

                        <button
                          type="button"
                          className="viz-ctrl-btn"
                          onClick={() => {
                            setIsPlaying(false);
                            setCurrentStepIdx((prev) =>
                              Math.min(totalSteps - 1, prev + 1)
                            );
                          }}
                          disabled={safeStepIdx >= totalSteps - 1}
                          aria-label="Next step"
                        >
                          <span>Next</span>
                          <SkipForward size={14} aria-hidden="true" />
                        </button>

                        <button
                          type="button"
                          className="viz-ctrl-btn"
                          onClick={() => {
                            setIsPlaying(false);
                            setCurrentStepIdx(0);
                          }}
                          aria-label="Restart trace"
                        >
                          <RotateCcw size={14} aria-hidden="true" />
                          <span>Restart</span>
                        </button>
                      </div>

                      <div className="viz-speed-group" role="group" aria-label="Playback speed">
                        {(['0.5x', '1x', '2x'] as const).map((sp) => (
                          <button
                            key={sp}
                            type="button"
                            className={`viz-speed-btn mono ${speed === sp ? 'is-active' : ''}`}
                            onClick={() => setSpeed(sp)}
                          >
                            {sp}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="viz-progress-row">
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, totalSteps - 1)}
                        value={safeStepIdx}
                        aria-label="Execution step slider"
                        className="viz-scrubber"
                        onChange={(event) => {
                          setIsPlaying(false);
                          setCurrentStepIdx(Number(event.target.value));
                        }}
                      />
                      <span className="viz-step-counter mono">
                        Step {currentStep.stepNumber} / {totalSteps} · Line {currentStep.lineNumber}
                      </span>
                    </div>

                    {trace.truncatedByStepLimit && (
                      <p className="viz-limit-note">
                        Trace stopped safely at 160 execution steps to guard against infinite loops.
                      </p>
                    )}
                  </div>

                  {/* B & 4. Guided Step Explanation + Contextual Follow-Ups */}
                  <section className="viz-explain-card" aria-live="polite">
                    <div className="viz-explain-card__head">
                      <span className="viz-phase-badge">{currentStep.phase}</span>
                      <span className="viz-line-pill mono">Line {currentStep.lineNumber}</span>
                    </div>
                    <p className="viz-explain-text">{currentStep.explanation}</p>

                    {currentStep.outputLines.length > 0 && (
                      <div className="viz-console">
                        <span className="viz-console__label mono">
                          <Terminal size={12} aria-hidden="true" />
                          Output
                        </span>
                        <pre className="viz-console__pre mono">
                          {currentStep.outputLines.join('\n')}
                        </pre>
                      </div>
                    )}

                    <div className="viz-followup">
                      <span className="viz-followup__label">
                        Ask about this step (Teach, Don&apos;t Tell)
                      </span>
                      <div className="viz-followup__chips">
                        {contextualQuestions.map((q) => (
                          <button
                            key={q}
                            type="button"
                            className="viz-q-chip"
                            onClick={() => handleAskFollowUp(q)}
                          >
                            {q}
                          </button>
                        ))}
                      </div>

                      <form className="viz-followup__form" onSubmit={handleFollowUpSubmit}>
                        <input
                          type="text"
                          className="viz-followup__input"
                          placeholder="Ask why a line ran, where a value came from, or what changes…"
                          aria-label="Ask a follow-up question about the current execution step"
                          value={followUpInput}
                          onChange={(event) => setFollowUpInput(event.target.value)}
                        />
                        <button type="submit" className="viz-followup__send" aria-label="Ask">
                          <Send size={13} aria-hidden="true" />
                        </button>
                      </form>

                      {followUpLog.length > 0 && (
                        <div className="viz-qa-log">
                          {followUpLog.slice(-2).map((entry) => (
                            <div key={entry.id} className="viz-qa-item">
                              <p className="viz-qa-item__q">{entry.q}</p>
                              <p className="viz-qa-item__a">{entry.a}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </section>

                  {/* C & D. Variable Inspector + Call Stack */}
                  <div className={`viz-inspect-grid ${showCallStack ? '' : 'is-single'}`}>
                    <section className="viz-panel" aria-label="Variable inspector">
                      <h2 className="viz-panel__title display">Variable Inspector</h2>
                      {currentStep.variables.length === 0 ? (
                        <p className="viz-panel__empty">No variables in current scope yet.</p>
                      ) : (
                        <ul className="var-list">
                          {currentStep.variables.map((v) => (
                            <li
                              key={v.name}
                              className={`var-row ${v.changed ? 'is-changed' : ''}`}
                            >
                              <div className="var-row__left">
                                <span className="var-row__name mono">{v.name}</span>
                                <span className="var-row__type mono">{v.typeLabel}</span>
                              </div>
                              <span className="var-row__val mono">{v.value}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </section>

                    {showCallStack && (
                      <section className="viz-panel" aria-label="Call stack visualization">
                        <h2 className="viz-panel__title display">Call Stack</h2>
                        <div className="stack-frames">
                          {[...currentStep.callStack].reverse().map((frame, idx) => (
                            <div
                              key={frame.id}
                              className={`stack-frame ${idx === 0 ? 'is-top' : ''}`}
                            >
                              <div className="stack-frame__head">
                                <span className="stack-frame__name mono">
                                  {frame.name}()
                                </span>
                                <span className="stack-frame__kind">{frame.kind}</span>
                              </div>
                              {frame.params.length > 0 && (
                                <p className="stack-frame__params mono">
                                  args:{' '}
                                  {frame.params
                                    .map((p) => `${p.name}=${p.value}`)
                                    .join(', ')}
                                </p>
                              )}
                              {frame.returnValue !== undefined && (
                                <p className="stack-frame__ret mono">
                                  returns → {frame.returnValue}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>

                  {/* E. Conditional Memory, Arrays, Loop & Recursion Panels */}
                  {(showArrays || showHeap || showRecursion || currentStep.loopState) && (
                    <section className="viz-panel" aria-label="Memory and execution structures">
                      <h2 className="viz-panel__title display">
                        Memory &amp; Execution State
                      </h2>

                      {currentStep.loopState && (
                        <div className="loop-state-box">
                          <span className="mono">
                            Iteration #{currentStep.loopState.iteration}
                          </span>
                          <span className="mono">
                            ({currentStep.loopState.condition}) →{' '}
                            <strong>{String(currentStep.loopState.conditionResult)}</strong>
                          </span>
                        </div>
                      )}

                      {showArrays &&
                        currentStep.arrays.map((arr) => (
                          <div key={arr.id} className="viz-array-block">
                            <div className="viz-array-head">
                              <span className="mono">
                                {arr.name} ({arr.id})
                              </span>
                              <span className="viz-array-type mono">
                                {arr.elementType}[]
                              </span>
                            </div>
                            <div className="viz-array-cells">
                              {arr.values.map((val, idx) => {
                                const tags = arr.pointers.filter((p) => p.index === idx);
                                const isMid = tags.some((t) => t.tone === 'primary');
                                const inActive =
                                  !arr.activeRange ||
                                  (idx >= arr.activeRange.low &&
                                    idx <= arr.activeRange.high);

                                return (
                                  <div
                                    key={idx}
                                    className={`viz-arr-col ${
                                      inActive ? '' : 'is-dimmed'
                                    }`}
                                  >
                                    <div className="viz-arr-ptr-slot">
                                      {tags.length > 0 && (
                                        <span
                                          className={`viz-arr-ptr mono ${
                                            isMid ? 'is-primary' : ''
                                          }`}
                                        >
                                          {tags.map((t) => t.label).join(',')}
                                        </span>
                                      )}
                                    </div>
                                    <div
                                      className={`viz-arr-cell mono ${
                                        isMid ? 'is-primary' : ''
                                      }`}
                                    >
                                      {val}
                                    </div>
                                    <span className="viz-arr-idx mono">{idx}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}

                      {showHeap && (
                        <div className="viz-heap-grid">
                          {currentStep.heapObjects.map((obj) => (
                            <div key={obj.id} className="heap-card">
                              <div className="heap-card__head">
                                <span className="mono">{obj.label}</span>
                                <span className="heap-card__id mono">{obj.id}</span>
                              </div>
                              <div className="heap-card__fields mono">
                                {obj.fields.map((f) => (
                                  <span key={f.key} className="heap-field">
                                    {f.key}: {f.value}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}

                      {showRecursion && (
                        <div className="rec-tree">
                          <span className="rec-tree__label">Recursion call trace</span>
                          <ul className="rec-tree__list">
                            {currentStep.recursionNodes.map((node) => (
                              <li
                                key={node.id}
                                className={`rec-node mono ${
                                  node.status === 'active' ? 'is-active' : 'is-returned'
                                }`}
                              >
                                <span>{node.callLabel}</span>
                                <span className="rec-node__status">
                                  {node.status === 'returned'
                                    ? `→ ${node.returnValue}`
                                    : 'active'}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </section>
                  )}
                </>
              ) : null}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
