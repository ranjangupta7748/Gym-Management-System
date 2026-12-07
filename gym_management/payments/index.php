<?php
require_once __DIR__ . '/../db_connect.php';
$admin = require_admin('../login.php');
$pdo = get_pdo();
$msg = '';
$err = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $pdo->beginTransaction();
    try {
        $txn = 'TXN-FZ-' . strtoupper(bin2hex(random_bytes(3)));
        $stmt = $pdo->prepare('INSERT INTO Payments (transaction_id, member_id, plan_id, amount, payment_method, payment_date, payment_status, notes) VALUES (?,?,?,?,?,CURDATE(),?,?)');
        $stmt->execute([
            $txn,
            (int)$_POST['member_id'],
            (int)$_POST['plan_id'],
            (float)$_POST['amount'],
            (string)$_POST['payment_method'],
            'Completed',
            trim((string)$_POST['notes'])
        ]);
        $pdo->commit();
        $msg = "Payment $txn committed inside SQL transaction.";
    } catch (Throwable $ex) {
        $pdo->rollBack();
        $err = $ex->getMessage();
    }
}

$q = trim((string)($_GET['q'] ?? ''));
$sql = 'SELECT * FROM vw_member_payment_history WHERE 1=1';
$params = [];
if ($q !== '') {
    $sql .= ' AND (transaction_id LIKE ? OR full_name LIKE ? OR member_code LIKE ?)';
    $like = "%$q%";
    array_push($params, $like, $like, $like);
}
$sql .= ' ORDER BY payment_id DESC';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$payments = $stmt->fetchAll();

$totalRev   = (float)$pdo->query("SELECT COALESCE(SUM(amount),0) FROM Payments WHERE payment_status='Completed'")->fetchColumn();
$yearlyRev  = (float)$pdo->query("SELECT COALESCE(SUM(amount),0) FROM Payments WHERE payment_status='Completed' AND YEAR(payment_date)=YEAR(CURDATE())")->fetchColumn();
$monthlyRev = (float)$pdo->query("SELECT COALESCE(SUM(amount),0) FROM Payments WHERE payment_status='Completed' AND DATE_FORMAT(payment_date,'%Y-%m')=DATE_FORMAT(CURDATE(),'%Y-%m')")->fetchColumn();
$members = $pdo->query('SELECT member_id, member_code, full_name FROM Members')->fetchAll();
$plans = $pdo->query('SELECT plan_id, plan_name, price FROM Plans')->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Payments – FITZONE</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="../css/style.css" />
</head>
<body>
<div class="d-flex">
  <?php include __DIR__ . '/../_nav.php'; ?>
  <main class="flex-grow-1 p-4">
    <h2 class="fw-bold mb-4">Payment Management</h2>
    <?php if ($msg): ?><div class="alert alert-success py-2 small"><?= e($msg) ?></div><?php endif; ?>
    <?php if ($err): ?><div class="alert alert-danger py-2 small"><?= e($err) ?></div><?php endif; ?>

    <div class="row g-3 mb-4">
      <div class="col-md-4"><div class="fz-card p-3"><div class="small text-secondary">Monthly Revenue</div><div class="fs-3 fw-bold" style="color:var(--fz-orange);">₹<?= number_format($monthlyRev, 2) ?></div></div></div>
      <div class="col-md-4"><div class="fz-card p-3"><div class="small text-secondary">Yearly Revenue</div><div class="fs-3 fw-bold">₹<?= number_format($yearlyRev, 2) ?></div></div></div>
      <div class="col-md-4"><div class="fz-card p-3"><div class="small text-secondary">Total Revenue</div><div class="fs-3 fw-bold text-success">₹<?= number_format($totalRev, 2) ?></div></div></div>
    </div>

    <div class="fz-card p-4 mb-4">
      <h5 class="fw-bold mb-3">Record Payment (Transactional)</h5>
      <form method="POST" class="row g-3">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <div class="col-md-3"><select name="member_id" class="form-select bg-dark text-white border-secondary"><?php foreach ($members as $m): ?><option value="<?= (int)$m['member_id'] ?>"><?= e($m['member_code'].' — '.$m['full_name']) ?></option><?php endforeach; ?></select></div>
        <div class="col-md-3"><select name="plan_id" class="form-select bg-dark text-white border-secondary"><?php foreach ($plans as $p): ?><option value="<?= (int)$p['plan_id'] ?>"><?= e($p['plan_name']) ?></option><?php endforeach; ?></select></div>
        <div class="col-md-2"><input type="number" step="0.01" name="amount" required placeholder="Amount ₹" class="form-control bg-dark text-white border-secondary" /></div>
        <div class="col-md-2"><select name="payment_method" class="form-select bg-dark text-white border-secondary"><option>UPI</option><option>Card</option><option>Cash</option><option>NetBanking</option></select></div>
        <div class="col-md-2"><button class="btn btn-fz w-100">Add Payment</button></div>
        <div class="col-12"><input name="notes" placeholder="Payment notes..." class="form-control bg-dark text-white border-secondary" /></div>
      </form>
    </div>

    <div class="fz-card p-4">
      <form class="row g-2 mb-3" method="GET">
        <div class="col-md-5"><input name="q" value="<?= e($q) ?>" placeholder="Search Transaction ID or Member..." class="form-control bg-dark text-white border-secondary" /></div>
        <div class="col-md-2"><button class="btn btn-fz w-100">Search</button></div>
      </form>
      <table class="table fz-table">
        <thead><tr><th>Transaction ID</th><th>Member</th><th>Plan</th><th>Method</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead>
        <tbody>
          <?php foreach ($payments as $p): ?>
            <tr><td><?= e($p['transaction_id']) ?></td><td><?= e($p['full_name']) ?> (<?= e($p['member_code']) ?>)</td><td><?= e($p['plan_name']) ?></td><td><?= e($p['payment_method']) ?></td><td><?= e($p['payment_date']) ?></td><td>₹<?= number_format((float)$p['amount'], 2) ?></td><td><?= e($p['payment_status']) ?></td></tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </main>
</div>
</body>
</html>
