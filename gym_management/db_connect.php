<?php
declare(strict_types=1);

/**
 * FITZONE – Smart Gym Management System
 * Reusable MySQL PDO Connection & Session Security Helpers
 * File: gym_management/db_connect.php
 */

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

function get_pdo(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $host = getenv('MYSQL_HOST') ?: '127.0.0.1';
    $port = getenv('MYSQL_PORT') ?: '3306';
    $db   = getenv('MYSQL_DATABASE') ?: 'gym_management';
    $user = getenv('MYSQL_USER') ?: 'root';
    $pass = getenv('MYSQL_PASSWORD') ?: '';

    $dsn = sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $host, $port, $db);
    $options = [
        PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES   => false,
    ];

    try {
        $pdo = new PDO($dsn, $user, $pass, $options);
        return $pdo;
    } catch (PDOException $ex) {
        die('Database connection failed. Ensure MySQL is running in XAMPP and gym_management.sql is imported.');
    }
}

function e(?string $value): string
{
    return htmlspecialchars((string) ($value ?? ''), ENT_QUOTES, 'UTF-8');
}

function require_admin(string $redirectTo = 'login.php'): array
{
    if (empty($_SESSION['fitzone_admin'])) {
        header('Location: ' . $redirectTo);
        exit;
    }
    return $_SESSION['fitzone_admin'];
}

function csrf_token(): string
{
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verify_csrf(): void
{
    $posted = $_POST['csrf_token'] ?? '';
    if (!is_string($posted) || !hash_equals($_SESSION['csrf_token'] ?? '', $posted)) {
        http_response_code(403);
        die('Invalid CSRF security token. Please refresh and try again.');
    }
}
