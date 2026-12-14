import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    Clock3,
    Download,
    FileSpreadsheet,
    Search,
    ShieldCheck,
    X,
} from "lucide-react";
import { useMemo, useState } from "react";

const formatCurrency = (value, currency = "EUR") => new Intl.NumberFormat("en-IE", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
}).format(value);
const normalizeFilterValue = (value) => String(value ?? "").trim().toLowerCase();
const PAGE_SIZE = 10;

function getPageNumbers(currentPage, pageCount) {
    if (pageCount <= 5) return Array.from({ length: pageCount }, (_, index) => index + 1);
    if (currentPage <= 3) return [1, 2, 3, 4, null, pageCount];
    if (currentPage >= pageCount - 2) return [1, null, pageCount - 3, pageCount - 2, pageCount - 1, pageCount];
    return [1, null, currentPage - 1, currentPage, currentPage + 1, null, pageCount];
}

function Badge({ children, tone = "neutral" }) {
    const tones = {
        neutral: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
        green: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
        red: "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300",
        orange: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
        blue: "bg-primary-light text-primary dark:bg-primary/20 dark:text-primary-light",
    };

    return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

function MetricCard({ label, value, Icon, tone }) {
    return (
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                <Icon size={19} className={tone} />
            </div>
            <p className="mt-3 text-3xl font-semibold tracking-tight">{value}</p>
        </div>
    );
}

export default function ProcurementReviewResultStep({
    results,
    scanId,
    summary,
    resetting,
    resetError,
    onExport,
    onReset,
    onUpdateException,
}) {
    // 1. FIX: Keep track of a composite unique ID for the selected row
    const [selectedRowId, setSelectedRowId] = useState(null);
    const [filterSeverity, setFilterSeverity] = useState("All");
    const [filterStatus, setFilterStatus] = useState("All");
    const [search, setSearch] = useState("");
    const [page, setPage] = useState(1);

    // 2. FIX: Find the exact selected exception using a unique identifier (id + policy)
    const selectedException = useMemo(() => {
        if (!selectedRowId) return null;
        return results.find((item, index) => {
            const key = `${item.id}-${item.policy}-${item.severity}-${index}`;
            return key === selectedRowId;
        }) ?? null;
    }, [results, selectedRowId]);

    const unresolvedCount = summary.unresolvedExceptions;

    // 3. FIX: Filter logic (Cleaned up)
    const filteredResults = useMemo(() => {
        return results.filter((item) => {
            const query = search.trim().toLowerCase();
            const matchesSeverity = filterSeverity === "All" || normalizeFilterValue(item.severity) === normalizeFilterValue(filterSeverity);
            const matchesStatus = filterStatus === "All" || normalizeFilterValue(item.status) === normalizeFilterValue(filterStatus);
            const matchesSearch = !query || [item.id, item.department, item.policy]
                .some((value) => normalizeFilterValue(value).includes(query));

            return matchesSeverity && matchesStatus && matchesSearch;
        });

    }, [filterSeverity, filterStatus, results, search]);
    const pageCount = Math.ceil(filteredResults.length / PAGE_SIZE);
    const currentPage = Math.min(page, Math.max(pageCount, 1));
    const paginatedResults = useMemo(
        () => filteredResults.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE),
        [currentPage, filteredResults],
    );
    const pageNumbers = getPageNumbers(currentPage, pageCount);
    const firstVisibleResult = filteredResults.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
    const lastVisibleResult = Math.min(currentPage * PAGE_SIZE, filteredResults.length);

    const severityCounts = [
        ["High", "high"],
        ["Medium", "medium"],
        ["Low", "low"],
    ].map(([label, key]) => ({
        label,
        count: summary.bySeverity[key],
        color: label === "High" ? "bg-rose-500" : label === "Medium" ? "bg-amber-500" : "bg-sky-500",
    }));
    const policyCounts = [
        ["Quotation requirements", "quotationRequirements"],
        ["Mandatory approval", "mandatoryApproval"],
        ["Spending threshold", "spendingThreshold"],
    ].map(([label, key]) => ({
        label,
        count: summary.byPolicy[key],
    }));

    return (
        <section className="space-y-6">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div>
                    <div className="mb-2 flex items-center gap-2">
                        <CheckCircle2 className="text-emerald-600 dark:text-emerald-400" size={20} />
                        <Badge tone="green">Completed</Badge>
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight">Compliance scan results</h2>
                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                        {scanId} · {summary.transactionsScanned.toLocaleString()} transactions scanned
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={onExport}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2.5 text-sm font-semibold transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                    >
                        <Download size={16} />
                        Export CSV
                    </button>
                    <button
                        type="button"
                        onClick={onReset}
                        disabled={resetting}
                        className="inline-flex items-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        <ArrowLeft size={16} />
                        {resetting ? "Resetting…" : "New scan"}
                    </button>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard label="Transactions scanned" value={summary.transactionsScanned.toLocaleString()} Icon={FileSpreadsheet} tone="text-primary dark:text-primary-light" />
                <MetricCard label="Exceptions detected" value={summary.exceptionsDetected} Icon={AlertCircle} tone="text-rose-600" />
                <MetricCard label="Unresolved exceptions" value={unresolvedCount} Icon={Clock3} tone="text-amber-600" />
                <MetricCard
                    label="Detected before payment"
                    value={summary.detectedBeforePayment}
                    Icon={ShieldCheck}
                    tone="text-emerald-600"
                />
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
                {[
                    { title: "Exceptions by severity", rows: severityCounts },
                    { title: "Exceptions by policy", rows: policyCounts },
                ].map(({ title, rows }) => (
                    <section key={title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                        <h3 className="mb-5 text-sm font-semibold">{title}</h3>
                        <div className="space-y-5">
                            {rows.map((row) => (
                                <div key={row.label}>
                                    <div className="mb-2 flex justify-between gap-3 text-xs">
                                        <span>{row.label}</span>
                                        <span className="font-semibold">{row.count}</span>
                                    </div>
                                    <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                        <div
                                            className={`h-full rounded-full transition-all ${row.color ?? "bg-primary"}`}
                                            style={{ width: `${results.length ? (row.count / results.length) * 100 : 0}%` }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                ))}
            </div>

            <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-5 dark:border-slate-800">
                    <div>
                        <h3 className="text-sm font-semibold">Detected exceptions</h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            Review policy violations and supporting transaction evidence.
                        </p>
                    </div>
                    <Badge tone="orange">{unresolvedCount} unresolved</Badge>
                </div>

                <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row dark:border-slate-800">
                    <label className="relative min-w-0 flex-1">
                        <span className="sr-only">Search exceptions</span>
                        <Search size={16} className="absolute left-3 top-2.5 text-slate-400" />
                        <input
                            value={search}
                            onChange={(event) => {
                                setSearch(event.target.value);
                                setPage(1);
                            }}
                            placeholder="Search purchase order, department, or policy"
                            className="w-full rounded-lg border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/20 dark:border-slate-700 dark:bg-slate-900"
                        />
                    </label>

                    {/* SEVERITY FILTER - Fixed */}
                    <div>
                        <span className="sr-only">Filter by severity</span>
                        <select
                            value={filterSeverity}
                            onChange={(event) => {
                                setFilterSeverity(event.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary sm:w-auto dark:border-slate-700 dark:bg-slate-900"
                        >
                            <option value="All">All severities</option>
                            <option value="High">High</option>
                            <option value="Medium">Medium</option>
                            <option value="Low">Low</option>
                        </select>
                    </div>

                    {/* STATUS FILTER - Fixed */}
                    <div>
                        <span className="sr-only">Filter by status</span>
                        <select
                            value={filterStatus}
                            onChange={(event) => {
                                setFilterStatus(event.target.value);
                                setPage(1);
                            }}
                            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary sm:w-auto dark:border-slate-700 dark:bg-slate-900"
                        >
                            <option value="All">All statuses</option>
                            <option value="Unresolved">Unresolved</option>
                            <option value="Resolved">Resolved</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-sm">
                        <thead className="bg-slate-50 dark:bg-slate-950">
                            <tr className="text-xs text-slate-500 dark:text-slate-400">
                                {["Purchase order", "Policy", "Department", "Amount", "Severity", "Status", ""].map((heading) => (
                                    <th key={heading || "details"} className="px-5 py-3 font-semibold">{heading}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody key={`${filterSeverity}-${filterStatus}-${search}`}>
                            {paginatedResults.map((item) => {
                                const resultIndex = results.indexOf(item);
                                const uniqueKey = `${item.id}-${item.policy}-${item.severity}-${resultIndex}`;

                                return (
                                    <tr key={uniqueKey} className="border-t border-slate-100 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40">
                                        <td className="whitespace-nowrap px-5 py-4 font-semibold">{item.id}</td>
                                        <td className="min-w-40 px-5 py-4 text-xs">{item.policy}</td>
                                        <td className="px-5 py-4 text-xs">{item.department}</td>
                                        <td className="whitespace-nowrap px-5 py-4 text-xs font-medium">
                                            {formatCurrency(item.amount, item.currency)}
                                        </td>
                                        <td className="px-5 py-4">
                                            <Badge tone={item.severity === "High" ? "red" : item.severity === "Medium" ? "orange" : "blue"}>
                                                {item.severity}
                                            </Badge>
                                        </td>
                                        <td className="px-5 py-4">
                                            <Badge tone={item.status === "Resolved" ? "green" : "orange"}>{item.status}</Badge>
                                        </td>
                                        <td className="px-5 py-4">
                                            <button
                                                type="button"
                                                onClick={() => setSelectedRowId(uniqueKey)}
                                                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline dark:text-primary-light"
                                            >
                                                View
                                                <ChevronRight size={14} />
                                            </button>
                                        </td>
                                    </tr>
                                );
                            })}
                            {filteredResults.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-5 py-12 text-center">
                                        <Search className="mx-auto mb-3 text-slate-400" size={24} />
                                        <p className="text-sm font-medium">No exceptions found</p>
                                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Try changing your filters.</p>
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
                <div className="flex flex-col gap-3 border-t border-slate-100 p-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:text-slate-400">
                    <p>
                        Showing {firstVisibleResult}–{lastVisibleResult} of {filteredResults.length} exceptions
                        {filteredResults.length !== results.length && ` (filtered from ${results.length})`}
                    </p>
                    <nav className="flex items-center gap-1" aria-label="Pagination">
                        <button
                            type="button"
                            onClick={() => setPage(currentPage - 1)}
                            disabled={currentPage === 1}
                            aria-label="Previous"
                            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full text-sm text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:pointer-events-none disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <ChevronLeft size={17} aria-hidden="true" />
                        </button>
                        {pageNumbers.map((pageNumber, index) => pageNumber === null ? (
                            <span key={`ellipsis-${index}`} className="px-1" aria-hidden="true">…</span>
                        ) : (
                            <button
                                key={pageNumber}
                                type="button"
                                onClick={() => setPage(pageNumber)}
                                aria-current={currentPage === pageNumber ? "page" : undefined}
                                aria-label={`Page ${pageNumber}`}
                                className={`min-h-10 min-w-10 rounded-full px-3 text-sm transition focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                                    currentPage === pageNumber
                                        ? "bg-primary font-semibold text-white"
                                        : "text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800"
                                }`}
                            >
                                {pageNumber}
                            </button>
                        ))}
                        <button
                            type="button"
                            onClick={() => setPage(currentPage + 1)}
                            disabled={currentPage >= pageCount}
                            aria-label="Next"
                            className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-full text-sm text-slate-700 transition hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:pointer-events-none disabled:opacity-40 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            <ChevronRight size={17} aria-hidden="true" />
                        </button>
                    </nav>
                </div>
            </section>

            {resetError && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300" role="alert">
                    {resetError}
                </p>
            )}

            {selectedException && (
                <div
                    className="fixed inset-0 z-50 flex justify-end bg-black/40"
                    onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setSelectedRowId(null);
                    }}
                >
                    <aside
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="exception-details-title"
                        className="h-full w-full max-w-lg overflow-y-auto border-l border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div className="mb-7 flex items-center justify-between">
                            <div>
                                <p className="text-xs text-slate-500 dark:text-slate-400">Exception details</p>
                                <h3 id="exception-details-title" className="mt-1 text-xl font-semibold">{selectedException.id}</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedRowId(null)}
                                aria-label="Close exception details"
                                className="rounded-lg border border-slate-300 p-2 transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                            >
                                <X size={17} />
                            </button>
                        </div>
                        <div className="mb-6 flex items-center gap-2">
                            <Badge tone={selectedException.severity === "High" ? "red" : selectedException.severity === "Medium" ? "orange" : "blue"}>
                                {selectedException.severity}
                            </Badge>
                            <Badge tone={selectedException.status === "Resolved" ? "green" : "orange"}>{selectedException.status}</Badge>
                        </div>
                        <div className="mb-6 rounded-xl border border-rose-100 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/20">
                            <h4 className="mb-2 text-sm font-semibold">Why was this flagged?</h4>
                            <p className="text-sm leading-6">{selectedException.explanation}</p>
                        </div>
                        <h4 className="mb-3 text-sm font-semibold">Transaction information</h4>
                        <dl className="space-y-3">
                            {[
                                ["Purchase order", selectedException.id],
                                ["Vendor", selectedException.vendor],
                                ["Department", selectedException.department],
                                ["Purchase amount", formatCurrency(selectedException.amount, selectedException.currency)],
                                ["Payment status", selectedException.paymentStatus],
                                ["Applicable policy", selectedException.policy],
                                ["Policy version", selectedException.policyVersion],
                                ["Required quotations", String(selectedException.requiredQuotations)],
                                ["Received quotations", String(selectedException.receivedQuotations)],
                            ].map(([label, value]) => (
                                <div key={label} className="flex items-start justify-between gap-3 border-b border-slate-200/60 py-2 text-sm dark:border-slate-700">
                                    <dt className="text-slate-500 dark:text-slate-400">{label}</dt>
                                    <dd className="text-right font-medium">{value}</dd>
                                </div>
                            ))}
                        </dl>
                        <div className="mt-8 space-y-3">
                            {/* <button
                                type="button"
                                onClick={() => onUpdateException(
                                    selectedException.id,
                                    selectedException.status === "Resolved" ? "Unresolved" : "Resolved",
                                )}
                                className="w-full rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-white transition hover:bg-primary-dark"
                            >
                                {selectedException.status === "Resolved" ? "Reopen exception" : "Mark as resolved"}
                            </button> */}
                            <button
                                type="button"
                                onClick={() => setSelectedRowId(null)}
                                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm font-semibold transition hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                            >
                                Close details
                            </button>
                        </div>
                    </aside>
                </div>
            )}
        </section>
    );
}