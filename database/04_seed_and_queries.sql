-- ============================================================================
-- FITZONE Gym Management System - Seed Data & DBMS Demonstration Queries
-- File: database/04_seed_and_queries.sql
-- ============================================================================

USE fitzone_db;

-- Default admin user (password: admin123 hashed with PHP password_hash BCRYPT)
-- Replace password hash in production before deployment.
INSERT INTO admins (username, full_name, email, password_hash, role) VALUES
('admin', 'Aarav Kulkarni', 'admin@fitzone.club', '$2y$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Super Admin');

-- Trainers
INSERT INTO trainers (full_name, email, phone, specialty, certification, experience_years, monthly_salary, status, hire_date, avatar_url) VALUES
('Marcus Vance',  'marcus@fitzone.club', '+1-555-0101', 'Strength & Powerlifting', 'CSCS / NSCA', 8, 4800.00, 'Active', '2022-03-14', '/src/assets/images/trainer_avatar_marcus_1796662445436.jpg'),
('Elena Rostova', 'elena@fitzone.club',  '+1-555-0102', 'HIIT & Athletic Mobility', 'NASM-CPT',    6, 4400.00, 'Active', '2023-01-10', '/src/assets/images/trainer_avatar_elena_1796662446939.jpg'),
('Dev Patel',     'dev@fitzone.club',    '+1-555-0103', 'Functional & Nutrition',   'ACE-CPT',     5, 4200.00, 'Active', '2023-08-22', '/src/assets/images/trainer_avatar_dev_1796662446569.jpg'),
('Sora Takahashi','sora@fitzone.club',   '+1-555-0104', 'Olympic Lifting',          'USAW-L2',     7, 4600.00, 'On Leave','2022-11-05', NULL);

-- Membership Plans
INSERT INTO membership_plans (plan_name, description, duration_days, price, includes_pt, max_freeze_days, is_active) VALUES
('Foundation Monthly', 'Full gym floor, locker rooms, and cardio zone access for 30 days.', 30, 59.00, FALSE, 5, TRUE),
('Performance Quarterly', '90-day floor access plus weekly mobility clinic and body scan.', 90, 159.00, FALSE, 14, TRUE),
('Apex Personal Coaching', '90-day unlimited access with 1-on-1 dedicated trainer programming.', 90, 329.00, TRUE, 21, TRUE),
('Annual Iron Club', '365-day all-access pass with priority recovery lounge and coaching.', 365, 599.00, TRUE, 45, TRUE);

-- Members
INSERT INTO members (member_code, full_name, email, phone, gender, age, fitness_goal, plan_id, trainer_id, join_date, expiry_date, status, emergency_contact) VALUES
('FZ-1001', 'Rohan Mehta',     'rohan.mehta@example.com',    '+1-555-0201', 'Male',   26, 'Hypertrophy & Strength', 3, 1, DATE_SUB(CURDATE(), INTERVAL 40 DAY), DATE_ADD(CURDATE(), INTERVAL 50 DAY), 'Active',  '+1-555-9201'),
('FZ-1002', 'Maya Lin',        'maya.lin@example.com',       '+1-555-0202', 'Female', 29, 'Marathon Conditioning',  4, 2, DATE_SUB(CURDATE(), INTERVAL 120 DAY), DATE_ADD(CURDATE(), INTERVAL 245 DAY), 'Active', '+1-555-9202'),
('FZ-1003', 'Jordan Brooks',   'jordan.b@example.com',       '+1-555-0203', 'Male',   34, 'Fat Loss & Mobility',    2, 3, DATE_SUB(CURDATE(), INTERVAL 85 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY),  'Active',  '+1-555-9203'),
('FZ-1004', 'Nadia Al-Mansoor','nadia.am@example.com',       '+1-555-0204', 'Female', 24, 'Powerlifting Meet Prep', 3, 1, DATE_SUB(CURDATE(), INTERVAL 60 DAY), DATE_ADD(CURDATE(), INTERVAL 30 DAY), 'Active',  '+1-555-9204'),
('FZ-1005', 'Lucas Moreau',    'lucas.m@example.com',        '+1-555-0205', 'Male',   31, 'General Conditioning',   1, NULL, DATE_SUB(CURDATE(), INTERVAL 45 DAY), DATE_SUB(CURDATE(), INTERVAL 15 DAY), 'Expired', '+1-555-9205'),
('FZ-1006', 'Priya Nair',      'priya.nair@example.com',     '+1-555-0206', 'Female', 27, 'Metabolic Conditioning', 2, 2, DATE_SUB(CURDATE(), INTERVAL 25 DAY), DATE_ADD(CURDATE(), INTERVAL 65 DAY), 'Active',  '+1-555-9206'),
('FZ-1007', 'Ethan Vance',     'ethan.v@example.com',        '+1-555-0207', 'Male',   22, 'Athletic Explosiveness', 4, 1, DATE_SUB(CURDATE(), INTERVAL 15 DAY), DATE_ADD(CURDATE(), INTERVAL 350 DAY),'Active',  '+1-555-9207'),
('FZ-1008', 'Chloe Bennett',   'chloe.b@example.com',        '+1-555-0208', 'Female', 35, 'Posture & Core',         1, 3, DATE_SUB(CURDATE(), INTERVAL 10 DAY), DATE_ADD(CURDATE(), INTERVAL 20 DAY), 'Frozen',  '+1-555-9208');

-- Payments (Seeded directly for historical months + current month)
INSERT INTO payments (invoice_no, member_id, plan_id, amount, payment_method, payment_date, payment_status, notes) VALUES
('INV-2026-001', 1, 3, 329.00, 'Card',          DATE_SUB(CURDATE(), INTERVAL 40 DAY), 'Completed', 'Apex enrollment'),
('INV-2026-002', 2, 4, 599.00, 'Bank Transfer', DATE_SUB(CURDATE(), INTERVAL 120 DAY),'Completed', 'Annual Iron Club'),
('INV-2026-003', 3, 2, 159.00, 'UPI',           DATE_SUB(CURDATE(), INTERVAL 85 DAY), 'Completed', 'Quarterly plan'),
('INV-2026-004', 4, 3, 329.00, 'Card',          DATE_SUB(CURDATE(), INTERVAL 60 DAY), 'Completed', 'Powerlifting coaching'),
('INV-2026-005', 5, 1,  59.00, 'Cash',          DATE_SUB(CURDATE(), INTERVAL 45 DAY), 'Completed', 'Monthly walk-in'),
('INV-2026-006', 6, 2, 159.00, 'UPI',           DATE_SUB(CURDATE(), INTERVAL 25 DAY), 'Completed', 'Quarterly renewal'),
('INV-2026-007', 7, 4, 599.00, 'Card',          DATE_SUB(CURDATE(), INTERVAL 15 DAY), 'Completed', 'Annual Iron Club'),
('INV-2026-008', 8, 1,  59.00, 'UPI',           DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'Completed', 'Monthly starter');

-- Attendance
INSERT INTO attendance (member_id, attendance_date, check_in_time, check_out_time, workout_zone) VALUES
(1, CURDATE(), DATE_SUB(NOW(), INTERVAL 2 HOUR), DATE_SUB(NOW(), INTERVAL 45 MINUTE), 'Free Weights'),
(2, CURDATE(), DATE_SUB(NOW(), INTERVAL 90 MINUTE), NULL, 'Turf & Conditioning'),
(4, CURDATE(), DATE_SUB(NOW(), INTERVAL 50 MINUTE), NULL, 'Power Racks'),
(6, DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 25 HOUR), DATE_SUB(NOW(), INTERVAL 24 HOUR), 'HIIT Studio'),
(7, DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_SUB(NOW(), INTERVAL 26 HOUR), DATE_SUB(NOW(), INTERVAL 24 HOUR), 'Olympic Platforms');

-- ============================================================================
-- DBMS PROJECT DEMONSTRATION QUERIES (JOINS, AGGREGATES, NESTED QUERIES)
-- ============================================================================

-- Q1. INNER JOIN + LEFT JOIN: Complete member roster with plan pricing and assigned trainer
SELECT m.member_code, m.full_name, m.status, p.plan_name, p.price, COALESCE(t.full_name, 'Unassigned') AS trainer
FROM members m
INNER JOIN membership_plans p ON m.plan_id = p.plan_id
LEFT JOIN trainers t ON m.trainer_id = t.trainer_id
ORDER BY m.expiry_date ASC;

-- Q2. AGGREGATE FUNCTIONS + GROUP BY + HAVING: Revenue by membership plan (plans generating > $200)
SELECT p.plan_name, COUNT(pay.payment_id) AS total_invoices, SUM(pay.amount) AS total_revenue, ROUND(AVG(pay.amount), 2) AS avg_amount
FROM membership_plans p
INNER JOIN payments pay ON p.plan_id = pay.plan_id
WHERE pay.payment_status = 'Completed'
GROUP BY p.plan_id, p.plan_name
HAVING SUM(pay.amount) > 200
ORDER BY total_revenue DESC;

-- Q3. NESTED SUBQUERY (Scalar Subquery): Members whose total spending exceeds average member spend
SELECT m.member_code, m.full_name, SUM(pay.amount) AS total_spent
FROM members m
INNER JOIN payments pay ON m.member_id = pay.member_id
WHERE pay.payment_status = 'Completed'
GROUP BY m.member_id, m.member_code, m.full_name
HAVING SUM(pay.amount) > (
    SELECT AVG(member_total)
    FROM (
        SELECT SUM(amount) AS member_total
        FROM payments
        WHERE payment_status = 'Completed'
        GROUP BY member_id
    ) AS member_totals
);

-- Q4. CORRELATED NESTED QUERY + EXISTS: Trainers who currently coach at least one Active member
SELECT t.trainer_id, t.full_name, t.specialty
FROM trainers t
WHERE EXISTS (
    SELECT 1
    FROM members m
    WHERE m.trainer_id = t.trainer_id AND m.status = 'Active'
);

-- Q5. NESTED QUERY (NOT IN): Active members who have NOT checked in today
SELECT m.member_code, m.full_name, m.phone
FROM members m
WHERE m.status = 'Active'
  AND m.member_id NOT IN (
      SELECT a.member_id
      FROM attendance a
      WHERE a.attendance_date = CURDATE()
  );
