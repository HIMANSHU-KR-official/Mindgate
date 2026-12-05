import {
  JAVA_ARRAYS_QUESTIONS,
  JAVA_DATA_TYPES_QUESTIONS,
  PYTHON_LOOPS_QUESTIONS,
  buildQuestionList,
} from '../data/questionsProgramming';
import {
  BINARY_SEARCH_QUESTIONS,
  DBMS_NORMALIZATION_QUESTIONS,
  OS_SCHEDULING_QUESTIONS,
} from '../data/questionsSystems';
import type {
  ActiveQuizQuestion,
  QuestionBankSet,
  QuestionDifficulty,
  QuestionType,
  QuizQuestion,
  TopicResearchNotes,
} from '../types/platform';

const CURATED_BANKS: Record<string, QuizQuestion[]> = {
  'java-data-types': JAVA_DATA_TYPES_QUESTIONS,
  'java-arrays': JAVA_ARRAYS_QUESTIONS,
  'python-loops': PYTHON_LOOPS_QUESTIONS,
  'binary-search': BINARY_SEARCH_QUESTIONS,
  'operating-system-scheduling': OS_SCHEDULING_QUESTIONS,
  'dbms-normalization': DBMS_NORMALIZATION_QUESTIONS,
};

function buildCustomTopicQuestions(notes: TopicResearchNotes): QuizQuestion[] {
  const t = notes.topicTitle;
  return buildQuestionList(notes.slug || 'custom', [
    // Easy (6)
    {
      d: 'Easy', t: 'mcq', tag: 'Core Purpose',
      p: `What is the primary goal when learning and applying ${t}?`,
      opts: [
        `Understanding the problem ${t} solves, its preconditions, and how to trace it cleanly`,
        `Memorizing syntax without checking preconditions`,
        `Applying ${t} blindly regardless of input constraints`,
        `Avoiding edge-case validation`,
      ],
      ans: `Understanding the problem ${t} solves, its preconditions, and how to trace it cleanly`,
      exp: `First-principles mastery of ${t} starts with knowing when it applies and why its mechanism works.`,
      concept: `Purpose and preconditions of ${t}`,
      hint: `Focus on why ${t} exists and what preconditions it expects.`,
    },
    {
      d: 'Easy', t: 'short_answer', tag: 'Key Invariant',
      p: `In 1 phrase, what must remain true throughout every valid step of ${t}?`,
      ans: 'The core invariant',
      kw: ['invariant', 'condition', 'assumption', 'property'],
      exp: `Every reliable technique in ${t} preserves a core invariant from initialization through completion.`,
      concept: `${t} invariant`,
      hint: `What property stays true before and after each step?`,
    },
    {
      d: 'Easy', t: 'mcq', tag: 'Boundary Awareness',
      p: `Which inputs should you check first when testing an example of ${t}?`,
      opts: [
        'Only medium-sized typical inputs',
        'Empty, single-item, minimum, and maximum boundary inputs',
        'Random unverified outputs',
        'Only inputs already known to succeed',
      ],
      ans: 'Empty, single-item, minimum, and maximum boundary inputs',
      exp: `Edge inputs reveal off-by-one and precondition assumptions quickly in ${t}.`,
      concept: 'Boundary case testing',
      hint: `Think of the smallest or extreme inputs where assumptions break.`,
    },
    {
      d: 'Easy', t: 'conceptual', tag: 'Plain-Language Definition',
      p: `Explain in 1–2 simple sentences what problem ${t} solves.`,
      ans: `${t} provides a structured mechanism to organize, transform, or reason about inputs under defined constraints.`,
      kw: ['problem', 'solve', 'input', 'step', 'constraint'],
      exp: `Putting ${t} into your own plain words verifies foundational comprehension before details.`,
      concept: `Conceptual framing of ${t}`,
      hint: `Imagine explaining ${t} to a classmate in two sentences without jargon.`,
    },
    {
      d: 'Easy', t: 'mcq', tag: 'Verification Strategy',
      p: `What is the most effective way to verify your understanding of ${t} before moving to complex problems?`,
      opts: [
        `Hand-tracing a small 3–5 item example step by step`,
        `Skipping examples and reading only high-level summaries`,
        `Memorizing final answers without tracing`,
        `Ignoring failed test cases`,
      ],
      ans: `Hand-tracing a small 3–5 item example step by step`,
      exp: `Tracing a small concrete example reveals how state changes at every step.`,
      concept: 'Concrete hand-tracing',
      hint: `Think about making abstract rules visible on a tiny example.`,
    },
    {
      d: 'Easy', t: 'short_answer', tag: 'Precondition Check',
      p: `What happens when a required precondition of ${t} is violated by an input?`,
      ans: 'The result becomes unreliable or incorrect',
      kw: ['wrong', 'incorrect', 'fail', 'error', 'unreliable', 'break'],
      exp: `Preconditions define the contract under which ${t} guarantees correct behavior.`,
      concept: 'Precondition contract',
      hint: `Can the method still guarantee its normal output if its assumptions fail?`,
    },
    // Medium (6)
    {
      d: 'Medium', t: 'conceptual', tag: 'Mechanism Trace',
      p: `Walk through the key transition that happens on a nominal input in ${t}.`,
      ans: `Each step in ${t} inspects current state, checks its condition, and updates state closer to termination.`,
      kw: ['state', 'step', 'update', 'condition'],
      exp: `Tracing state transitions shows why ${t} makes steady progress rather than looping indefinitely.`,
      concept: `Step-by-step state transition in ${t}`,
      hint: `Describe what changes from step k to step k+1.`,
    },
    {
      d: 'Medium', t: 'mcq', tag: 'Common Misconception',
      p: `Which mistake most commonly undermines beginners applying ${t}?`,
      opts: [
        'Verifying prerequisites upfront',
        'Memorizing steps mechanically without checking boundary conditions',
        'Testing small concrete cases',
        'Comparing trade-offs against baseline alternatives',
      ],
      ans: 'Memorizing steps mechanically without checking boundary conditions',
      exp: `Mechanical memorization breaks down as soon as inputs differ slightly from memorized templates.`,
      concept: 'Avoiding rote memorization',
      hint: `Which habit fails when an unfamiliar edge case appears?`,
    },
    {
      d: 'Medium', t: 'short_answer', tag: 'Baseline Comparison',
      p: `Why is it useful to compare ${t} against a simpler baseline approach?`,
      ans: 'To understand its trade-offs in clarity, cost, and constraints',
      kw: ['trade-off', 'compare', 'cost', 'complexity', 'benefit'],
      exp: `Comparing against a naive baseline clarifies what extra assumption ${t} uses and what gain it achieves.`,
      concept: 'Trade-off analysis',
      hint: `What do you learn by contrasting an optimized approach with a brute-force one?`,
    },
    {
      d: 'Medium', t: 'conceptual', tag: 'Termination Reasoning',
      p: `How do you confirm that a procedure using ${t} will always terminate rather than stall?`,
      ans: 'Verify that every step strictly advances toward a finite stopping condition.',
      kw: ['progress', 'stop', 'finite', 'terminat', 'condition'],
      exp: `Guaranteed termination requires a bounded measure that strictly improves on every iteration.`,
      concept: 'Termination guarantee',
      hint: `What prevents an iterative or recursive process from running forever?`,
    },
    {
      d: 'Medium', t: 'mcq', tag: 'Debugging Mindset',
      p: `If an implementation of ${t} fails on a single-element input, what is the most likely cause?`,
      opts: [
        'Strict vs. inclusive boundary condition (< vs. <=)',
        'Excessive comments in the code',
        'Using descriptive variable names',
        'Running on too small an input',
      ],
      ans: 'Strict vs. inclusive boundary condition (< vs. <=)',
      exp: 'Off-by-one boundary operators frequently skip single-element or endpoint cases.',
      concept: 'Off-by-one boundary diagnostics',
      hint: 'Compare < and <= on a 1-element range.',
    },
    {
      d: 'Medium', t: 'output', tag: 'Invariant Verification',
      p: `Suppose a state invariant in ${t} holds before step 1, and every step preserves it. Does it hold after step k for any finite k >= 1? (Answer Yes or No with 1-line reason)`,
      ans: 'Yes, by mathematical induction across finite steps',
      kw: ['yes', 'induction', 'step'],
      exp: 'Base case + preservation per step guarantees the invariant holds at termination.',
      concept: 'Inductive invariant reasoning',
      hint: 'Think of base case + inductive step.',
    },
    // Hard (5)
    {
      d: 'Hard', t: 'coding', tag: 'Edge-Case Guard',
      p: `Write a short pseudocode or function guard handling empty or invalid input safely before running ${t}.`,
      ans: 'if (!input || input.length === 0) return null;',
      kw: ['if', 'length', 'empty', 'return'],
      exp: 'Guarding empty/invalid inputs upfront prevents out-of-bounds or null failures inside the core loop.',
      concept: 'Defensive entry precondition guard',
      hint: 'Check length === 0 or null before indexing or transforming input.',
      deep: 'Early return guards keep the main logic shallow and prevent hidden assumptions.',
    },
    {
      d: 'Hard', t: 'conceptual', tag: 'Failure Mode Analysis',
      p: `Describe one scenario where ${t} would be the WRONG tool to choose, and what constraint makes another approach preferable.`,
      ans: `When ${t}'s core precondition is absent or maintenance cost exceeds lookup savings, a simpler baseline or alternative structure is preferable.`,
      kw: ['precondition', 'cost', 'alternative', 'overhead'],
      exp: 'Knowing when NOT to use a technique is as important as knowing how to implement it.',
      concept: 'Applicability boundaries',
      hint: 'Consider setup cost vs. frequency of use or violated preconditions.',
      deep: 'Every algorithm or design pattern trades assumptions for efficiency.',
    },
    {
      d: 'Hard', t: 'mcq', tag: 'Scaling Behavior',
      p: `As input size grows 100x, why is analyzing growth rate more reliable than timing a single small run of ${t}?`,
      opts: [
        'Small inputs hide asymptotic bottlenecks and constant-factor distortions',
        'Larger inputs always run faster',
        'Timing never depends on hardware',
        'Growth rate ignores preconditions',
      ],
      ans: 'Small inputs hide asymptotic bottlenecks and constant-factor distortions',
      exp: 'Asymptotic behavior dominates once inputs scale past small cache-resident sizes.',
      concept: 'Asymptotic vs. small-input performance',
      hint: 'Think about how O(n^2) and O(n log n) compare at n = 10 vs. n = 100,000.',
      deep: 'Combine asymptotic analysis with realistic benchmark sizes.',
    },
    {
      d: 'Hard', t: 'conceptual', tag: 'Counterexample Construction',
      p: `How do you construct a minimal counterexample to test a flawed claim about ${t}?`,
      ans: 'Pick the smallest input (size 1–3) that violates the hidden assumption or triggers a boundary branch.',
      kw: ['smallest', 'boundary', 'assumption', 'counterexample'],
      exp: 'Minimal counterexamples isolate the exact step where an invariant breaks without clutter.',
      concept: 'Minimal counterexample testing',
      hint: 'Should a counterexample be huge or as small as possible?',
      deep: 'Debugging on 2–3 items reveals root causes immediately.',
    },
    {
      d: 'Hard', t: 'coding', tag: 'Step Trace Annotation',
      p: `Write a small 3-step trace template (Input -> State Update -> Output) for ${t} on a concrete 3-item example.`,
      ans: 'Input: [a, b, c] -> Step 1: check invariant -> Step 2: update state -> Output: verified result',
      kw: ['input', 'step', 'output', 'state'],
      exp: 'Writing explicit state snapshots makes hidden assumptions visible.',
      concept: 'Structured execution tracing',
      hint: 'Track initial state, one intermediate transition, and final state.',
      deep: 'Trace tables help expose subtle mutations before running code.',
    },
    // Advanced (3) -> total 20 questions
    {
      d: 'Advanced', t: 'conceptual', tag: 'Design Trade-off',
      p: `How would you adapt ${t} if memory were tightly constrained compared to CPU time, or vice versa?`,
      ans: 'Trade auxiliary storage (caching/extra tables) against recomputation depending on which resource is the bottleneck.',
      kw: ['space', 'time', 'trade-off', 'memory'],
      exp: 'Time-space trade-offs appear across algorithms and systems whenever precomputation competes with memory limits.',
      concept: 'Time-space resource trade-offs',
      hint: 'Think about storing intermediate results vs. recomputing on demand.',
      deep: 'Always measure which constraint (RAM, CPU, I/O, latency) actually limits your workload.',
    },
    {
      d: 'Advanced', t: 'mcq', tag: 'Synthesis & Transfer',
      p: `What distinguishes deep conceptual mastery of ${t} from surface familiarity?`,
      opts: [
        'Ability to derive invariants from scratch, spot subtle counterexamples, and adapt to unfamiliar variants',
        'Remembering only one textbook example verbatim',
        'Ignoring edge cases during implementation',
        'Relying on hints for every step',
      ],
      ans: 'Ability to derive invariants from scratch, spot subtle counterexamples, and adapt to unfamiliar variants',
      exp: 'True understanding transfers across modified constraints and edge cases.',
      concept: 'Transferable first-principles mastery',
      hint: 'Think about how you handle a variant you have never seen before.',
      deep: 'This aligns directly with MINDMATE’s "Teach, Don’t Tell" philosophy.',
    },
    {
      d: 'Advanced', t: 'conceptual', tag: 'Teaching Back',
      p: `If you had to design one diagnostic question to test whether another student truly understands ${t}, what would you ask and why?`,
      ans: 'Ask them to predict and justify what fails on a boundary or precondition-violating case rather than reciting definitions.',
      kw: ['boundary', 'fail', 'why', 'edge', 'predict'],
      exp: 'Diagnostic edge-case questions reveal whether a learner grasps the underlying mechanism.',
      concept: 'Diagnostic reasoning check',
      hint: 'What kind of question cannot be answered by memorizing a definition?',
      deep: 'Socratic questions expose gaps gently and build lasting mental models.',
    },
  ]);
}

function summarizeBank(
  notes: TopicResearchNotes,
  questions: QuizQuestion[],
  isPreviewBank: boolean
): QuestionBankSet {
  const difficultyCounts: Record<QuestionDifficulty, number> = {
    Easy: 0,
    Medium: 0,
    Hard: 0,
    Advanced: 0,
  };
  const typeCounts: Record<QuestionType, number> = {
    mcq: 0,
    conceptual: 0,
    output: 0,
    short_answer: 0,
    coding: 0,
  };

  for (const item of questions) {
    difficultyCounts[item.difficulty] += 1;
    typeCounts[item.type] += 1;
  }

  return {
    topicTitle: notes.topicTitle,
    slug: notes.slug,
    totalQuestions: questions.length,
    estimatedMinutes: Math.max(15, Math.round(questions.length * 1.1)),
    difficultyCounts,
    typeCounts,
    questions,
    isPreviewBank,
  };
}

/**
 * Strips answers, hints, and explanations before passing questions into
 * the active quiz UI—guaranteeing zero pre-submission answer leakage.
 */
export function sanitizeQuestionsForActiveQuiz(
  questions: QuizQuestion[]
): ActiveQuizQuestion[] {
  return questions.map((item) => ({
    id: item.id,
    number: item.number,
    difficulty: item.difficulty,
    type: item.type,
    conceptTag: item.conceptTag,
    prompt: item.prompt,
    codeSnippet: item.codeSnippet,
    options: item.options,
  }));
}

export const questionBankService = {
  async generateForTopic(notes: TopicResearchNotes): Promise<QuestionBankSet> {
    await new Promise((resolve) => window.setTimeout(resolve, 180));

    const curated = CURATED_BANKS[notes.slug];
    if (curated) {
      return summarizeBank(notes, curated, true);
    }

    return summarizeBank(notes, buildCustomTopicQuestions(notes), true);
  },
};
