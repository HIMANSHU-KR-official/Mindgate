import type { EvaluatedQuestionResult } from '../types/platform';
import type {
  ExecutionTraceResult,
  SupportedLanguage,
  VisualizerLaunchContext,
} from '../types/visualizer';
import { traceCFamilyCode, tracePythonCode } from './visualizer/languageTracers';
import { answerStepFollowUp, buildContextualFollowUpQuestions } from './visualizer/traceShared';

export interface LanguagePreset {
  language: SupportedLanguage;
  label: string;
  title: string;
  code: string;
}

export const LANGUAGE_PRESETS: Record<SupportedLanguage, LanguagePreset> = {
  java: {
    language: 'java',
    label: 'Java',
    title: 'JVM Method Call & Return Flow',
    code: `public class Main {
  static int add(int a, int b) {
    int sum = a + b;
    return sum;
  }

  public static void main(String[] args) {
    int x = 10;
    int y = 20;
    int result = add(x, y);
    System.out.println("Result: " + result);
  }
}`,
  },
  python: {
    language: 'python',
    label: 'Python',
    title: 'Recursion & Mutable List Trace',
    code: `def factorial(n):
    if n <= 1:
        return 1
    sub = factorial(n - 1)
    return n * sub

answer = factorial(4)
print("4! =", answer)`,
  },
  c: {
    language: 'c',
    label: 'C',
    title: 'Stack Variables & Pointer Dereferencing',
    code: `int main() {
  int value = 15;
  int* ptr = &value;
  *ptr = *ptr + 10;
  printf("Updated value: %d", value);
  return 0;
}`,
  },
  cpp: {
    language: 'cpp',
    label: 'C++',
    title: 'Array Traversal & Accumulation',
    code: `int main() {
  int nums[5] = {4, 8, 15, 16, 23};
  int total = 0;
  for (int i = 0; i < 5; i++) {
    total += nums[i];
  }
  cout << "Sum: " << total;
  return 0;
}`,
  },
  javascript: {
    language: 'javascript',
    label: 'JavaScript',
    title: 'Binary Search Call Stack & Array Trace',
    code: `function binarySearch(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low <= high) {
    let mid = low + Math.floor((high - low) / 2);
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
}

let arr = [4, 9, 14, 19, 23, 31, 42];
let idx = binarySearch(arr, 31);
console.log("Found at index:", idx);`,
  },
};

export function traceCode(
  language: SupportedLanguage,
  code: string
): ExecutionTraceResult {
  if (!code.trim()) {
    return {
      status: 'unsupported',
      language,
      mode: 'Method Call Visualizer',
      languageNote: LANGUAGE_PRESETS[language]
        ? traceCFamilyCode(language, 'int __empty = 0;').languageNote
        : tracePythonCode('x = 0').languageNote,
      sourceLines: [],
      steps: [],
      unsupportedReason: 'Enter or load code to generate an execution trace.',
    };
  }

  if (language === 'python') {
    return tracePythonCode(code);
  }
  return traceCFamilyCode(language, code);
}

export function isVisualizableQuestion(
  topicTitle: string,
  item: EvaluatedQuestionResult
): boolean {
  if (item.type === 'coding' || item.type === 'output') return true;
  if (item.codeSnippet && item.codeSnippet.trim().length > 0) return true;

  const lowerTopic = topicTitle.toLowerCase();
  const isCodingDomain =
    lowerTopic.includes('java') ||
    lowerTopic.includes('python') ||
    lowerTopic.includes('binary search') ||
    lowerTopic.includes('c++') ||
    lowerTopic.includes('javascript') ||
    lowerTopic.includes('algorithm') ||
    lowerTopic.includes('array') ||
    lowerTopic.includes('loop');

  return isCodingDomain && (item.difficulty === 'Medium' || item.difficulty === 'Hard' || item.difficulty === 'Advanced');
}

function wrapJavaSnippet(snippet: string): string {
  if (/\bclass\s+\w+/.test(snippet) || /\bmain\s*\(/.test(snippet)) {
    return snippet;
  }
  const indented = snippet
    .split('\n')
    .map((line) => `    ${line}`)
    .join('\n');
  return `public class Main {\n  public static void main(String[] args) {\n${indented}\n  }\n}`;
}

export function buildVisualizerContextForQuestion(
  topicTitle: string,
  item: EvaluatedQuestionResult
): VisualizerLaunchContext {
  const lowerTopic = topicTitle.toLowerCase();
  const qId = item.questionId;

  // Java Data Types & Java Arrays specific authentic programs
  if (lowerTopic.includes('java')) {
    let code = LANGUAGE_PRESETS.java.code;

    if (item.codeSnippet && !item.codeSnippet.includes('Integer a =') && !item.codeSnippet.includes('static void log')) {
      code = wrapJavaSnippet(item.codeSnippet);
    } else if (qId === 'java-dt-q17') {
      code = `public class Main {
  public static void main(String[] args) {
    int a = 5;
    int b = 2;
    int intAvg = (a + b) / 2;
    double exactAvg = (a + b) / 2.0;
    System.out.println("Exact avg: " + exactAvg);
  }
}`;
    } else if (qId === 'java-dt-q21') {
      code = `public class Main {
  public static void main(String[] args) {
    int low = 1000000000;
    int high = 2000000000;
    int mid = low + (high - low) / 2;
    System.out.println("Safe mid: " + mid);
  }
}`;
    } else if (qId === 'java-arr-q14') {
      code = `public class Main {
  public static void main(String[] args) {
    int[] arr = {10, 20, 30, 40, 50};
    int left = 0;
    int right = arr.length - 1;
    while (left < right) {
      int tmp = arr[left];
      arr[left] = arr[right];
      arr[right] = tmp;
      left++;
      right--;
    }
    System.out.println(Arrays.toString(arr));
  }
}`;
    } else if (qId === 'java-arr-q18') {
      code = `public class Main {
  public static void main(String[] args) {
    int[] arr = {10, 20, 30};
    int idx = Arrays.binarySearch(arr, 25);
    System.out.println("Result: " + idx);
  }
}`;
    } else if (qId === 'java-arr-q20') {
      code = `public class Main {
  static int[] grow(int[] arr) {
    return Arrays.copyOf(arr, arr.length * 2);
  }

  public static void main(String[] args) {
    int[] nums = {4, 8, 12};
    int[] bigger = grow(nums);
    System.out.println(Arrays.toString(bigger));
  }
}`;
    } else if (item.codeSnippet) {
      code = wrapJavaSnippet(
        item.codeSnippet
          .replace(/new String\("java"\)/g, '"java"')
      );
    } else if (lowerTopic.includes('array')) {
      code = `public class Main {
  public static void main(String[] args) {
    int[] a = {10, 20, 30};
    int[] b = a;
    b[1] = 99;
    System.out.println("a[1] = " + a[1]);
  }
}`;
    }

    return {
      topicTitle,
      language: 'java',
      code,
      title: `Q${item.questionNumber} · ${item.conceptTag}`,
      questionContext: item,
    };
  }

  // Python Loops
  if (lowerTopic.includes('python')) {
    let code = LANGUAGE_PRESETS.python.code;
    if (item.codeSnippet && !item.codeSnippet.includes('n == 1:')) {
      code = item.codeSnippet;
    } else if (qId === 'py-loop-q7') {
      code = `items = []
for x in range(10, 2, -3):
    items.append(x)
print(items)`;
    } else if (qId === 'py-loop-q14') {
      code = `items = [1, 2, 3, 4]
kept = []
for x in items:
    if x % 2 != 0:
        kept.append(x)
print(kept)`;
    } else if (qId === 'py-loop-q15') {
      code = `def is_palindrome(s):
    left = 0
    right = len(s) - 1
    while left < right:
        if s[left] != s[right]:
            return False
        left += 1
        right -= 1
    return True

res = is_palindrome("radar")
print("Palindrome:", res)`;
    } else if (qId === 'py-loop-q20') {
      code = `nums = [2, 1, 5, 1, 3, 2]
k = 3
window = nums[0] + nums[1] + nums[2]
best = window
for i in range(k, len(nums)):
    window = window + nums[i] - nums[i - k]
    if window > best:
        best = window
print("Best window sum:", best)`;
    } else if (item.codeSnippet) {
      code = `n = 0
while n < 3:
    if n == 1:
        n += 1
        continue
    print("n =", n)
    n += 1`;
    }

    return {
      topicTitle,
      language: 'python',
      code,
      title: `Q${item.questionNumber} · ${item.conceptTag}`,
      questionContext: item,
    };
  }

  // Binary Search (JavaScript interactive trace)
  if (lowerTopic.includes('binary search')) {
    let code = LANGUAGE_PRESETS.javascript.code;
    if (qId === 'bin-search-q14') {
      code = `function firstOccurrence(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  let ans = -1;
  while (low <= high) {
    let mid = low + Math.floor((high - low) / 2);
    if (nums[mid] === target) {
      ans = mid;
      high = mid - 1;
    } else if (nums[mid] < target) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return ans;
}

let arr = [2, 4, 4, 4, 9, 14];
let first = firstOccurrence(arr, 4);
console.log("First index:", first);`;
    } else if (qId === 'bin-search-q15') {
      code = `let A = [5, 10, 15, 20];
let low = 0;
let high = A.length - 1;
let target = 15;
while (low <= high) {
  let mid = low + Math.floor((high - low) / 2);
  if (A[mid] === target) {
    console.log("Found at mid =", mid);
    break;
  }
  if (A[mid] < target) low = mid + 1;
  else high = mid - 1;
}`;
    }
    return {
      topicTitle,
      language: 'javascript',
      code,
      title: `Q${item.questionNumber} · ${item.conceptTag}`,
      questionContext: item,
    };
  }

  // Fallback for other coding snippets (C / C++ / JS)
  const detectedLang: SupportedLanguage =
    item.codeSnippet?.includes('cout')
      ? 'cpp'
      : item.codeSnippet?.includes('printf')
        ? 'c'
        : item.codeSnippet?.includes('def ') || item.codeSnippet?.includes('print(')
          ? 'python'
          : item.codeSnippet?.includes('System.out')
            ? 'java'
            : 'javascript';

  return {
    topicTitle,
    language: detectedLang,
    code: item.codeSnippet || LANGUAGE_PRESETS[detectedLang].code,
    title: `Q${item.questionNumber} · ${item.conceptTag}`,
    questionContext: item,
  };
}

export { answerStepFollowUp, buildContextualFollowUpQuestions };
