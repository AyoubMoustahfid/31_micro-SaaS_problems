-- Merged from B3__challenge_schema.sql
CREATE SCHEMA IF NOT EXISTS platform;
CREATE SCHEMA IF NOT EXISTS challenge_01;
CREATE SCHEMA IF NOT EXISTS challenge_02;
CREATE SCHEMA IF NOT EXISTS challenge_03;

CREATE TABLE platform.upload_batches (
    id UUID PRIMARY KEY,
    challenge_id VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL,
    total_files INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE platform.uploaded_files (
    id UUID PRIMARY KEY,
    upload_batch_id UUID NOT NULL
        REFERENCES platform.upload_batches(id) ON DELETE CASCADE,
    challenge_id VARCHAR(30) NOT NULL,
    scan_status VARCHAR(30) NOT NULL,
    processing_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    processing_started_at TIMESTAMPTZ,
    file_size BIGINT NOT NULL,
    file_extension VARCHAR(20) NOT NULL,
    original_name VARCHAR(255) NOT NULL,
    stored_name VARCHAR(255) NOT NULL,
    dataset_name VARCHAR(100) NOT NULL,
    storage_path TEXT NOT NULL
);

CREATE INDEX idx_upload_batch
    ON platform.uploaded_files(upload_batch_id);
CREATE INDEX idx_upload_challenge
    ON platform.uploaded_files(challenge_id);
CREATE INDEX idx_upload_batch_status
    ON platform.upload_batches(status);
CREATE INDEX idx_uploaded_file_job_state
    ON platform.uploaded_files(processing_status, processing_started_at);
CREATE INDEX idx_uploaded_file_batch_dataset_state
    ON platform.uploaded_files(
        upload_batch_id,
        dataset_name,
        processing_status
    );


-- =================================
-- CHALLENGE 01 CONFIGURATION
-- =================================
CREATE TABLE challenge_01.vendors (
    vendor_id VARCHAR(100) PRIMARY KEY,
    vendor_name VARCHAR(255) NOT NULL,
    country VARCHAR(100),
    risk_tier VARCHAR(50),
    created_date DATE,
    payment_terms VARCHAR(100),
    vendor_status VARCHAR(50),
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT uq_challenge_01_vendor_file_row
        UNIQUE (uploaded_file_id, row_number)
);

CREATE TABLE challenge_01.contracts (
    contract_id VARCHAR(100) PRIMARY KEY,
    category VARCHAR(100),
    currency CHAR(3) NOT NULL,
    owner_id VARCHAR(100),
    vendor_id VARCHAR(100)
        REFERENCES challenge_01.vendors(vendor_id),
    department VARCHAR(100),
    vendor_name VARCHAR(255),
    contract_title VARCHAR(255),
    contract_value NUMERIC(18, 2) NOT NULL,
    contract_status VARCHAR(50),
    renewal_required VARCHAR(10),
    contract_end_date DATE,
    contract_start_date DATE,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT uq_challenge_01_contract_file_row
        UNIQUE (uploaded_file_id, row_number)
);

CREATE TABLE challenge_01.purchase_orders (
    po_id VARCHAR(100) PRIMARY KEY,
    status VARCHAR(50),
    po_date DATE NOT NULL,
    category VARCHAR(100),
    currency CHAR(3) NOT NULL,
    quantity NUMERIC(18, 4),
    subtotal NUMERIC(18, 2),
    tax_rate NUMERIC(8, 4),
    unit_cost NUMERIC(18, 2),
    vendor_id VARCHAR(100)
        REFERENCES challenge_01.vendors(vendor_id),
    department VARCHAR(100),
    tax_amount NUMERIC(18, 2),
    approver_id VARCHAR(100),
    contract_id VARCHAR(100)
        REFERENCES challenge_01.contracts(contract_id),
    cost_center VARCHAR(100),
    vendor_name VARCHAR(255),
    requester_id VARCHAR(100),
    total_amount NUMERIC(18, 2) NOT NULL,
    payment_terms VARCHAR(100),
    vendor_country VARCHAR(100),
    discount_amount NUMERIC(18, 2),
    discount_percent NUMERIC(8, 4),
    item_description TEXT,
    invoice_reference VARCHAR(100),
    expected_delivery_date DATE,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT uq_challenge_01_purchase_order_file_row
        UNIQUE (uploaded_file_id, row_number)
);


-- =================================
-- CHALLENGE 02: CONFIGURATION
-- =================================
CREATE TABLE challenge_02.vendors (
    vendor_id VARCHAR(100) PRIMARY KEY,
    vendor_name VARCHAR(255) NOT NULL,
    country VARCHAR(100),
    vendor_category VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT uq_challenge_02_vendor_file_row
        UNIQUE (uploaded_file_id, row_number)
);

CREATE TABLE challenge_02.contracts (
    contract_id VARCHAR(100) PRIMARY KEY,
    vendor_id VARCHAR(100)
        REFERENCES challenge_02.vendors(vendor_id) ON DELETE CASCADE,
    contract_name VARCHAR(255),
    contract_start_date DATE,
    contract_end_date DATE,
    contract_value NUMERIC(18, 2) NOT NULL,
    currency CHAR(3) NOT NULL,
    contract_status VARCHAR(50),
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT uq_challenge_02_contract_file_row
        UNIQUE (uploaded_file_id, row_number)
);

CREATE TABLE challenge_02.purchase_orders (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id VARCHAR(100) NOT NULL UNIQUE,
    vendor_id VARCHAR(100)
        REFERENCES challenge_02.vendors(vendor_id) ON DELETE CASCADE,
    contract_id VARCHAR(100)
        REFERENCES challenge_02.contracts(contract_id) ON DELETE CASCADE,
    requester_id VARCHAR(100),
    department VARCHAR(255),
    order_date DATE,
    amount NUMERIC(18, 2),
    currency CHAR(3) NOT NULL,
    payment_status VARCHAR(30) NOT NULL,
    order_status VARCHAR(30) NOT NULL,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT uq_challenge_02_purchase_order_file_row
        UNIQUE (uploaded_file_id, row_number)
);

CREATE TABLE challenge_02.quotations (
    quotation_id VARCHAR(100) PRIMARY KEY,
    order_id VARCHAR(100) NOT NULL
        REFERENCES challenge_02.purchase_orders(order_id) ON DELETE CASCADE,
    vendor_id VARCHAR(100) NOT NULL
        REFERENCES challenge_02.vendors(vendor_id),
    quotation_date DATE NOT NULL,
    quoted_amount NUMERIC(18, 2) NOT NULL,
    currency CHAR(3) NOT NULL,
    quotation_status VARCHAR(30) NOT NULL,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT ck_challenge_02_quotation_amount
        CHECK (quoted_amount >= 0),
    CONSTRAINT ck_challenge_02_quotation_status
        CHECK (quotation_status IN ('Received', 'Selected', 'Rejected', 'Withdrawn'))
);

CREATE INDEX idx_challenge_02_quotations_order
    ON challenge_02.quotations(order_id);
CREATE INDEX idx_challenge_02_quotations_vendor
    ON challenge_02.quotations(vendor_id);

CREATE TABLE challenge_02.approvals (
    approval_id VARCHAR(100) PRIMARY KEY,
    order_id VARCHAR(100) NOT NULL
        REFERENCES challenge_02.purchase_orders(order_id) ON DELETE CASCADE,
    approver_id VARCHAR(100) NOT NULL,
    approval_level INTEGER NOT NULL,
    approval_status VARCHAR(30) NOT NULL,
    assigned_at TIMESTAMPTZ NOT NULL,
    decision_at TIMESTAMPTZ,
    comments TEXT,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT ck_challenge_02_approval_level
        CHECK (approval_level > 0),
    CONSTRAINT ck_challenge_02_approval_status
        CHECK (approval_status IN ('Pending', 'Approved', 'Rejected')),
    CONSTRAINT ck_challenge_02_approval_decision_time
        CHECK (decision_at IS NULL OR decision_at >= assigned_at),
    CONSTRAINT ck_challenge_02_approval_decision_status
        CHECK (
            (approval_status = 'Pending' AND decision_at IS NULL)
            OR (
                approval_status IN ('Approved', 'Rejected')
                AND decision_at IS NOT NULL
            )
        )
);

CREATE INDEX idx_challenge_02_approvals_order_level
    ON challenge_02.approvals(order_id, approval_level);

CREATE TABLE challenge_02.procurement_policies (
    policy_id VARCHAR(100) NOT NULL,
    policy_version VARCHAR(30) NOT NULL,
    policy_name VARCHAR(255) NOT NULL,
    policy_type VARCHAR(50) NOT NULL,
    department VARCHAR(255) NOT NULL DEFAULT 'ALL',
    min_amount NUMERIC(18, 2) NOT NULL DEFAULT 0,
    max_amount NUMERIC(18, 2),
    required_quotation_count INTEGER,
    required_approval_level INTEGER,
    effective_from DATE NOT NULL,
    effective_to DATE,
    severity VARCHAR(20) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    PRIMARY KEY (policy_id, policy_version),
    CONSTRAINT ck_challenge_02_policy_type
        CHECK (
            policy_type IN (
                'QUOTATION_REQUIRED',
                'APPROVAL_REQUIRED',
                'APPROVAL_BEFORE_ORDER',
                'DEPARTMENT_SPENDING_LIMIT'
            )
        ),
    CONSTRAINT ck_challenge_02_policy_amount_range
        CHECK (min_amount >= 0 AND (max_amount IS NULL OR max_amount >= min_amount)),
    CONSTRAINT ck_challenge_02_policy_quotation_count
        CHECK (required_quotation_count IS NULL OR required_quotation_count >= 0),
    CONSTRAINT ck_challenge_02_policy_approval_level
        CHECK (required_approval_level IS NULL OR required_approval_level > 0),
    CONSTRAINT ck_challenge_02_policy_required_value
        CHECK (
            (
                policy_type = 'QUOTATION_REQUIRED'
                AND required_quotation_count IS NOT NULL
            )
            OR (
                policy_type IN ('APPROVAL_REQUIRED', 'APPROVAL_BEFORE_ORDER')
                AND required_approval_level IS NOT NULL
            )
            OR (
                policy_type = 'DEPARTMENT_SPENDING_LIMIT'
                AND max_amount IS NOT NULL
            )
        ),
    CONSTRAINT ck_challenge_02_policy_effective_period
        CHECK (effective_to IS NULL OR effective_to >= effective_from),
    CONSTRAINT ck_challenge_02_policy_severity
        CHECK (severity IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL'))
);

CREATE INDEX idx_challenge_02_policies_lookup
    ON challenge_02.procurement_policies(
        policy_type,
        department,
        is_active,
        effective_from,
        effective_to
    );

CREATE TABLE challenge_02.policy_exceptions (
    exception_id VARCHAR(100) PRIMARY KEY,
    order_id VARCHAR(100) NOT NULL
        REFERENCES challenge_02.purchase_orders(order_id) ON DELETE CASCADE,
    policy_id VARCHAR(100) NOT NULL,
    policy_version VARCHAR(30) NOT NULL,
    requested_by VARCHAR(100) NOT NULL,
    approved_by VARCHAR(100),
    exception_reason TEXT NOT NULL,
    requested_at TIMESTAMPTZ NOT NULL,
    approved_at TIMESTAMPTZ,
    exception_status VARCHAR(30) NOT NULL,
    valid_until DATE,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT fk_challenge_02_exception_policy
        FOREIGN KEY (policy_id, policy_version)
        REFERENCES challenge_02.procurement_policies(policy_id, policy_version),
    CONSTRAINT ck_challenge_02_exception_status
        CHECK (exception_status IN ('Pending', 'Approved', 'Rejected', 'Expired')),
    CONSTRAINT ck_challenge_02_exception_approval_time
        CHECK (approved_at IS NULL OR approved_at >= requested_at),
    CONSTRAINT ck_challenge_02_exception_approved_fields
        CHECK (
            exception_status <> 'Approved'
            OR (approved_by IS NOT NULL AND approved_at IS NOT NULL)
        )
);

CREATE INDEX idx_challenge_02_exceptions_order
    ON challenge_02.policy_exceptions(order_id);
CREATE INDEX idx_challenge_02_exceptions_policy
    ON challenge_02.policy_exceptions(policy_id, policy_version);

-- Merged from B4__challenge_schema_compatibility.sql
ALTER TABLE challenge_02.approvals
    ADD COLUMN IF NOT EXISTS approver_id VARCHAR(100);

UPDATE challenge_02.approvals
SET approver_id = 'UNKNOWN'
WHERE approver_id IS NULL;

ALTER TABLE challenge_02.approvals
    ALTER COLUMN approver_id SET NOT NULL;

ALTER TABLE challenge_02.procurement_policies
    DROP CONSTRAINT IF EXISTS ck_challenge_02_policy_type;

ALTER TABLE challenge_02.procurement_policies
    ADD CONSTRAINT ck_challenge_02_policy_type
    CHECK (
        policy_type IN (
            'QUOTATION_REQUIRED',
            'APPROVAL_REQUIRED',
            'APPROVAL_BEFORE_ORDER',
            'DEPARTMENT_SPENDING_LIMIT'
        )
    );

-- Merged from B5__department_spending_policy_constraint.sql
ALTER TABLE challenge_02.procurement_policies
    DROP CONSTRAINT IF EXISTS ck_challenge_02_policy_required_value;

ALTER TABLE challenge_02.procurement_policies
    ADD CONSTRAINT ck_challenge_02_policy_required_value
    CHECK (
        (
            policy_type = 'QUOTATION_REQUIRED'
            AND required_quotation_count IS NOT NULL
        )
        OR (
            policy_type IN ('APPROVAL_REQUIRED', 'APPROVAL_BEFORE_ORDER')
            AND required_approval_level IS NOT NULL
        )
        OR (
            policy_type = 'DEPARTMENT_SPENDING_LIMIT'
            AND max_amount IS NOT NULL
        )
    );

-- Merged from B6__challenge_02_contract_name.sql
ALTER TABLE challenge_02.contracts
    ADD COLUMN IF NOT EXISTS contract_name VARCHAR(255);

-- Merged from B7__allow_unbounded_department_spending_policy.sql
ALTER TABLE challenge_02.procurement_policies
    DROP CONSTRAINT IF EXISTS ck_challenge_02_policy_required_value;

ALTER TABLE challenge_02.procurement_policies
    ADD CONSTRAINT ck_challenge_02_policy_required_value
    CHECK (
        (
            policy_type = 'QUOTATION_REQUIRED'
            AND required_quotation_count IS NOT NULL
        )
        OR (
            policy_type IN ('APPROVAL_REQUIRED', 'APPROVAL_BEFORE_ORDER')
            AND required_approval_level IS NOT NULL
        )
        OR policy_type = 'DEPARTMENT_SPENDING_LIMIT'
    );


-- =================================
-- CHALLENGE 03: CONFIGURATION
-- =================================

CREATE TABLE challenge_03.departments (
    department_id VARCHAR(100) PRIMARY KEY,
    department_name VARCHAR(255) NOT NULL,
    department_code VARCHAR(50) NOT NULL UNIQUE,
    cost_center VARCHAR(100),
    manager_id VARCHAR(100),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL
);

CREATE TABLE challenge_03.department_budgets (
    budget_id VARCHAR(100) PRIMARY KEY,
    department_id VARCHAR(100) NOT NULL
        REFERENCES challenge_03.departments(department_id),
    budget_period VARCHAR(30) NOT NULL,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    approved_budget NUMERIC(19, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    version INTEGER NOT NULL,
    approved_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(30) NOT NULL,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    UNIQUE (department_id, budget_period, version)
);

CREATE TABLE challenge_03.purchase_orders (
    purchase_order_id VARCHAR(100) PRIMARY KEY,
    department_id VARCHAR(100) NOT NULL
        REFERENCES challenge_03.departments(department_id),
    vendor_id VARCHAR(100),
    order_date DATE NOT NULL,
    expected_delivery_date DATE,
    budget_period VARCHAR(30) NOT NULL,
    order_amount NUMERIC(19, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    status VARCHAR(30) NOT NULL,
    approved_at TIMESTAMPTZ,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT ck_challenge_03_po_status CHECK (
        status IN (
            'DRAFT', 'PENDING_APPROVAL', 'APPROVED',
            'PARTIALLY_INVOICED', 'FULLY_INVOICED', 'CANCELLED'
        )
    )
);

CREATE TABLE challenge_03.invoices (
    invoice_id VARCHAR(100) PRIMARY KEY,
    purchase_order_id VARCHAR(100) NOT NULL
        REFERENCES challenge_03.purchase_orders(purchase_order_id),
    vendor_id VARCHAR(100),
    invoice_date DATE NOT NULL,
    invoice_amount NUMERIC(19, 2) NOT NULL,
    currency VARCHAR(10) NOT NULL,
    payment_status VARCHAR(30) NOT NULL,
    payment_date DATE,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT ck_challenge_03_invoice_payment_status CHECK (
        payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'VOID')
    )
);

CREATE TABLE challenge_03.purchase_order_events (
    event_id VARCHAR(100) PRIMARY KEY,
    purchase_order_id VARCHAR(100) NOT NULL
        REFERENCES challenge_03.purchase_orders(purchase_order_id),
    event_type VARCHAR(30) NOT NULL,
    previous_amount NUMERIC(19, 2),
    new_amount NUMERIC(19, 2),
    event_timestamp TIMESTAMPTZ NOT NULL,
    reason TEXT,
    uploaded_file_id UUID NOT NULL
        REFERENCES platform.uploaded_files(id) ON DELETE CASCADE,
    row_number BIGINT NOT NULL,
    CONSTRAINT ck_challenge_03_po_event_type CHECK (
        event_type IN ('AMOUNT_INCREASED', 'AMOUNT_DECREASED', 'CANCELLED')
    )
);

CREATE INDEX idx_challenge_03_budgets_lookup
    ON challenge_03.department_budgets(department_id, budget_period, approved_at, version);
CREATE INDEX idx_challenge_03_orders_lookup
    ON challenge_03.purchase_orders(department_id, budget_period, order_date);
CREATE INDEX idx_challenge_03_invoices_order
    ON challenge_03.invoices(purchase_order_id, invoice_date);
CREATE INDEX idx_challenge_03_events_order
    ON challenge_03.purchase_order_events(purchase_order_id, event_timestamp);
