<?php
declare(strict_types=1);

/**
 * FITZONE Attendance Management Endpoint
 * File: backend/api/attendance.php
 */

require_once __DIR__ . '/../middleware/auth.php';
handle_preflight();
require_admin_auth();

$pdo = get_db_connection();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $date = trim((string) ($_GET['date'] ?? date('Y-m-d')));
    $stmt = $pdo->prepare(
        'SELECT * FROM vw_daily_attendance_log WHERE attendance_date = ? ORDER BY check_in_time DESC'
    );
    $stmt->execute([$date]);
    send_json(['attendance' => $stmt->fetchAll(), 'date' => $date]);
}

if ($method === 'POST') {
    $b = read_json_body();
    $memberId = (int) ($b['member_id'] ?? 0);
    $zone     = trim((string) ($b['workout_zone'] ?? 'Main Floor'));

    if ($memberId <= 0) {
        send_json(['error' => 'Valid member_id is required.'], 422);
    }

    try {
        $stmt = $pdo->prepare('CALL sp_mark_attendance(?, ?)');
        $stmt->execute([$memberId, $zone]);
        $result = $stmt->fetch();
        $stmt->closeCursor();
        send_json(['message' => 'Attendance recorded.', 'result' => $result], 201);
    } catch (PDOException $e) {
        send_json(['error' => $e->getMessage()], 400);
    }
}

send_json(['error' => 'Method not allowed.'], 405);
