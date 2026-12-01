## Supported datasets

The service currently supports these challenge and dataset combinations:

| Challenge | Dataset | Required headers |
| --- | --- | --- |
| `MS_01` | `vendor` | `country`, `risk_tier`, `vendor_id`, `vendor_name`, `created_date`, `payment_terms`, `vendor_status` |
| `MS_01` | `contract` | `category`, `currency`, `owner_id`, `vendor_id`, `department`, `contract_id`, `vendor_name`, `contract_title`, `contract_value`, `contract_status`, `renewal_required`, `contract_end_date`, `contract_start_date` |
| `MS_01` | `purchase_order` | `po_id`, `status`, `po_date`, `category`, `currency`, `quantity`, `subtotal`, `tax_rate`, `unit_cost`, `vendor_id`, `department`, `tax_amount`, `approver_id`, `contract_id`, `cost_center`, `vendor_name`, `requester_id`, `total_amount`, `payment_terms`, `vendor_country`, `discount_amount`, `discount_percent`, `item_description`, `invoice_reference`, `expected_delivery_date` |

CSV headers are trimmed, converted to lowercase, and replaced by underscores
where whitespace appears before validation. For example, `Vendor Name` is
normalized to `vendor_name`. Headers must be unique after normalization.