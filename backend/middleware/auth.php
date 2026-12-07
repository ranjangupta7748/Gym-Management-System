<?php
declare(strict_types=1);

/**
 * FITZONE Gym Management System - Admin Auth & Token Middleware
 * File: backend/middleware/auth.php
 */

require_once __DIR__ . '/../config/database.php';

function get_token_secret(): string
{
    $secret = getenv('FITZONE_TOKEN_SECRET');
    if (is_string($secret) && strlen($secret) >= 16) {
        return $secret;
    }
    $keyFile = sys_get_temp_dir() . '/fitzone_php_hmac.key';
    if (!file_exists($keyFile)) {
        file_put_contents($keyFile, bin2hex(random_bytes(32)), LOCK_EX);
    }
    return trim((string) file_get_contents($keyFile));
}

function create_auth_token(array $admin): string
{
    $payload = [
        'admin_id'  => (int) $admin['admin_id'],
        'username'  => (string) $admin['username'],
        'full_name' => (string) $admin['full_name'],
        'role'      => (string) $admin['role'],
        'exp'       => time() + 86400,
    ];
    $encoded = rtrim(strtr(base64_encode(json_encode($payload)), '+/', '-_'), '=');
    $sig = hash_hmac('sha256', $encoded, get_token_secret());
    return $encoded . '.' . $sig;
}

function require_admin_auth(): array
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (!preg_match('/^Bearer\s+(.+)$/i', $header, $matches)) {
        send_json(['error' => 'Unauthorized: Missing bearer token.'], 401);
    }

    $parts = explode('.', $matches[1], 2);
    if (count($parts) !== 2) {
        send_json(['error' => 'Unauthorized: Malformed token.'], 401);
    }

    [$encoded, $sig] = $parts;
    $expected = hash_hmac('sha256', $encoded, get_token_secret());
    if (!hash_equals($expected, $sig)) {
        send_json(['error' => 'Unauthorized: Invalid token signature.'], 401);
    }

    $json = base64_decode(strtr($encoded, '-_', '+/'), true);
    $data = json_decode((string) $json, true);
    if (!is_array($data) || ($data['exp'] ?? 0) < time()) {
        send_json(['error' => 'Unauthorized: Session expired.'], 401);
    }

    return $data;
}
