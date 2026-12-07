<?php
require_once __DIR__ . '/../db_connect.php';
$admin = require_admin('../login.php');
$pdo = get_pdo();

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $stmt = $pdo->prepare('INSERT INTO Diet_Plans (member_id, plan_title, meal_slot, food_items, calories, protein_grams) VALUES (?,?,?,?,?,?)');
    $stmt->execute([
        (int)$_POST['member_id'],
        trim((string)$_POST['plan_title']),
        (string)$_POST['meal_slot'],
        trim((string)$_POST['food_items']),
        (int)$_POST['calories'],
        (int)$_POST['protein_grams']
    ]);
}

$diets = $pdo->query('SELECT d.*, m.full_name AS member_name FROM Diet_Plans d INNER JOIN Members m ON d.member_id=m.member_id ORDER BY d.diet_id DESC')->fetchAll();
$members = $pdo->query('SELECT member_id, full_name FROM Members')->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Diet Planner – FITZONE</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="../css/style.css" />
</head>
<body>
<div class="d-flex">
  <?php include __DIR__ . '/../_nav.php'; ?>
  <main class="flex-grow-1 p-4">
    <h2 class="fw-bold mb-4">Daily Diet Planner</h2>
    <div class="fz-card p-4 mb-4">
      <form method="POST" class="row g-2">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <div class="col-md-3"><select name="member_id" class="form-select bg-dark text-white border-secondary"><?php foreach ($members as $m): ?><option value="<?= (int)$m['member_id'] ?>"><?= e($m['full_name']) ?></option><?php endforeach; ?></select></div>
        <div class="col-md-3"><input name="plan_title" required placeholder="Diet Title" class="form-control bg-dark text-white border-secondary" /></div>
        <div class="col-md-2"><select name="meal_slot" class="form-select bg-dark text-white border-secondary"><option>Breakfast</option><option>Lunch</option><option>Pre-Workout</option><option>Post-Workout</option><option>Dinner</option></select></div>
        <div class="col-md-2"><input type="number" name="calories" required placeholder="kcal" class="form-control bg-dark text-white border-secondary" /></div>
        <div class="col-md-2"><input type="number" name="protein_grams" required placeholder="Protein (g)" class="form-control bg-dark text-white border-secondary" /></div>
        <div class="col-md-10"><input name="food_items" required placeholder="Food items..." class="form-control bg-dark text-white border-secondary" /></div>
        <div class="col-md-2"><button class="btn btn-fz w-100">Add Meal</button></div>
      </form>
    </div>

    <div class="fz-card p-4">
      <table class="table fz-table">
        <thead><tr><th>Member</th><th>Plan</th><th>Meal</th><th>Foods</th><th>Calories</th><th>Protein</th></tr></thead>
        <tbody>
          <?php foreach ($diets as $d): ?>
            <tr><td><?= e($d['member_name']) ?></td><td><?= e($d['plan_title']) ?></td><td><?= e($d['meal_slot']) ?></td><td><?= e($d['food_items']) ?></td><td><?= (int)$d['calories'] ?> kcal</td><td><?= (int)$d['protein_grams'] ?>g</td></tr>
          <?php endforeach; ?>
        </tbody>
      </table>
    </div>
  </main>
</div>
</body>
</html>
