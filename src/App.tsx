import { useCallback, useEffect, useMemo, useState } from 'react';
import { TopNav } from './components/TopNav';
import { WelcomeSection } from './components/WelcomeSection';
import { TopicSearchBar } from './components/TopicSearchBar';
import { FeaturedLearningCard } from './components/FeaturedLearningCard';
import { LearningSessionsBand } from './components/LearningSessionsBand';
import { LearningOverview } from './components/LearningOverview';
import { QuickAccess } from './components/QuickAccess';
import { DetailModal } from './components/DetailModal';
import { AuthScreen } from './components/auth/AuthScreen';
import { OnboardingFlow } from './components/auth/OnboardingFlow';
import { StudyNotesScreen } from './components/research/StudyNotesScreen';
import { QuestionBankScreen } from './components/quiz/QuestionBankScreen';
import { InteractiveQuizScreen } from './components/quiz/InteractiveQuizScreen';
import { QuizResultsScreen } from './components/results/QuizResultsScreen';
import { CodeVisualizerScreen } from './components/visualizer/CodeVisualizerScreen';
import { TutoringWorkspace } from './components/workspace/TutoringWorkspace';
import {
  FEATURED_TOPIC,
  LEARNING_OVERVIEW,
  QUICK_ACCESS_ITEMS,
  type QuickAccessItem,
  type UserProfile,
} from './data/dashboardData';
import { slugifyTopic } from './data/topicCatalog';
import {
  buildVisualizerContextForQuestion,
  LANGUAGE_PRESETS,
} from './services/codeVisualizerService';
import {
  questionBankService,
  sanitizeQuestionsForActiveQuiz,
} from './services/questionBankService';
import { researchService } from './services/researchService';
import {
  DEFAULT_SAMPLE_PROFILE,
  storageService,
} from './services/storageService';
import type {
  AppRoute,
  AuthSession,
  EvaluatedQuestionResult,
  StudentProfile,
  TopicSession,
  TutorLaunchContext,
} from './types/platform';
import type { VisualizerLaunchContext } from './types/visualizer';
import { evaluateQuizAttempt } from './utils/quizEvaluation';
import './App.css';

interface ModalState {
  eyebrow: string;
  title: string;
  summary: string;
  items: string[];
  footerNote: string;
}

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return 'MM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function toTopNavUser(profile: StudentProfile): UserProfile {
  const firstName = profile.fullName.trim().split(/\s+/)[0] || 'Learner';
  const roleDetail =
    profile.institutionName ||
    profile.classGrade ||
    profile.educationCategory;

  return {
    name: profile.fullName,
    firstName,
    initials: getInitials(profile.fullName),
    role: roleDetail,
    track: profile.interests[0] ?? 'Foundational Engineering',
  };
}

function getRouteFromHash(isAuthed: boolean): AppRoute {
  const hash = window.location.hash.replace(/^#/, '');
  if (!isAuthed) {
    return hash === 'onboarding' ? 'onboarding' : 'auth';
  }
  const valid: AppRoute[] = [
    'dashboard',
    'onboarding',
    'notes',
    'question-bank',
    'quiz',
    'results',
    'workspace',
    'visualizer',
  ];
  if (valid.includes(hash as AppRoute)) {
    return hash as AppRoute;
  }
  return 'dashboard';
}

export function App() {
  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    storageService.getAuthSession()
  );
  const [profile, setProfile] = useState<StudentProfile | null>(() =>
    storageService.getProfile()
  );
  const [sessions, setSessions] = useState<TopicSession[]>(() =>
    storageService.getSessions()
  );
  const [activeSessionId, setActiveSessionId] = useState<string | null>(() => {
    const saved = storageService.getSessions();
    return saved[0]?.sessionId ?? null;
  });
  const [route, setRoute] = useState<AppRoute>(() =>
    getRouteFromHash(Boolean(storageService.getAuthSession()?.isAuthenticated))
  );
  const [onboardingPrefill, setOnboardingPrefill] = useState<
    { method: 'email' | 'phone'; value: string } | undefined
  >(undefined);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [activeModal, setActiveModal] = useState<ModalState | null>(null);
  const [tutorLaunchContext, setTutorLaunchContext] =
    useState<TutorLaunchContext | null>(null);
  const [visualizerContext, setVisualizerContext] =
    useState<VisualizerLaunchContext | null>(null);

  const isAuthenticated = Boolean(authSession?.isAuthenticated && profile);

  const activeSession = useMemo(
    () => sessions.find((s) => s.sessionId === activeSessionId) ?? null,
    [activeSessionId, sessions]
  );

  const navigate = useCallback((nextRoute: AppRoute) => {
    setActiveModal(null);
    setRoute(nextRoute);
    window.location.hash = nextRoute === 'dashboard' ? '' : `#${nextRoute}`;
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    function onHashChange() {
      setRoute(getRouteFromHash(isAuthenticated));
    }
    window.addEventListener('hashchange', onHashChange);
    return () => {
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [isAuthenticated]);

  const updateSession = useCallback(
    (sessionId: string, updater: (prev: TopicSession) => TopicSession) => {
      setSessions((prevList) => {
        const nextList = prevList.map((item) =>
          item.sessionId === sessionId
            ? { ...updater(item), updatedAt: new Date().toISOString() }
            : item
        );
        storageService.saveSessions(nextList);
        return nextList;
      });
    },
    []
  );

  const handleSignIn = (nextAuth: AuthSession) => {
    storageService.saveAuthSession(nextAuth);
    setAuthSession(nextAuth);
    navigate('dashboard');
  };

  const handleUseSampleStudent = () => {
    const sample = profile ?? DEFAULT_SAMPLE_PROFILE;
    storageService.saveProfile(sample);
    setProfile(sample);

    const nextAuth: AuthSession = {
      isAuthenticated: true,
      authMethod: 'email',
      identifier: sample.email,
      authMode: 'demo_local',
      signedInAt: new Date().toISOString(),
    };
    storageService.saveAuthSession(nextAuth);
    setAuthSession(nextAuth);
    navigate('dashboard');
  };

  const handleSaveProfile = (savedProfile: StudentProfile) => {
    storageService.saveProfile(savedProfile);
    setProfile(savedProfile);
    setIsEditingProfile(false);

    const nextAuth: AuthSession = {
      isAuthenticated: true,
      authMethod: 'email',
      identifier: savedProfile.email,
      authMode: 'demo_local',
      signedInAt: new Date().toISOString(),
    };
    storageService.saveAuthSession(nextAuth);
    setAuthSession(nextAuth);
    navigate('dashboard');
  };

  const handleSignOut = () => {
    storageService.clearAuthSession();
    setAuthSession(null);
    setIsEditingProfile(false);
    navigate('auth');
  };

  const handleStartTopic = async (topicQuery: string) => {
    const slug = slugifyTopic(topicQuery);
    const existing = sessions.find(
      (s) =>
        s.slug === slug ||
        s.topicTitle.toLowerCase() === topicQuery.trim().toLowerCase()
    );

    if (existing) {
      setActiveSessionId(existing.sessionId);
      navigate('notes');
      return;
    }

    setIsBusy(true);
    try {
      const notes = await researchService.researchTopic(topicQuery, profile);
      const newSession: TopicSession = {
        sessionId: `session-${Date.now()}`,
        topicTitle: notes.topicTitle,
        slug: notes.slug,
        category: notes.category,
        stage: 'notes_ready',
        notesSaved: false,
        notesCompleted: false,
        notes,
        questionBank: null,
        quizAttempt: null,
        updatedAt: new Date().toISOString(),
      };
      const nextSessions = [newSession, ...sessions];
      storageService.saveSessions(nextSessions);
      setSessions(nextSessions);
      setActiveSessionId(newSession.sessionId);
      navigate('notes');
    } finally {
      setIsBusy(false);
    }
  };

  const handleOpenExistingSession = (session: TopicSession) => {
    setActiveSessionId(session.sessionId);
    if (session.quizAttempt?.results) {
      navigate('results');
      return;
    }
    if (session.quizAttempt && !session.quizAttempt.submittedAt && session.questionBank) {
      navigate('quiz');
      return;
    }
    if (session.questionBank) {
      navigate('question-bank');
      return;
    }
    navigate('notes');
  };

  const handlePrepareQuestionBank = async () => {
    if (!activeSession) return;
    if (activeSession.questionBank) {
      navigate('question-bank');
      return;
    }
    setIsBusy(true);
    try {
      const bank = await questionBankService.generateForTopic(activeSession.notes);
      updateSession(activeSession.sessionId, (prev) => ({
        ...prev,
        stage: 'question_bank_ready',
        questionBank: bank,
      }));
      navigate('question-bank');
    } finally {
      setIsBusy(false);
    }
  };

  const handleStartOrResumeQuiz = () => {
    if (!activeSession || !activeSession.questionBank) return;

    const existing = activeSession.quizAttempt;
    if (!existing || existing.submittedAt) {
      const durationSecondsLimit = activeSession.questionBank.estimatedMinutes * 60;
      updateSession(activeSession.sessionId, (prev) => ({
        ...prev,
        stage: 'quiz_in_progress',
        quizAttempt: {
          attemptId: `attempt-${Date.now()}`,
          answers: {},
          startedAt: new Date().toISOString(),
          durationSecondsLimit,
        },
      }));
    }
    navigate('quiz');
  };

  const handleSaveQuizAnswer = (questionId: string, value: string) => {
    if (!activeSession || !activeSession.quizAttempt) return;
    updateSession(activeSession.sessionId, (prev) => {
      if (!prev.quizAttempt) return prev;
      return {
        ...prev,
        quizAttempt: {
          ...prev.quizAttempt,
          answers: {
            ...prev.quizAttempt.answers,
            [questionId]: value,
          },
        },
      };
    });
  };

  const handleSubmitQuiz = () => {
    if (!activeSession || !activeSession.questionBank || !activeSession.quizAttempt) {
      return;
    }
    const submittedAt = new Date().toISOString();
    const results = evaluateQuizAttempt(
      activeSession.questionBank,
      activeSession.quizAttempt.answers,
      activeSession.quizAttempt.startedAt,
      submittedAt
    );

    updateSession(activeSession.sessionId, (prev) => {
      if (!prev.quizAttempt) return prev;
      return {
        ...prev,
        stage: 'quiz_submitted',
        quizAttempt: {
          ...prev.quizAttempt,
          submittedAt,
          results,
        },
      };
    });
    navigate('results');
  };

  const handleStartPracticeFromNotes = () => {
    if (!activeSession) return;
    const { notes } = activeSession;
    setTutorLaunchContext({
      topicTitle: notes.topicTitle,
      category: notes.category,
      learningObjective: notes.learningObjectives[0] ?? notes.introduction,
      problemStatement: notes.introduction,
      constraints: notes.keyPoints.slice(0, 3),
      prerequisites: notes.definitions.map((d) => d.term).slice(0, 3),
    });
    navigate('workspace');
  };

  const handleAskTutorForQuestion = (item: EvaluatedQuestionResult) => {
    if (!activeSession) return;
    setTutorLaunchContext({
      topicTitle: activeSession.topicTitle,
      category: activeSession.category,
      learningObjective: item.coreConceptBehind,
      problemStatement: item.prompt,
      constraints: [`Difficulty: ${item.difficulty}`, `Concept: ${item.conceptTag}`],
      prerequisites: activeSession.notes.definitions.map((d) => d.term).slice(0, 3),
      fromQuizQuestion: {
        questionNumber: item.questionNumber,
        prompt: item.prompt,
        submittedAnswer: item.submittedAnswer,
        correctAnswer: item.correctAnswer,
        conceptTag: item.conceptTag,
        difficulty: item.difficulty,
      },
    });
    navigate('workspace');
  };

  const handleVisualizeQuestion = (item: EvaluatedQuestionResult) => {
    if (!activeSession) return;
    setVisualizerContext(
      buildVisualizerContextForQuestion(activeSession.topicTitle, item)
    );
    navigate('visualizer');
  };

  const handleOpenWorkspaceVisualizer = () => {
    const topicTitle = tutorLaunchContext?.topicTitle ?? 'Binary Search';
    const lower = topicTitle.toLowerCase();
    const lang = lower.includes('java')
      ? 'java'
      : lower.includes('python')
        ? 'python'
        : 'javascript';
    const preset = LANGUAGE_PRESETS[lang];
    setVisualizerContext({
      topicTitle,
      language: lang,
      code: preset.code,
      title: `${topicTitle} · ${preset.title}`,
    });
    navigate('visualizer');
  };

  const handleOpenPhilosophy = () => {
    setActiveModal({
      eyebrow: 'MINDMATE methodology',
      title: "Teach, Don't Tell",
      summary:
        'Effective technical mastery comes from active reasoning rather than passive reading. MINDMATE acts as a structured thinking partner.',
      items: [
        '1. Probe Intuition — Questions surface your current mental model before introducing notation.',
        '2. Surface Edge Cases — Prompted counterexamples help you catch boundary errors yourself.',
        '3. Consolidate — Summarize the invariant in your own words before moving on.',
      ],
      footerNote: 'MINDMATE · Pedagogy Overview',
    });
  };

  const handleSelectQuickAccess = (item: QuickAccessItem) => {
    setActiveModal({
      eyebrow: `${FEATURED_TOPIC.title} · Quick Access`,
      title: item.title,
      summary: item.description,
      items: item.highlights,
      footerNote: item.scopeNote,
    });
  };

  // Route 0B: Onboarding (New profile or editing existing profile)
  if (route === 'onboarding') {
    return (
      <OnboardingFlow
        initialProfile={isEditingProfile ? profile : null}
        prefill={onboardingPrefill}
        onBackToLogin={() => {
          setIsEditingProfile(false);
          navigate(isAuthenticated ? 'dashboard' : 'auth');
        }}
        onSaveProfile={handleSaveProfile}
      />
    );
  }

  // Route 0A: Welcome / Login
  if (!isAuthenticated || route === 'auth') {
    return (
      <AuthScreen
        existingProfile={profile}
        onSignIn={handleSignIn}
        onStartOnboarding={(prefill) => {
          setIsEditingProfile(false);
          setOnboardingPrefill(prefill);
          navigate('onboarding');
        }}
        onUseSampleStudent={handleUseSampleStudent}
      />
    );
  }

  // Route 7: MINDMATE Code Visualizer
  if (route === 'visualizer') {
    const fallbackPreset = LANGUAGE_PRESETS.java;
    const activeViz = visualizerContext ?? {
      topicTitle: 'Java',
      language: 'java',
      code: fallbackPreset.code,
      title: fallbackPreset.title,
    };
    return (
      <CodeVisualizerScreen
        key={`${activeViz.language}-${activeViz.title}`}
        launchContext={activeViz}
        onBack={() =>
          navigate(activeViz.questionContext && activeSession?.quizAttempt?.results ? 'results' : 'dashboard')
        }
        onAskTutor={handleAskTutorForQuestion}
        onRetrySimilar={
          activeSession?.questionBank
            ? () => {
                updateSession(activeSession.sessionId, (prev) => ({
                  ...prev,
                  quizAttempt: null,
                }));
                navigate('question-bank');
              }
            : undefined
        }
      />
    );
  }

  // Route 2: AI Tutoring Workspace
  if (route === 'workspace') {
    return (
      <TutoringWorkspace
        launchContext={tutorLaunchContext}
        topicNotes={activeSession?.notes ?? null}
        onReturnToDashboard={() => navigate('dashboard')}
        onOpenVisualizer={handleOpenWorkspaceVisualizer}
      />
    );
  }

  // Route 3: Study Notes
  if (route === 'notes' && activeSession) {
    return (
      <StudyNotesScreen
        session={activeSession}
        isBusy={isBusy}
        onReturnToDashboard={() => navigate('dashboard')}
        onToggleSaveNotes={() =>
          updateSession(activeSession.sessionId, (prev) => ({
            ...prev,
            notesSaved: !prev.notesSaved,
          }))
        }
        onToggleCompleteNotes={() =>
          updateSession(activeSession.sessionId, (prev) => ({
            ...prev,
            notesCompleted: !prev.notesCompleted,
            stage: !prev.notesCompleted ? 'notes_completed' : 'notes_ready',
          }))
        }
        onStartPractice={handleStartPracticeFromNotes}
        onStartQuizFlow={() => {
          void handlePrepareQuestionBank();
        }}
      />
    );
  }

  // Route 4: Question Bank Overview
  if (route === 'question-bank' && activeSession?.questionBank) {
    return (
      <QuestionBankScreen
        bank={activeSession.questionBank}
        hasInProgressQuiz={Boolean(
          activeSession.quizAttempt && !activeSession.quizAttempt.submittedAt
        )}
        onBackToNotes={() => navigate('notes')}
        onStartQuiz={handleStartOrResumeQuiz}
      />
    );
  }

  // Route 5: Interactive Quiz (Sanitized questions — zero pre-submission answers)
  if (
    route === 'quiz' &&
    activeSession?.questionBank &&
    activeSession.quizAttempt &&
    !activeSession.quizAttempt.submittedAt
  ) {
    const sanitizedQuestions = sanitizeQuestionsForActiveQuiz(
      activeSession.questionBank.questions
    );
    return (
      <InteractiveQuizScreen
        topicTitle={activeSession.topicTitle}
        questions={sanitizedQuestions}
        answers={activeSession.quizAttempt.answers}
        startedAtIso={activeSession.quizAttempt.startedAt}
        durationSecondsLimit={activeSession.quizAttempt.durationSecondsLimit}
        onSaveAnswer={handleSaveQuizAnswer}
        onSubmitQuiz={handleSubmitQuiz}
        onExitToBank={() => navigate('question-bank')}
      />
    );
  }

  // Route 6: Post-Submission Results & Review
  if (route === 'results' && activeSession?.quizAttempt?.results) {
    return (
      <QuizResultsScreen
        topicTitle={activeSession.topicTitle}
        results={activeSession.quizAttempt.results}
        onReturnToDashboard={() => navigate('dashboard')}
        onReturnToNotes={() => navigate('notes')}
        onPracticeAgain={() => {
          updateSession(activeSession.sessionId, (prev) => ({
            ...prev,
            quizAttempt: null,
          }));
          navigate('question-bank');
        }}
        onAskTutorForQuestion={handleAskTutorForQuestion}
        onVisualizeQuestion={handleVisualizeQuestion}
      />
    );
  }

  // Route 1: Personalized Learning Dashboard
  const navUser = toTopNavUser(profile!);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      <TopNav
        user={navUser}
        studentProfile={profile}
        onOpenPhilosophy={handleOpenPhilosophy}
        onEditProfile={() => {
          setIsEditingProfile(true);
          navigate('onboarding');
        }}
        onSignOut={handleSignOut}
      />

      <main id="main-content" className="dashboard-main">
        <div className="dashboard-container">
          <WelcomeSection user={navUser} />

          <TopicSearchBar
            profile={profile!}
            isLoading={isBusy}
            onStartTopic={(topic) => {
              void handleStartTopic(topic);
            }}
          />

          <FeaturedLearningCard
            topic={FEATURED_TOPIC}
            onStartLearning={() => {
              setTutorLaunchContext(null);
              navigate('workspace');
            }}
          />

          <LearningSessionsBand
            sessions={sessions}
            onOpenSession={handleOpenExistingSession}
          />

          <div className="dashboard-grid">
            <LearningOverview overview={LEARNING_OVERVIEW} />
            <QuickAccess
              items={QUICK_ACCESS_ITEMS}
              onSelectItem={handleSelectQuickAccess}
            />
          </div>
        </div>
      </main>

      <DetailModal
        isOpen={activeModal !== null}
        eyebrow={activeModal?.eyebrow ?? ''}
        title={activeModal?.title ?? ''}
        summary={activeModal?.summary ?? ''}
        items={activeModal?.items ?? []}
        footerNote={activeModal?.footerNote ?? ''}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}

export default App;
