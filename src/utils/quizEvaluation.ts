import type {
  EvaluatedQuestionResult,
  QuestionBankSet,
  QuestionDifficulty,
  QuizQuestion,
  QuizResultsSummary,
} from '../types/platform';

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function evaluateSingleQuestion(
  question: QuizQuestion,
  rawAnswer: string | undefined
): EvaluatedQuestionResult {
  const submitted = (rawAnswer ?? '').trim();
  const isAnswered = submitted.length > 0;
  let isCorrect = false;

  if (isAnswered) {
    if (question.type === 'mcq') {
      isCorrect = normalizeText(submitted) === normalizeText(question.correctAnswer);
    } else if (question.acceptableKeywords && question.acceptableKeywords.length > 0) {
      const normalizedSubmission = normalizeText(submitted);
      const exactMatch =
        normalizedSubmission === normalizeText(question.correctAnswer);

      if (question.type === 'output' || question.type === 'short_answer') {
        isCorrect =
          exactMatch ||
          question.acceptableKeywords.some((kw) =>
            normalizedSubmission.includes(normalizeText(kw))
          );
      } else {
        // Conceptual & coding: check for substantive match against expected keywords
        const matchedCount = question.acceptableKeywords.filter((kw) =>
          normalizedSubmission.includes(normalizeText(kw))
        ).length;
        const threshold = Math.min(2, question.acceptableKeywords.length);
        isCorrect = exactMatch || (submitted.length >= 12 && matchedCount >= threshold);
      }
    } else {
      isCorrect = normalizeText(submitted) === normalizeText(question.correctAnswer);
    }
  }

  return {
    questionId: question.id,
    questionNumber: question.number,
    difficulty: question.difficulty,
    type: question.type,
    conceptTag: question.conceptTag,
    prompt: question.prompt,
    codeSnippet: question.codeSnippet,
    options: question.options,
    submittedAnswer: submitted,
    correctAnswer: question.correctAnswer,
    isCorrect,
    isAnswered,
    explanation: question.explanation,
    coreConceptBehind: question.coreConceptBehind,
    guidedHint: question.guidedHint,
    deeperExplanation: question.deeperExplanation,
  };
}

export function evaluateQuizAttempt(
  bank: QuestionBankSet,
  answers: Record<string, string>,
  startedAtIso: string,
  submittedAtIso: string
): QuizResultsSummary {
  const evaluatedItems = bank.questions.map((q) =>
    evaluateSingleQuestion(q, answers[q.id])
  );

  const totalQuestions = evaluatedItems.length;
  const attemptedCount = evaluatedItems.filter((item) => item.isAnswered).length;
  const correctCount = evaluatedItems.filter((item) => item.isCorrect).length;
  const incorrectCount = totalQuestions - correctCount;
  const accuracyPercent =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  const elapsedMs = Math.max(
    1000,
    new Date(submittedAtIso).getTime() - new Date(startedAtIso).getTime()
  );
  const timeTakenSeconds = Math.round(elapsedMs / 1000);

  const difficulties: QuestionDifficulty[] = ['Easy', 'Medium', 'Hard', 'Advanced'];
  const difficultyBreakdown = difficulties.map((difficulty) => {
    const bucket = evaluatedItems.filter((item) => item.difficulty === difficulty);
    return {
      difficulty,
      total: bucket.length,
      correct: bucket.filter((item) => item.isCorrect).length,
    };
  });

  const conceptStats = new Map<string, { total: number; correct: number }>();
  for (const item of evaluatedItems) {
    const prev = conceptStats.get(item.conceptTag) ?? { total: 0, correct: 0 };
    conceptStats.set(item.conceptTag, {
      total: prev.total + 1,
      correct: prev.correct + (item.isCorrect ? 1 : 0),
    });
  }

  const strongConcepts: string[] = [];
  const weakConcepts: string[] = [];

  for (const [concept, stats] of conceptStats.entries()) {
    if (stats.correct === stats.total) {
      strongConcepts.push(concept);
    } else {
      weakConcepts.push(concept);
    }
  }

  const questionsToReview = evaluatedItems
    .filter((item) => !item.isCorrect)
    .map((item) => item.questionNumber);

  const recommendations: string[] = [];
  if (weakConcepts.length > 0) {
    recommendations.push(
      `Revisit ${weakConcepts.slice(0, 3).join(', ')} in the Study Notes before retrying.`
    );
  }
  if (questionsToReview.length > 0) {
    recommendations.push(
      `Open the AI Tutor ("Teach, Don't Tell") on Question ${questionsToReview[0]} to trace the reasoning step by step.`
    );
  }
  if (attemptedCount < totalQuestions) {
    recommendations.push(
      `${totalQuestions - attemptedCount} question(s) were left unanswered—practice pacing with a fresh attempt.`
    );
  }
  if (recommendations.length === 0) {
    recommendations.push(
      `All ${totalQuestions} questions answered accurately. Try an Advanced variant or explore a new topic.`
    );
  }

  return {
    totalQuestions,
    attemptedCount,
    correctCount,
    incorrectCount,
    accuracyPercent,
    timeTakenSeconds,
    difficultyBreakdown,
    strongConcepts,
    weakConcepts,
    questionsToReview,
    recommendations,
    evaluatedItems,
  };
}

export function formatDurationSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
