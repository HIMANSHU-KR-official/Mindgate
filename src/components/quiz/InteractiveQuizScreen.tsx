import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Clock,
  Mic,
  MicOff,
} from 'lucide-react';
import type { ActiveQuizQuestion, QuestionType } from '../../types/platform';
import { formatDurationSeconds } from '../../utils/quizEvaluation';
import './InteractiveQuizScreen.css';

interface SpeechRecognitionAlternative {
  transcript: string;
}

interface SpeechRecognitionResult {
  isFinal: boolean;
  0: SpeechRecognitionAlternative;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResult>;
}

interface SpeechRecognitionInstance extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

interface InteractiveQuizScreenProps {
  topicTitle: string;
  questions: ActiveQuizQuestion[];
  answers: Record<string, string>;
  startedAtIso: string;
  durationSecondsLimit: number;
  onSaveAnswer: (questionId: string, value: string) => void;
  onSubmitQuiz: () => void;
  onExitToBank: () => void;
}

const TYPE_DISPLAY: Record<QuestionType, string> = {
  mcq: 'Multiple choice',
  conceptual: 'Conceptual reasoning',
  output: 'Code output trace',
  short_answer: 'Short answer',
  coding: 'Coding exercise',
};

export function InteractiveQuizScreen({
  topicTitle,
  questions,
  answers,
  startedAtIso,
  durationSecondsLimit,
  onSaveAnswer,
  onSubmitQuiz,
  onExitToBank,
}: InteractiveQuizScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(() => {
    const elapsed = Math.floor(
      (Date.now() - new Date(startedAtIso).getTime()) / 1000
    );
    return Math.max(0, durationSecondsLimit - elapsed);
  });
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const submittedRef = useRef(false);

  const speechSupported = getSpeechRecognitionCtor() !== null;
  const currentQuestion = questions[currentIndex];
  const currentAnswer = currentQuestion ? answers[currentQuestion.id] ?? '' : '';
  const answeredCount = questions.filter(
    (q) => (answers[q.id] ?? '').trim().length > 0
  ).length;

  useEffect(() => {
    const timer = window.setInterval(() => {
      const elapsed = Math.floor(
        (Date.now() - new Date(startedAtIso).getTime()) / 1000
      );
      const remaining = Math.max(0, durationSecondsLimit - elapsed);
      setSecondsLeft(remaining);

      if (remaining === 0 && !submittedRef.current) {
        submittedRef.current = true;
        onSubmitQuiz();
      }
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [durationSecondsLimit, onSubmitQuiz, startedAtIso]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  const stopVoiceInput = () => {
    recognitionRef.current?.stop();
    setIsListening(false);
  };

  const handleQuestionChange = (nextIndex: number) => {
    stopVoiceInput();
    setSpeechError(null);
    setConfirmOpen(false);
    setCurrentIndex(nextIndex);
  };

  const handleToggleVoice = () => {
    if (!currentQuestion) return;

    if (isListening) {
      stopVoiceInput();
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError('Voice input is not supported in this browser.');
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        let spoken = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          if (event.results[i].isFinal) {
            spoken += `${event.results[i][0].transcript} `;
          }
        }
        const trimmedSpoken = spoken.trim();
        if (trimmedSpoken) {
          const existing = (answers[currentQuestion.id] ?? '').trim();
          const combined = existing
            ? `${existing} ${trimmedSpoken}`
            : trimmedSpoken;
          onSaveAnswer(currentQuestion.id, combined);
        }
      };

      recognition.onerror = () => {
        setSpeechError('Microphone capture unavailable. You can type your answer below.');
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      setSpeechError(null);
      setIsListening(true);
      recognition.start();
    } catch {
      setSpeechError('Unable to start microphone input. Use the text box below.');
      setIsListening(false);
    }
  };

  const handleTriggerSubmit = () => {
    stopVoiceInput();
    if (answeredCount < questions.length) {
      setConfirmOpen(true);
      return;
    }
    submittedRef.current = true;
    onSubmitQuiz();
  };

  if (!currentQuestion) {
    return null;
  }

  const progressPct = Math.round(((currentIndex + 1) / questions.length) * 100);

  return (
    <div className="quiz-shell">
      <header className="quiz-header">
        <div className="quiz-header__inner">
          <div className="quiz-header__left">
            <button type="button" className="quiz-exit-btn" onClick={onExitToBank}>
              <ArrowLeft size={14} aria-hidden="true" />
              <span>Overview</span>
            </button>
            <span className="quiz-header__topic display">{topicTitle}</span>
          </div>

          <div className="quiz-header__right">
            <span className="quiz-counter mono">
              Question {currentQuestion.number} / {questions.length}
            </span>
            <span
              className={`quiz-timer mono ${secondsLeft <= 120 ? 'is-low' : ''}`}
              aria-label="Time remaining"
            >
              <Clock size={14} aria-hidden="true" />
              <span>{formatDurationSeconds(secondsLeft)}</span>
            </span>
            <button
              type="button"
              className="quiz-submit-top"
              onClick={handleTriggerSubmit}
            >
              Submit Quiz
            </button>
          </div>
        </div>
        <div className="quiz-progress-bar" aria-hidden="true">
          <div className="quiz-progress-bar__fill" style={{ width: `${progressPct}%` }} />
        </div>
      </header>

      <main className="quiz-main">
        <div className="quiz-layout">
          <section className="quiz-stage" aria-labelledby="quiz-q-prompt">
            <div className="quiz-q-meta">
              <span className="quiz-q-badge">{currentQuestion.difficulty}</span>
              <span className="quiz-q-type">{TYPE_DISPLAY[currentQuestion.type]}</span>
              <span className="quiz-q-concept">Concept: {currentQuestion.conceptTag}</span>
            </div>

            <h1 id="quiz-q-prompt" className="quiz-q-prompt display">
              {currentQuestion.prompt}
            </h1>

            {currentQuestion.codeSnippet && (
              <pre className="quiz-code mono">
                <code>{currentQuestion.codeSnippet}</code>
              </pre>
            )}

            {currentQuestion.type === 'mcq' && currentQuestion.options && (
              <div
                className="quiz-options"
                role="radiogroup"
                aria-label="Answer choices"
              >
                {currentQuestion.options.map((opt, idx) => {
                  const selected = currentAnswer === opt;
                  const letter = String.fromCharCode(65 + idx);
                  return (
                    <button
                      key={opt}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      className={`quiz-option ${selected ? 'is-selected' : ''}`}
                      onClick={() => onSaveAnswer(currentQuestion.id, opt)}
                    >
                      <span className="quiz-option__key mono">{letter}</span>
                      <span className="quiz-option__text">{opt}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {(currentQuestion.type === 'output' ||
              currentQuestion.type === 'short_answer') && (
              <div className="quiz-input-block">
                <label htmlFor="quiz-short-input" className="field__label">
                  Your answer
                </label>
                <input
                  id="quiz-short-input"
                  type="text"
                  className="quiz-text-input mono"
                  placeholder="Type your exact answer…"
                  value={currentAnswer}
                  onChange={(event) =>
                    onSaveAnswer(currentQuestion.id, event.target.value)
                  }
                />
              </div>
            )}

            {currentQuestion.type === 'coding' && (
              <div className="quiz-input-block">
                <label htmlFor="quiz-code-input" className="field__label">
                  Your code or solution logic
                </label>
                <textarea
                  id="quiz-code-input"
                  rows={7}
                  className="quiz-code-editor mono"
                  placeholder="// Write your function, loop, or step-by-step logic here…"
                  value={currentAnswer}
                  onChange={(event) =>
                    onSaveAnswer(currentQuestion.id, event.target.value)
                  }
                />
              </div>
            )}

            {currentQuestion.type === 'conceptual' && (
              <div className="quiz-input-block">
                <div className="quiz-voice-row">
                  <label htmlFor="quiz-conceptual-input" className="field__label">
                    Your explanation
                  </label>
                  {speechSupported ? (
                    <button
                      type="button"
                      className={`voice-btn ${isListening ? 'is-recording' : ''}`}
                      onClick={handleToggleVoice}
                    >
                      {isListening ? <MicOff size={14} /> : <Mic size={14} />}
                      <span>{isListening ? 'Stop voice input' : 'Answer by voice'}</span>
                    </button>
                  ) : (
                    <span className="voice-fallback">
                      Voice input unsupported in this browser — type your answer below
                    </span>
                  )}
                </div>

                {speechError && (
                  <div className="quiz-speech-note" role="status">
                    <AlertCircle size={13} aria-hidden="true" />
                    <span>{speechError}</span>
                  </div>
                )}

                <textarea
                  id="quiz-conceptual-input"
                  rows={5}
                  className="quiz-textarea"
                  placeholder="Explain your reasoning clearly in your own words…"
                  value={currentAnswer}
                  onChange={(event) =>
                    onSaveAnswer(currentQuestion.id, event.target.value)
                  }
                />
              </div>
            )}

            {confirmOpen && (
              <div className="quiz-confirm" role="alertdialog" aria-label="Confirm quiz submission">
                <p className="quiz-confirm__text">
                  You have answered {answeredCount} of {questions.length} questions. Unanswered questions will be marked incorrect. Submit anyway?
                </p>
                <div className="quiz-confirm__actions">
                  <button
                    type="button"
                    className="quiz-nav-btn"
                    onClick={() => setConfirmOpen(false)}
                  >
                    Keep Reviewing
                  </button>
                  <button
                    type="button"
                    className="quiz-submit-confirm"
                    onClick={() => {
                      submittedRef.current = true;
                      onSubmitQuiz();
                    }}
                  >
                    <Check size={14} aria-hidden="true" />
                    <span>Confirm &amp; Submit</span>
                  </button>
                </div>
              </div>
            )}

            <div className="quiz-nav-footer">
              <button
                type="button"
                className="quiz-nav-btn"
                onClick={() => handleQuestionChange(currentIndex - 1)}
                disabled={currentIndex === 0}
              >
                <ArrowLeft size={14} aria-hidden="true" />
                <span>Previous</span>
              </button>

              {currentIndex < questions.length - 1 ? (
                <button
                  type="button"
                  className="quiz-next-btn"
                  onClick={() => handleQuestionChange(currentIndex + 1)}
                >
                  <span>Next Question</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  className="quiz-next-btn"
                  onClick={handleTriggerSubmit}
                >
                  <Check size={14} aria-hidden="true" />
                  <span>Submit Quiz</span>
                </button>
              )}
            </div>
          </section>

          <aside className="quiz-navigator" aria-label="Question navigator">
            <div className="quiz-nav-head">
              <h2 className="quiz-nav-title">Question review map</h2>
              <span className="quiz-nav-count mono">
                {answeredCount} / {questions.length} answered
              </span>
            </div>

            <div className="quiz-map-grid">
              {questions.map((q, idx) => {
                const isAnswered = (answers[q.id] ?? '').trim().length > 0;
                const isCurrent = idx === currentIndex;
                return (
                  <button
                    key={q.id}
                    type="button"
                    className={`quiz-map-cell mono ${isCurrent ? 'is-current' : ''} ${
                      isAnswered ? 'is-answered' : ''
                    }`}
                    aria-label={`Question ${q.number}${isAnswered ? ', answered' : ', unanswered'}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    onClick={() => handleQuestionChange(idx)}
                  >
                    {q.number}
                  </button>
                );
              })}
            </div>

            <p className="quiz-rule-note">
              Hints, solutions, and explanations stay hidden until you submit the quiz.
            </p>
          </aside>
        </div>
      </main>
    </div>
  );
}
