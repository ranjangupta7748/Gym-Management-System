-- ============================================================================
-- FITZONE Gym Management System - MySQL Triggers
-- File: database/02_triggers.sql
-- ============================================================================

USE fitzone_db;

DROP TRIGGER IF EXISTS trg_after_payment_insert;
DROP TRIGGER IF EXISTS trg_before_member_update;
DROP TRIGGER IF EXISTS trg_after_member_delete;
DROP TRIGGER IF EXISTS trg_before_attendance_insert;

DELIMITER $$

-- ----------------------------------------------------------------------------
-- Trigger 1: Automatically activate/extend member subscription on Completed payment
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_after_payment_insert
AFTER INSERT ON payments
FOR EACH ROW
BEGIN
    DECLARE v_duration INT DEFAULT 30;
    DECLARE v_current_expiry DATE;

    IF NEW.payment_status = 'Completed' THEN
        SELECT duration_days INTO v_duration
        FROM membership_plans
        WHERE plan_id = NEW.plan_id;

        SELECT expiry_date INTO v_current_expiry
        FROM members
        WHERE member_id = NEW.member_id;

        UPDATE members
        SET
            plan_id = NEW.plan_id,
            status = 'Active',
            expiry_date = DATE_ADD(
                GREATEST(COALESCE(v_current_expiry, NEW.payment_date), NEW.payment_date),
                INTERVAL v_duration DAY
            )
        WHERE member_id = NEW.member_id;

        INSERT INTO audit_logs (table_name, action_type, record_id, summary)
        VALUES (
            'payments',
            'INSERT',
            NEW.payment_id,
            CONCAT('Payment ', NEW.invoice_no, ' ($', NEW.amount, ') activated member #', NEW.member_id)
        );
    END IF;
END$$

-- ----------------------------------------------------------------------------
-- Trigger 2: Audit member status or plan modifications before update
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_before_member_update
BEFORE UPDATE ON members
FOR EACH ROW
BEGIN
    IF OLD.status <> NEW.status OR OLD.plan_id <> NEW.plan_id THEN
        INSERT INTO audit_logs (table_name, action_type, record_id, summary)
        VALUES (
            'members',
            'UPDATE',
            NEW.member_id,
            CONCAT(
                'Member ', NEW.member_code,
                ' updated: status ', OLD.status, ' -> ', NEW.status,
                ', plan ', OLD.plan_id, ' -> ', NEW.plan_id
            )
        );
    END IF;
END$$

-- ----------------------------------------------------------------------------
-- Trigger 3: Archive deleted member identity in audit_logs
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_after_member_delete
AFTER DELETE ON members
FOR EACH ROW
BEGIN
    INSERT INTO audit_logs (table_name, action_type, record_id, summary)
    VALUES (
        'members',
        'DELETE',
        OLD.member_id,
        CONCAT('Removed member ', OLD.member_code, ' (', OLD.full_name, ')')
    );
END$$

-- ----------------------------------------------------------------------------
-- Trigger 4: Block check-in for Expired or Frozen memberships
-- ----------------------------------------------------------------------------
CREATE TRIGGER trg_before_attendance_insert
BEFORE INSERT ON attendance
FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE v_expiry DATE;

    SELECT status, expiry_date INTO v_status, v_expiry
    FROM members
    WHERE member_id = NEW.member_id;

    IF v_status <> 'Active' OR v_expiry < NEW.attendance_date THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Check-in denied: Membership is not active or has expired.';
    END IF;
END$$

DELIMITER ;
