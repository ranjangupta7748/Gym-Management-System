<?php
require_once __DIR__ . '/../db_connect.php';
$admin = require_admin('../login.php');
$pdo = get_pdo();
$msg = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    if ($action === 'create') {
        $stmt = $pdo->prepare('INSERT INTO Trainers (full_name, specialization, experience_years, phone, email, monthly_salary, photo_url, status, hire_date) VALUES (?,?,?,?,?,?,?,?,CURDATE())');
        $stmt->execute([
            trim((string)$_POST['full_name']),
            trim((string)$_POST['specialization']),
            (int)$_POST['experience_years'],
            trim((string)$_POST['phone']),
            trim((string)$_POST['email']),
            (float)$_POST['monthly_salary'],
            'images/trainer_marcus.jpg',
            'Active'
        ]);
        $msg = 'Trainer added.';
    } elseif ($action === 'assign') {
        $stmt = $pdo->prepare('INSERT INTO Trainer_Assignments (member_id, trainer_id, assigned_date, goal_notes, is_active) VALUES (?,?,CURDATE(),?,1)');
        $stmt->execute([(int)$_POST['member_id'], (int)$_POST['trainer_id'], trim((string)$_POST['goal_notes'])]);
        $msg = 'Trainer assigned to member.';
    } elseif ($action === 'delete') {
        $pdo->prepare('DELETE FROM Trainers WHERE trainer_id=?')->execute([(int)$_POST['trainer_id']]);
        $msg = 'Trainer deleted.';
    }
}

$trainers = $pdo->query('SELECT * FROM Trainers ORDER BY trainer_id ASC')->fetchAll();
$members  = $pdo->query("SELECT member_id, member_code, full_name FROM Members WHERE membership_status='Active'")->fetchAll();
$assignments = $pdo->query('SELECT * FROM vw_trainer_member_details WHERE member_id IS NOT NULL')->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Trainers – FITZONE</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="../css/style.css" />
</head>
<body>
<div class="d-flex">
  <?php include __DIR__ . '/../_nav.php'; ?>
  <main class="flex-grow-1 p-4">
    <h2 class="fw-bold mb-4">Trainer Management</h2>
    <?php if ($msg): ?><div class="alert alert-success py-2 small"><?= e($msg) ?></div><?php endif; ?>

    <div class="row g-4 mb-4">
      <?php foreach ($trainers as $t): ?>
        <div class="col-md-6 col-lg-3">
          <div class="fz-card overflow-hidden h-100">
            <img src="../<?= e($t['photo_url'] ?: 'images/trainer_marcus.jpg') ?>" class="w-100" style="height:200px;object-fit:cover;" alt="<?= e($t['full_name']) ?>" />
            <div class="p-3">
              <h5 class="fw-bold mb-1"><?= e($t['full_name']) ?></h5>
              <div class="small" style="color: var(--fz-orange);"><?= e($t['specialization']) ?></div>
              <div class="small text-secondary"><?= (int)$t['experience_years'] ?> yrs · <?= e($t['phone']) ?></div>
              <form method="POST" class="mt-2">
                <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                <input type="hidden" name="action" value="delete" />
                <input type="hidden" name="trainer_id" value="<?= (int)$t['trainer_id'] ?>" />
                <button class="btn btn-sm btn-outline-danger w-100">Remove</button>
              </form>
            </div>
          </div>
        </div>
      <?php endforeach; ?>
    </div>

    <div class="row g-4">
      <div class="col-lg-6">
        <div class="fz-card p-4">
          <h5 class="fw-bold mb-3">Add Trainer</h5>
          <form method="POST" class="vstack gap-2">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="create" />
            <input name="full_name" required placeholder="Full Name" class="form-control bg-dark text-white border-secondary" />
            <input name="specialization" required placeholder="Specialization" class="form-control bg-dark text-white border-secondary" />
            <input type="number" name="experience_years" required placeholder="Experience (Years)" class="form-control bg-dark text-white border-secondary" />
            <input name="phone" required placeholder="Phone" class="form-control bg-dark text-white border-secondary" />
            <input type="email" name="email" required placeholder="Email" class="form-control bg-dark text-white border-secondary" />
            <input type="number" name="monthly_salary" required placeholder="Monthly Salary (INR)" class="form-control bg-dark text-white border-secondary" />
            <button class="btn btn-fz mt-2">Add Trainer</button>
          </form>
        </div>
      </div>
      <div class="col-lg-6">
        <div class="fz-card p-4">
          <h5 class="fw-bold mb-3">Assign Trainer to Member</h5>
          <form method="POST" class="vstack gap-2 mb-3">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <input type="hidden" name="action" value="assign" />
            <select name="member_id" class="form-select bg-dark text-white border-secondary"><?php foreach ($members as $m): ?><option value="<?= (int)$m['member_id'] ?>"><?= e($m['member_code'].' — '.$m['full_name']) ?></option><?php endforeach; ?></select>
            <select name="trainer_id" class="form-select bg-dark text-white border-secondary"><?php foreach ($trainers as $t): ?><option value="<?= (int)$t['trainer_id'] ?>"><?= e($t['full_name']) ?></option><?php endforeach; ?></select>
            <input name="goal_notes" placeholder="Coaching goal..." class="form-control bg-dark text-white border-secondary" />
            <button class="btn btn-fz">Assign Coach</button>
          </form>
          <small class="text-secondary">Active Assignments: <?= count($assignments) ?></small>
        </div>
      </div>
    </div>
  </main>
</div>
</body>
</html>
