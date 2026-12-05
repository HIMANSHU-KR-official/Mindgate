import { useEffect, useRef } from 'react';
import { AlertCircle, X } from 'lucide-react';
import type { TutoringMessage } from '../../types/tutoring';
import { LearnerMessage } from './LearnerMessage';
import { TutorMessage } from './TutorMessage';
import './TutorConversation.css';

interface TutorConversationProps {
  messages: TutoringMessage[];
  isLoading: boolean;
  errorMessage: string | null;
  onDismissError: () => void;
}

export function TutorConversation({
  messages,
  isLoading,
  errorMessage,
  onDismissError,
}: TutorConversationProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [messages.length, isLoading]);

  return (
    <div className="conversation" aria-live="polite" aria-busy={isLoading}>
      {messages.length === 0 && !isLoading ? (
        <div className="conversation__empty">
          <p className="conversation__empty-title">No active tutoring prompts.</p>
          <p className="conversation__empty-copy">
            Start a New Run to load the Binary Search guided inquiry.
          </p>
        </div>
      ) : (
        <div className="conversation__list">
          {messages.map((msg) =>
            msg.role === 'tutor' ? (
              <TutorMessage key={msg.id} message={msg} />
            ) : (
              <LearnerMessage key={msg.id} message={msg} />
            )
          )}
        </div>
      )}

      {isLoading && (
        <div className="conversation__loading mono" role="status">
          <span className="conversation__pulse" aria-hidden="true" />
          <span>Evaluating reasoning and preparing next prompt…</span>
        </div>
      )}

      {errorMessage && (
        <div className="conversation__error" role="alert">
          <div className="conversation__error-text">
            <AlertCircle size={15} aria-hidden="true" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            className="conversation__error-close"
            onClick={onDismissError}
            aria-label="Dismiss error"
          >
            <X size={14} aria-hidden="true" />
          </button>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
}
