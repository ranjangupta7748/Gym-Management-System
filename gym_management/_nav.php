<?php
// Shared Sidebar for gym_management sub-modules
$currentDir = basename(dirname($_SERVER['SCRIPT_NAME']));
?>
<aside class="fz-sidebar p-3 d-none d-lg-flex flex-column justify-content-between no-print">
  <div>
    <div class="px-2 py-3 mb-3 border-bottom" style="border-color: var(--fz-border) !important;">
      <span class="brand-title fs-4 fw-bold"><span style="color: var(--fz-orange);">FIT</span>ZONE</span>
    </div>
    <nav class="vstack gap-1">
      <a class="fz-nav-link" href="../dashboard.php">Dashboard</a>
      <a class="fz-nav-link <?= $currentDir === 'members' ? 'active' : '' ?>" href="../members/index.php">Members</a>
      <a class="fz-nav-link <?= $currentDir === 'trainers' ? 'active' : '' ?>" href="../trainers/index.php">Trainers</a>
      <a class="fz-nav-link <?= $currentDir === 'membership' ? 'active' : '' ?>" href="../membership/index.php">Memberships</a>
      <a class="fz-nav-link <?= $currentDir === 'payments' ? 'active' : '' ?>" href="../payments/index.php">Payments</a>
      <a class="fz-nav-link <?= $currentDir === 'attendance' ? 'active' : '' ?>" href="../attendance/index.php">Attendance</a>
      <a class="fz-nav-link <?= $currentDir === 'workout' ? 'active' : '' ?>" href="../workout/index.php">Workouts &amp; BMI</a>
      <a class="fz-nav-link <?= $currentDir === 'diet' ? 'active' : '' ?>" href="../diet/index.php">Diet Planner</a>
      <a class="fz-nav-link <?= $currentDir === 'reports' ? 'active' : '' ?>" href="../reports/index.php">Reports &amp; DBMS</a>
    </nav>
  </div>
  <div class="pt-3 border-top" style="border-color: var(--fz-border) !important;">
    <div class="small fw-semibold"><?= e($admin['full_name']) ?></div>
    <a href="../logout.php" class="btn btn-outline-danger btn-sm w-100 mt-2">Logout</a>
  </div>
</aside>
