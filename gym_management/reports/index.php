<?php
require_once __DIR__ . '/../db_connect.php';
$admin = require_admin('../login.php');
$pdo = get_pdo();

$aggregates = $pdo->query("SELECT COUNT(*) AS cnt, COALESCE(SUM(amount),0) AS total_rev, COALESCE(ROUND(AVG(amount),2),0) AS avg_rev, COALESCE(MAX(amount),0) AS max_rev, COALESCE(MIN(amount),0) AS min_rev FROM Payments WHERE payment_status='Completed'")->fetch();
$aboveAvg = $pdo->query("SELECT m.member_code, m.full_name, pay.amount FROM Members m INNER JOIN Payments pay ON m.member_id=pay.member_id WHERE pay.amount > (SELECT AVG(amount) FROM Payments WHERE payment_status='Completed')")->fetchAll();
$neverAttended = $pdo->query("SELECT member_code, full_name, phone FROM Members WHERE member_id NOT IN (SELECT DISTINCT member_id FROM Attendance)")->fetchAll();
$auditLogs = $pdo->query("SELECT * FROM Audit_Logs ORDER BY log_id DESC LIMIT 12")->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Reports &amp; DBMS – FITZONE</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="../css/style.css" />
</head>
<body>
<div class="d-flex">
  <?php include __DIR__ . '/../_nav.php'; ?>
  <main class="flex-grow-1 p-4">
    <div class="d-flex justify-content-between align-items-center mb-4">
      <h2 class="fw-bold mb-0">PDF Reports &amp; DBMS Demonstration</h2>
      <button onclick="exportFitZonePDF()" class="btn btn-fz no-print">Print / Export PDF Report</button>
    </div>

    <div class="row g-3 mb-4">
      <div class="col"><div class="fz-card p-3"><small class="text-secondary">COUNT()</small><div class="fs-4 fw-bold"><?= (int)$aggregates['cnt'] ?></div></div></div>
      <div class="col"><div class="fz-card p-3"><small class="text-secondary">SUM()</small><div class="fs-4 fw-bold">₹<?= number_format((float)$aggregates['total_rev'], 0) ?></div></div></div>
      <div class="col"><div class="fz-card p-3"><small class="text-secondary">AVG()</small><div class="fs-4 fw-bold">₹<?= number_format((float)$aggregates['avg_rev'], 0) ?></div></div></div>
      <div class="col"><div class="fz-card p-3"><small class="text-secondary">MAX()</small><div class="fs-4 fw-bold">₹<?= number_format((float)$aggregates['max_rev'], 0) ?></div></div></div>
      <div class="col"><div class="fz-card p-3"><small class="text-secondary">MIN()</small><div class="fs-4 fw-bold">₹<?= number_format((float)$aggregates['min_rev'], 0) ?></div></div></div>
    </div>

    <div class="row g-4 mb-4">
      <div class="col-lg-6">
        <div class="fz-card p-4">
          <h5 class="fw-bold mb-3">Nested Query: Payments Above Average</h5>
          <table class="table fz-table table-sm">
            <thead><tr><th>Code</th><th>Member</th><th>Amount</th></tr></thead>
            <tbody><?php foreach ($aboveAvg as $r): ?><tr><td><?= e($r['member_code']) ?></td><td><?= e($r['full_name']) ?></td><td>₹<?= number_format((float)$r['amount'], 2) ?></td></tr><?php endforeach; ?></tbody>
          </table>
        </div>
      </div>
      <div class="col-lg-6">
        <div class="fz-card p-4">
          <h5 class="fw-bold mb-3">Nested Query: Members Who Never Attended</h5>
          <table class="table fz-table table-sm">
            <thead><tr><th>Code</th><th>Member</th><th>Phone</th></tr></thead>
            <tbody><?php foreach ($neverAttended as $r): ?><tr><td><?= e($r['member_code']) ?></td><td><?= e($r['full_name']) ?></td><td><?= e($r['phone']) ?></td></tr><?php endforeach; ?></tbody>
          </table>
        </div>
      </div>
    </div>

    <div class="fz-card p-4">
      <h5 class="fw-bold mb-3">SQL Trigger Audit Log</h5>
      <table class="table fz-table table-sm">
        <thead><tr><th>Table</th><th>Action</th><th>Details</th><th>Timestamp</th></tr></thead>
        <tbody><?php foreach ($auditLogs as $l): ?><tr><td><?= e($l['table_name']) ?></td><td><?= e($l['action_type']) ?></td><td><?= e($l['details']) ?></td><td><?= e($l['performed_at']) ?></td></tr><?php endforeach; ?></tbody>
      </table>
    </div>
  </main>
</div>
<script src="../js/app.js"></script>
</body>
</html>
