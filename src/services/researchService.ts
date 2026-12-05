import { findCuratedTopic, slugifyTopic } from '../data/topicCatalog';
import type { StudentProfile, TopicResearchNotes } from '../types/platform';

function toTitleCase(input: string): string {
  return input
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function buildFallbackNotes(
  topicQuery: string,
  profile: StudentProfile | null
): TopicResearchNotes {
  const title = toTitleCase(topicQuery);
  const slug = slugifyTopic(topicQuery) || 'custom-topic';
  const level = profile?.preferredLevel ?? 'Intermediate';

  return {
    topicTitle: title,
    slug,
    category: 'Custom Study Topic',
    introduction: `${title} is organized here as a structured first-principles study outline tailored for a ${level.toLowerCase()} learner. Connect an AI research backend to populate verified official documentation and topic-specific references automatically.`,
    learningObjectives: [
      `Define the core problem that ${title} solves and when to apply it.`,
      `Trace how ${title} operates step by step on concrete inputs or scenarios.`,
      `Identify boundary conditions, common pitfalls, and trade-offs in ${title}.`,
    ],
    coreConcepts: [
      {
        title: 'Foundational Mental Model',
        explanation: `Begin by identifying the inputs, invariants, and expected output behavior of ${title} before memorizing syntax or formulas.`,
      },
      {
        title: 'Mechanism & Trade-offs',
        explanation: `Examine why ${title} behaves the way it does, what assumptions it relies on, and what alternatives exist when those assumptions fail.`,
      },
    ],
    definitions: [
      {
        term: `${title} Invariant`,
        definition: `The core property that remains true throughout every valid use of ${title}.`,
      },
      {
        term: 'Boundary Condition',
        definition: `Edge inputs (empty, minimum, maximum, or conflicting states) where naive implementations of ${title} break.`,
      },
    ],
    keyPoints: [
      `Always verify the prerequisites and assumptions before applying ${title}.`,
      `Walk through a small concrete example by hand to test your understanding.`,
      `Compare ${title} against simpler baseline approaches to justify its trade-offs.`,
    ],
    practicalExamples: [
      {
        title: `First-principles trace for ${title}`,
        description: `Write a small 3–5 item example by hand and observe how each rule in ${title} transforms state step by step.`,
      },
    ],
    commonMistakes: [
      `Memorizing surface steps of ${title} without verifying why the underlying invariant holds.`,
      `Skipping edge-case checks on empty, duplicate, or extreme inputs.`,
    ],
    quickRevisionSummary: [
      `Core purpose: what problem ${title} solves and under what preconditions.`,
      `Mechanics: trace one nominal case and one edge case cleanly.`,
      `Trade-offs: understand when to choose or avoid ${title}.`,
    ],
    sources: [],
    isCuratedReference: false,
    researchNotice:
      'Live web research & AI synthesis backend is not connected. No external sources were fabricated; this is a structured study scaffold ready for backend research integration.',
    generatedAt: new Date().toISOString(),
  };
}

export interface ResearchService {
  researchTopic: (
    topicQuery: string,
    profile: StudentProfile | null
  ) => Promise<TopicResearchNotes>;
}

/**
 * Frontend research boundary.
 * Uses curated official-doc references for known catalog topics and an honest
 * structured scaffold for arbitrary topics until a live backend research API exists.
 */
export const researchService: ResearchService = {
  async researchTopic(topicQuery: string, profile: StudentProfile | null) {
    await new Promise((resolve) => window.setTimeout(resolve, 180));

    const match = findCuratedTopic(topicQuery);
    if (match) {
      return {
        ...match.notes,
        generatedAt: new Date().toISOString(),
      };
    }

    return buildFallbackNotes(topicQuery, profile);
  },
};
