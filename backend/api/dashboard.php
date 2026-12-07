<?php
declare(strict_types=1);

/**
 * FITZONE Dashboard KPI & Analytics Endpoint
 * File: backend/api/dashboard.php
 * Uses Stored Procedure sp_get_dashboard_kpis and Views
 */

require_once __DIR__ . '/../middleware/auth.php';
handle_preflight();
require_admin_auth();

$pdo = get_db_connection();

// Run stored procedure for core KPIs
$kpiStmt = $pdo->query('CALL sp_get_dashboard_kpis()');
$kpis = $kpiStmt->fetch() ?: [];
$kpiStmt->closeCursor();

// Monthly revenue view
$revenueSeries = $pdo->query(
    'SELECT billing_month, transaction_count, total_revenue, avg_ticket_size FROM vw_monthly_revenue_summary ORDER BY billing_month ASC LIMIT 6'
)->fetchAll();

// Membership distribution by plan (JOIN + GROUP BY)
$planBreakdown = $pdo->query(
    'SELECT p.plan_name, COUNT(m.member_id) AS member_count, COALESCE(SUM(p.price), 0) AS projected_value
     FROM membership_plans p
     LEFT JOIN members m ON p.plan_id = m.plan_id AND m.status = "Active"
     GROUP BY p.plan_id, p.plan_name
     ORDER BY member_count DESC'
)->fetchAll();

// Expiring soon members from View
$expiringSoon = $pdo->query(
    'SELECT member_id, member_code, full_name, plan_name, expiry_date, days_remaining
     FROM vw_active_members_directory
     WHERE status = "Active" AND days_remaining BETWEEN 0 AND 14
     ORDER BY days_remaining ASC
     LIMIT 6'
)->fetchAll();

// Recent trigger-generated audit events
$auditTrail = $pdo->query(
    'SELECT log_id, table_name, action_type, record_id, summary, performed_at
     FROM audit_logs
     ORDER BY log_id DESC
     LIMIT 8'
)->fetchAll();

send_json([
    'kpis'           => $kpis,
    'revenue_series' => $revenueSeries,
    'plan_breakdown' => $planBreakdown,
    'expiring_soon'  => $expiringSoon,
    'audit_trail'    => $auditTrail,
]);
