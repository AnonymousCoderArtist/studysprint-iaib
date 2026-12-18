/* StudySprint: add aur edit form.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  // 7. Add / edit form
  const confHidden = document.getElementById('f-confidence');
  const confBtns = document.querySelectorAll('.conf-btn');

  function setConfidence(val) {
    confHidden.value = val ? String(val) : '';
    confBtns.forEach((b) => b.setAttribute('aria-pressed', b.dataset.conf === String(val) ? 'true' : 'false'));
  }
  confBtns.forEach((b) => b.addEventListener('click', () => {
    setConfidence(b.dataset.conf);
    document.getElementById('err-confidence').textContent = '';
  }));

  function clearFormErrors() {
    ['date', 'subject', 'minutes', 'confidence'].forEach((k) => {
      document.getElementById(`err-${k}`).textContent = '';
      const inp = document.getElementById(`f-${k}`);
      if (inp) inp.removeAttribute('aria-invalid');
    });
  }

  function resetSessionForm() {
    document.getElementById('edit-session-id').value = '';
    document.getElementById('f-date').value = getTodayStr();
    document.getElementById('f-subject').value = '';
    document.getElementById('f-topic').value = '';
    document.getElementById('f-minutes').value = '';
    setConfidence('');
    document.getElementById('add-heading').textContent = 'ADD SESSION';
    document.getElementById('add-mode-badge').textContent = 'new entry';
    document.getElementById('save-session-btn').textContent = 'Save Session';
    document.getElementById('cancel-edit-btn').hidden = true;
    clearFormErrors();
  }

  document.getElementById('reset-form-btn').addEventListener('click', () => { resetSessionForm(); document.getElementById('form-status-msg').textContent = ''; });
  document.getElementById('cancel-edit-btn').addEventListener('click', () => { resetSessionForm(); navigateTo('history'); });

  document.getElementById('session-form').addEventListener('submit', (e) => {
    e.preventDefault();
    clearFormErrors();
    document.getElementById('form-status-msg').textContent = '';
    const editId = document.getElementById('edit-session-id').value;
    const res = validateSessionObject({
      id: editId || undefined,
      date: document.getElementById('f-date').value,
      subject: document.getElementById('f-subject').value,
      topic: document.getElementById('f-topic').value,
      minutes: document.getElementById('f-minutes').value,
      confidence: confHidden.value
    });

    if (!res.valid) {
      Object.entries(res.errors).forEach(([k, msg]) => {
        document.getElementById(`err-${k}`).textContent = msg;
        const inp = document.getElementById(`f-${k}`);
        if (inp) inp.setAttribute('aria-invalid', 'true');
      });
      return;
    }

    if (editId) {
      const idx = sessions.findIndex((s) => s.id === editId);
      if (idx !== -1) sessions[idx] = res.clean;
      else sessions.push(res.clean);
    } else {
      sessions.push(res.clean);
    }
    saveSessions();
    resetSessionForm();
    renderAll(true);
    document.getElementById('form-status-msg').textContent = editId ? 'Session updated.' : 'Session saved!';
  });

  function startEditSession(id) {
    const s = sessions.find((i) => i.id === id);
    if (!s) return;
    clearFormErrors();
    document.getElementById('edit-session-id').value = s.id;
    document.getElementById('f-date').value = s.date;
    document.getElementById('f-subject').value = s.subject;
    document.getElementById('f-topic').value = s.topic;
    document.getElementById('f-minutes').value = String(s.minutes);
    setConfidence(s.confidence);
    document.getElementById('add-heading').textContent = 'EDIT SESSION';
    document.getElementById('add-mode-badge').textContent = 'editing';
    document.getElementById('save-session-btn').textContent = 'Update Session';
    document.getElementById('cancel-edit-btn').hidden = false;
    document.getElementById('form-status-msg').textContent = '';
    navigateTo('add');
  }

