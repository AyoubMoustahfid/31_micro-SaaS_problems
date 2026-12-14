package com.example.microSaas.upload.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.SQLException;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;

import tools.jackson.databind.ObjectMapper;

class ChallengeDatasetPersistenceServiceTest {

    @TempDir
    Path tempDirectory;

    @Test
    void persistsNormalizedVendorDataIntoChallengeSchema() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        ChallengeDatasetPersistenceService service =
                new ChallengeDatasetPersistenceService(
                    jdbcTemplate,
                    new com.example.microSaas.upload.registry.DatasetRegistry(),
                    new ObjectMapper()
                );
        Path csv = tempDirectory.resolve("vendors.csv");
        Files.writeString(
                csv,
                "Country,Risk Tier,Vendor ID,Vendor Name,Created Date,"
                        + "Payment Terms,Vendor Status\n"
                        + "Morocco,Low,V001,Atlas Industrial Supplies,"
                        + "2023-03-06,Net 15,Active\n",
                StandardCharsets.UTF_8);

        service.persist(csv, UUID.randomUUID(), "MS_01", "vendor");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> batchCaptor = ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<String> sqlCaptor = ArgumentCaptor.forClass(String.class);
        verify(jdbcTemplate).batchUpdate(sqlCaptor.capture(), batchCaptor.capture());
        List<Object[]> rows = batchCaptor.getValue();
        assertEquals(1, rows.size());
        assertTrue(sqlCaptor.getValue().contains("challenge_01.vendors"));
        assertTrue(sqlCaptor.getValue().contains("vendor_id"));
        assertEquals("V001", rows.get(0)[0]);
        assertEquals("Atlas Industrial Supplies", rows.get(0)[1]);
    }

    @Test
    void persistsChallenge02ContractsWithUploadMetadata() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        ChallengeDatasetPersistenceService service =
            new ChallengeDatasetPersistenceService(
                jdbcTemplate,
                new com.example.microSaas.upload.registry.DatasetRegistry(),
                new ObjectMapper()
            );
        Path csv = tempDirectory.resolve("ms02-contracts.csv");
        Files.writeString(
            csv,
            "contract_id,vendor_id,contract_name,contract_start_date,"
                + "contract_end_date,contract_value,currency,contract_status\n"
                + "CTR-001,V001,Alex,9/30/2024,9/30/2025,12500.00,EUR,Active\n",
            StandardCharsets.UTF_8
        );
        UUID fileId = UUID.randomUUID();

        service.persist(csv, fileId, "MS_02", "contract");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> batchCaptor =
            ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<String> sqlCaptor =
            ArgumentCaptor.forClass(String.class);
        verify(jdbcTemplate).batchUpdate(sqlCaptor.capture(), batchCaptor.capture());
        assertTrue(sqlCaptor.getValue().contains("challenge_02.contracts"));
        assertEquals("CTR-001", batchCaptor.getValue().get(0)[0]);
        assertEquals("Alex", batchCaptor.getValue().get(0)[2]);
        assertEquals("2024-09-30", batchCaptor.getValue().get(0)[3]);
        assertEquals("2025-09-30", batchCaptor.getValue().get(0)[4]);
        assertEquals(fileId, batchCaptor.getValue().get(0)[8]);
    }

    @Test
    void parsesYearDayMonthContractDates() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        ChallengeDatasetPersistenceService service =
            new ChallengeDatasetPersistenceService(
                jdbcTemplate,
                new com.example.microSaas.upload.registry.DatasetRegistry(),
                new ObjectMapper()
            );
        Path csv = tempDirectory.resolve("ms02-reversed-contract-dates.csv");
        Files.writeString(
            csv,
            "contract_id,vendor_id,contract_name,contract_start_date,"
                + "contract_end_date,contract_value,currency,contract_status\n"
                + "CTR-001,V001,Alex,2024-30-9,2025-30-9,12500.00,EUR,Active\n",
            StandardCharsets.UTF_8
        );

        service.persist(csv, UUID.randomUUID(), "MS_02", "contract");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> batchCaptor =
            ArgumentCaptor.forClass(List.class);
        verify(jdbcTemplate).batchUpdate(
            anyString(),
            batchCaptor.capture()
        );
        assertEquals("2024-09-30", batchCaptor.getValue().get(0)[3]);
        assertEquals("2025-09-30", batchCaptor.getValue().get(0)[4]);
    }

    @Test
    void persistsChallenge02PurchaseOrdersWithUploadMetadata() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        ChallengeDatasetPersistenceService service =
            new ChallengeDatasetPersistenceService(
                jdbcTemplate,
                new com.example.microSaas.upload.registry.DatasetRegistry(),
                new ObjectMapper()
            );
        Path csv = tempDirectory.resolve("ms02-purchase-orders.csv");
        Files.writeString(
            csv,
            "order_id,vendor_id,contract_id,requester_id,department,"
                + "order_date,amount,currency,payment_status,order_status\n"
                + "PO-001,V001,CTR-001,EMP-001,IT,2026-07-17T14:20:42,12500.00,"
                + "EUR,Unpaid,Pending\n",
            StandardCharsets.UTF_8
        );
        UUID fileId = UUID.randomUUID();

        service.persist(csv, fileId, "MS_02", "purchase_order");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> batchCaptor =
            ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<String> sqlCaptor =
            ArgumentCaptor.forClass(String.class);
        verify(jdbcTemplate).batchUpdate(sqlCaptor.capture(), batchCaptor.capture());
        assertTrue(sqlCaptor.getValue().contains(
            "challenge_02.purchase_orders"
        ));
        assertEquals("PO-001", batchCaptor.getValue().get(0)[0]);
        assertEquals("2026-07-17", batchCaptor.getValue().get(0)[5]);
        assertEquals(fileId, batchCaptor.getValue().get(0)[10]);
    }

    @Test
    void persistsChallenge02Quotations() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        ChallengeDatasetPersistenceService service =
            new ChallengeDatasetPersistenceService(
                jdbcTemplate,
                new com.example.microSaas.upload.registry.DatasetRegistry(),
                new ObjectMapper()
            );
        Path csv = tempDirectory.resolve("ms02-quotations.csv");
        Files.writeString(
            csv,
            "quotation_id,order_id,vendor_id,quotation_date,quoted_amount,"
                + "currency,quotation_status\n"
                + "QT-001,PO-001,V001,2026-07-17T14:20:42,12000.00,"
                + "EUR,Received\n",
            StandardCharsets.UTF_8
        );

        service.persist(csv, UUID.randomUUID(), "MS_02", "quotation");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> batchCaptor =
            ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<String> sqlCaptor =
            ArgumentCaptor.forClass(String.class);
        verify(jdbcTemplate).batchUpdate(sqlCaptor.capture(), batchCaptor.capture());
        assertTrue(sqlCaptor.getValue().contains("challenge_02.quotations"));
        assertEquals("QT-001", batchCaptor.getValue().get(0)[0]);
        assertEquals("2026-07-17", batchCaptor.getValue().get(0)[3]);
    }

    @Test
    void persistsChallenge02ApprovalsAndNormalizesTimestamps() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        ChallengeDatasetPersistenceService service =
            new ChallengeDatasetPersistenceService(
                jdbcTemplate,
                new com.example.microSaas.upload.registry.DatasetRegistry(),
                new ObjectMapper()
            );
        Path csv = tempDirectory.resolve("ms02-approvals.csv");
        Files.writeString(
            csv,
            "approval_id,order_id,approver_id,approval_level,approval_status,"
                + "assigned_at,"
                + "decision_at,comments\n"
                + "AP-001,PO-001,EMP-001,1,Pending,2026-07-17T14:20:42,,"
                + "Waiting\n",
            StandardCharsets.UTF_8
        );

        service.persist(csv, UUID.randomUUID(), "MS_02", "approval");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> batchCaptor =
            ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<String> sqlCaptor =
            ArgumentCaptor.forClass(String.class);
        verify(jdbcTemplate).batchUpdate(sqlCaptor.capture(), batchCaptor.capture());
        assertTrue(sqlCaptor.getValue().contains("challenge_02.approvals"));
        assertEquals(
            "EMP-001",
            batchCaptor.getValue().get(0)[2]
        );
        assertEquals(
            "2026-07-17T14:20:42Z",
            batchCaptor.getValue().get(0)[5]
        );
        assertEquals("", batchCaptor.getValue().get(0)[6]);
    }

    @Test
    void persistsChallenge02ProcurementPolicies() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        ChallengeDatasetPersistenceService service =
            new ChallengeDatasetPersistenceService(
                jdbcTemplate,
                new com.example.microSaas.upload.registry.DatasetRegistry(),
                new ObjectMapper()
            );
        Path csv = tempDirectory.resolve("ms02-procurement-policies.csv");
        Files.writeString(
            csv,
            "policy_id,policy_version,policy_name,policy_type,department,"
                + "min_amount,max_amount,required_quotation_count,"
                + "required_approval_level,effective_from,effective_to,"
                + "severity,is_active\n"
                + "POL-001,1.0,Three Quotes,QUOTATION_REQUIRED,IT,0,,3,,"
                + "9/30/2024,,HIGH,true\n"
                + "POL-002,1.0,Approval before order,APPROVAL_BEFORE_ORDER,"
                + "IT,0,5000,,2,2024-09-30,,HIGH,true\n"
                + "POL-003,1.0,Department spending limit,"
                + "DEPARTMENT_SPENDING_LIMIT,HR,0,,,,2024-09-30,,HIGH,true\n",
            StandardCharsets.UTF_8
        );

        service.persist(
            csv,
            UUID.randomUUID(),
            "MS_02",
            "procurement_policies"
        );

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> batchCaptor =
            ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<String> sqlCaptor =
            ArgumentCaptor.forClass(String.class);
        verify(jdbcTemplate).batchUpdate(sqlCaptor.capture(), batchCaptor.capture());
        assertTrue(sqlCaptor.getValue().contains(
            "challenge_02.procurement_policies"
        ));
        assertEquals("POL-001", batchCaptor.getValue().get(0)[0]);
        assertEquals("2024-09-30", batchCaptor.getValue().get(0)[9]);
        assertEquals(
            "APPROVAL_BEFORE_ORDER",
            batchCaptor.getValue().get(1)[3]
        );
        assertEquals(
            "DEPARTMENT_SPENDING_LIMIT",
            batchCaptor.getValue().get(2)[3]
        );
        assertEquals("", batchCaptor.getValue().get(2)[6]);
    }

    @Test
    void persistsChallenge02PolicyExceptions() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        ChallengeDatasetPersistenceService service =
            new ChallengeDatasetPersistenceService(
                jdbcTemplate,
                new com.example.microSaas.upload.registry.DatasetRegistry(),
                new ObjectMapper()
            );
        Path csv = tempDirectory.resolve("ms02-policy-exceptions.csv");
        Files.writeString(
            csv,
            "exception_id,order_id,policy_id,policy_version,requested_by,"
                + "approved_by,exception_reason,requested_at,approved_at,"
                + "exception_status,valid_until\n"
                + "EX-001,PO-001,POL-001,1.0,EMP-001,,Urgent purchase,"
                + "2026-07-17T14:20:42,,Pending,9/30/2026\n",
            StandardCharsets.UTF_8
        );

        service.persist(csv, UUID.randomUUID(), "MS_02", "policy_exceptions");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> batchCaptor =
            ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<String> sqlCaptor =
            ArgumentCaptor.forClass(String.class);
        verify(jdbcTemplate).batchUpdate(sqlCaptor.capture(), batchCaptor.capture());
        assertTrue(sqlCaptor.getValue().contains(
            "challenge_02.policy_exceptions"
        ));
        assertEquals("EX-001", batchCaptor.getValue().get(0)[0]);
        assertEquals("2026-07-17T14:20:42Z", batchCaptor.getValue().get(0)[7]);
        assertEquals("2026-09-30", batchCaptor.getValue().get(0)[10]);
    }

    @Test
    void insertsContractRowsUsingVendorExternalIds() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        org.mockito.Mockito.when(
            jdbcTemplate.batchUpdate(anyString(), anyList())
        ).thenReturn(new int[] {1});
        ChallengeDatasetPersistenceService service =
            new ChallengeDatasetPersistenceService(
                jdbcTemplate,
                new com.example.microSaas.upload.registry.DatasetRegistry(),
                new ObjectMapper()
            );
        Path csv = tempDirectory.resolve("contracts.csv");
        Files.writeString(
            csv,
            "category,currency,owner_id,vendor_id,department,contract_id,"
                + "vendor_name,contract_title,contract_value,contract_status,"
                + "renewal_required,contract_end_date,contract_start_date\n"
                + "Raw Materials,EUR,EMP-0055,V008,Manufacturing,CTR-0001,"
                + "Summit Logistics Parts,Supply Agreement,805323.75,"
                + "Under Review,No,2027-04-04,2026-04-04\n",
            StandardCharsets.UTF_8
        );

        service.persist(csv, UUID.randomUUID(), "MS_01", "contract");

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<Object[]>> batchCaptor =
            ArgumentCaptor.forClass(List.class);
        ArgumentCaptor<String> sqlCaptor =
            ArgumentCaptor.forClass(String.class);
        verify(jdbcTemplate).batchUpdate(sqlCaptor.capture(), batchCaptor.capture());
        assertTrue(sqlCaptor.getValue().contains("challenge_01.contracts"));
        assertTrue(sqlCaptor.getValue().contains("vendor_id"));
        assertEquals("CTR-0001", batchCaptor.getValue().get(0)[0]);
        assertEquals("V008", batchCaptor.getValue().get(0)[4]);
    }

    @Test
    void rejectsUnknownVendorReferences() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        org.mockito.Mockito.when(
            jdbcTemplate.batchUpdate(anyString(), anyList())
        ).thenThrow(new DataIntegrityViolationException(
            "foreign key violation",
            new SQLException("foreign key violation", "23503")
        ));
        ChallengeDatasetPersistenceService service =
            new ChallengeDatasetPersistenceService(
                jdbcTemplate,
                new com.example.microSaas.upload.registry.DatasetRegistry(),
                new ObjectMapper()
            );
        Path csv = tempDirectory.resolve("contracts-missing-vendor.csv");
        Files.writeString(
            csv,
            "category,currency,owner_id,vendor_id,department,contract_id,"
                + "vendor_name,contract_title,contract_value,contract_status,"
                + "renewal_required,contract_end_date,contract_start_date\n"
                + "Raw Materials,EUR,EMP-0055,V008,Manufacturing,CTR-0001,"
                + "Summit Logistics Parts,Supply Agreement,805323.75,"
                + "Under Review,No,2027-04-04,2026-04-04\n",
            StandardCharsets.UTF_8
        );

        IllegalArgumentException exception = org.junit.jupiter.api.Assertions
            .assertThrows(
                IllegalArgumentException.class,
                () -> service.persist(csv, UUID.randomUUID(), "MS_01", "contract")
            );

        assertTrue(exception.getMessage().contains("unknown vendor_id"));
    }

    @Test
    void reportsDuplicateDatasetIdentifiers() throws Exception {
        JdbcTemplate jdbcTemplate = mock(JdbcTemplate.class);
        org.mockito.Mockito.when(
            jdbcTemplate.batchUpdate(anyString(), anyList())
        ).thenThrow(new DataIntegrityViolationException(
            "duplicate key",
            new SQLException("duplicate key", "23505")
        ));
        ChallengeDatasetPersistenceService service =
            new ChallengeDatasetPersistenceService(
                jdbcTemplate,
                new com.example.microSaas.upload.registry.DatasetRegistry(),
                new ObjectMapper()
            );
        Path csv = tempDirectory.resolve("duplicate-vendors.csv");
        Files.writeString(
            csv,
            "country,risk_tier,vendor_id,vendor_name,created_date,"
                + "payment_terms,vendor_status\n"
                + "Morocco,Low,V001,Atlas,2023-03-06,Net 15,Active\n",
            StandardCharsets.UTF_8
        );

        IllegalArgumentException exception = org.junit.jupiter.api.Assertions
            .assertThrows(
                IllegalArgumentException.class,
                () -> service.persist(csv, UUID.randomUUID(), "MS_01", "vendor")
            );

        assertTrue(exception.getMessage().contains("identifier that already exists"));
    }
}
