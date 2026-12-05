import { ArrowUpRight } from 'lucide-react';
import type { QuickAccessItem } from '../data/dashboardData';
import { ArtifactGlyph } from './graphics/MindmateMotifs';
import './QuickAccess.css';

interface QuickAccessProps {
  items: QuickAccessItem[];
  onSelectItem: (item: QuickAccessItem) => void;
}

export function QuickAccess({ items, onSelectItem }: QuickAccessProps) {
  return (
    <section className="quick-section" aria-labelledby="quick-access-heading">
      <div className="quick-section__head">
        <span className="section-index">02 · Study artifacts</span>
        <h2 id="quick-access-heading" className="section-heading display">
          Quick Access
        </h2>
        <p className="quick-section__subtitle">
          Supporting material scoped to Binary Search.
        </p>
      </div>

      <ul className="quick-index">
        {items.map((item) => (
          <li key={item.id} className="quick-index__row">
            <button
              type="button"
              className="quick-row-btn"
              onClick={() => onSelectItem(item)}
            >
              <span className="quick-row-btn__glyph" aria-hidden="true">
                <ArtifactGlyph id={item.id} />
              </span>
              <span className="quick-row-btn__body">
                <span className="quick-row-btn__title-row">
                  <span className="quick-row-btn__title">{item.title}</span>
                  <span className="quick-row-btn__num mono">{item.index}</span>
                </span>
                <span className="quick-row-btn__desc">{item.description}</span>
              </span>
              <ArrowUpRight size={15} className="quick-row-btn__icon" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
