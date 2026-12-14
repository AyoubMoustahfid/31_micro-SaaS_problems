ALTER TABLE challenge_02.approvals
    ADD COLUMN IF NOT EXISTS approver_id VARCHAR(100);

UPDATE challenge_02.approvals
SET approver_id = 'UNKNOWN'
WHERE approver_id IS NULL;

ALTER TABLE challenge_02.approvals
    ALTER COLUMN approver_id SET NOT NULL;

ALTER TABLE challenge_02.procurement_policies
    DROP CONSTRAINT IF EXISTS ck_challenge_02_policy_type;

ALTER TABLE challenge_02.procurement_policies
    ADD CONSTRAINT ck_challenge_02_policy_type
    CHECK (
        policy_type IN (
            'QUOTATION_REQUIRED',
            'APPROVAL_REQUIRED',
            'APPROVAL_BEFORE_ORDER',
            'DEPARTMENT_SPENDING_LIMIT'
        )
    );
