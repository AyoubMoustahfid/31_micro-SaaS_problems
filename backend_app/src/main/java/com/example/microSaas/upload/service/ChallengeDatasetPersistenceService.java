package com.example.microSaas.upload.service;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.Reader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;
import java.time.format.ResolverStyle;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.example.microSaas.upload.registry.DatasetRegistry;
import com.example.microSaas.upload.registry.DatasetRegistry.DatasetDefinition;

import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

@Service
public class ChallengeDatasetPersistenceService {

    private static final int BATCH_SIZE = 500;
    private static final DateTimeFormatter US_DATE_FORMAT =
        DateTimeFormatter.ofPattern("M/d/uuuu", Locale.US)
            .withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter US_TIMESTAMP_FORMAT =
        new DateTimeFormatterBuilder()
            .appendPattern("M/d/uuuu H:mm")
            .optionalStart()
            .appendPattern(":ss")
            .optionalEnd()
            .toFormatter(Locale.US)
            .withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter YEAR_DAY_MONTH_FORMAT =
        DateTimeFormatter.ofPattern("uuuu-d-M", Locale.US)
            .withResolverStyle(ResolverStyle.STRICT);
    private static final DateTimeFormatter YEAR_SLASH_DAY_MONTH_FORMAT =
        DateTimeFormatter.ofPattern("uuuu/d/M", Locale.US)
            .withResolverStyle(ResolverStyle.STRICT);

    private static final String VENDOR_INSERT_SQL = """
        INSERT INTO challenge_01.vendors (
            vendor_id, vendor_name, country, risk_tier, created_date,
            payment_terms, vendor_status, uploaded_file_id, row_number
        ) VALUES (?, ?, ?, ?, NULLIF(?, '')::date, ?, ?, ?, ?)
        """;
    private static final String CONTRACT_INSERT_SQL = """
        INSERT INTO challenge_01.contracts (
            contract_id, category, currency, owner_id, vendor_id, department,
            vendor_name, contract_title, contract_value, contract_status,
            renewal_required, contract_end_date, contract_start_date,
            uploaded_file_id, row_number
        ) VALUES (?, ?, ?, ?, NULLIF(?, ''), ?, ?, ?, CAST(? AS numeric), ?,
                  ?, NULLIF(?, '')::date, NULLIF(?, '')::date, ?, ?)
        """;
    private static final String PURCHASE_ORDER_INSERT_SQL = """
        INSERT INTO challenge_01.purchase_orders (
            po_id, status, po_date, category, currency, quantity, subtotal,
            tax_rate, unit_cost, vendor_id, department, tax_amount, approver_id,
            contract_id, cost_center, vendor_name, requester_id, total_amount,
            payment_terms, vendor_country, discount_amount, discount_percent,
            item_description, invoice_reference, expected_delivery_date,
            uploaded_file_id, row_number
        ) VALUES (?, ?, NULLIF(?, '')::date, ?, ?, NULLIF(?, '')::numeric,
                  NULLIF(?, '')::numeric, NULLIF(?, '')::numeric,
                  NULLIF(?, '')::numeric, NULLIF(?, ''), ?,
                  NULLIF(?, '')::numeric, ?, NULLIF(?, ''), ?, ?, ?,
                  CAST(? AS numeric), ?, ?, NULLIF(?, '')::numeric,
                  NULLIF(?, '')::numeric, ?, ?, NULLIF(?, '')::date, ?, ?)
        """;
    private static final String INVOICE_INSERT_SQL = """
        INSERT INTO challenge_02.invoices (
            invoice_number, vendor_reference, invoice_data, amount, currency,
            uploaded_file_id, row_number
        ) VALUES (?, ?, CAST(? AS jsonb), CAST(? AS numeric), ?, ?, ?)
        """;
    private static final String CHALLENGE_02_VENDOR_INSERT_SQL = """
        INSERT INTO challenge_02.vendors (
            vendor_id, vendor_name, country, vendor_category, is_active,
            uploaded_file_id, row_number
        ) VALUES (?, ?, ?, ?, COALESCE(NULLIF(?, '')::boolean, TRUE), ?, ?)
        """;
    private static final String CHALLENGE_02_CONTRACT_INSERT_SQL = """
        INSERT INTO challenge_02.contracts (
            contract_id, vendor_id, contract_name, contract_start_date,
            contract_end_date, contract_value, currency, contract_status,
            uploaded_file_id, row_number
        ) VALUES (?, NULLIF(?, ''), ?, NULLIF(?, '')::date,
                  NULLIF(?, '')::date, CAST(? AS numeric), ?, ?, ?, ?)
        """;
    private static final String CHALLENGE_02_PURCHASE_ORDER_INSERT_SQL = """
        INSERT INTO challenge_02.purchase_orders (
            order_id, vendor_id, contract_id, requester_id, department,
            order_date, amount, currency, payment_status, order_status,
            uploaded_file_id, row_number
        ) VALUES (?, NULLIF(?, ''), NULLIF(?, ''), ?, ?, NULLIF(?, '')::date,
                  NULLIF(?, '')::numeric, ?, ?, ?, ?, ?)
        """;
    private static final String CHALLENGE_02_QUOTATION_INSERT_SQL = """
        INSERT INTO challenge_02.quotations (
            quotation_id, order_id, vendor_id, quotation_date, quoted_amount,
            currency, quotation_status, uploaded_file_id, row_number
        ) VALUES (?, ?, ?, NULLIF(?, '')::date, CAST(? AS numeric), ?, ?, ?, ?)
        """;
    private static final String CHALLENGE_02_APPROVAL_INSERT_SQL = """
        INSERT INTO challenge_02.approvals (
            approval_id, order_id, approver_id, approval_level,
            approval_status, assigned_at, decision_at, comments,
            uploaded_file_id, row_number
        ) VALUES (?, ?, ?, CAST(? AS integer), ?, NULLIF(?, '')::timestamptz,
                  NULLIF(?, '')::timestamptz, ?, ?, ?)
        """;
    private static final String CHALLENGE_02_POLICY_INSERT_SQL = """
        INSERT INTO challenge_02.procurement_policies (
            policy_id, policy_version, policy_name, policy_type, department,
            min_amount, max_amount, required_quotation_count,
            required_approval_level, effective_from, effective_to, severity,
            is_active, uploaded_file_id, row_number
        ) VALUES (?, ?, ?, ?, ?, COALESCE(NULLIF(?, '')::numeric, 0),
                  NULLIF(?, '')::numeric, NULLIF(?, '')::integer,
                  NULLIF(?, '')::integer, NULLIF(?, '')::date,
                  NULLIF(?, '')::date, ?, COALESCE(NULLIF(?, '')::boolean, TRUE),
                  ?, ?)
        """;
    private static final String CHALLENGE_02_EXCEPTION_INSERT_SQL = """
        INSERT INTO challenge_02.policy_exceptions (
            exception_id, order_id, policy_id, policy_version, requested_by,
            approved_by, exception_reason, requested_at, approved_at,
            exception_status, valid_until, uploaded_file_id, row_number
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NULLIF(?, '')::timestamptz,
                  NULLIF(?, '')::timestamptz, ?, NULLIF(?, '')::date, ?, ?)
        """;

    private final JdbcTemplate jdbcTemplate;
    private final DatasetRegistry registry;
    private final ObjectMapper objectMapper;

    public ChallengeDatasetPersistenceService(
        JdbcTemplate jdbcTemplate,
        DatasetRegistry registry,
        ObjectMapper objectMapper
    ) {
        this.jdbcTemplate = jdbcTemplate;
        this.registry = registry;
        this.objectMapper = objectMapper;
    }

    public void persist(
        Path csvPath,
        UUID uploadedFileId,
        String challengeId,
        String datasetName
    ) throws IOException {
        DatasetDefinition definition =
            registry.getDataset(challengeId, datasetName);

        try (Reader reader = new BufferedReader(
                new InputStreamReader(
                    Files.newInputStream(csvPath),
                    StandardCharsets.UTF_8
                ));
             CSVParser parser = CSVFormat.DEFAULT.builder()
                .setHeader()
                .setSkipHeaderRecord(true)
                .setIgnoreEmptyLines(true)
                .setTrim(true)
                .get()
                .parse(reader)) {
            List<String> headers = parser.getHeaderNames().stream()
                .map(DatasetRegistry::normalizeHeader)
                .toList();
            List<PendingRow> batch = new ArrayList<>(BATCH_SIZE);

            for (CSVRecord record : parser) {
                if (!record.isConsistent()) {
                    throw new IllegalArgumentException(
                        "Invalid CSV row: " + record.getRecordNumber()
                    );
                }

                Map<String, String> row = new LinkedHashMap<>();
                for (int i = 0; i < headers.size(); i++) {
                    row.put(headers.get(i), record.get(i));
                }
                validateRow(
                    definition,
                    row,
                    record.getRecordNumber()
                );
                batch.add(new PendingRow(record.getRecordNumber(), row));

                if (batch.size() == BATCH_SIZE) {
                    persistBatch(definition, uploadedFileId, batch);
                    batch.clear();
                }
            }

            if (!batch.isEmpty()) {
                persistBatch(definition, uploadedFileId, batch);
            }
        }
    }

    private void persistBatch(
        DatasetDefinition definition,
        UUID uploadedFileId,
        List<PendingRow> rows
    ) {
        List<Object[]> parameters = rows.stream()
            .map(row -> parameters(definition, uploadedFileId, row))
            .toList();
        try {
            jdbcTemplate.batchUpdate(insertSql(definition), parameters);
        } catch (DataIntegrityViolationException exception) {
            throw new IllegalArgumentException(
                integrityViolationMessage(
                    definition.datasetType(),
                    sqlState(exception)
                ),
                exception
            );
        }
    }

    private String integrityViolationMessage(
        String datasetType,
        String sqlState
    ) {
        return switch (sqlState == null ? "" : sqlState) {
            case "23505" ->
                "Dataset '" + datasetType
                    + "' contains an identifier that already exists. "
                    + "Use unique IDs or remove the existing challenge data before retrying.";
            case "23503" -> {
                String references = switch (datasetType) {
                    case "contract" -> "vendor_id";
                    case "purchase_order" -> "vendor_id or contract_id";
                    case "quotation" -> "order_id or vendor_id";
                    case "approval" -> "order_id";
                    case "policy_exceptions" ->
                        "order_id or policy_id/policy_version";
                    default -> "a referenced record";
                };
                yield "Dataset '" + datasetType + "' references an unknown "
                    + references + ". Upload referenced datasets first.";
            }
            case "23502" ->
                "Dataset '" + datasetType
                    + "' is missing a required database value.";
            case "22001", "22003" ->
                "Dataset '" + datasetType
                    + "' contains a value that exceeds a database column limit.";
            default ->
                "Dataset '" + datasetType
                    + "' violates database constraints. Check required values, "
                    + "references, and duplicate identifiers.";
        };
    }

    private String sqlState(Throwable exception) {
        for (Throwable cause = exception; cause != null; cause = cause.getCause()) {
            if (cause instanceof SQLException sqlException) {
                if (sqlException.getSQLState() != null) {
                    return sqlException.getSQLState();
                }
                for (SQLException next = sqlException.getNextException();
                     next != null;
                     next = next.getNextException()) {
                    if (next.getSQLState() != null) {
                        return next.getSQLState();
                    }
                }
            }
        }
        return null;
    }

    private String insertSql(DatasetDefinition definition) {
        if ("challenge_02".equals(definition.schemaName())) {
            return switch (definition.datasetType()) {
                case "vendor" -> CHALLENGE_02_VENDOR_INSERT_SQL;
                case "contract" -> CHALLENGE_02_CONTRACT_INSERT_SQL;
                case "purchase_order" ->
                    CHALLENGE_02_PURCHASE_ORDER_INSERT_SQL;
                case "quotation" -> CHALLENGE_02_QUOTATION_INSERT_SQL;
                case "approval" -> CHALLENGE_02_APPROVAL_INSERT_SQL;
                case "procurement_policies" -> CHALLENGE_02_POLICY_INSERT_SQL;
                case "policy_exceptions" ->
                    CHALLENGE_02_EXCEPTION_INSERT_SQL;
                default -> throw new IllegalArgumentException(
                    "Unsupported dataset: " + definition.datasetType()
                );
            };
        }
        return switch (definition.datasetType()) {
            case "vendor" -> VENDOR_INSERT_SQL;
            case "contract" -> CONTRACT_INSERT_SQL;
            case "purchase_order" -> PURCHASE_ORDER_INSERT_SQL;
            case "invoice" -> INVOICE_INSERT_SQL;
            default -> throw new IllegalArgumentException(
                "Unsupported dataset type: " + definition.datasetType()
            );
        };
    }

    private Object[] parameters(
        DatasetDefinition definition,
        UUID uploadedFileId,
        PendingRow pendingRow
    ) {
        Map<String, String> row = pendingRow.values();
        if ("challenge_02".equals(definition.schemaName())) {
            return challenge02Parameters(
                definition.datasetType(),
                uploadedFileId,
                pendingRow,
                row
            );
        }
        String datasetType = definition.datasetType();
        return switch (datasetType) {
            case "vendor" -> new Object[] {
                row.get("vendor_id"),
                row.get("vendor_name"),
                row.get("country"),
                row.get("risk_tier"),
                row.get("created_date"),
                row.get("payment_terms"),
                row.get("vendor_status"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            case "contract" -> new Object[] {
                row.get("contract_id"),
                row.get("category"),
                row.get("currency"),
                row.get("owner_id"),
                row.get("vendor_id"),
                row.get("department"),
                row.get("vendor_name"),
                row.get("contract_title"),
                row.get("contract_value"),
                row.get("contract_status"),
                row.get("renewal_required"),
                row.get("contract_end_date"),
                row.get("contract_start_date"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            case "purchase_order" -> new Object[] {
                row.get("po_id"),
                row.get("status"),
                row.get("po_date"),
                row.get("category"),
                row.get("currency"),
                row.get("quantity"),
                row.get("subtotal"),
                row.get("tax_rate"),
                row.get("unit_cost"),
                row.get("vendor_id"),
                row.get("department"),
                row.get("tax_amount"),
                row.get("approver_id"),
                row.get("contract_id"),
                row.get("cost_center"),
                row.get("vendor_name"),
                row.get("requester_id"),
                row.get("total_amount"),
                row.get("payment_terms"),
                row.get("vendor_country"),
                row.get("discount_amount"),
                row.get("discount_percent"),
                row.get("item_description"),
                row.get("invoice_reference"),
                row.get("expected_delivery_date"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            case "invoice" -> new Object[] {
                row.get("invoice_number"),
                row.get("vendor_reference"),
                toJson(row),
                row.get("amount"),
                row.get("currency"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            default -> throw new IllegalArgumentException(
                "Unsupported dataset type: " + datasetType
            );
        };
    }

    private Object[] challenge02Parameters(
        String datasetType,
        UUID uploadedFileId,
        PendingRow pendingRow,
        Map<String, String> row
    ) {
        return switch (datasetType) {
            case "vendor" -> new Object[] {
                row.get("vendor_id"),
                row.get("vendor_name"),
                row.get("country"),
                row.get("vendor_category"),
                row.get("is_active"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            case "contract" -> new Object[] {
                row.get("contract_id"),
                row.get("vendor_id"),
                row.get("contract_name"),
                row.get("contract_start_date"),
                row.get("contract_end_date"),
                row.get("contract_value"),
                row.get("currency"),
                row.get("contract_status"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            case "purchase_order" -> new Object[] {
                row.get("order_id"),
                row.get("vendor_id"),
                row.get("contract_id"),
                row.get("requester_id"),
                row.get("department"),
                row.get("order_date"),
                row.get("amount"),
                row.get("currency"),
                row.get("payment_status"),
                row.get("order_status"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            case "quotation" -> new Object[] {
                row.get("quotation_id"),
                row.get("order_id"),
                row.get("vendor_id"),
                row.get("quotation_date"),
                row.get("quoted_amount"),
                row.get("currency"),
                row.get("quotation_status"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            case "approval" -> new Object[] {
                row.get("approval_id"),
                row.get("order_id"),
                row.get("approver_id"),
                row.get("approval_level"),
                row.get("approval_status"),
                row.get("assigned_at"),
                row.get("decision_at"),
                row.get("comments"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            case "procurement_policies" -> new Object[] {
                row.get("policy_id"),
                row.get("policy_version"),
                row.get("policy_name"),
                row.get("policy_type"),
                row.get("department"),
                row.get("min_amount"),
                row.get("max_amount"),
                row.get("required_quotation_count"),
                row.get("required_approval_level"),
                row.get("effective_from"),
                row.get("effective_to"),
                row.get("severity"),
                row.get("is_active"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            case "policy_exceptions" -> new Object[] {
                row.get("exception_id"),
                row.get("order_id"),
                row.get("policy_id"),
                row.get("policy_version"),
                row.get("requested_by"),
                row.get("approved_by"),
                row.get("exception_reason"),
                row.get("requested_at"),
                row.get("approved_at"),
                row.get("exception_status"),
                row.get("valid_until"),
                uploadedFileId,
                pendingRow.recordNumber()
            };
            default -> throw new IllegalArgumentException(
                "Unsupported dataset type: " + datasetType
            );
        };
    }

    private String toJson(Map<String, String> row) {
        try {
            return objectMapper.writeValueAsString(row);
        } catch (JacksonException exception) {
            throw new IllegalStateException(
                "Could not serialize challenge dataset row",
                exception
            );
        }
    }

    private void validateRow(
        DatasetDefinition definition,
        Map<String, String> row,
        long recordNumber
    ) {
        String datasetType = definition.datasetType();
        if ("challenge_02".equals(definition.schemaName())) {
            validateChallenge02Row(datasetType, row, recordNumber);
            return;
        }
        switch (datasetType) {
            case "vendor" -> {
                requireValue(row, "vendor_id", recordNumber);
                requireValue(row, "vendor_name", recordNumber);
                validateDate(row, "created_date", recordNumber);
            }
            case "contract" -> {
                requireValue(row, "contract_id", recordNumber);
                requireValue(row, "contract_value", recordNumber);
                requireValue(row, "currency", recordNumber);
                validateDecimal(row, "contract_value", recordNumber);
                validateDate(row, "contract_start_date", recordNumber);
                validateDate(row, "contract_end_date", recordNumber);
            }
            case "purchase_order" -> {
                requireValue(row, "po_id", recordNumber);
                requireValue(row, "po_date", recordNumber);
                requireValue(row, "total_amount", recordNumber);
                requireValue(row, "currency", recordNumber);
                validateDate(row, "po_date", recordNumber);
                validateDate(row, "expected_delivery_date", recordNumber);
                for (String column : List.of(
                    "quantity", "subtotal", "tax_rate", "unit_cost",
                    "tax_amount", "total_amount", "discount_amount",
                    "discount_percent"
                )) {
                    validateDecimal(row, column, recordNumber);
                }
            }
            case "invoice" -> {
                requireValue(row, "invoice_number", recordNumber);
                requireValue(row, "vendor_reference", recordNumber);
                requireValue(row, "invoice_data", recordNumber);
                requireValue(row, "amount", recordNumber);
                requireValue(row, "currency", recordNumber);
                validateDecimal(row, "amount", recordNumber);
            }
            default -> throw new IllegalArgumentException(
                "Unsupported dataset type: " + datasetType
            );
        }
    }

    private void validateChallenge02Row(
        String datasetType,
        Map<String, String> row,
        long recordNumber
    ) {
        switch (datasetType) {
            case "vendor" -> {
                requireValue(row, "vendor_id", recordNumber);
                requireValue(row, "vendor_name", recordNumber);
                validateBoolean(row, "is_active", recordNumber);
            }
            case "contract" -> {
                requireValue(row, "contract_id", recordNumber);
                requireValue(row, "contract_value", recordNumber);
                requireValue(row, "currency", recordNumber);
                validateDecimal(row, "contract_value", recordNumber);
                validateDate(row, "contract_start_date", recordNumber);
                validateDate(row, "contract_end_date", recordNumber);
            }
            case "purchase_order" -> {
                requireValue(row, "order_id", recordNumber);
                requireValue(row, "currency", recordNumber);
                requireValue(row, "payment_status", recordNumber);
                requireValue(row, "order_status", recordNumber);
                validateDate(row, "order_date", recordNumber);
                validateDecimal(row, "amount", recordNumber);
            }
            case "quotation" -> {
                requireValue(row, "quotation_id", recordNumber);
                requireValue(row, "order_id", recordNumber);
                requireValue(row, "vendor_id", recordNumber);
                requireValue(row, "quotation_date", recordNumber);
                requireValue(row, "quoted_amount", recordNumber);
                requireValue(row, "currency", recordNumber);
                requireValue(row, "quotation_status", recordNumber);
                validateDate(row, "quotation_date", recordNumber);
                validateDecimal(row, "quoted_amount", recordNumber);
            }
            case "approval" -> {
                requireValue(row, "approval_id", recordNumber);
                requireValue(row, "order_id", recordNumber);
                requireValue(row, "approver_id", recordNumber);
                requireValue(row, "approval_level", recordNumber);
                requireValue(row, "approval_status", recordNumber);
                requireValue(row, "assigned_at", recordNumber);
                validateInteger(row, "approval_level", recordNumber);
                validateTimestamp(row, "assigned_at", recordNumber);
                validateTimestamp(row, "decision_at", recordNumber);
            }
            case "procurement_policies" -> {
                requireValue(row, "policy_id", recordNumber);
                requireValue(row, "policy_version", recordNumber);
                requireValue(row, "policy_name", recordNumber);
                requireValue(row, "policy_type", recordNumber);
                requireValue(row, "effective_from", recordNumber);
                requireValue(row, "severity", recordNumber);
                requireValue(row, "is_active", recordNumber);
                validateDecimal(row, "min_amount", recordNumber);
                validateDecimal(row, "max_amount", recordNumber);
                validateInteger(
                    row,
                    "required_quotation_count",
                    recordNumber
                );
                validateInteger(
                    row,
                    "required_approval_level",
                    recordNumber
                );
                switch (row.get("policy_type")) {
                    case "QUOTATION_REQUIRED" -> requireValue(
                        row,
                        "required_quotation_count",
                        recordNumber
                    );
                    case "APPROVAL_REQUIRED", "APPROVAL_BEFORE_ORDER" ->
                        requireValue(
                            row,
                            "required_approval_level",
                            recordNumber
                        );
                    case "DEPARTMENT_SPENDING_LIMIT" -> {
                    }
                    default -> throw new IllegalArgumentException(
                        "Unsupported policy type '" + row.get("policy_type")
                            + "' at row " + recordNumber
                    );
                }
                validateBoolean(row, "is_active", recordNumber);
                validateDate(row, "effective_from", recordNumber);
                validateDate(row, "effective_to", recordNumber);
            }
            case "policy_exceptions" -> {
                requireValue(row, "exception_id", recordNumber);
                requireValue(row, "order_id", recordNumber);
                requireValue(row, "policy_id", recordNumber);
                requireValue(row, "policy_version", recordNumber);
                requireValue(row, "requested_by", recordNumber);
                requireValue(row, "exception_reason", recordNumber);
                requireValue(row, "requested_at", recordNumber);
                requireValue(row, "exception_status", recordNumber);
                validateTimestamp(row, "requested_at", recordNumber);
                validateTimestamp(row, "approved_at", recordNumber);
                validateDate(row, "valid_until", recordNumber);
            }
            default -> throw new IllegalArgumentException(
                "Unsupported dataset type: " + datasetType
            );
        }
    }

    private void validateBoolean(
        Map<String, String> row,
        String column,
        long recordNumber
    ) {
        String value = row.get(column);
        if (value == null || value.isBlank()) {
            return;
        }
        if (!"true".equalsIgnoreCase(value) && !"false".equalsIgnoreCase(value)) {
            throw new IllegalArgumentException(
                "Invalid boolean in column '" + column + "' at row "
                    + recordNumber
            );
        }
    }

    private void requireValue(
        Map<String, String> row,
        String column,
        long recordNumber
    ) {
        if (row.get(column) == null || row.get(column).isBlank()) {
            throw new IllegalArgumentException(
                "CSV column '" + column + "' is required at row " + recordNumber
            );
        }
    }

    private void validateDecimal(
        Map<String, String> row,
        String column,
        long recordNumber
    ) {
        String value = row.get(column);
        if (value == null || value.isBlank()) {
            return;
        }
        try {
            new BigDecimal(value);
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException(
                "Invalid number in column '" + column + "' at row " + recordNumber,
                exception
            );
        }
    }

    private void validateDate(
        Map<String, String> row,
        String column,
        long recordNumber
    ) {
        String value = row.get(column);
        if (value == null || value.isBlank()) {
            return;
        }
        try {
            row.put(column, parseDate(value).toString());
        } catch (DateTimeParseException exception) {
            throw new IllegalArgumentException(
                "Invalid date in column '" + column + "' at row " + recordNumber,
                exception
            );
        }
    }

    private LocalDate parseDate(String value) {
        try {
            return LocalDate.parse(value, DateTimeFormatter.ISO_LOCAL_DATE);
        } catch (DateTimeParseException ignored) {
        }
        try {
            return LocalDate.parse(value, YEAR_DAY_MONTH_FORMAT);
        } catch (DateTimeParseException ignored) {
        }
        try {
            return LocalDate.parse(value, YEAR_SLASH_DAY_MONTH_FORMAT);
        } catch (DateTimeParseException ignored) {
        }
        try {
            return OffsetDateTime.parse(
                value,
                DateTimeFormatter.ISO_DATE_TIME
            ).toLocalDate();
        } catch (DateTimeParseException ignored) {
        }
        try {
            return LocalDateTime.parse(
                value,
                DateTimeFormatter.ISO_LOCAL_DATE_TIME
            ).toLocalDate();
        } catch (DateTimeParseException ignored) {
        }
        return LocalDate.parse(value, US_DATE_FORMAT);
    }

    private void validateTimestamp(
        Map<String, String> row,
        String column,
        long recordNumber
    ) {
        String value = row.get(column);
        if (value == null || value.isBlank()) {
            return;
        }
        try {
            row.put(column, parseTimestamp(value));
        } catch (DateTimeParseException exception) {
            throw new IllegalArgumentException(
                "Invalid timestamp in column '" + column + "' at row "
                    + recordNumber,
                exception
            );
        }
    }

    private String parseTimestamp(String value) {
        try {
            return OffsetDateTime.parse(
                value,
                DateTimeFormatter.ISO_DATE_TIME
            ).toInstant().toString();
        } catch (DateTimeParseException ignored) {
            try {
                return LocalDateTime.parse(
                    value,
                    DateTimeFormatter.ISO_LOCAL_DATE_TIME
                ).toInstant(ZoneOffset.UTC).toString();
            } catch (DateTimeParseException ignoredLocalDateTime) {
                try {
                    return LocalDate.parse(
                        value,
                        DateTimeFormatter.ISO_LOCAL_DATE
                    ).atStartOfDay().toInstant(ZoneOffset.UTC).toString();
                } catch (DateTimeParseException ignoredIsoDate) {
                    try {
                        return LocalDate.parse(
                            value,
                            US_DATE_FORMAT
                        ).atStartOfDay().toInstant(ZoneOffset.UTC).toString();
                    } catch (DateTimeParseException ignoredUsDate) {
                        return LocalDateTime.parse(
                            value,
                            US_TIMESTAMP_FORMAT
                        ).toInstant(ZoneOffset.UTC).toString();
                    }
                }
            }
        }
    }

    private void validateInteger(
        Map<String, String> row,
        String column,
        long recordNumber
    ) {
        String value = row.get(column);
        if (value == null || value.isBlank()) {
            return;
        }
        try {
            Integer.parseInt(value);
        } catch (NumberFormatException exception) {
            throw new IllegalArgumentException(
                "Invalid integer in column '" + column + "' at row "
                    + recordNumber,
                exception
            );
        }
    }

    private record PendingRow(long recordNumber, Map<String, String> values) {}
}
