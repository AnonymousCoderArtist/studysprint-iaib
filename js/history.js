/* StudySprint: history aur focus stats.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  // 8. History
  const hSearch = document.getElementById('h-search');
  const hSubj = document.getElementById('h-subject');
  const hFrom = document.getElementById('h-from');
  const hTo = document.getElementById('h-to');

  function subjectIcon(subject) {
    const k = (subject || '').toLowerCase();
    if (/math|ganit|algebra|geometry|trigono|calculus|statistic/.test(k)) return 'maths';
    if (/physic|bhautik|mechanic|optic/.test(k)) return 'physics';
    if (/chem|science|vigyan|bio|botan|zoolog|lab/.test(k)) return 'chem';
    if (/english|hindi|literat|grammar|language|sanskrit|poem|prose|essay/.test(k)) return 'english';
    if (/history|itihas|geo|civics|polity|social|econom/.test(k)) return 'history';
    return 'generic';
  }


  const FOCUS_XP_TICK = 10;
  const FOCUS_XP_DAY = 40;
  const FOCUS_LEVEL_XP = 150;

  function focusDateKey(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function focusStats() {
    const byDay = {};
    sessions.forEach((s) => {
      if (!byDay[s.date]) byDay[s.date] = { total: 0, done: 0 };
      byDay[s.date].total += 1;
      if (s.focusDone) byDay[s.date].done += 1;
    });
    let xp = 0;
    Object.values(byDay).forEach((d) => {
      xp += d.done * FOCUS_XP_TICK;
      if (d.total > 0 && d.done === d.total) xp += FOCUS_XP_DAY;
    });
    const today = getTodayStr();
    let streak = 0;
    const cursor = new Date(`${today}T00:00:00`);
    if (!byDay[today]) cursor.setDate(cursor.getDate() - 1);
    for (let i = 0; i < 400; i++) {
      if (!byDay[focusDateKey(cursor)]) break;
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    const t = byDay[today] || { total: 0, done: 0 };
    return { xp, level: Math.floor(xp / FOCUS_LEVEL_XP) + 1, streak, today: t };
  }

  function renderFocusStats() {
    const st = focusStats();
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
    set('focus-streak', st.streak);
    set('focus-xp', st.xp);
    set('focus-level', st.level);
    set('focus-done', `${st.today.done}/${st.today.total}`);
  }

  document.getElementById('timer-today-timeline').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-focus-tick]');
    if (!btn) return;
    const s = sessions.find((x) => String(x.id) === btn.dataset.focusTick);
    if (!s) return;
    s.focusDone = !s.focusDone;
    saveSessions();
    btn.classList.toggle('is-done', !!s.focusDone);
    btn.setAttribute('aria-pressed', s.focusDone ? 'true' : 'false');
    btn.textContent = s.focusDone ? '\u2713 +10' : '+10';
    renderFocusStats();
  });

  function renderHistory() {
    const listEl = document.getElementById('history-list');
    const q = hSearch.value.trim().toLowerCase();
    const sf = hSubj.value;
    const fd = hFrom.value;
    const td = hTo.value;

    const filtered = [...sessions]
      .filter((s) => {
        if (sf && s.subject.toLowerCase() !== sf) return false;
        if (fd && s.date < fd) return false;
        if (td && s.date > td) return false;
        if (q && !s.subject.toLowerCase().includes(q) && !(s.topic || '').toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => (a.date !== b.date ? b.date.localeCompare(a.date) : b.savedAt.localeCompare(a.savedAt)));

    const totalMins = filtered.reduce((sum, s) => sum + s.minutes, 0);
    document.getElementById('history-count-pill').textContent = `${filtered.length} session${filtered.length === 1 ? '' : 's'}`;
    document.getElementById('history-total-pill').textContent = `${formatDuration(totalMins)} total`;

    if (sessions.length === 0) {
      listEl.innerHTML = `<div class="report-item"><div class="rep-info"><h4 class="display-title-sm light">NO SESSIONS YET</h4><p>Log your first study session to build your history.</p></div><button class="pill-cta coral" id="h-add-first">+ Add</button></div>`;
      document.getElementById('h-add-first').addEventListener('click', () => navigateTo('add'));
      return;
    }

    if (filtered.length === 0) {
      listEl.innerHTML = `<div class="report-item"><div class="rep-info"><h4 class="display-title-sm light">NO MATCHING SESSIONS</h4><p>Clear your filters or search text to see all saved sessions.</p></div><button class="pill-cta ice" id="h-empty-clr">Clear</button></div>`;
      document.getElementById('h-empty-clr').addEventListener('click', clearHistoryFilters);
      return;
    }

    listEl.innerHTML = '';
    filtered.forEach((s) => {
      const row = document.createElement('div');
      row.className = 'report-item';
      const isConf = pendingDeleteId === s.id;
      row.innerHTML = `
        <div class="rep-icon paper"><img src="assets/illustrations/ic-${subjectIcon(s.subject)}.png" alt="" /></div>
        <div class="rep-info">
          <h4 class="display-title-sm light">${esc(s.subject)}</h4>
          ${s.topic ? `<p>${esc(s.topic)}</p>` : ''}
          <div class="tag-row">
            <span class="tag-pill dark-gold">Conf ${s.confidence}/5</span>
            <span class="tag-pill dark-purple">${s.date} • ${formatDuration(s.minutes)}</span>
          </div>
        </div>
        <div style="display:flex; gap:6px;">
          <button type="button" class="mini-btn" data-edit="${s.id}">Edit</button>
          ${isConf
            ? `<button type="button" class="mini-btn confirm" data-confirm-del="${s.id}">Confirm</button><button type="button" class="mini-btn" data-cancel-del>Cancel</button>`
            : `<button type="button" class="mini-btn danger" data-del="${s.id}">Delete</button>`}
        </div>
      `;
      listEl.appendChild(row);
    });

    listEl.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => startEditSession(b.dataset.edit)));
    listEl.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { pendingDeleteId = b.dataset.del; renderHistory(); refreshIcons(); }));
    listEl.querySelectorAll('[data-cancel-del]').forEach((b) => b.addEventListener('click', () => { pendingDeleteId = null; renderHistory(); refreshIcons(); }));
    listEl.querySelectorAll('[data-confirm-del]').forEach((b) => b.addEventListener('click', () => {
      sessions = sessions.filter((x) => x.id !== b.dataset.confirmDel);
      pendingDeleteId = null;
      saveSessions();
      renderAll(true);
    }));
  }

  function updateHistoryCue() {
    const listEl = document.getElementById('history-list');
    const cue = document.getElementById('history-scroll-cue');
    if (!listEl || !cue) return;
    cue.hidden = listEl.scrollHeight - listEl.scrollTop - listEl.clientHeight <= 4;
  }
  document.getElementById('history-list').addEventListener('scroll', updateHistoryCue, { passive: true });
  window.addEventListener('resize', updateHistoryCue);

  function clearHistoryFilters() {
    hSearch.value = ''; hSubj.value = ''; hFrom.value = ''; hTo.value = '';
    renderHistory();
    refreshIcons();
  }
  [hSearch, hSubj, hFrom, hTo].forEach((el) => el.addEventListener('input', () => { renderHistory(); refreshIcons(); }));
  document.getElementById('h-clear-btn').addEventListener('click', clearHistoryFilters);

