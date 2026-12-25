import { useMemo, useReducer, useState } from "react";
import { Check, LayoutDashboard } from "lucide-react";
import BudgetConfigureStep from "../components/BudgetConfigureStep";
import BudgetResultsStep from "../components/BudgetResultsStep";
import BudgetUploadStep from "../components/BudgetUploadStep";

const REQUIRED_FILES = [
    "departments.csv",
    "department_budgets.csv",
    "purchase_orders.csv",
    "invoices.csv",
    "purchase_order_events.csv",
];
const OPTIONAL_FILES = ["vendors.csv", "contracts.csv"];
const INITIAL_CONFIG = {
    period: "2026-Q1",
    reportingDate: "2026-03-01",
    departments: "ALL",
    warningThreshold: 80,
    criticalThreshold: 100,
};
const DEMO_RESULTS = [
    { id: "DEP-001", name: "IT", budget: 165000, actual: 95000, committed: 85000, exposure: 180000, orders: [{ id: "PO-00001", amount: 20000 }, { id: "PO-00002", amount: 7000 }, { id: "PO-00014", amount: 18000 }] },
    { id: "DEP-002", name: "Marketing", budget: 80000, actual: 50000, committed: 40000, exposure: 90000, orders: [{ id: "PO-00003", amount: 15000 }, { id: "PO-00018", amount: 12000 }] },
    { id: "DEP-003", name: "Operations", budget: 150000, actual: 90000, committed: 37500, exposure: 127500, orders: [{ id: "PO-00021", amount: 12500 }, { id: "PO-00024", amount: 9000 }] },
    { id: "DEP-004", name: "Finance", budget: 125000, actual: 80000, committed: 13000, exposure: 93000, orders: [{ id: "PO-00031", amount: 13000 }] },
    { id: "DEP-005", name: "Human Resources", budget: 130000, actual: 75000, committed: 54500, exposure: 129500, orders: [{ id: "PO-00042", amount: 20000 }, { id: "PO-00045", amount: 15000 }] },
];
const INITIAL_STATE = {
    step: "UPLOAD",
    status: "IDLE",
    files: {},
    config: INITIAL_CONFIG,
    results: [],
    error: null,
    progress: 0,
    selectedDepartment: null,
};

function reducer(state, action) {
    switch (action.type) {
        case "SET_FILE":
            return { ...state, files: { ...state.files, [action.name]: action.file }, error: null };
        case "REMOVE_FILE": {
            const files = { ...state.files };
            delete files[action.name];
            return { ...state, files };
        }
        case "LOAD_DEMO":
            return {
                ...state,
                files: Object.fromEntries(REQUIRED_FILES.map((name) => [name, { name, size: 15360, demo: true }])),
                error: null,
            };
        case "SET_CONFIG":
            return { ...state, config: { ...state.config, ...action.config } };
        case "GO_CONFIG":
            return { ...state, step: "CONFIGURE", status: "IDLE", error: null };
        case "GO_UPLOAD":
            return { ...state, step: "UPLOAD", status: "IDLE", error: null };
        case "SCAN_START":
            return { ...state, status: "PROCESSING", progress: 0, error: null };
        case "SCAN_PROGRESS":
            return { ...state, progress: action.progress };
        case "SCAN_SUCCESS":
            return { ...state, step: "RESULTS", status: "SUCCESS", progress: 100, results: action.results };
        case "SCAN_FAILURE":
            return { ...state, status: "ERROR", error: action.error };
        case "CANCEL_SCAN":
            return { ...state, status: "IDLE", progress: 0, error: null };
        case "SELECT_DEPARTMENT":
            return { ...state, selectedDepartment: action.department };
        case "CLOSE_DETAILS":
            return { ...state, selectedDepartment: null };
        case "EDIT_ANALYSIS":
            return { ...state, step: "CONFIGURE", status: "IDLE", selectedDepartment: null };
        default:
            return state;
    }
}

function getRisk(percentage, config) {
    if (percentage >= config.criticalThreshold) return "CRITICAL";
    if (percentage >= config.warningThreshold) return "WARNING";
    return "NORMAL";
}

function StepHeader({ step }) {
    const steps = [
        { id: "UPLOAD", label: "Upload data" },
        { id: "CONFIGURE", label: "Configure" },
        { id: "RESULTS", label: "Results" },
    ];
    const current = steps.findIndex((item) => item.id === step);
    return (
        <div className="mb-8">
            <div className="mb-3 flex items-center justify-between">
                {steps.map((item, index) => (
                    <div key={item.id} className={`flex items-center gap-2 text-sm font-medium ${index <= current ? "text-primary" : "text-slate-400"}`}>
                        <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${index < current ? "bg-primary text-white" : index === current ? "border-2 border-primary" : "border border-slate-300 dark:border-slate-700"}`}>
                            {index < current ? <Check size={14} /> : index + 1}
                        </span>
                        <span className="hidden sm:inline">{item.label}</span>
                    </div>
                ))}
            </div>
            <div className="flex h-1.5 gap-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                {steps.map((item, index) => (
                    <div key={item.id} className={`flex-1 rounded-full transition-all duration-300 ${index <= current ? "bg-primary" : ""}`} />
                ))}
            </div>
        </div>
    );
}

export default function Challenge03() {
    const [state, dispatch] = useReducer(reducer, INITIAL_STATE);
    const [search, setSearch] = useState("");
    const [riskFilter, setRiskFilter] = useState("ALL");
    const [processingStage, setProcessingStage] = useState(0);

    const uploadedCount = REQUIRED_FILES.filter((name) => state.files[name]).length;
    const allRequiredUploaded = uploadedCount === REQUIRED_FILES.length;

    const results = useMemo(() => state.results.map((item) => {
        const percentage = item.budget > 0 ? (item.exposure / item.budget) * 100 : 0;
        return {
            ...item,
            percentage,
            risk: getRisk(percentage, state.config),
            overrun: Math.max(0, item.exposure - item.budget),
            remaining: item.budget - item.exposure,
        };
    }), [state.results, state.config]);

    const filteredResults = useMemo(() => results.filter((item) => {
        const query = search.trim().toLowerCase();
        return (!query || item.name.toLowerCase().includes(query) || item.id.toLowerCase().includes(query))
            && (riskFilter === "ALL" || item.risk === riskFilter);
    }), [results, riskFilter, search]);

    const totals = useMemo(() => results.reduce((acc, item) => ({
        budget: acc.budget + item.budget,
        actual: acc.actual + item.actual,
        committed: acc.committed + item.committed,
        exposure: acc.exposure + item.exposure,
        remaining: acc.remaining + item.remaining,
        overrun: acc.overrun + item.overrun,
    }), { budget: 0, actual: 0, committed: 0, exposure: 0, remaining: 0, overrun: 0 }), [results]);

    const criticalCount = results.filter((item) => item.risk === "CRITICAL").length;

    function handleFiles(fileList) {
        Array.from(fileList).forEach((file) => {
            if (!file.name.toLowerCase().endsWith(".csv")) {
                dispatch({ type: "SCAN_FAILURE", error: `${file.name}: Only CSV files are supported.` });
                return;
            }
            if (file.size > 25 * 1024 * 1024) {
                dispatch({ type: "SCAN_FAILURE", error: `${file.name}: File exceeds the 25 MB limit.` });
                return;
            }
            dispatch({ type: "SET_FILE", name: file.name, file });
        });
    }

    function validateUploads() {
        if (allRequiredUploaded) dispatch({ type: "GO_CONFIG" });
    }

    async function runAnalysis() {
        dispatch({ type: "SCAN_START" });
        setProcessingStage(0);
        for (let index = 0; index < 6; index += 1) {
            setProcessingStage(index);
            await new Promise((resolve) => window.setTimeout(resolve, 650));
            if (index === 5) {
                dispatch({ type: "SCAN_SUCCESS", results: DEMO_RESULTS });
            } else {
                dispatch({ type: "SCAN_PROGRESS", progress: Math.round(((index + 1) / 6) * 100) });
            }
        }
    }

    function exportCSV() {
        const headers = [
            "department_id", "department_name", "budget_period", "approved_budget",
            "actual_expenditure", "outstanding_commitment", "total_exposure",
            "remaining_budget", "projected_overrun", "exposure_percentage",
            "risk_level", "currency",
        ];
        const rows = results.map((item) => [
            item.id, item.name, state.config.period, item.budget, item.actual,
            item.committed, item.exposure, item.remaining, item.overrun,
            item.percentage.toFixed(2), item.risk, "EUR",
        ]);
        const csv = [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = `budget-risk-report-${state.config.period}.csv`;
        link.click();
        URL.revokeObjectURL(url);
    }

    return (
        <main className="mx-auto max-w-7xl px-5 py-8">
            <header className="mb-8 flex items-center gap-3">
                <div className="rounded-xl bg-primary p-2.5 text-white">
                    <LayoutDashboard size={21} />
                </div>
                <div>
                    <h1 className="font-bold tracking-tight">Budget Risk Scanner</h1>
                    <p className="text-xs text-slate-500 dark:text-slate-400">Procurement Budget Overrun Early Warning</p>
                </div>
            </header>
            <StepHeader step={state.step} />
            {state.error && (
                <p className="mb-5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/30 dark:text-rose-300" role="alert">
                    {state.error}
                </p>
            )}
            {state.step === "UPLOAD" && (
                <BudgetUploadStep
                    requiredFiles={REQUIRED_FILES}
                    optionalFiles={OPTIONAL_FILES}
                    files={state.files}
                    uploadedCount={uploadedCount}
                    allRequiredUploaded={allRequiredUploaded}
                    onFilesSelect={handleFiles}
                    onRemoveFile={(name) => dispatch({ type: "REMOVE_FILE", name })}
                    onLoadDemo={() => dispatch({ type: "LOAD_DEMO" })}
                    onContinue={validateUploads}
                />
            )}
            {state.step === "CONFIGURE" && (
                <BudgetConfigureStep
                    config={state.config}
                    processing={state.status === "PROCESSING"}
                    progress={state.progress}
                    processingStage={processingStage}
                    onConfigChange={(config) => dispatch({ type: "SET_CONFIG", config })}
                    onBack={() => dispatch({ type: "GO_UPLOAD" })}
                    onStart={runAnalysis}
                    onCancel={() => dispatch({ type: "CANCEL_SCAN" })}
                />
            )}
            {state.step === "RESULTS" && (
                <BudgetResultsStep
                    results={filteredResults}
                    totals={totals}
                    criticalCount={criticalCount}
                    config={state.config}
                    search={search}
                    riskFilter={riskFilter}
                    selectedDepartment={state.selectedDepartment}
                    onSearchChange={setSearch}
                    onRiskFilterChange={setRiskFilter}
                    onEdit={() => dispatch({ type: "EDIT_ANALYSIS" })}
                    onExport={exportCSV}
                    onSelectDepartment={(department) => dispatch({ type: "SELECT_DEPARTMENT", department })}
                    onCloseDetails={() => dispatch({ type: "CLOSE_DETAILS" })}
                />
            )}
        </main>
    );
}