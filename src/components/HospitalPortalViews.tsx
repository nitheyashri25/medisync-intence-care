import React, { useRef, useState } from 'react';
import {
  AmbulanceUnit,
  HospitalCapacity,
  HospitalDataset,
  HospitalSection,
  HospitalWard,
} from '../types';

interface HospitalPortalViewsProps {
  section: HospitalSection;
  datasets: HospitalDataset[];
  wards: HospitalWard[];
  ambulances: AmbulanceUnit[];
  hospitals: HospitalCapacity[];
  onUploadDataset: (payload: {
    filename: string;
    category: string;
    department: string;
    rowsLabel: string;
  }) => Promise<void>;
  onAdjustWard: (id: string, delta: number) => Promise<void>;
  onUpdateAmbulance: (
    id: string,
    status: 'Standby' | 'En Route' | 'On Scene',
    sector?: string
  ) => Promise<void>;
}

export const HospitalPortalViews: React.FC<HospitalPortalViewsProps> = ({
  section,
  datasets,
  wards,
  ambulances,
  hospitals,
  onUploadDataset,
  onAdjustWard,
  onUpdateAmbulance,
}) => {
  const [infoDismissed, setInfoDismissed] = useState(false);
  const [category, setCategory] = useState('Bed availability & ICU capacity');
  const [departmentTag, setDepartmentTag] = useState('ICU-North · Cardiology');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadStatusMsg, setUploadStatusMsg] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [sectorEdits, setSectorEdits] = useState<Record<string, string>>({});

  const handleValidateAndTrain = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    setUploadStatusMsg(null);

    const filename =
      selectedFile?.name ||
      (category.includes('Bed')
        ? 'icu-beds-update.csv'
        : category.includes('adherence')
          ? 'adherence-cohort-sync.json'
          : 'rx-adr-cohort.csv');

    const shortCategory = category.includes('Bed')
      ? 'Bed availability & ICU'
      : category.includes('adherence')
        ? 'Medication adherence'
        : 'Prescription & ADR logs';

    const estimatedRows = selectedFile
      ? `${Math.max(48, Math.round(selectedFile.size / 64)).toLocaleString()} rows`
      : '320 rows';

    try {
      await onUploadDataset({
        filename,
        category: shortCategory,
        department: departmentTag.trim() || 'ICU-North · Cardiology',
        rowsLabel: estimatedRows,
      });
      setUploadStatusMsg(
        `Validated ${filename} locally on Hub #02. Local training started; 0 raw records uploaded.`
      );
      setSelectedFile(null);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Dataset validation failed.');
    }
  };

  if (section === 'hosp_uploads') {
    return (
      <div className="flex flex-col gap-6">
        {!infoDismissed && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 p-4 rounded-md bg-light-secondary-container text-light-on-secondary-container border border-light-outline-variant"
          >
            <div className="flex items-center gap-3">
              <span className="material-symbols-outlined text-[22px] shrink-0" aria-hidden="true">
                info
              </span>
              <span className="text-body-md">
                Hospital datasets are validated and trained locally on Hub #02. Only encrypted
                gradients are shared with the global federation.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setInfoDismissed(true)}
              aria-label="Dismiss alert"
              className="inline-flex items-center justify-center w-9 h-9 rounded-full hover:bg-light-surface-variant transition-colors duration-120 shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section aria-label="Upload hospital dataset" className="lg:col-span-5 flex flex-col gap-6">
            <form
              onSubmit={handleValidateAndTrain}
              className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant shadow-[0_8px_24px_-4px_rgba(0,32,29,0.08)] flex flex-col gap-4"
            >
              <header className="flex flex-col gap-1">
                <h2 className="font-headline text-headline-sm text-light-on-surface">
                  Upload hospital dataset
                </h2>
                <p className="text-body-sm text-light-on-surface-variant text-balance">
                  Accepted formats: CSV or FHIR JSON up to 25 MB. Restricted to verified Hospital
                  accounts.
                </p>
              </header>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-light-on-surface">Dataset category</span>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
                >
                  <option>Bed availability &amp; ICU capacity</option>
                  <option>Medication adherence cohort</option>
                  <option>Prescription &amp; ADR outcome logs</option>
                </select>
              </label>

              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setSelectedFile(file);
                    setUploadStatusMsg(null);
                    setUploadError(null);
                  }
                }}
              />

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) setSelectedFile(file);
                }}
                className="p-6 rounded-md border border-dashed border-light-outline bg-light-surface-container-low flex flex-col items-center text-center gap-3"
              >
                <div className="w-11 h-11 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                    upload_file
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-title-md text-light-on-surface">
                    {selectedFile ? selectedFile.name : 'Drop dataset file here'}
                  </span>
                  <span className="text-body-sm text-light-on-surface-variant">
                    {selectedFile
                      ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB ready for schema validation`
                      : 'or browse local hospital storage'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container border border-light-outline-variant hover:bg-light-surface-variant"
                >
                  <span className="text-label-md">
                    {selectedFile ? 'Change file' : 'Choose file'}
                  </span>
                </button>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-label-md text-light-on-surface">Department or ward tag</span>
                <input
                  type="text"
                  value={departmentTag}
                  onChange={(e) => setDepartmentTag(e.target.value)}
                  className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface"
                />
              </label>

              {uploadError && (
                <div
                  role="alert"
                  className="p-3 rounded-md bg-light-error-container text-light-on-error-container text-body-sm"
                >
                  {uploadError}
                </div>
              )}

              {uploadStatusMsg && (
                <div
                  role="status"
                  className="p-3 rounded-md bg-light-secondary-container text-light-on-secondary-container text-body-sm"
                >
                  {uploadStatusMsg}
                </div>
              )}

              <button
                type="submit"
                className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container text-label-lg"
              >
                Validate &amp; train locally
              </button>
            </form>
          </section>

          <section aria-label="Recent hospital uploads" className="lg:col-span-7 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-headline text-headline-md text-light-on-surface">
                Uploaded hospital datasets
              </h2>
              <span className="text-label-md text-light-on-surface-variant tabular-nums">
                {datasets.length} recent files
              </span>
            </div>

            <div className="rounded-lg bg-light-surface-container-lowest border border-light-outline-variant overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-light-outline-variant bg-light-surface-container-low">
                    <th scope="col" className="px-5 py-3.5 text-label-md text-light-on-surface-variant">
                      Dataset
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-label-md text-light-on-surface-variant">
                      Records
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-label-md text-light-on-surface-variant">
                      Uploaded
                    </th>
                    <th scope="col" className="px-5 py-3.5 text-label-md text-light-on-surface-variant">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {datasets.map((ds) => (
                    <tr key={ds.id}>
                      <td className="px-5 py-4">
                        <div className="flex flex-col">
                          <span className="font-mono text-mono-md text-light-on-surface">
                            {ds.filename}
                          </span>
                          <span className="text-body-sm text-light-on-surface-variant">
                            {ds.category}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-body-md text-light-on-surface tabular-nums">
                        {ds.rowsLabel}
                      </td>
                      <td className="px-5 py-4 text-body-sm text-light-on-surface-variant tabular-nums">
                        {ds.uploadedAt}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full ${
                            ds.status === 'Training'
                              ? 'bg-light-secondary-container text-light-on-secondary-container'
                              : 'bg-success text-on-success'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                            {ds.status === 'Training' ? 'sync' : 'check_circle'}
                          </span>
                          <span className="text-label-md">{ds.status}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    );
  }

  if (section === 'hosp_wards') {
    const stJude = hospitals[0];
    return (
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-headline text-headline-md text-light-on-surface">
              Ward &amp; ICU capacity controls
            </h2>
            <p className="text-body-sm text-light-on-surface-variant">
              Adjusting occupied beds updates St. Jude General&apos;s live ICU availability ({stJude?.icuOpen ?? 14} ICU open).
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {wards.map((ward) => {
            const pct = Math.round((ward.occupiedBeds / ward.totalBeds) * 100);
            const openBeds = ward.totalBeds - ward.occupiedBeds;
            return (
              <article
                key={ward.id}
                className="p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-title-lg text-light-on-surface">{ward.name}</h3>
                    <span className="text-body-sm text-light-on-surface-variant">
                      {ward.unitType} Ward · {openBeds} open
                    </span>
                  </div>
                  <span className="font-mono text-mono-md text-light-primary tabular-nums">
                    {pct}%
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                  <div
                    className="h-full rounded-full bg-light-primary transition-all duration-120"
                    style={{ width: `${pct}%` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-2 text-body-sm text-light-on-surface-variant tabular-nums">
                  <span>Occupied: {ward.occupiedBeds}</span>
                  <span>Capacity: {ward.totalBeds}</span>
                </div>

                <div className="pt-2 flex items-center gap-2 border-t border-light-outline-variant">
                  <button
                    type="button"
                    onClick={() => onAdjustWard(ward.id, -1)}
                    disabled={ward.occupiedBeds <= 0}
                    className="flex-1 min-h-[40px] px-3 py-1.5 rounded bg-light-secondary-container text-light-on-secondary-container disabled:opacity-40 text-label-md"
                  >
                    Discharge (-1)
                  </button>
                  <button
                    type="button"
                    onClick={() => onAdjustWard(ward.id, 1)}
                    disabled={ward.occupiedBeds >= ward.totalBeds}
                    className="flex-1 min-h-[40px] px-3 py-1.5 rounded bg-light-primary text-light-on-primary disabled:opacity-40 text-label-md"
                  >
                    Admit (+1)
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    );
  }

  // hosp_dispatch
  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-headline text-headline-md text-light-on-surface">
          Hospital ambulance fleet dispatch
        </h2>
        <span className="text-label-md text-light-on-surface-variant tabular-nums">
          {ambulances.length} active units
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ambulances.map((unit) => (
          <article
            key={unit.id}
            className="p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4"
          >
            <header className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-title-lg text-light-on-surface">{unit.unitName}</h3>
                <p className="text-body-sm text-light-on-surface-variant">{unit.level}</p>
              </div>
              <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container text-label-md tabular-nums">
                {unit.status} · {unit.etaMinutes}m
              </span>
            </header>

            <label className="flex flex-col gap-1.5">
              <span className="text-label-md text-light-on-surface">Assigned sector</span>
              <input
                type="text"
                value={sectorEdits[unit.id] ?? unit.sector}
                onChange={(e) =>
                  setSectorEdits((prev) => ({ ...prev, [unit.id]: e.target.value }))
                }
                className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md font-mono"
              />
            </label>

            <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-light-outline-variant">
              {(['Standby', 'En Route', 'On Scene'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() =>
                    onUpdateAmbulance(unit.id, st, sectorEdits[unit.id] ?? unit.sector)
                  }
                  className={`min-h-[40px] px-3.5 py-2 rounded text-label-md transition-colors ${
                    unit.status === st
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:bg-light-surface-container'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};
