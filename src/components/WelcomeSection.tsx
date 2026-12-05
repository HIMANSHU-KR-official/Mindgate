import type { UserProfile } from '../data/dashboardData';
import { LabHeaderArtwork } from './graphics/MindmateMotifs';
import './WelcomeSection.css';

interface WelcomeSectionProps {
  user: UserProfile;
}

export function WelcomeSection({ user }: WelcomeSectionProps) {
  return (
    <section className="welcome" aria-labelledby="welcome-heading">
      <div className="welcome__primary">
        <div className="welcome__eyebrow">
          <span className="welcome__track">Track 01 · {user.track}</span>
        </div>
        <h1 id="welcome-heading" className="welcome__title display">
          Welcome back, {user.firstName}.
        </h1>
        <p className="welcome__subtitle">
          Reason from first principles. MINDMATE guides you with focused questions rather than handing over answers.
        </p>
        <div className="welcome__meta">
          <span className="welcome__dot" aria-hidden="true" />
          <span>Learning principle: Teach, Don&apos;t Tell</span>
        </div>
      </div>

      <div className="welcome__visual">
        <LabHeaderArtwork />
      </div>
    </section>
  );
}
