import {
  BINARY_SEARCH_PROBLEM,
  DEFAULT_ASSISTANCE_LIMITS,
} from '../data/binarySearchProblem';
import type {
  TutoringMessage,
  TutoringProblem,
  TutoringRun,
  TutoringService,
  TutoringServiceResult,
  VisualLearningContext,
} from '../types/tutoring';

const PREVIEW_DELAY_MS = 220;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatTime(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function createInitialVisualContext(
  problem: TutoringProblem
): VisualLearningContext | undefined {
  if (!problem.sampleArray || problem.sampleArray.length === 0) {
    return undefined;
  }
  const high = problem.sampleArray.length - 1;
  return {
    topicId: problem.id,
    arrayValues: problem.sampleArray,
    target: problem.sampleTarget ?? problem.sampleArray[Math.floor(high / 2)],
    lowIndex: 0,
    midIndex: Math.floor(high / 2),
    highIndex: high,
    focusStage: 'midpoint',
  };
}

function buildGenericGuidedFollowUp(
  turnNumber: number,
  learnerText: string,
  problem: TutoringProblem
): TutoringMessage {
  const qCtx = problem.fromQuizQuestion;
  const concept = qCtx?.conceptTag ?? problem.topic;
  const normalized = learnerText.toLowerCase();
  const seemsUnsure =
    normalized.includes("don't know") ||
    normalized.includes('not sure') ||
    normalized.includes('confused') ||
    normalized.length < 12;

  if (turnNumber === 1) {
    const lead = seemsUnsure
      ? `No problem—let us break ${concept} down into its core mechanism first.`
      : `Good starting intuition on ${concept}. Let us sharpen that against the underlying rule.`;

    return {
      id: createId('tutor'),
      role: 'tutor',
      kind: 'question',
      label: 'Guided inquiry · Step 02',
      body: qCtx
        ? `${lead}\n\nLook closely at the concept behind Q${qCtx.questionNumber} (${qCtx.conceptTag}): what rule or invariant separates a valid answer from a common misconception here?`
        : `${lead}\n\nNow test your model on ${problem.topic}: if a core precondition or boundary changes slightly (e.g., an empty input, extreme value, or off-by-one case), what happens to your approach?`,
      createdAt: formatTime(),
    };
  }

  if (turnNumber === 2) {
    return {
      id: createId('tutor'),
      role: 'tutor',
      kind: 'question',
      label: 'Guided inquiry · Step 03',
      body: qCtx
        ? `You are zeroing in on it. Using that insight, how would you now re-evaluate Q${qCtx.questionNumber} ("${qCtx.prompt}") in your own words?`
        : `Well reasoned. For your final turn in this run, summarize in 1–2 sentences why ${problem.topic} behaves this way and one mistake you will watch out for next time.`,
      createdAt: formatTime(),
    };
  }

  return {
    id: createId('tutor'),
    role: 'tutor',
    kind: 'system_notice',
    label: 'Run complete · 3 of 3 turns used',
    body: `You have completed all 3 guided turns for this run on ${problem.topic}. Click Show Solution below to compare your reasoning against the full step-by-step explanation, or start a New Run to practice again.`,
    createdAt: formatTime(),
  };
}

function buildBinarySearchFollowUp(
  turnNumber: number,
  learnerText: string,
  problem: TutoringProblem
): { message: TutoringMessage; visual?: VisualLearningContext } {
  const normalized = learnerText.toLowerCase();
  const baseVisual = createInitialVisualContext(problem);

  if (turnNumber === 1) {
    const mentionedMiddle =
      normalized.includes('mid') ||
      normalized.includes('middle') ||
      normalized.includes('half') ||
      normalized.includes('center') ||
      normalized.includes('4') ||
      normalized.includes('23');

    const acknowledgment = mentionedMiddle
      ? 'Good instinct. Checking the midpoint first splits the sorted array into two equal halves around index 4 (value 23).'
      : 'Let us test that against the sorted property. Checking an extreme or scanning one by one only rules out a single element, whereas checking the middle element (index 4, value 23) gives us information about an entire half at once.';

    return {
      message: {
        id: createId('tutor'),
        role: 'tutor',
        kind: 'question',
        label: 'Guided inquiry · Step 02',
        body: `${acknowledgment}\n\nSuppose instead we were searching for target = 42 in A = [4, 9, 14, 19, 23, 31, 42, 58, 67], and we just saw A[mid] = 23. Since 23 < 42, which indices can we safely rule out, and what should our new low bound become?`,
        createdAt: formatTime(),
      },
      visual: baseVisual
        ? {
            ...baseVisual,
            target: 42,
            lowIndex: 5,
            midIndex: 6,
            highIndex: 8,
            focusStage: 'narrowing',
          }
        : undefined,
    };
  }

  if (turnNumber === 2) {
    const mentionedPlusOne =
      normalized.includes('mid + 1') ||
      normalized.includes('mid+1') ||
      normalized.includes('5') ||
      normalized.includes('right') ||
      normalized.includes('above') ||
      normalized.includes('greater');

    const acknowledgment = mentionedPlusOne
      ? 'Exactly right — everything from index 0 through mid (index 4) is less than or equal to 23, so low advances to mid + 1 (index 5), never leaving 4 inside the active window.'
      : 'Notice why low = mid + 1 matters: since A[mid] is strictly smaller than the target, mid itself cannot be the answer. Excluding mid ensures the search interval [low, high] always gets strictly smaller.';

    return {
      message: {
        id: createId('tutor'),
        role: 'tutor',
        kind: 'question',
        label: 'Guided inquiry · Step 03',
        body: `${acknowledgment}\n\nFinal question for this run: what happens when a target is NOT in the array (for example, target = 20)? How do low and high behave on the last iteration so the algorithm knows to stop?`,
        createdAt: formatTime(),
      },
      visual: baseVisual
        ? {
            ...baseVisual,
            target: 20,
            lowIndex: 4,
            midIndex: 3,
            highIndex: 3,
            focusStage: 'termination',
          }
        : undefined,
    };
  }

  const mentionedCross =
    normalized.includes('cross') ||
    normalized.includes('low > high') ||
    normalized.includes('empty') ||
    normalized.includes('while') ||
    normalized.includes('-1');

  const closingGuidance = mentionedCross
    ? 'Strong reasoning. When low crosses past high (low > high), the candidate range [low, high] is empty, proving the target cannot exist anywhere in the sorted array.'
    : 'That brings us to the termination invariant: because every non-matching step moves low up to mid + 1 or high down to mid - 1, eventually low > high when the target is absent, meaning the candidate window is empty.';

  return {
    message: {
      id: createId('tutor'),
      role: 'tutor',
      kind: 'system_notice',
      label: 'Run complete · 3 of 3 turns used',
      body: `${closingGuidance}\n\nYou have completed all 3 guided turns for this run. Review the full step-by-step solution below whenever you are ready, or start a New Run to practice from the beginning.`,
      createdAt: formatTime(),
    },
    visual: baseVisual
      ? {
          ...baseVisual,
          focusStage: 'complete',
        }
      : undefined,
  };
}

/**
 * Local Guided Preview implementation of TutoringService.
 * Clearly marked as preview behavior (run.isPreviewMode = true) until
 * replaced by a secure backend API endpoint enforcing limits and AI calls.
 */
export const localTutoringService: TutoringService = {
  async startRun(problem: TutoringProblem = BINARY_SEARCH_PROBLEM, runNumber = 1) {
    await delay(120);

    const isDefaultBinarySearch =
      problem.id === 'binary-search' && !problem.fromQuizQuestion;

    let openingMessage: TutoringMessage;
    if (isDefaultBinarySearch) {
      openingMessage = {
        id: createId('tutor'),
        role: 'tutor',
        kind: 'intro',
        label: 'Guided inquiry · Step 01',
        body:
          'We are exploring Binary Search on a sorted array: A = [4, 9, 14, 19, 23, 31, 42, 58, 67].\n\nBefore writing any code: if you are allowed to inspect just one element first to locate a target, which position gives you the most leverage—and what does comparing against that element tell you?',
        codeSnippet: 'A = [4, 9, 14, 19, 23, 31, 42, 58, 67]  // indices 0..8',
        createdAt: formatTime(),
      };
    } else if (problem.fromQuizQuestion) {
      const q = problem.fromQuizQuestion;
      openingMessage = {
        id: createId('tutor'),
        role: 'tutor',
        kind: 'intro',
        label: `Guided inquiry · Q${q.questionNumber} (${q.conceptTag})`,
        body: `Let us work through Question ${q.questionNumber} together without jumping straight to the answer.\n\nPrompt: "${q.prompt}"\n\nFirst, what part of this question felt uncertain or what assumption led to your initial answer (${q.submittedAnswer || 'left unanswered'})?`,
        createdAt: formatTime(),
      };
    } else {
      openingMessage = {
        id: createId('tutor'),
        role: 'tutor',
        kind: 'intro',
        label: 'Guided inquiry · Step 01',
        body: `Welcome to your guided practice session on ${problem.topic}.\n\nObjective: ${problem.learningObjective}\n\nTo start from first principles: in your own words, what is the core problem ${problem.topic} solves, and what key condition or rule makes it work?`,
        createdAt: formatTime(),
      };
    }

    const run: TutoringRun = {
      runId: createId('run'),
      runNumber,
      topicId: problem.id,
      status: 'active',
      limits: { ...DEFAULT_ASSISTANCE_LIMITS },
      usage: {
        learnerTurnsUsed: 0,
        hintsUsed: 0,
        clarificationsUsed: 0,
      },
      messages: [openingMessage],
      visualContext: createInitialVisualContext(problem),
      solutionRevealed: false,
      isPreviewMode: true,
    };

    return { run };
  },

  async submitLearnerTurn(
    run: TutoringRun,
    problem: TutoringProblem,
    learnerText: string
  ): Promise<TutoringServiceResult> {
    const trimmed = learnerText.trim();
    if (!trimmed) {
      return {
        run,
        error: 'Enter your reasoning before sending a response.',
      };
    }

    if (run.status !== 'active') {
      return {
        run,
        error: 'This learning run has ended. Start a new run to continue.',
      };
    }

    if (run.usage.learnerTurnsUsed >= run.limits.maxLearnerTurns) {
      return {
        run: { ...run, status: 'ended_turn_limit' },
        error: 'Turn limit reached for this run. Reveal the solution or start a new run.',
      };
    }

    await delay(PREVIEW_DELAY_MS);

    const nextTurnCount = run.usage.learnerTurnsUsed + 1;
    const learnerMessage: TutoringMessage = {
      id: createId('learner'),
      role: 'learner',
      kind: 'guidance',
      label: `Turn ${nextTurnCount} of ${run.limits.maxLearnerTurns}`,
      body: trimmed,
      createdAt: formatTime(),
    };

    const isDefaultBinarySearch =
      problem.id === 'binary-search' && !problem.fromQuizQuestion;

    let tutorReply: TutoringMessage;
    let nextVisual = run.visualContext;

    if (isDefaultBinarySearch) {
      const followUp = buildBinarySearchFollowUp(nextTurnCount, trimmed, problem);
      tutorReply = followUp.message;
      nextVisual = followUp.visual;
    } else {
      tutorReply = buildGenericGuidedFollowUp(nextTurnCount, trimmed, problem);
    }

    const nextStatus =
      nextTurnCount >= run.limits.maxLearnerTurns ? 'ended_turn_limit' : 'active';

    return {
      run: {
        ...run,
        status: nextStatus,
        usage: {
          ...run.usage,
          learnerTurnsUsed: nextTurnCount,
        },
        messages: [...run.messages, learnerMessage, tutorReply],
        visualContext: nextVisual,
      },
    };
  },

  async requestHint(
    run: TutoringRun,
    problem: TutoringProblem
  ): Promise<TutoringServiceResult> {
    if (run.status !== 'active') {
      return {
        run,
        error: 'Hints are unavailable after a run has ended.',
      };
    }

    if (run.usage.hintsUsed >= run.limits.maxHints) {
      return {
        run,
        error: 'All hints for this run have already been used.',
      };
    }

    await delay(PREVIEW_DELAY_MS);

    const nextHintCount = run.usage.hintsUsed + 1;
    let hintText: string;

    if (problem.id === 'binary-search' && !problem.fromQuizQuestion) {
      hintText =
        nextHintCount === 1
          ? 'Think about information gain: because the array is sorted, any single value you inspect partitions the remaining elements into those strictly smaller on the left and strictly larger on the right. Which single index balances both sides evenly?'
          : 'Once A[mid] is ruled out, check whether the midpoint itself should remain inside [low, high]. Moving low to mid + 1 (or high to mid - 1) guarantees the interval shrinks by at least one element even on a 2-element slice.';
    } else if (problem.fromQuizQuestion) {
      hintText =
        nextHintCount === 1
          ? problem.fromQuizQuestion.guidedHint
          : `Focus on the core rule behind "${problem.fromQuizQuestion.conceptTag}". Test your current assumption against the smallest concrete example.`;
    } else {
      hintText =
        nextHintCount === 1
          ? `Identify the main precondition that ${problem.topic} relies on—what guarantee breaks if that precondition is ignored?`
          : `Trace ${problem.topic} on a tiny 2- or 3-item example and verify what changes at each step.`;
    }

    const hintMessage: TutoringMessage = {
      id: createId('hint'),
      role: 'tutor',
      kind: 'hint',
      label: `Hint ${nextHintCount} of ${run.limits.maxHints}`,
      body: hintText,
      createdAt: formatTime(),
    };

    return {
      run: {
        ...run,
        usage: {
          ...run.usage,
          hintsUsed: nextHintCount,
        },
        messages: [...run.messages, hintMessage],
      },
    };
  },

  async requestClarification(
    run: TutoringRun,
    problem: TutoringProblem
  ): Promise<TutoringServiceResult> {
    if (run.status !== 'active') {
      return {
        run,
        error: 'Clarifications are unavailable after a run has ended.',
      };
    }

    if (run.usage.clarificationsUsed >= run.limits.maxClarifications) {
      return {
        run,
        error: 'You have already used the 1 clarification available in this run.',
      };
    }

    await delay(PREVIEW_DELAY_MS);

    const clarificationBody =
      problem.id === 'binary-search' && !problem.fromQuizQuestion
        ? 'In plain terms, low and high are just index bookmarks marking the slice of the array still worth checking. When we say "discard the left half," we do not delete elements—we simply move the low bookmark past mid (low = mid + 1) so future steps ignore everything at or left of mid.'
        : `In simple terms: focus on the single invariant that keeps ${problem.topic} predictable. Instead of memorizing rules, ask what must stay true before and after each step on a small concrete example.`;

    const clarificationMessage: TutoringMessage = {
      id: createId('clarification'),
      role: 'tutor',
      kind: 'clarification',
      label: 'Clarification · 1 of 1',
      body: clarificationBody,
      createdAt: formatTime(),
    };

    return {
      run: {
        ...run,
        usage: {
          ...run.usage,
          clarificationsUsed: run.usage.clarificationsUsed + 1,
        },
        messages: [...run.messages, clarificationMessage],
      },
    };
  },

  async revealSolution(
    run: TutoringRun,
    problem: TutoringProblem
  ): Promise<TutoringServiceResult> {
    if (run.status === 'ended_solution') {
      return { run };
    }

    await delay(140);

    const solutionNotice: TutoringMessage = {
      id: createId('solution'),
      role: 'tutor',
      kind: 'system_notice',
      label: 'Solution revealed · Run ended',
      body: `The complete explanation for ${problem.topic} is shown below. Further learner turns are locked for this run; start a New Run whenever you want to practice again.`,
      createdAt: formatTime(),
    };

    return {
      run: {
        ...run,
        status: 'ended_solution',
        solutionRevealed: true,
        visualContext: run.visualContext
          ? {
              ...run.visualContext,
              focusStage: 'complete',
            }
          : undefined,
        messages: [...run.messages, solutionNotice],
      },
    };
  },
};
