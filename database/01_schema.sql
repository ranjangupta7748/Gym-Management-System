-- ============================================================================
-- FITZONE Gym Management System - MySQL 8.0 Schema
-- File: database/01_schema.sql
-- Demonstrates: PRIMARY KEY, FOREIGN KEY, NOT NULL, UNIQUE, CHECK Constraints
-- ============================================================================

CREATE DATABASE IF NOT EXISTS fitzone_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE fitzone_db;

-- Drop in reverse dependency order for clean re-initialization
DROP TABLE IF EXISTS audit_logs;
DROP TABLE IF EXISTS attendance;
DROP TABLE IF EXISTS payments;
DROP TABLE IF EXISTS members;
DROP TABLE IF EXISTS membership_plans;
DROP TABLE IF EXISTS trainers;
DROP TABLE IF EXISTS admins;

-- ----------------------------------------------------------------------------
-- 1. ADMINS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE admins (
    admin_id      INT AUTO_INCREMENT PRIMARY KEY,
    username      VARCHAR(60)  NOT NULL UNIQUE,
    full_name     VARCHAR(120) NOT NULL,
    email         VARCHAR(150) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role          VARCHAR(30)  NOT NULL DEFAULT 'Super Admin',
    created_at    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_admin_role CHECK (role IN ('Super Admin', 'Manager', 'Front Desk'))
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. TRAINERS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE trainers (
    trainer_id       INT AUTO_INCREMENT PRIMARY KEY,
    full_name        VARCHAR(120)  NOT NULL,
    email            VARCHAR(150)  NOT NULL UNIQUE,
    phone            VARCHAR(20)   NOT NULL UNIQUE,
    specialty        VARCHAR(100)  NOT NULL,
    certification    VARCHAR(120)  NOT NULL,
    experience_years INT           NOT NULL DEFAULT 1,
    monthly_salary   DECIMAL(10,2) NOT NULL,
    status           VARCHAR(20)   NOT NULL DEFAULT 'Active',
    hire_date        DATE          NOT NULL,
    avatar_url       VARCHAR(255)  NULL,
    created_at       TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_trainer_exp    CHECK (experience_years >= 0 AND experience_years <= 50),
    CONSTRAINT chk_trainer_salary CHECK (monthly_salary >= 0),
    CONSTRAINT chk_trainer_status CHECK (status IN ('Active', 'On Leave', 'Inactive'))
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. MEMBERSHIP PLANS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE membership_plans (
    plan_id        INT AUTO_INCREMENT PRIMARY KEY,
    plan_name      VARCHAR(80)   NOT NULL UNIQUE,
    description    VARCHAR(255)  NOT NULL,
    duration_days  INT           NOT NULL,
    price          DECIMAL(10,2) NOT NULL,
    includes_pt    BOOLEAN       NOT NULL DEFAULT FALSE,
    max_freeze_days INT          NOT NULL DEFAULT 7,
    is_active      BOOLEAN       NOT NULL DEFAULT TRUE,
    created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_plan_duration CHECK (duration_days > 0 AND duration_days <= 1095),
    CONSTRAINT chk_plan_price    CHECK (price > 0),
    CONSTRAINT chk_plan_freeze   CHECK (max_freeze_days >= 0)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. MEMBERS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE members (
    member_id         INT AUTO_INCREMENT PRIMARY KEY,
    member_code       VARCHAR(20)  NOT NULL UNIQUE,
    full_name         VARCHAR(120) NOT NULL,
    email             VARCHAR(150) NOT NULL UNIQUE,
    phone             VARCHAR(20)  NOT NULL UNIQUE,
    gender            VARCHAR(20)  NOT NULL,
    age               INT          NOT NULL,
    fitness_goal      VARCHAR(120) NOT NULL DEFAULT 'General Conditioning',
    plan_id           INT          NOT NULL,
    trainer_id        INT          NULL,
    join_date         DATE         NOT NULL,
    expiry_date       DATE         NOT NULL,
    status            VARCHAR(20)  NOT NULL DEFAULT 'Active',
    emergency_contact VARCHAR(20)  NULL,
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT fk_member_plan
        FOREIGN KEY (plan_id) REFERENCES membership_plans(plan_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT fk_member_trainer
        FOREIGN KEY (trainer_id) REFERENCES trainers(trainer_id)
        ON UPDATE CASCADE ON DELETE SET NULL,
    CONSTRAINT chk_member_age    CHECK (age >= 14 AND age <= 100),
    CONSTRAINT chk_member_gender CHECK (gender IN ('Male', 'Female', 'Non-Binary')),
    CONSTRAINT chk_member_status CHECK (status IN ('Active', 'Expired', 'Pending', 'Frozen')),
    CONSTRAINT chk_member_dates  CHECK (expiry_date >= join_date)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. PAYMENTS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE payments (
    payment_id     INT AUTO_INCREMENT PRIMARY KEY,
    invoice_no     VARCHAR(30)   NOT NULL UNIQUE,
    member_id      INT           NOT NULL,
    plan_id        INT           NOT NULL,
    amount         DECIMAL(10,2) NOT NULL,
    payment_method VARCHAR(30)   NOT NULL,
    payment_date   DATE          NOT NULL,
    payment_status VARCHAR(20)   NOT NULL DEFAULT 'Completed',
    notes          VARCHAR(255)  NULL,
    created_at     TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_payment_member
        FOREIGN KEY (member_id) REFERENCES members(member_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_payment_plan
        FOREIGN KEY (plan_id) REFERENCES membership_plans(plan_id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    CONSTRAINT chk_payment_amount CHECK (amount > 0),
    CONSTRAINT chk_payment_method CHECK (payment_method IN ('Card', 'UPI', 'Cash', 'Bank Transfer')),
    CONSTRAINT chk_payment_status CHECK (payment_status IN ('Completed', 'Pending', 'Refunded'))
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. ATTENDANCE TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE attendance (
    attendance_id   INT AUTO_INCREMENT PRIMARY KEY,
    member_id       INT         NOT NULL,
    attendance_date DATE        NOT NULL,
    check_in_time   DATETIME    NOT NULL,
    check_out_time  DATETIME    NULL,
    workout_zone    VARCHAR(60) NOT NULL DEFAULT 'Main Floor',
    CONSTRAINT fk_attendance_member
        FOREIGN KEY (member_id) REFERENCES members(member_id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT uq_member_daily_checkin UNIQUE (member_id, attendance_date),
    CONSTRAINT chk_attendance_times CHECK (check_out_time IS NULL OR check_out_time >= check_in_time)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. AUDIT LOGS TABLE (Populated automatically via SQL Triggers)
-- ----------------------------------------------------------------------------
CREATE TABLE audit_logs (
    log_id       INT AUTO_INCREMENT PRIMARY KEY,
    table_name   VARCHAR(50)  NOT NULL,
    action_type  VARCHAR(20)  NOT NULL,
    record_id    INT          NOT NULL,
    summary      VARCHAR(255) NOT NULL,
    performed_at TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_audit_action CHECK (action_type IN ('INSERT', 'UPDATE', 'DELETE'))
) ENGINE=InnoDB;

CREATE INDEX idx_members_status ON members(status);
CREATE INDEX idx_payments_date  ON payments(payment_date);
CREATE INDEX idx_attendance_date ON attendance(attendance_date);
