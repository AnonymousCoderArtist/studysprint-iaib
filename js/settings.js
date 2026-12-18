/* StudySprint: settings panel.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  // 6. Settings panel
  const settingsBackdrop = document.getElementById('settings-backdrop');
  let lastFocus = null;

  function openSettings() {
    lastFocus = document.activeElement;
    document.getElementById('s-name').value = settings.studentName;
    document.getElementById('s-goal').value = settings.weeklyGoalHours;
    document.getElementById('s-exam-name').value = settings.examName;
    document.getElementById('s-exam-date').value = settings.examDate;
    document.getElementById('err-s-goal').textContent = '';
    document.getElementById('err-s-exam-date').textContent = '';
    document.getElementById('settings-status').textContent = '';
    settingsBackdrop.hidden = false;
    document.getElementById('s-name').focus();
  }

  function closeSettings() {
    settingsBackdrop.hidden = true;
    if (lastFocus) lastFocus.focus();
  }

  ['open-settings-btn', 'top-settings-btn', 'top-exam-btn', 'm-open-settings-btn', 'm-settings-btn', 'm-exam-btn', 'goal-pill-btn', 'dash-exam-pill', 'card-settings-btn'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', openSettings);
  });
  document.getElementById('close-settings-btn').addEventListener('click', closeSettings);
  settingsBackdrop.addEventListener('click', (e) => { if (e.target === settingsBackdrop) closeSettings(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !settingsBackdrop.hidden) closeSettings(); });

  document.getElementById('settings-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const goalVal = Number(document.getElementById('s-goal').value);
    const examDate = document.getElementById('s-exam-date').value.trim();
    document.getElementById('err-s-goal').textContent = '';
    document.getElementById('err-s-exam-date').textContent = '';
    let ok = true;
    if (!Number.isFinite(goalVal) || goalVal < 1 || goalVal > 168) {
      document.getElementById('err-s-goal').textContent = 'Enter 1 to 168 hours.';
      ok = false;
    }
    if (examDate && !isRealDateString(examDate)) {
      document.getElementById('err-s-exam-date').textContent = 'Enter a valid date.';
      ok = false;
    }
    if (!ok) return;
    settings = {
      studentName: document.getElementById('s-name').value.trim().slice(0, 40),
      weeklyGoalHours: goalVal,
      examName: document.getElementById('s-exam-name').value.trim().slice(0, 50),
      examDate
    };
    saveSettings();
    renderAll(true);
    document.getElementById('settings-status').textContent = 'Settings saved.';
  });

