


# 1. Required CSV files

| CSV File                 | Purpose                                         | Priority       |
| :----------------------- | :---------------------------------------------: | -------------: |
| purchase_orders.csv      | Purchase transactions and spending              | **Required**   |
| vendors.csv              | Supplier information                            | **Supporting** |
| contracts.csv            | Contract references and values                  | **Supporting** |
| quotations.csv           | Number of quotations received for each purchase | **Required**   |
| approvals.csv            | Approval decisions, timestamps and approvers    | **Required**   |
| procurement_policies.csv | Configurable rules and policy versions          | **Required**   |


I would also add a seventh file later for approved exceptions. For the first implementation, it is important to model exceptions explicitly rather than treating every deviation as a violation.


# 2. Recommended columns for each file

These are proposed schemas for your synthetic dataset. Use consistent IDs across all files.

## A. `purchase_orders.csv`
One row per purchase order.

| Column           | Description                          |
|------------------|--------------------------------------|
| `order_id`       | Unique purchase order ID             |
| `vendor_id`      | Supplier reference                   |
| `contract_id`    | Related contract, if applicable      |
| `requester_id`   | Employee who requested the purchase  |
| `department`     | Purchasing department                |
| `order_date`     | Date and time the order was created  |
| `amount`         | Purchase amount                      |
| `currency`       | Currency code, e.g. EUR              |
| `payment_status` | Pending, Paid, Cancelled             |
| `order_status`   | Draft, Submitted, Approved, Rejected |

## B. `vendors.csv`
One row per supplier.

| Column            | Description                    |
|-------------------|--------------------------------|
| `vendor_id`       | Unique supplier ID             |
| `vendor_name`     | Supplier name                  |
| `country`         | Supplier country               |
| `vendor_category` | IT, Equipment, Services, etc.  |
| `is_active`       | Whether the supplier is active |


## C. `contracts.csv`
One row per contract.

| Column | Description |
|--------|-------------|
| `contract_id` | Unique contract ID |
| `vendor_id` | Supplier reference |
| `contract_name` | Contract description |
| `contract_start_date` | Start date |
| `contract_end_date` | End date |
| `contract_value` | Total contract value |
| `currency` | Contract currency |
| `contract_status` | Active, Expired, Terminated |

## D. `quotations.csv`
One row per quotation received. Do not store only a quotation count in the purchase-order record: individual quotation records give you evidence to audit.

| Column | Description |
|--------|-------------|
| `quotation_id` | Unique quotation ID |
| `order_id` | Related purchase order |
| `vendor_id` | Supplier that submitted the quotation |
| `quotation_date` | Date quotation was received |
| `quoted_amount` | Amount quoted |
| `currency` | Quotation currency |
| `quotation_status` | Received, Selected, Rejected, Withdrawn |

## E. `approvals.csv`
One row per approval action. This lets you represent multi-step approval workflows and rejected or pending decisions.

| Column | Description |
|--------|-------------|
| `approval_id` | Unique approval action ID |
| `order_id` | Related purchase order |
| `approver_id` | Employee who made the decision |
| `approval_level` | Approval stage |
| `approval_status` | Pending, Approved, Rejected |
| `assigned_at` | When approval was requested |
| `decision_at` | When the approver decided |
| `comments` | Reason or explanation |

## F. `procurement_policies.csv`
One row per policy version. This is particularly important: don't overwrite old policy versions. You need to know which rule applied when a purchase was created.

| Column                     | Description                              |
|----------------------------|------------------------------------------|
| `policy_id`                | Stable policy identifier                 |
| `policy_version`           | Version number                           |
| `policy_name`              | Human-readable policy name               |
| `policy_type`              | QUOTATION_REQUIRED, APPROVAL_REQUIRED    |
| `department`               | Applicable department, or ALL            |
| `min_amount`               | Lower spending boundary                  |
| `max_amount`               | Upper spending boundary, if applicable   |
| `required_quotation_count` | Minimum number of quotations             |
| `required_approval_level`  | Required approval level                  |
| `effective_from`           | Date policy becomes active               |
| `effective_to`             | Date policy stops being active           |
| `severity`                 | LOW, MEDIUM, HIGH, CRITICAL              |
| `is_active`                | Whether this version is currently active |

## G. `policy_exceptions.csv`
Strongly recommended
Your challenge explicitly says that the system must account for approved exceptions. Without this file, the scanner could flag legitimate purchases that were authorized to deviate from a policy.

| Column             | Description                          |
|--------------------|--------------------------------------|
| `exception_id`     | Unique exception ID                  |
| `order_id`         | Related purchase order               |
| `policy_id`        | Policy being waived                  |
| `policy_version`   | Policy version                       |
| `requested_by`     | Employee requesting the exception    |
| `approved_by`      | Authorized approver                  |
| `exception_reason` | Reason for the exception             |
| `requested_at`     | Request timestamp                    |
| `approved_at`      | Approval timestamp                   |
| `exception_status` | Pending, Approved, Rejected, Expired |
| `valid_until`      | Expiration date                      |