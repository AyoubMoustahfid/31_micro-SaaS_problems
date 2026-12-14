package com.example.microSaas.upload.registry;

import java.util.List;
import java.util.Locale;
import java.util.Map;

import org.springframework.stereotype.Component;

@Component 
public class DatasetRegistry {

    public record DatasetDefinition(
        String datasetType,
        String schemaName,
        String tableName,
        List<String> requiredHeaders
    ) {}

    private static DatasetDefinition dataset(
        String type,
        String schema,
        String table,
        String... headers
    ) {
        return new DatasetDefinition(type, schema, table, List.of(headers));
    }

    private final Map<String, Map<String, DatasetDefinition>> registry = 
        Map.of(
            "MS_01", Map.of(
                "contract", dataset(
                    "contract", "challenge_01", "contracts",
                    "category", "currency", "owner_id", "vendor_id",
                    "department", "contract_id", "vendor_name",
                    "contract_title", "contract_value", "contract_status",
                    "renewal_required", "contract_end_date",
                    "contract_start_date"
                ),
                "vendor", dataset(
                    "vendor", "challenge_01", "vendors",
                    "country", "risk_tier", "vendor_id", "vendor_name",
                    "created_date", "payment_terms", "vendor_status"
                ),
                "purchase_order", dataset(
                    "purchase_order", "challenge_01", "purchase_orders",
                    "po_id", "status", "po_date", "category", "currency",
                    "quantity", "subtotal", "tax_rate", "unit_cost",
                    "vendor_id", "department", "tax_amount", "approver_id",
                    "contract_id", "cost_center", "vendor_name", "requester_id",
                    "total_amount", "payment_terms", "vendor_country",
                    "discount_amount", "discount_percent", "item_description",
                    "invoice_reference", "expected_delivery_date"
                )
            ),
            "MS_02", Map.of(
                "vendor", dataset(
                    "vendor", "challenge_02", "vendors",
                    "vendor_id", "vendor_name", "country", "vendor_category",
                    "is_active"
                ),
                "contract", dataset(
                    "contract", "challenge_02", "contracts",
                    "contract_id", "vendor_id", "contract_name",
                    "contract_start_date", "contract_end_date",
                    "contract_value", "currency", "contract_status"
                ),
                "purchase_order", dataset(
                    "purchase_order", "challenge_02", "purchase_orders",
                    "order_id", "vendor_id", "contract_id", "requester_id",
                    "department", "order_date", "amount", "currency",
                    "payment_status", "order_status"
                ),
                "quotation", dataset(
                    "quotation",
                    "challenge_02",
                    "quotations",
                    "quotation_id",
                    "order_id",
                    "vendor_id",
                    "quotation_date",
                    "quoted_amount",
                    "currency",
                    "quotation_status"
                ),
                "approval", dataset(
                    "approval",
                    "challenge_02",
                    "approvals",
                    "approval_id",
                    "order_id",
                    "approver_id",
                    "approval_level",
                    "approval_status",
                    "assigned_at",
                    "decision_at",
                    "comments"
                ),
                "procurement_policies", dataset(
                    "procurement_policies",
                    "challenge_02",
                    "procurement_policies",
                    "policy_id",
                    "policy_version",
                    "policy_name",
                    "policy_type",
                    "department",
                    "min_amount",
                    "max_amount",
                    "required_quotation_count",
                    "required_approval_level",
                    "effective_from",
                    "effective_to",
                    "severity",
                    "is_active"
                ),
                "policy_exceptions", dataset(
                    "policy_exceptions",
                    "challenge_02",
                    "policy_exceptions",
                    "exception_id",
                    "order_id",
                    "policy_id",
                    "policy_version",
                    "requested_by",
                    "approved_by",
                    "exception_reason",
                    "requested_at",
                    "approved_at",
                    "exception_status",
                    "valid_until"
                )
            )
        );

        public DatasetDefinition getDataset(
            String challengeId,
            String datasetName
        ) {
            var challenge = registry.get(challengeId);

            if(challenge == null) {
                throw new IllegalArgumentException(
                    "Unknown challenge: " + challengeId
                );
            }

            var dataset = challenge.get(datasetName);

            if(dataset == null) {
                throw new IllegalArgumentException(
                    "Dataset is not registered: " + datasetName
                );
            }

            return dataset;
        }

        public boolean supportsChallenge(String challengeId) {
            return registry.containsKey(challengeId);
        }

        public static String normalizeHeader(String header) {
            return header.trim()
                .toLowerCase(Locale.ROOT)
                .replaceAll("\\s+", "_");
        }
}
