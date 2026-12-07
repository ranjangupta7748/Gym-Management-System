<?php
require_once __DIR__ . '/db_connect.php';
$pdo = get_pdo();
$plans = $pdo->query('SELECT * FROM Plans WHERE is_active = 1 ORDER BY price ASC')->fetchAll();
$trainers = $pdo->query("SELECT * FROM Trainers WHERE status = 'Active' ORDER BY trainer_id ASC LIMIT 4")->fetchAll();
?>
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>FITZONE – Smart Gym Management System</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet" />
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="css/style.css" />
</head>
<body>
  <nav class="navbar navbar-expand-lg navbar-dark sticky-top border-bottom" style="background: rgba(11,13,18,0.94); border-color: var(--fz-border) !important;">
    <div class="container py-1">
      <a class="navbar-brand brand-title fs-4 fw-bold" href="index.php">
        <span style="color: var(--fz-orange);">FIT</span>ZONE
      </a>
      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#mainNav">
        <span class="navbar-toggler-icon"></span>
      </button>
      <div class="collapse navbar-collapse" id="mainNav">
        <ul class="navbar-nav mx-auto gap-lg-3">
          <li class="nav-item"><a class="nav-link" href="#about">About</a></li>
          <li class="nav-item"><a class="nav-link" href="#services">Services</a></li>
          <li class="nav-item"><a class="nav-link" href="#plans">Plans</a></li>
          <li class="nav-item"><a class="nav-link" href="#trainers">Trainers</a></li>
          <li class="nav-item"><a class="nav-link" href="#contact">Contact</a></li>
        </ul>
        <a href="login.php" class="btn btn-fz">Admin Login</a>
      </div>
    </div>
  </nav>

  <header class="fz-hero" style="background-image: url('images/hero_landing.jpg');">
    <div class="fz-hero-scrim"></div>
    <div class="container position-relative z-1 py-5">
      <div class="col-lg-7">
        <p class="fw-semibold text-uppercase mb-2" style="color: var(--fz-orange); letter-spacing: 0.1em;">FITZONE Performance Club</p>
        <h1 class="display-3 fw-bold text-white mb-4">TRANSFORM YOUR BODY, TRANSFORM YOUR LIFE.</h1>
        <p class="lead text-light opacity-75 mb-4">
          Calibrated Olympic strength equipment, metabolic conditioning turf, personal coaching, and smart MySQL-driven membership tracking under one roof.
        </p>
        <div class="d-flex flex-wrap gap-3">
          <a href="#plans" class="btn btn-fz px-4 py-3">Explore Memberships</a>
          <a href="login.php" class="btn btn-outline-light px-4 py-3 rounded-3">Open Admin Portal</a>
        </div>
      </div>
    </div>
  </header>

  <section id="about" class="container py-5 my-4">
    <div class="row g-4 align-items-center">
      <div class="col-lg-6">
        <img src="images/dashboard_banner.jpg" alt="FITZONE Dumbbell Arena" class="img-fluid rounded-4 border border-secondary" />
      </div>
      <div class="col-lg-6">
        <h2 class="fw-bold mb-3">Built for Serious Strength &amp; Measurable Progress</h2>
        <p class="text-secondary mb-4">
          FITZONE combines Olympic lifting platforms, turf sprint lanes, certified sports coaches, and automated membership intelligence so members train consistently without friction.
        </p>
        <div class="row g-3">
          <div class="col-6"><div class="fz-card p-3"><h4 class="fw-bold mb-1" style="color: var(--fz-orange);">14,000 sq ft</h4><small class="text-secondary">Strength &amp; Turf Floor</small></div></div>
          <div class="col-6"><div class="fz-card p-3"><h4 class="fw-bold mb-1" style="color: var(--fz-orange);">5:00 – 23:00</h4><small class="text-secondary">Daily Club Hours</small></div></div>
        </div>
      </div>
    </div>
  </section>

  <section id="services" class="container py-5">
    <h2 class="fw-bold mb-4">Our Services</h2>
    <div class="row g-4">
      <div class="col-md-4"><div class="fz-card overflow-hidden h-100"><img src="images/workout_strength.jpg" class="w-100" style="height:210px;object-fit:cover;" alt="Strength Coaching" /><div class="p-4"><h5>Strength &amp; Powerlifting</h5><p class="text-secondary small mb-0">Competition racks, calibrated plates, and progressive overload programming.</p></div></div></div>
      <div class="col-md-4"><div class="fz-card overflow-hidden h-100"><img src="images/workout_cardio.jpg" class="w-100" style="height:210px;object-fit:cover;" alt="HIIT Studio" /><div class="p-4"><h5>HIIT &amp; Conditioning</h5><p class="text-secondary small mb-0">Battle ropes, sled turf, and heart-rate conditioned metabolic blocks.</p></div></div></div>
      <div class="col-md-4"><div class="fz-card overflow-hidden h-100"><img src="images/login_backdrop.jpg" class="w-100" style="height:210px;object-fit:cover;" alt="Nutrition & BMI" /><div class="p-4"><h5>Custom Workout &amp; Diet</h5><p class="text-secondary small mb-0">Weekly training splits, macro-tracked meal plans, and BMI body tracking.</p></div></div></div>
    </div>
  </section>

  <section id="plans" class="container py-5">
    <h2 class="fw-bold mb-4">Membership Plans</h2>
    <div class="row g-4">
      <?php foreach ($plans as $plan): ?>
        <div class="col-md-6 col-lg-3">
          <div class="fz-card p-4 h-100 d-flex flex-column justify-content-between">
            <div>
              <span class="small fw-semibold" style="color: var(--fz-orange);"><?= (int) $plan['duration_days'] ?> Days Access</span>
              <h4 class="fw-bold mt-2"><?= e($plan['plan_name']) ?></h4>
              <div class="display-6 fw-bold my-3">₹<?= number_format((float) $plan['price'], 0) ?></div>
              <p class="small text-secondary"><?= e($plan['description']) ?></p>
            </div>
            <a href="login.php" class="btn btn-fz w-100 mt-3">Enroll via Front Desk</a>
          </div>
        </div>
      <?php endforeach; ?>
    </div>
  </section>

  <section id="trainers" class="container py-5">
    <h2 class="fw-bold mb-4">Professional Trainers</h2>
    <div class="row g-4">
      <?php foreach ($trainers as $tr): ?>
        <div class="col-md-6 col-lg-3">
          <div class="fz-card overflow-hidden h-100">
            <img src="<?= e($tr['photo_url'] ?: 'images/trainer_marcus.jpg') ?>" class="w-100" style="height:240px;object-fit:cover;" alt="<?= e($tr['full_name']) ?>" />
            <div class="p-3">
              <h5 class="fw-bold mb-1"><?= e($tr['full_name']) ?></h5>
              <div class="small" style="color: var(--fz-orange);"><?= e($tr['specialization']) ?></div>
              <div class="small text-secondary mt-1"><?= (int) $tr['experience_years'] ?>+ Years Experience</div>
            </div>
          </div>
        </div>
      <?php endforeach; ?>
    </div>
  </section>

  <footer id="contact" class="border-top py-5 mt-5" style="border-color: var(--fz-border) !important;">
    <div class="container d-flex flex-wrap justify-content-between gap-4">
      <div>
        <h4 class="fw-bold"><span style="color: var(--fz-orange);">FIT</span>ZONE</h4>
        <p class="small text-secondary mb-0">42 Performance Avenue, Indiranagar, Bengaluru · +91 98100 40000 · desk@fitzone.in</p>
      </div>
      <div class="small text-secondary align-self-center">© <?= date('Y') ?> FITZONE – Smart Gym Management System</div>
    </div>
  </footer>
  <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
