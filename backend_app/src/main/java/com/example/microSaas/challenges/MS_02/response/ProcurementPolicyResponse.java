package com.example.microSaas.challenges.MS_02.response;

import java.math.BigDecimal;
import java.util.List;

public record ProcurementPolicyResponse(
    String scanId,
    String status,
    SummaryResponse summary,
    List<ResultResponse> results
) {

    public record SummaryResponse(
        int transactionsScanned,
        int exceptionsDetected,
        int unresolvedExceptions,
        int detectedBeforePayment,
        SeveritySummaryResponse bySeverity,
        PolicySummaryResponse byPolicy
    ) {}

    public record SeveritySummaryResponse(
        int high,
        int medium,
        int low
    ) {}

    public record PolicySummaryResponse(
        int quotationRequirements,
        int mandatoryApproval,
        int spendingThreshold
    ) {}

    public record ResultResponse(
        String id,
        String policy,
        String department,
        String vendor,
        BigDecimal amount,
        String currency,
        String severity,
        String status,
        String paymentStatus,
        int requiredQuotations,
        int receivedQuotations,
        String policyVersion,
        String explanation
    ) {}
}