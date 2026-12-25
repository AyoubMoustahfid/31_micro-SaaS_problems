package com.example.microSaas.challenges.MS_03.services;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

import com.example.microSaas.challenges.MS_03.requests.BudgetRequest;
import com.example.microSaas.challenges.MS_03.responses.BudgetResponse;
import com.example.microSaas.platform.exception.ApiException;

@Service
public class BudgetService {
    
    private static final String CHALLENGE_ID = "MS_03";
    private static final DateTimeFormatter BR_DATE_FORMAT =
        DateTimeFormatter.BASIC_ISO_DATE;
    private static final Pattern QUARTER_PATTERN =
        Pattern.compile("(\\d{4})-Q([1-4])");
    private static final String HAS_CHALLENGE_DATA_QUERY = """
        SELECT EXISTS (
            SELECT 1 FROM challenge_03.departments
            UNION ALL
            SELECT 1 FROM challenge_03.department_budgets
            UNION ALL
            SELECT 1 FROM challenge_03.purchase_orders
            UNION ALL
            SELECT 1 FROM challenge_03.invoices
            UNION ALL
            SELECT 1 FROM challenge_03.purchase_order_events
        )
    """;


    private final JdbcTemplate jdbcTemplate;

    public BudgetService(JdbcTemplate jdbcTemplate){
        this.jdbcTemplate= jdbcTemplate;
    }

    public BudgetResponse configureAndAnalyse(BudgetRequest request) {
        ensureChallengeDataExists();
        List<String> periods = periods(request.period());
        String periodPlaceholders = String.join(
            ", ",
            periods.stream().map(period -> "?").toList()
        );

        String budgetSql = """
            SELECT d.department_id, d.department_name, b.approved_budget
            FROM challenge_03.departments d
            JOIN (
                SELECT department_id,
                       SUM(approved_budget) AS approved_budget
                FROM (
                    SELECT DISTINCT ON (department_id, budget_period)
                        department_id, budget_period, approved_budget
                    FROM challenge_03.department_budgets
                    WHERE budget_period IN (%s)
                      AND approved_at::date <= ?
                      AND upper(status) = 'APPROVED'
                    ORDER BY department_id, budget_period, version DESC, approved_at DESC
                ) latest
                GROUP BY department_id
            ) b ON b.department_id = d.department_id
            ORDER BY d.department_id
            """.formatted(periodPlaceholders);

        Object[] budgetArguments = new Object[periods.size() + 1];
        for (int i = 0; i < periods.size(); i++) {
            budgetArguments[i] = periods.get(i);
        }
        budgetArguments[periods.size()] = request.reportingDate();

        List<BudgetRow> budgets = jdbcTemplate.query(
            budgetSql,
            (rs, rowNum) -> new BudgetRow(
                rs.getString("department_id"),
                rs.getString("department_name"),
                rs.getBigDecimal("approved_budget")
            ),
            budgetArguments
        );

        String departments = request.departments().trim();
        if (!"ALL".equalsIgnoreCase(departments)) {
            Map<String, String> requested = new LinkedHashMap<>();
            for (String value : departments.split(",")) {
                String normalized = value.trim();
                if (!normalized.isEmpty()) {
                    requested.put(normalized.toUpperCase(Locale.ROOT), normalized);
                }
            }
            budgets = budgets.stream()
                .filter(row ->
                    requested.containsKey(row.id().toUpperCase(Locale.ROOT))
                    || requested.containsKey(row.name().toUpperCase(Locale.ROOT)))
                .toList();
        }

        if (budgets.isEmpty()) {
            throw new ApiException(
                HttpStatus.UNPROCESSABLE_ENTITY,
                "No approved budget is available for the requested period, "
                    + "reporting date, or departments."
            );
        }

        List<BudgetResponse.ResultResponse> results = new ArrayList<>();
        int approvedBudgetTotal = 0;
        int actualTotal = 0;
        int committedTotal = 0;
        int remainingTotal = 0;
        int overrunTotal = 0;
        int criticalDepartmentCount = 0;

        for (BudgetRow budget : budgets) {
            int actual = actualExpenditure(
                budget.id(), periods, request.reportingDate()
            );
            CommitmentResult commitment = commitments(
                budget.id(), periods, request.reportingDate()
            );
            int budgetAmount = toInt(budget.budget());
            int exposure = actual + commitment.amount();
            int remaining = budgetAmount - exposure;
            int overrun = Math.max(exposure - budgetAmount, 0);
            BigDecimal percentage = budgetAmount == 0
                ? BigDecimal.ZERO
                : BigDecimal.valueOf(exposure)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(BigDecimal.valueOf(budgetAmount), 2, RoundingMode.HALF_UP);

            String risk = percentage.compareTo(
                BigDecimal.valueOf(request.criticalThreshold())
            ) >= 0
                ? "CRITICAL"
                : percentage.compareTo(
                    BigDecimal.valueOf(request.warningThreshold())
                ) >= 0
                    ? "WARNING"
                    : "LOW";
            if ("CRITICAL".equals(risk)) {
                criticalDepartmentCount++;
            }

            results.add(new BudgetResponse.ResultResponse(
                budget.id(),
                budget.name(),
                budgetAmount,
                actual,
                commitment.amount(),
                exposure,
                remaining,
                overrun,
                percentage,
                risk,
                commitment.orders()
            ));

            approvedBudgetTotal += budgetAmount;
            actualTotal += actual;
            committedTotal += commitment.amount();
            remainingTotal += remaining;
            overrunTotal += overrun;
        }

        String analysisId = "BR-" + request.reportingDate()
            .format(BR_DATE_FORMAT) + "-" + UUID.randomUUID()
            .toString().substring(0, 4).toUpperCase(Locale.ROOT);

        return new BudgetResponse(
            analysisId,
            "completed",
            new BudgetResponse.ConfigResponse(
                request.period(),
                request.reportingDate(),
                request.departments(),
                request.warningThreshold(),
                request.criticalThreshold()
            ),
            new BudgetResponse.SummaryResponse(
                approvedBudgetTotal,
                actualTotal,
                committedTotal,
                remainingTotal,
                overrunTotal,
                criticalDepartmentCount
            ),
            results
        );
    }

    private int actualExpenditure(
        String departmentId,
        List<String> periods,
        LocalDate reportingDate
    ) {
        String periodPlaceholders = String.join(
            ", ",
            periods.stream().map(period -> "?").toList()
        );
        Object[] arguments = new Object[periods.size() + 2];
        arguments[0] = departmentId;
        for (int i = 0; i < periods.size(); i++) {
            arguments[i + 1] = periods.get(i);
        }
        arguments[periods.size() + 1] = reportingDate;
        BigDecimal actual = jdbcTemplate.queryForObject(
            """
            SELECT COALESCE(SUM(i.invoice_amount), 0)
            FROM challenge_03.invoices i
            JOIN challenge_03.purchase_orders po
              ON po.purchase_order_id = i.purchase_order_id
            WHERE po.department_id = ?
              AND po.budget_period IN (%s)
              AND i.invoice_date <= ?
              AND upper(i.payment_status) <> 'VOID'
              AND upper(po.status) <> 'CANCELLED'
            """.formatted(periodPlaceholders),
            BigDecimal.class,
            arguments
        );
        return toInt(actual);
    }

    private CommitmentResult commitments(
        String departmentId,
        List<String> periods,
        LocalDate reportingDate
    ) {
        String periodPlaceholders = String.join(
            ", ",
            periods.stream().map(period -> "?").toList()
        );
        Object[] purchaseOrderArguments = new Object[periods.size() + 2];
        purchaseOrderArguments[0] = departmentId;
        for (int i = 0; i < periods.size(); i++) {
            purchaseOrderArguments[i + 1] = periods.get(i);
        }
        purchaseOrderArguments[periods.size() + 1] = reportingDate;
        List<PurchaseOrderRow> purchaseOrders = jdbcTemplate.query(
            """
            SELECT purchase_order_id, order_amount, status
            FROM challenge_03.purchase_orders
            WHERE department_id = ?
              AND budget_period IN (%s)
              AND order_date <= ?
            """.formatted(periodPlaceholders),
            (rs, rowNum) -> new PurchaseOrderRow(
                rs.getString("purchase_order_id"),
                rs.getBigDecimal("order_amount"),
                rs.getString("status")
            ),
            purchaseOrderArguments
        );

        int committed = 0;
        List<BudgetResponse.OrderResponse> orders = new ArrayList<>();
        for (PurchaseOrderRow purchaseOrder : purchaseOrders) {
            String status = purchaseOrder.status().toUpperCase(Locale.ROOT);
            if (!List.of("APPROVED", "PARTIALLY_INVOICED", "FULLY_INVOICED")
                .contains(status)) {
                continue;
            }

            BigDecimal adjustedAmount = purchaseOrder.amount();
            boolean cancelled = "CANCELLED".equals(status);
            List<OrderEventRow> events = jdbcTemplate.query(
                """
                SELECT event_type, new_amount
                FROM challenge_03.purchase_order_events
                WHERE purchase_order_id = ?
                  AND event_timestamp::date <= ?
                ORDER BY event_timestamp, event_id
                """,
                (rs, rowNum) -> new OrderEventRow(
                    rs.getString("event_type"),
                    rs.getBigDecimal("new_amount")
                ),
                purchaseOrder.id(),
                reportingDate
            );
            for (OrderEventRow event : events) {
                if ("CANCELLED".equalsIgnoreCase(event.type())) {
                    cancelled = true;
                } else if (event.amount() != null) {
                    adjustedAmount = event.amount();
                }
            }
            if (cancelled) {
                continue;
            }

            BigDecimal invoiced = jdbcTemplate.queryForObject(
                """
                SELECT COALESCE(SUM(invoice_amount), 0)
                FROM challenge_03.invoices
                WHERE purchase_order_id = ?
                  AND invoice_date <= ?
                  AND upper(payment_status) <> 'VOID'
                """,
                BigDecimal.class,
                purchaseOrder.id(),
                reportingDate
            );
            BigDecimal outstanding = adjustedAmount.subtract(invoiced);
            if (outstanding.compareTo(BigDecimal.ZERO) > 0) {
                int outstandingAmount = toInt(outstanding);
                committed += outstandingAmount;
                orders.add(new BudgetResponse.OrderResponse(
                    purchaseOrder.id(),
                    outstandingAmount
                ));
            }
        }
        orders.sort(Comparator.comparing(BudgetResponse.OrderResponse::id));
        return new CommitmentResult(committed, orders);
    }

    public void ensureChallengeDataExists() {
        Boolean hasData = jdbcTemplate.queryForObject(
            HAS_CHALLENGE_DATA_QUERY,
            (rs, rowNum) -> rs.getBoolean(1)  
        );
        
        if(!Boolean.TRUE.equals(hasData)){
            throw new ApiException(
                HttpStatus.UNPROCESSABLE_ENTITY,
                "No Challenge 03 data is available to scan. Upload at least"
                + "one Challenge 03 dataset, then try again."
            );
        }
    }

    private int toInt(BigDecimal value) {
        return value == null
            ? 0
            : value.setScale(0, RoundingMode.HALF_UP).intValue();
    }

    private List<String> periods(String period) {
        Matcher quarter = QUARTER_PATTERN.matcher(period.trim());
        if (quarter.matches()) {
            int quarterNumber = Integer.parseInt(quarter.group(2));
            int firstMonth = (quarterNumber - 1) * 3 + 1;
            return List.of(
                "%s-%02d".formatted(quarter.group(1), firstMonth),
                "%s-%02d".formatted(quarter.group(1), firstMonth + 1),
                "%s-%02d".formatted(quarter.group(1), firstMonth + 2)
            );
        }
        if (period.matches("\\d{4}-\\d{2}")) {
            return List.of(period);
        }
        throw new ApiException(
            HttpStatus.BAD_REQUEST,
            "Period must use yyyy-MM or yyyy-Qn format."
        );
    }

    private record BudgetRow(
        String id,
        String name,
        BigDecimal budget
    ) {}

    private record PurchaseOrderRow(
        String id,
        BigDecimal amount,
        String status
    ) {}

    private record OrderEventRow(
        String type,
        BigDecimal amount
    ) {}

    private record CommitmentResult(
        int amount,
        List<BudgetResponse.OrderResponse> orders
    ) {}
}
