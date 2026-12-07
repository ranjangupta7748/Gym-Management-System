-- ============================================================================
-- FITZONE – Smart Gym Management System
-- Complete MySQL 8.0 / MariaDB Database Script (XAMPP / phpMyAdmin Ready)
-- File: gym_management/database/gym_management.sql
-- ============================================================================

CREATE DATABASE IF NOT EXISTS gym_management
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE gym_management;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS Audit_Logs;
DROP TABLE IF EXISTS Notifications;
DROP TABLE IF EXISTS Trainer_Assignments;
DROP TABLE IF EXISTS Diet_Plans;
DROP TABLE IF EXISTS Workout_Plans;
DROP TABLE IF EXISTS Attendance;
DROP TABLE IF EXISTS Payments;
DROP TABLE IF EXISTS Memberships;
DROP TABLE IF EXISTS Plans;
DROP TABLE IF EXISTS Trainers;
DROP TABLE IF EXISTS Members;
DROP TABLE IF EXISTS Admins;
SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================================
-- 1. ADMINS TABLE
-- ============================================================================
CREATE TABLE Admins (
    admin_id      INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(60)  NOT NULL UNIQUE,
    full_name     VARCHAR(120) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(40)  NOT NULL DEFAULT 'Super Admin',
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_admin_role CHECK (role IN ('Super Admin', 'Manager', 'Front Desk'))
) ENGINE=InnoDB;

-- ============================================================================
-- 2. MEMBERS TABLE
-- ============================================================================
CREATE TABLE Members (
    member_id         INT AUTO_INCREMENT PRIMARY KEY,
    member_code       VARCHAR(20)  NOT NULL UNIQUE,
    full_name         VARCHAR(120) NOT NULL,
    age               INT          NOT NULL,
    gender            VARCHAR(20)  NOT NULL,
    phone             VARCHAR(20)  NOT NULL UNIQUE,
    email             VARCHAR(150) NOT NULL UNIQUE,
    address           VARCHAR(255) NOT NULL,
    joining_date      DATE         NOT NULL,
    membership_status VARCHAR(20)  NOT NULL DEFAULT 'Active',
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_member_age    CHECK (age BETWEEN 14 AND 100),
    CONSTRAINT chk_member_gender CHECK (gender IN ('Male', 'Female', 'Other')),
    CONSTRAINT chk_member_status CHECK (membership_status IN ('Active', 'Expired', 'Pending'))
) ENGINE=InnoDB;

-- ============================================================================
-- 3. TRAINERS TABLE
-- ============================================================================
CREATE TABLE Trainers (
    trainer_id       INT AUTO_INCREMENT PRIMARY KEY,
    full_name        VARCHAR(120)  NOT NULL,
    specialization   VARCHAR(120)  NOT NULL,
    experience_years INT           NOT NULL DEFAULT 1,
    phone            VARCHAR(20)   NOT NULL UNIQUE,
    email            VARCHAR(150)  NOT NULL UNIQUE,
    monthly_salary   DECIMAL(10,2) NOT NULL DEFAULT 25000.00,
    photo_url        VARCHAR(255)  NULL,
    status           VARCHAR(20)   NOT NULL DEFAULT 'Active',
    hire_date        DATE          NOT NULL,
    CONSTRAINT chk_trainer_exp    CHECK (experience_years >= 0 AND experience_years <= 50),
    CONSTRAINT chk_trainer_salary CHECK (monthly_salary >= 0),
    CONSTRAINT chk_trainer_status CHECK (status IN ('Active', 'On Leave', 'Inactive'))
) ENGINE=InnoDB;

-- ============================================================================
-- 4. PLANS TABLE
-- ============================================================================
CREATE TABLE Plans (
    plan_id         INT AUTO_INCREMENT PRIMARY KEY,
    plan_name       VARCHAR(80)   NOT NULL UNIQUE,
    duration_months INT           NOT NULL,
    duration_days   INT           NOT NULL,
    price           DECIMAL(10,2) NOT NULL,
    description     VARCHAR(255)  NOT NULL,
    image_url       VARCHAR(255)  NULL,
    is_active       TINYINT(1)    NOT NULL DEFAULT 1,
    CONSTRAINT chk_plan_months CHECK (duration_months > 0),
    CONSTRAINT chk_plan_days   CHECK (duration_days > 0),
    CONSTRAINT chk_plan_price  CHECK (price > 0)
) ENGINE=InnoDB;

-- ============================================================================
-- 5. MEMBERSHIPS TABLE
-- ============================================================================
CREATE TABLE Memberships (
    membership_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id     INT         NOT NULL,
    plan_id       INT         NOT NULL,
    start_date    DATE        NOT NULL,
    expiry_date   DATE        NOT NULL,
    status        VARCHAR(20) NOT NULL DEFAULT 'Active',
    created_at    TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_ms_member FOREIGN KEY (member_id) REFERENCES Members(member_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_ms_plan   FOREIGN KEY (plan_id)   REFERENCES Plans(plan_id)     ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_ms_dates CHECK (expiry_date >= start_date),
    CONSTRAINT chk_ms_status CHECK (status IN ('Active', 'Expired', 'Renewed'))
) ENGINE=InnoDB;

-- ============================================================================
-- 6. PAYMENTS TABLE
-- ============================================================================
CREATE TABLE Payments (
    payment_id     INT AUTO_INCREMENT PRIMARY KEY,
    transaction_id VARCHAR(40)   NOT NULL UNIQUE,
    member_id      INT           NOT NULL,
    membership_id  INT           NULL,
    plan_id        INT           NOT NULL,
    amount         DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(30)   NOT NULL,
    payment_date   DATE          NOT NULL,
    payment_status VARCHAR(20)   NOT NULL DEFAULT 'Completed',
    notes          VARCHAR(255)  NULL,
    created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_pay_member     FOREIGN KEY (member_id)     REFERENCES Members(member_id)         ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_pay_membership FOREIGN KEY (membership_id) REFERENCES Memberships(membership_id) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_pay_plan       FOREIGN KEY (plan_id)       REFERENCES Plans(plan_id)             ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT chk_pay_amount    CHECK (amount > 0),
    CONSTRAINT chk_pay_method    CHECK (payment_method IN ('UPI', 'Card', 'Cash', 'NetBanking')),
    CONSTRAINT chk_pay_status    CHECK (payment_status IN ('Completed', 'Pending', 'Failed', 'Refunded'))
) ENGINE=InnoDB;

-- ============================================================================
-- 7. ATTENDANCE TABLE
-- ============================================================================
CREATE TABLE Attendance (
    attendance_id   INT AUTO_INCREMENT PRIMARY KEY,
    member_id       INT         NOT NULL,
    attendance_date DATE        NOT NULL,
    check_in_time   TIME        NOT NULL,
    check_out_time  TIME        NULL,
    workout_zone    VARCHAR(60) NOT NULL DEFAULT 'Strength Floor',
    CONSTRAINT fk_att_member FOREIGN KEY (member_id) REFERENCES Members(member_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT uq_att_member_date UNIQUE (member_id, attendance_date),
    CONSTRAINT chk_att_time CHECK (check_out_time IS NULL OR check_out_time >= check_in_time)
) ENGINE=InnoDB;

-- ============================================================================
-- 8. WORKOUT_PLANS TABLE
-- ============================================================================
CREATE TABLE Workout_Plans (
    workout_id       INT AUTO_INCREMENT PRIMARY KEY,
    member_id        INT          NOT NULL,
    trainer_id       INT          NULL,
    plan_title       VARCHAR(120) NOT NULL,
    day_of_week      VARCHAR(20)  NOT NULL,
    exercises        TEXT         NOT NULL,
    duration_minutes INT          NOT NULL DEFAULT 60,
    image_url        VARCHAR(255) NULL,
    CONSTRAINT fk_wp_member  FOREIGN KEY (member_id)  REFERENCES Members(member_id)   ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_wp_trainer FOREIGN KEY (trainer_id) REFERENCES Trainers(trainer_id) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT chk_wp_day    CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
    CONSTRAINT chk_wp_dur    CHECK (duration_minutes BETWEEN 15 AND 240)
) ENGINE=InnoDB;

-- ============================================================================
-- 9. DIET_PLANS TABLE
-- ============================================================================
CREATE TABLE Diet_Plans (
    diet_id       INT AUTO_INCREMENT PRIMARY KEY,
    member_id     INT          NOT NULL,
    plan_title    VARCHAR(120) NOT NULL,
    meal_slot     VARCHAR(40)  NOT NULL,
    food_items    TEXT         NOT NULL,
    calories      INT          NOT NULL,
    protein_grams INT          NOT NULL,
    CONSTRAINT fk_dp_member FOREIGN KEY (member_id) REFERENCES Members(member_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_dp_meal  CHECK (meal_slot IN ('Breakfast', 'Lunch', 'Pre-Workout', 'Post-Workout', 'Dinner')),
    CONSTRAINT chk_dp_cal   CHECK (calories > 0),
    CONSTRAINT chk_dp_prot  CHECK (protein_grams >= 0)
) ENGINE=InnoDB;

-- ============================================================================
-- 10. TRAINER_ASSIGNMENTS TABLE
-- ============================================================================
CREATE TABLE Trainer_Assignments (
    assignment_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id     INT          NOT NULL,
    trainer_id    INT          NOT NULL,
    assigned_date DATE         NOT NULL,
    goal_notes    VARCHAR(255) NULL,
    is_active     TINYINT(1)   NOT NULL DEFAULT 1,
    CONSTRAINT fk_ta_member  FOREIGN KEY (member_id)  REFERENCES Members(member_id)   ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_ta_trainer FOREIGN KEY (trainer_id) REFERENCES Trainers(trainer_id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ============================================================================
-- 11. NOTIFICATIONS TABLE
-- ============================================================================
CREATE TABLE Notifications (
    notification_id INT AUTO_INCREMENT PRIMARY KEY,
    member_id       INT          NULL,
    title           VARCHAR(120) NOT NULL,
    message         VARCHAR(255) NOT NULL,
    type            VARCHAR(30)  NOT NULL DEFAULT 'Reminder',
    is_read         TINYINT(1)   NOT NULL DEFAULT 0,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_notif_member FOREIGN KEY (member_id) REFERENCES Members(member_id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT chk_notif_type  CHECK (type IN ('Expiry', 'Payment', 'Reminder', 'System'))
) ENGINE=InnoDB;

-- ============================================================================
-- 12. AUDIT_LOGS TABLE (Populated automatically via SQL Triggers)
-- ============================================================================
CREATE TABLE Audit_Logs (
    log_id       INT AUTO_INCREMENT PRIMARY KEY,
    table_name   VARCHAR(50)  NOT NULL,
    action_type  VARCHAR(20)  NOT NULL,
    record_id    INT          NOT NULL,
    details      VARCHAR(255) NOT NULL,
    performed_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_audit_action CHECK (action_type IN ('INSERT', 'UPDATE', 'DELETE'))
) ENGINE=InnoDB;

-- ============================================================================
-- SQL TRIGGERS (Section 13.A + 13.H Assertion-like Integrity Rules)
-- ============================================================================
DELIMITER $$

-- Trigger 1 & 2: Prevent duplicate daily attendance & prevent attendance for expired memberships
CREATE TRIGGER trg_before_attendance_insert
BEFORE INSERT ON Attendance
FOR EACH ROW
BEGIN
    DECLARE v_status VARCHAR(20);
    DECLARE v_active_ms INT DEFAULT 0;
    DECLARE v_dup_count INT DEFAULT 0;

    SELECT COUNT(*) INTO v_dup_count
    FROM Attendance
    WHERE member_id = NEW.member_id AND attendance_date = NEW.attendance_date;

    IF v_dup_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Duplicate attendance denied: Member already checked in today.';
    END IF;

    SELECT membership_status INTO v_status FROM Members WHERE member_id = NEW.member_id;

    SELECT COUNT(*) INTO v_active_ms
    FROM Memberships
    WHERE member_id = NEW.member_id
      AND status = 'Active'
      AND expiry_date >= NEW.attendance_date;

    IF v_status <> 'Active' OR v_active_ms = 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Attendance denied: Membership has expired or is inactive.';
    END IF;
END$$

-- Trigger 3: Prevent invalid payment amounts (Assertion-like guard)
CREATE TRIGGER trg_before_payment_insert
BEFORE INSERT ON Payments
FOR EACH ROW
BEGIN
    IF NEW.amount <= 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Invalid payment: Amount must be greater than zero.';
    END IF;
END$$

-- Trigger 4: Automatically update membership status & notify on Completed payment
CREATE TRIGGER trg_after_payment_insert
AFTER INSERT ON Payments
FOR EACH ROW
BEGIN
    IF NEW.payment_status = 'Completed' THEN
        UPDATE Members SET membership_status = 'Active' WHERE member_id = NEW.member_id;

        INSERT INTO Audit_Logs (table_name, action_type, record_id, details)
        VALUES ('Payments', 'INSERT', NEW.payment_id,
                CONCAT('Payment ', NEW.transaction_id, ' of INR ', NEW.amount, ' verified for Member #', NEW.member_id));

        INSERT INTO Notifications (member_id, title, message, type)
        VALUES (NEW.member_id, 'Payment Confirmed',
                CONCAT('Receipt ', NEW.transaction_id, ' (INR ', NEW.amount, ') processed.'), 'Payment');
    END IF;
END$$

-- Trigger 5: Audit log on Member status update
CREATE TRIGGER trg_after_member_update
AFTER UPDATE ON Members
FOR EACH ROW
BEGIN
    IF OLD.membership_status <> NEW.membership_status THEN
        INSERT INTO Audit_Logs (table_name, action_type, record_id, details)
        VALUES ('Members', 'UPDATE', NEW.member_id,
                CONCAT('Member ', NEW.member_code, ' status changed from ', OLD.membership_status, ' to ', NEW.membership_status));
    END IF;
END$$

-- Trigger 6: Audit log on Member deletion
CREATE TRIGGER trg_after_member_delete
AFTER DELETE ON Members
FOR EACH ROW
BEGIN
    INSERT INTO Audit_Logs (table_name, action_type, record_id, details)
    VALUES ('Members', 'DELETE', OLD.member_id,
            CONCAT('Deleted member ', OLD.member_code, ' (', OLD.full_name, ')'));
END$$

DELIMITER ;

-- ============================================================================
-- SQL VIEWS (Section 13.B)
-- ============================================================================
CREATE OR REPLACE VIEW vw_active_members AS
SELECT m.member_id, m.member_code, m.full_name, m.age, m.gender, m.phone, m.email,
       m.joining_date, m.membership_status,
       p.plan_name, p.price AS plan_price, ms.start_date, ms.expiry_date,
       DATEDIFF(ms.expiry_date, CURDATE()) AS days_remaining
FROM Members m
INNER JOIN Memberships ms ON m.member_id = ms.member_id AND ms.status = 'Active'
INNER JOIN Plans p ON ms.plan_id = p.plan_id
WHERE m.membership_status = 'Active';

CREATE OR REPLACE VIEW vw_expired_members AS
SELECT m.member_id, m.member_code, m.full_name, m.phone, m.email,
       p.plan_name, MAX(ms.expiry_date) AS last_expiry_date
FROM Members m
LEFT JOIN Memberships ms ON m.member_id = ms.member_id
LEFT JOIN Plans p ON ms.plan_id = p.plan_id
WHERE m.membership_status = 'Expired'
GROUP BY m.member_id, m.member_code, m.full_name, m.phone, m.email, p.plan_name;

CREATE OR REPLACE VIEW vw_member_payment_history AS
SELECT pay.payment_id, pay.transaction_id, pay.amount, pay.payment_method,
       pay.payment_date, pay.payment_status, pay.notes,
       m.member_id, m.member_code, m.full_name, p.plan_name
FROM Payments pay
INNER JOIN Members m ON pay.member_id = m.member_id
INNER JOIN Plans p ON pay.plan_id = p.plan_id;

CREATE OR REPLACE VIEW vw_trainer_member_details AS
SELECT t.trainer_id, t.full_name AS trainer_name, t.specialization, t.experience_years,
       m.member_id, m.member_code, m.full_name AS member_name, m.membership_status,
       ta.assigned_date, ta.goal_notes
FROM Trainers t
LEFT JOIN Trainer_Assignments ta ON t.trainer_id = ta.trainer_id AND ta.is_active = 1
LEFT JOIN Members m ON ta.member_id = m.member_id;

CREATE OR REPLACE VIEW vw_monthly_revenue AS
SELECT DATE_FORMAT(payment_date, '%Y-%m') AS billing_month,
       COUNT(payment_id) AS total_transactions,
       SUM(CASE WHEN payment_status = 'Completed' THEN amount ELSE 0 END) AS monthly_revenue,
       ROUND(AVG(CASE WHEN payment_status = 'Completed' THEN amount END), 2) AS avg_payment
FROM Payments
GROUP BY DATE_FORMAT(payment_date, '%Y-%m')
ORDER BY billing_month ASC;

-- ============================================================================
-- STORED PROCEDURES (Section 13.C + 13.G Transactions)
-- ============================================================================
DELIMITER $$

CREATE PROCEDURE sp_register_member(
    IN p_member_code VARCHAR(20),
    IN p_full_name VARCHAR(120),
    IN p_age INT,
    IN p_gender VARCHAR(20),
    IN p_phone VARCHAR(20),
    IN p_email VARCHAR(150),
    IN p_address VARCHAR(255),
    IN p_plan_id INT,
    IN p_trainer_id INT,
    IN p_payment_method VARCHAR(30),
    IN p_transaction_id VARCHAR(40)
)
BEGIN
    DECLARE v_days INT;
    DECLARE v_price DECIMAL(10,2);
    DECLARE v_member_id INT;
    DECLARE v_ms_id INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT duration_days, price INTO v_days, v_price FROM Plans WHERE plan_id = p_plan_id;

    INSERT INTO Members (member_code, full_name, age, gender, phone, email, address, joining_date, membership_status)
    VALUES (p_member_code, p_full_name, p_age, p_gender, p_phone, p_email, p_address, CURDATE(), 'Active');

    SET v_member_id = LAST_INSERT_ID();

    INSERT INTO Memberships (member_id, plan_id, start_date, expiry_date, status)
    VALUES (v_member_id, p_plan_id, CURDATE(), DATE_ADD(CURDATE(), INTERVAL v_days DAY), 'Active');

    SET v_ms_id = LAST_INSERT_ID();

    INSERT INTO Payments (transaction_id, member_id, membership_id, plan_id, amount, payment_method, payment_date, payment_status, notes)
    VALUES (p_transaction_id, v_member_id, v_ms_id, p_plan_id, v_price, p_payment_method, CURDATE(), 'Completed', 'New Member Enrollment');

    IF p_trainer_id IS NOT NULL AND p_trainer_id > 0 THEN
        INSERT INTO Trainer_Assignments (member_id, trainer_id, assigned_date, goal_notes, is_active)
        VALUES (v_member_id, p_trainer_id, CURDATE(), 'Initial coaching onboarding', 1);
    END IF;

    COMMIT;
    SELECT v_member_id AS new_member_id;
END$$

CREATE PROCEDURE sp_renew_membership(
    IN p_member_id INT,
    IN p_plan_id INT,
    IN p_payment_method VARCHAR(30),
    IN p_transaction_id VARCHAR(40)
)
BEGIN
    DECLARE v_days INT;
    DECLARE v_price DECIMAL(10,2);
    DECLARE v_base_date DATE;
    DECLARE v_ms_id INT;

    DECLARE EXIT HANDLER FOR SQLEXCEPTION
    BEGIN
        ROLLBACK;
        RESIGNAL;
    END;

    START TRANSACTION;

    SELECT duration_days, price INTO v_days, v_price FROM Plans WHERE plan_id = p_plan_id;

    SELECT COALESCE(MAX(expiry_date), CURDATE()) INTO v_base_date
    FROM Memberships WHERE member_id = p_member_id;

    IF v_base_date < CURDATE() THEN
        SET v_base_date = CURDATE();
    END IF;

    UPDATE Memberships SET status = 'Renewed' WHERE member_id = p_member_id AND status = 'Active';

    INSERT INTO Memberships (member_id, plan_id, start_date, expiry_date, status)
    VALUES (p_member_id, p_plan_id, CURDATE(), DATE_ADD(v_base_date, INTERVAL v_days DAY), 'Active');

    SET v_ms_id = LAST_INSERT_ID();

    INSERT INTO Payments (transaction_id, member_id, membership_id, plan_id, amount, payment_method, payment_date, payment_status, notes)
    VALUES (p_transaction_id, p_member_id, v_ms_id, p_plan_id, v_price, p_payment_method, CURDATE(), 'Completed', 'Membership Renewal');

    COMMIT;
END$$

CREATE PROCEDURE sp_get_member_details(IN p_member_id INT)
BEGIN
    SELECT * FROM Members WHERE member_id = p_member_id;
    SELECT ms.*, p.plan_name, p.price FROM Memberships ms INNER JOIN Plans p ON ms.plan_id = p.plan_id WHERE ms.member_id = p_member_id ORDER BY ms.start_date DESC;
    SELECT * FROM vw_member_payment_history WHERE member_id = p_member_id ORDER BY payment_date DESC;
    SELECT * FROM Attendance WHERE member_id = p_member_id ORDER BY attendance_date DESC LIMIT 30;
END$$

CREATE PROCEDURE sp_generate_payment_report(IN p_from_date DATE, IN p_to_date DATE)
BEGIN
    SELECT * FROM vw_member_payment_history
    WHERE payment_date BETWEEN p_from_date AND p_to_date
    ORDER BY payment_date DESC;

    SELECT COUNT(*) AS total_invoices, SUM(amount) AS total_amount, AVG(amount) AS avg_amount, MAX(amount) AS max_amount, MIN(amount) AS min_amount
    FROM Payments
    WHERE payment_status = 'Completed' AND payment_date BETWEEN p_from_date AND p_to_date;
END$$

DELIMITER ;

-- ============================================================================
-- SAMPLE SEED DATA FOR DEMONSTRATION
-- ============================================================================
-- Default admin: username = admin | password = admin123 (bcrypt hash)
INSERT INTO Admins (username, full_name, email, password_hash, role) VALUES
('admin', 'Aarav Kulkarni', 'admin@fitzone.in', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Super Admin');

INSERT INTO Plans (plan_name, duration_months, duration_days, price, description, image_url) VALUES
('Monthly Plan',      1,  30,  1000.00, 'Full access to strength floor, cardio studio, and locker amenities for 30 days.', 'images/workout_cardio.jpg'),
('Quarterly Plan',    3,  90,  2500.00, '90-day unrestricted training plus monthly body composition assessment.', 'images/workout_strength.jpg'),
('Half-Yearly Plan',  6,  180, 4500.00, '180-day priority floor access, group HIIT sessions, and diet consultation.', 'images/dashboard_banner.jpg'),
('Yearly Plan',       12, 365, 8000.00, '365-day all-access elite pass with custom workout & nutrition programming.', 'images/hero_landing.jpg');

INSERT INTO Trainers (full_name, specialization, experience_years, phone, email, monthly_salary, photo_url, status, hire_date) VALUES
('Marcus Vance',   'Strength & Powerlifting',  8, '+91-98100-10001', 'marcus@fitzone.in', 45000.00, 'images/trainer_marcus.jpg', 'Active', '2022-03-14'),
('Elena Rostova',  'HIIT & Athletic Mobility', 6, '+91-98100-10002', 'elena@fitzone.in',  40000.00, 'images/trainer_elena.jpg',  'Active', '2023-01-10'),
('Dev Patel',      'Functional & Nutrition',   5, '+91-98100-10003', 'dev@fitzone.in',    38000.00, 'images/trainer_dev.jpg',    'Active', '2023-08-22'),
('Sora Takahashi', 'Olympic Lifting',          7, '+91-98100-10004', 'sora@fitzone.in',   42000.00, 'images/trainer_sora.jpg',   'Active', '2022-11-05');

INSERT INTO Members (member_code, full_name, age, gender, phone, email, address, joining_date, membership_status) VALUES
('FZ-1001', 'Rohan Mehta',      26, 'Male',   '+91-98201-20001', 'rohan.mehta@example.in',  'Indiranagar, Bengaluru',  DATE_SUB(CURDATE(), INTERVAL 40 DAY),  'Active'),
('FZ-1002', 'Ananya Iyer',      29, 'Female', '+91-98201-20002', 'ananya.iyer@example.in',  'Koramangala, Bengaluru',  DATE_SUB(CURDATE(), INTERVAL 120 DAY), 'Active'),
('FZ-1003', 'Vikram Rathore',   34, 'Male',   '+91-98201-20003', 'vikram.r@example.in',     'Bandra West, Mumbai',     DATE_SUB(CURDATE(), INTERVAL 85 DAY),  'Active'),
('FZ-1004', 'Nadia Al-Mansoor', 24, 'Female', '+91-98201-20004', 'nadia.am@example.in',     'Jubilee Hills, Hyderabad',DATE_SUB(CURDATE(), INTERVAL 60 DAY),  'Active'),
('FZ-1005', 'Lucas Moreau',     31, 'Male',   '+91-98201-20005', 'lucas.m@example.in',      'Koregaon Park, Pune',     DATE_SUB(CURDATE(), INTERVAL 45 DAY),  'Expired'),
('FZ-1006', 'Priya Nair',       27, 'Female', '+91-98201-20006', 'priya.nair@example.in',   'Vasant Kunj, New Delhi',  DATE_SUB(CURDATE(), INTERVAL 25 DAY),  'Active'),
('FZ-1007', 'Kabir Sharma',     22, 'Male',   '+91-98201-20007', 'kabir.s@example.in',      'Salt Lake, Kolkata',      DATE_SUB(CURDATE(), INTERVAL 15 DAY),  'Active'),
('FZ-1008', 'Meera Deshmukh',   30, 'Female', '+91-98201-20008', 'meera.d@example.in',      'Aundh, Pune',             DATE_SUB(CURDATE(), INTERVAL 70 DAY),  'Expired');

INSERT INTO Memberships (member_id, plan_id, start_date, expiry_date, status) VALUES
(1, 3, DATE_SUB(CURDATE(), INTERVAL 40 DAY),  DATE_ADD(CURDATE(), INTERVAL 140 DAY), 'Active'),
(2, 4, DATE_SUB(CURDATE(), INTERVAL 120 DAY), DATE_ADD(CURDATE(), INTERVAL 245 DAY), 'Active'),
(3, 2, DATE_SUB(CURDATE(), INTERVAL 85 DAY),  DATE_ADD(CURDATE(), INTERVAL 5 DAY),   'Active'),
(4, 3, DATE_SUB(CURDATE(), INTERVAL 60 DAY),  DATE_ADD(CURDATE(), INTERVAL 120 DAY), 'Active'),
(5, 1, DATE_SUB(CURDATE(), INTERVAL 45 DAY),  DATE_SUB(CURDATE(), INTERVAL 15 DAY),  'Expired'),
(6, 2, DATE_SUB(CURDATE(), INTERVAL 25 DAY),  DATE_ADD(CURDATE(), INTERVAL 65 DAY),  'Active'),
(7, 4, DATE_SUB(CURDATE(), INTERVAL 15 DAY),  DATE_ADD(CURDATE(), INTERVAL 350 DAY), 'Active'),
(8, 1, DATE_SUB(CURDATE(), INTERVAL 70 DAY),  DATE_SUB(CURDATE(), INTERVAL 40 DAY),  'Expired');

INSERT INTO Payments (transaction_id, member_id, membership_id, plan_id, amount, payment_method, payment_date, payment_status, notes) VALUES
('TXN-FZ-2601', 2, 2, 4, 8000.00, 'NetBanking', DATE_SUB(CURDATE(), INTERVAL 120 DAY), 'Completed', 'Yearly Elite Enrollment'),
('TXN-FZ-2602', 3, 3, 2, 2500.00, 'UPI',        DATE_SUB(CURDATE(), INTERVAL 85 DAY),  'Completed', 'Quarterly Plan'),
('TXN-FZ-2603', 8, 8, 1, 1000.00, 'Cash',       DATE_SUB(CURDATE(), INTERVAL 70 DAY),  'Completed', 'Monthly Plan'),
('TXN-FZ-2604', 4, 4, 3, 4500.00, 'Card',       DATE_SUB(CURDATE(), INTERVAL 60 DAY),  'Completed', 'Half-Yearly Plan'),
('TXN-FZ-2605', 5, 5, 1, 1000.00, 'UPI',        DATE_SUB(CURDATE(), INTERVAL 45 DAY),  'Completed', 'Monthly Plan'),
('TXN-FZ-2606', 1, 1, 3, 4500.00, 'Card',       DATE_SUB(CURDATE(), INTERVAL 40 DAY),  'Completed', 'Half-Yearly Plan'),
('TXN-FZ-2607', 6, 6, 2, 2500.00, 'UPI',        DATE_SUB(CURDATE(), INTERVAL 25 DAY),  'Completed', 'Quarterly Plan'),
('TXN-FZ-2608', 7, 7, 4, 8000.00, 'Card',       DATE_SUB(CURDATE(), INTERVAL 15 DAY),  'Completed', 'Yearly Elite Enrollment');

-- Keep expired members explicitly Expired after historical payment inserts
UPDATE Members SET membership_status = 'Expired' WHERE member_id IN (5, 8);

INSERT INTO Trainer_Assignments (member_id, trainer_id, assigned_date, goal_notes, is_active) VALUES
(1, 1, DATE_SUB(CURDATE(), INTERVAL 40 DAY), 'Hypertrophy & deadlift progression', 1),
(2, 2, DATE_SUB(CURDATE(), INTERVAL 120 DAY),'Marathon stamina & core', 1),
(3, 3, DATE_SUB(CURDATE(), INTERVAL 85 DAY), 'Metabolic fat loss', 1),
(4, 1, DATE_SUB(CURDATE(), INTERVAL 60 DAY), 'Barbell squat strength', 1),
(6, 2, DATE_SUB(CURDATE(), INTERVAL 25 DAY), 'HIIT conditioning', 1),
(7, 4, DATE_SUB(CURDATE(), INTERVAL 15 DAY), 'Olympic clean & jerk', 1);

INSERT INTO Attendance (member_id, attendance_date, check_in_time, check_out_time, workout_zone) VALUES
(1, CURDATE(), '06:30:00', '07:50:00', 'Strength Floor'),
(2, CURDATE(), '07:15:00', NULL,       'Turf & Conditioning'),
(4, CURDATE(), '08:05:00', NULL,       'Power Racks'),
(6, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '17:30:00', '18:45:00', 'HIIT Studio'),
(7, DATE_SUB(CURDATE(), INTERVAL 1 DAY), '18:00:00', '19:20:00', 'Olympic Platforms');

INSERT INTO Workout_Plans (member_id, trainer_id, plan_title, day_of_week, exercises, duration_minutes, image_url) VALUES
(1, 1, 'Upper Body Hypertrophy', 'Monday',    'Bench Press 4x8, Bent-Over Row 4x10, Overhead Press 3x10, Face Pulls 3x15', 65, 'images/workout_strength.jpg'),
(1, 1, 'Lower Body Power',       'Wednesday', 'Back Squat 5x5, Romanian Deadlift 4x8, Walking Lunges 3x12, Plank 3x60s', 70, 'images/workout_strength.jpg'),
(2, 2, 'HIIT Engine & Turf',     'Tuesday',   'Battle Ropes 6x30s, Sled Push 5x25m, Box Jumps 4x12, Kettlebell Swings 4x20', 50, 'images/workout_cardio.jpg'),
(4, 1, 'Powerlifting Peaking',   'Friday',    'Deadlift 5x3, Pause Squat 4x4, Weighted Dips 4x8, Farmers Walk 4x40m', 75, 'images/workout_strength.jpg');

INSERT INTO Diet_Plans (member_id, plan_title, meal_slot, food_items, calories, protein_grams) VALUES
(1, 'Lean Muscle Gain',    'Breakfast',    '4 Egg Whites + 2 Whole Eggs, 60g Oats, Almonds, Black Coffee', 540, 38),
(1, 'Lean Muscle Gain',    'Lunch',        '200g Grilled Chicken Breast, 150g Brown Rice, Steamed Broccoli', 650, 52),
(2, 'Endurance Fuel',      'Pre-Workout',  'Banana, Peanut Butter Toast, Electrolyte Hydration', 320, 10),
(4, 'Strength Performance','Post-Workout', 'Whey Isolate Scoop, Sweet Potato Mash, 180g Paneer/Tofu', 590, 46);

INSERT INTO Notifications (member_id, title, message, type) VALUES
(3, 'Membership Expiring Soon', 'Vikram Rathore (FZ-1003) expires in 5 days.', 'Expiry'),
(5, 'Membership Expired', 'Lucas Moreau (FZ-1005) plan has expired. Follow up for renewal.', 'Expiry'),
(8, 'Membership Expired', 'Meera Deshmukh (FZ-1008) plan has expired.', 'Expiry');

-- ============================================================================
-- DEMONSTRATION QUERIES FOR COLLEGE DBMS EVALUATION
-- (JOINS, AGGREGATES, NESTED SUBQUERIES)
-- ============================================================================
-- 1. INNER JOIN: Active members with current plan & expiry
SELECT m.member_code, m.full_name, p.plan_name, ms.expiry_date
FROM Members m
INNER JOIN Memberships ms ON m.member_id = ms.member_id AND ms.status = 'Active'
INNER JOIN Plans p ON ms.plan_id = p.plan_id;

-- 2. LEFT JOIN: All trainers including coaches with zero assigned members
SELECT t.full_name, t.specialization, COUNT(ta.member_id) AS assigned_count
FROM Trainers t
LEFT JOIN Trainer_Assignments ta ON t.trainer_id = ta.trainer_id AND ta.is_active = 1
GROUP BY t.trainer_id, t.full_name, t.specialization;

-- 3. RIGHT JOIN: All plans and their payment counts
SELECT p.plan_name, COUNT(pay.payment_id) AS payment_count, COALESCE(SUM(pay.amount), 0) AS revenue
FROM Payments pay
RIGHT JOIN Plans p ON pay.plan_id = p.plan_id
GROUP BY p.plan_id, p.plan_name;

-- 4. AGGREGATE FUNCTIONS (COUNT, SUM, AVG, MAX, MIN)
SELECT COUNT(*) AS total_payments, SUM(amount) AS total_revenue,
       ROUND(AVG(amount), 2) AS avg_payment, MAX(amount) AS highest_payment, MIN(amount) AS lowest_payment
FROM Payments WHERE payment_status = 'Completed';

-- 5. NESTED QUERY: Members with payments above overall average payment
SELECT m.member_code, m.full_name, pay.amount
FROM Members m
INNER JOIN Payments pay ON m.member_id = pay.member_id
WHERE pay.amount > (SELECT AVG(amount) FROM Payments WHERE payment_status = 'Completed');

-- 6. NESTED QUERY: Members who have NEVER attended
SELECT member_code, full_name, phone
FROM Members
WHERE member_id NOT IN (SELECT DISTINCT member_id FROM Attendance);

-- 7. NESTED QUERY: Member(s) with the highest attendance count
SELECT m.member_code, m.full_name, COUNT(a.attendance_id) AS total_visits
FROM Members m
INNER JOIN Attendance a ON m.member_id = a.member_id
GROUP BY m.member_id, m.member_code, m.full_name
HAVING COUNT(a.attendance_id) = (
    SELECT MAX(visit_count) FROM (
        SELECT COUNT(*) AS visit_count FROM Attendance GROUP BY member_id
    ) AS visit_summary
);
