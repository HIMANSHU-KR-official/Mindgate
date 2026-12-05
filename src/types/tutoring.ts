export type RunStatus = 'active' | 'ended_solution' | 'ended_turn_limit';

export type TutoringMessageRole = 'tutor' | 'learner';

export type TutoringMessageKind =
  | 'intro'
  | 'question'
  | 'guidance'
  | 'hint'
  | 'clarification'
  | 'system_notice';

export interface AssistanceLimits {
  maxLearnerTurns: number;
  maxHints: number;
  maxClarifications: number;
}

export interface AssistanceUsage {
  learnerTurnsUsed: number;
  hintsUsed: number;
  clarificationsUsed: number;
}

export interface TutoringMessage {
  id: string;
  role: TutoringMessageRole;
  kind: TutoringMessageKind;
  label: string;
  body: string;
  codeSnippet?: string;
  createdAt: string;
}

/**
 * Structured state exposed for Section 3 (Visual Learning Panel).
 * Allows a future visualizer to synchronize array bounds and pointer focus
 * with the active tutoring conversation without coupling to chat strings.
 */
export interface VisualLearningContext {
  topicId: string;
  arrayValues: number[];
  target: number;
  lowIndex: number;
  midIndex: number;
  highIndex: number;
  focusStage: 'midpoint' | 'narrowing' | 'termination' | 'complete';
}

export interface TutoringProblem {
  id: string;
  topic: string;
  category: string;
  learningObjective: string;
  understandingGoals: string[];
  problemStatement: string;
  constraints: string[];
  prerequisites: string[];
  sampleArray?: number[];
  sampleTarget?: number;
  fromQuizQuestion?: {
    questionNumber: number;
    prompt: string;
    submittedAnswer: string;
    correctAnswer: string;
    conceptTag: string;
    explanation: string;
    guidedHint: string;
  };
}

export interface SolutionStep {
  step: string;
  title: string;
  explanation: string;
}

export interface TutoringSolution {
  coreInsight: string;
  whyItWorks: string;
  steps: SolutionStep[];
  code: string;
  complexitySummary: string;
  edgeCases: string[];
}

export interface TutoringRun {
  runId: string;
  runNumber: number;
  topicId: string;
  status: RunStatus;
  limits: AssistanceLimits;
  usage: AssistanceUsage;
  messages: TutoringMessage[];
  visualContext?: VisualLearningContext;
  solutionRevealed: boolean;
  isPreviewMode: boolean;
}

export interface TutoringServiceResult {
  run: TutoringRun;
  error?: string;
}

/**
 * Backend-ready service boundary.
 * In production, a secure backend service acts as the source of truth for
 * run limits, turn progression, AI generation, and solution reveal policy.
 */
export interface TutoringService {
  startRun: (problem: TutoringProblem, runNumber?: number) => Promise<TutoringServiceResult>;
  submitLearnerTurn: (
    run: TutoringRun,
    problem: TutoringProblem,
    learnerText: string
  ) => Promise<TutoringServiceResult>;
  requestHint: (run: TutoringRun, problem: TutoringProblem) => Promise<TutoringServiceResult>;
  requestClarification: (
    run: TutoringRun,
    problem: TutoringProblem
  ) => Promise<TutoringServiceResult>;
  revealSolution: (run: TutoringRun, problem: TutoringProblem) => Promise<TutoringServiceResult>;
}
