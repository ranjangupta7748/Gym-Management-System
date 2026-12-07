-- ============================================================================
-- FITZONE Gym Management System - Views & Stored Procedures
-- File: database/03_views_procedures.sql
-- ============================================================================

USE fitzone_db;

-- ----------------------------------------------------------------------------
-- VIEWS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW vw_active_members_directory AS
SELECT
    m.member_id,
    m.member_code,
    m.full_name,
    m.email,
    m.phone,
    m.gender,
    m.age,
    m.fitness_goal,
    m.status,
    m.join_date,
    m.expiry_date,
    DATEDIFF(m.expiry_date, CURDATE()) AS days_remaining,
    p.plan_id,
    p.plan_name,
    p.price AS plan_price,
    t.trainer_id,
    COALESCE(t.full_name, 'Unassigned') AS trainer_name,
    COALESCE(t.specialty, 'Self-Guided') AS trainer_specialty
FROM members m
INNER JOIN membership_plans p ON m.plan_id = p.plan_id
LEFT JOIN trainers t ON m.trainer_id = t.trainer_id;

CREATE OR REPLACE VIEW vw_monthly_revenue_summary AS
SELECT
    DATE_FORMAT(payment_date, '%Y-%m') AS billing_month,
    COUNT(payment_id) AS transaction_count,
    SUM(CASE WHEN payment_status = 'Completed' THEN amount ELSE 0 END) AS total_revenue,
    ROUND(AVG(CASE WHEN payment_status = 'Completed' THEN amount ELSE NULL END), 2) AS avg_ticket_size
FROM payments
GROUP BY DATE_FORMAT(payment_date, '%Y-%m')
ORDER BY billing_month DESC;

CREATE OR REPLACE VIEW vw_trainer_roster AS
SELECT
    t.trainer_id,
    t.full_name,
    t.email,
    t.phone,
    t.specialty,
    t.certification,
    t.experience_years,
    t.monthly_salary,
    t.status,
    t.hire_date,
    COUNT(m.member_id) AS assigned_members,
    SUM(CASE WHEN m.status = 'Active' THEN 1 ELSE 0 END) AS active_clients,
    COALESCE(SUM(p.amount), 0.00) AS attributed_revenue
FROM trainers t
LEFT JOIN members m ON t.trainer_id = m.trainer_id
LEFT JOIN payments p ON m.member_id = p.member_id AND p.payment_status = 'Completed'
GROUP BY
    t.trainer_id, t.full_name, t.email, t.phone, t.specialty,
    t.certification, t.experience_years, t.monthly_salary, t.status, t.hire_date;

CREATE OR REPLACE VIEW vw_daily_attendance_log AS
SELECT
    a.attendance_id,
    a.attendance_date,
    a.check_in_time,
    a.check_out_time,
    a.workout_zone,
    TIMESTAMPDIFF(MINUTE, a.check_in_time, COALESCE(a.check_out_time, NOW())) AS duration_minutes,
    m.member_id,
    m.member_code,
    m.full_name AS member_name,
    p.plan_name
FROM attendance a
INNER JOIN members m ON a.member_id = m.member_id
INNER JOIN membership_plans p ON m.plan_id = p.plan_id;

-- ----------------------------------------------------------------------------
-- STORED PROCEDURES
-- ----------------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_get_dashboard_kpis;
DROP PROCEDURE IF EXISTS sp_register_member_with_payment;
DROP PROCEDURE IF EXISTS sp_renew_membership;
DROP PROCEDURE IF EXISTS sp_mark_attendance;
DROP PROCEDURE IF EXISTS sp_expire_overdue_memberships;

DELIMITER $$

-- 1. Dashboard KPI Summary Procedure
CREATE PROCEDURE sp_get_dashboard_kpis()
BEGIN
    SELECT
        (SELECT COUNT(*) FROM members) AS total_members,
        (SELECT COUNT(*) FROM members WHERE status = 'Active') AS active_members,
        (SELECT COUNT(*) FROM trainers WHERE status = 'Active') AS active_trainers,
        (SELECT COALESCE(SUM(amount), 0.00)
         FROM payments
         WHERE payment_status = 'Completed'
           AND DATE_FORMAT(payment_date, '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m')) AS monthly_revenue,
        (SELECT COUNT(*) FROM attendance WHERE attendance_date = CURDATE()) AS today_checkins,
        (SELECT COUNT(*) FROM members WHERE status = 'Active' AND expiry_date BETWEEN CURDATE() AND DATE_ADD(CURDATE(), INTERVAL 7 DAY)) AS expiring_soon;
END$$

-- 2. Transactional Member Onboarding + Initial Payment
CREATE PROCEDURE sp_register_member_with_payment(
    IN p_member_code VARCHAR(20),
    IN p_full_name VARCHAR(120),
    IN p_email VARCHAR(150),
    IN p_phone VARCHAR(20),
    IN p_gender VARCHAR(20),
    IN p_age INT,
    IN p_fitness_goal VARCHAR(120),
    IN p_plan_id INT,
    IN p_trainer_id INT,
    IN p_payment_method VARCHAR(30),
    IN p_invoice_no VARCHAR(30)
)
BEGIN
    DECLARE v_duration INT;
    DECLARE v_price DECIMAL(10,2);
    DECLARE v_member_id INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT duration_days, price INTO v_duration, v_price
    FROM membership_plans
    WHERE plan_id = p_plan_id;

    INSERT INTO members (
        member_code, full_name, email, phone, gender, age,
        fitness_goal, plan_id, trainer_id, join_date, expiry_date, status
    ) VALUES (
        p_member_code, p_full_name, p_email, p_phone, p_gender, p_age,
        p_fitness_goal, p_plan_id, p_trainer_id, CURDATE(), DATE_ADD(CURDATE(), INTERVAL v_duration DAY), 'Active'
    );

    SET v_member_id = LAST_INSERT_ID();

    INSERT INTO payments (
        invoice_no, member_id, plan_id, amount, payment_method, payment_date, payment_status, notes
    ) VALUES (
        p_invoice_no, v_member_id, p_plan_id, v_price, p_payment_method, CURDATE(), 'Completed', 'Initial membership enrollment'
    );

    COMMIT;

    SELECT v_member_id AS new_member_id;
END$$

-- 3. Membership Renewal Procedure (Triggers trg_after_payment_insert)
CREATE PROCEDURE sp_renew_membership(
    IN p_member_id INT,
    IN p_plan_id INT,
    IN p_payment_method VARCHAR(30),
    IN p_invoice_no VARCHAR(30),
    IN p_notes VARCHAR(255)
)
BEGIN
    DECLARE v_price DECIMAL(10,2);

    SELECT price INTO v_price
    FROM membership_plans
    WHERE plan_id = p_plan_id;

    INSERT INTO payments (
        invoice_no, member_id, plan_id, amount, payment_method, payment_date, payment_status, notes
    ) VALUES (
        p_invoice_no, p_member_id, p_plan_id, v_price, p_payment_method, CURDATE(), 'Completed', COALESCE(p_notes, 'Membership renewal')
    );
END$$

-- 4. Attendance Check-In / Check-Out Procedure
CREATE PROCEDURE sp_mark_attendance(
    IN p_member_id INT,
    IN p_workout_zone VARCHAR(60)
)
BEGIN
    DECLARE v_existing_id INT DEFAULT NULL;

    SELECT attendance_id INTO v_existing_id
    FROM attendance
    WHERE member_id = p_member_id AND attendance_date = CURDATE()
    LIMIT 1;

    IF v_existing_id IS NULL THEN
        INSERT INTO attendance (member_id, attendance_date, check_in_time, workout_zone)
        VALUES (p_member_id, CURDATE(), NOW(), COALESCE(p_workout_zone, 'Main Floor'));
        SELECT 'checked_in' AS action_taken, LAST_INSERT_ID() AS attendance_id;
    ELSE
        UPDATE attendance
        SET check_out_time = NOW()
        WHERE attendance_id = v_existing_id AND check_out_time IS NULL;
        SELECT 'checked_out' AS action_taken, v_existing_id AS attendance_id;
    END IF;
END$$

-- 5. Batch Expiration Maintenance Procedure
CREATE PROCEDURE sp_expire_overdue_memberships()
BEGIN
    UPDATE members
    SET status = 'Expired'
    WHERE status = 'Active' AND expiry_date < CURDATE();
    SELECT ROW_COUNT() AS expired_count;
END$$

DELIMITER ;
