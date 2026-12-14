import {
    ArrowLeft,
    CalendarDays,
    CheckCircle2,
    FileSpreadsheet,
    ScanSearch,
    ShieldCheck,
} from "lucide-react";

function ScanToggle({ label, description, checked, onChange }) {
    return (
        <div className="flex items-center justify-between gap-4 py-4">
            <div>
                <p className="text-sm font-medium">{label}</p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{description}</p>
            </div>
            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={label}
                onClick={() => onChange(!checked)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-primary" : "bg-slate-300 dark:bg-slate-700"}`}
            >
                <span className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-all ${checked ? "left-6" : "left-1"}`} />
            </button>
        </div>
    );
}

export default function ProcurementConfigureStep({
    fileDefinitions,
    files,
    config,
    scanError,
    resetError,
    resetting,
    onConfigChange,
    onBack,
    onStartScan,
}) {
    const currentYear = new Date().getFullYear();
    const minDate = `${currentYear}-01-01`;
    const maxDate = `${currentYear}-12-31`;
    const isCurrentYearDate = (date) => !date || (date >= minDate && date <= maxDate);
    const validDates = Boolean(
        config.startDate
        && config.endDate
        && config.startDate <= config.endDate
        && isCurrentYearDate(config.startDate)
        && isCurrentYearDate(config.endDate),
    );
    const updateDate = (key, value) => {
        if (isCurrentYearDate(value)) onConfigChange({ [key]: value });
    };

    return (
        <section className="mx-auto max-w-3xl rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6 flex items-start gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-light font-semibold text-primary dark:bg-primary/20 dark:text-primary-light">
                    2
                </span>
                <div>
                    <h2 className="text-lg font-semibold">Configure your scan</h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        Choose a transaction period and how procurement policies should be evaluated.
                    </p>
                </div>
            </div>

            {scanError && (
                <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300" role="alert">
                    {scanError}
                </div>
            )}
            {resetError && (
                <div className="mb-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300" role="alert">
                    {resetError}
                </div>
            )}

            <div className="mb-5 rounded-xl border border-slate-200 p-5 dark:border-slate-700">
                <div className="mb-4 flex items-center justify-between gap-3">
                    <h3 className="text-sm font-semibold">Uploaded data</h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
                        <CheckCircle2 size={13} />
                        Validated
                    </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                    {fileDefinitions.filter(({ key }) => files[key]).map((item) => (
                        <div key={item.key} className="flex min-w-0 items-center gap-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                            <FileSpreadsheet size={17} className="shrink-0 text-primary dark:text-primary-light" />
                            <div className="min-w-0">
                                <p className="truncate text-xs font-medium">{files[item.key].name}</p>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Uploaded</p>
                            </div>
                            <CheckCircle2 size={15} className="ml-auto shrink-0 text-emerald-600" />
                        </div>
                    ))}
                </div>
                <button
                    type="button"
                    onClick={onBack}
                    className="mt-4 text-xs font-semibold text-primary hover:underline dark:text-primary-light"
                >
                    Edit uploaded files
                </button>
            </div>

            <div className="mb-5 rounded-xl border border-slate-200 p-5 dark:border-slate-700">
                <div className="mb-4 flex items-start gap-3">
                    <CalendarDays size={18} className="mt-0.5 text-primary dark:text-primary-light" />
                    <div>
                        <h3 className="text-sm font-semibold">1. Scan period</h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Select dates within the current year ({currentYear}).
                        </p>
                    </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block">
                        <span className="mb-2 block text-xs font-semibold">Start date</span>
                        <input
                            type="date"
                            min={minDate}
                            max={maxDate}
                            value={config.startDate}
                            onChange={(event) => updateDate("startDate", event.target.value)}
                            aria-label="Start date"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-slate-700 dark:bg-slate-900"
                        />
                    </label>
                    <label className="block">
                        <span className="mb-2 block text-xs font-semibold">End date</span>
                        <input
                            type="date"
                            min={minDate}
                            max={maxDate}
                            value={config.endDate}
                            onChange={(event) => updateDate("endDate", event.target.value)}
                            aria-label="End date"
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-slate-700 dark:bg-slate-900"
                        />
                    </label>
                </div>
                {!validDates && config.startDate && config.endDate && (
                    <p className="mt-3 text-xs text-rose-600 dark:text-rose-400" role="alert">
                        Choose dates in {currentYear}, and make sure the start date is before or equal to the end date.
                    </p>
                )}
            </div>

            <div className="mb-5 rounded-xl border border-slate-200 p-5 dark:border-slate-700">
                <div className="mb-2 flex items-start gap-3">
                    <ShieldCheck size={18} className="mt-0.5 text-primary dark:text-primary-light" />
                    <div>
                        <h3 className="text-sm font-semibold">2. Policy evaluation</h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Configure the rules applied to your transactions.
                        </p>
                    </div>
                </div>
                <div className="divide-y divide-slate-200/70 dark:divide-slate-700">
                    <ScanToggle
                        label="Use applicable policy versions"
                        description="Apply the policy version effective on the purchase date."
                        checked={config.useApplicablePolicyVersions}
                        onChange={(value) => onConfigChange({ useApplicablePolicyVersions: value })}
                    />
                    <ScanToggle
                        label="Exclude approved exceptions"
                        description="Exclude documented and valid policy exceptions."
                        checked={config.excludeApprovedExceptions}
                        onChange={(value) => onConfigChange({ excludeApprovedExceptions: value })}
                    />
                    <ScanToggle
                        label="Check approval timing"
                        description="Detect approvals recorded after the purchase date."
                        checked={config.checkApprovalTiming}
                        onChange={(value) => onConfigChange({ checkApprovalTiming: value })}
                    />
                </div>
            </div>

            <div className="mb-6 rounded-xl border border-primary/20 bg-primary-light/60 p-5 dark:border-primary/40 dark:bg-primary/10">
                <div className="flex items-start gap-3">
                    <ScanSearch size={20} className="mt-0.5 shrink-0 text-primary dark:text-primary-light" />
                    <div>
                        <h3 className="text-sm font-semibold">Detection sensitivity</h3>
                        <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-300">
                            Standard detection is enabled. Incomplete or ambiguous records should be reviewed separately.
                        </p>
                        <span className="mt-3 inline-flex rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-primary dark:bg-slate-900 dark:text-primary-light">
                            Standard
                        </span>
                    </div>
                </div>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                    type="button"
                    onClick={onBack}
                    disabled={resetting}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:hover:bg-slate-800"
                >
                    <ArrowLeft size={16} />
                    {resetting ? "Returning…" : "Back"}
                </button>
                <button
                    type="button"
                    onClick={onStartScan}
                    disabled={!validDates}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
                >
                    <ScanSearch size={17} />
                    Run compliance scan
                </button>
            </div>
        </section>
    );
}
