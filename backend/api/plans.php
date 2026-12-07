<?php
declare(strict_types=1);

/**
 * FITZONE Membership Plans & Renewal Endpoint
 * File: backend/api/plans.php
 */

require_once __DIR__ . '/../middleware/auth.php';
handle_preflight();
require_admin_auth();

$pdo = get_db_connection();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = $_GET['action'] ?? '';

if ($method === 'GET') {
    $sql = 'SELECT p.*,
                   COUNT(CASE WHEN m.status = "Active" THEN 1 END) AS active_subscribers,
                   COALESCE(SUM(CASE WHEN pay.payment_status = "Completed" THEN pay.amount ELSE 0 END), 0) AS total_revenue
            FROM membership_plans p
            LEFT JOIN members m ON p.plan_id = m.plan_id
            LEFT JOIN payments pay ON p.plan_id = pay.plan_id
            GROUP BY p.plan_id
            ORDER BY p.price ASC';
    send_json(['plans' => $pdo->query($sql)->fetchAll()]);
}

if ($method === 'POST' && $action === 'renew') {
    $b = read_json_body();
    $memberId = (int) ($b['member_id'] ?? 0);
    $planId   = (int) ($b['plan_id'] ?? 0);
    $methodPm = (string) ($b['payment_method'] ?? 'Card');
    $notes    = trim((string) ($b['notes'] ?? 'Membership renewal'));
    $invoice  = 'INV-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(2)));

    if ($memberId <= 0 || $planId <= 0) {
        send_json(['error' => 'Member and plan are required for renewal.'], 422);
    }

    $stmt = $pdo->prepare('CALL sp_renew_membership(?, ?, ?, ?, ?)');
    $stmt->execute([$memberId, $planId, $methodPm, $invoice, $notes]);
    $stmt->closeCursor();

    send_json(['message' => 'Membership renewed and expiry extended via trigger.', 'invoice_no' => $invoice], 201);
}

if ($method === 'POST') {
    $b = read_json_body();
    $stmt = $pdo->prepare(
        'INSERT INTO membership_plans (plan_name, description, duration_days, price, includes_pt, max_freeze_days, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        trim((string) ($b['plan_name'] ?? '')),
        trim((string) ($b['description'] ?? '')),
        (int) ($b['duration_days'] ?? 30),
        (float) ($b['price'] ?? 59),
        !empty($b['includes_pt']) ? 1 : 0,
        (int) ($b['max_freeze_days'] ?? 7),
        1,
    ]);
    send_json(['message' => 'Membership plan created.', 'plan_id' => (int) $pdo->lastInsertId()], 201);
}

send_json(['error' => 'Method not allowed.'], 405);
