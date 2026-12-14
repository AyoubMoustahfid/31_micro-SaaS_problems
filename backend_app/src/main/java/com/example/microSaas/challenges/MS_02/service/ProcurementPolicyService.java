package com.example.microSaas.challenges.MS_02.service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import com.example.microSaas.challenges.MS_02.request.ProcurementPolicyScanRequest;
import com.example.microSaas.challenges.MS_02.response.ProcurementPolicyResponse;
import com.example.microSaas.challenges.MS_02.response.ProcurementPolicyResponse.PolicySummaryResponse;
import com.example.microSaas.challenges.MS_02.response.ProcurementPolicyResponse.ResultResponse;
import com.example.microSaas.challenges.MS_02.response.ProcurementPolicyResponse.SeveritySummaryResponse;
import com.example.microSaas.challenges.MS_02.response.ProcurementPolicyResponse.SummaryResponse;
import com.example.microSaas.platform.exception.ApiException;

@Service
public class ProcurementPolicyService {

    private static final String CHALLENGE_ID = "MS_02";
    private static final DateTimeFormatter SCAN_DATE_FORMAT =
        DateTimeFormatter.BASIC_ISO_DATE;
    private static final String PURCHASE_ORDER_QUERY = """
        SELECT po.order_id,
               po.department,
               po.vendor_id,
               COALESCE(NULLIF(BTRIM(v.vendor_name), ''), po.vendor_id) AS vendor_name,
               po.amount,
               po.currency,
               po.payment_status,
               po.order_date
        FROM challenge_02.purchase_orders po
        JOIN platform.uploaded_files uf
          ON uf.id = po.uploaded_file_id
         AND uf.challenge_id = ?
         AND uf.dataset_name = 'purchase_order'
        LEFT JOIN challenge_02.vendors v
          ON v.vendor_id = po.vendor_id
        WHERE po.order_date BETWEEN ? AND ?
        ORDER BY po.order_date, po.order_id
        """;
    private static final String HAS_CHALLENGE_DATA_QUERY = """
        SELECT EXISTS (
            SELECT 1 FROM challenge_02.vendors
            UNION ALL
            SELECT 1 FROM challenge_02.contracts
            UNION ALL
            SELECT 1 FROM challenge_02.purchase_orders
            UNION ALL
            SELECT 1 FROM challenge_02.quotations
            UNION ALL
            SELECT 1 FROM challenge_02.approvals
            UNION ALL
            SELECT 1 FROM challenge_02.procurement_policies
            UNION ALL
            SELECT 1 FROM challenge_02.policy_exceptions
        )
        """;
    private static final String POLICY_QUERY = """
        SELECT p.policy_id,
               p.policy_version,
               p.policy_name,
               p.policy_type,
               p.department,
               p.min_amount,
               p.max_amount,
               p.required_quotation_count,
               p.required_approval_level,
               p.effective_from,
               p.effective_to,
               p.severity,
               p.is_active
        FROM challenge_02.procurement_policies p
        JOIN platform.uploaded_files uf
          ON uf.id = p.uploaded_file_id
         AND uf.challenge_id = ?
         AND uf.dataset_name = 'procurement_policies'
        ORDER BY p.policy_id, p.effective_from DESC
        """;
    private static final String QUOTATION_COUNT_QUERY = """
        SELECT q.order_id, COUNT(*) AS received_count
        FROM challenge_02.quotations q
        JOIN platform.uploaded_files uf
          ON uf.id = q.uploaded_file_id
         AND uf.challenge_id = ?
         AND uf.dataset_name = 'quotation'
        WHERE LOWER(q.quotation_status) IN ('received', 'selected')
        GROUP BY q.order_id
        """;
    private static final String APPROVAL_QUERY = """
        SELECT a.order_id,
               a.approval_level,
               a.approval_status,
               a.decision_at
        FROM challenge_02.approvals a
        JOIN platform.uploaded_files uf
          ON uf.id = a.uploaded_file_id
         AND uf.challenge_id = ?
         AND uf.dataset_name = 'approval'
        ORDER BY a.order_id, a.approval_level DESC
        """;
    private static final String EXCEPTION_QUERY = """
        SELECT e.order_id,
               e.policy_id,
               e.policy_version,
               e.exception_status,
               e.approved_at,
               e.valid_until
        FROM challenge_02.policy_exceptions e
        JOIN platform.uploaded_files uf
          ON uf.id = e.uploaded_file_id
         AND uf.challenge_id = ?
         AND uf.dataset_name = 'policy_exceptions'
        """;

    private final JdbcTemplate jdbcTemplate;

    public ProcurementPolicyService(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    public ProcurementPolicyResponse configureAndScan(
        ProcurementPolicyScanRequest request
    ) {
        validateRequest(request);
        ensureChallengeDataExists();
        List<PurchaseOrder> orders = jdbcTemplate.query(
            PURCHASE_ORDER_QUERY,
            PURCHASE_ORDER_MAPPER,
            CHALLENGE_ID,
            request.startDate(),
            request.endDate()
        );
        List<Policy> policies = jdbcTemplate.query(
            POLICY_QUERY,
            POLICY_MAPPER,
            CHALLENGE_ID
        );
        Map<String, Integer> quotationCounts = loadQuotationCounts();
        Map<String, List<Approval>> approvals = loadApprovals();
        List<ApprovedException> approvedExceptions = loadExceptions();

        List<ResultResponse> results = new ArrayList<>();
        for (PurchaseOrder order : orders) {
            if (order.amount() == null) {
                continue;
            }
            for (Policy policy : selectPolicies(order, policies, request)) {
                int receivedQuotations = quotationCounts.getOrDefault(
                    order.orderId(),
                    0
                );
                String explanation = violationExplanation(
                    policy,
                    order,
                    receivedQuotations,
                    approvals.getOrDefault(order.orderId(), List.of()),
                    request.checkApprovalTiming()
                );
                if (explanation == null) {
                    continue;
                }
                boolean hasApprovedException = hasApprovedException(
                    order,
                    policy,
                    approvedExceptions
                );
                if (request.excludeApprovedExceptions()
                    && hasApprovedException) {
                    continue;
                }
                results.add(toResult(
                    order,
                    policy,
                    receivedQuotations,
                    explanation,
                    hasApprovedException
                ));
            }
        }

        return new ProcurementPolicyResponse(
            newScanId(),
            "completed",
            summarize(orders.size(), results),
            List.copyOf(results)
        );
    }

    private void ensureChallengeDataExists() {
        Boolean hasData = jdbcTemplate.queryForObject(
            HAS_CHALLENGE_DATA_QUERY,
            (rs, rowNum) -> rs.getBoolean(1)
        );
        if (!Boolean.TRUE.equals(hasData)) {
            throw new ApiException(
                HttpStatus.UNPROCESSABLE_ENTITY,
                "No Challenge 02 data is available to scan. Upload at least "
                    + "one Challenge 02 dataset, then try again."
            );
        }
    }

    private void validateRequest(ProcurementPolicyScanRequest request) {
        if (request == null) {
            throw new IllegalArgumentException("Scan request is required");
        }
        if (request.startDate() == null || request.endDate() == null) {
            throw new IllegalArgumentException(
                "startDate and endDate are required"
            );
        }
        if (request.startDate().isAfter(request.endDate())) {
            throw new IllegalArgumentException(
                "startDate must be on or before endDate"
            );
        }
        if (request.useApplicablePolicyVersions() == null
            || request.excludeApprovedExceptions() == null
            || request.checkApprovalTiming() == null) {
            throw new IllegalArgumentException(
                "All scan options are required"
            );
        }
    }

    private Map<String, Integer> loadQuotationCounts() {
        Map<String, Integer> counts = new HashMap<>();
        jdbcTemplate.query(
            QUOTATION_COUNT_QUERY,
            (rs, rowNum) -> {
                counts.put(rs.getString("order_id"), rs.getInt("received_count"));
                return null;
            },
            CHALLENGE_ID
        );
        return counts;
    }

    private Map<String, List<Approval>> loadApprovals() {
        Map<String, List<Approval>> approvals = new HashMap<>();
        jdbcTemplate.query(
            APPROVAL_QUERY,
            (rs, rowNum) -> {
                approvals.computeIfAbsent(
                    rs.getString("order_id"),
                    ignored -> new ArrayList<>()
                ).add(new Approval(
                    rs.getInt("approval_level"),
                    rs.getString("approval_status"),
                    rs.getObject("decision_at", OffsetDateTime.class)
                ));
                return null;
            },
            CHALLENGE_ID
        );
        return approvals;
    }

    private List<ApprovedException> loadExceptions() {
        return jdbcTemplate.query(
            EXCEPTION_QUERY,
            (rs, rowNum) -> new ApprovedException(
                rs.getString("order_id"),
                rs.getString("policy_id"),
                rs.getString("policy_version"),
                rs.getString("exception_status"),
                rs.getObject("approved_at", OffsetDateTime.class),
                rs.getObject("valid_until", LocalDate.class)
            ),
            CHALLENGE_ID
        );
    }

    private List<Policy> selectPolicies(
        PurchaseOrder order,
        List<Policy> policies,
        ProcurementPolicyScanRequest request
    ) {
        LocalDate policyDate = request.useApplicablePolicyVersions()
            ? order.orderDate()
            : request.endDate();
        Map<String, Policy> applicableByPolicyId = new LinkedHashMap<>();
        for (Policy policy : policies) {
            if (!request.useApplicablePolicyVersions() && !policy.active()) {
                continue;
            }
            if (!policyApplies(policy, order, policyDate)) {
                continue;
            }
            Policy current = applicableByPolicyId.get(policy.policyId());
            if (current == null
                || policy.effectiveFrom().isAfter(current.effectiveFrom())) {
                applicableByPolicyId.put(policy.policyId(), policy);
            }
        }
        return applicableByPolicyId.values().stream()
            .sorted(Comparator.comparing(Policy::policyId))
            .toList();
    }

    private boolean policyApplies(
        Policy policy,
        PurchaseOrder order,
        LocalDate policyDate
    ) {
        if (policy.effectiveFrom().isAfter(policyDate)
            || (policy.effectiveTo() != null
                && policy.effectiveTo().isBefore(policyDate))) {
            return false;
        }
        if (!"ALL".equalsIgnoreCase(policy.department())
            && !policy.department().equalsIgnoreCase(order.department())) {
            return false;
        }
        if (order.amount().compareTo(policy.minAmount()) < 0) {
            return false;
        }
        return "DEPARTMENT_SPENDING_LIMIT".equals(policy.policyType())
            || policy.maxAmount() == null
            || order.amount().compareTo(policy.maxAmount()) <= 0;
    }

    private String violationExplanation(
        Policy policy,
        PurchaseOrder order,
        int receivedQuotations,
        List<Approval> approvals,
        boolean checkApprovalTiming
    ) {
        return switch (policy.policyType()) {
            case "QUOTATION_REQUIRED" -> {
                int required = valueOrZero(policy.requiredQuotationCount());
                yield receivedQuotations < required
                    ? "Required " + required + " quotations; "
                        + receivedQuotations
                        + (receivedQuotations == 1
                            ? " was recorded."
                            : " were recorded.")
                    : null;
            }
            case "APPROVAL_REQUIRED", "APPROVAL_BEFORE_ORDER" ->
                approvalViolation(
                    policy,
                    order,
                    approvals,
                    checkApprovalTiming
                );
            case "DEPARTMENT_SPENDING_LIMIT" ->
                order.amount().compareTo(spendingLimit(policy)) > 0
                    ? "Purchase amount " + order.amount().stripTrailingZeros()
                        + " exceeds the department spending limit of "
                        + spendingLimit(policy).stripTrailingZeros() + "."
                    : null;
            default -> null;
        };
    }

    private BigDecimal spendingLimit(Policy policy) {
        return policy.maxAmount() == null
            ? BigDecimal.ZERO
            : policy.maxAmount();
    }

    private String approvalViolation(
        Policy policy,
        PurchaseOrder order,
        List<Approval> approvals,
        boolean checkApprovalTiming
    ) {
        int requiredLevel = valueOrZero(policy.requiredApprovalLevel());
        List<Approval> qualifyingApprovals = approvals.stream()
            .filter(approval -> "Approved".equalsIgnoreCase(
                approval.status()
            ))
            .filter(approval -> approval.level() >= requiredLevel)
            .toList();
        if (qualifyingApprovals.isEmpty()) {
            return "Required approval level " + requiredLevel
                + " was not recorded.";
        }
        boolean approvedBeforeOrder = qualifyingApprovals.stream()
            .map(Approval::decisionAt)
            .anyMatch(decisionAt -> decisionAt != null
                && !decisionAt.toLocalDate().isAfter(order.orderDate()));
        if (checkApprovalTiming && !approvedBeforeOrder) {
            return "Approval was recorded after the purchase date.";
        }
        return null;
    }

    private boolean hasApprovedException(
        PurchaseOrder order,
        Policy policy,
        List<ApprovedException> exceptions
    ) {
        return exceptions.stream().anyMatch(exception ->
            order.orderId().equals(exception.orderId())
                && policy.policyId().equals(exception.policyId())
                && policy.version().equals(exception.policyVersion())
                && "Approved".equalsIgnoreCase(exception.status())
                && exception.approvedAt() != null
                && !exception.approvedAt().toLocalDate().isAfter(order.orderDate())
                && (exception.validUntil() == null
                    || !exception.validUntil().isBefore(order.orderDate()))
        );
    }

    private ResultResponse toResult(
        PurchaseOrder order,
        Policy policy,
        int receivedQuotations,
        String explanation,
        boolean hasApprovedException
    ) {
        boolean resolved = hasApprovedException
            || "Paid".equalsIgnoreCase(order.paymentStatus());
        return new ResultResponse(
            order.orderId(),
            policyDisplayName(policy.policyType()),
            clean(order.department()),
            clean(order.vendorName()),
            order.amount(),
            clean(order.currency()),
            severityLabel(policy.severity()),
            resolved ? "Resolved" : "Unresolved",
            clean(order.paymentStatus()),
            valueOrZero(policy.requiredQuotationCount()),
            receivedQuotations,
            policy.version(),
            explanation
        );
    }

    private SummaryResponse summarize(
        int transactionsScanned,
        List<ResultResponse> results
    ) {
        int high = 0;
        int medium = 0;
        int low = 0;
        int unresolved = 0;
        int beforePayment = 0;
        int quotations = 0;
        int approvals = 0;
        int spending = 0;
        for (ResultResponse result : results) {
            switch (result.severity().toLowerCase(Locale.ROOT)) {
                case "high", "critical" -> high++;
                case "medium" -> medium++;
                case "low" -> low++;
                default -> { }
            }
            if ("Unresolved".equals(result.status())) {
                unresolved++;
            }
            if (!"Paid".equalsIgnoreCase(result.paymentStatus())) {
                beforePayment++;
            }
            switch (result.policy()) {
                case "Quotation requirements" -> quotations++;
                case "Mandatory approval" -> approvals++;
                case "Spending threshold" -> spending++;
                default -> { }
            }
        }
        return new SummaryResponse(
            transactionsScanned,
            results.size(),
            unresolved,
            beforePayment,
            new SeveritySummaryResponse(high, medium, low),
            new PolicySummaryResponse(quotations, approvals, spending)
        );
    }

    private String newScanId() {
        String suffix = UUID.randomUUID().toString()
            .substring(0, 8)
            .toUpperCase(Locale.ROOT);
        return "SCAN-" + LocalDate.now().format(SCAN_DATE_FORMAT) + "-" + suffix;
    }

    private String policyDisplayName(String policyType) {
        return switch (policyType) {
            case "QUOTATION_REQUIRED" -> "Quotation requirements";
            case "APPROVAL_REQUIRED", "APPROVAL_BEFORE_ORDER" ->
                "Mandatory approval";
            case "DEPARTMENT_SPENDING_LIMIT" -> "Spending threshold";
            default -> policyType;
        };
    }

    private String severityLabel(String severity) {
        return switch (severity.toUpperCase(Locale.ROOT)) {
            case "HIGH" -> "High";
            case "MEDIUM" -> "Medium";
            case "LOW" -> "Low";
            case "CRITICAL" -> "Critical";
            default -> severity;
        };
    }

    private String clean(String value) {
        return value == null ? "" : value.trim();
    }

    private int valueOrZero(Integer value) {
        return value == null ? 0 : value;
    }

    private static final RowMapper<PurchaseOrder> PURCHASE_ORDER_MAPPER =
        (rs, rowNum) -> new PurchaseOrder(
            rs.getString("order_id"),
            rs.getString("department"),
            rs.getString("vendor_name"),
            rs.getBigDecimal("amount"),
            rs.getString("currency"),
            rs.getString("payment_status"),
            rs.getObject("order_date", LocalDate.class)
        );

    private static final RowMapper<Policy> POLICY_MAPPER =
        (rs, rowNum) -> new Policy(
            rs.getString("policy_id"),
            rs.getString("policy_version"),
            rs.getString("policy_name"),
            rs.getString("policy_type"),
            rs.getString("department"),
            rs.getBigDecimal("min_amount"),
            rs.getBigDecimal("max_amount"),
            rs.getObject("required_quotation_count", Integer.class),
            rs.getObject("required_approval_level", Integer.class),
            rs.getObject("effective_from", LocalDate.class),
            rs.getObject("effective_to", LocalDate.class),
            rs.getString("severity"),
            rs.getBoolean("is_active")
        );

    private record PurchaseOrder(
        String orderId,
        String department,
        String vendorName,
        BigDecimal amount,
        String currency,
        String paymentStatus,
        LocalDate orderDate
    ) {}

    private record Policy(
        String policyId,
        String version,
        String name,
        String policyType,
        String department,
        BigDecimal minAmount,
        BigDecimal maxAmount,
        Integer requiredQuotationCount,
        Integer requiredApprovalLevel,
        LocalDate effectiveFrom,
        LocalDate effectiveTo,
        String severity,
        boolean active
    ) {}

    private record Approval(
        int level,
        String status,
        OffsetDateTime decisionAt
    ) {}

    private record ApprovedException(
        String orderId,
        String policyId,
        String policyVersion,
        String status,
        OffsetDateTime approvedAt,
        LocalDate validUntil
    ) {}
}
