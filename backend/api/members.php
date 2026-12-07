<?php
declare(strict_types=1);

/**
 * FITZONE Members CRUD & Search Endpoint
 * File: backend/api/members.php
 */

require_once __DIR__ . '/../middleware/auth.php';
handle_preflight();
require_admin_auth();

$pdo = get_db_connection();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $search = trim((string) ($_GET['search'] ?? ''));
    $status = trim((string) ($_GET['status'] ?? 'all'));

    $sql = 'SELECT * FROM vw_active_members_directory WHERE 1=1';
    $params = [];

    if ($search !== '') {
        $sql .= ' AND (full_name LIKE ? OR member_code LIKE ? OR email LIKE ? OR phone LIKE ?)';
        $like = '%' . $search . '%';
        array_push($params, $like, $like, $like, $like);
    }
    if ($status !== '' && strtolower($status) !== 'all') {
        $sql .= ' AND status = ?';
        $params[] = $status;
    }

    $sql .= ' ORDER BY member_id DESC';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    send_json(['members' => $stmt->fetchAll()]);
}

if ($method === 'POST') {
    $b = read_json_body();
    $code    = 'FZ-' . random_int(1010, 9999);
    $trainer = !empty($b['trainer_id']) ? (int) $b['trainer_id'] : null;

    $stmt = $pdo->prepare('CALL sp_register_member_with_payment(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $invoiceNo = 'INV-' . date('Y') . '-' . strtoupper(bin2hex(random_bytes(2)));
    $stmt->execute([
        $code,
        trim((string) ($b['full_name'] ?? '')),
        trim((string) ($b['email'] ?? '')),
        trim((string) ($b['phone'] ?? '')),
        (string) ($b['gender'] ?? 'Male'),
        (int) ($b['age'] ?? 25),
        trim((string) ($b['fitness_goal'] ?? 'General Conditioning')),
        (int) ($b['plan_id'] ?? 1),
        $trainer,
        (string) ($b['payment_method'] ?? 'Card'),
        $invoiceNo,
    ]);
    $res = $stmt->fetch();
    $stmt->closeCursor();

    send_json(['message' => 'Member registered and initial invoice recorded.', 'member_id' => $res['new_member_id'] ?? null], 201);
}

if ($method === 'PUT') {
    $b = read_json_body();
    $id = (int) ($b['member_id'] ?? 0);
    if ($id <= 0) {
        send_json(['error' => 'Valid member_id is required.'], 422);
    }
    $trainer = !empty($b['trainer_id']) ? (int) $b['trainer_id'] : null;

    $stmt = $pdo->prepare(
        'UPDATE members
         SET full_name = ?, email = ?, phone = ?, gender = ?, age = ?, fitness_goal = ?,
             plan_id = ?, trainer_id = ?, status = ?, emergency_contact = ?
         WHERE member_id = ?'
    );
    $stmt->execute([
        trim((string) ($b['full_name'] ?? '')),
        trim((string) ($b['email'] ?? '')),
        trim((string) ($b['phone'] ?? '')),
        (string) ($b['gender'] ?? 'Male'),
        (int) ($b['age'] ?? 25),
        trim((string) ($b['fitness_goal'] ?? 'General Conditioning')),
        (int) ($b['plan_id'] ?? 1),
        $trainer,
        (string) ($b['status'] ?? 'Active'),
        trim((string) ($b['emergency_contact'] ?? '')),
        $id,
    ]);

    send_json(['message' => 'Member updated successfully.']);
}

if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    if ($id <= 0) {
        send_json(['error' => 'Valid member id is required.'], 422);
    }
    $stmt = $pdo->prepare('DELETE FROM members WHERE member_id = ?');
    $stmt->execute([$id]);
    send_json(['message' => 'Member deleted and archived in audit log.']);
}

send_json(['error' => 'Method not allowed.'], 405);
