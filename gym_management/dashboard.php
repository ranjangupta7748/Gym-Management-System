<?php
require_once __DIR__ . '/db_connect.php';
$admin = require_admin('login.php');
$pdo = get_pdo();

// Dynamic KPIs from MySQL
$totalMembers   = (int) $pdo->query('SELECT COUNT(*) FROM Members')->fetchColumn();
$activeMembers  = (int) $pdo->query("SELECT COUNT(*) FROM Members WHERE membership_status = 'Active'")->fetchColumn();
$expiredMembers = (int) $pdo->query("SELECT COUNT(*) FROM Members WHERE membership_status = 'Expired'")->fetchColumn();
$totalTrainers  = (int) $pdo->query('SELECT COUNT(*) FROM Trainers')->fetchColumn();
$todayAttend    = (int) $pdo->query('SELECT COUNT(*) FROM Attendance WHERE attendance_date = CURDATE()')->fetchColumn();
$monthlyRev     = (float) $pdo->query("SELECT COALESCE(SUM(amount),0) FROM Payments WHERE payment_status='Completed' AND DATE_FORMAT(payment_date,'%Y-%m')=DATE_FORMAT(CURDATE(),'%Y-%m')")->fetchColumn();

// Chart datasets from MySQL
$revRows = $pdo->query('SELECT billing_month, monthly_revenue FROM vw_monthly_revenue LIMIT 6')->fetchAll();
$regRows = $pdo->query("SELECT DATE_FORMAT(joining_date,'%Y-%m') AS jm, COUNT(*) AS cnt FROM Members GROUP BY jm ORDER BY jm ASC LIMIT 6")->fetchAll();
$attRows = $pdo->query("SELECT attendance_date, COUNT(*) AS cnt FROM Attendance GROUP BY attendance_date ORDER BY attendance_date DESC LIMIT 7")->fetchAll();

// Recent tables
$recentMembers  = $pdo->query('SELECT member_code, full_name, joining_date, membership_status FROM Members ORDER BY member_id DESC LIMIT 5')->fetchAll();
$recentPayments = $pdo->query('SELECT transaction_id, full_name, amount, payment_date, payment_method FROM vw_member_payment_history ORDER BY payment_id DESC LIMIT 5')->fetchAll();
$expiringSoon   = $pdo->query('SELECT member_code, full_name, plan_name, expiry_date, days_remaining FROM vw_active_members WHERE days_remaining BETWEEN 0 AND 14 ORDER BY days_remaining ASC LIMIT 5')->fetchAll();
$recentAttend   = $pdo->query('SELECT m.member_code, m.full_name, a.attendance_date, a.check_in_time, a.workout_zone FROM Attendance a INNER JOIN Members m ON a.member_id=m.member_id ORDER BY a.attendance_id DESC LIMIT 5')->fetchAll();
$notifications  = $pdo->query('SELECT * FROM Notifications ORDER BY notification_id DESC LIMIT 5')->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Dashboard – FITZONE</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="css/style.css" />
  <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.4/dist/chart.umd.min.js"></script>
</head>
<body>
  <div class="d-flex">
    <aside class="fz-sidebar p-3 d-none d-lg-flex flex-column justify-content-between">
      <div>
        <div class="px-2 py-3 mb-3 border-bottom" style="border-color: var(--fz-border) !important;">
          <span class="brand-title fs-4 fw-bold"><span style="color: var(--fz-orange);">FIT</span>ZONE</span>
        </div>
        <nav class="vstack gap-1">
          <a class="fz-nav-link active" href="dashboard.php">Dashboard</a>
          <a class="fz-nav-link" href="members/index.php">Members</a>
          <a class="fz-nav-link" href="trainers/index.php">Trainers</a>
          <a class="fz-nav-link" href="membership/index.php">Memberships</a>
          <a class="fz-nav-link" href="payments/index.php">Payments</a>
          <a class="fz-nav-link" href="attendance/index.php">Attendance</a>
          <a class="fz-nav-link" href="workout/index.php">Workouts &amp; BMI</a>
          <a class="fz-nav-link" href="diet/index.php">Diet Planner</a>
          <a class="fz-nav-link" href="reports/index.php">Reports &amp; DBMS</a>
        </nav>
      </div>
      <div class="pt-3 border-top" style="border-color: var(--fz-border) !important;">
        <div class="small fw-semibold"><?= e($admin['full_name']) ?></div>
        <div class="small text-secondary mb-2"><?= e($admin['role']) ?></div>
        <a href="logout.php" class="btn btn-outline-danger btn-sm w-100">Logout</a>
      </div>
    </aside>

    <main class="flex-grow-1 p-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <h2 class="fw-bold mb-0">Admin Dashboard</h2>
        <div class="d-flex gap-2">
          <button onclick="toggleFitZoneTheme()" class="btn btn-outline-secondary btn-sm">Toggle Theme</button>
          <a href="reports/index.php" class="btn btn-fz btn-sm">View DBMS Reports</a>
        </div>
      </div>

      <!-- Dashboard Banner Photo -->
      <div class="fz-card overflow-hidden position-relative mb-4" style="height: 150px;">
        <img src="images/dashboard_banner.jpg" alt="FITZONE Floor" class="w-100 h-100" style="object-fit: cover; opacity: 0.45;" />
        <div class="position-absolute top-0 start-0 p-4">
          <h4 class="fw-bold text-white mb-1">Welcome back, <?= e($admin['full_name']) ?></h4>
          <p class="small text-light opacity-75 mb-0">Live metrics queried directly from MySQL database <code>gym_management</code>.</p>
        </div>
      </div>

      <!-- 6 KPI Cards -->
      <div class="row g-3 mb-4">
        <div class="col-6 col-md-4 col-xl-2"><div class="fz-card p-3"><div class="small text-secondary">Total Members</div><div class="fs-3 fw-bold"><?= $totalMembers ?></div></div></div>
        <div class="col-6 col-md-4 col-xl-2"><div class="fz-card p-3"><div class="small text-secondary">Active Members</div><div class="fs-3 fw-bold text-success"><?= $activeMembers ?></div></div></div>
        <div class="col-6 col-md-4 col-xl-2"><div class="fz-card p-3"><div class="small text-secondary">Expired Members</div><div class="fs-3 fw-bold text-danger"><?= $expiredMembers ?></div></div></div>
        <div class="col-6 col-md-4 col-xl-2"><div class="fz-card p-3"><div class="small text-secondary">Total Trainers</div><div class="fs-3 fw-bold"><?= $totalTrainers ?></div></div></div>
        <div class="col-6 col-md-4 col-xl-2"><div class="fz-card p-3"><div class="small text-secondary">Today's Attendance</div><div class="fs-3 fw-bold"><?= $todayAttend ?></div></div></div>
        <div class="col-6 col-md-4 col-xl-2"><div class="fz-card p-3"><div class="small text-secondary">Monthly Revenue</div><div class="fs-3 fw-bold" style="color: var(--fz-orange);">₹<?= number_format($monthlyRev, 0) ?></div></div></div>
      </div>

      <!-- 4 Chart.js Charts -->
      <div class="row g-4 mb-4">
        <div class="col-lg-6"><div class="fz-card p-4"><h6 class="fw-bold mb-3">Monthly Revenue (₹)</h6><canvas id="revChart" height="140"></canvas></div></div>
        <div class="col-lg-6"><div class="fz-card p-4"><h6 class="fw-bold mb-3">Monthly Registrations</h6><canvas id="regChart" height="140"></canvas></div></div>
        <div class="col-lg-6"><div class="fz-card p-4"><h6 class="fw-bold mb-3">Attendance Statistics</h6><canvas id="attChart" height="140"></canvas></div></div>
        <div class="col-lg-6"><div class="fz-card p-4"><h6 class="fw-bold mb-3">Active vs Expired Members</h6><canvas id="statusChart" height="140"></canvas></div></div>
      </div>

      <!-- Recent Tables & Notification Center -->
      <div class="row g-4">
        <div class="col-lg-6">
          <div class="fz-card p-4">
            <h6 class="fw-bold mb-3">Recent Members</h6>
            <table class="table fz-table table-sm mb-0">
              <thead><tr><th>Code</th><th>Name</th><th>Joined</th><th>Status</th></tr></thead>
              <tbody>
                <?php foreach ($recentMembers as $rm): ?>
                  <tr><td><?= e($rm['member_code']) ?></td><td><?= e($rm['full_name']) ?></td><td><?= e($rm['joining_date']) ?></td><td><?= e($rm['membership_status']) ?></td></tr>
                <?php endforeach; ?>
              </tbody>
            </table>
          </div>
        </div>
        <div class="col-lg-6">
          <div class="fz-card p-4">
            <h6 class="fw-bold mb-3">Recent Payments</h6>
            <table class="table fz-table table-sm mb-0">
              <thead><tr><th>Txn ID</th><th>Member</th><th>Method</th><th>Amount</th></tr></thead>
              <tbody>
                <?php foreach ($recentPayments as $rp): ?>
                  <tr><td><?= e($rp['transaction_id']) ?></td><td><?= e($rp['full_name']) ?></td><td><?= e($rp['payment_method']) ?></td><td>₹<?= number_format((float)$rp['amount'], 0) ?></td></tr>
                <?php endforeach; ?>
              </tbody>
            </table>
          </div>
        </div>
        <div class="col-lg-6">
          <div class="fz-card p-4">
            <h6 class="fw-bold mb-3">Upcoming Expirations</h6>
            <table class="table fz-table table-sm mb-0">
              <thead><tr><th>Code</th><th>Member</th><th>Plan</th><th>Days Left</th></tr></thead>
              <tbody>
                <?php foreach ($expiringSoon as $ex): ?>
                  <tr><td><?= e($ex['member_code']) ?></td><td><?= e($ex['full_name']) ?></td><td><?= e($ex['plan_name']) ?></td><td><?= (int)$ex['days_remaining'] ?>d</td></tr>
                <?php endforeach; ?>
              </tbody>
            </table>
          </div>
        </div>
        <div class="col-lg-6">
          <div class="fz-card p-4">
            <h6 class="fw-bold mb-3">Notification Center &amp; Recent Attendance</h6>
            <?php foreach ($notifications as $n): ?>
              <div class="small border-bottom pb-2 mb-2" style="border-color: var(--fz-border) !important;">
                <strong><?= e($n['title']) ?>:</strong> <?= e($n['message']) ?>
              </div>
            <?php endforeach; ?>
          </div>
        </div>
      </div>
    </main>
  </div>

  <script src="js/app.js"></script>
  <script>
    const revData = <?= json_encode($revRows) ?>;
    const regData = <?= json_encode($regRows) ?>;
    const attData = <?= json_encode(array_reverse($attRows)) ?>;
    new Chart(document.getElementById('revChart'), {
      type: 'bar',
      data: { labels: revData.map(r => r.billing_month), datasets: [{ label: 'Revenue (₹)', data: revData.map(r => Number(r.monthly_revenue)), backgroundColor: '#f97316' }] }
    });
    new Chart(document.getElementById('regChart'), {
      type: 'line',
      data: { labels: regData.map(r => r.jm), datasets: [{ label: 'New Members', data: regData.map(r => Number(r.cnt)), borderColor: '#ef4444', tension: 0.3 }] }
    });
    new Chart(document.getElementById('attChart'), {
      type: 'bar',
      data: { labels: attData.map(r => r.attendance_date), datasets: [{ label: 'Daily Visits', data: attData.map(r => Number(r.cnt)), backgroundColor: '#fb923c' }] }
    });
    new Chart(document.getElementById('statusChart'), {
      type: 'doughnut',
      data: { labels: ['Active', 'Expired'], datasets: [{ data: [<?= $activeMembers ?>, <?= $expiredMembers ?>], backgroundColor: ['#22c55e', '#ef4444'] }] }
    });
  </script>
</body>
</html>
