import React, { useState } from 'react';
import { Appointment, HospitalCapacity, Medication, NavSection, TrustedContact } from '../types';

interface OverviewDashboardProps {
  medications: Medication[];
  nextAppointment: Appointment;
  hospitals: HospitalCapacity[];
  contacts: TrustedContact[];
  onMarkTaken: (id: string) => void;
  onSnooze: (id: string) => void;
  onNavigate: (section: NavSection) => void;
}

export const OverviewDashboard: React.FC<OverviewDashboardProps> = ({
  medications,
  nextAppointment,
  hospitals,
  contacts,
  onMarkTaken,
  onSnooze,
  onNavigate,
}) => {
  const [alertDismissed, setAlertDismissed] = useState(false);

  const dueMeds = medications.filter((m) => m.status !== 'taken');
  const takenMeds = medications.filter((m) => m.status === 'taken');
  const nextDue = dueMeds[0] ?? null;

  // Weekly adherence calculation grounded to 24 prior doses + today's doses
  const weeklyBaseTaken = 24;
  const totalWeeklyDoses = weeklyBaseTaken + medications.length;
  const completedWeeklyDoses = weeklyBaseTaken + takenMeds.length;
  const adherencePct = Math.round((completedWeeklyDoses / totalWeeklyDoses) * 100);

  const primaryHospital = hospitals[0];
  const primaryContact = contacts.find((c) => c.priority === 'Primary') ?? contacts[0];

  return (
    <div className="flex flex-col gap-6">
      {/* Upcoming Dose Alert */}
      {!alertDismissed && nextDue && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 p-4 rounded-md bg-warning text-on-warning"
        >
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
              schedule
            </span>
            <span className="text-body-md">
              {nextDue.name} is{' '}
              {nextDue.status === 'snoozed'
                ? `snoozed (${nextDue.snoozedUntil})`
                : `due in 15 minutes (${nextDue.scheduledTime})`}
              . SMS reminder queued for trusted contact {primaryContact?.name ?? 'Rohan Sharma'}.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setAlertDismissed(true)}
            aria-label="Dismiss alert"
            className="inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-white/15 transition-colors duration-120 shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {/* Glanceable Top Metrics */}
      <section aria-label="Key care metrics" className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 items-stretch">
        <article className="h-full p-5 sm:p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-label-md text-light-on-surface-variant">7-day adherence</span>
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              check_circle
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
              {adherencePct}%
            </span>
            <span className="text-body-sm text-light-on-surface-variant tabular-nums">
              {completedWeeklyDoses} of {totalWeeklyDoses} doses
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant text-balance">
            Evening consistency improved by 8% this week.
          </p>
        </article>

        <article className="h-full p-5 sm:p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-label-md text-light-on-surface-variant">Next appointment</span>
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              calendar_month
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-headline text-headline-md text-light-on-surface tabular-nums">
              {nextAppointment.dateTime}
            </span>
            <span className="text-body-sm text-light-on-surface-variant">
              {nextAppointment.doctorName} · {nextAppointment.specialty}
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant text-balance">
            {nextAppointment.visitFormat} · {nextAppointment.reason}.
          </p>
        </article>

        <article className="h-full p-5 sm:p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-label-md text-light-on-surface-variant">Federated risk model</span>
            <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
              hub
            </span>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
              94.6%
            </span>
            <span className="text-body-sm text-light-on-surface-variant tabular-nums">
              12 hospitals
            </span>
          </div>
          <p className="text-body-sm text-light-on-surface-variant text-balance">
            Trained locally; zero raw patient records shared.
          </p>
        </article>
      </section>

      {/* Primary 2-Column Content Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Today's Medication Schedule */}
        <section aria-label="Today's medication schedule" className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Today&apos;s medication schedule
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('medicines')}
              className="shrink-0 text-label-md text-light-primary hover:underline tabular-nums"
            >
              {medications.length} medicines · View planner
            </button>
          </div>

          {/* Actionable Due Medicine Cards */}
          {dueMeds.map((med) => (
            <article
              key={med.id}
              className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4"
            >
              <header className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-title-lg text-light-on-surface">{med.name}</h3>
                  <p className="text-body-sm text-light-on-surface-variant tabular-nums">
                    Due today at {med.scheduledTime} · {med.doseQuantity}
                  </p>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-tertiary-container text-light-on-tertiary-container">
                  <span className="text-label-md">
                    {med.status === 'snoozed' ? 'Snoozed +15m' : 'Due soon'}
                  </span>
                </span>
              </header>
              <div>
                <p className="text-body-md text-light-on-surface-variant text-pretty">
                  {med.instructions} Prescribed by {med.prescriber}.
                </p>
              </div>
              <footer className="pt-3 flex flex-wrap items-center gap-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => onMarkTaken(med.id)}
                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-120 whitespace-nowrap"
                >
                  <span className="text-label-lg">Mark as taken</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSnooze(med.id)}
                  disabled={med.status === 'snoozed'}
                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded text-light-primary hover:bg-light-surface-variant disabled:opacity-50 transition-colors duration-120 whitespace-nowrap"
                >
                  <span className="text-label-lg">
                    {med.status === 'snoozed' ? `Snoozed (${med.snoozedUntil})` : 'Snooze 15 min'}
                  </span>
                </button>
              </footer>
            </article>
          ))}

          {dueMeds.length === 0 && (
            <div className="p-5 rounded-lg bg-light-secondary-container text-light-on-secondary-container border border-light-outline-variant flex items-center gap-3">
              <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
                task_alt
              </span>
              <span className="text-body-md">
                All scheduled doses for today are complete. No missed-dose escalation triggered.
              </span>
            </div>
          )}

          {/* Completed Doses List */}
          <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant divide-y divide-light-outline-variant">
            {takenMeds.map((med) => (
              <div key={med.id} className="p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-col gap-0.5">
                  <span className="text-title-md text-light-on-surface">{med.name}</span>
                  <span className="text-body-sm text-light-on-surface-variant tabular-nums">
                    Taken at {med.loggedAt || med.scheduledTime} · {med.doseQuantity}
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-success text-on-success shrink-0">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    check_circle
                  </span>
                  <span className="text-label-md">Taken</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Right Column: Federated Learning & Hospital Readiness */}
        <section
          aria-label="Federated learning and hospital readiness"
          className="lg:col-span-5 flex flex-col gap-6"
        >
          {/* Federated Learning Privacy Card */}
          <article className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-[0_8px_24px_-4px_rgba(0,32,29,0.08)] flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-title-lg text-light-on-surface">Federated learning node</h3>
                <p className="text-body-sm text-light-on-surface-variant">
                  On-device adherence &amp; interaction check
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container shrink-0">
                <span className="text-label-md">Synced</span>
              </span>
            </header>
            <div className="flex flex-col gap-4">
              <p className="text-body-md text-light-on-surface-variant text-pretty">
                Your prescriptions and vitals stay on this local node. Only encrypted gradient
                updates join the global hospital model.
              </p>

              <div className="p-4 rounded-md bg-light-surface-container-low flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body-sm text-light-on-surface-variant">
                    Aggregation round
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    Round #14 · FedAvg
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body-sm text-light-on-surface-variant">
                    Differential privacy
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    ε = 1.20 (Protected)
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-body-sm text-light-on-surface-variant">
                    Raw records uploaded
                  </span>
                  <span className="font-mono text-mono-md text-light-primary tabular-nums">
                    0 files
                  </span>
                </div>
              </div>
            </div>
          </article>

          {/* Hospital Bed & Ambulance Readiness */}
          <article className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-title-lg text-light-on-surface">ICU bed availability</h3>
                <p className="text-body-sm text-light-on-surface-variant">
                  {primaryHospital?.name ?? 'St. Jude General'} Hospital
                </p>
              </div>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container shrink-0">
                <span className="text-label-md tabular-nums">
                  {primaryHospital?.icuOpen ?? 14} open
                </span>
              </span>
            </header>
            <p className="text-body-md text-light-on-surface-variant text-pretty">
              Updated 4 minutes ago · Ambulance Unit #4 is 6 minutes away with live location sharing
              ready.
            </p>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate('emergency')}
                className="inline-flex items-center gap-1.5 text-label-lg text-light-primary hover:underline"
              >
                <span>Open live emergency map</span>
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  arrow_forward
                </span>
              </button>
            </div>
          </article>
        </section>
      </div>
    </div>
  );
};
