import React, { useMemo, useRef, useState } from 'react';
import { Appointment, Doctor } from '../types';

interface DoctorsViewProps {
  doctors: Doctor[];
  bookedAppointments: Appointment[];
  onBookAppointment: (appt: Omit<Appointment, 'id' | 'createdAt'>) => void;
}

type SpecialtyFilter = 'All specialties' | 'Internal Medicine' | 'Cardiology' | 'Endocrinology';

const SPECIALTY_FILTERS: SpecialtyFilter[] = [
  'All specialties',
  'Internal Medicine',
  'Cardiology',
  'Endocrinology',
];

export const DoctorsView: React.FC<DoctorsViewProps> = ({
  doctors,
  bookedAppointments,
  onBookAppointment,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState<SpecialtyFilter>('All specialties');
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>(doctors[0]?.id ?? 'doc-1');
  const [profileModalDoctor, setProfileModalDoctor] = useState<Doctor | null>(null);

  const selectedDoctor =
    doctors.find((d) => d.id === selectedDoctorId) ?? doctors[0];

  const [visitFormat, setVisitFormat] = useState('Remote video consultation');
  const [preferredSlot, setPreferredSlot] = useState('Dec 8, 2026 · 10:30 AM');
  const [reason, setReason] = useState('Review Lisinopril + pain relief options');
  const [attachmentName, setAttachmentName] = useState<string | undefined>(undefined);
  const [bookingConfirmedMsg, setBookingConfirmedMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doctors.filter((doc) => {
      const matchesSpecialty =
        specialtyFilter === 'All specialties' || doc.specialty === specialtyFilter;
      const matchesSearch =
        !q ||
        doc.name.toLowerCase().includes(q) ||
        doc.specialty.toLowerCase().includes(q) ||
        doc.hospital.toLowerCase().includes(q);
      return matchesSpecialty && matchesSearch;
    });
  }, [doctors, searchQuery, specialtyFilter]);

  const handleSelectDoctor = (doc: Doctor) => {
    setSelectedDoctorId(doc.id);
    setPreferredSlot(doc.nextSlotFull);
    setBookingConfirmedMsg(null);
  };

  const handleSubmitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDoctor) return;
    const shortName = selectedDoctor.name.replace(/,.*$/, '');
    const shortTime = preferredSlot.replace(', 2026', '');
    onBookAppointment({
      doctorId: selectedDoctor.id,
      doctorName: shortName,
      specialty: selectedDoctor.specialty,
      hospital: selectedDoctor.hospital,
      visitFormat,
      dateTime: shortTime,
      reason: reason.trim() || 'Routine medication review',
      attachmentName,
    });
    setBookingConfirmedMsg(
      `Appointment confirmed with ${shortName} (${shortTime}). Fast2SMS confirmation dispatched.`
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Search & Specialty Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="w-full md:max-w-sm">
          <label className="relative flex items-center">
            <span
              aria-hidden="true"
              className="material-symbols-outlined text-[20px] text-light-on-surface-variant absolute left-3.5 pointer-events-none"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search doctor, specialty, or hospital"
              aria-label="Search doctor, specialty, or hospital"
              className="w-full min-h-[44px] pl-10 pr-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
            />
          </label>
        </div>

        <div
          role="tablist"
          aria-label="Filter by specialty"
          className="flex flex-wrap items-center gap-2"
        >
          {SPECIALTY_FILTERS.map((spec) => {
            const isSelected = specialtyFilter === spec;
            return (
              <button
                key={spec}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSpecialtyFilter(spec)}
                className={`min-h-[40px] px-4 py-2 rounded-full text-label-md transition-colors duration-120 whitespace-nowrap ${
                  isSelected
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container'
                }`}
              >
                {spec}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2-Column Directory & Booking Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Verified Doctor Listings */}
        <section aria-label="Doctor listings" className="lg:col-span-7 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Available specialists
            </h2>
            <span className="shrink-0 text-label-md text-light-on-surface-variant tabular-nums">
              {filteredDoctors.length}{' '}
              {filteredDoctors.length === 1 ? 'doctor shown' : 'doctors shown'}
            </span>
          </div>

          {filteredDoctors.length === 0 ? (
            <div className="p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col items-start gap-3">
              <p className="text-body-md text-light-on-surface-variant">
                No specialists match your search criteria.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSpecialtyFilter('All specialties');
                }}
                className="min-h-[40px] px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container text-label-md"
              >
                Reset filters
              </button>
            </div>
          ) : (
            filteredDoctors.map((doc) => {
              const isSelected = doc.id === selectedDoctor?.id;
              return (
                <article
                  key={doc.id}
                  className={`w-full p-6 rounded-lg bg-light-surface-container-lowest border flex flex-col gap-4 transition-colors duration-120 ${
                    isSelected ? 'border-light-primary' : 'border-light-outline-variant'
                  }`}
                >
                  <header className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="text-title-lg text-light-on-surface">{doc.name}</h3>
                      <p className="text-body-sm text-light-on-surface-variant">
                        {doc.specialty} · {doc.hospital}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full ${
                        doc.visitMode === 'In-clinic'
                          ? 'bg-light-surface-container text-light-on-surface-variant'
                          : 'bg-light-secondary-container text-light-on-secondary-container'
                      }`}
                    >
                      <span className="text-label-md">{doc.visitMode}</span>
                    </span>
                  </header>
                  <p className="text-body-md text-light-on-surface-variant text-pretty">
                    Next available slot: {doc.nextSlot}. {doc.summary}
                  </p>
                  <footer className="pt-3 flex flex-wrap items-center gap-3 border-t border-light-outline-variant">
                    <button
                      type="button"
                      onClick={() => handleSelectDoctor(doc)}
                      className={`inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded transition-colors duration-120 whitespace-nowrap ${
                        isSelected
                          ? 'bg-light-primary text-light-on-primary hover:bg-light-primary-container'
                          : 'bg-light-secondary-container text-light-on-secondary-container hover:bg-light-surface-variant'
                      }`}
                    >
                      <span className="text-label-lg">
                        {isSelected ? 'Selected for booking' : 'Book appointment'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setProfileModalDoctor(doc)}
                      className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded text-light-primary hover:bg-light-surface-variant transition-colors duration-120 whitespace-nowrap"
                    >
                      <span className="text-label-lg">View profile</span>
                    </button>
                  </footer>
                </article>
              );
            })
          )}
        </section>

        {/* Right Column: Appointment Booking & Remote Consultation Upload */}
        <section aria-label="Book appointment" className="lg:col-span-5 flex flex-col gap-6">
          {selectedDoctor && (
            <form
              onSubmit={handleSubmitBooking}
              className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-[0_8px_24px_-4px_rgba(0,32,29,0.08)] flex flex-col gap-4"
            >
              <header className="flex flex-col gap-1">
                <h2 className="text-title-lg text-light-on-surface">
                  Book with {selectedDoctor.name.replace(/,.*$/, '')}
                </h2>
                <p className="text-body-sm text-light-on-surface-variant">
                  {selectedDoctor.hospital} · {selectedDoctor.specialty}
                </p>
              </header>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-light-on-surface">Visit format</span>
                <select
                  value={visitFormat}
                  onChange={(e) => setVisitFormat(e.target.value)}
                  className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
                >
                  <option>Remote video consultation</option>
                  <option>In-clinic visit ({selectedDoctor.hospital})</option>
                </select>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-light-on-surface">Preferred date &amp; time</span>
                <input
                  type="text"
                  value={preferredSlot}
                  onChange={(e) => setPreferredSlot(e.target.value)}
                  aria-describedby="booking-slot-hint"
                  className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                />
                <span id="booking-slot-hint" className="text-body-sm text-light-on-surface-variant">
                  SMS confirmation sent via Fast2SMS upon booking
                </span>
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-light-on-surface">Reason for visit</span>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  aria-describedby="booking-reason-hint"
                  className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                />
                <span id="booking-reason-hint" className="text-body-sm text-light-on-surface-variant">
                  Shared securely only with your attending doctor
                </span>
              </label>

              {/* Remote Consultation Prescription Upload */}
              <div className="p-4 rounded-md bg-light-surface-container-low border border-light-outline-variant flex items-center justify-between gap-3">
                <div className="flex flex-col gap-0.5 min-w-0">
                  <span className="text-label-md text-light-on-surface">
                    {attachmentName ? 'Attached file' : 'Attach prescription or lab PDF'}
                  </span>
                  <span className="text-body-sm text-light-on-surface-variant truncate">
                    {attachmentName || 'Optional · PDF, JPG, PNG up to 10 MB'}
                  </span>
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.jpg,.jpeg,.png"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) setAttachmentName(file.name);
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="shrink-0 inline-flex items-center justify-center min-h-[40px] px-3.5 py-2 rounded bg-light-secondary-container text-light-on-secondary-container hover:bg-light-surface-variant transition-colors duration-120 whitespace-nowrap"
                >
                  <span className="text-label-md">
                    {attachmentName ? 'Replace file' : 'Upload file'}
                  </span>
                </button>
              </div>

              {bookingConfirmedMsg && (
                <div
                  role="status"
                  className="p-3 rounded-md bg-success text-on-success text-body-sm flex items-start gap-2"
                >
                  <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5" aria-hidden="true">
                    check_circle
                  </span>
                  <span>{bookingConfirmedMsg}</span>
                </div>
              )}

              <div className="pt-1">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:opacity-90 transition-colors duration-120 whitespace-nowrap"
                >
                  <span className="text-label-lg">Confirm appointment</span>
                </button>
              </div>
            </form>
          )}

          {/* Upcoming Booked Visits Summary */}
          <article className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-title-md text-light-on-surface">Scheduled visits</h3>
              <span className="text-label-md text-light-on-surface-variant tabular-nums">
                {bookedAppointments.length} booked
              </span>
            </div>
            <div className="divide-y divide-light-outline-variant">
              {bookedAppointments.map((appt) => (
                <div key={appt.id} className="py-2.5 first:pt-0 last:pb-0 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-label-lg text-light-on-surface">{appt.doctorName}</span>
                    <span className="font-mono text-mono-md text-light-primary tabular-nums">
                      {appt.dateTime}
                    </span>
                  </div>
                  <span className="text-body-sm text-light-on-surface-variant">
                    {appt.visitFormat}
                    {appt.attachmentName ? ` · ${appt.attachmentName}` : ''}
                  </span>
                </div>
              ))}
            </div>
          </article>
        </section>
      </div>

      {/* Doctor Profile Modal */}
      {profileModalDoctor && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="doctor-profile-title"
          className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-xl bg-light-surface-container-lowest border border-light-outline-variant p-6 flex flex-col gap-4 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="doctor-profile-title" className="font-headline text-headline-md text-light-on-surface">
                  {profileModalDoctor.name}
                </h2>
                <p className="text-body-sm text-light-on-surface-variant">
                  {profileModalDoctor.specialty} · {profileModalDoctor.hospital}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProfileModalDoctor(null)}
                aria-label="Close profile"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <p className="text-body-md text-light-on-surface-variant">{profileModalDoctor.summary}</p>
            <div className="p-4 rounded-md bg-light-surface-container-low flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">Credentials</span>
                <span className="text-body-sm text-light-on-surface text-right">
                  {profileModalDoctor.credentials}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">Languages</span>
                <span className="text-body-sm text-light-on-surface">
                  {profileModalDoctor.languages}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-body-sm text-light-on-surface-variant">Next slot</span>
                <span className="font-mono text-mono-md text-light-primary">
                  {profileModalDoctor.nextSlot}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  handleSelectDoctor(profileModalDoctor);
                  setProfileModalDoctor(null);
                }}
                className="min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary text-label-lg"
              >
                Select for booking
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
