import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { UserProfile } from '../data/dashboardData';
import type { StudentProfile } from '../types/platform';
import { MindmateMark } from './graphics/MindmateMotifs';
import './TopNav.css';

interface TopNavProps {
  user: UserProfile;
  studentProfile?: StudentProfile | null;
  onOpenPhilosophy: () => void;
  onEditProfile?: () => void;
  onSignOut?: () => void;
}

export function TopNav({
  user,
  studentProfile,
  onOpenPhilosophy,
  onEditProfile,
  onSignOut,
}: TopNavProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setProfileOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [profileOpen]);

  return (
    <header className="top-nav">
      <div className="top-nav__inner">
        <div className="top-nav__left">
          <a href="#main-content" className="brand" aria-label="MINDMATE Home">
            <span className="brand__mark" aria-hidden="true">
              <MindmateMark size={19} />
            </span>
            <span className="brand__text">
              <span className="brand__name display">MINDMATE</span>
              <span className="brand__sub">Teach, Don&apos;t Tell</span>
            </span>
          </a>
        </div>

        <nav className="top-nav__links" aria-label="Primary navigation">
          <a href="#main-content" className="nav-item nav-item--active" aria-current="page">
            <span className="nav-item__index mono" aria-hidden="true">
              01
            </span>
            <span>Dashboard</span>
          </a>
          <button type="button" className="nav-item" onClick={onOpenPhilosophy}>
            <span className="nav-item__index mono" aria-hidden="true">
              02
            </span>
            <span>Pedagogy</span>
          </button>
        </nav>

        <div className="top-nav__right" ref={menuRef}>
          <button
            type="button"
            className="profile-trigger"
            aria-label={`${user.name} profile menu`}
            aria-expanded={profileOpen}
            aria-haspopup="menu"
            onClick={() => setProfileOpen((prev) => !prev)}
          >
            <span className="profile-trigger__avatar mono" aria-hidden="true">
              {user.initials}
            </span>
            <span className="profile-trigger__meta">
              <span className="profile-trigger__name">{user.name}</span>
              <span className="profile-trigger__role">{user.role}</span>
            </span>
            <ChevronDown
              size={14}
              className={`profile-trigger__chevron ${profileOpen ? 'is-open' : ''}`}
              aria-hidden="true"
            />
          </button>

          {profileOpen && (
            <div className="profile-menu" role="menu" aria-label="Learner profile">
              <div className="profile-menu__header">
                <p className="profile-menu__name">{user.name}</p>
                <p className="profile-menu__track">{user.track}</p>
              </div>
              <div className="profile-menu__divider" />
              <div className="profile-menu__info">
                <span className="profile-menu__label">Learning level</span>
                <span className="profile-menu__value">
                  {studentProfile?.preferredLevel ?? 'Intermediate'} · Socratic Inquiry
                </span>
              </div>
              <button
                type="button"
                role="menuitem"
                className="profile-menu__action"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenPhilosophy();
                }}
              >
                Read &ldquo;Teach, Don&apos;t Tell&rdquo; Brief
              </button>
              {onEditProfile && (
                <button
                  type="button"
                  role="menuitem"
                  className="profile-menu__action"
                  onClick={() => {
                    setProfileOpen(false);
                    onEditProfile();
                  }}
                >
                  Edit student profile
                </button>
              )}
              {onSignOut && (
                <button
                  type="button"
                  role="menuitem"
                  className="profile-menu__action"
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut();
                  }}
                >
                  Sign out
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
