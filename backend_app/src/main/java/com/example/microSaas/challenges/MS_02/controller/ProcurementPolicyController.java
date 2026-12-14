package com.example.microSaas.challenges.MS_02.controller;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.example.microSaas.challenges.MS_02.request.ProcurementPolicyScanRequest;
import com.example.microSaas.challenges.MS_02.response.ProcurementPolicyResponse;
import com.example.microSaas.challenges.MS_02.service.ProcurementPolicyService;

import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/compliance/scans")
public class ProcurementPolicyController {

    private final ProcurementPolicyService procurementPolicyService;

    public ProcurementPolicyController(
        ProcurementPolicyService procurementPolicyService
    ) {
        this.procurementPolicyService = procurementPolicyService;
    }

    @PostMapping
    public ProcurementPolicyResponse scan(
        @Valid @RequestBody ProcurementPolicyScanRequest request
    ) {
        return procurementPolicyService.configureAndScan(request);
    }
}
