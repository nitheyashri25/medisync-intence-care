import React from 'react';
import { AuthenticatedUser, NavSection, UserRole } from '../types';

interface NavItemConfig {
  id: Exclude<NavSection, 'auth'>;
  label: string;
  shortLabel: string;
  icon: string;
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItemConfig[]> = {
  Patient: [
    { id: 'overview', label: 'Care Overview', shortLabel: 'Overview', icon: 'dashboard' },
    { id: 'medicines', label: 'Medicines & ADR', shortLabel: 'Meds', icon: 'medication' },
    { id: 'doctors', label: 'Book Doctor', shortLabel: 'Doctors', icon: 'calendar_month' },
    { id: 'emergency', label: 'Emergency & SOS', shortLabel: 'SOS', icon: 'local_hospital' },
    { id: 'contacts', label: 'Trusted Contacts', shortLabel: 'Contacts', icon: 'group' },
  ],
  Doctor: [
    { id: 'doc_queue', label: 'Clinical Queue', shortLabel: 'Queue', icon: 'stethoscope' },
    { id: 'doc_adr', label: 'ADR Reviews', shortLabel: 'ADR', icon: 'clinical_notes' },
    { id: 'doc_rx', label: 'Rx Orders', shortLabel: 'Orders', icon: 'prescriptions' },
    { id: 'doc_emergency', label: 'ICU Triage', shortLabel: 'ICU', icon: 'local_hospital' },
  ],
  Hospital: [
    { id: 'hosp_uploads', label: 'Dataset Upload', shortLabel: 'Upload', icon: 'upload_file' },
    { id: 'hosp_wards', label: 'Ward & ICU Beds', shortLabel: 'Wards', icon: 'bed' },
    { id: 'hosp_dispatch', label: 'Fleet Dispatch', shortLabel: 'Fleet', icon: 'ambulance' },
  ],
  Admin: [
    { id: 'admin_governance', label: 'Governance', shortLabel: 'System', icon: 'hub' },
    { id: 'admin_directory', label: 'Role Directory', shortLabel: 'Roles', icon: 'admin_panel_settings' },
    { id: 'admin_audit', label: 'Security Audit', shortLabel: 'Audit', icon: 'policy' },
  ],
};

interface AppShellProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  user: AuthenticatedUser;
  pageTitle: string;
  mobileTitle: string;
  pageSubtitle: string;
  flBadgeText: string;
  onOpenAddMedicine?: () => void;
  onOpenEmergencyModal?: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  activeSection,
  onNavigate,
  user,
  pageTitle,
  mobileTitle,
  pageSubtitle,
  flBadgeText,
  onOpenAddMedicine,
  onOpenEmergencyModal,
  onSignOut,
  children,
}) => {
  const navItems = ROLE_NAV_ITEMS[user.role];
  const homeSection = navItems[0].id;
  const initials =
    user.displayName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('') || user.role[0];

  const mobileGridClass =
    navItems.length === 5
      ? 'grid-cols-5'
      : navItems.length === 4
        ? 'grid-cols-4'
        : 'grid-cols-3';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-light-surface text-light-on-surface font-body">
      {/* Desktop Persistent Role-Scoped Sidebar */}
      <aside className="hidden lg:flex w-72 shrink-0 min-h-screen bg-light-surface-container-low border-r border-light-outline-variant p-6 flex-col justify-between gap-8 sticky top-0 h-screen">
        <div className="flex flex-col gap-6">
          {/* Brand Mark */}
          <button
            type="button"
            onClick={() => onNavigate(homeSection)}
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
                {user.role} Workspace
              </span>
            </div>
          </button>

          {/* Role-Isolated Navigation */}
          <nav aria-label={`${user.role} navigation`} className="flex flex-col gap-1.5">
            {navItems.map((item) => {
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

        {/* Authenticated User & Sign Out */}
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-3 p-3.5 rounded-md bg-light-surface-container-lowest border border-light-outline-variant">
            <div className="w-10 h-10 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center shrink-0">
              <span className="text-label-lg">{initials}</span>
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-label-lg text-light-on-surface truncate">
                {user.displayName}
              </span>
              <span className="text-body-sm text-light-on-surface-variant truncate">
                {user.nodeLabel}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full inline-flex items-center justify-center gap-2 min-h-[40px] px-3.5 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-primary hover:bg-light-surface-variant transition-colors duration-120 text-label-md whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              logout
            </span>
            <span>Sign out &amp; switch role</span>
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
              onClick={() => onNavigate(homeSection)}
              aria-label={`Go to ${user.role} home`}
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
                {user.displayName} · {user.role}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSignOut}
              aria-label="Sign out and switch role"
              className="inline-flex items-center justify-center min-h-[40px] px-2.5 py-1.5 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface text-label-md whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
            </button>
            {user.role === 'Patient' && onOpenEmergencyModal && (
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
            )}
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
            {user.role === 'Patient' && onOpenAddMedicine && onOpenEmergencyModal && (
              <>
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
              </>
            )}

            {user.role === 'Doctor' && (
              <button
                type="button"
                onClick={() => onNavigate('doc_adr')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-120 whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  clinical_notes
                </span>
                <span className="text-label-lg">Review ADR alerts</span>
              </button>
            )}

            {user.role === 'Hospital' && (
              <button
                type="button"
                onClick={() => onNavigate('hosp_wards')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-120 whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  bed
                </span>
                <span className="text-label-lg">Manage ICU beds</span>
              </button>
            )}

            {user.role === 'Admin' && (
              <button
                type="button"
                onClick={() => onNavigate('admin_audit')}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-120 whitespace-nowrap shrink-0"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  policy
                </span>
                <span className="text-label-lg">Inspect security audit</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl w-full mx-auto flex flex-col gap-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Bottom Mobile Navigation Dock (Role-Scoped) */}
      <nav
        aria-label="Mobile navigation"
        className={`lg:hidden fixed bottom-0 inset-x-0 z-20 bg-light-surface-container-low border-t border-light-outline-variant px-1.5 py-1.5 grid ${mobileGridClass} gap-1`}
      >
        {navItems.map((item) => {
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
