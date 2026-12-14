import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    FileSpreadsheet,
    Info,
    LoaderCircle,
    RefreshCw,
    UploadCloud,
    X,
} from "lucide-react";
import { useRef } from "react";

export default function ProcurementUploadStep({
    fileDefinitions,
    files,
    errors,
    uploadError,
    uploading,
    uploadedRequired,
    canContinue,
    onLoadDemo,
    onFileSelect,
    onRemoveFile,
    onContinue,
}) {
    const fileInputs = useRef({});

    return (
        <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6 flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-light font-semibold text-primary dark:bg-primary/20 dark:text-primary-light">
                    1
                </span>
                <div>
                    <h2 className="text-lg font-semibold">Upload procurement data</h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Upload transaction records and procurement policies to start a compliance scan.
                    </p>
                </div>
            </div>

            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="flex items-start gap-3">
                    <span className="rounded-lg bg-primary-light p-2 text-primary dark:bg-primary/20 dark:text-primary-light">
                        <FileSpreadsheet size={20} />
                    </span>
                    <div>
                        <p className="text-sm font-semibold">Want to explore the workflow?</p>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Populate the CSV datasets with sample procurement data.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onLoadDemo}
                    disabled={uploading}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                    <RefreshCw size={14} />
                    Load demo data
                </button>
            </div>

            <div className="space-y-3">
                {fileDefinitions.map((definition) => {
                    const file = files[definition.key];
                    const error = errors[definition.key];
                    const inputId = `challenge-02-${definition.key}`;

                    return (
                        <article
                            key={definition.key}
                            className="rounded-xl border border-slate-200 p-4 dark:border-slate-700"
                        >
                            <div className="mb-3 flex items-start justify-between gap-3">
                                <div className="flex min-w-0 items-start gap-3">
                                    <span className="rounded-lg bg-primary-light p-2 text-primary dark:bg-primary/20 dark:text-primary-light">
                                        <FileSpreadsheet size={19} />
                                    </span>
                                    <div className="min-w-0">
                                        <h3 className="text-sm font-semibold">{definition.label}</h3>
                                        <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                                            {definition.filename}
                                        </p>
                                        <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                                            {definition.description}
                                        </p>
                                    </div>
                                </div>
                                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${definition.required
                                    ? "bg-primary-light text-primary dark:bg-primary/20 dark:text-primary-light"
                                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                                    }`}>
                                    {definition.required ? "Required" : "Optional"}
                                </span>
                            </div>

                            {file ? (
                                <div className="flex items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900 dark:bg-emerald-950/30">
                                    <div className="flex min-w-0 items-center gap-3">
                                        <CheckCircle2 className="shrink-0 text-emerald-600 dark:text-emerald-400" size={18} />
                                        <div className="min-w-0">
                                            <p className="truncate text-sm font-medium">{file.name}</p>
                                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                                {(file.size / 1024).toFixed(1)} KB
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-3">
                                        <button
                                            type="button"
                                            onClick={() => fileInputs.current[definition.key]?.click()}
                                            disabled={uploading}
                                            className="text-xs font-semibold text-primary hover:underline disabled:opacity-50 dark:text-primary-light"
                                        >
                                            Replace
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => onRemoveFile(definition.key)}
                                            disabled={uploading}
                                            aria-label={`Remove ${definition.label}`}
                                            className="rounded-md p-1 text-slate-500 hover:bg-white disabled:opacity-50 dark:hover:bg-slate-800"
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => fileInputs.current[definition.key]?.click()}
                                    className="flex w-full flex-col items-center justify-center rounded-lg border-2 border-dashed border-slate-200 p-5 text-center transition hover:border-primary/50 hover:bg-primary-light/50 dark:border-slate-700 dark:hover:bg-slate-800"
                                >
                                    <UploadCloud size={24} className="text-slate-400" />
                                    <span className="mt-2 text-sm font-medium">Choose a CSV file</span>
                                    <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                        Maximum file size: 25 MB
                                    </span>
                                </button>
                            )}

                            <input
                                ref={(element) => {
                                    fileInputs.current[definition.key] = element;
                                }}
                                id={inputId}
                                type="file"
                                accept=".csv,text/csv"
                                disabled={uploading}
                                className="sr-only"
                                onChange={(event) => {
                                    const selectedFile = event.target.files?.[0];
                                    if (selectedFile) onFileSelect(definition.key, selectedFile);
                                    event.target.value = "";
                                }}
                            />

                            {error && (
                                <p className="mt-3 flex items-start gap-2 text-xs text-rose-600 dark:text-rose-400" role="alert">
                                    <AlertCircle size={15} className="mt-0.5 shrink-0" />
                                    {error}
                                </p>
                            )}
                        </article>
                    );
                })}
            </div>

            <div className="mt-5 rounded-xl border border-slate-200 p-4 dark:border-slate-700">
                <div className="mb-3 flex items-center justify-between text-sm">
                    <span className="font-medium">Required files uploaded</span>
                    <span className="font-semibold">{uploadedRequired}/4</span>
                </div>
                <div
                    className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                    role="progressbar"
                    aria-label="Required files uploaded"
                    aria-valuemin={0}
                    aria-valuemax={4}
                    aria-valuenow={uploadedRequired}
                >
                    <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${(uploadedRequired / 4) * 100}%` }}
                    />
                </div>
                <p className="mt-3 flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Info size={14} />
                    Vendors, contracts, and policy exceptions are optional supporting files.
                </p>
            </div>

            {uploadError && (
                <p className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300" role="alert">
                    {uploadError}
                </p>
            )}

            {uploading && (
                <p className="mt-4 flex items-center gap-2 text-sm font-medium text-primary dark:text-primary-light" role="status" aria-live="polite">
                    <LoaderCircle className="animate-spin" size={17} />
                    Uploading procurement datasets…
                </p>
            )}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-slate-500 dark:text-slate-400" aria-live="polite">
                    {canContinue ? "All required files are ready." : `${4 - uploadedRequired} required files remaining.`}
                </span>
                <button
                    type="button"
                    onClick={onContinue}
                    disabled={!canContinue || uploading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
                >
                    {uploading ? "Uploading…" : "Validate and continue"}
                    {!uploading && <ArrowRight size={16} />}
                </button>
            </div>
        </section>
    );
}
