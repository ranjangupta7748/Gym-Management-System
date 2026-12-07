<?php
require_once __DIR__ . '/../db_connect.php';
$admin = require_admin('../login.php');
$pdo = get_pdo();
$msg = '';
$err = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    try {
        $txn = 'TXN-REN-' . strtoupper(bin2hex(random_bytes(3)));
        $stmt = $pdo->prepare('CALL sp_renew_membership(?, ?, ?, ?)');
        $stmt->execute([(int)$_POST['member_id'], (int)$_POST['plan_id'], (string)$_POST['payment_method'], $txn]);
        $stmt->closeCursor();
        $msg = "Membership assigned/renewed successfully (Transaction: $txn).";
    } catch (PDOException $ex) {
        $err = $ex->getMessage();
    }
}

$plans = $pdo->query('SELECT * FROM Plans ORDER BY price ASC')->fetchAll();
$members = $pdo->query('SELECT member_id, member_code, full_name, membership_status FROM Members ORDER BY full_name ASC')->fetchAll();
$history = $pdo->query('SELECT ms.*, m.member_code, m.full_name, p.plan_name FROM Memberships ms INNER JOIN Members m ON ms.member_id=m.member_id INNER JOIN Plans p ON ms.plan_id=p.plan_id ORDER BY ms.membership_id DESC')->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Memberships – FITZONE</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="../css/style.css" />
</head>
<body>
<div class="d-flex">
  <?php include __DIR__ . '/../_nav.php'; ?>
  <main class="flex-grow-1 p-4">
    <h2 class="fw-bold mb-4">Membership Plans &amp; Renewals</h2>
    <?php if ($msg): ?><div class="alert alert-success py-2 small"><?= e($msg) ?></div><?php endif; ?>
    <?php if ($err): ?><div class="alert alert-danger py-2 small"><?= e($err) ?></div><?php endif; ?>

    <div class="row g-4 mb-4">
      <?php foreach ($plans as $p): ?>
        <div class="col-md-6 col-lg-3">
          <div class="fz-card p-4 h-100">
            <div class="small" style="color: var(--fz-orange);"><?= (int)$p['duration_days'] ?> Days</div>
            <h5 class="fw-bold mt-1"><?= e($p['plan_name']) ?></h5>
            <div class="fs-3 fw-bold my-2">₹<?= number_format((float)$p['price'], 0) ?></div>
            <p class="small text-secondary mb-0"><?= e($p['description']) ?></p>
          </div>
        </div>
      <?php endforeach; ?>
    </div>

    <div class="fz-card p-4 mb-4">
      <h5 class="fw-bold mb-3">Assign / Renew Membership (sp_renew_membership)</h5>
      <form method="POST" class="row g-3">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <div class="col-md-4"><select name="member_id" class="form-select bg-dark text-white border-secondary"><?php foreach ($members as $m): ?><option value="<?= (int)$m['member_id'] ?>"><?= e($m['member_code'].' — '.$m['full_name'].' ('.$m['membership_status'].')') ?></option><?php endforeach; ?></select></div>
        <div class="col-md-4"><select name="plan_id" class="form-select bg-dark text-white border-secondary"><?php foreach ($plans as $p): ?><option value="<?= (int)$p['plan_id'] ?>"><?= e($p['plan_name'].' — ₹'.(int)$p['price']) ?></option><?php endforeach; ?></select></div>
        <div class="col-md-2"><select name="payment_method" class="form-select bg-dark text-white border-secondary"><option>UPI</option><option>Card</option><option>Cash</option><option>NetBanking</option></select></div>
        <div class="col-md-2"><button class="btn btn-fz w-100">Renew Plan</button></div>
      </form>
    </div>

    <div class="fz-card p-4">
      <h5 class="fw-bold mb-3">Membership History</h5>
      <table class="table fz-table">
        <thead><tr><th>Code</th><th>Member</th><th>Plan</th><th>Start</th><th>Expiry</th><th>Status</th></tr></thead>
        <tbody>
          <?php foreach ($history as $h): ?>
            <tr><td><?= e($h['member_code']) ?></td><td><?= e($h['full_name']) ?></td><td><?= e($h['plan_name']) ?></td><td><?= e($h['start_date']) ?></td><td><?= e($h['expiry_date']) ?></td><td><?= e($h['status']) ?></td></tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </main>
</div>
</body>
</html>
