import {
    ArrowRight,
    CheckCircle2,
    FileSpreadsheet,
    RefreshCw,
    UploadCloud,
    X,
} from "lucide-react";

function Badge({ children }) {
    return (
        <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300">
            {children}
        </span>
    );
}

export default function BudgetUploadStep({
    requiredFiles,
    optionalFiles,
    files,
    uploadedCount,
    allRequiredUploaded,
    onFilesSelect,
    onRemoveFile,
    onLoadDemo,
    onContinue,
}) {
    return (
        <div className="mx-auto max-w-3xl animate-in fade-in duration-300">
            <div className="mb-7">
                <h2 className="text-2xl font-bold tracking-tight">Upload your procurement data</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Upload department budgets, purchase orders, invoices and procurement events.
                </p>
            </div>

            <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-start gap-3">
                        <div className="rounded-xl bg-primary-light p-3 text-primary dark:bg-primary/20 dark:text-primary-light">
                            <FileSpreadsheet size={22} />
                        </div>
                        <div>
                            <h3 className="font-semibold">Try the demo workflow</h3>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                                Load sample procurement files to explore the app.
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onLoadDemo}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                        <RefreshCw size={16} />
                        Load demo data
                    </button>
                </div>
            </div>

            <label
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                    event.preventDefault();
                    onFilesSelect(event.dataTransfer.files);
                }}
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-white px-6 py-12 text-center transition hover:border-primary hover:bg-primary-light/30 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-primary/10"
            >
                <div className="mb-4 rounded-2xl bg-primary-light p-4 text-primary dark:bg-primary/20 dark:text-primary-light">
                    <UploadCloud size={30} />
                </div>
                <h3 className="font-semibold">Drag and drop your CSV files</h3>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">Or click to browse your computer</p>
                <p className="mt-3 text-xs text-slate-400">CSV only · Maximum 25 MB per file</p>
                <input
                    type="file"
                    multiple
                    accept=".csv,text/csv"
                    className="hidden"
                    onChange={(event) => onFilesSelect(event.target.files)}
                />
            </label>

            <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex items-center justify-between">
                    <h3 className="font-semibold">Required files</h3>
                    <span className="text-sm text-slate-500 dark:text-slate-400">{uploadedCount}/{requiredFiles.length} uploaded</span>
                </div>
                <div className="space-y-3">
                    {requiredFiles.map((name) => {
                        const file = files[name];
                        return (
                            <div key={name} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3 dark:border-slate-800">
                                <div className="flex min-w-0 items-center gap-3">
                                    <FileSpreadsheet className="shrink-0 text-slate-400" size={19} />
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">{name}</p>
                                        <p className="text-xs text-slate-400">
                                            {file ? file.demo ? "Demo data" : `${(file.size / 1024).toFixed(1)} KB` : "Required"}
                                        </p>
                                    </div>
                                </div>
                                {file ? (
                                    <div className="flex items-center gap-2">
                                        <Badge>
                                            <CheckCircle2 size={12} className="mr-1" />
                                            Uploaded
                                        </Badge>
                                        <button
                                            type="button"
                                            onClick={() => onRemoveFile(name)}
                                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30"
                                            aria-label={`Remove ${name}`}
                                        >
                                            <X size={16} />
                                        </button>
                                    </div>
                                ) : (
                                    <span className="text-xs text-slate-400">Missing</span>
                                )}
                            </div>
                        );
                    })}
                </div>

                <div className="my-5 border-t border-slate-100 dark:border-slate-800" />
                <h3 className="mb-3 text-sm font-semibold">Optional files</h3>
                {optionalFiles.map((name) => (
                    <div key={name} className="mb-2 flex items-center justify-between text-sm">
                        <span className="text-slate-600 dark:text-slate-300">{name}</span>
                        <span className="text-xs text-slate-400">Optional</span>
                    </div>
                ))}

                <button
                    type="button"
                    disabled={!allRequiredUploaded}
                    onClick={onContinue}
                    className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Validate and continue
                    <ArrowRight size={17} />
                </button>
            </div>
            <p className="mt-4 text-center text-xs text-slate-400">Your data remains in this browser demo.</p>
        </div>
    );
}
