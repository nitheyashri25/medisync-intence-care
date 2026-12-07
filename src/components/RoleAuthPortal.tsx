import React, { useState } from 'react';
import { UserRole } from '../types';
import { ROLE_PROFILES } from '../data/initialData';

interface RoleAuthPortalProps {
  initialRole: UserRole;
  onAuthenticated: (payload: {
    role: UserRole;
    fullName?: string;
    nodeLabel?: string;
    email: string;
  }) => void;
  onCancelBack: () => void;
}

const ROLES: UserRole[] = ['Patient', 'Doctor', 'Hospital', 'Admin'];

export const RoleAuthPortal: React.FC<RoleAuthPortalProps> = ({
  initialRole,
  onAuthenticated,
  onCancelBack,
}) => {
  const [authMode, setAuthMode] = useState<'signin' | 'register'>('signin');
  const [selectedRole, setSelectedRole] = useState<UserRole>(initialRole);
  const [email, setEmail] = useState<string>(ROLE_PROFILES[initialRole].emailPlaceholder);
  const [password, setPassword] = useState<string>('••••••••••••');
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [fullName, setFullName] = useState<string>('');
  const [nodeLabel, setNodeLabel] = useState<string>('');
  const [resetNotice, setResetNotice] = useState<boolean>(false);

  const activeProfile = ROLE_PROFILES[selectedRole];

  const handleRoleSelect = (role: UserRole) => {
    setSelectedRole(role);
    setEmail(ROLE_PROFILES[role].emailPlaceholder);
    setResetNotice(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAuthenticated({
      role: selectedRole,
      fullName: authMode === 'register' && fullName.trim() ? fullName.trim() : undefined,
      nodeLabel: authMode === 'register' && nodeLabel.trim() ? nodeLabel.trim() : undefined,
      email: email.trim() || activeProfile.emailPlaceholder,
    });
  };

  return (
    <main className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-light-surface text-light-on-surface font-body">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Mobile Compact Brand Banner */}
        <section
          aria-label="Smart-Medication overview"
          className="lg:hidden p-5 rounded-xl bg-light-primary text-light-on-primary flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  medication
                </span>
              </div>
              <span className="font-headline text-title-md text-light-on-primary">
                Smart-Medication
              </span>
            </div>
            <span className="font-mono text-mono-md text-light-on-primary-container">FL #14</span>
          </div>
          <h1 className="font-headline text-headline-md text-light-on-primary text-balance">
            Privacy-first care across every role
          </h1>
          <p className="text-body-sm text-light-on-primary-container">
            Local records stay on your node while federated models stay in sync.
          </p>
        </section>

        {/* Desktop Left Brand & Federated Trust Panel */}
        <section
          aria-label="Smart-Medication overview"
          className="hidden lg:flex lg:col-span-5 p-8 lg:p-10 rounded-xl bg-light-primary text-light-on-primary flex-col justify-between gap-8"
        >
          <div className="flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-md bg-light-primary-container text-light-on-primary-container flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  medication
                </span>
              </div>
              <div className="flex flex-col">
                <span className="font-headline text-title-lg text-light-on-primary">
                  Smart-Medication
                </span>
                <span className="text-label-sm text-light-on-primary-container">
                  Federated Care Network
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h1 className="font-headline text-headline-lg text-light-on-primary text-balance">
                Privacy-first care, connected across every role
              </h1>
              <p className="text-body-md text-light-on-primary-container text-pretty">
                Patients, doctors, hospitals, and admins collaborate securely while keeping medical
                records on local nodes.
              </p>
            </div>

            <ul className="flex flex-col gap-4 pt-2">
              <li className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-[20px] text-light-on-primary-container shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  schedule
                </span>
                <span className="text-body-sm text-light-on-primary">
                  Automated medicine reminders with Fast2SMS trusted contact alerts
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-[20px] text-light-on-primary-container shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  shield_lock
                </span>
                <span className="text-body-sm text-light-on-primary">
                  Federated learning trains ADR &amp; adherence models without raw data uploads
                </span>
              </li>
              <li className="flex items-start gap-3">
                <span
                  className="material-symbols-outlined text-[20px] text-light-on-primary-container shrink-0 mt-0.5"
                  aria-hidden="true"
                >
                  local_hospital
                </span>
                <span className="text-body-sm text-light-on-primary">
                  Real-time ICU bed availability, ambulance tracking, and GPS emergency SOS
                </span>
              </li>
            </ul>
          </div>

          <div className="pt-6 border-t border-light-on-primary/20 flex items-center justify-between gap-3">
            <span className="text-label-md text-light-on-primary-container">
              FL Round #14 · 12 Hospitals
            </span>
            <span className="font-mono text-mono-md text-light-on-primary">TLS 1.3</span>
          </div>
        </section>

        {/* Right Auth Card */}
        <section
          aria-label="Role-based sign in"
          className="lg:col-span-7 p-5 sm:p-8 lg:p-10 rounded-xl bg-light-surface-container-lowest border border-light-outline-variant shadow-[0_8px_24px_-4px_rgba(0,32,29,0.08)] flex flex-col justify-center gap-6"
        >
          {/* Sign in / Create account Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant pb-4">
            <div className="flex flex-col gap-0.5">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                {authMode === 'signin' ? 'Welcome back' : 'Create role account'}
              </h2>
              <p className="text-body-sm text-light-on-surface-variant">
                {authMode === 'signin'
                  ? 'Sign in with your role credentials'
                  : 'Provision a local federated node credential'}
              </p>
            </div>
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="inline-flex p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'signin'}
                onClick={() => setAuthMode('signin')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded inline-flex items-center text-label-md transition-colors duration-120 whitespace-nowrap ${
                  authMode === 'signin'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={authMode === 'register'}
                onClick={() => setAuthMode('register')}
                className={`min-h-[36px] px-3.5 py-1.5 rounded inline-flex items-center text-label-md transition-colors duration-120 whitespace-nowrap ${
                  authMode === 'register'
                    ? 'bg-light-primary text-light-on-primary'
                    : 'text-light-on-surface-variant hover:text-light-on-surface'
                }`}
              >
                Register
              </button>
            </div>
          </div>

          {/* Role Selector Tabs */}
          <div className="flex flex-col gap-2">
            <span className="text-label-md text-light-on-surface">Account role</span>
            <div role="tablist" aria-label="Account role" className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ROLES.map((role) => {
                const isSelected = selectedRole === role;
                return (
                  <button
                    key={role}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => handleRoleSelect(role)}
                    className={`min-h-[44px] px-3 py-2 rounded border text-label-md transition-colors duration-120 whitespace-nowrap ${
                      isSelected
                        ? 'bg-light-secondary-container border-light-primary text-light-on-secondary-container'
                        : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container'
                    }`}
                  >
                    {role}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Auth Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {authMode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-light-on-surface">Full name</span>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={activeProfile.displayName}
                    className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-label-md text-light-on-surface">Node or Hospital ID</span>
                  <input
                    type="text"
                    value={nodeLabel}
                    onChange={(e) => setNodeLabel(e.target.value)}
                    placeholder={activeProfile.subtitle}
                    className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                  />
                </label>
              </div>
            )}

            <label className="flex flex-col gap-1.5">
              <span className="text-label-md text-light-on-surface">{activeProfile.emailLabel}</span>
              <div className="relative flex items-center">
                <span
                  aria-hidden="true"
                  className="material-symbols-outlined text-[20px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
                >
                  {activeProfile.icon}
                </span>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  inputMode="email"
                  aria-describedby="login-email-hint"
                  className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                />
              </div>
              <span id="login-email-hint" className="text-body-sm text-light-on-surface-variant">
                {activeProfile.emailHint}
              </span>
            </label>

            <label className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-md text-light-on-surface">Password</span>
                <button
                  type="button"
                  onClick={() => setResetNotice(true)}
                  className="text-label-sm text-light-primary hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  aria-describedby="login-pass-hint"
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 inline-flex items-center justify-center w-9 h-9 rounded-full text-light-on-surface-variant hover:bg-light-surface-container"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    {showPassword ? 'visibility_off' : 'visibility'}
                  </span>
                </button>
              </div>
              <span id="login-pass-hint" className="text-body-sm text-light-on-surface-variant">
                Passwords are hashed and sessions use secure role-verified cookies
              </span>
            </label>

            {resetNotice && (
              <div
                role="status"
                className="p-3 rounded-md bg-light-secondary-container text-light-on-secondary-container text-body-sm flex items-center justify-between gap-2"
              >
                <span>Local key recovery link queued for {email || activeProfile.emailPlaceholder}.</span>
                <button
                  type="button"
                  onClick={() => setResetNotice(false)}
                  className="text-label-sm underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row gap-3">
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:opacity-90 transition-colors duration-120 whitespace-nowrap"
              >
                <span className="text-label-lg">
                  {authMode === 'register'
                    ? `Create ${selectedRole} account`
                    : `Sign in as ${selectedRole}`}
                </span>
              </button>
              <button
                type="button"
                onClick={onCancelBack}
                className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 rounded bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container transition-colors duration-120 text-label-lg whitespace-nowrap"
              >
                Back to workspace
              </button>
            </div>
          </form>

          {/* Federated Security Footer */}
          <div className="pt-4 border-t border-light-outline-variant flex items-center gap-2.5 text-light-on-surface-variant">
            <span className="material-symbols-outlined text-[18px] text-light-primary shrink-0" aria-hidden="true">
              shield_lock
            </span>
            <span className="text-body-sm">
              Role-based access control · Local hospital data never leaves your node
            </span>
          </div>
        </section>
      </div>
    </main>
  );
};
