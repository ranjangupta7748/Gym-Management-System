// FITZONE – Smart Gym Management System Shared JS (gym_management/js/app.js)
(function () {
  const html = document.documentElement;
  const savedTheme = localStorage.getItem('fitzone_ui_theme');
  if (savedTheme === 'light') {
    html.classList.add('light-theme');
  }

  window.toggleFitZoneTheme = function () {
    html.classList.toggle('light-theme');
    localStorage.setItem('fitzone_ui_theme', html.classList.contains('light-theme') ? 'light' : 'dark');
  };

  window.calculateFitZoneBMI = function (weightKg, heightCm) {
    const w = parseFloat(weightKg);
    const hMeters = parseFloat(heightCm) / 100;
    if (!w || !hMeters || hMeters <= 0) return null;
    const bmi = +(w / (hMeters * hMeters)).toFixed(1);
    let category = 'Normal Weight';
    if (bmi < 18.5) category = 'Underweight';
    else if (bmi >= 25 && bmi < 30) category = 'Overweight';
    else if (bmi >= 30) category = 'Obese';
    return { bmi, category };
  };

  window.exportFitZonePDF = function () {
    window.print();
  };
})();
