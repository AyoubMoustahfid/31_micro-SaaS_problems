package com.example.microSaas.challenges.MS_03.controllers;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.microSaas.challenges.MS_03.requests.BudgetRequest;
import com.example.microSaas.challenges.MS_03.responses.BudgetResponse;
import com.example.microSaas.challenges.MS_03.services.BudgetService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/budgets/risks")
public class BudgetController {
    
    private final BudgetService budgetService;

    public BudgetController(BudgetService budgetService){
        this.budgetService = budgetService;
    }
    
    @PostMapping
    public BudgetResponse analyse(
        @Valid @RequestBody BudgetRequest request
    ) {
        return budgetService.configureAndAnalyse(request);
    }
}
