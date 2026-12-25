# MS-03 - Procurement Budget Overrun Early Warning

## 1. Overview

### Problem

Departments may commit to purchases faster than their budgets can support. Traditional reports can show the overrun only after invoices arrive or financial periods close.

### Target customer

SMEs and multi-department organizations managing monthly or quarterly purchasing budgets.

### Users

- Budget owners
- Procurement analysts
- Finance directors

### Proposed micro-SaaS

Combine approved budgets, purchase orders, and actual spending to show committed expenditure and forecast potential overruns.

## 2. API

### Risk analysis

**Endpoint**

```text
POST http://localhost:8080/api/v1/budgets/risks
```

**Request**

```json
{
  "period": "2026-Q1",
  "reportingDate": "2026-03-01",
  "departments": "ALL",
  "warningThreshold": 80,
  "criticalThreshold": 100
}
```

**Response**

```json
{
  "analysisId": "BR-20260301-001",
  "status": "completed",
  "config": {
    "period": "2026-Q1",
    "reportingDate": "2026-03-01",
    "departments": "ALL",
    "warningThreshold": 80,
    "criticalThreshold": 100
  },
  "summary": {
    "approvedBudget": 650000,
    "actualExpenditure": 390000,
    "outstandingCommitments": 230000,
    "remainingBudget": 30000,
    "totalProjectedOverrun": 25000,
    "criticalDepartmentCount": 2
  },
  "results": [
    {
      "id": "DEP-001",
      "name": "IT",
      "budget": 165000,
      "actual": 95000,
      "committed": 85000,
      "exposure": 180000,
      "remaining": -15000,
      "overrun": 15000,
      "percentage": 109.09,
      "risk": "CRITICAL",
      "orders": [
        {
          "id": "PO-00001",
          "amount": 20000
        },
        {
          "id": "PO-00002",
          "amount": 7000
        },
        {
          "id": "PO-00014",
          "amount": 18000
        }
      ]
    }
  ]
}
```

## 3. Required CSV files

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

## 5. Budget risk calculations

### Example

| Metric | Amount |
| --- | ---: |
| Approved budget | EUR 150,000 |
| Total approved purchase orders | EUR 135,000 |
| Actual invoiced expenditure | EUR 90,000 |
| Outstanding commitments | EUR 45,000 |
| Remaining uncommitted budget | EUR 15,000 |

### Formulas

**Actual expenditure**

```text
SUM(valid invoice amounts)
```

**Outstanding commitments**

```text
Adjusted PO amount - invoiced amount
```

Calculate this per purchase order with a minimum of zero, and then sum the results.

**Total budget exposure**

```text
Actual expenditure + outstanding commitments
```

**Remaining budget**

```text
Approved budget - total budget exposure
```

**Budget exposure percentage**

```text
(Total budget exposure / approved budget) * 100
```

### Double-counting mistake

Do not calculate:

```text
Purchase orders + invoices
```

That double-counts the invoiced portion of purchase orders.

For example, for a EUR 20,000 purchase order with a EUR 12,000 invoice:

- Actual expenditure: EUR 12,000
- Outstanding commitment: EUR 8,000
- Total exposure: EUR 20,000

The total is not EUR 32,000.

## 6. Risk thresholds

- **Warning:** exposure percentage reaches or exceeds the warning threshold.
- **Critical:** exposure percentage reaches or exceeds the critical threshold.
- The threshold values are supplied per analysis request.

## 7. Spring Boot processing workflow

1. Upload CSV files.
2. Run ClamAV security scanning.
3. Validate CSV schemas.
4. Validate foreign keys and business rules.
5. Store normalized PostgreSQL records.
6. Calculate department budget exposure.
7. Run the scheduled forecasting job.
8. Generate budget-risk warnings.
9. Return risk data through `POST /api/v1/budgets/risks`.
