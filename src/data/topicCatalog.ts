import type { TopicResearchNotes } from '../types/platform';

export interface CuratedTopicEntry {
  slug: string;
  aliases: string[];
  notes: Omit<TopicResearchNotes, 'generatedAt'>;
}

export const CURATED_TOPICS: CuratedTopicEntry[] = [
  {
    slug: 'java-data-types',
    aliases: ['java data types', 'data types in java', 'java primitives'],
    notes: {
      topicTitle: 'Java Data Types',
      slug: 'java-data-types',
      category: 'Java Programming',
      introduction:
        'Java is statically typed: every variable must declare a type before use. Data types fall into two groups—eight built-in primitive types storing raw values directly, and reference types storing references to objects or arrays.',
      learningObjectives: [
        'Distinguish the 8 primitive types by bit width, range, and default behavior.',
        'Understand value semantics in primitives versus reference semantics in objects and arrays.',
        'Apply widening and narrowing type conversions safely without silent precision loss.',
      ],
      coreConcepts: [
        {
          title: 'Primitive vs. Reference Types',
          explanation:
            'Primitives (byte, short, int, long, float, double, boolean, char) store raw values directly in memory. Reference types (String, arrays, classes) store a reference pointing to an object on the heap.',
        },
        {
          title: 'Integer & Floating-Point Precision',
          explanation:
            'Integer literals default to int (32-bit); add L for long. Decimal literals default to double (64-bit IEEE 754); add f for float. Never use float or double for exact currency arithmetic.',
        },
        {
          title: 'Type Casting (Widening vs. Narrowing)',
          explanation:
            'Widening (e.g., int to long or double) happens automatically because no range is lost. Narrowing (e.g., double to int) requires an explicit cast and truncates fractional digits.',
        },
      ],
      definitions: [
        { term: 'Primitive Type', definition: 'A non-object built-in data type with fixed bit size and no methods.' },
        { term: 'Reference Type', definition: 'A variable holding an address/reference to an object instance or array, defaulting to null when uninitialized as a field.' },
        { term: 'Literal Suffix', definition: 'A marker such as L (long) or f (float) specifying a literal type beyond default int/double.' },
      ],
      keyPoints: [
        'Local variables in methods have no default values and must be initialized before reading.',
        'char uses 16-bit unsigned UTF-16 code units (0 to 65,535), written with single quotes.',
        'String is a class (reference type), not a primitive, and its objects are immutable.',
      ],
      practicalExamples: [
        {
          title: 'Declaring primitives, literals, and explicit narrowing',
          description: 'Notice the L and f suffixes and the truncation during narrowing conversion.',
          code: `int count = 42;
long population = 8_000_000_000L;
double price = 19.99;
float ratio = 0.75f;
int truncated = (int) price; // 19, fractional part discarded
char grade = 'A';`,
        },
      ],
      comparisonTable: {
        caption: 'Java Numeric & Character Primitive Types',
        headers: ['Type', 'Size', 'Default (Field)', 'Range / Notes'],
        rows: [
          ['byte', '8-bit', '0', '-128 to 127'],
          ['short', '16-bit', '0', '-32,768 to 32,767'],
          ['int', '32-bit', '0', '-2^31 to 2^31 - 1'],
          ['long', '64-bit', '0L', '-2^63 to 2^63 - 1'],
          ['float', '32-bit', '0.0f', 'Single-precision IEEE 754'],
          ['double', '64-bit', '0.0d', 'Double-precision IEEE 754'],
          ['char', '16-bit', "'\\u0000'", '0 to 65,535 (UTF-16)'],
          ['boolean', '1-bit logical', 'false', 'true or false only'],
        ],
      },
      commonMistakes: [
        'Writing long n = 3000000000; without the L suffix (causes compile error: integer number too large).',
        'Comparing String values with == instead of .equals(), which compares references instead of text.',
        'Assuming int / int produces a decimal result (5 / 2 evaluates to 2 in integer division).',
      ],
      quickRevisionSummary: [
        '8 primitives: 4 integer (byte, short, int, long), 2 floating (float, double), char, boolean.',
        'Widening is implicit; narrowing requires explicit (targetType) cast.',
        'Use BigDecimal for exact decimals and .equals() for String comparison.',
      ],
      sources: [
        {
          title: 'Primitive Data Types — The Java Tutorials',
          publisher: 'Oracle Java Documentation',
          url: 'https://docs.oracle.com/javase/tutorial/java/nutsandbolts/datatypes.html',
          priority: 'Official documentation',
        },
        {
          title: 'Chapter 4: Types, Values, and Variables — Java Language Specification (SE 21)',
          publisher: 'Oracle Java SE Specification',
          url: 'https://docs.oracle.com/javase/specs/jls/se21/html/jls-4.html',
          priority: 'Official documentation',
        },
      ],
      isCuratedReference: true,
      researchNotice:
        'Grounded in curated official Oracle Java documentation references. Live web-search backend is not connected.',
    },
  },
  {
    slug: 'java-arrays',
    aliases: ['java arrays', 'arrays in java', 'array java'],
    notes: {
      topicTitle: 'Java Arrays',
      slug: 'java-arrays',
      category: 'Java Programming',
      introduction:
        'An array in Java is a fixed-length container object holding elements of a single type in contiguous indexed slots from 0 to length - 1.',
      learningObjectives: [
        'Declare, allocate, and initialize 1D and 2D arrays in Java.',
        'Understand array bounds checking and why array length cannot change after creation.',
        'Iterate safely using index loops and enhanced for-each loops.',
      ],
      coreConcepts: [
        {
          title: 'Fixed-Length Heap Objects',
          explanation:
            'In Java, arrays are objects allocated on the heap via new or an array initializer. Once created, arr.length (a final field, not a method) is fixed.',
        },
        {
          title: 'Zero-Based Indexing & Bounds Safety',
          explanation:
            'Valid indices span 0 through arr.length - 1. Accessing an out-of-range index throws ArrayIndexOutOfBoundsException at runtime.',
        },
        {
          title: 'Reference Aliasing',
          explanation:
            'Assigning int[] b = a copies the reference, not the elements. Mutating b[0] mutates a[0] unless you clone or copy via Arrays.copyOf.',
        },
      ],
      definitions: [
        { term: 'arr.length', definition: 'Public final field giving the fixed number of slots in an array.' },
        { term: 'Jagged Array', definition: 'A 2D array in Java where inner rows can have different lengths.' },
      ],
      keyPoints: [
        'Numeric arrays initialize to 0/0.0, boolean to false, and object arrays to null.',
        'Use Arrays.toString(arr) to print contents rather than System.out.println(arr).',
        'Use Arrays.copyOf(arr, newLen) or System.arraycopy for independent copies.',
      ],
      practicalExamples: [
        {
          title: 'Initialization, traversal, and safe copying',
          description: 'Demonstrates indexed access, enhanced for-loop, and independent array copy.',
          code: `int[] scores = {72, 85, 91, 64};
int[] snapshot = java.util.Arrays.copyOf(scores, scores.length);
snapshot[0] = 99; // scores[0] remains 72

for (int i = 0; i < scores.length; i++) {
  System.out.println(i + ": " + scores[i]);
}`,
        },
      ],
      comparisonTable: {
        caption: 'Java Array vs. ArrayList Key Differences',
        headers: ['Feature', 'Java Array (T[])', 'ArrayList<T>'],
        rows: [
          ['Size', 'Fixed at creation', 'Resizes dynamically'],
          ['Primitives', 'Supported directly (int[])', 'Requires wrapper (Integer)'],
          ['Length API', 'arr.length (field)', 'list.size() (method)'],
        ],
      },
      commonMistakes: [
        'Calling arr.length() with parentheses (compile error—length is a field on arrays).',
        'Looping with i <= arr.length instead of i < arr.length, triggering ArrayIndexOutOfBoundsException.',
        'Using == to compare two array contents instead of Arrays.equals(a, b).',
      ],
      quickRevisionSummary: [
        'Arrays are fixed-size, 0-indexed objects with O(1) index access.',
        'Use arr.length, Arrays.toString(), Arrays.equals(), and Arrays.copyOf().',
        'Need dynamic resizing? Prefer ArrayList.',
      ],
      sources: [
        {
          title: 'Arrays — The Java Tutorials',
          publisher: 'Oracle Java Documentation',
          url: 'https://docs.oracle.com/javase/tutorial/java/nutsandbolts/arrays.html',
          priority: 'Official documentation',
        },
        {
          title: 'java.util.Arrays API Specification (Java SE 21)',
          publisher: 'Oracle Java API Docs',
          url: 'https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/Arrays.html',
          priority: 'Official documentation',
        },
      ],
      isCuratedReference: true,
      researchNotice:
        'Grounded in curated official Oracle Java documentation references. Live web-search backend is not connected.',
    },
  },
  {
    slug: 'python-loops',
    aliases: ['python loops', 'loops in python', 'for while python'],
    notes: {
      topicTitle: 'Python Loops',
      slug: 'python-loops',
      category: 'Python Programming',
      introduction:
        'Python provides two primary iteration constructs: for loops that iterate directly over items of any iterable sequence, and while loops that repeat as long as a condition evaluates to true.',
      learningObjectives: [
        'Iterate over sequences and ranges cleanly using for, enumerate(), and zip().',
        'Use while loops safely with guaranteed progress toward termination.',
        'Control loop execution with break, continue, and Python’s loop-else clause.',
      ],
      coreConcepts: [
        {
          title: 'Iteration Over Iterables (for)',
          explanation:
            'Unlike index-only C loops, Python’s for statement binds each item directly from lists, strings, dictionaries, or range() objects.',
        },
        {
          title: 'Condition-Controlled Loops (while)',
          explanation:
            'Use while when the number of iterations depends on dynamic state rather than a known sequence. Always ensure the loop condition can become false.',
        },
        {
          title: 'break, continue, and loop-else',
          explanation:
            'break exits the nearest enclosing loop immediately; continue skips to the next iteration. An optional else block runs only if the loop completed normally without hitting break.',
        },
      ],
      definitions: [
        { term: 'range(start, stop, step)', definition: 'Lazy sequence producing integers from start up to (but excluding) stop.' },
        { term: 'enumerate(iterable)', definition: 'Built-in yielding (index, value) pairs during iteration.' },
      ],
      keyPoints: [
        'range(5) produces 0, 1, 2, 3, 4—the upper bound is exclusive.',
        'Avoid mutating a list’s length while iterating directly over it; iterate over a copy or build a new list.',
        'Use enumerate(items) instead of range(len(items)) when you need both index and value.',
      ],
      practicalExamples: [
        {
          title: 'Searching with enumerate and loop-else',
          description: 'The else clause executes only when break was never triggered.',
          code: `nums = [12, 18, 25, 31]
target = 25

for idx, val in enumerate(nums):
    if val == target:
        print(f"Found at index {idx}")
        break
else:
    print("Target not found")`,
        },
      ],
      comparisonTable: {
        caption: 'for vs. while in Python',
        headers: ['Aspect', 'for Loop', 'while Loop'],
        rows: [
          ['Primary use', 'Known iterables / ranges', 'Condition-driven repetition'],
          ['Loop variable', 'Supplied by iterator', 'Updated manually inside body'],
          ['Risk of infinite loop', 'Low (finite iterables)', 'Higher if state never changes'],
        ],
      },
      commonMistakes: [
        'Forgetting that range(a, b) excludes b.',
        'Misunderstanding loop-else as running when the loop did not run or hit break (else runs only when break did NOT execute).',
        'Creating an accidental infinite while loop by forgetting to update the condition variable.',
      ],
      quickRevisionSummary: [
        'Prefer for item in iterable and enumerate() for index + value.',
        'range(start, stop) excludes stop.',
        'loop-else triggers on normal completion (no break).',
      ],
      sources: [
        {
          title: 'More Control Flow Tools — The Python Tutorial',
          publisher: 'Python Software Foundation (Official Docs)',
          url: 'https://docs.python.org/3/tutorial/controlflow.html',
          priority: 'Official documentation',
        },
      ],
      isCuratedReference: true,
      researchNotice:
        'Grounded in curated official Python 3 documentation references. Live web-search backend is not connected.',
    },
  },
  {
    slug: 'binary-search',
    aliases: ['binary search', 'binarysearch'],
    notes: {
      topicTitle: 'Binary Search',
      slug: 'binary-search',
      category: 'Data Structures & Algorithms',
      introduction:
        'Binary Search locates a target in a sorted random-access array by repeatedly inspecting the midpoint and discarding the half that cannot contain the target.',
      learningObjectives: [
        'Explain why sorted order is mandatory for halving the search space safely.',
        'Maintain the [low, high] loop invariant without off-by-one errors.',
        'Analyze O(log n) worst-case time and O(1) iterative space complexity.',
      ],
      coreConcepts: [
        {
          title: 'Search-Space Invariant',
          explanation:
            'If the target exists in array A, its index always stays inside [low, high]. Comparing A[mid] with target rules out mid and one entire half simultaneously.',
        },
        {
          title: 'Overflow-Safe Midpoint',
          explanation:
            'Computing mid = low + Math.floor((high - low) / 2) avoids integer overflow in fixed-width integer languages compared to (low + high) / 2.',
        },
        {
          title: 'Termination Guarantee',
          explanation:
            'Updating low = mid + 1 or high = mid - 1 strictly reduces the interval by at least one element each iteration, so low > high is reached cleanly if absent.',
        },
      ],
      definitions: [
        { term: 'Loop Invariant', definition: 'A condition true before and after every iteration—here, any matching index lies within [low, high].' },
        { term: 'Logarithmic Time O(log n)', definition: 'Halving n elements per step takes at most floor(log2 n) + 1 comparisons.' },
      ],
      keyPoints: [
        'Use while (low <= high) when both endpoints are inclusive.',
        'Binary Search requires O(1) random access—do not use it directly on singly linked lists.',
        'For duplicate elements, boundary variants adjust bounds even after seeing A[mid] == target.',
      ],
      practicalExamples: [
        {
          title: 'Iterative Binary Search',
          description: 'O(log n) time and O(1) space using inclusive [low, high] bounds.',
          code: `function binarySearch(nums: number[], target: number): number {
  let low = 0, high = nums.length - 1;
  while (low <= high) {
    const mid = low + Math.floor((high - low) / 2);
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`,
        },
      ],
      comparisonTable: {
        caption: 'Linear Search vs. Binary Search',
        headers: ['Metric', 'Linear Search', 'Binary Search'],
        rows: [
          ['Input requirement', 'Any order', 'Must be sorted'],
          ['Worst-case time', 'O(n)', 'O(log n)'],
          ['Iterative space', 'O(1)', 'O(1)'],
        ],
      },
      commonMistakes: [
        'Setting low = mid or high = mid on inclusive bounds, causing an infinite loop on 2 elements.',
        'Using while (low < high) while returning inside the loop, skipping single-element checks.',
        'Applying Binary Search on an unsorted array without sorting first.',
      ],
      quickRevisionSummary: [
        'Sorted + random-access => O(log n) lookup.',
        'Inclusive [low, high]: loop low <= high, advance low = mid + 1 or high = mid - 1.',
        '1,000,000 elements take at most ~20 comparisons.',
      ],
      sources: [
        {
          title: 'Binary Search — OpenDSA Data Structures and Algorithms',
          publisher: 'Virginia Tech OpenDSA',
          url: 'https://opendsa-server.cs.vt.edu/ODSA/Books/Everything/html/BinarySearch.html',
          priority: 'Institutional resource',
        },
      ],
      isCuratedReference: true,
      researchNotice:
        'Grounded in curated institutional CS reference material. Live web-search backend is not connected.',
    },
  },
  {
    slug: 'operating-system-scheduling',
    aliases: ['operating system scheduling', 'cpu scheduling', 'os scheduling', 'process scheduling'],
    notes: {
      topicTitle: 'Operating System Scheduling',
      slug: 'operating-system-scheduling',
      category: 'Operating Systems',
      introduction:
        'CPU scheduling determines which ready process or thread runs on a CPU core next, balancing throughput, turnaround time, response time, and fairness.',
      learningObjectives: [
        'Distinguish preemptive and non-preemptive scheduling policies.',
        'Compute turnaround time and waiting time for FCFS, SJF, and Round Robin.',
        'Understand the trade-off between response time and context-switch overhead.',
      ],
      coreConcepts: [
        {
          title: 'Preemptive vs. Non-Preemptive',
          explanation:
            'Non-preemptive schedulers let a running process keep the CPU until it finishes or blocks for I/O. Preemptive schedulers can interrupt a running process via timer interrupts.',
        },
        {
          title: 'Key Metrics',
          explanation:
            'Turnaround Time = Completion - Arrival. Waiting Time = Turnaround - Burst. Response Time = First Run - Arrival.',
        },
        {
          title: 'Starvation & Aging',
          explanation:
            'Priority or SJF/SRTF scheduling can starve long/low-priority jobs; aging gradually boosts priority of waiting processes.',
        },
      ],
      definitions: [
        { term: 'Time Quantum (q)', definition: 'Fixed CPU slice given to each ready process in Round Robin scheduling.' },
        { term: 'Convoy Effect', definition: 'Short jobs stuck waiting behind a long CPU-bound job in FCFS.' },
      ],
      keyPoints: [
        'SJF minimizes average waiting time among non-preemptive policies (when burst times are known).',
        'Round Robin improves interactive response time; too small a quantum inflates context-switch overhead.',
        'Multi-Level Feedback Queue (MLFQ) adapts priorities dynamically based on observed CPU vs. I/O behavior.',
      ],
      practicalExamples: [
        {
          title: 'Turnaround vs. Waiting Time Calculation',
          description: 'If P1 arrives at t=0 with burst=6 and completes at t=10:',
          code: `Turnaround Time = Completion (10) - Arrival (0) = 10
Waiting Time    = Turnaround (10) - Burst (6)   = 4`,
        },
      ],
      comparisonTable: {
        caption: 'Core CPU Scheduling Policies',
        headers: ['Policy', 'Preemptive?', 'Strength', 'Key Limitation'],
        rows: [
          ['FCFS', 'No', 'Simple, zero starvation', 'Convoy effect hurts short jobs'],
          ['SJF', 'No', 'Optimal avg waiting time', 'Requires burst prediction; starvation'],
          ['SRTF', 'Yes', 'Optimal preemptive wait', 'Frequent switches; starvation'],
          ['Round Robin', 'Yes', 'Fair interactive response', 'Quantum tuning trade-off'],
        ],
      },
      commonMistakes: [
        'Confusing Response Time (first CPU dispatch) with Turnaround Time (final completion).',
        'Ignoring arrival times when computing waiting time on Gantt charts.',
        'Setting Round Robin quantum smaller than context-switch cost.',
      ],
      quickRevisionSummary: [
        'Turnaround = Completion - Arrival; Waiting = Turnaround - Burst.',
        'FCFS suffers from convoy effect; SJF/Priority risk starvation (fix with aging).',
        'Round Robin trades turnaround for responsiveness via time quantum q.',
      ],
      sources: [
        {
          title: 'Scheduling: Introduction — Operating Systems: Three Easy Pieces',
          publisher: 'University of Wisconsin–Madison (OSTEP)',
          url: 'https://pages.cs.wisc.edu/~remzi/OSTEP/cpu-sched.pdf',
          priority: 'Institutional resource',
        },
      ],
      isCuratedReference: true,
      researchNotice:
        'Grounded in curated institutional OS reference material (OSTEP). Live web-search backend is not connected.',
    },
  },
  {
    slug: 'dbms-normalization',
    aliases: ['dbms normalization', 'database normalization', 'normalization', 'normal forms'],
    notes: {
      topicTitle: 'DBMS Normalization',
      slug: 'dbms-normalization',
      category: 'Database Management Systems',
      introduction:
        'Normalization organizes relational database tables and functional dependencies to eliminate data redundancy and prevent insertion, update, and deletion anomalies.',
      learningObjectives: [
        'Identify insertion, update, and deletion anomalies in unnormalized tables.',
        'Distinguish 1NF, 2NF, 3NF, and BCNF using functional dependencies.',
        'Recognize when controlled denormalization is justified for read performance.',
      ],
      coreConcepts: [
        {
          title: 'Functional Dependency (X -> Y)',
          explanation:
            'Attribute set X functionally determines Y if every valid relation with identical X values must have identical Y values.',
        },
        {
          title: 'Eliminating Partial & Transitive Dependencies',
          explanation:
            '2NF removes partial dependencies (non-prime attributes depending on part of a composite candidate key). 3NF removes transitive dependencies (non-prime -> non-prime).',
        },
        {
          title: 'BCNF (Boyce–Codd Normal Form)',
          explanation:
            'Every non-trivial functional dependency X -> Y must have a superkey as its determinant X.',
        },
      ],
      definitions: [
        { term: 'Candidate Key', definition: 'Minimal attribute set that uniquely identifies every tuple in a table.' },
        { term: 'Prime Attribute', definition: 'Any attribute that belongs to at least one candidate key.' },
      ],
      keyPoints: [
        '1NF requires atomic (indivisible) column values—no repeating groups or multi-valued cells.',
        'If a table in 1NF has only single-attribute candidate keys, it is automatically in 2NF.',
        'Lossless-join decomposition ensures joining split tables reconstructs exact original rows without spurious tuples.',
      ],
      practicalExamples: [
        {
          title: 'Fixing a 2NF Partial Dependency',
          description: 'Splitting CourseTitle out when key is (StudentId, CourseId):',
          code: `-- Before (partial dependency: CourseId -> CourseTitle)
Enrollment(StudentId, CourseId, CourseTitle, Grade)

-- After (2NF)
Course(CourseId, CourseTitle)
Enrollment(StudentId, CourseId, Grade)`,
        },
      ],
      comparisonTable: {
        caption: 'Normal Forms at a Glance',
        headers: ['Form', 'Condition Required', 'Eliminates'],
        rows: [
          ['1NF', 'Atomic attribute values', 'Multi-valued / nested columns'],
          ['2NF', '1NF + no partial dependencies', 'Non-prime depending on part of composite key'],
          ['3NF', '2NF + no transitive dependencies', 'Non-prime -> non-prime chains'],
          ['BCNF', 'Every determinant is a superkey', 'Remaining prime-attribute anomalies'],
        ],
      },
      commonMistakes: [
        'Checking 2NF/3NF against only the chosen primary key instead of all candidate keys.',
        'Assuming higher normalization always improves query speed (more joins can slow heavy analytical reads).',
        'Decomposing tables without verifying lossless join.',
      ],
      quickRevisionSummary: [
        '1NF = atomic values; 2NF = no partial dep; 3NF = no transitive dep; BCNF = determinant is superkey.',
        'Normalization prevents insert, update, and delete anomalies.',
        'Always preserve lossless joins.',
      ],
      sources: [
        {
          title: 'Data Definition & Relational Basics — PostgreSQL Documentation',
          publisher: 'PostgreSQL Global Development Group',
          url: 'https://www.postgresql.org/docs/current/ddl-basics.html',
          priority: 'Official documentation',
        },
      ],
      isCuratedReference: true,
      researchNotice:
        'Grounded in curated technical database references. Live web-search backend is not connected.',
    },
  },
];

export function slugifyTopic(topic: string): string {
  return topic
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function findCuratedTopic(query: string): CuratedTopicEntry | undefined {
  const normalized = query.trim().toLowerCase();
  const slug = slugifyTopic(query);
  return CURATED_TOPICS.find(
    (entry) =>
      entry.slug === slug ||
      entry.notes.topicTitle.toLowerCase() === normalized ||
      entry.aliases.some((alias) => alias === normalized)
  );
}
