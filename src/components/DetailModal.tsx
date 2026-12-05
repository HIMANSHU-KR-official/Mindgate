import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import './DetailModal.css';

interface DetailModalProps {
  isOpen: boolean;
  eyebrow: string;
  title: string;
  summary: string;
  items: string[];
  footerNote: string;
  onClose: () => void;
}

export function DetailModal({
  isOpen,
  eyebrow,
  title,
  summary,
  items,
  footerNote,
  onClose,
}: DetailModalProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeButtonRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      previouslyFocused?.focus();
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
      >
        <div className="modal-panel__header">
          <div>
            <span className="modal-panel__eyebrow">{eyebrow}</span>
            <h2 id="modal-title" className="modal-panel__title display">
              {title}
            </h2>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <p className="modal-panel__summary">{summary}</p>

        <ul className="modal-panel__list">
          {items.map((item) => (
            <li key={item} className="modal-panel__list-item">
              <span className="modal-panel__bullet" aria-hidden="true" />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="modal-panel__footer">
          <p className="modal-panel__note">{footerNote}</p>
          <button type="button" className="modal-panel__btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
