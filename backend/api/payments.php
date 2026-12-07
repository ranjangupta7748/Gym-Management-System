<?php
declare(strict_types=1);

/**
 * FITZONE Payments Ledger Endpoint
 * File: backend/api/payments.php
 */

require_once __DIR__ . '/../middleware/auth.php';
handle_preflight();
require_admin_auth();

$pdo = get_db_connection();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $sql = 'SELECT pay.payment_id, pay.invoice_no, pay.amount, pay.payment_method,
                   pay.payment_date, pay.payment_status, pay.notes,
                   m.member_id, m.member_code, m.full_name AS member_name,
                   p.plan_id, p.plan_name
            FROM payments pay
            INNER JOIN members m ON pay.member_id = m.member_id
            INNER JOIN membership_plans p ON pay.plan_id = p.plan_id
            ORDER BY pay.payment_date DESC, pay.payment_id DESC';
    send_json(['payments' => $pdo->query($sql)->fetchAll()]);
}

if ($method === 'POST') {
    $b = read_json_body();
    $invoice = 'INV-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(2)));
    $stmt = $pdo->prepare(
        'INSERT INTO payments (invoice_no, member_id, plan_id, amount, payment_method, payment_date, payment_status, notes)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $invoice,
        (int) ($b['member_id'] ?? 0),
        (int) ($b['plan_id'] ?? 0),
        (float) ($b['amount'] ?? 0),
        (string) ($b['payment_method'] ?? 'Card'),
        (string) ($b['payment_date'] ?? date('Y-m-d')),
        (string) ($b['payment_status'] ?? 'Completed'),
        trim((string) ($b['notes'] ?? 'Manual payment entry')),
    ]);

    send_json(['message' => 'Payment logged and member expiry updated by trigger.', 'invoice_no' => $invoice], 201);
}

send_json(['error' => 'Method not allowed.'], 405);
