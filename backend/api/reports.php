<?php
declare(strict_types=1);

/**
 * FITZONE Reports & DBMS SQL Demonstration Endpoint
 * File: backend/api/reports.php
 * Showcases: Joins, Aggregate Functions, Nested Queries, Views, Audit Triggers
 */

require_once __DIR__ . '/../middleware/auth.php';
handle_preflight();
require_admin_auth();

$pdo = get_db_connection();

// 1. Aggregate + GROUP BY + HAVING: Revenue by Payment Method
$paymentMethodSummary = $pdo->query(
    'SELECT payment_method, COUNT(*) AS tx_count, SUM(amount) AS total_amount, ROUND(AVG(amount), 2) AS avg_amount
     FROM payments
     WHERE payment_status = "Completed"
     GROUP BY payment_method
     ORDER BY total_amount DESC'
)->fetchAll();

// 2. Nested Subquery: High-Value Members spending above average member spend
$highValueMembers = $pdo->query(
    'SELECT m.member_code, m.full_name, p.plan_name, SUM(pay.amount) AS total_spent
     FROM members m
     INNER JOIN membership_plans p ON m.plan_id = p.plan_id
     INNER JOIN payments pay ON m.member_id = pay.member_id
     WHERE pay.payment_status = "Completed"
     GROUP BY m.member_id, m.member_code, m.full_name, p.plan_name
     HAVING SUM(pay.amount) > (
         SELECT AVG(member_sum) FROM (
             SELECT SUM(amount) AS member_sum FROM payments WHERE payment_status = "Completed" GROUP BY member_id
         ) AS totals
     )
     ORDER BY total_spent DESC'
)->fetchAll();

// 3. Correlated Subquery (NOT IN): Active members absent today
$absentActiveMembers = $pdo->query(
    'SELECT m.member_code, m.full_name, m.phone, p.plan_name
     FROM members m
     INNER JOIN membership_plans p ON m.plan_id = p.plan_id
     WHERE m.status = "Active"
       AND m.member_id NOT IN (
           SELECT a.member_id FROM attendance a WHERE a.attendance_date = CURDATE()
       )
     ORDER BY m.full_name ASC'
)->fetchAll();

// 4. Trainer Utilization View
$trainerPerformance = $pdo->query('SELECT * FROM vw_trainer_roster ORDER BY attributed_revenue DESC')->fetchAll();

// 5. Trigger Audit Trail
$auditLogs = $pdo->query('SELECT * FROM audit_logs ORDER BY log_id DESC LIMIT 20')->fetchAll();

send_json([
    'payment_method_summary' => $paymentMethodSummary,
    'high_value_members'     => $highValueMembers,
    'absent_active_members'  => $absentActiveMembers,
    'trainer_performance'    => $trainerPerformance,
    'audit_logs'             => $auditLogs,
]);
