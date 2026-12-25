import {
    ArrowLeft,
    ArrowRight,
    CalendarDays,
    CheckCircle2,
    ChevronDown,
    LoaderCircle,
} from "lucide-react";

const PROCESSING_STAGES = [
    "Validating uploaded records",
    "Resolving approved budget revisions",
    "Reconciling purchase order events",
    "Aggregating invoices",
    "Calculating budget exposure",
    "Preparing risk dashboard",
];

export default function BudgetConfigureStep({
    config,
    processing,
    progress,
    processingStage,
    onConfigChange,
    onBack,
    onStart,
    onCancel,
}) {
    if (processing) {
        return (
            <div className="mx-auto mt-12 max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-light text-primary dark:bg-primary/20 dark:text-primary-light">
                    <LoaderCircle className="animate-spin" size={32} />
                </div>
                <h2 className="text-xl font-bold">Analyzing budget risks</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Reconciling budgets, purchase orders and invoices.
                </p>
                <div className="my-7 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${progress}%` }} />
                </div>
                <div className="mb-6 flex justify-between text-xs text-slate-400">
                    <span>{progress}% complete</span>
                    <span>{processingStage + 1}/{PROCESSING_STAGES.length} stages</span>
                </div>
                <div className="space-y-4 text-left">
                    {PROCESSING_STAGES.map((stage, index) => (
                        <div key={stage} className="flex items-center gap-3">
                            {index < processingStage ? (
                                <CheckCircle2 className="text-emerald-500" size={18} />
                            ) : index === processingStage ? (
                                <LoaderCircle className="animate-spin text-primary" size={18} />
                            ) : (
                                <div className="h-4 w-4 rounded-full border border-slate-300 dark:border-slate-700" />
                            )}
                            <span className={`text-sm ${index === processingStage ? "font-semibold" : "text-slate-400"}`}>{stage}</span>
                        </div>
                    ))}
                </div>
                <button
                    type="button"
                    onClick={onCancel}
                    className="mt-8 inline-flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                    Cancel analysis
                </button>
            </div>
        );
    }

    return (
        <div className="mx-auto max-w-3xl animate-in fade-in duration-300">
            <div className="mb-7">
                <h2 className="text-2xl font-bold tracking-tight">Configure your analysis</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Select the reporting period and risk thresholds.
                </p>
            </div>

            <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                <div>
                    <label className="mb-2 block text-sm font-semibold">Budget period</label>
                    <div className="relative">
                        <select
                            value={config.period}
                            onChange={(event) => onConfigChange({ period: event.target.value })}
                            className="w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
                        >
                            <option>2026-Q1</option>
                            <option>2026-Q2</option>
                            <option>2026-Q3</option>
                            <option>2026-Q4</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-4 top-3.5 text-slate-400" size={17} />
                    </div>
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold">Reporting date</label>
                    <div className="relative">
                        <CalendarDays className="absolute left-4 top-3.5 text-slate-400" size={17} />
                        <input
                            type="date"
                            value={config.reportingDate}
                            onChange={(event) => onConfigChange({ reportingDate: event.target.value })}
                            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900"
                        />
                    </div>
                </div>

                <div>
                    <label className="mb-2 block text-sm font-semibold">Department scope</label>
                    <select
                        value={config.departments}
                        onChange={(event) => onConfigChange({ departments: event.target.value })}
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm dark:border-slate-700 dark:bg-slate-900"
                    >
                        <option value="ALL">All active departments</option>
                        <option value="DEP-001">IT</option>
                        <option value="DEP-002">Marketing</option>
                        <option value="DEP-003">Operations</option>
                        <option value="DEP-004">Finance</option>
                        <option value="DEP-005">Human Resources</option>
                    </select>
                </div>

                <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
                    <h3 className="mb-5 font-semibold">Risk thresholds</h3>
                    <div className="mb-6">
                        <div className="mb-3 flex justify-between">
                            <label className="text-sm text-slate-600 dark:text-slate-300">Warning threshold</label>
                            <strong className="text-amber-600">{config.warningThreshold}%</strong>
                        </div>
                        <input
                            type="range"
                            min="50"
                            max="99"
                            value={config.warningThreshold}
                            onChange={(event) => onConfigChange({ warningThreshold: Number(event.target.value) })}
                            className="w-full accent-amber-500"
                        />
                    </div>
                    <div>
                        <div className="mb-3 flex justify-between">
                            <label className="text-sm text-slate-600 dark:text-slate-300">Critical threshold</label>
                            <strong className="text-red-600">{config.criticalThreshold}%</strong>
                        </div>
                        <input
                            type="range"
                            min="100"
                            max="150"
                            value={config.criticalThreshold}
                            onChange={(event) => onConfigChange({ criticalThreshold: Number(event.target.value) })}
                            className="w-full accent-red-500"
                        />
                    </div>
                </div>

                <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
                    <h3 className="mb-4 font-semibold">Calculation rules</h3>
                    <div className="space-y-4">
                        {[
                            "Apply purchase order events",
                            "Include unpaid invoices",
                            "Use latest approved budget revision",
                            "Include outstanding commitments",
                        ].map((item) => (
                            <div key={item} className="flex items-center justify-between">
                                <span className="text-sm text-slate-600 dark:text-slate-300">{item}</span>
                                <CheckCircle2 className="text-emerald-500" size={19} />
                            </div>
                        ))}
                    </div>
                    <p className="mt-4 text-xs text-slate-400">
                        Required accounting calculations are enabled and cannot be disabled.
                    </p>
                </div>
            </div>

            <div className="mt-6 flex flex-col-reverse justify-between gap-3 sm:flex-row">
                <button
                    type="button"
                    onClick={onBack}
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                    <ArrowLeft size={17} />
                    Back
                </button>
                <button
                    type="button"
                    disabled={config.criticalThreshold <= config.warningThreshold}
                    onClick={onStart}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Run budget analysis
                    <ArrowRight size={17} />
                </button>
            </div>
        </div>
    );
}
