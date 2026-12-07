<?php
declare(strict_types=1);

/**
 * FITZONE Trainers Management Endpoint
 * File: backend/api/trainers.php
 */

require_once __DIR__ . '/../middleware/auth.php';
handle_preflight();
require_admin_auth();

$pdo = get_db_connection();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $rows = $pdo->query('SELECT * FROM vw_trainer_roster ORDER BY trainer_id ASC')->fetchAll();
    send_json(['trainers' => $rows]);
}

if ($method === 'POST') {
    $b = read_json_body();
    $stmt = $pdo->prepare(
        'INSERT INTO trainers (full_name, email, phone, specialty, certification, experience_years, monthly_salary, status, hire_date)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        trim((string) ($b['full_name'] ?? '')),
        trim((string) ($b['email'] ?? '')),
        trim((string) ($b['phone'] ?? '')),
        trim((string) ($b['specialty'] ?? '')),
        trim((string) ($b['certification'] ?? '')),
        (int) ($b['experience_years'] ?? 1),
        (float) ($b['monthly_salary'] ?? 3500),
        (string) ($b['status'] ?? 'Active'),
        (string) ($b['hire_date'] ?? date('Y-m-d')),
    ]);
    send_json(['message' => 'Trainer added.', 'trainer_id' => (int) $pdo->lastInsertId()], 201);
}

if ($method === 'PUT') {
    $b = read_json_body();
    $id = (int) ($b['trainer_id'] ?? 0);
    if ($id <= 0) {
        send_json(['error' => 'Valid trainer_id is required.'], 422);
    }
    $stmt = $pdo->prepare(
        'UPDATE trainers
         SET full_name = ?, email = ?, phone = ?, specialty = ?, certification = ?,
             experience_years = ?, monthly_salary = ?, status = ?
         WHERE trainer_id = ?'
    );
    $stmt->execute([
        trim((string) ($b['full_name'] ?? '')),
        trim((string) ($b['email'] ?? '')),
        trim((string) ($b['phone'] ?? '')),
        trim((string) ($b['specialty'] ?? '')),
        trim((string) ($b['certification'] ?? '')),
        (int) ($b['experience_years'] ?? 1),
        (float) ($b['monthly_salary'] ?? 3500),
        (string) ($b['status'] ?? 'Active'),
        $id,
    ]);
    send_json(['message' => 'Trainer profile updated.']);
}

if ($method === 'DELETE') {
    $id = (int) ($_GET['id'] ?? 0);
    $stmt = $pdo->prepare('DELETE FROM trainers WHERE trainer_id = ?');
    $stmt->execute([$id]);
    send_json(['message' => 'Trainer removed. Assigned members unlinked via ON DELETE SET NULL.']);
}

send_json(['error' => 'Method not allowed.'], 405);
