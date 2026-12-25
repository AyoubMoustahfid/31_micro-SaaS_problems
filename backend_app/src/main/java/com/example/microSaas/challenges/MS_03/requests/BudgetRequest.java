package com.example.microSaas.challenges.MS_03.requests;

import java.time.LocalDate;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;

public record BudgetRequest (

    @NotBlank String period,
    @NotNull LocalDate reportingDate,
    @NotBlank String departments,
    int warningThreshold,
    int criticalThreshold

){}
