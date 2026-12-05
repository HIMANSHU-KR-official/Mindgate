import { useState } from 'react';
import type { QuickAccessId } from '../../data/dashboardData';
import type { VisualLearningContext } from '../../types/tutoring';
import './MindmateMotifs.css';

export function MindmateMark({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M4 17V6L12 12.5L20 6V17"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 19.5H15.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.45"
      />
      <polygon points="12,15.2 14.4,17.6 12,20 9.6,17.6" fill="#c8431b" />
    </svg>
  );
}

/**
 * Custom layered isometric educational illustration representing
 * search-space decomposition and conceptual inquiry.
 */
export function LabHeaderArtwork() {
  return (
    <div className="lab-artwork" aria-hidden="true">
      <svg
        viewBox="0 0 300 138"
        className="lab-artwork__svg"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Subtle coordinate grid backdrop */}
        <line x1="20" y1="26" x2="280" y2="26" stroke="#dcd6ca" strokeWidth="1" strokeDasharray="3 4" />
        <line x1="20" y1="70" x2="280" y2="70" stroke="#dcd6ca" strokeWidth="1" strokeDasharray="3 4" />
        <line x1="20" y1="112" x2="280" y2="112" stroke="#dcd6ca" strokeWidth="1" strokeDasharray="3 4" />

        {/* Floating mathematical notation */}
        <text x="24" y="20" className="art-mono" fill="#757168">
          [low, high]
        </text>
        <text x="216" y="20" className="art-mono" fill="#757168">
          O(log n)
        </text>
        <text x="206" y="128" className="art-mono" fill="#c8431b">
          ⌊(l + h) / 2⌋
        </text>

        {/* Isometric Base Plane (Full Interval n) */}
        <polygon
          points="54,84 150,48 246,84 150,120"
          fill="#efeae1"
          stroke="#cfc8ba"
          strokeWidth="1.2"
        />

        {/* Middle Depth Plane (Halved Interval n/2) */}
        <polygon
          points="84,68 150,43 216,68 150,93"
          fill="#fcfbf8"
          stroke="#181715"
          strokeWidth="1.2"
        />

        {/* Top Focal Bisection Prism */}
        <polygon
          points="122,52 150,40 178,52 150,64"
          fill="#1a1917"
          stroke="#1a1917"
          strokeWidth="1.2"
        />

        {/* Vermilion Inquiry Node & Vertical Axis */}
        <line x1="150" y1="22" x2="150" y2="52" stroke="#c8431b" strokeWidth="1.5" />
        <circle cx="150" cy="52" r="4" fill="#c8431b" />
        <circle cx="150" cy="22" r="2.5" fill="#fcfbf8" stroke="#c8431b" strokeWidth="1.5" />

        {/* Subtle side node markers */}
        <circle cx="84" cy="68" r="2.5" fill="#fcfbf8" stroke="#757168" strokeWidth="1.2" />
        <circle cx="216" cy="68" r="2.5" fill="#fcfbf8" stroke="#757168" strokeWidth="1.2" />
      </svg>
    </div>
  );
}

interface SearchStepState {
  id: string;
  label: string;
  low: number;
  mid: number;
  high: number;
  note: string;
  spanLabel: string;
}

const SEARCH_PASSES: SearchStepState[] = [
  {
    id: 'pass-1',
    label: 'Pass 1 · [0..8]',
    low: 0,
    mid: 4,
    high: 8,
    note: 'A[4] = 23 > 14 — eliminate upper half [4..8]',
    spanLabel: 'n = 9',
  },
  {
    id: 'pass-2',
    label: 'Pass 2 · [0..3]',
    low: 0,
    mid: 1,
    high: 3,
    note: 'A[1] = 9 < 14 — eliminate lower slice [0..1]',
    spanLabel: 'n = 4',
  },
  {
    id: 'pass-3',
    label: 'Pass 3 · Isolate',
    low: 2,
    mid: 2,
    high: 3,
    note: 'A[2] = 14 matches target — search complete',
    spanLabel: 'n = 2',
  },
];

interface BinarySearchStageProps {
  values: number[];
  target: number;
}

/**
 * Controlled dark-surface geometric search visualization showing
 * layered active vs. discarded search intervals across 3 passes.
 */
export function BinarySearchStage({ values, target }: BinarySearchStageProps) {
  const [passIndex, setPassIndex] = useState(0);
  const current = SEARCH_PASSES[passIndex];

  return (
    <figure
      className="search-stage"
      aria-label="Interactive Binary Search geometric stage"
    >
      <div className="search-stage__top">
        <div className="search-stage__title-group">
          <span className="search-stage__eyebrow mono">Geometric Trace</span>
          <span className="search-stage__target mono">target = {target}</span>
        </div>

        <div className="search-stage__tabs" role="tablist" aria-label="Binary search passes">
          {SEARCH_PASSES.map((pass, idx) => (
            <button
              key={pass.id}
              type="button"
              role="tab"
              aria-selected={idx === passIndex}
              className={`stage-tab mono ${idx === passIndex ? 'is-active' : ''}`}
              onClick={() => setPassIndex(idx)}
            >
              {pass.label}
            </button>
          ))}
        </div>
      </div>

      <div className="search-stage__canvas">
        <div
          className="stage-array"
          role="img"
          aria-label={`Sorted array at ${current.label}: low index ${current.low}, mid index ${current.mid}, high index ${current.high}`}
        >
          {values.map((val, idx) => {
            const inRange = idx >= current.low && idx <= current.high;
            const isMid = idx === current.mid;
            const isLow = idx === current.low;
            const isHigh = idx === current.high;
            const pointerTags: string[] = [];
            if (isLow) pointerTags.push('L');
            if (isMid) pointerTags.push('M');
            if (isHigh) pointerTags.push('H');

            return (
              <div
                key={idx}
                className={`stage-cell-col ${inRange ? 'is-in-range' : 'is-discarded'}`}
              >
                <div className="stage-pointer-slot">
                  {pointerTags.length > 0 && (
                    <span
                      className={`stage-pointer mono ${
                        isMid ? 'stage-pointer--mid' : 'stage-pointer--bound'
                      }`}
                    >
                      {pointerTags.join('/')}
                    </span>
                  )}
                </div>
                <div
                  className={`stage-cell mono ${isMid ? 'stage-cell--mid' : ''} ${
                    inRange ? 'stage-cell--active' : 'stage-cell--dim'
                  }`}
                >
                  {val}
                </div>
                <span className="stage-index mono">{idx}</span>
              </div>
            );
          })}
        </div>

        {/* Layered depth bracket SVG reflecting current active span */}
        <svg
          viewBox="0 0 450 56"
          className="stage-arc-svg"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid meet"
        >
          <line x1="25" y1="12" x2="425" y2="12" stroke="#36332e" strokeWidth="1.5" />
          {/* Active interval bar */}
          <line
            x1={25 + current.low * 50}
            y1="12"
            x2={25 + current.high * 50}
            y2="12"
            stroke="#fcfbf8"
            strokeWidth="2.5"
          />
          {/* Midpoint focal drop */}
          <line
            x1={25 + current.mid * 50}
            y1="4"
            x2={25 + current.mid * 50}
            y2="34"
            stroke="#e55d34"
            strokeWidth="1.8"
          />
          <polygon
            points={`${25 + current.mid * 50},28 ${29 + current.mid * 50},33 ${25 + current.mid * 50},38 ${21 + current.mid * 50},33`}
            fill="#e55d34"
          />
          <text
            x={Math.min(Math.max(25 + current.mid * 50, 58), 392)}
            y="50"
            textAnchor="middle"
            className="stage-svg-label"
            fill="#fcfbf8"
          >
            mid = {current.mid} ({values[current.mid]})
          </text>
        </svg>
      </div>

      <figcaption className="search-stage__footer">
        <span className="search-stage__note">{current.note}</span>
        <span className="search-stage__span mono">{current.spanLabel}</span>
      </figcaption>
    </figure>
  );
}

/**
 * Purposeful geometric micro-illustrations for Quick Access study artifacts.
 */
export function ArtifactGlyph({ id }: { id: QuickAccessId }) {
  if (id === 'concept-notes') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="16" height="16" rx="2" stroke="currentColor" strokeWidth="1.4" />
        <line x1="8" y1="9" x2="16" y2="9" stroke="currentColor" strokeWidth="1.4" />
        <line x1="8" y1="13" x2="13" y2="13" stroke="currentColor" strokeWidth="1.4" />
        <rect x="14.5" y="11.5" width="3" height="3" fill="#c8431b" />
      </svg>
    );
  }

  if (id === 'practice-area') {
    return (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 7V17M19 7V17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <line x1="5" y1="12" x2="19" y2="12" stroke="currentColor" strokeWidth="1.3" opacity="0.45" />
        <rect x="10.2" y="9.5" width="3.6" height="5" fill="#c8431b" />
      </svg>
    );
  }

  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="6" r="2.2" fill="#c8431b" />
      <circle cx="7" cy="17" r="2" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="17" cy="17" r="2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M11 8L7.8 15M13 8L16.2 15" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  );
}

/**
 * Compact dark-ink spatial anchor in the Tutoring Workspace rail
 * synchronized to the run's VisualLearningContext.
 */
export function WorkspaceSliceStrip({
  context,
}: {
  context: VisualLearningContext;
}) {
  const stageLabels: Record<VisualLearningContext['focusStage'], string> = {
    midpoint: 'Focus: Midpoint selection',
    narrowing: 'Focus: Range halving',
    termination: 'Focus: Termination bounds',
    complete: 'Focus: Run complete',
  };

  return (
    <div className="ws-slice" aria-label="Active search interval reference">
      <div className="ws-slice__head">
        <span className="ws-slice__stage">{stageLabels[context.focusStage]}</span>
        <span className="ws-slice__target mono">target = {context.target}</span>
      </div>
      <div className="ws-slice__cells">
        {context.arrayValues.map((val, idx) => {
          const inRange = idx >= context.lowIndex && idx <= context.highIndex;
          const isMid = idx === context.midIndex;
          return (
            <div
              key={idx}
              className={`ws-slice__cell mono ${isMid ? 'is-mid' : ''} ${
                inRange ? 'is-active' : 'is-dim'
              }`}
            >
              {val}
            </div>
          );
        })}
      </div>
      <div className="ws-slice__foot mono">
        <span>low={context.lowIndex}</span>
        <span>mid={context.midIndex}</span>
        <span>high={context.highIndex}</span>
      </div>
    </div>
  );
}

/**
 * Custom architectural illustration for Login & Onboarding:
 * depicts the 3-stage MINDMATE inquiry loop (Notes -> Reasoning Quiz -> Socratic Tutor).
 */
export function OnboardingArtwork() {
  return (
    <div className="onboard-art" aria-hidden="true">
      <svg
        viewBox="0 0 380 156"
        className="onboard-art__svg"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Subtle horizontal alignment guide */}
        <line x1="20" y1="78" x2="360" y2="78" stroke="#dcd6ca" strokeWidth="1" strokeDasharray="3 4" />

        {/* Node 1: Study Notes (warm ivory plane) */}
        <rect x="20" y="34" width="92" height="88" rx="6" fill="#fcfbf8" stroke="#dcd6ca" strokeWidth="1.2" />
        <line x1="34" y1="54" x2="94" y2="54" stroke="#181715" strokeWidth="1.6" />
        <line x1="34" y1="68" x2="82" y2="68" stroke="#757168" strokeWidth="1.4" />
        <line x1="34" y1="80" x2="72" y2="80" stroke="#757168" strokeWidth="1.4" />
        <text x="34" y="106" className="art-mono" fill="#757168">
          01 Notes
        </text>

        {/* Connector 1 -> 2 */}
        <line x1="112" y1="78" x2="142" y2="78" stroke="#c8431b" strokeWidth="1.5" />
        <circle cx="127" cy="78" r="3" fill="#c8431b" />

        {/* Node 2: Reasoning Quiz (dark controlled plane) */}
        <rect x="142" y="24" width="96" height="108" rx="6" fill="#1a1917" stroke="#36332e" strokeWidth="1.2" />
        <rect x="156" y="42" width="68" height="14" rx="2" fill="#262421" stroke="#4e4941" strokeWidth="1" />
        <rect x="156" y="64" width="68" height="14" rx="2" fill="rgba(200,67,27,0.22)" stroke="#e55d34" strokeWidth="1.2" />
        <rect x="156" y="86" width="68" height="14" rx="2" fill="#262421" stroke="#4e4941" strokeWidth="1" />
        <text x="156" y="118" className="art-mono" fill="#d6d0c4">
          02 Recall
        </text>

        {/* Connector 2 -> 3 */}
        <line x1="238" y1="78" x2="268" y2="78" stroke="#c8431b" strokeWidth="1.5" />
        <polygon points="253,73 258,78 253,83 248,78" fill="#c8431b" />

        {/* Node 3: Socratic Inquiry (warm sand plane with focal beam) */}
        <rect x="268" y="34" width="92" height="88" rx="6" fill="#efeae1" stroke="#cfc8ba" strokeWidth="1.2" />
        <line x1="282" y1="54" x2="282" y2="90" stroke="#c8431b" strokeWidth="2" />
        <line x1="292" y1="58" x2="342" y2="58" stroke="#181715" strokeWidth="1.5" />
        <line x1="292" y1="70" x2="334" y2="70" stroke="#4c4942" strokeWidth="1.4" />
        <line x1="292" y1="82" x2="324" y2="82" stroke="#4c4942" strokeWidth="1.4" />
        <text x="282" y="106" className="art-mono" fill="#181715">
          03 Inquiry
        </text>
      </svg>
    </div>
  );
}
