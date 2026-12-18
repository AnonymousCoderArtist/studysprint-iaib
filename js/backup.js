/* StudySprint: backup aur sample data.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  // 11. Backup aur sample data
  function triggerExport() {
    const blob = new Blob([JSON.stringify({ app: 'StudySprint', exportedAt: new Date().toISOString(), settings, sessions }, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studysprint-backup-${getTodayStr()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  document.getElementById('export-btn').addEventListener('click', triggerExport);
  document.getElementById('card-export-btn').addEventListener('click', triggerExport);
  document.getElementById('card-demo-btn').addEventListener('click', openSettings);

  document.getElementById('restore-demo-btn').addEventListener('click', () => {
    sessions = createSampleSessions();
    settings = createDefaultSettings();
    saveSessions();
    saveSettings();
    renderAll(true);
    document.getElementById('import-report').textContent = 'Sample data restored up to today.';
  });

  document.getElementById('clear-all-btn').addEventListener('click', () => {
    sessions = [];
    saveSessions();
    renderAll(true);
    document.getElementById('import-report').textContent = 'All sessions cleared (empty state active).';
  });

  document.getElementById('import-file').addEventListener('change', (e) => {
    const file = e.target.files[0];
    const reportEl = document.getElementById('import-report');
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const rawRows = Array.isArray(parsed) ? parsed : Array.isArray(parsed.sessions) ? parsed.sessions : null;
        if (!rawRows) { reportEl.textContent = 'Invalid JSON backup structure.'; return; }
        const valid = [], skipped = [];
        rawRows.forEach((r, i) => {
          if (!r || typeof r !== 'object') { skipped.push(`Row ${i + 1}: not an object`); return; }
          const check = validateSessionObject(r);
          if (check.valid) valid.push(check.clean);
          else skipped.push(`Row ${i + 1}: ${Object.values(check.errors)[0]}`);
        });
        sessions = valid;
        saveSessions();
        if (parsed.settings && typeof parsed.settings === 'object') {
          const g = Number(parsed.settings.weeklyGoalHours);
          settings = {
            studentName: typeof parsed.settings.studentName === 'string' ? parsed.settings.studentName.slice(0, 40) : settings.studentName,
            weeklyGoalHours: Number.isFinite(g) && g >= 1 && g <= 168 ? g : settings.weeklyGoalHours,
            examName: typeof parsed.settings.examName === 'string' ? parsed.settings.examName.slice(0, 50) : settings.examName,
            examDate: typeof parsed.settings.examDate === 'string' && isRealDateString(parsed.settings.examDate) ? parsed.settings.examDate : ''
          };
          saveSettings();
        }
        renderAll(true);
        reportEl.textContent = `Imported ${plural(valid.length, 'valid session')}.${skipped.length ? ` Skipped ${skipped.length}: ${skipped.slice(0, 4).join('; ')}` : ' All rows valid.'}`;
      } catch {
        reportEl.textContent = 'Could not parse JSON file.';
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

