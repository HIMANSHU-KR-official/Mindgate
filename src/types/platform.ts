export type EducationCategory =
  | 'School student'
  | 'College student'
  | 'University student'
  | 'Working professional'
  | 'Self-learner'
  | 'Other';

export type LearningLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export interface StudentProfile {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  educationCategory: EducationCategory;
  institutionName?: string;
  degreeProgram?: string;
  branchSpecialization?: string;
  yearSemester?: string;
  classGrade?: string;
  schoolBoard?: string;
  interests: string[];
  preferredLevel: LearningLevel;
  authMode: 'demo_local';
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  isAuthenticated: boolean;
  authMethod: 'email' | 'phone';
  identifier: string;
  authMode: 'demo_local';
  signedInAt: string;
}

export interface CitationSource {
  title: string;
  publisher: string;
  url: string;
  priority: 'Official documentation' | 'Institutional resource' | 'Technical reference';
}

export interface NotesComparisonTable {
  caption: string;
  headers: string[];
  rows: string[][];
}

export interface TopicResearchNotes {
  topicTitle: string;
  slug: string;
  category: string;
  introduction: string;
  learningObjectives: string[];
  coreConcepts: Array<{ title: string; explanation: string }>;
  definitions: Array<{ term: string; definition: string }>;
  keyPoints: string[];
  practicalExamples: Array<{ title: string; description: string; code?: string }>;
  comparisonTable?: NotesComparisonTable;
  commonMistakes: string[];
  quickRevisionSummary: string[];
  sources: CitationSource[];
  isCuratedReference: boolean;
  researchNotice: string;
  generatedAt: string;
}

export type QuestionDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Advanced';

export type QuestionType =
  | 'mcq'
  | 'conceptual'
  | 'output'
  | 'short_answer'
  | 'coding';

export interface QuizQuestion {
  id: string;
  number: number;
  difficulty: QuestionDifficulty;
  type: QuestionType;
  conceptTag: string;
  prompt: string;
  codeSnippet?: string;
  options?: string[];
  correctAnswer: string;
  acceptableKeywords?: string[];
  explanation: string;
  coreConceptBehind: string;
  guidedHint: string;
  deeperExplanation?: string;
}

/**
 * Sanitized question shape exposed during an active quiz attempt.
 * Deliberately omits correctAnswer, explanation, guidedHint, and deeperExplanation
 * so answers cannot leak into UI state before submission.
 */
export type ActiveQuizQuestion = Omit<
  QuizQuestion,
  | 'correctAnswer'
  | 'acceptableKeywords'
  | 'explanation'
  | 'coreConceptBehind'
  | 'guidedHint'
  | 'deeperExplanation'
>;

export interface QuestionBankSet {
  topicTitle: string;
  slug: string;
  totalQuestions: number;
  estimatedMinutes: number;
  difficultyCounts: Record<QuestionDifficulty, number>;
  typeCounts: Record<QuestionType, number>;
  questions: QuizQuestion[];
  isPreviewBank: boolean;
}

export interface EvaluatedQuestionResult {
  questionId: string;
  questionNumber: number;
  difficulty: QuestionDifficulty;
  type: QuestionType;
  conceptTag: string;
  prompt: string;
  codeSnippet?: string;
  options?: string[];
  submittedAnswer: string;
  correctAnswer: string;
  isCorrect: boolean;
  isAnswered: boolean;
  explanation: string;
  coreConceptBehind: string;
  guidedHint: string;
  deeperExplanation?: string;
}

export interface QuizResultsSummary {
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  incorrectCount: number;
  accuracyPercent: number;
  timeTakenSeconds: number;
  difficultyBreakdown: Array<{
    difficulty: QuestionDifficulty;
    total: number;
    correct: number;
  }>;
  strongConcepts: string[];
  weakConcepts: string[];
  questionsToReview: number[];
  recommendations: string[];
  evaluatedItems: EvaluatedQuestionResult[];
}

export interface QuizAttempt {
  attemptId: string;
  answers: Record<string, string>;
  startedAt: string;
  submittedAt?: string;
  durationSecondsLimit: number;
  results?: QuizResultsSummary;
}

export type SessionStage =
  | 'notes_ready'
  | 'notes_completed'
  | 'question_bank_ready'
  | 'quiz_in_progress'
  | 'quiz_submitted'
  | 'tutoring_active';

export interface TutorLaunchContext {
  topicTitle: string;
  category: string;
  learningObjective: string;
  problemStatement: string;
  constraints: string[];
  prerequisites: string[];
  fromQuizQuestion?: {
    questionNumber: number;
    prompt: string;
    submittedAnswer: string;
    correctAnswer: string;
    conceptTag: string;
    difficulty: QuestionDifficulty;
  };
}

export interface TopicSession {
  sessionId: string;
  topicTitle: string;
  slug: string;
  category: string;
  stage: SessionStage;
  notesSaved: boolean;
  notesCompleted: boolean;
  notes: TopicResearchNotes;
  questionBank: QuestionBankSet | null;
  quizAttempt: QuizAttempt | null;
  updatedAt: string;
}

export type AppRoute =
  | 'auth'
  | 'onboarding'
  | 'dashboard'
  | 'notes'
  | 'question-bank'
  | 'quiz'
  | 'results'
  | 'workspace'
  | 'visualizer';
