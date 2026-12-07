import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';

dotenv.config();

const PORT = 3000;
const DB_PATH = path.resolve(process.cwd(), '.fitzone_preview.db');
const TOKEN_SECRET = process.env.FITZONE_TOKEN_SECRET || crypto.randomBytes(32).toString('hex');

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON;');

function initDatabase(): void {
  // Check if v2 schema (Workout_Plans + Plans in INR) is present
  const hasWorkouts = db
    .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='workout_plans'")
    .get();

  if (!hasWorkouts) {
    db.exec(`
      PRAGMA foreign_keys = OFF;
      DROP TABLE IF EXISTS audit_logs;
      DROP TABLE IF EXISTS notifications;
      DROP TABLE IF EXISTS trainer_assignments;
      DROP TABLE IF EXISTS diet_plans;
      DROP TABLE IF EXISTS workout_plans;
      DROP TABLE IF EXISTS attendance;
      DROP TABLE IF EXISTS payments;
      DROP TABLE IF EXISTS memberships;
      DROP TABLE IF EXISTS membership_plans;
      DROP TABLE IF EXISTS trainers;
      DROP TABLE IF EXISTS members;
      DROP TABLE IF EXISTS admins;
      DROP VIEW IF EXISTS vw_active_members_directory;
      DROP VIEW IF EXISTS vw_monthly_revenue_summary;
      DROP VIEW IF EXISTS vw_trainer_roster;
      DROP VIEW IF EXISTS vw_daily_attendance_log;
      PRAGMA foreign_keys = ON;
    `);
  }

  db.exec(`
    CREATE TABLE IF NOT EXISTS admins (
      admin_id      INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT NOT NULL UNIQUE,
      full_name     TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL DEFAULT 'Super Admin' CHECK (role IN ('Super Admin', 'Manager', 'Front Desk')),
      created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS trainers (
      trainer_id       INTEGER PRIMARY KEY AUTOINCREMENT,
      full_name        TEXT NOT NULL,
      email            TEXT NOT NULL UNIQUE,
      phone            TEXT NOT NULL UNIQUE,
      specialty        TEXT NOT NULL,
      certification    TEXT NOT NULL,
      experience_years INTEGER NOT NULL DEFAULT 1 CHECK (experience_years >= 0 AND experience_years <= 50),
      monthly_salary   REAL NOT NULL CHECK (monthly_salary >= 0),
      status           TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'On Leave', 'Inactive')),
      hire_date        TEXT NOT NULL,
      avatar_url       TEXT,
      created_at       TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS membership_plans (
      plan_id         INTEGER PRIMARY KEY AUTOINCREMENT,
      plan_name       TEXT NOT NULL UNIQUE,
      description     TEXT NOT NULL,
      duration_months INTEGER NOT NULL DEFAULT 1 CHECK (duration_months > 0),
      duration_days   INTEGER NOT NULL CHECK (duration_days > 0 AND duration_days <= 1095),
      price           REAL NOT NULL CHECK (price > 0),
      includes_pt     INTEGER NOT NULL DEFAULT 0 CHECK (includes_pt IN (0, 1)),
      image_url       TEXT,
      is_active       INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1))
    );

    CREATE TABLE IF NOT EXISTS members (
      member_id         INTEGER PRIMARY KEY AUTOINCREMENT,
      member_code       TEXT NOT NULL UNIQUE,
      full_name         TEXT NOT NULL,
      age               INTEGER NOT NULL CHECK (age >= 14 AND age <= 100),
      gender            TEXT NOT NULL CHECK (gender IN ('Male', 'Female', 'Other')),
      phone             TEXT NOT NULL UNIQUE,
      email             TEXT NOT NULL UNIQUE,
      address           TEXT NOT NULL DEFAULT 'Bengaluru',
      fitness_goal      TEXT NOT NULL DEFAULT 'Strength & Conditioning',
      plan_id           INTEGER NOT NULL,
      trainer_id        INTEGER,
      join_date         TEXT NOT NULL,
      expiry_date       TEXT NOT NULL CHECK (expiry_date >= join_date),
      status            TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Expired', 'Pending')),
      created_at        TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (plan_id) REFERENCES membership_plans(plan_id) ON UPDATE CASCADE ON DELETE RESTRICT,
      FOREIGN KEY (trainer_id) REFERENCES trainers(trainer_id) ON UPDATE CASCADE ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS memberships (
      membership_id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id     INTEGER NOT NULL,
      plan_id       INTEGER NOT NULL,
      start_date    TEXT NOT NULL,
      expiry_date   TEXT NOT NULL CHECK (expiry_date >= start_date),
      status        TEXT NOT NULL DEFAULT 'Active' CHECK (status IN ('Active', 'Expired', 'Renewed')),
      created_at    TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (member_id) REFERENCES members(member_id) ON UPDATE CASCADE ON DELETE CASCADE,
      FOREIGN KEY (plan_id) REFERENCES membership_plans(plan_id) ON UPDATE CASCADE ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS payments (
      payment_id     INTEGER PRIMARY KEY AUTOINCREMENT,
      invoice_no     TEXT NOT NULL UNIQUE,
      member_id      INTEGER NOT NULL,
      membership_id  INTEGER,
      plan_id        INTEGER NOT NULL,
      amount         REAL NOT NULL CHECK (amount > 0),
      payment_method TEXT NOT NULL CHECK (payment_method IN ('UPI', 'Card', 'Cash', 'NetBanking')),
      payment_date   TEXT NOT NULL,
      payment_status TEXT NOT NULL DEFAULT 'Completed' CHECK (payment_status IN ('Completed', 'Pending', 'Refunded')),
      notes          TEXT,
      created_at     TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (member_id) REFERENCES members(member_id) ON UPDATE CASCADE ON DELETE CASCADE,
      FOREIGN KEY (membership_id) REFERENCES memberships(membership_id) ON UPDATE CASCADE ON DELETE SET NULL,
      FOREIGN KEY (plan_id) REFERENCES membership_plans(plan_id) ON UPDATE CASCADE ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS attendance (
      attendance_id   INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id       INTEGER NOT NULL,
      attendance_date TEXT NOT NULL,
      check_in_time   TEXT NOT NULL,
      check_out_time  TEXT CHECK (check_out_time IS NULL OR check_out_time >= check_in_time),
      workout_zone    TEXT NOT NULL DEFAULT 'Strength Floor',
      FOREIGN KEY (member_id) REFERENCES members(member_id) ON UPDATE CASCADE ON DELETE CASCADE,
      UNIQUE (member_id, attendance_date)
    );

    CREATE TABLE IF NOT EXISTS workout_plans (
      workout_id       INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id        INTEGER NOT NULL,
      trainer_id       INTEGER,
      plan_title       TEXT NOT NULL,
      day_of_week      TEXT NOT NULL CHECK (day_of_week IN ('Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday')),
      exercises        TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 60 CHECK (duration_minutes BETWEEN 15 AND 240),
      image_url        TEXT,
      FOREIGN KEY (member_id) REFERENCES members(member_id) ON UPDATE CASCADE ON DELETE CASCADE,
      FOREIGN KEY (trainer_id) REFERENCES trainers(trainer_id) ON UPDATE CASCADE ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS diet_plans (
      diet_id       INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id     INTEGER NOT NULL,
      plan_title    TEXT NOT NULL,
      meal_slot     TEXT NOT NULL CHECK (meal_slot IN ('Breakfast','Lunch','Pre-Workout','Post-Workout','Dinner')),
      food_items    TEXT NOT NULL,
      calories      INTEGER NOT NULL CHECK (calories > 0),
      protein_grams INTEGER NOT NULL CHECK (protein_grams >= 0),
      FOREIGN KEY (member_id) REFERENCES members(member_id) ON UPDATE CASCADE ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS trainer_assignments (
      assignment_id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id     INTEGER NOT NULL,
      trainer_id    INTEGER NOT NULL,
      assigned_date TEXT NOT NULL,
      goal_notes    TEXT,
      is_active     INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (member_id) REFERENCES members(member_id) ON UPDATE CASCADE ON DELETE CASCADE,
      FOREIGN KEY (trainer_id) REFERENCES trainers(trainer_id) ON UPDATE CASCADE ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS notifications (
      notification_id INTEGER PRIMARY KEY AUTOINCREMENT,
      member_id       INTEGER,
      title           TEXT NOT NULL,
      message         TEXT NOT NULL,
      type            TEXT NOT NULL DEFAULT 'Reminder' CHECK (type IN ('Expiry', 'Payment', 'Reminder', 'System')),
      is_read         INTEGER NOT NULL DEFAULT 0,
      created_at      TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (member_id) REFERENCES members(member_id) ON UPDATE CASCADE ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      log_id       INTEGER PRIMARY KEY AUTOINCREMENT,
      table_name   TEXT NOT NULL,
      action_type  TEXT NOT NULL CHECK (action_type IN ('INSERT', 'UPDATE', 'DELETE')),
      record_id    INTEGER NOT NULL,
      summary      TEXT NOT NULL,
      performed_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    -- Views
    CREATE VIEW IF NOT EXISTS vw_active_members_directory AS
    SELECT
      m.member_id, m.member_code, m.full_name, m.age, m.gender, m.phone, m.email, m.address,
      m.fitness_goal, m.status, m.join_date, m.expiry_date,
      CAST(julianday(m.expiry_date) - julianday(date('now')) AS INTEGER) AS days_remaining,
      p.plan_id, p.plan_name, p.price AS plan_price, p.duration_days,
      t.trainer_id, COALESCE(t.full_name, 'Unassigned') AS trainer_name
    FROM members m
    INNER JOIN membership_plans p ON m.plan_id = p.plan_id
    LEFT JOIN trainers t ON m.trainer_id = t.trainer_id;

    CREATE VIEW IF NOT EXISTS vw_monthly_revenue_summary AS
    SELECT
      substr(payment_date, 1, 7) AS billing_month,
      COUNT(payment_id) AS transaction_count,
      SUM(CASE WHEN payment_status = 'Completed' THEN amount ELSE 0 END) AS total_revenue,
      ROUND(AVG(CASE WHEN payment_status = 'Completed' THEN amount END), 2) AS avg_ticket_size
    FROM payments
    GROUP BY substr(payment_date, 1, 7)
    ORDER BY billing_month ASC;

    CREATE VIEW IF NOT EXISTS vw_trainer_roster AS
    SELECT
      t.*,
      COUNT(DISTINCT m.member_id) AS assigned_members,
      COUNT(DISTINCT CASE WHEN m.status = 'Active' THEN m.member_id END) AS active_clients,
      COALESCE((
        SELECT SUM(pay.amount)
        FROM payments pay
        INNER JOIN members mem ON pay.member_id = mem.member_id
        WHERE mem.trainer_id = t.trainer_id AND pay.payment_status = 'Completed'
      ), 0) AS attributed_revenue
    FROM trainers t
    LEFT JOIN members m ON t.trainer_id = m.trainer_id
    GROUP BY t.trainer_id;

    CREATE VIEW IF NOT EXISTS vw_daily_attendance_log AS
    SELECT
      a.attendance_id, a.attendance_date, a.check_in_time, a.check_out_time, a.workout_zone,
      CAST(ROUND((julianday(COALESCE(a.check_out_time, datetime('now'))) - julianday(a.check_in_time)) * 1440) AS INTEGER) AS duration_minutes,
      m.member_id, m.member_code, m.full_name AS member_name, p.plan_name
    FROM attendance a
    INNER JOIN members m ON a.member_id = m.member_id
    INNER JOIN membership_plans p ON m.plan_id = p.plan_id;

    -- Triggers
    CREATE TRIGGER IF NOT EXISTS trg_before_attendance_insert
    BEFORE INSERT ON attendance
    WHEN (SELECT status FROM members WHERE member_id = NEW.member_id) <> 'Active'
      OR (SELECT expiry_date FROM members WHERE member_id = NEW.member_id) < NEW.attendance_date
    BEGIN
      SELECT RAISE(ABORT, 'Attendance denied: Membership is expired or inactive.');
    END;

    CREATE TRIGGER IF NOT EXISTS trg_before_payment_insert
    BEFORE INSERT ON payments
    WHEN NEW.amount <= 0
    BEGIN
      SELECT RAISE(ABORT, 'Invalid payment: Amount must be greater than zero.');
    END;

    CREATE TRIGGER IF NOT EXISTS trg_after_payment_insert
    AFTER INSERT ON payments
    WHEN NEW.payment_status = 'Completed'
    BEGIN
      UPDATE members
      SET
        plan_id = NEW.plan_id,
        status = 'Active',
        expiry_date = date(
          CASE
            WHEN date(COALESCE(expiry_date, NEW.payment_date)) > date(NEW.payment_date)
            THEN expiry_date
            ELSE NEW.payment_date
          END,
          '+' || (SELECT duration_days FROM membership_plans WHERE plan_id = NEW.plan_id) || ' days'
        )
      WHERE member_id = NEW.member_id;

      INSERT INTO audit_logs (table_name, action_type, record_id, summary)
      VALUES (
        'Payments',
        'INSERT',
        NEW.payment_id,
        'Payment ' || NEW.invoice_no || ' (₹' || printf('%.0f', NEW.amount) || ') verified for Member #' || NEW.member_id
      );

      INSERT INTO notifications (member_id, title, message, type)
      VALUES (
        NEW.member_id,
        'Payment Received',
        'Invoice ' || NEW.invoice_no || ' (₹' || printf('%.0f', NEW.amount) || ') confirmed via ' || NEW.payment_method || '.',
        'Payment'
      );
    END;

    CREATE TRIGGER IF NOT EXISTS trg_after_member_update
    AFTER UPDATE ON members
    WHEN OLD.status <> NEW.status OR OLD.plan_id <> NEW.plan_id
    BEGIN
      INSERT INTO audit_logs (table_name, action_type, record_id, summary)
      VALUES (
        'Members',
        'UPDATE',
        NEW.member_id,
        'Member ' || NEW.member_code || ' updated: status ' || OLD.status || ' -> ' || NEW.status
      );
    END;

    CREATE TRIGGER IF NOT EXISTS trg_after_member_delete
    AFTER DELETE ON members
    BEGIN
      INSERT INTO audit_logs (table_name, action_type, record_id, summary)
      VALUES (
        'Members',
        'DELETE',
        OLD.member_id,
        'Deleted member ' || OLD.member_code || ' (' || OLD.full_name || ')'
      );
    END;
  `);

  const planCount = (db.prepare('SELECT COUNT(*) AS cnt FROM membership_plans').get() as { cnt: number }).cnt;
  if (planCount === 0) {
    seedData();
  }
}

function seedData(): void {
  const daysOffset = (offset: number): string => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return d.toISOString().slice(0, 10);
  };

  const insertTrainer = db.prepare(`
    INSERT INTO trainers (full_name, email, phone, specialty, certification, experience_years, monthly_salary, status, hire_date, avatar_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertTrainer.run('Marcus Vance', 'marcus@fitzone.in', '+91-98100-10001', 'Strength & Powerlifting', 'CSCS / NSCA', 8, 45000, 'Active', '2022-03-14', '/src/assets/images/trainer_avatar_marcus_1796662445436.jpg');
  insertTrainer.run('Elena Rostova', 'elena@fitzone.in', '+91-98100-10002', 'HIIT & Athletic Mobility', 'NASM-CPT', 6, 40000, 'Active', '2023-01-10', '/src/assets/images/trainer_avatar_elena_1796662446939.jpg');
  insertTrainer.run('Dev Patel', 'dev@fitzone.in', '+91-98100-10003', 'Functional & Nutrition', 'ACE-CPT', 5, 38000, 'Active', '2023-08-22', '/src/assets/images/trainer_avatar_dev_1796662446569.jpg');
  insertTrainer.run('Sora Takahashi', 'sora@fitzone.in', '+91-98100-10004', 'Olympic Lifting', 'USAW-L2', 7, 42000, 'Active', '2022-11-05', '/src/assets/images/fitzone_trainer_sora_1796663402703.jpg');

  const insertPlan = db.prepare(`
    INSERT INTO membership_plans (plan_name, description, duration_months, duration_days, price, includes_pt, image_url, is_active)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `);
  insertPlan.run('Monthly Plan', 'Full strength floor, cardio studio, and locker amenities for 30 days.', 1, 30, 1000, 0, '/src/assets/images/fitzone_workout_cardio_1796663402565.jpg');
  insertPlan.run('Quarterly Plan', '90-day unrestricted training plus monthly body composition assessment.', 3, 90, 2500, 0, '/src/assets/images/fitzone_workout_strength_1796663403023.jpg');
  insertPlan.run('Half-Yearly Plan', '180-day priority floor access, group HIIT sessions, and diet consultation.', 6, 180, 4500, 1, '/src/assets/images/fitzone_dashboard_banner_1796663401250.jpg');
  insertPlan.run('Yearly Plan', '365-day elite all-access pass with custom workout and nutrition programming.', 12, 365, 8000, 1, '/src/assets/images/fitzone_hero_landing_1796663401328.jpg');

  const insertMember = db.prepare(`
    INSERT INTO members (member_code, full_name, age, gender, phone, email, address, fitness_goal, plan_id, trainer_id, join_date, expiry_date, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  insertMember.run('FZ-1001', 'Rohan Mehta', 26, 'Male', '+91-98201-20001', 'rohan.mehta@example.in', 'Indiranagar, Bengaluru', 'Hypertrophy & Strength', 3, 1, daysOffset(-75), daysOffset(105), 'Active');
  insertMember.run('FZ-1002', 'Ananya Iyer', 29, 'Female', '+91-98201-20002', 'ananya.iyer@example.in', 'Koramangala, Bengaluru', 'Marathon Conditioning', 4, 2, daysOffset(-95), daysOffset(270), 'Active');
  insertMember.run('FZ-1003', 'Vikram Rathore', 34, 'Male', '+91-98201-20003', 'vikram.r@example.in', 'Bandra West, Mumbai', 'Metabolic Fat Loss', 2, 3, daysOffset(-85), daysOffset(5), 'Active');
  insertMember.run('FZ-1004', 'Nadia Al-Mansoor', 24, 'Female', '+91-98201-20004', 'nadia.am@example.in', 'Jubilee Hills, Hyderabad', 'Powerlifting Prep', 3, 1, daysOffset(-45), daysOffset(135), 'Active');
  insertMember.run('FZ-1005', 'Lucas Moreau', 31, 'Male', '+91-98201-20005', 'lucas.m@example.in', 'Koregaon Park, Pune', 'General Conditioning', 1, null, daysOffset(-45), daysOffset(-15), 'Expired');
  insertMember.run('FZ-1006', 'Priya Nair', 27, 'Female', '+91-98201-20006', 'priya.nair@example.in', 'Vasant Kunj, New Delhi', 'HIIT Conditioning', 2, 2, daysOffset(-25), daysOffset(65), 'Active');
  insertMember.run('FZ-1007', 'Kabir Sharma', 22, 'Male', '+91-98201-20007', 'kabir.s@example.in', 'Salt Lake, Kolkata', 'Olympic Lifting', 4, 4, daysOffset(-12), daysOffset(353), 'Active');
  insertMember.run('FZ-1008', 'Meera Deshmukh', 30, 'Female', '+91-98201-20008', 'meera.d@example.in', 'Aundh, Pune', 'Core & Mobility', 1, 3, daysOffset(-70), daysOffset(-40), 'Expired');

  const insertMs = db.prepare(`INSERT INTO memberships (member_id, plan_id, start_date, expiry_date, status) VALUES (?, ?, ?, ?, ?)`);
  insertMs.run(1, 3, daysOffset(-75), daysOffset(105), 'Active');
  insertMs.run(2, 4, daysOffset(-95), daysOffset(270), 'Active');
  insertMs.run(3, 2, daysOffset(-85), daysOffset(5), 'Active');
  insertMs.run(4, 3, daysOffset(-45), daysOffset(135), 'Active');
  insertMs.run(5, 1, daysOffset(-45), daysOffset(-15), 'Expired');
  insertMs.run(6, 2, daysOffset(-25), daysOffset(65), 'Active');
  insertMs.run(7, 4, daysOffset(-12), daysOffset(353), 'Active');
  insertMs.run(8, 1, daysOffset(-70), daysOffset(-40), 'Expired');

  const insertPay = db.prepare(`
    INSERT INTO payments (invoice_no, member_id, membership_id, plan_id, amount, payment_method, payment_date, payment_status, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, 'Completed', ?)
  `);
  insertPay.run('TXN-FZ-2601', 2, 2, 4, 8000, 'NetBanking', daysOffset(-95), 'Yearly Plan');
  insertPay.run('TXN-FZ-2602', 3, 3, 2, 2500, 'UPI', daysOffset(-85), 'Quarterly Plan');
  insertPay.run('TXN-FZ-2603', 8, 8, 1, 1000, 'Cash', daysOffset(-70), 'Monthly Plan');
  insertPay.run('TXN-FZ-2604', 4, 4, 3, 4500, 'Card', daysOffset(-45), 'Half-Yearly Plan');
  insertPay.run('TXN-FZ-2605', 5, 5, 1, 1000, 'UPI', daysOffset(-45), 'Monthly Plan');
  insertPay.run('TXN-FZ-2606', 1, 1, 3, 4500, 'Card', daysOffset(-20), 'Half-Yearly Plan');
  insertPay.run('TXN-FZ-2607', 6, 6, 2, 2500, 'UPI', daysOffset(-8), 'Quarterly Plan');
  insertPay.run('TXN-FZ-2608', 7, 7, 4, 8000, 'Card', daysOffset(-2), 'Yearly Plan');

  // Restore exact expired/expiring states after historical seed payments
  db.prepare("UPDATE members SET expiry_date = ?, status = 'Active' WHERE member_id = 3").run(daysOffset(5));
  db.prepare("UPDATE members SET expiry_date = ?, status = 'Expired' WHERE member_id = 5").run(daysOffset(-15));
  db.prepare("UPDATE members SET expiry_date = ?, status = 'Expired' WHERE member_id = 8").run(daysOffset(-40));

  const today = daysOffset(0);
  const yest = daysOffset(-1);
  const twoDays = daysOffset(-2);
  const insertAtt = db.prepare(`INSERT INTO attendance (member_id, attendance_date, check_in_time, check_out_time, workout_zone) VALUES (?, ?, ?, ?, ?)`);
  insertAtt.run(1, today, `${today} 06:30:00`, `${today} 07:50:00`, 'Strength Floor');
  insertAtt.run(2, today, `${today} 07:15:00`, null, 'Turf & Conditioning');
  insertAtt.run(4, today, `${today} 08:05:00`, null, 'Power Racks');
  insertAtt.run(1, yest, `${yest} 06:40:00`, `${yest} 07:55:00`, 'Strength Floor');
  insertAtt.run(6, yest, `${yest} 17:30:00`, `${yest} 18:45:00`, 'HIIT Studio');
  insertAtt.run(7, twoDays, `${twoDays} 18:00:00`, `${twoDays} 19:20:00`, 'Olympic Platforms');

  const insertWorkout = db.prepare(`INSERT INTO workout_plans (member_id, trainer_id, plan_title, day_of_week, exercises, duration_minutes, image_url) VALUES (?, ?, ?, ?, ?, ?, ?)`);
  insertWorkout.run(1, 1, 'Upper Body Hypertrophy', 'Monday', 'Barbell Bench Press 4x8, Bent-Over Row 4x10, Overhead Press 3x10, Face Pulls 3x15', 65, '/src/assets/images/fitzone_workout_strength_1796663403023.jpg');
  insertWorkout.run(2, 2, 'HIIT Engine & Turf', 'Tuesday', 'Battle Ropes 6x30s, Sled Push 5x25m, Box Jumps 4x12, Kettlebell Swings 4x20', 50, '/src/assets/images/fitzone_workout_cardio_1796663402565.jpg');
  insertWorkout.run(4, 1, 'Powerlifting Peaking', 'Friday', 'Deadlift 5x3, Pause Squat 4x4, Weighted Dips 4x8, Farmers Walk 4x40m', 75, '/src/assets/images/fitzone_workout_strength_1796663403023.jpg');

  const insertDiet = db.prepare(`INSERT INTO diet_plans (member_id, plan_title, meal_slot, food_items, calories, protein_grams) VALUES (?, ?, ?, ?, ?, ?)`);
  insertDiet.run(1, 'Lean Muscle Gain', 'Breakfast', '4 Egg Whites + 2 Whole Eggs, 60g Oats, Almonds, Black Coffee', 540, 38);
  insertDiet.run(1, 'Lean Muscle Gain', 'Lunch', '200g Grilled Chicken Breast, 150g Brown Rice, Steamed Broccoli', 650, 52);
  insertDiet.run(2, 'Endurance Fuel', 'Pre-Workout', 'Banana, Peanut Butter Toast, Electrolyte Hydration', 320, 10);
  insertDiet.run(4, 'Strength Performance', 'Post-Workout', 'Whey Isolate Scoop, Sweet Potato Mash, 180g Paneer', 590, 46);

  const insertNotif = db.prepare(`INSERT INTO notifications (member_id, title, message, type) VALUES (?, ?, ?, ?)`);
  insertNotif.run(3, 'Expiring in 5 Days', 'Vikram Rathore (FZ-1003) Quarterly Plan expires in 5 days.', 'Expiry');
  insertNotif.run(5, 'Membership Expired', 'Lucas Moreau (FZ-1005) Monthly Plan expired 15 days ago.', 'Expiry');
  insertNotif.run(8, 'Membership Expired', 'Meera Deshmukh (FZ-1008) Monthly Plan expired 40 days ago.', 'Expiry');
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, 'hex');
  return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
}

interface TokenPayload {
  admin_id: number;
  username: string;
  full_name: string;
  role: string;
  exp: number;
}

function signToken(payload: Omit<TokenPayload, 'exp'>): string {
  const full: TokenPayload = { ...payload, exp: Date.now() + 24 * 60 * 60 * 1000 };
  const encoded = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const [encoded, sig] = token.split('.');
  if (!encoded || !sig) return null;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!data || typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  admin?: TokenPayload;
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: 'Unauthorized: Sign in required.' });
    return;
  }
  const payload = verifyToken(match[1]);
  if (!payload) {
    res.status(401).json({ error: 'Session expired or invalid token.' });
    return;
  }
  req.admin = payload;
  next();
}

async function startServer(): Promise<void> {
  initDatabase();
  const app = express();
  app.use(express.json());

  // ---------------- PUBLIC LANDING DATA ----------------
  app.get('/api/public/landing', (_req, res) => {
    const plans = db.prepare('SELECT * FROM membership_plans WHERE is_active = 1 ORDER BY price ASC').all();
    const trainers = db.prepare("SELECT trainer_id, full_name, specialty, certification, experience_years, avatar_url FROM trainers WHERE status = 'Active' ORDER BY trainer_id ASC").all();
    res.json({ plans, trainers });
  });

  // ---------------- AUTH ROUTES ----------------
  app.get('/api/auth/status', (_req, res) => {
    const envPasscode = (process.env.FITZONE_ADMIN_PASSCODE || '').trim();
    const adminCount = (db.prepare('SELECT COUNT(*) AS cnt FROM admins').get() as { cnt: number }).cnt;
    res.json({
      needsSetup: adminCount === 0 && envPasscode.length === 0,
      envOverrideActive: envPasscode.length > 0,
    });
  });

  app.post('/api/auth/setup', (req, res) => {
    const envPasscode = (process.env.FITZONE_ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      res.status(409).json({ error: 'Admin passcode is managed via server environment.' });
      return;
    }
    const adminCount = (db.prepare('SELECT COUNT(*) AS cnt FROM admins').get() as { cnt: number }).cnt;
    if (adminCount > 0) {
      res.status(409).json({ error: 'Admin account is already initialized.' });
      return;
    }
    const username = String(req.body?.username || 'admin').trim();
    const fullName = String(req.body?.full_name || 'Aarav Kulkarni').trim();
    const email = String(req.body?.email || 'admin@fitzone.in').trim();
    const password = String(req.body?.password || '');

    if (!username || !fullName || !email || password.length < 6) {
      res.status(422).json({ error: 'Valid name, email, username, and password (min 6 chars) are required.' });
      return;
    }

    const result = db
      .prepare('INSERT INTO admins (username, full_name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)')
      .run(username, fullName, email, hashPassword(password), 'Super Admin');

    const admin = { admin_id: Number(result.lastInsertRowid), username, full_name: fullName, role: 'Super Admin' };
    res.status(201).json({ token: signToken(admin), admin });
  });

  app.post('/api/auth/login', (req, res) => {
    const identifier = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    const envPasscode = (process.env.FITZONE_ADMIN_PASSCODE || '').trim();

    if (!identifier || !password) {
      res.status(422).json({ error: 'Username and password are required.' });
      return;
    }

    if (envPasscode.length > 0) {
      const a = Buffer.from(password);
      const b = Buffer.from(envPasscode);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        res.status(401).json({ error: 'Invalid admin credentials.' });
        return;
      }
      const admin = { admin_id: 1, username: identifier, full_name: 'FITZONE Administrator', role: 'Super Admin' };
      res.json({ token: signToken(admin), admin });
      return;
    }

    const row = db
      .prepare('SELECT admin_id, username, full_name, email, password_hash, role FROM admins WHERE username = ? OR email = ? LIMIT 1')
      .get(identifier, identifier) as { admin_id: number; username: string; full_name: string; email: string; password_hash: string; role: string } | undefined;

    if (!row || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Invalid admin username or password.' });
      return;
    }

    const admin = { admin_id: row.admin_id, username: row.username, full_name: row.full_name, role: row.role };
    res.json({ token: signToken(admin), admin });
  });

  // ---------------- DASHBOARD ----------------
  app.get('/api/dashboard', requireAdmin, (_req, res) => {
    const currentMonth = new Date().toISOString().slice(0, 7);
    const today = new Date().toISOString().slice(0, 10);

    const kpis = {
      total_members: (db.prepare('SELECT COUNT(*) AS c FROM members').get() as { c: number }).c,
      active_members: (db.prepare("SELECT COUNT(*) AS c FROM members WHERE status = 'Active'").get() as { c: number }).c,
      expired_members: (db.prepare("SELECT COUNT(*) AS c FROM members WHERE status = 'Expired'").get() as { c: number }).c,
      active_trainers: (db.prepare("SELECT COUNT(*) AS c FROM trainers WHERE status = 'Active'").get() as { c: number }).c,
      today_checkins: (db.prepare('SELECT COUNT(*) AS c FROM attendance WHERE attendance_date = ?').get(today) as { c: number }).c,
      monthly_revenue: (db.prepare("SELECT COALESCE(SUM(amount), 0) AS s FROM payments WHERE payment_status = 'Completed' AND substr(payment_date, 1, 7) = ?").get(currentMonth) as { s: number }).s,
    };

    const revenueSeries = db.prepare('SELECT * FROM vw_monthly_revenue_summary LIMIT 6').all();
    const registrationSeries = db
      .prepare("SELECT substr(join_date, 1, 7) AS join_month, COUNT(*) AS member_count FROM members GROUP BY substr(join_date, 1, 7) ORDER BY join_month ASC LIMIT 6")
      .all();
    const attendanceSeries = db
      .prepare('SELECT attendance_date, COUNT(*) AS visit_count FROM attendance GROUP BY attendance_date ORDER BY attendance_date DESC LIMIT 7')
      .all()
      .reverse();
    const planBreakdown = db
      .prepare(
        `SELECT p.plan_name, COUNT(m.member_id) AS member_count, COALESCE(SUM(p.price), 0) AS projected_value
         FROM membership_plans p
         LEFT JOIN members m ON p.plan_id = m.plan_id AND m.status = 'Active'
         GROUP BY p.plan_id, p.plan_name
         ORDER BY member_count DESC`
      )
      .all();

    const recentMembers = db.prepare('SELECT member_id, member_code, full_name, join_date, status FROM members ORDER BY member_id DESC LIMIT 5').all();
    const recentPayments = db
      .prepare(
        `SELECT pay.invoice_no, pay.amount, pay.payment_method, pay.payment_date, m.full_name AS member_name
         FROM payments pay INNER JOIN members m ON pay.member_id = m.member_id
         ORDER BY pay.payment_id DESC LIMIT 5`
      )
      .all();
    const expiringSoon = db
      .prepare(
        `SELECT member_id, member_code, full_name, plan_name, expiry_date, days_remaining
         FROM vw_active_members_directory
         WHERE status = 'Active' AND days_remaining BETWEEN 0 AND 14
         ORDER BY days_remaining ASC LIMIT 5`
      )
      .all();
    const recentAttendance = db
      .prepare('SELECT member_code, member_name, attendance_date, check_in_time, workout_zone FROM vw_daily_attendance_log ORDER BY attendance_id DESC LIMIT 5')
      .all();
    const notifications = db.prepare('SELECT * FROM notifications ORDER BY notification_id DESC LIMIT 8').all();
    const auditTrail = db.prepare('SELECT * FROM audit_logs ORDER BY log_id DESC LIMIT 8').all();

    res.json({
      kpis,
      revenueSeries,
      registrationSeries,
      attendanceSeries,
      planBreakdown,
      recentMembers,
      recentPayments,
      expiringSoon,
      recentAttendance,
      notifications,
      auditTrail,
    });
  });

  // ---------------- GLOBAL SEARCH ----------------
  app.get('/api/search', requireAdmin, (req, res) => {
    const q = String(req.query.q || '').trim();
    if (!q) {
      res.json({ members: [], trainers: [], payments: [] });
      return;
    }
    const like = `%${q}%`;
    const members = db.prepare('SELECT member_id, member_code, full_name, phone, status FROM members WHERE full_name LIKE ? OR member_code LIKE ? OR phone LIKE ? LIMIT 5').all(like, like, like);
    const trainers = db.prepare('SELECT trainer_id, full_name, specialty, phone FROM trainers WHERE full_name LIKE ? OR specialty LIKE ? LIMIT 5').all(like, like);
    const payments = db.prepare('SELECT pay.payment_id, pay.invoice_no, pay.amount, m.full_name AS member_name FROM payments pay INNER JOIN members m ON pay.member_id = m.member_id WHERE pay.invoice_no LIKE ? OR m.full_name LIKE ? LIMIT 5').all(like, like);
    res.json({ members, trainers, payments });
  });

  // ---------------- MEMBERS CRUD & PROFILE ----------------
  app.get('/api/members', requireAdmin, (req, res) => {
    const search = String(req.query.search || '').trim();
    const status = String(req.query.status || 'all').trim();
    let sql = 'SELECT * FROM vw_active_members_directory WHERE 1=1';
    const params: string[] = [];
    if (search.length > 0) {
      sql += ' AND (full_name LIKE ? OR member_code LIKE ? OR email LIKE ? OR phone LIKE ?)';
      const like = `%${search}%`;
      params.push(like, like, like, like);
    }
    if (status !== '' && status.toLowerCase() !== 'all') {
      sql += ' AND status = ?';
      params.push(status);
    }
    sql += ' ORDER BY member_id DESC';
    res.json({ members: db.prepare(sql).all(...params) });
  });

  app.get('/api/members/:id/profile', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const member = db.prepare('SELECT * FROM vw_active_members_directory WHERE member_id = ?').get(id);
    if (!member) {
      res.status(404).json({ error: 'Member not found.' });
      return;
    }
    const memberships = db
      .prepare('SELECT ms.*, p.plan_name, p.price FROM memberships ms INNER JOIN membership_plans p ON ms.plan_id = p.plan_id WHERE ms.member_id = ? ORDER BY ms.membership_id DESC')
      .all(id);
    const payments = db
      .prepare('SELECT pay.*, p.plan_name FROM payments pay INNER JOIN membership_plans p ON pay.plan_id = p.plan_id WHERE pay.member_id = ? ORDER BY pay.payment_id DESC')
      .all(id);
    const attendance = db.prepare('SELECT * FROM attendance WHERE member_id = ? ORDER BY attendance_date DESC LIMIT 20').all(id);
    res.json({ member, memberships, payments, attendance });
  });

  app.post('/api/members', requireAdmin, (req, res) => {
    const b = req.body || {};
    const fullName = String(b.full_name || '').trim();
    const email = String(b.email || '').trim();
    const phone = String(b.phone || '').trim();
    const address = String(b.address || 'Bengaluru').trim();
    const gender = String(b.gender || 'Male');
    const age = Number(b.age || 25);
    const fitnessGoal = String(b.fitness_goal || 'Strength & Conditioning').trim();
    const planId = Number(b.plan_id || 1);
    const trainerId = b.trainer_id ? Number(b.trainer_id) : null;
    const paymentMethod = String(b.payment_method || 'UPI');

    if (!fullName || !email || !phone) {
      res.status(422).json({ error: 'Full name, email, and phone are required.' });
      return;
    }
    const plan = db.prepare('SELECT duration_days, price FROM membership_plans WHERE plan_id = ?').get(planId) as { duration_days: number; price: number } | undefined;
    if (!plan) {
      res.status(404).json({ error: 'Selected plan not found.' });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const expDate = new Date();
    expDate.setDate(expDate.getDate() + plan.duration_days);
    const expiryDate = expDate.toISOString().slice(0, 10);
    const code = `FZ-${Math.floor(1020 + Math.random() * 8979)}`;
    const invoiceNo = `TXN-FZ-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    try {
      db.exec('BEGIN');
      const mRes = db
        .prepare(
          `INSERT INTO members (member_code, full_name, age, gender, phone, email, address, fitness_goal, plan_id, trainer_id, join_date, expiry_date, status)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Active')`
        )
        .run(code, fullName, age, gender, phone, email, address, fitnessGoal, planId, trainerId, today, expiryDate);
      const newMemberId = Number(mRes.lastInsertRowid);

      const msRes = db
        .prepare("INSERT INTO memberships (member_id, plan_id, start_date, expiry_date, status) VALUES (?, ?, ?, ?, 'Active')")
        .run(newMemberId, planId, today, expiryDate);

      db.prepare(
        "INSERT INTO payments (invoice_no, member_id, membership_id, plan_id, amount, payment_method, payment_date, payment_status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, 'Completed', 'New member enrollment')"
      ).run(invoiceNo, newMemberId, Number(msRes.lastInsertRowid), planId, plan.price, paymentMethod, today);

      if (trainerId) {
        db.prepare('INSERT INTO trainer_assignments (member_id, trainer_id, assigned_date, goal_notes, is_active) VALUES (?, ?, ?, ?, 1)').run(
          newMemberId,
          trainerId,
          today,
          fitnessGoal
        );
      }
      db.exec('COMMIT');
      res.status(201).json({ member_id: newMemberId, member_code: code, invoice_no: invoiceNo });
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/members/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const b = req.body || {};
    const trainerId = b.trainer_id ? Number(b.trainer_id) : null;
    try {
      db.prepare(
        `UPDATE members
         SET full_name = ?, age = ?, gender = ?, phone = ?, email = ?, address = ?,
             fitness_goal = ?, plan_id = ?, trainer_id = ?, status = ?
         WHERE member_id = ?`
      ).run(
        String(b.full_name || '').trim(),
        Number(b.age || 25),
        String(b.gender || 'Male'),
        String(b.phone || '').trim(),
        String(b.email || '').trim(),
        String(b.address || 'Bengaluru').trim(),
        String(b.fitness_goal || 'Strength & Conditioning').trim(),
        Number(b.plan_id || 1),
        trainerId,
        String(b.status || 'Active'),
        id
      );
      res.json({ message: 'Member updated.' });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/members/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM members WHERE member_id = ?').run(Number(req.params.id));
    res.json({ message: 'Member deleted.' });
  });

  // ---------------- TRAINERS & ASSIGNMENTS ----------------
  app.get('/api/trainers', requireAdmin, (_req, res) => {
    res.json({ trainers: db.prepare('SELECT * FROM vw_trainer_roster ORDER BY trainer_id ASC').all() });
  });

  app.post('/api/trainers', requireAdmin, (req, res) => {
    const b = req.body || {};
    try {
      const r = db
        .prepare(
          `INSERT INTO trainers (full_name, email, phone, specialty, certification, experience_years, monthly_salary, status, hire_date, avatar_url)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          String(b.full_name || '').trim(),
          String(b.email || '').trim(),
          String(b.phone || '').trim(),
          String(b.specialty || '').trim(),
          String(b.certification || 'NASM-CPT').trim(),
          Number(b.experience_years || 2),
          Number(b.monthly_salary || 35000),
          String(b.status || 'Active'),
          String(b.hire_date || new Date().toISOString().slice(0, 10)),
          '/src/assets/images/trainer_avatar_marcus_1796662445436.jpg'
        );
      res.status(201).json({ trainer_id: Number(r.lastInsertRowid) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.put('/api/trainers/:id', requireAdmin, (req, res) => {
    const b = req.body || {};
    try {
      db.prepare(
        `UPDATE trainers SET full_name=?, email=?, phone=?, specialty=?, certification=?, experience_years=?, monthly_salary=?, status=? WHERE trainer_id=?`
      ).run(
        String(b.full_name || '').trim(),
        String(b.email || '').trim(),
        String(b.phone || '').trim(),
        String(b.specialty || '').trim(),
        String(b.certification || '').trim(),
        Number(b.experience_years || 1),
        Number(b.monthly_salary || 35000),
        String(b.status || 'Active'),
        Number(req.params.id)
      );
      res.json({ message: 'Trainer updated.' });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.post('/api/trainers/assign', requireAdmin, (req, res) => {
    const memberId = Number(req.body?.member_id || 0);
    const trainerId = Number(req.body?.trainer_id || 0);
    const goalNotes = String(req.body?.goal_notes || 'Personal coaching assignment').trim();
    const today = new Date().toISOString().slice(0, 10);
    try {
      db.exec('BEGIN');
      db.prepare('UPDATE members SET trainer_id = ? WHERE member_id = ?').run(trainerId, memberId);
      db.prepare('UPDATE trainer_assignments SET is_active = 0 WHERE member_id = ?').run(memberId);
      db.prepare('INSERT INTO trainer_assignments (member_id, trainer_id, assigned_date, goal_notes, is_active) VALUES (?, ?, ?, ?, 1)').run(
        memberId,
        trainerId,
        today,
        goalNotes
      );
      db.exec('COMMIT');
      res.status(201).json({ message: 'Trainer assigned.' });
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.delete('/api/trainers/:id', requireAdmin, (req, res) => {
    db.prepare('DELETE FROM trainers WHERE trainer_id = ?').run(Number(req.params.id));
    res.json({ message: 'Trainer deleted.' });
  });

  // ---------------- PLANS & RENEWAL ----------------
  app.get('/api/plans', requireAdmin, (_req, res) => {
    const plans = db
      .prepare(
        `SELECT p.*,
                COUNT(DISTINCT CASE WHEN m.status = 'Active' THEN m.member_id END) AS active_subscribers,
                COALESCE((SELECT SUM(amount) FROM payments pay WHERE pay.plan_id = p.plan_id AND pay.payment_status = 'Completed'), 0) AS total_revenue
         FROM membership_plans p
         LEFT JOIN members m ON p.plan_id = m.plan_id
         GROUP BY p.plan_id
         ORDER BY p.price ASC`
      )
      .all();
    res.json({ plans });
  });

  app.post('/api/plans/renew', requireAdmin, (req, res) => {
    const memberId = Number(req.body?.member_id || 0);
    const planId = Number(req.body?.plan_id || 0);
    const paymentMethod = String(req.body?.payment_method || 'UPI');
    const notes = String(req.body?.notes || 'Membership renewal').trim();

    const plan = db.prepare('SELECT duration_days, price FROM membership_plans WHERE plan_id = ?').get(planId) as { duration_days: number; price: number } | undefined;
    const member = db.prepare('SELECT expiry_date FROM members WHERE member_id = ?').get(memberId) as { expiry_date: string } | undefined;
    if (!plan || !member) {
      res.status(404).json({ error: 'Member or plan not found.' });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const baseDate = member.expiry_date > today ? member.expiry_date : today;
    const exp = new Date(baseDate);
    exp.setDate(exp.getDate() + plan.duration_days);
    const newExpiry = exp.toISOString().slice(0, 10);
    const invoiceNo = `TXN-REN-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    try {
      db.exec('BEGIN');
      db.prepare("UPDATE memberships SET status = 'Renewed' WHERE member_id = ? AND status = 'Active'").run(memberId);
      const msRes = db.prepare("INSERT INTO memberships (member_id, plan_id, start_date, expiry_date, status) VALUES (?, ?, ?, ?, 'Active')").run(
        memberId,
        planId,
        today,
        newExpiry
      );
      db.prepare(
        "INSERT INTO payments (invoice_no, member_id, membership_id, plan_id, amount, payment_method, payment_date, payment_status, notes) VALUES (?, ?, ?, ?, ?, ?, ?, 'Completed', ?)"
      ).run(invoiceNo, memberId, Number(msRes.lastInsertRowid), planId, plan.price, paymentMethod, today, notes);
      db.exec('COMMIT');
      res.status(201).json({ invoice_no: invoiceNo, new_expiry: newExpiry });
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // ---------------- PAYMENTS ----------------
  app.get('/api/payments', requireAdmin, (_req, res) => {
    const payments = db
      .prepare(
        `SELECT pay.*, m.member_code, m.full_name AS member_name, p.plan_name
         FROM payments pay
         INNER JOIN members m ON pay.member_id = m.member_id
         INNER JOIN membership_plans p ON pay.plan_id = p.plan_id
         ORDER BY pay.payment_date DESC, pay.payment_id DESC`
      )
      .all();

    const todayMonth = new Date().toISOString().slice(0, 7);
    const todayYear = new Date().toISOString().slice(0, 4);
    const summary = {
      monthly: (db.prepare("SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE payment_status='Completed' AND substr(payment_date,1,7)=?").get(todayMonth) as { s: number }).s,
      yearly: (db.prepare("SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE payment_status='Completed' AND substr(payment_date,1,4)=?").get(todayYear) as { s: number }).s,
      total: (db.prepare("SELECT COALESCE(SUM(amount),0) AS s FROM payments WHERE payment_status='Completed'").get() as { s: number }).s,
    };

    res.json({ payments, summary });
  });

  app.post('/api/payments', requireAdmin, (req, res) => {
    const b = req.body || {};
    const invoiceNo = `TXN-FZ-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    try {
      db.exec('BEGIN');
      db.prepare(
        `INSERT INTO payments (invoice_no, member_id, plan_id, amount, payment_method, payment_date, payment_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, 'Completed', ?)`
      ).run(
        invoiceNo,
        Number(b.member_id),
        Number(b.plan_id),
        Number(b.amount),
        String(b.payment_method || 'UPI'),
        String(b.payment_date || new Date().toISOString().slice(0, 10)),
        String(b.notes || 'Front desk payment').trim()
      );
      db.exec('COMMIT');
      res.status(201).json({ invoice_no: invoiceNo });
    } catch (err) {
      db.exec('ROLLBACK');
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // ---------------- ATTENDANCE ----------------
  app.get('/api/attendance', requireAdmin, (req, res) => {
    const date = String(req.query.date || new Date().toISOString().slice(0, 10));
    const memberCode = String(req.query.member_code || '').trim();
    if (memberCode) {
      const rows = db
        .prepare('SELECT * FROM vw_daily_attendance_log WHERE member_code LIKE ? ORDER BY attendance_date DESC, check_in_time DESC')
        .all(`%${memberCode}%`);
      res.json({ attendance: rows, date });
      return;
    }
    const rows = db.prepare('SELECT * FROM vw_daily_attendance_log WHERE attendance_date = ? ORDER BY check_in_time DESC').all(date);
    res.json({ attendance: rows, date });
  });

  app.post('/api/attendance', requireAdmin, (req, res) => {
    const memberId = Number(req.body?.member_id || 0);
    const zone = String(req.body?.workout_zone || 'Strength Floor').trim();
    const today = new Date().toISOString().slice(0, 10);
    const nowTime = new Date().toISOString().replace('T', ' ').slice(0, 19);

    const existing = db
      .prepare('SELECT attendance_id, check_out_time FROM attendance WHERE member_id = ? AND attendance_date = ?')
      .get(memberId, today) as { attendance_id: number; check_out_time: string | null } | undefined;

    try {
      if (!existing) {
        const r = db
          .prepare('INSERT INTO attendance (member_id, attendance_date, check_in_time, workout_zone) VALUES (?, ?, ?, ?)')
          .run(memberId, today, nowTime, zone);
        res.status(201).json({ action: 'checked_in', attendance_id: Number(r.lastInsertRowid) });
      } else if (!existing.check_out_time) {
        db.prepare('UPDATE attendance SET check_out_time = ? WHERE attendance_id = ?').run(nowTime, existing.attendance_id);
        res.json({ action: 'checked_out', attendance_id: existing.attendance_id });
      } else {
        res.status(409).json({ error: 'Duplicate attendance denied: Member already completed today’s visit.' });
      }
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // ---------------- WORKOUT & DIET PLANNERS ----------------
  app.get('/api/workouts', requireAdmin, (_req, res) => {
    const workouts = db
      .prepare(
        `SELECT w.*, m.full_name AS member_name, m.member_code, COALESCE(t.full_name, 'Self-Guided') AS trainer_name
         FROM workout_plans w
         INNER JOIN members m ON w.member_id = m.member_id
         LEFT JOIN trainers t ON w.trainer_id = t.trainer_id
         ORDER BY w.workout_id DESC`
      )
      .all();
    res.json({ workouts });
  });

  app.post('/api/workouts', requireAdmin, (req, res) => {
    const b = req.body || {};
    try {
      const r = db
        .prepare(
          `INSERT INTO workout_plans (member_id, trainer_id, plan_title, day_of_week, exercises, duration_minutes, image_url)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          Number(b.member_id),
          b.trainer_id ? Number(b.trainer_id) : null,
          String(b.plan_title || '').trim(),
          String(b.day_of_week || 'Monday'),
          String(b.exercises || '').trim(),
          Number(b.duration_minutes || 60),
          String(b.image_url || '/src/assets/images/fitzone_workout_strength_1796663403023.jpg')
        );
      res.status(201).json({ workout_id: Number(r.lastInsertRowid) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  app.get('/api/diets', requireAdmin, (_req, res) => {
    const diets = db
      .prepare(
        `SELECT d.*, m.full_name AS member_name, m.member_code
         FROM diet_plans d
         INNER JOIN members m ON d.member_id = m.member_id
         ORDER BY d.diet_id DESC`
      )
      .all();
    res.json({ diets });
  });

  app.post('/api/diets', requireAdmin, (req, res) => {
    const b = req.body || {};
    try {
      const r = db
        .prepare(
          `INSERT INTO diet_plans (member_id, plan_title, meal_slot, food_items, calories, protein_grams)
           VALUES (?, ?, ?, ?, ?, ?)`
        )
        .run(
          Number(b.member_id),
          String(b.plan_title || '').trim(),
          String(b.meal_slot || 'Breakfast'),
          String(b.food_items || '').trim(),
          Number(b.calories || 500),
          Number(b.protein_grams || 30)
        );
      res.status(201).json({ diet_id: Number(r.lastInsertRowid) });
    } catch (err) {
      res.status(400).json({ error: (err as Error).message });
    }
  });

  // ---------------- NOTIFICATIONS ----------------
  app.post('/api/notifications/:id/read', requireAdmin, (req, res) => {
    db.prepare('UPDATE notifications SET is_read = 1 WHERE notification_id = ?').run(Number(req.params.id));
    res.json({ ok: true });
  });

  // ---------------- REPORTS & DBMS EXPLORER ----------------
  app.get('/api/reports', requireAdmin, (_req, res) => {
    const aggregates = db
      .prepare("SELECT COUNT(*) AS total_payments, COALESCE(SUM(amount),0) AS total_revenue, COALESCE(ROUND(AVG(amount),2),0) AS avg_payment, COALESCE(MAX(amount),0) AS max_payment, COALESCE(MIN(amount),0) AS min_payment FROM payments WHERE payment_status = 'Completed'")
      .get();

    const paymentMethodSummary = db
      .prepare("SELECT payment_method, COUNT(*) AS tx_count, SUM(amount) AS total_amount, ROUND(AVG(amount),2) AS avg_amount FROM payments WHERE payment_status='Completed' GROUP BY payment_method ORDER BY total_amount DESC")
      .all();

    const aboveAverageMembers = db
      .prepare(
        `SELECT m.member_code, m.full_name, p.plan_name, pay.amount
         FROM members m
         INNER JOIN payments pay ON m.member_id = pay.member_id
         INNER JOIN membership_plans p ON pay.plan_id = p.plan_id
         WHERE pay.payment_status = 'Completed'
           AND pay.amount > (SELECT AVG(amount) FROM payments WHERE payment_status = 'Completed')
         ORDER BY pay.amount DESC`
      )
      .all();

    const neverAttendedMembers = db
      .prepare('SELECT member_code, full_name, phone, status FROM members WHERE member_id NOT IN (SELECT DISTINCT member_id FROM attendance)')
      .all();

    const highestAttendanceMembers = db
      .prepare(
        `SELECT m.member_code, m.full_name, COUNT(a.attendance_id) AS visit_count
         FROM members m
         INNER JOIN attendance a ON m.member_id = a.member_id
         GROUP BY m.member_id, m.member_code, m.full_name
         HAVING COUNT(a.attendance_id) = (
           SELECT MAX(vc) FROM (SELECT COUNT(*) AS vc FROM attendance GROUP BY member_id)
         )`
      )
      .all();

    const expiredMembersView = db.prepare("SELECT member_code, full_name, phone, plan_name, expiry_date FROM vw_active_members_directory WHERE status = 'Expired'").all();
    const auditLogs = db.prepare('SELECT * FROM audit_logs ORDER BY log_id DESC LIMIT 20').all();

    const sqlPath = path.resolve(process.cwd(), 'gym_management', 'database', 'gym_management.sql');
    const mysqlScript = fs.existsSync(sqlPath) ? fs.readFileSync(sqlPath, 'utf8') : '';

    res.json({
      aggregates,
      paymentMethodSummary,
      aboveAverageMembers,
      neverAttendedMembers,
      highestAttendanceMembers,
      expiredMembersView,
      auditLogs,
      mysqlScript,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({ server: { middlewareMode: true }, appType: 'spa' });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(process.cwd(), 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(process.cwd(), 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`FITZONE live server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
