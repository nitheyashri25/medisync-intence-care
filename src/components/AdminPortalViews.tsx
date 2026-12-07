import React, { useState } from 'react';
import {
  AdminSection,
  DirectoryAccount,
  HospitalWard,
  SecurityAuditEvent,
} from '../types';

interface AdminPortalViewsProps {
  section: AdminSection;
  metrics: {
    icuOccupancyPct: number;
    occupiedBeds: number;
    totalBeds: number;
    avgAmbulanceEta: string;
    activeUnits: number;
    smsDeliveryPct: string;
    alertsSent: number;
    flRound: number;
    privacyBudget: string;
  };
  accounts: DirectoryAccount[];
  wards: HospitalWard[];
  auditLogs: SecurityAuditEvent[];
  onUpdateAccountStatus: (
    id: string,
    status: DirectoryAccount['status']
  ) => Promise<void>;
}

export const AdminPortalViews: React.FC<AdminPortalViewsProps> = ({
  section,
  metrics,
  accounts,
  wards,
  auditLogs,
  onUpdateAccountStatus,
}) => {
  const [auditFilter, setAuditFilter] = useState<'All' | 'Allowed' | 'Blocked' | 'AuthFailed'>('All');

  if (section === 'admin_governance') {
    return (
      <div className="flex flex-col gap-6">
        <section aria-label="Federation and system metrics" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch">
          <article className="h-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label-md text-light-on-surface-variant">ICU occupancy</span>
              <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
                local_hospital
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                {metrics.icuOccupancyPct}%
              </span>
              <span className="text-body-sm text-light-on-surface-variant tabular-nums">
                {metrics.occupiedBeds} of {metrics.totalBeds} beds
              </span>
            </div>
          </article>

          <article className="h-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label-md text-light-on-surface-variant">Avg ambulance ETA</span>
              <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
                ambulance
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                {metrics.avgAmbulanceEta}
              </span>
              <span className="text-body-sm text-light-on-surface-variant tabular-nums">
                {metrics.activeUnits} active units
              </span>
            </div>
          </article>

          <article className="h-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-label-md text-light-on-surface-variant">Fast2SMS delivery</span>
              <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
                sms
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                {metrics.smsDeliveryPct}
              </span>
              <span className="text-body-sm text-light-on-surface-variant tabular-nums">
                {metrics.alertsSent.toLocaleString()} alerts sent
              </span>
            </div>
          </article>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <article className="lg:col-span-7 p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                Federated privacy &amp; session safeguards
              </h2>
              <span className="font-mono text-mono-md text-light-primary">
                Round #{metrics.flRound}
              </span>
            </div>
            <div className="p-4 rounded-md bg-light-surface-container-low flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">
                  Credential hashing
                </span>
                <span className="font-mono text-mono-md text-light-on-surface">
                  Scrypt + 16B random salt
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">
                  Session transport
                </span>
                <span className="font-mono text-mono-md text-light-on-surface">
                  HMAC-SHA256 Bearer (In-Memory)
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">
                  Differential privacy budget
                </span>
                <span className="font-mono text-mono-md text-light-primary">
                  {metrics.privacyBudget}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">
                  Cross-role enforcement
                </span>
                <span className="font-mono text-mono-md text-success">
                  Strict RBAC Active
                </span>
              </div>
            </div>
          </article>

          <article className="lg:col-span-5 p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4">
            <h2 className="font-headline text-headline-sm text-light-on-surface">
              Ward bed utilization
            </h2>
            <div className="flex flex-col gap-3">
              {wards.map((ward) => {
                const pct = Math.round((ward.occupiedBeds / ward.totalBeds) * 100);
                return (
                  <div key={ward.id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-body-sm text-light-on-surface">{ward.name}</span>
                      <span className="text-label-md tabular-nums">{pct}%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                      <div
                        className="h-full rounded-full bg-light-primary"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </article>
        </div>
      </div>
    );
  }

  if (section === 'admin_directory') {
    return (
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Role-based access directory
            </h2>
            <p className="text-body-sm text-light-on-surface-variant">
              Suspending a non-admin account immediately revokes API access on the server.
            </p>
          </div>
          <span className="text-label-md text-light-on-surface-variant tabular-nums">
            {accounts.length} accounts
          </span>
        </div>

        <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                <th scope="col" className="px-4 py-3.5 text-label-md text-light-on-surface-variant">
                  Account
                </th>
                <th scope="col" className="px-4 py-3.5 text-label-md text-light-on-surface-variant">
                  Role
                </th>
                <th scope="col" className="px-4 py-3.5 text-label-md text-light-on-surface-variant">
                  Permissions
                </th>
                <th scope="col" className="px-4 py-3.5 text-label-md text-light-on-surface-variant">
                  Status
                </th>
                <th scope="col" className="px-4 py-3.5 text-label-md text-light-on-surface-variant">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-light-outline-variant">
              {accounts.map((acc) => (
                <tr key={acc.id}>
                  <td className="px-4 py-4">
                    <div className="flex flex-col">
                      <span className="text-title-md text-light-on-surface">{acc.name}</span>
                      <span className="text-body-sm text-light-on-surface-variant">
                        {acc.subtitle}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-4 font-mono text-mono-md text-light-on-surface">
                    {acc.role}
                  </td>
                  <td className="px-4 py-4 text-body-sm text-light-on-surface-variant">
                    {acc.permissions}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-1 rounded-full ${
                        acc.status === 'Suspended'
                          ? 'bg-light-error-container text-light-on-error-container'
                          : acc.status === 'Admin' || acc.status === 'Pending'
                            ? 'bg-light-secondary-container text-light-on-secondary-container'
                            : 'bg-success text-on-success'
                      }`}
                    >
                      <span className="text-label-md">{acc.status}</span>
                    </span>
                  </td>
                  <td className="px-4 py-4">
                    {acc.role !== 'Admin' ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateAccountStatus(
                              acc.id,
                              acc.status === 'Suspended' ? 'Verified' : 'Suspended'
                            )
                          }
                          className={`min-h-[36px] px-3 py-1 rounded text-label-md whitespace-nowrap ${
                            acc.status === 'Suspended'
                              ? 'bg-light-primary text-light-on-primary'
                              : 'bg-light-error-container text-light-on-error-container'
                          }`}
                        >
                          {acc.status === 'Suspended' ? 'Restore' : 'Suspend'}
                        </button>
                      </div>
                    ) : (
                      <span className="text-body-sm text-light-on-surface-variant">Protected</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }

  // admin_audit
  const filteredLogs = auditLogs.filter(
    (log) => auditFilter === 'All' || log.outcome === auditFilter
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Security &amp; RBAC audit log
          </h2>
          <p className="text-body-sm text-light-on-surface-variant">
            Server-recorded authentication events, role checks, and clinical actions.
          </p>
        </div>

        <div role="tablist" aria-label="Filter audit outcome" className="flex flex-wrap gap-2">
          {(['All', 'Allowed', 'Blocked', 'AuthFailed'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={auditFilter === tab}
              onClick={() => setAuditFilter(tab)}
              className={`min-h-[36px] px-3.5 py-1.5 rounded-full text-label-md transition-colors ${
                auditFilter === tab
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
              <th scope="col" className="px-4 py-3 text-label-md text-light-on-surface-variant">
                Time
              </th>
              <th scope="col" className="px-4 py-3 text-label-md text-light-on-surface-variant">
                Actor &amp; Role
              </th>
              <th scope="col" className="px-4 py-3 text-label-md text-light-on-surface-variant">
                Event
              </th>
              <th scope="col" className="px-4 py-3 text-label-md text-light-on-surface-variant">
                Outcome
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-light-outline-variant">
            {filteredLogs.map((log) => (
              <tr key={log.id}>
                <td className="px-4 py-3.5 font-mono text-mono-md text-light-on-surface-variant tabular-nums whitespace-nowrap">
                  {log.timestamp}
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex flex-col">
                    <span className="text-label-lg text-light-on-surface">{log.actor}</span>
                    <span className="text-body-sm text-light-on-surface-variant">{log.role}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex flex-col">
                    <span className="font-mono text-mono-md text-light-on-surface">
                      {log.action}
                    </span>
                    <span className="text-body-sm text-light-on-surface-variant">{log.detail}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-full whitespace-nowrap ${
                      log.outcome === 'Allowed'
                        ? 'bg-success text-on-success'
                        : 'bg-light-error-container text-light-on-error-container'
                    }`}
                  >
                    <span className="text-label-md">{log.outcome}</span>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
