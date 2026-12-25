package com.example.microSaas.challenges.MS_03.responses;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;


public record BudgetResponse(
    String analysisId,
    String status,
    ConfigResponse config,
    SummaryResponse summary,
    List<ResultResponse> results
){

    public record ConfigResponse(
        String period,
        LocalDate reportingDate,
        String departments,
        int warningThreshold,
        int criticalThreshold
    ){}

    public record SummaryResponse(
        int approvedBudget,
        int actualExpenditure,
        int outstandingCommitments,
        int remainingBudget,
        int totalProjectedOverrun,
        int criticalDepartmentCount
    ){}

    public record ResultResponse(
        String id,
        String name,
        int budget,
        int actual,
        int committed,
        int exposure,
        int remaining,
        int overrun,
        BigDecimal percentage,
        String risk,
        List<OrderResponse> orders
    ){}

    public record OrderResponse(
        String id,
        int amount
    ){}
}


/*
POST http://localhost:8080/api/v1/budget-risk/analyses


--------- RESPONSE ----------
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

--------- REQUEST ----------
{
  "period": "2026-Q1",
  "reportingDate": "2026-03-01",
  "departments": "ALL",
  "warningThreshold": 80,
  "criticalThreshold": 100
}
*/ 