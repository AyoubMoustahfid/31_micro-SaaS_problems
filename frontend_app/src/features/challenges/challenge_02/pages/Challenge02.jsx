import { useMemo, useReducer, useState } from "react";
import {
    CheckCircle2,
    LoaderCircle,
    ScanSearch,
} from "lucide-react";
import {
    getProcurementUploadStatus,
    resetProcurementUploads,
    runComplianceScan,
    uploadProcurementDatasets,
} from "../../../../api/modules/global.api";
import ProcurementConfigureStep from "../components/ProcurementConfigureStep";
import ProcurementReviewResultStep from "../components/ProcurementReviewResultStep";
import ProcurementUploadStep from "../components/ProcurementUploadStep";

const currentYear = new Date().getFullYear();

const waitForUploadProcessing = async (upload) => {
    if (!upload?.uploadId || !upload.status) {
        throw new Error("The upload API returned an invalid response.");
    }

    let status = upload.status;
    while (status === "PROCESSING") {
        await new Promise((resolve) => window.setTimeout(resolve, 1000));
        const progress = await getProcurementUploadStatus(upload.uploadId);
        status = progress.status;
    }

    if (status !== "COMPLETED") {
        throw new Error(`Dataset upload did not complete successfully (${status}).`);
    }
};

const demoCSVData = {
    purchaseOrders: `order_id,vendor_id,contract_id,requester_id,department,order_date,amount,currency,payment_status,order_status
PO-1001,V-001,CON-001,EMP-010,IT,${currentYear}-01-15,12500,EUR,Unpaid,Approved
PO-1002,V-002,CON-002,EMP-011,Finance,${currentYear}-01-18,8200,EUR,Unpaid,Approved
PO-1003,V-003,CON-003,EMP-012,Operations,${currentYear}-01-20,4500,EUR,Paid,Approved
PO-1004,V-004,CON-004,EMP-010,IT,${currentYear}-02-02,18700,EUR,Unpaid,Approved
PO-1005,V-001,CON-001,EMP-013,Marketing,${currentYear}-02-05,3200,EUR,Paid,Approved
PO-1006,V-005,CON-005,EMP-011,Finance,${currentYear}-02-10,9700,EUR,Unpaid,Pending
PO-1007,V-002,CON-002,EMP-014,HR,${currentYear}-02-12,1500,EUR,Paid,Approved
PO-1008,V-003,CON-003,EMP-010,IT,${currentYear}-02-15,22000,EUR,Unpaid,Approved`,
    quotations: `quotation_id,order_id,vendor_id,quotation_date,quoted_amount,currency,quotation_status
Q-001,PO-1001,V-001,${currentYear}-01-10,12500,EUR,Received
Q-002,PO-1002,V-002,${currentYear}-01-12,8200,EUR,Received
Q-003,PO-1002,V-003,${currentYear}-01-13,8100,EUR,Received
Q-004,PO-1003,V-003,${currentYear}-01-15,4500,EUR,Received
Q-005,PO-1004,V-004,${currentYear}-01-28,18700,EUR,Received
Q-006,PO-1005,V-001,${currentYear}-02-01,3200,EUR,Received
Q-007,PO-1005,V-005,${currentYear}-02-02,3100,EUR,Received
Q-008,PO-1006,V-005,${currentYear}-02-05,9700,EUR,Received
Q-009,PO-1007,V-002,${currentYear}-02-08,1500,EUR,Received
Q-010,PO-1008,V-003,${currentYear}-02-12,22000,EUR,Received`,
    approvals: `approval_id,order_id,approver_id,approval_level,approval_status,assigned_at,decision_at,comments
A-001,PO-1001,EMP-001,1,Approved,${currentYear}-01-14T08:00:00Z,${currentYear}-01-14T10:00:00Z,Approved before order
A-002,PO-1002,EMP-002,1,Approved,${currentYear}-01-19T10:00:00Z,${currentYear}-01-19T11:00:00Z,Approved after order
A-003,PO-1003,EMP-003,1,Approved,${currentYear}-01-19T08:00:00Z,${currentYear}-01-19T09:00:00Z,Approved before order
A-004,PO-1004,EMP-001,1,Approved,${currentYear}-02-01T08:00:00Z,${currentYear}-02-01T10:00:00Z,Approved before order
A-005,PO-1005,EMP-004,1,Approved,${currentYear}-02-04T10:00:00Z,${currentYear}-02-04T12:00:00Z,Approved before order
A-006,PO-1006,EMP-002,1,Pending,${currentYear}-02-11T14:00:00Z,,,`,
    procurementPolicies: `policy_id,policy_version,policy_name,policy_type,department,min_amount,max_amount,required_quotation_count,required_approval_level,effective_from,effective_to,severity,is_active
POL-001,2.1,Three quotations over 10000,QUOTATION_REQUIRED,ALL,10000,,3,,${currentYear}-01-01,${currentYear}-12-31,HIGH,true
POL-002,1.4,Manager approval over 5000,APPROVAL_BEFORE_ORDER,ALL,5000,,,1,${currentYear}-01-01,${currentYear}-12-31,MEDIUM,true
POL-003,2.0,Two quotations from 3000 to 9999,QUOTATION_REQUIRED,ALL,3000,9999,2,,${currentYear}-01-01,${currentYear}-12-31,LOW,true`,
    vendors: `vendor_id,vendor_name,country,vendor_category,is_active
V-001,Tech Solutions Ltd,Germany,Technology,true
V-002,Global Services,France,Services,true
V-003,Office Supplies Co,Morocco,Office supplies,true
V-004,Digital Systems,Spain,Technology,true
V-005,Business Partners,Netherlands,Services,true`,
    contracts: `contract_id,vendor_id,contract_name,contract_start_date,contract_end_date,contract_value,currency,contract_status
CON-001,V-001,Technology services,${currentYear}-01-01,${currentYear}-12-31,50000,EUR,Active
CON-002,V-002,Finance support,${currentYear}-01-01,${currentYear}-12-31,30000,EUR,Active
CON-003,V-003,Office supplies,${currentYear}-01-01,${currentYear}-12-31,15000,EUR,Active
CON-004,V-004,Digital systems,${currentYear}-01-01,${currentYear}-12-31,75000,EUR,Active
CON-005,V-005,Business services,${currentYear}-01-01,${currentYear}-12-31,40000,EUR,Active`,
    policyExceptions: `exception_id,order_id,policy_id,policy_version,requested_by,approved_by,exception_reason,requested_at,approved_at,exception_status,valid_until
EX-001,PO-1001,POL-001,2.1,EMP-010,EMP-001,Approved single-source procurement,${currentYear}-01-14T08:00:00Z,${currentYear}-01-14T09:00:00Z,Approved,${currentYear}-01-31`,
};

const fileDefinitions = [
    {
        key: "purchaseOrders",
        datasetName: "purchase_order",
        label: "Purchase orders",
        filename: "purchase_orders.csv",
        required: true,
        description: "Purchase IDs, vendors, amounts and departments.",
        headers: ["order_id", "vendor_id", "contract_id", "requester_id", "department", "order_date", "amount", "currency", "payment_status", "order_status"],
    },
    {
        key: "contracts",
        datasetName: "contract",
        label: "Contracts",
        filename: "contracts.csv",
        required: false,
        description: "Supporting contract information.",
        headers: ["contract_id", "vendor_id", "contract_name", "contract_start_date", "contract_end_date", "contract_value", "currency", "contract_status"],
    },
    {
        key: "vendors",
        datasetName: "vendor",
        label: "Vendors",
        filename: "vendors.csv",
        required: false,
        description: "Additional supplier information.",
        headers: ["vendor_id", "vendor_name", "country", "vendor_category", "is_active"],
    },
    {
        key: "quotations",
        datasetName: "quotation",
        label: "Quotations",
        filename: "quotations.csv",
        required: true,
        description: "Quotation records linked to purchase orders.",
        headers: ["quotation_id", "order_id", "vendor_id", "quotation_date", "quoted_amount", "currency", "quotation_status"],
    },
    {
        key: "approvals",
        datasetName: "approval",
        label: "Approval records",
        filename: "approvals.csv",
        required: true,
        description: "Approval decisions, approvers and timestamps.",
        headers: ["approval_id", "order_id", "approver_id", "approval_level", "approval_status", "assigned_at", "decision_at", "comments"],
    },
    {
        key: "procurementPolicies",
        datasetName: "procurement_policies",
        label: "Procurement policies",
        filename: "procurement_policies.csv",
        required: true,
        description: "Policy versions, thresholds and rule definitions.",
        headers: ["policy_id", "policy_version", "policy_name", "policy_type", "department", "min_amount", "max_amount", "required_quotation_count", "required_approval_level", "effective_from", "effective_to", "severity", "is_active"],
    },
    {
        key: "policyExceptions",
        datasetName: "policy_exceptions",
        label: "Policy exceptions",
        filename: "policy_exceptions.csv",
        required: false,
        description: "Approved exceptions linked to a purchase order and policy.",
        headers: ["exception_id", "order_id", "policy_id", "policy_version", "requested_by", "approved_by", "exception_reason", "requested_at", "approved_at", "exception_status", "valid_until"],
    },
];

const initialState = {
    step: "UPLOAD",
    files: {},
    errors: {},
    config: {
        startDate: `${currentYear}-01-01`,
        endDate: `${currentYear}-12-31`,
        useApplicablePolicyVersions: true,
        excludeApprovedExceptions: true,
        checkApprovalTiming: true,
    },
    scanId: null,
    results: [],
    summary: null,
    scanError: null,
};

function workflowReducer(state, action) {
    switch (action.type) {
        case "SET_FILE": {
            const errors = { ...state.errors };
            delete errors[action.key];
            return {
                ...state,
                files: { ...state.files, [action.key]: action.file },
                errors,
            };
        }
        case "REMOVE_FILE": {
            const files = { ...state.files };
            delete files[action.key];
            return { ...state, files };
        }
        case "SET_FILE_ERROR":
            return { ...state, errors: { ...state.errors, [action.key]: action.error } };
        case "SET_ERRORS":
            return { ...state, errors: action.errors };
        case "SET_CONFIG":
            return { ...state, config: { ...state.config, ...action.config } };
        case "GO_TO_CONFIG":
            return { ...state, step: "CONFIGURE", scanError: null };
        case "GO_BACK":
            return {
                ...state,
                step: "UPLOAD",
                files: {},
                errors: {},
                scanError: null,
            };
        case "START_SCAN":
            return { ...state, step: "PROCESSING", scanError: null };
        case "SCAN_SUCCESS":
            return {
                ...state,
                step: "RESULTS",
                results: action.result.results,
                scanId: action.result.scanId,
                summary: action.result.summary,
            };
        case "SCAN_FAILURE":
            return { ...state, step: "CONFIGURE", scanError: action.error };
        case "UPDATE_EXCEPTION":
            {
                const current = state.results.find((item) => item.id === action.id);
                const unresolvedDelta = current && current.status !== action.status
                    ? action.status === "Unresolved" ? 1 : -1
                    : 0;
            return {
                ...state,
                results: state.results.map((item) => item.id === action.id ? { ...item, status: action.status } : item),
                summary: state.summary
                    ? { ...state.summary, unresolvedExceptions: state.summary.unresolvedExceptions + unresolvedDelta }
                    : state.summary,
            };
            }
        case "RESET":
            return {
                ...initialState,
                config: state.config,
            };
        default:
            return state;
    }
}

function StepIndicator({ step }) {
    const current = step === "UPLOAD" ? 1 : step === "CONFIGURE" || step === "PROCESSING" ? 2 : 3;
    const steps = ["Upload data", "Configure scan", "Results"];

    return (
        <nav aria-label="Scan progress" className="mx-auto flex max-w-xl items-center justify-between">
            {steps.map((label, index) => {
                const number = index + 1;
                const complete = current > number;
                const active = current === number;

                return (
                    <div className="contents" key={label}>
                        <div className="flex min-w-16 flex-col items-center gap-2">
                            <span className={`flex h-9 w-9 items-center justify-center rounded-full border text-sm font-semibold ${complete
                                ? "border-primary bg-primary text-white"
                                : active
                                    ? "border-primary bg-primary-light text-primary dark:bg-primary/20 dark:text-primary-light"
                                    : "border-slate-300 text-slate-400 dark:border-slate-700"
                                }`}>
                                {complete ? <CheckCircle2 size={18} /> : number}
                            </span>
                            <span className={`text-center text-xs font-medium ${active ? "text-primary dark:text-primary-light" : "text-slate-500 dark:text-slate-400"}`}>
                                {label}
                            </span>
                        </div>
                        {index < steps.length - 1 && (
                            <span className={`mx-2 mb-5 h-px flex-1 ${current > number ? "bg-primary" : "bg-slate-200 dark:bg-slate-700"}`} />
                        )}
                    </div>
                );
            })}
        </nav>
    );
}

function ProcessingStep() {
    return (
        <section className="mx-auto max-w-xl py-10 sm:py-14" aria-live="polite">
            <div className="mb-8 text-center">
                <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-light text-primary dark:bg-primary/20 dark:text-primary-light">
                    <ScanSearch size={30} />
                </div>
                <h2 className="text-2xl font-semibold">Scanning procurement records</h2>
                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    Comparing transactions against the configured procurement policies.
                </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-5 flex items-center justify-between">
                    <span className="text-sm font-medium">Processing progress</span>
                    <LoaderCircle size={17} className="animate-spin text-primary dark:text-primary-light" />
                </div>
                <div className="mb-6 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800" role="status" aria-label="Scan in progress">
                    <div className="h-full w-2/3 animate-pulse rounded-full bg-primary" />
                </div>
                <p className="text-sm text-slate-500 dark:text-slate-400" role="status">
                    Waiting for compliance scan results…
                </p>
            </div>
        </section>
    );
}

export default function Challenge02() {
    const [state, dispatch] = useReducer(workflowReducer, initialState);
    const [uploading, setUploading] = useState(false);
    const [resetting, setResetting] = useState(false);
    const [uploadError, setUploadError] = useState("");
    const [resetError, setResetError] = useState("");

    const requiredFiles = useMemo(() => fileDefinitions.filter((item) => item.required), []);
    const uploadedRequired = requiredFiles.filter((item) => state.files[item.key]).length;
    const canContinue = uploadedRequired === requiredFiles.length;

    function loadDemoData() {
        fileDefinitions.forEach((definition) => {
            const file = new File([demoCSVData[definition.key]], definition.filename, {
                type: "text/csv",
                lastModified: Date.now(),
            });
            dispatch({ type: "SET_FILE", key: definition.key, file });
        });
    }

    function handleFile(key, file) {
        setUploadError("");
        if (!file.name.toLowerCase().endsWith(".csv")) {
            dispatch({ type: "SET_FILE_ERROR", key, error: "Unsupported format. Please upload a CSV file." });
            return;
        }
        if (file.size > 25 * 1024 * 1024) {
            dispatch({ type: "SET_FILE_ERROR", key, error: "File exceeds the 25 MB limit." });
            return;
        }
        if (file.size === 0) {
            dispatch({ type: "SET_FILE_ERROR", key, error: "This file is empty." });
            return;
        }
        dispatch({ type: "SET_FILE", key, file });
    }

    async function validateAllFiles() {
        if (uploading) return;
        const errors = {};

        for (const definition of fileDefinitions) {
            const file = state.files[definition.key];
            if (definition.required && !file) {
                errors[definition.key] = "This file is required.";
                continue;
            }
            if (!file) continue;

            try {
                const content = await file.slice(0, 1024 * 1024).text();
                const firstLine = content.split(/\r?\n/)[0];
                const headers = firstLine
                    .replace(/^\uFEFF/, "")
                    .split(",")
                    .map((header) => header.trim().replace(/^"|"$/g, "").toLowerCase());
                const missing = definition.headers.filter((header) => !headers.includes(header.toLowerCase()));
                if (missing.length) errors[definition.key] = `Missing columns: ${missing.join(", ")}`;
            } catch {
                errors[definition.key] = "Unable to read this CSV file.";
            }
        }

        dispatch({ type: "SET_ERRORS", errors });
        if (Object.keys(errors).length > 0) return;

        const formData = new FormData();
        fileDefinitions.forEach((definition) => {
            const file = state.files[definition.key];
            if (!file) return;
            formData.append("files", file, file.name);
            formData.append("datasetNames", definition.datasetName);
        });
        formData.append("challengeId", "MS_02");

        setUploading(true);
        setUploadError("");
        try {
            const upload = await uploadProcurementDatasets(formData);
            await waitForUploadProcessing(upload);
            dispatch({ type: "GO_TO_CONFIG" });
        } catch (error) {
            setUploadError(`Upload failed: ${error.message || "Unable to upload the selected datasets."}`);
        } finally {
            setUploading(false);
        }
    }

    async function startScan() {
        if (state.config.startDate > state.config.endDate) {
            dispatch({ type: "SCAN_FAILURE", error: "The start date must be before the end date." });
            return;
        }
        dispatch({ type: "START_SCAN" });
        try {
            const result = await runComplianceScan(state.config);
            if (!result
                || typeof result.scanId !== "string"
                || result.status !== "completed"
                || !result.summary
                || !Array.isArray(result.results)
                || !Number.isFinite(result.summary.transactionsScanned)
                || !Number.isFinite(result.summary.exceptionsDetected)
                || !Number.isFinite(result.summary.unresolvedExceptions)
                || !Number.isFinite(result.summary.detectedBeforePayment)
                || !result.summary.bySeverity
                || !result.summary.byPolicy
                || !["high", "medium", "low"].every((key) => Number.isFinite(result.summary.bySeverity[key]))
                || !["quotationRequirements", "mandatoryApproval", "spendingThreshold"].every((key) => Number.isFinite(result.summary.byPolicy[key]))
                || !result.results.every((item) => item
                    && typeof item.id === "string"
                    && typeof item.policy === "string"
                    && typeof item.department === "string"
                    && typeof item.vendor === "string"
                    && Number.isFinite(item.amount)
                    && typeof item.currency === "string"
                    && typeof item.severity === "string"
                    && typeof item.status === "string"
                    && typeof item.paymentStatus === "string"
                    && typeof item.policyVersion === "string"
                    && typeof item.explanation === "string")) {
                throw new Error("The compliance scan API returned an invalid response.");
            }
            dispatch({ type: "SCAN_SUCCESS", result });
        } catch (error) {
            dispatch({ type: "SCAN_FAILURE", error: error.message || "Unable to retrieve compliance scan results." });
        }
    }

    async function clearUploadsAndDispatch(actionType) {
        if (resetting) return;
        setResetting(true);
        setResetError("");
        try {
            await resetProcurementUploads("MS_02");
            dispatch({ type: actionType });
            setUploadError("");
        } catch (error) {
            setResetError(`Could not clear uploaded datasets: ${error.message || "Unable to reset the scan."}`);
        } finally {
            setResetting(false);
        }
    }

    function startNewScan() {
        return clearUploadsAndDispatch("RESET");
    }

    function backToUpload() {
        return clearUploadsAndDispatch("GO_BACK");
    }

    function exportCSV() {
        const headers = [
            "Purchase Order",
            "Policy",
            "Department",
            "Vendor",
            "Amount",
            "Currency",
            "Severity",
            "Status",
            "Payment Status",
            "Policy Version",
            "Explanation",
        ];
        const rows = state.results.map((item) => [
            item.id,
            item.policy,
            item.department,
            item.vendor,
            item.amount,
            item.currency,
            item.severity,
            item.status,
            item.paymentStatus,
            item.policyVersion,
            item.explanation,
        ]);
        const csv = [headers, ...rows]
            .map((row) => row.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
            .join("\n");
        const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
        const link = document.createElement("a");
        link.href = url;
        link.download = "compliance-report.csv";
        link.click();
        URL.revokeObjectURL(url);
    }

    return (
        <main className="mx-auto max-w-7xl space-y-7 p-5 sm:p-8">
            <header>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-primary dark:text-primary-light">
                    Challenge 02 · Procurement compliance
                </p>
                <h1 className="text-2xl font-black tracking-tight sm:text-3xl">
                    Procurement compliance scanner
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500 dark:text-slate-400">
                    Identify policy exceptions in procurement transactions before they become costly problems.
                </p>
            </header>

            <StepIndicator step={state.step} />

            <div key={state.step} className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                {state.step === "UPLOAD" && (
                    <ProcurementUploadStep
                        fileDefinitions={fileDefinitions}
                        files={state.files}
                        errors={state.errors}
                        uploadError={uploadError}
                        uploading={uploading}
                        uploadedRequired={uploadedRequired}
                        canContinue={canContinue}
                        onLoadDemo={loadDemoData}
                        onFileSelect={handleFile}
                        onRemoveFile={(key) => dispatch({ type: "REMOVE_FILE", key })}
                        onContinue={validateAllFiles}
                    />
                )}
                {state.step === "CONFIGURE" && (
                    <ProcurementConfigureStep
                        fileDefinitions={fileDefinitions}
                        files={state.files}
                        config={state.config}
                        scanError={state.scanError}
                        resetError={resetError}
                        resetting={resetting}
                        onConfigChange={(config) => dispatch({ type: "SET_CONFIG", config })}
                        onBack={backToUpload}
                        onStartScan={startScan}
                    />
                )}
                {state.step === "PROCESSING" && <ProcessingStep />}
                {state.step === "RESULTS" && (
                    <ProcurementReviewResultStep
                        results={state.results}
                        scanId={state.scanId}
                        summary={state.summary}
                        resetting={resetting}
                        resetError={resetError}
                        onExport={exportCSV}
                        onReset={startNewScan}
                        onUpdateException={(id, status) => dispatch({ type: "UPDATE_EXCEPTION", id, status })}
                    />
                )}
            </div>
        </main>
    );
}
