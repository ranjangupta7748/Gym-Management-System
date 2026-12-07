<?php
require_once __DIR__ . '/../db_connect.php';
$admin = require_admin('../login.php');
$pdo = get_pdo();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $stmt = $pdo->prepare('INSERT INTO Workout_Plans (member_id, trainer_id, plan_title, day_of_week, exercises, duration_minutes, image_url) VALUES (?,?,?,?,?,?,?)');
    $stmt->execute([
        (int)$_POST['member_id'],
        !empty($_POST['trainer_id']) ? (int)$_POST['trainer_id'] : null,
        trim((string)$_POST['plan_title']),
        (string)$_POST['day_of_week'],
        trim((string)$_POST['exercises']),
        (int)$_POST['duration_minutes'],
        'images/workout_strength.jpg'
    ]);
}

$workouts = $pdo->query('SELECT w.*, m.full_name AS member_name, t.full_name AS trainer_name FROM Workout_Plans w INNER JOIN Members m ON w.member_id=m.member_id LEFT JOIN Trainers t ON w.trainer_id=t.trainer_id ORDER BY w.workout_id DESC')->fetchAll();
$members = $pdo->query('SELECT member_id, member_code, full_name FROM Members')->fetchAll();
$trainers = $pdo->query('SELECT trainer_id, full_name FROM Trainers')->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Workout &amp; BMI – FITZONE</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="../css/style.css" />
</head>
<body>
<div class="d-flex">
  <?php include __DIR__ . '/../_nav.php'; ?>
  <main class="flex-grow-1 p-4">
    <h2 class="fw-bold mb-4">Workout Planner &amp; BMI Calculator</h2>
    <div class="row g-4 mb-4">
      <div class="col-lg-5">
        <div class="fz-card p-4 h-100">
          <h5 class="fw-bold mb-3">BMI Calculator</h5>
          <div class="vstack gap-2">
            <input id="bmi-w" type="number" placeholder="Weight (kg)" class="form-control bg-dark text-white border-secondary" />
            <input id="bmi-h" type="number" placeholder="Height (cm)" class="form-control bg-dark text-white border-secondary" />
            <button type="button" onclick="showBMI()" class="btn btn-fz">Calculate BMI</button>
            <div id="bmi-out" class="mt-2 fw-bold" style="color:var(--fz-orange);"></div>
          </div>
        </div>
      </div>
      <div class="col-lg-7">
        <div class="fz-card p-4 h-100">
          <h5 class="fw-bold mb-3">Create Weekly Workout Schedule</h5>
          <form method="POST" class="row g-2">
            <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
            <div class="col-md-6"><select name="member_id" class="form-select bg-dark text-white border-secondary"><?php foreach ($members as $m): ?><option value="<?= (int)$m['member_id'] ?>"><?= e($m['full_name']) ?></option><?php endforeach; ?></select></div>
            <div class="col-md-6"><select name="day_of_week" class="form-select bg-dark text-white border-secondary"><option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option>Friday</option><option>Saturday</option></select></div>
            <div class="col-md-8"><input name="plan_title" required placeholder="Workout Title" class="form-control bg-dark text-white border-secondary" /></div>
            <div class="col-md-4"><input type="number" name="duration_minutes" value="60" class="form-control bg-dark text-white border-secondary" /></div>
            <div class="col-12"><textarea name="exercises" required placeholder="Exercises &amp; sets..." class="form-control bg-dark text-white border-secondary"></textarea></div>
            <div class="col-12"><button class="btn btn-fz">Save Workout Plan</button></div>
          </form>
        </div>
      </div>
    </div>

    <div class="row g-4">
      <?php foreach ($workouts as $w): ?>
        <div class="col-md-6">
          <div class="fz-card overflow-hidden h-100">
            <img src="../<?= e($w['image_url'] ?: 'images/workout_strength.jpg') ?>" class="w-100" style="height:160px;object-fit:cover;" alt="Workout" />
            <div class="p-3">
              <div class="small" style="color:var(--fz-orange);"><?= e($w['day_of_week']) ?> · <?= (int)$w['duration_minutes'] ?> min</div>
              <h5 class="fw-bold"><?= e($w['plan_title']) ?></h5>
              <div class="small text-secondary mb-2">Member: <?= e($w['member_name']) ?></div>
              <p class="small mb-0"><?= e($w['exercises']) ?></p>
            </div>
          </div>
        </div>
      <?php endforeach; ?>
    </div>
  </main>
</div>
<script src="../js/app.js"></script>
<script>
function showBMI(){
  const r = calculateFitZoneBMI(document.getElementById('bmi-w').value, document.getElementById('bmi-h').value);
  document.getElementById('bmi-out').textContent = r ? `BMI: ${r.bmi} (${r.category})` : 'Enter valid weight & height.';
}
</script>
</body>
</html>
