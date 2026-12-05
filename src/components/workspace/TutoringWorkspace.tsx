import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BINARY_SEARCH_PROBLEM,
  BINARY_SEARCH_SOLUTION,
} from '../../data/binarySearchProblem';
import { localTutoringService } from '../../services/tutoringService';
import type {
  TopicResearchNotes,
  TutorLaunchContext,
} from '../../types/platform';
import type {
  TutoringProblem,
  TutoringRun,
  TutoringService,
  TutoringSolution,
} from '../../types/tutoring';
import { LearningProgress } from './LearningProgress';
import { MessageComposer } from './MessageComposer';
import { ProblemContext } from './ProblemContext';
import { SolutionView } from './SolutionView';
import { TutorConversation } from './TutorConversation';
import { WorkspaceHeader } from './WorkspaceHeader';
import './TutoringWorkspace.css';

interface TutoringWorkspaceProps {
  service?: TutoringService;
  launchContext?: TutorLaunchContext | null;
  topicNotes?: TopicResearchNotes | null;
  onReturnToDashboard: () => void;
  onOpenVisualizer?: () => void;
}

function buildDynamicProblemAndSolution(
  launchContext?: TutorLaunchContext | null,
  topicNotes?: TopicResearchNotes | null
): { problem: TutoringProblem; solution: TutoringSolution } {
  if (!launchContext || (launchContext.topicTitle.toLowerCase() === 'binary search' && !launchContext.fromQuizQuestion)) {
    return {
      problem: BINARY_SEARCH_PROBLEM,
      solution: BINARY_SEARCH_SOLUTION,
    };
  }

  const q = launchContext.fromQuizQuestion;
  if (q) {
    const matchingQuestion = topicNotes?.practicalExamples[0]?.code;
    const problem: TutoringProblem = {
      id: `${launchContext.topicTitle.toLowerCase().replace(/\s+/g, '-')}-q${q.questionNumber}`,
      topic: launchContext.topicTitle,
      category: launchContext.category,
      learningObjective: `Master ${q.conceptTag} in ${launchContext.topicTitle}.`,
      understandingGoals: [
        `Understand why "${q.correctAnswer}" resolves Q${q.questionNumber} accurately.`,
        `Spot the misconception behind "${q.submittedAnswer || 'an unanswered attempt'}".`,
        `Apply ${q.conceptTag} reliably on new variants.`,
      ],
      problemStatement: q.prompt,
      constraints: launchContext.constraints,
      prerequisites: launchContext.prerequisites,
      fromQuizQuestion: {
        questionNumber: q.questionNumber,
        prompt: q.prompt,
        submittedAnswer: q.submittedAnswer,
        correctAnswer: q.correctAnswer,
        conceptTag: q.conceptTag,
        explanation: topicNotes?.coreConcepts[0]?.explanation ?? launchContext.learningObjective,
        guidedHint:
          topicNotes?.keyPoints[0] ??
          `Examine the core rule governing ${q.conceptTag} before checking options.`,
      },
    };

    const solution: TutoringSolution = {
      coreInsight: `Reference answer: ${q.correctAnswer}`,
      whyItWorks:
        topicNotes?.coreConcepts[0]?.explanation ??
        `Mastering ${q.conceptTag} prevents surface mistakes and transfers across similar ${launchContext.topicTitle} problems.`,
      steps: [
        {
          step: '01',
          title: 'Identify the tested concept',
          explanation: `This question focuses on ${q.conceptTag} (${q.difficulty} difficulty).`,
        },
        {
          step: '02',
          title: 'Apply the governing rule',
          explanation: launchContext.learningObjective,
        },
        {
          step: '03',
          title: 'Verify the answer',
          explanation: `Therefore, the sound answer is: ${q.correctAnswer}.`,
        },
      ],
      code:
        matchingQuestion ??
        `// Topic: ${launchContext.topicTitle}\n// Concept: ${q.conceptTag}\n// Answer: ${q.correctAnswer}`,
      complexitySummary: `${launchContext.topicTitle} · ${q.difficulty}`,
      edgeCases: topicNotes?.commonMistakes ?? [
        'Double-check preconditions before finalizing your answer.',
      ],
    };

    return { problem, solution };
  }

  // Launched from Study Notes ("Start Practice") for any non-Binary-Search topic
  const problem: TutoringProblem = {
    id: topicNotes?.slug ?? launchContext.topicTitle.toLowerCase().replace(/\s+/g, '-'),
    topic: launchContext.topicTitle,
    category: launchContext.category,
    learningObjective: launchContext.learningObjective,
    understandingGoals:
      topicNotes?.learningObjectives ?? [launchContext.learningObjective],
    problemStatement: launchContext.problemStatement,
    constraints: launchContext.constraints,
    prerequisites: launchContext.prerequisites,
  };

  const solution: TutoringSolution = {
    coreInsight:
      topicNotes?.quickRevisionSummary[0] ?? launchContext.learningObjective,
    whyItWorks:
      topicNotes?.coreConcepts.map((c) => `${c.title}: ${c.explanation}`).join(' ') ??
      launchContext.problemStatement,
    steps: (topicNotes?.coreConcepts ?? []).map((concept, idx) => ({
      step: `0${idx + 1}`,
      title: concept.title,
      explanation: concept.explanation,
    })),
    code:
      topicNotes?.practicalExamples[0]?.code ??
      `// ${launchContext.topicTitle} summary\n// Review definitions and test a small concrete input.`,
    complexitySummary: `${launchContext.topicTitle} · Guided Summary`,
    edgeCases: topicNotes?.commonMistakes ?? [
      'Review boundary conditions and core assumptions.',
    ],
  };

  return { problem, solution };
}

export function TutoringWorkspace({
  service = localTutoringService,
  launchContext,
  topicNotes,
  onReturnToDashboard,
  onOpenVisualizer,
}: TutoringWorkspaceProps) {
  const [run, setRun] = useState<TutoringRun | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { problem, solution } = useMemo(
    () => buildDynamicProblemAndSolution(launchContext, topicNotes),
    [launchContext, topicNotes]
  );

  useEffect(() => {
    let active = true;

    async function initRun() {
      setIsLoading(true);
      setErrorMessage(null);
      try {
        const result = await service.startRun(problem, 1);
        if (!active) return;
        setRun(result.run);
        if (result.error) {
          setErrorMessage(result.error);
        }
      } catch {
        if (!active) return;
        setErrorMessage('Unable to initialize the tutoring run. Try starting a new run.');
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void initRun();
    return () => {
      active = false;
    };
  }, [problem, service]);

  const handleNewRun = useCallback(async () => {
    const nextRunNumber = (run?.runNumber ?? 0) + 1;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await service.startRun(problem, nextRunNumber);
      setRun(result.run);
      if (result.error) {
        setErrorMessage(result.error);
      }
    } catch {
      setErrorMessage('Unable to start a new run. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [problem, run?.runNumber, service]);

  const handleSubmitTurn = useCallback(
    async (text: string): Promise<boolean> => {
      if (!run) return false;

      setIsLoading(true);
      setErrorMessage(null);
      try {
        const result = await service.submitLearnerTurn(run, problem, text);
        setRun(result.run);
        if (result.error) {
          setErrorMessage(result.error);
          return false;
        }
        return true;
      } catch {
        setErrorMessage('Could not process your response. Please try again.');
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [problem, run, service]
  );

  const handleRequestHint = useCallback(async () => {
    if (!run) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await service.requestHint(run, problem);
      setRun(result.run);
      if (result.error) {
        setErrorMessage(result.error);
      }
    } catch {
      setErrorMessage('Could not load a hint. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [problem, run, service]);

  const handleRequestClarification = useCallback(async () => {
    if (!run) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await service.requestClarification(run, problem);
      setRun(result.run);
      if (result.error) {
        setErrorMessage(result.error);
      }
    } catch {
      setErrorMessage('Could not load clarification. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [problem, run, service]);

  const handleShowSolution = useCallback(async () => {
    if (!run) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const result = await service.revealSolution(run, problem);
      setRun(result.run);
      if (result.error) {
        setErrorMessage(result.error);
      }
    } catch {
      setErrorMessage('Could not reveal solution. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [problem, run, service]);

  return (
    <div className="workspace-shell">
      <a href="#workspace-main" className="skip-link">
        Skip to tutoring workspace
      </a>

      <WorkspaceHeader
        topic={problem.topic}
        runNumber={run?.runNumber ?? 1}
        runStatus={run?.status ?? 'active'}
        isBusy={isLoading}
        onReturnToDashboard={onReturnToDashboard}
        onNewRun={() => {
          void handleNewRun();
        }}
      />

      <main id="workspace-main" className="workspace-main">
        <div className="workspace-container">
          <div className="workspace-grid">
            <aside className="workspace-rail" aria-label="Problem and progress context">
              <ProblemContext
                problem={problem}
                visualContext={run?.visualContext}
              />

              {run && (
                <LearningProgress
                  limits={run.limits}
                  usage={run.usage}
                  runStatus={run.status}
                  isPreviewMode={run.isPreviewMode}
                />
              )}
            </aside>

            <section className="workspace-stage" aria-labelledby="dialogue-heading">
              <div className="stage-header">
                <div>
                  <span className="stage-header__kicker">
                    03 · Socratic workspace · Teach, Don&apos;t Tell
                  </span>
                  <h2 id="dialogue-heading" className="stage-header__title display">
                    Guided Reasoning Dialogue
                  </h2>
                </div>

                <div className="stage-header__actions">
                  {onOpenVisualizer && (
                    <button
                      type="button"
                      className="ws-viz-link"
                      onClick={onOpenVisualizer}
                    >
                      Visualize Code
                    </button>
                  )}
                  {run?.isPreviewMode && (
                    <span
                      className="preview-tag"
                      title="Responses are generated by a local deterministic preview until backend AI integration is connected."
                    >
                      Local preview · No AI backend
                    </span>
                  )}
                </div>
              </div>

              <TutorConversation
                messages={run?.messages ?? []}
                isLoading={isLoading}
                errorMessage={errorMessage}
                onDismissError={() => setErrorMessage(null)}
              />

              {run?.solutionRevealed && (
                <SolutionView
                  topicTitle={problem.topic}
                  solution={solution}
                  onNewRun={() => {
                    void handleNewRun();
                  }}
                  isBusy={isLoading}
                />
              )}

              {run && (
                <MessageComposer
                  runStatus={run.status}
                  limits={run.limits}
                  usage={run.usage}
                  isBusy={isLoading}
                  onSubmitTurn={handleSubmitTurn}
                  onRequestHint={() => {
                    void handleRequestHint();
                  }}
                  onRequestClarification={() => {
                    void handleRequestClarification();
                  }}
                  onShowSolution={() => {
                    void handleShowSolution();
                  }}
                  onNewRun={() => {
                    void handleNewRun();
                  }}
                />
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
