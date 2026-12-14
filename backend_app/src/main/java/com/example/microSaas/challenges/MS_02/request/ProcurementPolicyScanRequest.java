package com.example.microSaas.challenges.MS_02.request;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;

public record ProcurementPolicyScanRequest(
    @NotNull LocalDate startDate,
    @NotNull LocalDate endDate,
    @NotNull Boolean useApplicablePolicyVersions,
    @NotNull Boolean excludeApprovedExceptions,
    @NotNull Boolean checkApprovalTiming
) {}
