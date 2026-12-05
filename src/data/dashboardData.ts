export interface UserProfile {
  name: string;
  firstName: string;
  initials: string;
  role: string;
  track: string;
}

export interface ArrayCell {
  index: number;
  value: number;
  role?: 'low' | 'mid' | 'high';
}

export interface FeaturedTopic {
  category: string;
  title: string;
  learningObjective: string;
  description: string;
  estimatedDuration: string;
  complexity: string;
  instructionMode: string;
  sampleTarget: number;
  sampleArray: ArrayCell[];
}

export interface TopicCheckpoint {
  id: string;
  step: string;
  title: string;
  summary: string;
  status: 'Upcoming';
}

export interface LearningOverviewData {
  currentTopic: string;
  category: string;
  sessionStatus: 'Not Started';
  statusLabel: string;
  instructionMode: string;
  prerequisites: string[];
  estimatedTime: string;
  checkpoints: TopicCheckpoint[];
}

export type QuickAccessId = 'concept-notes' | 'practice-area' | 'learning-resources';

export interface QuickAccessItem {
  id: QuickAccessId;
  index: string;
  title: string;
  description: string;
  scopeNote: string;
  highlights: string[];
}

export const USER_PROFILE: UserProfile = {
  name: 'Aarav Mehta',
  firstName: 'Aarav',
  initials: 'AM',
  role: 'Engineering Learner',
  track: 'Data Structures & Algorithms',
};

export const FEATURED_TOPIC: FeaturedTopic = {
  category: 'Data Structures & Algorithms',
  title: 'Binary Search',
  learningObjective: 'Understand how Binary Search works on sorted arrays.',
  description:
    'Halve the search space on every comparison. Reason through midpoint selection, index boundaries, and loop termination on ordered sequences.',
  estimatedDuration: '20–25 min',
  complexity: 'O(log n) · O(1)',
  instructionMode: 'Socratic Inquiry',
  sampleTarget: 14,
  sampleArray: [
    { index: 0, value: 4, role: 'low' },
    { index: 1, value: 9 },
    { index: 2, value: 14 },
    { index: 3, value: 19 },
    { index: 4, value: 23, role: 'mid' },
    { index: 5, value: 31 },
    { index: 6, value: 42 },
    { index: 7, value: 58 },
    { index: 8, value: 67, role: 'high' },
  ],
};

export const LEARNING_OVERVIEW: LearningOverviewData = {
  currentTopic: 'Binary Search',
  category: 'Data Structures & Algorithms',
  sessionStatus: 'Not Started',
  statusLabel: 'Ready to begin · No active session',
  instructionMode: "Teach, Don't Tell",
  prerequisites: ['Sorted Arrays', '0-Based Indexing', 'Loop Invariants'],
  estimatedTime: '20–25 min',
  checkpoints: [
    {
      id: 'sorted-invariant',
      step: '01',
      title: 'Sorted Order Assumption',
      summary: 'Why monotonic order lets you discard half the range safely.',
      status: 'Upcoming',
    },
    {
      id: 'midpoint-bounds',
      step: '02',
      title: 'Midpoint & Boundary Updates',
      summary: 'Updating low and high without skipping valid candidates.',
      status: 'Upcoming',
    },
    {
      id: 'termination',
      step: '03',
      title: 'Termination & Missing Targets',
      summary: 'When low crosses high and why the search is guaranteed to halt.',
      status: 'Upcoming',
    },
  ],
};

export const QUICK_ACCESS_ITEMS: QuickAccessItem[] = [
  {
    id: 'concept-notes',
    index: '01',
    title: 'Concept Notes',
    description: 'Search-space invariants, midpoint math, and complexity notes.',
    scopeNote: 'Structured notes activate alongside the tutoring workspace in Section 2.',
    highlights: [
      'Invariant: if target exists in A, it remains within [low, high]',
      'Midpoint: low + Math.floor((high - low) / 2)',
      'Branching: narrowing left or right strictly excludes mid',
    ],
  },
  {
    id: 'practice-area',
    index: '02',
    title: 'Practice Area',
    description: 'Sorted lookup traces and boundary-condition reasoning drills.',
    scopeNote: 'Interactive exercises connect to your guided session in an upcoming section.',
    highlights: [
      'Trace pointer updates across odd- and even-length sorted arrays',
      'Spot off-by-one defects in loop bounds (low <= high vs low < high)',
      'Verify termination states when the target is absent',
    ],
  },
  {
    id: 'learning-resources',
    index: '03',
    title: 'Learning Resources',
    description: 'Prerequisite refreshers and iterative vs. recursive guides.',
    scopeNote: 'Reference material is scoped to Data Structures & Algorithms fundamentals.',
    highlights: [
      'Refresher: 0-based array indexing and logarithmic growth',
      'Comparison: iterative O(1) space vs. recursive call stack',
      'Checklist: common pitfalls in lower/upper boundary searches',
    ],
  },
];
