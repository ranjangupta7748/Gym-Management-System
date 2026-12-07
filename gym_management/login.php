<?php
require_once __DIR__ . '/db_connect.php';

if (!empty($_SESSION['fitzone_admin'])) {
    header('Location: dashboard.php');
    exit;
}

$error = '';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $username = trim((string) ($_POST['username'] ?? ''));
    $password = (string) ($_POST['password'] ?? '');

    if ($username === '' || $password === '') {
        $error = 'Please enter both username and password.';
    } else {
        $pdo = get_pdo();
        $stmt = $pdo->prepare('SELECT admin_id, username, full_name, email, password_hash, role FROM Admins WHERE username = ? OR email = ? LIMIT 1');
        $stmt->execute([$username, $username]);
        $admin = $stmt->fetch();

        if ($admin && password_verify($password, $admin['password_hash'])) {
            session_regenerate_id(true);
            unset($admin['password_hash']);
            $_SESSION['fitzone_admin'] = $admin;
            header('Location: dashboard.php');
            exit;
        }
        $error = 'Invalid administrator username or password.';
    }
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Admin Login – FITZONE</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="css/style.css" />
</head>
<body class="min-vh-100 d-flex align-items-center">
  <div class="container py-5">
    <div class="row g-0 fz-card overflow-hidden">
      <div class="col-lg-6 d-none d-lg-block position-relative" style="background: url('images/login_backdrop.jpg') center/cover no-repeat; min-height: 480px;">
        <div class="position-absolute inset-0 w-100 h-100" style="background: linear-gradient(180deg, rgba(11,13,18,0.25), rgba(11,13,18,0.9));"></div>
        <div class="position-relative p-5 h-100 d-flex flex-column justify-content-end">
          <h3 class="fw-bold text-white">FITZONE Operations Portal</h3>
          <p class="text-light opacity-75 mb-0">Secure MySQL-backed administration for memberships, trainers, payments, and attendance.</p>
        </div>
      </div>
      <div class="col-lg-6 p-4 p-md-5 d-flex flex-column justify-content-center">
        <div class="d-flex justify-content-between align-items-center mb-4">
          <h2 class="fw-bold mb-0">Admin Sign In</h2>
          <a href="index.php" class="small text-decoration-none" style="color: var(--fz-orange);">Back to Site</a>
        </div>
        <?php if ($error !== ''): ?>
          <div class="alert alert-danger py-2 small"><?= e($error) ?></div>
        <?php endif; ?>
        <form method="POST" class="vstack gap-3">
          <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
          <div>
            <label class="form-label small text-secondary">Username or Email</label>
            <input type="text" name="username" class="form-control bg-dark text-white border-secondary" required placeholder="admin" />
          </div>
          <div>
            <label class="form-label small text-secondary">Password</label>
            <input type="password" name="password" class="form-control bg-dark text-white border-secondary" required placeholder="Enter password" />
          </div>
          <button type="submit" class="btn btn-fz w-100 py-2 mt-2">Sign In to Dashboard</button>
        </form>
      </div>
    </div>
  </div>
</body>
</html>
