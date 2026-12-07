<?php
require_once __DIR__ . '/../db_connect.php';
$admin = require_admin('../login.php');
$pdo = get_pdo();
$msg = '';
$err = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    try {
        $stmt = $pdo->prepare('INSERT INTO Attendance (member_id, attendance_date, check_in_time, workout_zone) VALUES (?, CURDATE(), CURTIME(), ?)');
        $stmt->execute([(int)$_POST['member_id'], (string)$_POST['workout_zone']]);
        $msg = 'Attendance marked successfully.';
    } catch (PDOException $ex) {
        $err = $ex->getMessage();
    }
}

$date = (string)($_GET['date'] ?? date('Y-m-d'));
$memberSearch = trim((string)($_GET['member_code'] ?? ''));

$sql = 'SELECT a.*, m.member_code, m.full_name FROM Attendance a INNER JOIN Members m ON a.member_id=m.member_id WHERE 1=1';
$params = [];
if ($memberSearch !== '') {
    $sql .= ' AND m.member_code LIKE ?';
    $params[] = "%$memberSearch%";
} else {
    $sql .= ' AND a.attendance_date = ?';
    $params[] = $date;
}
$sql .= ' ORDER BY a.attendance_id DESC';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$logs = $stmt->fetchAll();

$members = $pdo->query('SELECT member_id, member_code, full_name, membership_status FROM Members ORDER BY full_name ASC')->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Attendance – FITZONE</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="../css/style.css" />
</head>
<body>
<div class="d-flex">
  <?php include __DIR__ . '/../_nav.php'; ?>
  <main class="flex-grow-1 p-4">
    <h2 class="fw-bold mb-4">Attendance Management</h2>
    <?php if ($msg): ?><div class="alert alert-success py-2 small"><?= e($msg) ?></div><?php endif; ?>
    <?php if ($err): ?><div class="alert alert-danger py-2 small"><?= e($err) ?></div><?php endif; ?>

    <div class="fz-card p-4 mb-4">
      <h5 class="fw-bold mb-2">Mark Attendance (Trigger-Protected)</h5>
      <p class="small text-secondary">SQL trigger blocks duplicate check-ins on the same day and blocks Expired members.</p>
      <form method="POST" class="row g-3">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <div class="col-md-5"><select name="member_id" class="form-select bg-dark text-white border-secondary"><?php foreach ($members as $m): ?><option value="<?= (int)$m['member_id'] ?>"><?= e($m['member_code'].' — '.$m['full_name'].' ('.$m['membership_status'].')') ?></option><?php endforeach; ?></select></div>
        <div class="col-md-4"><select name="workout_zone" class="form-select bg-dark text-white border-secondary"><option>Strength Floor</option><option>Power Racks</option><option>Turf &amp; Conditioning</option><option>HIIT Studio</option></select></div>
        <div class="col-md-3"><button class="btn btn-fz w-100">Mark Check-In</button></div>
      </form>
    </div>

    <div class="fz-card p-4">
      <form method="GET" class="row g-2 mb-3">
        <div class="col-md-3"><input type="date" name="date" value="<?= e($date) ?>" class="form-control bg-dark text-white border-secondary" /></div>
        <div class="col-md-4"><input name="member_code" value="<?= e($memberSearch) ?>" placeholder="Search by Member ID (e.g. FZ-1001)" class="form-control bg-dark text-white border-secondary" /></div>
        <div class="col-md-2"><button class="btn btn-fz w-100">View</button></div>
      </form>
      <table class="table fz-table">
        <thead><tr><th>Code</th><th>Member</th><th>Date</th><th>Check In</th><th>Zone</th></tr></thead>
        <tbody>
          <?php foreach ($logs as $l): ?>
            <tr><td><?= e($l['member_code']) ?></td><td><?= e($l['full_name']) ?></td><td><?= e($l['attendance_date']) ?></td><td><?= e($l['check_in_time']) ?></td><td><?= e($l['workout_zone']) ?></td></tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </main>
</div>
</body>
</html>
