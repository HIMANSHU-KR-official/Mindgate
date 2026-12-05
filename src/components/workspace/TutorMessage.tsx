import type { TutoringMessage } from '../../types/tutoring';
import './TutorMessage.css';

interface TutorMessageProps {
  message: TutoringMessage;
}

export function TutorMessage({ message }: TutorMessageProps) {
  const kindClass =
    message.kind === 'hint'
      ? 'tutor-msg--hint'
      : message.kind === 'clarification'
        ? 'tutor-msg--clarification'
        : message.kind === 'system_notice'
          ? 'tutor-msg--notice'
          : 'tutor-msg--default';

  const paragraphs = message.body.split('\n\n');

  return (
    <article className={`tutor-msg ${kindClass}`} aria-label={message.label}>
      <header className="tutor-msg__header">
        <span className="tutor-msg__label mono">{message.label}</span>
        <span className="tutor-msg__time mono">{message.createdAt}</span>
      </header>

      <div className="tutor-msg__body">
        {paragraphs.map((paragraph, index) => (
          <p key={index} className="tutor-msg__paragraph">
            {paragraph}
          </p>
        ))}
      </div>

      {message.codeSnippet && (
        <pre className="tutor-msg__code mono">
          <code>{message.codeSnippet}</code>
        </pre>
      )}
    </article>
  );
}
