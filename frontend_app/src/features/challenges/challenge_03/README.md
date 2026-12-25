# MS-03 - Procurement Budget Overrun Early Warning


## 1. Required CSV files

| CSV file | Purpose | Suggested rows |
| --- | --- | ---: |
| `departments.csv` | Department information | 10 |
| `department_budgets.csv` | Approved budgets and revisions | 100 |
| `purchase_orders.csv` | Procurement commitments | 1,000 |
| `invoices.csv` | Actual invoiced expenditure | 1,200 |
| `purchase_order_events.csv` | Cancellations and changes | 200 |

The row counts are recommendations for synthetic test data, not business requirements.

## 4. CSV structures

### 4.1 `departments.csv`

Contains the departments that manage purchasing budgets.

| Column | Data type | Example |
| --- | --- | --- |
| `department_id` | VARCHAR | DEP-001 |
| `department_name` | VARCHAR | IT |
| `department_code` | VARCHAR | IT |
| `cost_center` | VARCHAR | CC-1001 |
| `manager_id` | VARCHAR | EMP-001 |
| `is_active` | BOOLEAN | true |

### 4.2 `department_budgets.csv`

Contains approved budgets for each department and financial period.

| Column | Data type | Example |
| --- | --- | --- |
| `budget_id` | VARCHAR | BUD-0001 |
| `department_id` | VARCHAR | DEP-001 |
| `budget_period` | VARCHAR | 2026-Q1 |
| `period_start` | DATE | 2026-01-01 |
| `period_end` | DATE | 2026-03-31 |
| `approved_budget` | DECIMAL | 150000.00 |
| `currency` | CHAR(3) | EUR |
| `version` | INTEGER | 1 |
| `approved_at` | TIMESTAMP | 2025-12-15 10:00:00 |
| `status` | VARCHAR | APPROVED |

**Important:** Budget versions represent replacement amounts, not additional budgets.

For example, a revised IT budget can be `165000.00`, not `315000.00`. For historical calculations, use the latest approved version available at the reporting date.

### 4.3 `purchase_orders.csv`

This is the main procurement transaction file. It can reuse a previous challenge dataset with additional budget-related fields.

| Column | Data type | Example |
| --- | --- | --- |
| `purchase_order_id` | VARCHAR | PO-00001 |
| `department_id` | VARCHAR | DEP-001 |
| `vendor_id` | VARCHAR | VEN-001 |
| `order_date` | DATE | 2026-01-15 |
| `expected_delivery_date` | DATE | 2026-02-15 |
| `budget_period` | VARCHAR | 2026-Q1 |
| `order_amount` | DECIMAL | 25000.00 |
| `currency` | CHAR(3) | EUR |
| `status` | VARCHAR | APPROVED |
| `approved_at` | TIMESTAMP | 2026-01-16 09:00:00 |

Supported statuses:

- `DRAFT`
- `PENDING_APPROVAL`
- `APPROVED`
- `PARTIALLY_INVOICED`
- `FULLY_INVOICED`
- `CANCELLED`

Draft and pending-approval orders should not count as committed expenditure.

### 4.4 `invoices.csv`

Contains actual invoices received from suppliers.

| Column | Data type | Example |
| --- | --- | --- |
| `invoice_id` | VARCHAR | INV-00001 |
| `purchase_order_id` | VARCHAR | PO-00001 |
| `vendor_id` | VARCHAR | VEN-001 |
| `invoice_date` | DATE | 2026-02-01 |
| `invoice_amount` | DECIMAL | 10000.00 |
| `currency` | CHAR(3) | EUR |
| `payment_status` | VARCHAR | PAID |
| `payment_date` | DATE | 2026-02-15 |

Supported payment statuses:

- `UNPAID`
- `PARTIALLY_PAID`
- `PAID`
- `VOID`

For this MVP, actual expenditure means valid invoiced expenditure, whether paid or unpaid. A payment transactions table can be added later for cash-flow tracking. One purchase order can have multiple invoices.

### 4.5 `purchase_order_events.csv`

Tracks changes to existing purchase orders. This file is required to reconstruct historical commitments reliably.

| Column | Data type | Example |
| --- | --- | --- |
| `event_id` | VARCHAR | EVT-00001 |
| `purchase_order_id` | VARCHAR | PO-00001 |
| `event_type` | VARCHAR | AMOUNT_INCREASED |
| `previous_amount` | DECIMAL | 25000.00 |
| `new_amount` | DECIMAL | 30000.00 |
| `event_timestamp` | TIMESTAMP | 2026-02-05 14:30:00 |
| `reason` | TEXT | Additional equipment |

Supported event types:

- `AMOUNT_INCREASED`
- `AMOUNT_DECREASED`
- `CANCELLED`

Keep the original approved order amount in `purchase_orders.csv` and apply events chronologically. Do not overwrite historical amounts.