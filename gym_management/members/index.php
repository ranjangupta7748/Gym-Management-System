<?php
require_once __DIR__ . '/../db_connect.php';
$admin = require_admin('../login.php');
$pdo = get_pdo();
$msg = '';
$err = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verify_csrf();
    $action = $_POST['action'] ?? '';
    try {
        if ($action === 'create') {
            $code = 'FZ-' . random_int(1020, 9999);
            $txn  = 'TXN-FZ-' . strtoupper(bin2hex(random_bytes(3)));
            $stmt = $pdo->prepare('CALL sp_register_member(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
            $stmt->execute([
                $code,
                trim((string) $_POST['full_name']),
                (int) $_POST['age'],
                (string) $_POST['gender'],
                trim((string) $_POST['phone']),
                trim((string) $_POST['email']),
                trim((string) $_POST['address']),
                (int) $_POST['plan_id'],
                !empty($_POST['trainer_id']) ? (int) $_POST['trainer_id'] : null,
                (string) $_POST['payment_method'],
                $txn,
            ]);
            $stmt->closeCursor();
            $msg = "Member registered ($code) with transaction $txn.";
        } elseif ($action === 'update') {
            $stmt = $pdo->prepare('UPDATE Members SET full_name=?, age=?, gender=?, phone=?, email=?, address=?, membership_status=? WHERE member_id=?');
            $stmt->execute([
                trim((string) $_POST['full_name']),
                (int) $_POST['age'],
                (string) $_POST['gender'],
                trim((string) $_POST['phone']),
                trim((string) $_POST['email']),
                trim((string) $_POST['address']),
                (string) $_POST['membership_status'],
                (int) $_POST['member_id'],
            ]);
            $msg = 'Member updated successfully.';
        } elseif ($action === 'delete') {
            $stmt = $pdo->prepare('DELETE FROM Members WHERE member_id=?');
            $stmt->execute([(int) $_POST['member_id']]);
            $msg = 'Member deleted and logged in Audit_Logs.';
        }
    } catch (PDOException $ex) {
        $err = $ex->getMessage();
    }
}

$search = trim((string) ($_GET['search'] ?? ''));
$status = trim((string) ($_GET['status'] ?? ''));
$profileId = (int) ($_GET['profile'] ?? 0);

$sql = 'SELECT * FROM Members WHERE 1=1';
$params = [];
if ($search !== '') {
    $sql .= ' AND (full_name LIKE ? OR member_code LIKE ? OR phone LIKE ? OR email LIKE ?)';
    $like = '%' . $search . '%';
    array_push($params, $like, $like, $like, $like);
}
if ($status !== '') {
    $sql .= ' AND membership_status = ?';
    $params[] = $status;
}
$sql .= ' ORDER BY member_id DESC';
$stmt = $pdo->prepare($sql);
$stmt->execute($params);
$members = $stmt->fetchAll();

$plans = $pdo->query('SELECT * FROM Plans WHERE is_active = 1')->fetchAll();
$trainers = $pdo->query("SELECT * FROM Trainers WHERE status = 'Active'")->fetchAll();

$profileData = null;
if ($profileId > 0) {
    $pStmt = $pdo->prepare('SELECT * FROM Members WHERE member_id = ?');
    $pStmt->execute([$profileId]);
    $profileData = $pStmt->fetch();
}
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Members – FITZONE</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link rel="stylesheet" href="../css/style.css" />
</head>
<body>
<div class="d-flex">
  <?php include __DIR__ . '/../_nav.php'; ?>
  <main class="flex-grow-1 p-4">
    <div class="d-flex justify-content-between align-items-center mb-4">
      <h2 class="fw-bold mb-0">Member Management</h2>
      <button class="btn btn-fz" data-bs-toggle="modal" data-bs-target="#addMemberModal">+ Register Member</button>
    </div>
    <?php if ($msg): ?><div class="alert alert-success py-2 small"><?= e($msg) ?></div><?php endif; ?>
    <?php if ($err): ?><div class="alert alert-danger py-2 small"><?= e($err) ?></div><?php endif; ?>

    <?php if ($profileData): ?>
      <div class="fz-card p-4 mb-4">
        <div class="d-flex justify-content-between">
          <h4><?= e($profileData['full_name']) ?> (<?= e($profileData['member_code']) ?>)</h4>
          <a href="index.php" class="btn btn-sm btn-outline-secondary">Close Profile</a>
        </div>
        <p class="small text-secondary mb-0">Phone: <?= e($profileData['phone']) ?> · Email: <?= e($profileData['email']) ?> · Address: <?= e($profileData['address']) ?> · Status: <?= e($profileData['membership_status']) ?></p>
      </div>
    <?php endif; ?>

    <div class="fz-card p-4">
      <form class="row g-2 mb-3" method="GET">
        <div class="col-md-5"><input type="text" name="search" value="<?= e($search) ?>" class="form-control bg-dark text-white border-secondary" placeholder="Search name, code, phone, email..." /></div>
        <div class="col-md-3">
          <select name="status" class="form-select bg-dark text-white border-secondary">
            <option value="">All Statuses</option>
            <option value="Active" <?= $status === 'Active' ? 'selected' : '' ?>>Active</option>
            <option value="Expired" <?= $status === 'Expired' ? 'selected' : '' ?>>Expired</option>
          </select>
        </div>
        <div class="col-md-2"><button class="btn btn-fz w-100">Filter</button></div>
      </form>
      <div class="table-responsive">
        <table class="table fz-table">
          <thead><tr><th>Code</th><th>Name</th><th>Age/Gender</th><th>Contact</th><th>Joined</th><th>Status</th><th>Actions</th></tr></thead>
          <tbody>
            <?php foreach ($members as $m): ?>
              <tr>
                <td><?= e($m['member_code']) ?></td>
                <td><a href="?profile=<?= (int)$m['member_id'] ?>" class="text-decoration-none text-white fw-semibold"><?= e($m['full_name']) ?></a></td>
                <td><?= (int)$m['age'] ?> / <?= e($m['gender']) ?></td>
                <td><?= e($m['phone']) ?><br><small class="text-secondary"><?= e($m['email']) ?></small></td>
                <td><?= e($m['joining_date']) ?></td>
                <td><span class="<?= $m['membership_status'] === 'Active' ? 'text-success' : 'text-danger' ?> fw-semibold"><?= e($m['membership_status']) ?></span></td>
                <td>
                  <form method="POST" class="d-inline" onsubmit="return confirm('Delete this member?')">
                    <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
                    <input type="hidden" name="action" value="delete" />
                    <input type="hidden" name="member_id" value="<?= (int)$m['member_id'] ?>" />
                    <button class="btn btn-sm btn-outline-danger">Delete</button>
                  </form>
                </td>
              </tr>
            <?php endforeach; ?>
          </tbody>
        </table>
      </div>
    </div>
  </main>
</div>

<div class="modal fade" id="addMemberModal" tabindex="-1">
  <div class="modal-dialog modal-lg"><div class="modal-content bg-dark text-white border-secondary">
    <form method="POST">
      <div class="modal-header border-secondary"><h5 class="modal-title">Register New Member (sp_register_member)</h5><button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button></div>
      <div class="modal-body row g-3">
        <input type="hidden" name="csrf_token" value="<?= e(csrf_token()) ?>" />
        <input type="hidden" name="action" value="create" />
        <div class="col-md-6"><label class="form-label small">Full Name</label><input name="full_name" required class="form-control bg-black text-white border-secondary" /></div>
        <div class="col-md-3"><label class="form-label small">Age</label><input type="number" name="age" min="14" max="100" value="25" required class="form-control bg-black text-white border-secondary" /></div>
        <div class="col-md-3"><label class="form-label small">Gender</label><select name="gender" class="form-select bg-black text-white border-secondary"><option>Male</option><option>Female</option><option>Other</option></select></div>
        <div class="col-md-6"><label class="form-label small">Phone</label><input name="phone" required class="form-control bg-black text-white border-secondary" /></div>
        <div class="col-md-6"><label class="form-label small">Email</label><input type="email" name="email" required class="form-control bg-black text-white border-secondary" /></div>
        <div class="col-12"><label class="form-label small">Address</label><input name="address" required class="form-control bg-black text-white border-secondary" /></div>
        <div class="col-md-4"><label class="form-label small">Plan</label><select name="plan_id" class="form-select bg-black text-white border-secondary"><?php foreach ($plans as $p): ?><option value="<?= (int)$p['plan_id'] ?>"><?= e($p['plan_name']) ?> (₹<?= (int)$p['price'] ?>)</option><?php endforeach; ?></select></div>
        <div class="col-md-4"><label class="form-label small">Trainer</label><select name="trainer_id" class="form-select bg-black text-white border-secondary"><option value="">None</option><?php foreach ($trainers as $t): ?><option value="<?= (int)$t['trainer_id'] ?>"><?= e($t['full_name']) ?></option><?php endforeach; ?></select></div>
        <div class="col-md-4"><label class="form-label small">Payment Method</label><select name="payment_method" class="form-select bg-black text-white border-secondary"><option>UPI</option><option>Card</option><option>Cash</option><option>NetBanking</option></select></div>
      </div>
      <div class="modal-footer border-secondary"><button class="btn btn-fz">Enroll &amp; Process Payment</button></div>
    </form>
  </div></div>
</div>
<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
