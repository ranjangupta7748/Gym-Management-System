<?php
declare(strict_types=1);

/**
 * FITZONE Admin Authentication Endpoint
 * File: backend/api/auth.php
 */

require_once __DIR__ . '/../middleware/auth.php';
handle_preflight();

$pdo = get_db_connection();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$action = $_GET['action'] ?? '';

if ($method === 'GET' && $action === 'status') {
    $count = (int) $pdo->query('SELECT COUNT(*) FROM admins')->fetchColumn();
    send_json(['needs_setup' => $count === 0]);
}

if ($method === 'GET' && $action === 'me') {
    $admin = require_admin_auth();
    send_json(['admin' => $admin]);
}

if ($method === 'POST' && $action === 'setup') {
    $count = (int) $pdo->query('SELECT COUNT(*) FROM admins')->fetchColumn();
    if ($count > 0) {
        send_json(['error' => 'Admin account already initialized.'], 409);
    }
    $body = read_json_body();
    $username = trim((string) ($body['username'] ?? 'admin'));
    $fullName = trim((string) ($body['full_name'] ?? 'Club Administrator'));
    $email    = trim((string) ($body['email'] ?? 'admin@fitzone.club'));
    $password = (string) ($body['password'] ?? '');

    if (strlen($password) < 6) {
        send_json(['error' => 'Password must be at least 6 characters.'], 422);
    }

    $stmt = $pdo->prepare(
        'INSERT INTO admins (username, full_name, email, password_hash, role) VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([$username, $fullName, $email, password_hash($password, PASSWORD_BCRYPT), 'Super Admin']);
    $adminId = (int) $pdo->lastInsertId();

    $admin = [
        'admin_id'  => $adminId,
        'username'  => $username,
        'full_name' => $fullName,
        'role'      => 'Super Admin',
    ];
    send_json(['token' => create_auth_token($admin), 'admin' => $admin], 201);
}

if ($method === 'POST') {
    $body = read_json_body();
    $identifier = trim((string) ($body['username'] ?? ''));
    $password   = (string) ($body['password'] ?? '');

    if ($identifier === '' || $password === '') {
        send_json(['error' => 'Username and password are required.'], 422);
    }

    $stmt = $pdo->prepare(
        'SELECT admin_id, username, full_name, email, password_hash, role FROM admins WHERE username = ? OR email = ? LIMIT 1'
    );
    $stmt->execute([$identifier, $identifier]);
    $admin = $stmt->fetch();

    if (!$admin || !password_verify($password, $admin['password_hash'])) {
        send_json(['error' => 'Invalid admin credentials.'], 401);
    }

    unset($admin['password_hash']);
    send_json(['token' => create_auth_token($admin), 'admin' => $admin]);
}

send_json(['error' => 'Method not allowed.'], 405);
