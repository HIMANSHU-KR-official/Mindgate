import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, UserPlus } from 'lucide-react';
import type { AuthSession, StudentProfile } from '../../types/platform';
import { MindmateMark, OnboardingArtwork } from '../graphics/MindmateMotifs';
import './AuthScreen.css';

interface AuthScreenProps {
  existingProfile: StudentProfile | null;
  onSignIn: (session: AuthSession) => void;
  onStartOnboarding: (prefill?: { method: 'email' | 'phone'; value: string }) => void;
  onUseSampleStudent: () => void;
}

export function AuthScreen({
  existingProfile,
  onSignIn,
  onStartOnboarding,
  onUseSampleStudent,
}: AuthScreenProps) {
  const [authMethod, setAuthMethod] = useState<'email' | 'phone'>('email');
  const [identifier, setIdentifier] = useState(existingProfile?.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = identifier.trim();

    if (!trimmed) {
      setError(
        authMethod === 'email'
          ? 'Enter your email address to continue.'
          : 'Enter your phone number to continue.'
      );
      return;
    }

    if (authMethod === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Enter a valid email address (for example, name@example.edu).');
      return;
    }

    if (authMethod === 'phone' && trimmed.replace(/\D/g, '').length < 7) {
      setError('Enter a valid phone number with at least 7 digits.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (existingProfile) {
      const matchesEmail =
        authMethod === 'email' &&
        existingProfile.email.toLowerCase() === trimmed.toLowerCase();
      const matchesPhone =
        authMethod === 'phone' &&
        Boolean(existingProfile.phone) &&
        existingProfile.phone?.replace(/\D/g, '') === trimmed.replace(/\D/g, '');

      if (matchesEmail || matchesPhone) {
        onSignIn({
          isAuthenticated: true,
          authMethod,
          identifier: trimmed,
          authMode: 'demo_local',
          signedInAt: new Date().toISOString(),
        });
        return;
      }
    }

    setError(
      'No local profile matches those credentials yet. Create a student profile below or continue with the sample learner.'
    );
  };

  return (
    <div className="auth-shell">
      <main className="auth-container">
        <section className="auth-editorial" aria-labelledby="auth-heading">
          <div className="auth-brand">
            <span className="auth-brand__mark" aria-hidden="true">
              <MindmateMark size={20} />
            </span>
            <div>
              <span className="auth-brand__name display">MINDMATE</span>
              <span className="auth-brand__tag">Teach, Don&apos;t Tell</span>
            </div>
          </div>

          <div className="auth-hero">
            <span className="auth-kicker">Personalized AI Learning Companion</span>
            <h1 id="auth-heading" className="auth-title display">
              Learn by reasoning, not by copying answers.
            </h1>
            <p className="auth-subtitle">
              Research structured notes, test recall through adaptive quizzes, and work through difficult concepts with a Socratic tutor that guides rather than spoils.
            </p>
          </div>

          <OnboardingArtwork />

          <div className="auth-honesty">
            <span className="auth-honesty__dot" aria-hidden="true" />
            <span>
              Demo authentication mode: profiles and sessions stay on this device until a live authentication provider is connected. Email and phone inputs are not verified externally.
            </span>
          </div>
        </section>

        <section className="auth-panel" aria-labelledby="login-heading">
          <div className="auth-panel__head">
            <h2 id="login-heading" className="auth-panel__title display">
              Sign in to MINDMATE
            </h2>
            <p className="auth-panel__desc">
              Continue your learning sessions or set up a new student profile.
            </p>
          </div>

          <div className="auth-tabs" role="tablist" aria-label="Sign-in method">
            <button
              type="button"
              role="tab"
              aria-selected={authMethod === 'email'}
              className={`auth-tab ${authMethod === 'email' ? 'is-active' : ''}`}
              onClick={() => {
                setAuthMethod('email');
                setError(null);
              }}
            >
              Email
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={authMethod === 'phone'}
              className={`auth-tab ${authMethod === 'phone' ? 'is-active' : ''}`}
              onClick={() => {
                setAuthMethod('phone');
                setIdentifier(existingProfile?.phone ?? '');
                setError(null);
              }}
            >
              Phone
            </button>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="auth-identifier" className="field__label">
                {authMethod === 'email' ? 'Email address' : 'Phone number'}
              </label>
              <input
                id="auth-identifier"
                type={authMethod === 'email' ? 'email' : 'tel'}
                className="field__input"
                placeholder={
                  authMethod === 'email' ? 'you@university.edu' : '+1 555 234 5678'
                }
                value={identifier}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  if (error) setError(null);
                }}
                autoComplete={authMethod === 'email' ? 'email' : 'tel'}
              />
            </div>

            <div className="field">
              <label htmlFor="auth-password" className="field__label">
                Password
              </label>
              <div className="field__password-wrap">
                <input
                  id="auth-password"
                  type={showPassword ? 'text' : 'password'}
                  className="field__input field__input--pw"
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (error) setError(null);
                  }}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="field__eye"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {error && (
              <div className="auth-error" role="alert">
                <AlertCircle size={15} aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="auth-submit">
              <span>Continue</span>
              <ArrowRight size={15} aria-hidden="true" />
            </button>
          </form>

          <div className="auth-divider">
            <span>New to MINDMATE?</span>
          </div>

          <div className="auth-secondary-actions">
            <button
              type="button"
              className="auth-create-btn"
              onClick={() =>
                onStartOnboarding(
                  identifier.trim() ? { method: authMethod, value: identifier.trim() } : undefined
                )
              }
            >
              <UserPlus size={15} aria-hidden="true" />
              <span>Create student profile</span>
            </button>

            <button
              type="button"
              className="auth-demo-btn"
              onClick={onUseSampleStudent}
            >
              Continue with sample student (Aarav Mehta)
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
