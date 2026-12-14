package com.example.microSaas.challenges.MS_02.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;

import com.example.microSaas.challenges.MS_02.request.ProcurementPolicyScanRequest;
import com.example.microSaas.challenges.MS_02.response.ProcurementPolicyResponse;
import com.example.microSaas.platform.exception.ApiException;

class ProcurementPolicyServiceTest {

    @Test
    void rejectsScanBeforeQueryingScanInputsWhenChallengeHasNoData() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        when(jdbcTemplate.queryForObject(
            anyString(),
            org.mockito.ArgumentMatchers.<RowMapper<Boolean>>any()
        ))
            .thenReturn(false);

        ApiException exception = assertThrows(
            ApiException.class,
            () -> new ProcurementPolicyService(jdbcTemplate)
                .configureAndScan(request(true, true, true))
        );

        assertEquals(HttpStatus.UNPROCESSABLE_ENTITY, exception.getStatus());
        assertTrue(exception.getMessage().contains(
            "Upload at least one Challenge 02 dataset"
        ));
        verify(jdbcTemplate, never()).query(
            anyString(),
            any(RowMapper.class),
            any(Object[].class)
        );
    }

    @Test
    void reportsQuotationExceptionAndSummary() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        Map<String, Object> order = order("PO-1042", "Unpaid");
        Map<String, Object> policy = policy(
            "POL-QUOTE",
            "2.1",
            "QUOTATION_REQUIRED",
            3,
            null,
            null,
            "HIGH"
        );
        stubQueries(
            jdbcTemplate,
            List.of(order),
            List.of(policy),
            List.of(Map.of("order_id", "PO-1042", "received_count", 1)),
            List.of(),
            List.of()
        );

        ProcurementPolicyResponse response =
            new ProcurementPolicyService(jdbcTemplate).configureAndScan(
                request(true, true, true)
            );

        assertTrue(response.scanId().matches("SCAN-\\d{8}-[A-F0-9]{8}"));
        assertEquals("completed", response.status());
        assertEquals(1, response.summary().transactionsScanned());
        assertEquals(1, response.summary().exceptionsDetected());
        assertEquals(1, response.summary().unresolvedExceptions());
        assertEquals(1, response.summary().detectedBeforePayment());
        assertEquals(1, response.summary().bySeverity().high());
        assertEquals(1, response.summary().byPolicy().quotationRequirements());
        assertEquals("PO-1042", response.results().get(0).id());
        assertEquals("Quotation requirements", response.results().get(0).policy());
        assertEquals("Unresolved", response.results().get(0).status());
        assertEquals(3, response.results().get(0).requiredQuotations());
        assertEquals(1, response.results().get(0).receivedQuotations());
        assertEquals(
            "Required 3 quotations; 1 was recorded.",
            response.results().get(0).explanation()
        );
    }

    @Test
    void usesLatestEffectivePolicyVersionWhenHistoricalVersionModeIsDisabled() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        Map<String, Object> order = order("PO-1042", "Unpaid");
        Map<String, Object> firstVersion = policy(
            "POL-QUOTE",
            "1.0",
            "QUOTATION_REQUIRED",
            3,
            LocalDate.of(2026, 1, 1),
            LocalDate.of(2026, 6, 30),
            "HIGH"
        );
        Map<String, Object> latestVersion = policy(
            "POL-QUOTE",
            "2.0",
            "QUOTATION_REQUIRED",
            1,
            LocalDate.of(2026, 7, 1),
            null,
            "MEDIUM"
        );
        stubQueries(
            jdbcTemplate,
            List.of(order),
            List.of(firstVersion, latestVersion),
            List.of(Map.of("order_id", "PO-1042", "received_count", 1)),
            List.of(),
            List.of()
        );

        ProcurementPolicyResponse response =
            new ProcurementPolicyService(jdbcTemplate).configureAndScan(
                request(false, true, true)
            );

        assertTrue(response.results().isEmpty());
        assertEquals(1, response.summary().transactionsScanned());
        assertEquals(0, response.summary().exceptionsDetected());
    }

    @Test
    void historicalModeUsesAFormerlyEffectivePolicyVersion() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        Map<String, Object> formerVersion = policy(
            "POL-QUOTE",
            "1.0",
            "QUOTATION_REQUIRED",
            3,
            LocalDate.of(2026, 1, 1),
            LocalDate.of(2026, 6, 30),
            "HIGH"
        );
        formerVersion.put("is_active", false);
        stubQueries(
            jdbcTemplate,
            List.of(order("PO-1042", "Unpaid")),
            List.of(formerVersion),
            List.of(Map.of("order_id", "PO-1042", "received_count", 1)),
            List.of(),
            List.of()
        );

        ProcurementPolicyResponse response =
            new ProcurementPolicyService(jdbcTemplate).configureAndScan(
                request(true, true, true)
            );

        assertEquals(1, response.summary().exceptionsDetected());
        assertEquals("1.0", response.results().get(0).policyVersion());
    }

    @Test
    void reportsLateApprovalAndSpendingCapExceptions() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        Map<String, Object> approvalPolicy = policy(
            "POL-APPROVAL",
            "1.0",
            "APPROVAL_REQUIRED",
            null,
            LocalDate.of(2026, 1, 1),
            null,
            "HIGH"
        );
        approvalPolicy.put("required_approval_level", 1);
        Map<String, Object> spendingPolicy = policy(
            "POL-SPENDING",
            "1.0",
            "DEPARTMENT_SPENDING_LIMIT",
            null,
            LocalDate.of(2026, 1, 1),
            null,
            "LOW"
        );
        spendingPolicy.put("max_amount", new BigDecimal("10000.00"));
        stubQueries(
            jdbcTemplate,
            List.of(order("PO-1042", "Unpaid")),
            List.of(approvalPolicy, spendingPolicy),
            List.of(),
            List.of(Map.of(
                "order_id", "PO-1042",
                "approval_level", 1,
                "approval_status", "Approved",
                "decision_at", OffsetDateTime.parse("2026-03-11T10:00:00Z")
            )),
            List.of()
        );

        ProcurementPolicyResponse response =
            new ProcurementPolicyService(jdbcTemplate).configureAndScan(
                request(true, true, true)
            );

        assertEquals(2, response.summary().exceptionsDetected());
        assertEquals(1, response.summary().byPolicy().mandatoryApproval());
        assertEquals(1, response.summary().byPolicy().spendingThreshold());
        assertEquals(1, response.summary().bySeverity().high());
        assertEquals(1, response.summary().bySeverity().low());
        assertTrue(response.results().stream().anyMatch(result ->
            "Approval was recorded after the purchase date."
                .equals(result.explanation())
        ));
        assertTrue(response.results().stream().anyMatch(result ->
            "Spending threshold".equals(result.policy())
        ));
    }

    @Test
    void treatsEmptySpendingLimitAsZero() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        Map<String, Object> spendingPolicy = policy(
            "POL-SPENDING",
            "1.0",
            "DEPARTMENT_SPENDING_LIMIT",
            null,
            LocalDate.of(2026, 1, 1),
            null,
            "LOW"
        );
        spendingPolicy.put("max_amount", null);
        spendingPolicy.put("min_amount", BigDecimal.ZERO);
        stubQueries(
            jdbcTemplate,
            List.of(order("PO-1042", "Unpaid")),
            List.of(spendingPolicy),
            List.of(),
            List.of(),
            List.of()
        );

        ProcurementPolicyResponse response =
            new ProcurementPolicyService(jdbcTemplate).configureAndScan(
                request(true, true, true)
            );

        assertEquals(1, response.summary().exceptionsDetected());
        assertEquals(1, response.summary().bySeverity().low());
        assertEquals(1, response.summary().byPolicy().spendingThreshold());
        assertTrue(response.results().get(0).explanation().contains(
            "spending limit of 0"
        ));
    }

    @Test
    void excludesAValidApprovedExceptionWhenConfigured() {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        stubQueries(
            jdbcTemplate,
            List.of(order("PO-1042", "Unpaid")),
            List.of(policy(
                "POL-QUOTE",
                "2.1",
                "QUOTATION_REQUIRED",
                3,
                LocalDate.of(2026, 1, 1),
                null,
                "HIGH"
            )),
            List.of(Map.of("order_id", "PO-1042", "received_count", 1)),
            List.of(),
            List.of(Map.of(
                "order_id", "PO-1042",
                "policy_id", "POL-QUOTE",
                "policy_version", "2.1",
                "exception_status", "Approved",
                "approved_at", OffsetDateTime.parse("2026-03-01T10:00:00Z"),
                "valid_until", LocalDate.of(2026, 12, 31)
            ))
        );

        ProcurementPolicyResponse response =
            new ProcurementPolicyService(jdbcTemplate).configureAndScan(
                request(true, true, true)
            );

        assertTrue(response.results().isEmpty());
        assertEquals(0, response.summary().exceptionsDetected());
    }

    private ProcurementPolicyScanRequest request(
        boolean useApplicablePolicyVersions,
        boolean excludeApprovedExceptions,
        boolean checkApprovalTiming
    ) {
        return new ProcurementPolicyScanRequest(
            LocalDate.of(2026, 1, 1),
            LocalDate.of(2026, 12, 31),
            useApplicablePolicyVersions,
            excludeApprovedExceptions,
            checkApprovalTiming
        );
    }

    private Map<String, Object> order(String id, String paymentStatus) {
        Map<String, Object> row = new HashMap<>();
        row.put("order_id", id);
        row.put("department", "IT");
        row.put("vendor_name", "Tech Solutions Ltd.");
        row.put("amount", new BigDecimal("12500.00"));
        row.put("currency", "EUR");
        row.put("payment_status", paymentStatus);
        row.put("order_date", LocalDate.of(2026, 3, 10));
        return row;
    }

    private Map<String, Object> policy(
        String id,
        String version,
        String type,
        Integer requiredQuotations,
        LocalDate effectiveFrom,
        LocalDate effectiveTo,
        String severity
    ) {
        Map<String, Object> row = new HashMap<>();
        row.put("policy_id", id);
        row.put("policy_version", version);
        row.put("policy_name", "Test policy");
        row.put("policy_type", type);
        row.put("department", "IT");
        row.put("min_amount", BigDecimal.ZERO);
        row.put("max_amount", null);
        row.put("required_quotation_count", requiredQuotations);
        row.put("required_approval_level", null);
        row.put("effective_from", effectiveFrom == null
            ? LocalDate.of(2026, 1, 1)
            : effectiveFrom);
        row.put("effective_to", effectiveTo);
        row.put("severity", severity);
        row.put("is_active", true);
        return row;
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    private void stubQueries(
        JdbcTemplate jdbcTemplate,
        List<Map<String, Object>> orders,
        List<Map<String, Object>> policies,
        List<Map<String, Object>> quotations,
        List<Map<String, Object>> approvals,
        List<Map<String, Object>> exceptions
    ) {
        when(jdbcTemplate.queryForObject(
            anyString(),
            org.mockito.ArgumentMatchers.<RowMapper<Boolean>>any()
        ))
            .thenReturn(true);
        doAnswer(invocation -> {
            String sql = invocation.getArgument(0);
            RowMapper mapper = invocation.getArgument(1);
            List<Map<String, Object>> rows;
            if (sql.contains("purchase_orders po")) {
                rows = orders;
            } else if (sql.contains("procurement_policies p")) {
                rows = policies;
            } else if (sql.contains("received_count")) {
                rows = quotations;
            } else if (sql.contains("approval_level")) {
                rows = approvals;
            } else {
                rows = exceptions;
            }
            List<Object> mapped = new ArrayList<>();
            for (int i = 0; i < rows.size(); i++) {
                mapped.add(mapper.mapRow(resultSet(rows.get(i)), i));
            }
            return mapped;
        }).when(jdbcTemplate).query(
            anyString(),
            any(RowMapper.class),
            any(Object[].class)
        );
    }

    private ResultSet resultSet(Map<String, Object> values) {
        return (ResultSet) Proxy.newProxyInstance(
            ResultSet.class.getClassLoader(),
            new Class<?>[] {ResultSet.class},
            (proxy, method, args) -> {
                String name = method.getName();
                if ("getString".equals(name)) {
                    Object value = values.get(args[0]);
                    return value == null ? null : value.toString();
                }
                if ("getBigDecimal".equals(name)) {
                    return values.get(args[0]);
                }
                if ("getBoolean".equals(name)) {
                    return values.get(args[0]);
                }
                if ("getInt".equals(name)) {
                    return values.get(args[0]);
                }
                if ("getObject".equals(name)) {
                    return values.get(args[0]);
                }
                if ("toString".equals(name)) {
                    return "MockResultSet";
                }
                return null;
            }
        );
    }
}
