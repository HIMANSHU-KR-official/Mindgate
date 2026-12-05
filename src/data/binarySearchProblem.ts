import type {
  AssistanceLimits,
  TutoringProblem,
  TutoringSolution,
} from '../types/tutoring';

export const DEFAULT_ASSISTANCE_LIMITS: AssistanceLimits = {
  maxLearnerTurns: 3,
  maxHints: 2,
  maxClarifications: 1,
};

export const BINARY_SEARCH_PROBLEM: TutoringProblem = {
  id: 'binary-search',
  topic: 'Binary Search',
  category: 'Data Structures & Algorithms',
  learningObjective: 'Understand binary search on sorted arrays.',
  understandingGoals: [
    'Why sorted order permits eliminating half the remaining search space after a single comparison.',
    'How low, mid, and high boundaries update without skipping valid candidates.',
    'When the search loop terminates if the target is absent.',
  ],
  problemStatement:
    'Given a sorted array of distinct integers A and a target value, reason through how to locate the target index in logarithmic time—or determine that it is not present.',
  constraints: [
    'Input array A is sorted in ascending order',
    'O(1) random index access on A[0..n-1]',
    'Target may or may not exist in A',
  ],
  prerequisites: ['Sorted Arrays', '0-Based Indexing', 'Loop Invariants'],
  sampleArray: [4, 9, 14, 19, 23, 31, 42, 58, 67],
  sampleTarget: 23,
};

export const BINARY_SEARCH_SOLUTION: TutoringSolution = {
  coreInsight:
    'Because the array is sorted, comparing the target against the middle element A[mid] tells you immediately which half of the interval [low, high] can no longer contain the target.',
  whyItWorks:
    'At the start of every iteration, we preserve the loop invariant: if the target exists anywhere in A, its index lies inside [low, high]. Each comparison strictly shrinks the interval size by at least half (low = mid + 1 or high = mid - 1), guaranteeing termination in at most floor(log2 n) + 1 steps.',
  steps: [
    {
      step: '01',
      title: 'Initialize inclusive bounds',
      explanation:
        'Set low = 0 and high = A.length - 1 so the candidate search space covers the entire array.',
    },
    {
      step: '02',
      title: 'Inspect the midpoint',
      explanation:
        'While low <= high, compute mid = low + Math.floor((high - low) / 2) to split the active interval safely.',
    },
    {
      step: '03',
      title: 'Discard the impossible half',
      explanation:
        'If A[mid] === target, return mid. If A[mid] < target, all indices <= mid are too small, so set low = mid + 1. Otherwise set high = mid - 1.',
    },
    {
      step: '04',
      title: 'Handle absence cleanly',
      explanation:
        'When low > high, the candidate interval [low, high] is empty, proving the target is not in A; return -1.',
    },
  ],
  code: `function binarySearch(nums: number[], target: number): number {
  let low = 0;
  let high = nums.length - 1;

  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);

    if (nums[mid] === target) {
      return mid;
    }

    if (nums[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return -1;
}`,
  complexitySummary: 'Time: O(log n) worst-case · Space: O(1) auxiliary',
  edgeCases: [
    'Empty array (high starts at -1, loop skips immediately and returns -1)',
    'Single-element array (low <= high ensures index 0 is checked)',
    'Target smaller than A[0] or larger than A[n - 1] (bounds cross cleanly)',
  ],
};
