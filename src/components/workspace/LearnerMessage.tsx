import type { TutoringMessage } from '../../types/tutoring';
import './LearnerMessage.css';

interface LearnerMessageProps {
  message: TutoringMessage;
}

export function LearnerMessage({ message }: LearnerMessageProps) {
  return (
    <article className="learner-msg" aria-label={`Learner ${message.label}`}>
      <header className="learner-msg__header">
        <span className="learner-msg__label mono">YOU · {message.label}</span>
        <span className="learner-msg__time mono">{message.createdAt}</span>
      </header>
      <p className="learner-msg__body">{message.body}</p>
    </article>
  );
}
