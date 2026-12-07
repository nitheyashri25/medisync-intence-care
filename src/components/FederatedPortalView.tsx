import React, { useRef, useState } from 'react';
import { DirectoryAccount, HospitalDataset, UserRole } from '../types';

interface FederatedPortalViewProps {
  datasets: HospitalDataset[];
  accounts: DirectoryAccount[];
  activeRole: UserRole;
  onUploadDataset: (dataset: Omit<HospitalDataset, 'id' | 'uploadedAt' | 'status'>) => void;
  onToggleAccountStatus: (id: string) => void;
}

type HospitalSubView = 'upload' | 'analytics';

export const FederatedPortalView: React.FC<FederatedPortalViewProps> = ({
  datasets,
  accounts,
  activeRole,
  onUploadDataset,
  onToggleAccountStatus,
}) => {
  const [subView, setSubView] = useState<HospitalSubView>('upload');
  const [infoDismissed, setInfoDismissed] = useState(false);

  const [category, setCategory] = useState('Bed availability & ICU capacity');
  const [departmentTag, setDepartmentTag] = useState('ICU-North · Cardiology');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadStatusMsg, setUploadStatusMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploadStatusMsg(null);
    }
  };

  const handleValidateAndTrain = (e: React.FormEvent) => {
    e.preventDefault();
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

    onUploadDataset({
      filename,
      category: shortCategory,
      department: departmentTag.trim() || 'ICU-North · Cardiology',
      rowsLabel: estimatedRows,
    });

    setUploadStatusMsg(
      `Validated ${filename} locally on Hub #02. Local training started; 0 raw records uploaded.`
    );
    setSelectedFile(null);
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Sub-view Switcher: Upload & Training vs Analytics & Role Directory */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-light-outline-variant pb-4">
        <div
          role="tablist"
          aria-label="Hospital portal views"
          className="inline-flex p-1 rounded-md bg-light-surface-container-low border border-light-outline-variant"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'upload'}
            onClick={() => setSubView('upload')}
            className={`min-h-[40px] px-4 py-2 rounded text-label-md transition-colors duration-120 whitespace-nowrap ${
              subView === 'upload'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Dataset upload &amp; training
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'analytics'}
            onClick={() => setSubView('analytics')}
            className={`min-h-[40px] px-4 py-2 rounded text-label-md transition-colors duration-120 whitespace-nowrap ${
              subView === 'analytics'
                ? 'bg-light-primary text-light-on-primary'
                : 'text-light-on-surface-variant hover:text-light-on-surface'
            }`}
          >
            Analytics &amp; role directory
          </button>
        </div>

        <span className="text-label-md text-light-primary whitespace-nowrap">
          Active session: {activeRole}
        </span>
      </div>

      {subView === 'upload' ? (
        <>
          {/* Role & Privacy Confirmation Banner */}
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

          {/* 2-Column Upload & History Split */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Hospital Self-Service Upload Form */}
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
                    className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none"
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
                  onChange={handleFileChange}
                />

                {/* Dropzone */}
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
                        ? `${Math.max(1, Math.round(selectedFile.size / 1024))} KB ready for local schema check`
                        : 'or browse local hospital storage'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded bg-light-secondary-container text-light-on-secondary-container border border-light-outline-variant hover:bg-light-surface-variant transition-colors duration-120"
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
                    aria-describedby="upload-dept-hint"
                    className="min-h-[44px] px-3.5 py-2.5 rounded bg-light-surface-container-lowest border border-light-outline text-body-md text-light-on-surface focus:border-light-primary focus:ring-2 focus:ring-light-primary/20 focus:outline-none transition-colors duration-120"
                  />
                  <span id="upload-dept-hint" className="text-body-sm text-light-on-surface-variant">
                    Tagged for hospital analytics and federated weighting
                  </span>
                </label>

                {uploadStatusMsg && (
                  <div
                    role="status"
                    className="p-3 rounded-md bg-light-secondary-container text-light-on-secondary-container text-body-sm"
                  >
                    {uploadStatusMsg}
                  </div>
                )}

                <div className="pt-1 flex flex-wrap items-center gap-3">
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary active:opacity-90 transition-colors duration-120 whitespace-nowrap"
                  >
                    <span className="text-label-lg">Validate &amp; train locally</span>
                  </button>
                </div>
              </form>
            </section>

            {/* Right Column: Uploaded Datasets & Local Training Queue */}
            <section aria-label="Recent hospital uploads" className="lg:col-span-7 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Uploaded hospital datasets
                </h2>
                <span className="shrink-0 text-label-md text-light-on-surface-variant tabular-nums">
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
                        <td className="px-5 py-4 text-body-md text-light-on-surface tabular-nums whitespace-nowrap">
                          {ds.rowsLabel}
                        </td>
                        <td className="px-5 py-4 text-body-sm text-light-on-surface-variant tabular-nums whitespace-nowrap">
                          {ds.uploadedAt}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full whitespace-nowrap ${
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

              {/* Role Access Summary Card */}
              <article className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-3">
                <header className="flex flex-wrap items-center justify-between gap-3">
                  <h3 className="text-title-lg text-light-on-surface">Role-scoped upload policy</h3>
                  <span className="shrink-0 text-label-md text-light-primary">
                    Verified Hospital
                  </span>
                </header>
                <p className="text-body-md text-light-on-surface-variant text-pretty">
                  Only authenticated Hospital and Admin roles can ingest bed and cohort files.
                  Patient identifiers are stripped locally before any federated training step.
                </p>
              </article>
            </section>
          </div>
        </>
      ) : (
        /* Consolidated Analytics & Admin Panel */
        <div className="flex flex-col gap-6">
          <section aria-label="Hospital and system metrics" className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            <article className="h-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col justify-between gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-label-md text-light-on-surface-variant">ICU occupancy</span>
                <span className="material-symbols-outlined text-[20px] text-light-primary" aria-hidden="true">
                  local_hospital
                </span>
              </div>
              <div className="flex items-baseline gap-2">
                <span className="font-headline text-display-lg-mobile text-light-on-surface tabular-nums">
                  76%
                </span>
                <span className="text-body-sm text-light-on-surface-variant tabular-nums">
                  49 of 64 beds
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
                  6.4 min
                </span>
                <span className="text-body-sm text-light-on-surface-variant tabular-nums">
                  8 active units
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
                  99.4%
                </span>
                <span className="text-body-sm text-light-on-surface-variant tabular-nums">
                  1,420 alerts sent
                </span>
              </div>
            </article>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section aria-label="Role-based access directory" className="lg:col-span-7 flex flex-col gap-4">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-headline text-headline-md text-light-on-surface">
                  Role-based access directory
                </h2>
                <span className="text-label-md text-light-on-surface-variant tabular-nums">
                  {accounts.length} nodes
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
                        Permissions
                      </th>
                      <th scope="col" className="px-4 py-3.5 text-label-md text-light-on-surface-variant">
                        Status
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
                        <td className="px-4 py-4 text-body-sm text-light-on-surface-variant">
                          {acc.permissions}
                        </td>
                        <td className="px-4 py-4">
                          <button
                            type="button"
                            onClick={() => onToggleAccountStatus(acc.id)}
                            title="Click to cycle verification status"
                            className={`inline-flex items-center px-2.5 py-1 rounded-full transition-opacity hover:opacity-90 ${
                              acc.status === 'Admin' || acc.status === 'Pending'
                                ? 'bg-light-secondary-container text-light-on-secondary-container'
                                : 'bg-success text-on-success'
                            }`}
                          >
                            <span className="text-label-md">{acc.status}</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section aria-label="Ward utilization" className="lg:col-span-5 flex flex-col gap-4">
              <article className="w-full p-6 rounded-lg bg-light-surface-container-lowest border border-light-outline-variant flex flex-col gap-4">
                <h3 className="text-title-lg text-light-on-surface">Ward bed utilization</h3>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-body-sm text-light-on-surface">ICU-North</span>
                      <span className="text-label-md tabular-nums">82%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                      <div className="w-[82%] h-full rounded-full bg-light-primary" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-body-sm text-light-on-surface">Cardiology</span>
                      <span className="text-label-md tabular-nums">74%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                      <div className="w-[74%] h-full rounded-full bg-light-primary" />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-body-sm text-light-on-surface">General Medical</span>
                      <span className="text-label-md tabular-nums">61%</span>
                    </div>
                    <div className="w-full h-2 rounded-full bg-light-surface-container-high overflow-hidden">
                      <div className="w-[61%] h-full rounded-full bg-light-primary" />
                    </div>
                  </div>
                </div>
              </article>
            </section>
          </div>
        </div>
      )}
    </div>
  );
};
