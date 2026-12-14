ALTER TABLE challenge_02.procurement_policies
    DROP CONSTRAINT IF EXISTS ck_challenge_02_policy_required_value;

ALTER TABLE challenge_02.procurement_policies
    ADD CONSTRAINT ck_challenge_02_policy_required_value
    CHECK (
        (
            policy_type = 'QUOTATION_REQUIRED'
            AND required_quotation_count IS NOT NULL
        )
        OR (
            policy_type IN ('APPROVAL_REQUIRED', 'APPROVAL_BEFORE_ORDER')
            AND required_approval_level IS NOT NULL
        )
        OR (
            policy_type = 'DEPARTMENT_SPENDING_LIMIT'
            AND max_amount IS NOT NULL
        )
    );
