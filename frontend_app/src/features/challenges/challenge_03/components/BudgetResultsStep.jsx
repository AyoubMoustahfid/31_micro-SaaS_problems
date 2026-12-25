import {
    AlertTriangle,
    CircleDollarSign,
    Clock3,
    Download,
    FileText,
    Search,
    SlidersHorizontal,
    TrendingUp,
    Wallet,
    X,
} from "lucide-react";

const money = (value) => new Intl.NumberFormat("en-DE", {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: 0,
}).format(value);

const riskStyles = {
    CRITICAL: "border-red-200 bg-red-50 text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300",
    WARNING: "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300",
    NORMAL: "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-300",
};

function Badge({ risk, children }) {
    return (
        <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${riskStyles[risk] ?? riskStyles.NORMAL}`}>
            {children}
        </span>
    );
}

function Card({ children, className = "" }) {
    return (
        <div className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 ${className}`}>
            {children}
        </div>
    );
}

export default function BudgetResultsStep({
    results,
    totals,
    criticalCount,
    config,
    search,
    riskFilter,
    selectedDepartment,
    onSearchChange,
    onRiskFilterChange,
    onEdit,
    onExport,
    onSelectDepartment,
    onCloseDetails,
}) {
    return (
        <div className="animate-in fade-in duration-300">
            <div className="mb-7 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                    <div className="mb-2 flex items-center gap-2">
                        <Badge risk="NORMAL">Analysis complete</Badge>
                        <span className="text-xs text-slate-400">{config.period}</span>
                    </div>
                    <h2 className="text-2xl font-bold tracking-tight">Budget Risk Dashboard</h2>
                    <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                        Departmental budget exposure as of {config.reportingDate}
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={onEdit}
                        className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                        <SlidersHorizontal size={16} />
                        Edit analysis
                    </button>
                    <button
                        type="button"
                        onClick={onExport}
                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                    >
                        <Download size={16} />
                        Export report
                    </button>
                </div>
            </div>

            <div className="mb-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[
                    { label: "Approved budget", value: money(totals.budget), icon: Wallet, color: "text-primary bg-primary-light dark:bg-primary/20" },
                    { label: "Actual expenditure", value: money(totals.actual), icon: CircleDollarSign, color: "text-blue-600 bg-blue-50 dark:bg-blue-950" },
                    { label: "Outstanding commitments", value: money(totals.committed), icon: Clock3, color: "text-amber-600 bg-amber-50 dark:bg-amber-950" },
                    { label: "Remaining budget", value: money(totals.remaining), icon: TrendingUp, color: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950" },
                ].map((metric) => {
                    const Icon = metric.icon;
                    return (
                        <Card key={metric.label}>
                            <div className="flex items-center justify-between">
                                <span className="text-sm text-slate-500 dark:text-slate-400">{metric.label}</span>
                                <div className={`rounded-xl p-2 ${metric.color}`}><Icon size={19} /></div>
                            </div>
                            <p className="mt-4 text-2xl font-bold tracking-tight">{metric.value}</p>
                        </Card>
                    );
                })}
            </div>

            <Card className="mb-7 border-red-200 dark:border-red-900">
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                        <div className="rounded-xl bg-red-50 p-3 text-red-600 dark:bg-red-950">
                            <AlertTriangle size={24} />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-slate-500 dark:text-slate-400">Total projected overrun</p>
                            <p className="mt-1 text-2xl font-bold text-red-600">{money(totals.overrun)}</p>
                            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                                {criticalCount} departments exceed their budget.
                            </p>
                        </div>
                    </div>
                    <Badge risk="CRITICAL">Budget risk detected</Badge>
                </div>
            </Card>

            <Card>
                <div className="mb-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div>
                        <h3 className="font-bold">Department risk register</h3>
                        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Budget exposure and projected overruns.</p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <div className="relative">
                            <Search size={16} className="absolute left-3 top-3 text-slate-400" />
                            <input
                                value={search}
                                onChange={(event) => onSearchChange(event.target.value)}
                                placeholder="Search department"
                                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-900 sm:w-52"
                            />
                        </div>
                        <select
                            value={riskFilter}
                            onChange={(event) => onRiskFilterChange(event.target.value)}
                            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                        >
                            <option value="ALL">All risks</option>
                            <option value="CRITICAL">Critical</option>
                            <option value="WARNING">Warning</option>
                            <option value="NORMAL">Normal</option>
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[750px] text-left text-sm">
                        <thead>
                            <tr className="border-b border-slate-100 text-xs uppercase text-slate-400 dark:border-slate-800">
                                {["Department", "Budget", "Actual", "Committed", "Exposure", "Remaining", "Risk"].map((heading) => (
                                    <th key={heading} className="pb-3 font-semibold">{heading}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {results.map((item) => (
                                <tr
                                    key={item.id}
                                    onClick={() => onSelectDepartment(item)}
                                    className="cursor-pointer border-b border-slate-100 transition hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/50"
                                >
                                    <td className="py-4">
                                        <div className="font-semibold">{item.name}</div>
                                        <div className="mt-1 text-xs text-slate-400">{item.id}</div>
                                    </td>
                                    <td>{money(item.budget)}</td>
                                    <td>{money(item.actual)}</td>
                                    <td>{money(item.committed)}</td>
                                    <td>
                                        <div className="font-semibold">{item.percentage.toFixed(1)}%</div>
                                        <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                                            <div
                                                className={`h-full rounded-full ${item.risk === "CRITICAL" ? "bg-red-500" : item.risk === "WARNING" ? "bg-amber-500" : "bg-emerald-500"}`}
                                                style={{ width: `${Math.min(item.percentage, 100)}%` }}
                                            />
                                        </div>
                                    </td>
                                    <td className={item.remaining < 0 ? "font-semibold text-red-600" : "font-medium"}>
                                        {money(item.remaining)}
                                    </td>
                                    <td><Badge risk={item.risk}>{item.risk === "CRITICAL" ? "Critical" : item.risk === "WARNING" ? "Warning" : "Normal"}</Badge></td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    {results.length === 0 && (
                        <div className="py-12 text-center">
                            <Search className="mx-auto mb-3 text-slate-400" />
                            <p className="font-semibold">No departments found</p>
                            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Try changing your filters.</p>
                        </div>
                    )}
                </div>
            </Card>
            <p className="mt-4 text-xs text-slate-400">
                Click a department to view its budget breakdown and contributing purchase orders.
            </p>

            {selectedDepartment && (
                <div
                    className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-sm"
                    onClick={onCloseDetails}
                >
                    <aside
                        onClick={(event) => event.stopPropagation()}
                        className="h-full w-full max-w-lg overflow-y-auto border-l border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
                    >
                        <div className="mb-7 flex items-center justify-between">
                            <div>
                                <p className="text-xs text-slate-400">Department details</p>
                                <h2 className="mt-1 text-xl font-bold">{selectedDepartment.name}</h2>
                            </div>
                            <button
                                type="button"
                                onClick={onCloseDetails}
                                className="rounded-xl border border-slate-200 p-2 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                                aria-label="Close department details"
                            >
                                <X size={19} />
                            </button>
                        </div>
                        <Badge risk={selectedDepartment.risk}>
                            {selectedDepartment.risk === "CRITICAL" ? "Critical" : selectedDepartment.risk === "WARNING" ? "Warning" : "Normal"} risk
                        </Badge>
                        <div className="mt-6 grid grid-cols-2 gap-3">
                            {[
                                ["Approved budget", selectedDepartment.budget],
                                ["Actual expenditure", selectedDepartment.actual],
                                ["Outstanding", selectedDepartment.committed],
                                ["Total exposure", selectedDepartment.exposure],
                            ].map(([label, value]) => (
                                <div key={label} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800">
                                    <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
                                    <p className="mt-2 text-lg font-bold">{money(value)}</p>
                                </div>
                            ))}
                        </div>
                        <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-900 dark:bg-red-950/30">
                            <p className="text-sm text-red-700 dark:text-red-300">Projected overrun</p>
                            <p className="mt-1 text-2xl font-bold text-red-700 dark:text-red-300">{money(selectedDepartment.overrun)}</p>
                        </div>
                        <div className="mt-7">
                            <h3 className="mb-4 font-bold">Contributing purchase orders</h3>
                            <div className="space-y-3">
                                {selectedDepartment.orders.map((order) => (
                                    <div key={order.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                                        <div className="flex items-center gap-3">
                                            <FileText className="text-slate-400" size={19} />
                                            <span className="text-sm font-medium">{order.id}</span>
                                        </div>
                                        <span className="font-semibold">{money(order.amount)}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={onCloseDetails}
                            className="mt-8 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                            Close details
                        </button>
                    </aside>
                </div>
            )}
        </div>
    );
}
