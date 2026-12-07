import React from 'react';
import { NavSection, UserRole } from '../types';
import { ROLE_PROFILES } from '../data/initialData';

interface AppShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  activeRole: UserRole;
  customUserName?: string;
  customNodeLabel?: string;
  pageTitle: string;
  mobileTitle: string;
  pageSubtitle: string;
  flBadgeText: string;
  onOpenAddMedicine: () => void;
  onOpenEmergencyModal: () => void;
  onOpenAuthPortal: () => void;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: Exclude<NavSection, 'auth'>; label: string; shortLabel: string; icon: string }[] = [
  { id: 'overview', label: 'Overview', shortLabel: 'Overview', icon: 'dashboard' },
  { id: 'medicines', label: 'Medicines', shortLabel: 'Meds', icon: 'medication' },
  { id: 'doctors', label: 'Doctors', shortLabel: 'Doctors', icon: 'calendar_month' },
  { id: 'emergency', label: 'Emergency', shortLabel: 'Emergency', icon: 'local_hospital' },
  { id: 'federated', label: 'Federated AI', shortLabel: 'Fed AI', icon: 'hub' },
  { id: 'contacts', label: 'Contacts', shortLabel: 'Contacts', icon: 'group' },
];

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  onNavigate,
  activeRole,
  customUserName,
  customNodeLabel,
  pageTitle,
  mobileTitle,
  pageSubtitle,
  flBadgeText,
  onOpenAddMedicine,
  onOpenEmergencyModal,
  onOpenAuthPortal,
  children,
}) => {
  const profile = ROLE_PROFILES[activeRole];
  const displayName = customUserName?.trim() || profile.displayName;
  const displaySubtitle = customNodeLabel?.trim() || profile.subtitle;
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('') || profile.initials;

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface font-body">
      {/* Desktop Persistent Navigation Sidebar */}
      <aside className="hidden lg:flex w-72 shrink-0 min-h-screen bg-light-surface-container-low border-r border-light-outline-variant p-6 flex-col justify-between gap-8 sticky top-0 h-screen">
        <div className="flex flex-col gap-6">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onNavigate('overview')}
            className="flex items-center gap-3 text-left rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
          >
            <div className="w-10 h-10 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                medication
              </span>
            </div>
            <div className="flex flex-col">
              <span className="font-headline text-title-md text-light-on-surface whitespace-nowrap">
                Smart-Medication
              </span>
              <span className="text-label-sm text-light-on-surface-variant whitespace-nowrap">
                Federated Care Portal
              </span>
            </div>
          </button>

          {/* Primary Navigation */}
          <nav aria-label="Main navigation" className="flex flex-col gap-1.5">
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full text-left flex items-center gap-3 min-h-[44px] px-3.5 py-2.5 rounded transition-colors duration-120 whitespace-nowrap shrink-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                    isActive
                      ? 'bg-light-secondary-container text-light-on-secondary-container'
                      : 'text-light-on-surface-variant hover:bg-light-surface-container hover:text-light-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span className="text-label-lg">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* User / Role Context Card */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-3 p-3.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
            <div className="w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
              <span className="text-label-lg">{initials}</span>
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-label-lg text-light-on-surface truncate">{displayName}</span>
              <span className="text-body-sm text-light-on-surface-variant truncate">{displaySubtitle}</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenAuthPortal}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-primary hover:bg-light-surface-variant transition-colors duration-120 text-label-md whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              swap_horiz
            </span>
            <span>Role Auth Portal</span>
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top App Bar */}
        <header className="lg:hidden bg-light-surface border-b border-light-outline-variant px-4 py-3 flex items-center justify-between gap-2 sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => onNavigate('overview')}
              aria-label="Go to Overview"
              className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                medication
              </span>
            </button>
            <div className="flex flex-col min-w-0">
              <span className="font-headline text-title-md text-light-on-surface truncate">
                {mobileTitle}
              </span>
              <span className="text-label-sm text-light-on-surface-variant truncate">
                {displayName} · {activeRole}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAuthPortal}
              aria-label="Switch role or sign in"
              className="inline-flex items-center justify-center min-h-[40px] px-2.5 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                account_circle
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenEmergencyModal}
              aria-label="Send emergency alert"
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3 py-2 rounded bg-light-error text-light-on-error text-label-md whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                emergency_share
              </span>
              <span>SOS</span>
            </button>
          </div>
        </header>

        {/* Desktop Top Header Bar */}
        <header className="hidden lg:flex bg-light-surface border-b border-light-outline-variant px-6 py-4 flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="font-headline text-headline-lg text-light-on-surface">{pageTitle}</h1>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container whitespace-nowrap">
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  shield_lock
                </span>
                <span className="text-label-md">{flBadgeText}</span>
              </span>
            </div>
            <p className="text-body-sm text-light-on-surface-variant">{pageSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAddMedicine}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-120 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                medication
              </span>
              <span className="text-label-lg">Add medicine</span>
            </button>

            <button
              type="button"
              onClick={onOpenEmergencyModal}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded bg-light-error text-light-on-error hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-error transition-opacity duration-120 whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                emergency_share
              </span>
              <span className="text-label-lg">Send emergency alert</span>
            </button>
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto flex flex-col gap-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Bottom Mobile Navigation Dock */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-20 bg-light-surface-container-low border-t border-light-outline-variant px-1.5 py-1.5 grid grid-cols-6 gap-1"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-h-[44px] rounded py-1 px-0.5 transition-colors duration-120 ${
                isActive
                  ? 'bg-light-secondary-container text-light-on-secondary-container'
                  : 'text-light-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                {item.icon}
              </span>
              <span className="text-label-sm truncate max-w-full">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
