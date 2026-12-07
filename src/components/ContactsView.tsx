import React, { useState } from 'react';
import { SmsDispatchLog, TrustedContact } from '../types';

interface ContactsViewProps {
  contacts: TrustedContact[];
  smsLogs: SmsDispatchLog[];
  onAddContact: (contact: Omit<TrustedContact, 'id'>) => void;
  onToggleContactRule: (id: string, field: 'missedDoseEscalation' | 'sosEnabled') => void;
  onSendTestSms: (contact: TrustedContact) => void;
  onRemoveContact: (id: string) => void;
}

export const ContactsView: React.FC<ContactsViewProps> = ({
  contacts,
  smsLogs,
  onAddContact,
  onToggleContactRule,
  onSendTestSms,
  onRemoveContact,
}) => {
  const [name, setName] = useState('');
  const [relation, setRelation] = useState('');
  const [phone, setPhone] = useState('');
  const [priority, setPriority] = useState<'Primary' | 'Secondary'>('Secondary');
  const [formFeedback, setFormFeedback] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) {
      setFormFeedback('Please provide both a contact name and mobile number.');
      return;
    }
    onAddContact({
      name: name.trim(),
      relation: relation.trim() || 'Caregiver',
      priority,
      phone: phone.trim(),
      missedDoseEscalation: true,
      sosEnabled: true,
    });
    setFormFeedback(`Added ${name.trim()} to Fast2SMS care circle.`);
    setName('');
    setRelation('');
    setPhone('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Column: Care Circle Directory & Escalation Rules */}
      <section aria-label="Trusted contacts list" className="lg:col-span-7 flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-headline text-headline-md text-light-on-surface">
            Care circle &amp; SMS alerts
          </h2>
          <span className="shrink-0 inline-flex items-center px-2.5 py-1 rounded-full bg-success text-on-success">
            <span className="text-label-md">Fast2SMS active</span>
          </span>
        </div>

        <div className="flex flex-col gap-4">
          {contacts.map((ct) => (
            <article
              key={ct.id}
              className="p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4"
            >
              <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-title-lg text-light-on-surface">{ct.name}</h3>
                  <p className="text-body-sm text-light-on-surface-variant">
                    {ct.priority} · {ct.relation} ·{' '}
                    <span className="font-mono tabular-nums">{ct.phone}</span>
                  </p>
                </div>
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container">
                  <span className="text-label-md">{ct.priority}</span>
                </span>
              </header>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => onToggleContactRule(ct.id, 'missedDoseEscalation')}
                  className={`min-h-[44px] px-3.5 py-2 rounded border text-left flex items-center justify-between gap-2 transition-colors duration-120 ${
                    ct.missedDoseEscalation
                      ? 'bg-light-secondary-container border-light-primary text-light-on-secondary-container'
                      : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  <span className="text-label-md">Missed-dose SMS (+30m)</span>
                  <span className="text-label-sm font-mono">
                    {ct.missedDoseEscalation ? 'ON' : 'OFF'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => onToggleContactRule(ct.id, 'sosEnabled')}
                  className={`min-h-[44px] px-3.5 py-2 rounded border text-left flex items-center justify-between gap-2 transition-colors duration-120 ${
                    ct.sosEnabled
                      ? 'bg-light-secondary-container border-light-primary text-light-on-secondary-container'
                      : 'bg-light-surface-container-low border-light-outline-variant text-light-on-surface-variant'
                  }`}
                >
                  <span className="text-label-md">Emergency GPS SOS</span>
                  <span className="text-label-sm font-mono">{ct.sosEnabled ? 'ON' : 'OFF'}</span>
                </button>
              </div>

              <footer className="pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-light-outline-variant">
                <button
                  type="button"
                  onClick={() => onSendTestSms(ct)}
                  className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-120 whitespace-nowrap"
                >
                  <span className="text-label-lg">Send test SMS</span>
                </button>
                {contacts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => onRemoveContact(ct.id)}
                    className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded text-light-error hover:bg-light-error-container transition-colors duration-120 whitespace-nowrap"
                  >
                    <span className="text-label-lg">Remove</span>
                  </button>
                )}
              </footer>
            </article>
          ))}
        </div>
      </section>

      {/* Right Column: Add Trusted Contact + Fast2SMS Delivery Log */}
      <section aria-label="Add contact and delivery log" className="lg:col-span-5 flex flex-col gap-6">
        <form
          onSubmit={handleSubmit}
          className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-[0_8px_24px_-4px_rgba(0,32,29,0.08)] flex flex-col gap-4"
        >
          <header className="flex flex-col gap-1">
            <h2 className="text-title-lg text-light-on-surface">Add trusted contact</h2>
            <p className="text-body-sm text-light-on-surface-variant">
              Receive automated Fast2SMS reminders and emergency SOS GPS coordinates.
            </p>
          </header>

          <label className="flex flex-col gap-1.5">
            <span className="text-label-md text-light-on-surface">Full name</span>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Vikram Sharma"
              className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="flex flex-col gap-1.5">
              <span className="text-label-md text-light-on-surface">Relationship</span>
              <input
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                placeholder="e.g. Father"
                className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="text-label-md text-light-on-surface">Priority</span>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'Primary' | 'Secondary')}
                className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
              >
                <option value="Primary">Primary</option>
                <option value="Secondary">Secondary</option>
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="text-label-md text-light-on-surface">Mobile phone (SMS)</span>
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+1 (555) 390-1284"
              className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
            />
          </label>

          {formFeedback && (
            <div
              role="status"
              className="p-3 rounded bg-light-secondary-container text-light-on-secondary-container text-body-sm"
            >
              {formFeedback}
            </div>
          )}

          <button
            type="submit"
            className="w-full inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-120 text-label-lg"
          >
            Save trusted contact
          </button>
        </form>

        {/* Fast2SMS Dispatch Log */}
        <article className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-title-md text-light-on-surface">Recent SMS activity</h3>
            <span className="text-label-md text-light-on-surface-variant tabular-nums">
              {smsLogs.length} events
            </span>
          </div>
          <div className="divide-y divide-light-outline-variant">
            {smsLogs.map((log) => (
              <div key={log.id} className="py-2.5 first:pt-0 last:pb-0 flex flex-col gap-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label-md text-light-on-surface">{log.recipient}</span>
                  <span className="font-mono text-mono-md text-light-on-surface-variant tabular-nums">
                    {log.timestamp}
                  </span>
                </div>
                <p className="text-body-sm text-light-on-surface-variant">{log.message}</p>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
};
