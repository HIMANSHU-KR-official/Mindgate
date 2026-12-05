import { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Check, Plus } from 'lucide-react';
import type {
  EducationCategory,
  LearningLevel,
  StudentProfile,
} from '../../types/platform';
import { MindmateMark } from '../graphics/MindmateMotifs';
import './OnboardingFlow.css';

interface OnboardingFlowProps {
  initialProfile?: StudentProfile | null;
  prefill?: { method: 'email' | 'phone'; value: string };
  onBackToLogin: () => void;
  onSaveProfile: (profile: StudentProfile) => void;
}

const EDUCATION_CATEGORIES: EducationCategory[] = [
  'School student',
  'College student',
  'University student',
  'Working professional',
  'Self-learner',
  'Other',
];

const SUGGESTED_INTERESTS = [
  'Data Structures & Algorithms',
  'Java',
  'Python',
  'Operating Systems',
  'DBMS',
  'System Design',
  'Computer Networks',
  'Web Engineering',
];

const LEARNING_LEVELS: Array<{
  level: LearningLevel;
  description: string;
}> = [
  {
    level: 'Beginner',
    description: 'Start from core intuition, simple examples, and foundational definitions.',
  },
  {
    level: 'Intermediate',
    description: 'Connect concepts to practical code, trade-offs, and problem solving.',
  },
  {
    level: 'Advanced',
    description: 'Focus on edge cases, performance invariants, and deep reasoning.',
  },
];

export function OnboardingFlow({
  initialProfile,
  prefill,
  onBackToLogin,
  onSaveProfile,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [error, setError] = useState<string | null>(null);

  // Step 1: Identity
  const [fullName, setFullName] = useState(initialProfile?.fullName ?? '');
  const [email, setEmail] = useState(
    initialProfile?.email ?? (prefill?.method === 'email' ? prefill.value : '')
  );
  const [phone, setPhone] = useState(
    initialProfile?.phone ?? (prefill?.method === 'phone' ? prefill.value : '')
  );

  // Step 2: Education
  const [educationCategory, setEducationCategory] = useState<EducationCategory>(
    initialProfile?.educationCategory ?? 'College student'
  );
  const [institutionName, setInstitutionName] = useState(
    initialProfile?.institutionName ?? ''
  );
  const [degreeProgram, setDegreeProgram] = useState(
    initialProfile?.degreeProgram ?? ''
  );
  const [branchSpecialization, setBranchSpecialization] = useState(
    initialProfile?.branchSpecialization ?? ''
  );
  const [yearSemester, setYearSemester] = useState(
    initialProfile?.yearSemester ?? ''
  );
  const [classGrade, setClassGrade] = useState(initialProfile?.classGrade ?? '');
  const [schoolBoard, setSchoolBoard] = useState(initialProfile?.schoolBoard ?? '');

  // Step 3: Interests & Level
  const [interests, setInterests] = useState<string[]>(
    initialProfile?.interests ?? ['Data Structures & Algorithms', 'Java']
  );
  const [customInterest, setCustomInterest] = useState('');
  const [preferredLevel, setPreferredLevel] = useState<LearningLevel>(
    initialProfile?.preferredLevel ?? 'Intermediate'
  );

  const isHigherEd =
    educationCategory === 'College student' || educationCategory === 'University student';
  const isSchool = educationCategory === 'School student';

  const validateAndAdvance = () => {
    setError(null);

    if (step === 1) {
      if (!fullName.trim()) {
        setError('Please enter your full name.');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setError('Please enter a valid email address.');
        return;
      }
      setStep(2);
      return;
    }

    if (step === 2) {
      if (isHigherEd) {
        if (!institutionName.trim() || !degreeProgram.trim() || !branchSpecialization.trim() || !yearSemester.trim()) {
          setError('Please complete your institution, degree, branch, and current year/semester.');
          return;
        }
      }
      if (isSchool && !classGrade.trim()) {
        setError('Please enter your current class or grade.');
        return;
      }
      setStep(3);
    }
  };

  const handleToggleInterest = (subject: string) => {
    setError(null);
    setInterests((prev) =>
      prev.includes(subject) ? prev.filter((item) => item !== subject) : [...prev, subject]
    );
  };

  const handleAddCustomInterest = () => {
    const trimmed = customInterest.trim();
    if (!trimmed) return;
    if (!interests.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setInterests((prev) => [...prev, trimmed]);
    }
    setCustomInterest('');
    setError(null);
  };

  const handleSave = () => {
    if (interests.length === 0) {
      setError('Select at least one learning subject or interest.');
      return;
    }

    const now = new Date().toISOString();
    const profile: StudentProfile = {
      id: initialProfile?.id ?? `student-${Date.now()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      educationCategory,
      institutionName: isHigherEd ? institutionName.trim() : undefined,
      degreeProgram: isHigherEd ? degreeProgram.trim() : undefined,
      branchSpecialization: isHigherEd ? branchSpecialization.trim() : undefined,
      yearSemester: isHigherEd ? yearSemester.trim() : undefined,
      classGrade: isSchool ? classGrade.trim() : undefined,
      schoolBoard: isSchool && schoolBoard.trim() ? schoolBoard.trim() : undefined,
      interests,
      preferredLevel,
      authMode: 'demo_local',
      createdAt: initialProfile?.createdAt ?? now,
      updatedAt: now,
    };

    onSaveProfile(profile);
  };

  const stepLabels = [
    { num: 1, title: 'Identity' },
    { num: 2, title: 'Education' },
    { num: 3, title: 'Focus & level' },
  ];

  return (
    <div className="onboard-shell">
      <header className="onboard-header">
        <div className="onboard-header__inner">
          <div className="onboard-brand">
            <span className="onboard-brand__mark" aria-hidden="true">
              <MindmateMark size={18} />
            </span>
            <span className="onboard-brand__name display">MINDMATE</span>
          </div>
          <span className="onboard-step-label mono">Step {step} of 3</span>
        </div>
      </header>

      <main className="onboard-main">
        <div className="onboard-card">
          <nav className="onboard-progress" aria-label="Onboarding progress">
            {stepLabels.map((item) => {
              const isDone = step > item.num;
              const isCurrent = step === item.num;
              return (
                <div
                  key={item.num}
                  className={`progress-step ${isCurrent ? 'is-current' : ''} ${
                    isDone ? 'is-done' : ''
                  }`}
                >
                  <span className="progress-step__num mono">
                    {isDone ? <Check size={12} aria-hidden="true" /> : `0${item.num}`}
                  </span>
                  <span className="progress-step__title">{item.title}</span>
                </div>
              );
            })}
          </nav>

          {step === 1 && (
            <section className="onboard-section" aria-labelledby="step1-heading">
              <div>
                <h1 id="step1-heading" className="onboard-title display">
                  Create your student profile
                </h1>
                <p className="onboard-desc">
                  Tell MINDMATE who you are so topics, examples, and practice questions align with your background.
                </p>
              </div>

              <div className="onboard-fields">
                <div className="field">
                  <label htmlFor="ob-fullname" className="field__label">
                    Full name *
                  </label>
                  <input
                    id="ob-fullname"
                    type="text"
                    className="field__input"
                    placeholder="e.g., Aarav Mehta"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="ob-email" className="field__label">
                    Email address *
                  </label>
                  <input
                    id="ob-email"
                    type="email"
                    className="field__input"
                    placeholder="you@university.edu"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>

                <div className="field">
                  <label htmlFor="ob-phone" className="field__label">
                    Phone number <span className="field__optional">(optional)</span>
                  </label>
                  <input
                    id="ob-phone"
                    type="tel"
                    className="field__input"
                    placeholder="+1 555 234 5678"
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                  />
                </div>
              </div>
            </section>
          )}

          {step === 2 && (
            <section className="onboard-section" aria-labelledby="step2-heading">
              <div>
                <h1 id="step2-heading" className="onboard-title display">
                  Your current education context
                </h1>
                <p className="onboard-desc">
                  Select your category to reveal relevant academic fields.
                </p>
              </div>

              <div className="category-grid" role="radiogroup" aria-label="Education category">
                {EDUCATION_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    role="radio"
                    aria-checked={educationCategory === category}
                    className={`category-option ${
                      educationCategory === category ? 'is-selected' : ''
                    }`}
                    onClick={() => {
                      setEducationCategory(category);
                      setError(null);
                    }}
                  >
                    {category}
                  </button>
                ))}
              </div>

              {isHigherEd && (
                <div className="conditional-panel">
                  <span className="conditional-panel__title">
                    {educationCategory} details
                  </span>
                  <div className="onboard-grid-2">
                    <div className="field">
                      <label htmlFor="ob-institution" className="field__label">
                        College / University name *
                      </label>
                      <input
                        id="ob-institution"
                        type="text"
                        className="field__input"
                        placeholder="e.g., National Institute of Technology"
                        value={institutionName}
                        onChange={(event) => setInstitutionName(event.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="ob-degree" className="field__label">
                        Degree or program *
                      </label>
                      <input
                        id="ob-degree"
                        type="text"
                        className="field__input"
                        placeholder="e.g., B.Tech / B.Sc / M.S."
                        value={degreeProgram}
                        onChange={(event) => setDegreeProgram(event.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="ob-branch" className="field__label">
                        Branch or specialization *
                      </label>
                      <input
                        id="ob-branch"
                        type="text"
                        className="field__input"
                        placeholder="e.g., Computer Science"
                        value={branchSpecialization}
                        onChange={(event) => setBranchSpecialization(event.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="ob-year" className="field__label">
                        Current year / semester *
                      </label>
                      <input
                        id="ob-year"
                        type="text"
                        className="field__input"
                        placeholder="e.g., Year 2 · Semester 4"
                        value={yearSemester}
                        onChange={(event) => setYearSemester(event.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}

              {isSchool && (
                <div className="conditional-panel">
                  <span className="conditional-panel__title">School details</span>
                  <div className="onboard-grid-2">
                    <div className="field">
                      <label htmlFor="ob-grade" className="field__label">
                        Class / grade *
                      </label>
                      <input
                        id="ob-grade"
                        type="text"
                        className="field__input"
                        placeholder="e.g., Grade 11"
                        value={classGrade}
                        onChange={(event) => setClassGrade(event.target.value)}
                      />
                    </div>
                    <div className="field">
                      <label htmlFor="ob-board" className="field__label">
                        Board <span className="field__optional">(if applicable)</span>
                      </label>
                      <input
                        id="ob-board"
                        type="text"
                        className="field__input"
                        placeholder="e.g., CBSE, ICSE, IB, State"
                        value={schoolBoard}
                        onChange={(event) => setSchoolBoard(event.target.value)}
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {step === 3 && (
            <section className="onboard-section" aria-labelledby="step3-heading">
              <div>
                <h1 id="step3-heading" className="onboard-title display">
                  Subjects &amp; learning pace
                </h1>
                <p className="onboard-desc">
                  Choose the topics you want prioritized on your dashboard and your preferred depth.
                </p>
              </div>

              <div className="field">
                <span className="field__label">Learning interests *</span>
                <div className="interest-chips">
                  {SUGGESTED_INTERESTS.map((subject) => {
                    const active = interests.includes(subject);
                    return (
                      <button
                        key={subject}
                        type="button"
                        aria-pressed={active}
                        className={`interest-chip ${active ? 'is-selected' : ''}`}
                        onClick={() => handleToggleInterest(subject)}
                      >
                        {subject}
                      </button>
                    );
                  })}
                  {interests
                    .filter((item) => !SUGGESTED_INTERESTS.includes(item))
                    .map((custom) => (
                      <button
                        key={custom}
                        type="button"
                        aria-pressed={true}
                        className="interest-chip is-selected"
                        onClick={() => handleToggleInterest(custom)}
                      >
                        {custom} ×
                      </button>
                    ))}
                </div>

                <div className="custom-interest-row">
                  <input
                    type="text"
                    className="field__input"
                    placeholder="Add another subject (e.g., Discrete Math)"
                    aria-label="Add custom learning interest"
                    value={customInterest}
                    onChange={(event) => setCustomInterest(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        handleAddCustomInterest();
                      }
                    }}
                  />
                  <button
                    type="button"
                    className="add-interest-btn"
                    onClick={handleAddCustomInterest}
                  >
                    <Plus size={14} aria-hidden="true" />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div className="field">
                <span className="field__label">Preferred learning level *</span>
                <div className="level-list" role="radiogroup" aria-label="Preferred learning level">
                  {LEARNING_LEVELS.map((item) => (
                    <button
                      key={item.level}
                      type="button"
                      role="radio"
                      aria-checked={preferredLevel === item.level}
                      className={`level-option ${
                        preferredLevel === item.level ? 'is-selected' : ''
                      }`}
                      onClick={() => setPreferredLevel(item.level)}
                    >
                      <span className="level-option__name">{item.level}</span>
                      <span className="level-option__desc">{item.description}</span>
                    </button>
                  ))}
                </div>
              </div>
            </section>
          )}

          {error && (
            <div className="auth-error" role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="onboard-actions">
            <button
              type="button"
              className="onboard-back-btn"
              onClick={() => {
                setError(null);
                if (step === 1) {
                  onBackToLogin();
                } else {
                  setStep((prev) => (prev === 3 ? 2 : 1));
                }
              }}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <span>{step === 1 ? 'Back to Sign In' : 'Back'}</span>
            </button>

            {step < 3 ? (
              <button
                type="button"
                className="onboard-next-btn"
                onClick={validateAndAdvance}
              >
                <span>Continue</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="onboard-next-btn"
                onClick={handleSave}
              >
                <Check size={14} aria-hidden="true" />
                <span>Save Profile</span>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
