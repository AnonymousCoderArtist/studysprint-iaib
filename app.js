(() => {
  'use strict';

  const refreshIcons = () => {
    if (window.lucide) window.lucide.createIcons();
  };

  // =========================================================
  // 1. DATE HELPERS & INITIAL SAMPLE DATA (LOKESH'S JOURNEY)
  // =========================================================
  const SESSIONS_KEY = 'studysprint_sessions_v1';
  const SETTINGS_KEY = 'studysprint_settings_v1';
  const INIT_FLAG_KEY = 'studysprint_initialized_v1';

  function getTodayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function addDaysStr(dateStr, delta) {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(y, m - 1, d + delta);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
  }

  function diffDays(a, b) {
    const [y1, m1, d1] = a.split('-').map(Number);
    const [y2, m2, d2] = b.split('-').map(Number);
    return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
  }

  function isRealDateString(str) {
    if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
    const [y, m, d] = str.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
  }

  function createSampleSessions() {
    const t = getTodayStr();
    return [
      { id: 'smp_1', date: t, subject: 'Maths', topic: 'Algebra & Quadratics', minutes: 45, confidence: 4, savedAt: new Date().toISOString() },
      { id: 'smp_2', date: addDaysStr(t, -1), subject: 'Physics', topic: 'Optics & Lenses', minutes: 75, confidence: 4, savedAt: new Date().toISOString() },
      { id: 'smp_3', date: addDaysStr(t, -1), subject: 'English', topic: 'Grammar & Comprehension', minutes: 35, confidence: 5, savedAt: new Date().toISOString() },
      { id: 'smp_4', date: addDaysStr(t, -2), subject: 'Maths', topic: 'Trigonometry Practice', minutes: 65, confidence: 3, savedAt: new Date().toISOString() },
      { id: 'smp_5', date: addDaysStr(t, -3), subject: 'Science', topic: 'Chemical Reactions', minutes: 50, confidence: 2, savedAt: new Date().toISOString() },
      { id: 'smp_6', date: addDaysStr(t, -4), subject: 'History', topic: 'Modern World Notes', minutes: 40, confidence: 4, savedAt: new Date().toISOString() },
      { id: 'smp_7', date: addDaysStr(t, -5), subject: 'Physics', topic: 'Electricity Numericals', minutes: 60, confidence: 3, savedAt: new Date().toISOString() },
      { id: 'smp_8', date: addDaysStr(t, -6), subject: 'Maths', topic: 'Coordinate Geometry', minutes: 55, confidence: 4, savedAt: new Date().toISOString() }
    ];
  }

  function createDefaultSettings() {
    return {
      studentName: 'Lokesh',
      weeklyGoalHours: 10,
      examName: 'Board Exams',
      examDate: addDaysStr(getTodayStr(), 42)
    };
  }

  let sessions = loadInitialSessions();
  let settings = loadInitialSettings();
  let selectedDayIdx = 5;
  let activeTier = 'weak';
  let pendingDeleteId = null;

  // Notes & recall: device-local, same place the sessions live.
  const NOTES_KEY = 'studysprint.notes';
  const RECALL_KEY = 'studysprint.recall';
  let noteStore = readStore(NOTES_KEY);
  let recallStore = readStore(RECALL_KEY);
  let activeNoteTopic = null;

  function readStore(key) {
    try {
      const raw = localStorage.getItem(key);
      const parsed = raw ? JSON.parse(raw) : {};
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
    } catch {
      return {};
    }
  }

  function writeStores() {
    try {
      localStorage.setItem(NOTES_KEY, JSON.stringify(noteStore));
      localStorage.setItem(RECALL_KEY, JSON.stringify(recallStore));
    } catch {
      /* storage full or blocked: the note stays in the box on screen */
    }
  }

  function loadInitialSessions() {
    try {
      const initialized = localStorage.getItem(INIT_FLAG_KEY);
      const raw = localStorage.getItem(SESSIONS_KEY);
      if (!initialized && !raw) {
        const sample = createSampleSessions();
        localStorage.setItem(SESSIONS_KEY, JSON.stringify(sample));
        localStorage.setItem(INIT_FLAG_KEY, '1');
        return sample;
      }
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((r) => validateSessionObject(r).valid) : [];
    } catch {
      return [];
    }
  }

  function loadInitialSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) {
        const def = createDefaultSettings();
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(def));
        return def;
      }
      const p = JSON.parse(raw);
      return {
        studentName: typeof p.studentName === 'string' ? p.studentName.slice(0, 40) : '',
        weeklyGoalHours: Number.isFinite(Number(p.weeklyGoalHours)) && Number(p.weeklyGoalHours) > 0 ? Number(p.weeklyGoalHours) : 10,
        examName: typeof p.examName === 'string' ? p.examName.slice(0, 50) : '',
        examDate: typeof p.examDate === 'string' && isRealDateString(p.examDate) ? p.examDate : ''
      };
    } catch {
      return createDefaultSettings();
    }
  }

  function saveSessions() {
    localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
    localStorage.setItem(INIT_FLAG_KEY, '1');
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  }

  // =========================================================
  // 2. VALIDATION
  // =========================================================
  function validateSessionObject(raw) {
    const errors = {};
    const today = getTodayStr();
    const date = typeof raw.date === 'string' ? raw.date.trim() : '';
    if (!date) errors.date = 'Date is required.';
    else if (!isRealDateString(date)) errors.date = 'Enter a real calendar date.';
    else if (date < '2000-01-01') errors.date = 'Date cannot be before 2000-01-01.';
    else if (date > today) errors.date = 'Date cannot be in the future.';

    const subject = typeof raw.subject === 'string' ? raw.subject.trim() : '';
    if (!subject) errors.subject = 'Subject is required.';
    else if (subject.length > 40) errors.subject = 'Max 40 characters.';

    const minRaw = raw.minutes !== undefined && raw.minutes !== null ? String(raw.minutes).trim() : '';
    if (!minRaw) errors.minutes = 'Minutes required.';
    else if (!/^\d+$/.test(minRaw) || Number(minRaw) < 1 || Number(minRaw) > 1440) {
      errors.minutes = 'Whole number 1 to 1440.';
    }

    const confRaw = raw.confidence !== undefined && raw.confidence !== null ? String(raw.confidence).trim() : '';
    if (!/^[1-5]$/.test(confRaw)) errors.confidence = 'Select confidence 1 to 5.';

    const topic = typeof raw.topic === 'string' ? raw.topic.trim().slice(0, 80) : '';
    return {
      valid: Object.keys(errors).length === 0,
      errors,
      clean: {
        id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `ss_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        date,
        subject,
        topic,
        minutes: Number(minRaw),
        confidence: Number(confRaw),
        savedAt: typeof raw.savedAt === 'string' && raw.savedAt ? raw.savedAt : new Date().toISOString()
      }
    };
  }

  function formatDuration(mins) {
    const m = Math.max(0, Math.round(mins));
    const h = Math.floor(m / 60);
    const rem = m % 60;
    return h === 0 ? `${rem}m` : `${h}h ${rem}m`;
  }

  function esc(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // =========================================================
  // 3. COMPUTATION ENGINE (100% DERIVED FROM SAVED SESSIONS)
  // =========================================================
  function computeAnalytics() {
    const today = getTodayStr();
    const weekStart = addDaysStr(today, -6);

    const last7Days = [];
    for (let i = 6; i >= 0; i--) {
      const date = addDaysStr(today, -i);
      const [y, m, d] = date.split('-').map(Number);
      const label = new Date(y, m - 1, d).toLocaleDateString('en-US', { weekday: 'short' });
      last7Days.push({ date, label, minutes: 0 });
    }
    const dayMap = Object.fromEntries(last7Days.map((d) => [d.date, d]));

    const subjectStats = {};
    let todayMinutes = 0, todayCount = 0, weekMinutes = 0, weekCount = 0, weekConfSum = 0, totalMinutes = 0, totalConfSum = 0;
    const activeDates = new Set();
    const weekActiveDates = new Set();

    sessions.forEach((s) => {
      const conf = s.topic && recallStore[s.topic] && Number.isFinite(recallStore[s.topic].value)
        ? recallStore[s.topic].value
        : s.confidence;
      totalMinutes += s.minutes;
      totalConfSum += conf;
      activeDates.add(s.date);
      if (s.date === today) { todayMinutes += s.minutes; todayCount++; }
      if (s.date >= weekStart && s.date <= today) {
        weekMinutes += s.minutes;
        weekCount++;
        weekConfSum += conf;
        weekActiveDates.add(s.date);
        if (dayMap[s.date]) dayMap[s.date].minutes += s.minutes;
      }

      const key = s.subject.toLowerCase();
      if (!subjectStats[key]) {
        subjectStats[key] = { key, name: s.subject, totalMinutes: 0, weekMinutes: 0, count: 0, confSum: 0, lastDate: s.date, topics: [] };
      }
      const st = subjectStats[key];
      st.name = s.subject;
      st.totalMinutes += s.minutes;
      if (s.date >= weekStart && s.date <= today) st.weekMinutes += s.minutes;
      st.count++;
      st.confSum += conf;
      if (s.date > st.lastDate) st.lastDate = s.date;
      if (s.topic && !st.topics.includes(s.topic)) st.topics.push(s.topic);
    });

    const subjectList = Object.values(subjectStats).map((st) => ({
      ...st,
      avgConfidence: st.confSum / st.count,
      daysSince: diffDays(st.lastDate, today)
    }));

    const weakestSubject = subjectList.length > 0
      ? [...subjectList].sort((a, b) => a.avgConfidence - b.avgConfidence || b.daysSince - a.daysSince)[0]
      : null;

    const weekSubjects = subjectList.filter((s) => s.weekMinutes > 0).sort((a, b) => b.weekMinutes - a.weekMinutes);
    const topWeekSubject = weekSubjects[0] || null;

    let streak = 0;
    let cur = today;
    while (activeDates.has(cur)) { streak++; cur = addDaysStr(cur, -1); }

    const untouchedSubjects = subjectList.filter((s) => s.daysSince >= 3).sort((a, b) => b.daysSince - a.daysSince);

    const goalMinutes = Math.round(settings.weeklyGoalHours * 60);
    const goalPct = goalMinutes > 0 ? Math.min(100, Math.round((weekMinutes / goalMinutes) * 100)) : 0;
    const goalRemainingMinutes = Math.max(0, goalMinutes - weekMinutes);
    const goalHit = goalMinutes > 0 && weekMinutes >= goalMinutes;

    const examDaysLeft = settings.examDate && isRealDateString(settings.examDate) ? diffDays(today, settings.examDate) : null;

    // Smart Alerts (Exact Problem Statement Examples!)
    const alerts = [];
    if (untouchedSubjects.length > 0) {
      const first = untouchedSubjects[0];
      alerts.push({
        type: 'warn',
        text: `You haven't studied ${first.name} for ${first.daysSince} days. Time to revise it!`
      });
    }
    if (goalMinutes > 0) {
      if (goalHit) {
        alerts.push({
          type: 'celebrate',
          text: `Target hit! ${formatDuration(weekMinutes)} logged vs your ${settings.weeklyGoalHours}h goal.`
        });
      } else if (sessions.length > 0) {
        alerts.push({
          type: 'danger',
          text: `You're ${formatDuration(goalRemainingMinutes)} short of this week's target.`
        });
      }
    }
    if (sessions.length > 0 && todayCount === 0) {
      alerts.push({ type: 'warn', text: 'Nothing logged today. Start a quick sprint.' });
    }
    if (weakestSubject) {
      alerts.push({
        type: 'danger',
        text: `Weakest subject: ${weakestSubject.name} (${weakestSubject.avgConfidence.toFixed(1)}/5 confidence).`
      });
    }

    const reviseList = subjectList
      .filter((s) => s.avgConfidence <= 3.5 || s.daysSince >= 3 || (weakestSubject && s.key === weakestSubject.key))
      .sort((a, b) => a.avgConfidence - b.avgConfidence || b.daysSince - a.daysSince)
      .slice(0, 3);

    // Pace Status for Operations View
    const avgDailyMins = weekMinutes / 7;
    const dailyGoalMins = goalMinutes / 7;
    let paceLabel = 'Keep up the pace!';
    let paceClass = 'ahead';
    if (sessions.length === 0) {
      paceLabel = 'Log sessions to track pace';
      paceClass = '';
    } else if (goalHit) {
      paceLabel = 'Weekly target crushed! Keep up the pace!';
      paceClass = 'ahead';
    } else if (avgDailyMins < dailyGoalMins * 0.85) {
      const neededToday = Math.max(15, Math.round(dailyGoalMins - todayMinutes));
      paceLabel = `You're slowing down. Aim for ${formatDuration(neededToday)} more today`;
      paceClass = 'behind';
    }

    return {
      today, last7Days, todayMinutes, todayCount, weekMinutes, weekCount,
      weekAvgConf: weekCount > 0 ? weekConfSum / weekCount : null,
      weekActiveDaysCount: weekActiveDates.size,
      totalMinutes, totalAvgConf: sessions.length > 0 ? totalConfSum / sessions.length : null,
      subjectList, weekSubjects, weakestSubject, topWeekSubject, streak, untouchedSubjects,
      goalMinutes, goalPct, goalRemainingMinutes, goalHit, examDaysLeft, alerts, reviseList,
      paceLabel, paceClass, dailyGoalMins
    };
  }

  // =========================================================
  // 4. MASTER RENDER
  // =========================================================
  function renderAll(animateBars = false) {
    const data = computeAnalytics();
    renderNotes();

    document.getElementById('dash-empty-banner').hidden = sessions.length > 0;
    document.getElementById('add-empty-note').textContent = sessions.length === 0
      ? 'Log your first study session to start tracking.'
      : `${sessions.length} study session(s) saved offline.`;
    document.getElementById('timer-empty-note').hidden = sessions.length > 0;
    document.getElementById('top-alert-dot').hidden = data.alerts.length === 0;
    document.getElementById('m-alert-dot').hidden = data.alerts.length === 0;

    // Greetings & Exam Pills
    const stuName = settings.studentName || 'Student';
    document.getElementById('m-greeting-name').textContent = `Hi, ${stuName}!`;

    let examText = 'Set Exam Goal';
    if (data.examDaysLeft !== null) {
      if (data.examDaysLeft > 0) examText = `${settings.examName || 'Exam'} • ${data.examDaysLeft}d`;
      else if (data.examDaysLeft === 0) examText = `${settings.examName || 'Exam'} is Today!`;
      else examText = `${settings.examName || 'Exam'} (${Math.abs(data.examDaysLeft)}d ago)`;
    }
    document.getElementById('top-exam-label').textContent = examText;
    document.getElementById('m-exam-label').textContent = examText;

    // Card 1: Study Hours & Goal Bar
    document.getElementById('goal-pill-label').textContent = `${settings.weeklyGoalHours}h goal`;
    document.getElementById('goal-pct-badge').textContent = `${data.goalPct}%`;
    document.getElementById('week-hours-val').textContent = formatDuration(data.weekMinutes);
    document.getElementById('weakest-subj-val').textContent = data.weakestSubject ? data.weakestSubject.name : 'None yet';
    document.getElementById('weakest-conf-badge').textContent = data.weakestSubject ? `${data.weakestSubject.avgConfidence.toFixed(1)}/5` : '—';
    document.getElementById('goal-remaining-sub').innerHTML = data.goalHit
      ? `Target hit!<br/>${formatDuration(data.weekMinutes)}`
      : `${formatDuration(data.goalRemainingMinutes)} left<br/>of ${settings.weeklyGoalHours}h`;

    const chartEl = document.getElementById('week-bar-chart');
    chartEl.innerHTML = '';
    const maxMin = Math.max(60, ...data.last7Days.map((d) => d.minutes));
    data.last7Days.forEach((day, idx) => {
      const pct = day.minutes > 0 ? Math.max(10, Math.round((day.minutes / maxMin) * 80)) : 0;
      const col = document.createElement('button');
      col.type = 'button';
      col.className = `bar-col ${idx === selectedDayIdx ? 'active' : ''}`;
      col.innerHTML = `
        <div class="bar-track">
          <div class="bar-tooltip" style="bottom: calc(${pct}% + 6px)">${formatDuration(day.minutes)}</div>
          <div class="bar-fill" style="height: ${pct}%">${day.minutes > 0 ? '<span class="bar-dot-line"></span>' : ''}</div>
        </div>
        <span class="bar-day">${day.label}</span>
      `;
      col.addEventListener('click', () => { selectedDayIdx = idx; renderAll(false); });
      chartEl.appendChild(col);
    });

    if (animateBars && window.gsap) {
      gsap.from('#week-bar-chart .bar-fill', { height: 0, duration: 0.55, stagger: 0.04, ease: 'power2.out' });
    }

    // Smart Alerts & Coach Card
    document.getElementById('dash-streak-pill').textContent = `${data.streak}d streak`;
    const smartAlertsEl = document.getElementById('smart-alerts-list');
    smartAlertsEl.innerHTML = data.alerts.length === 0
      ? `<li class="warn">Log your first study session to activate smart alerts.</li>`
      : data.alerts.slice(0, 3).map((a) => `<li class="${a.type}">${esc(a.text)}</li>`).join('');
    document.getElementById('coach-action-btn').dataset.nav = data.untouchedSubjects.length > 0 || !data.goalHit ? 'timer' : 'add';

    // Subject Split Purple Card
    document.getElementById('subject-count-pill').textContent = `${data.weekSubjects.length} subjects`;
    const dailyTarget = data.goalMinutes > 0 ? data.goalMinutes / 7 : 90;
    const peakVal = Math.max(1, ...data.last7Days.map((d) => d.minutes));
    document.getElementById('cap-days-row').innerHTML = data.last7Days.map((d) => {
      const pct = Math.min(100, Math.round((d.minutes / dailyTarget) * 100));
      const cls = d.minutes === 0 ? 'hatched' : d.minutes === peakVal ? 'peak' : 'solid';
      return `<div class="cap-day"><span class="cap-day-lbl">${d.label}</span><span class="cap-circle ${cls}">${pct}%</span></div>`;
    }).join('');

    const waveSvg = document.getElementById('cap-wave-svg');
    const pts = data.last7Days.map((d, i) => ({
      x: 18 + i * 64,
      y: d.minutes === 0 ? 74 : Math.max(14, 74 - Math.round((d.minutes / peakVal) * 58))
    }));
    let linePath = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 1; i < pts.length; i++) {
      const cx = (pts[i - 1].x + pts[i].x) / 2;
      linePath += ` C ${cx} ${pts[i - 1].y}, ${cx} ${pts[i].y}, ${pts[i].x} ${pts[i].y}`;
    }
    waveSvg.innerHTML = `
      <defs><linearGradient id="capCoralGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#F8745F" stop-opacity="0.95"/><stop offset="100%" stop-color="#6E74FF" stop-opacity="0.06"/></linearGradient></defs>
      <path d="${linePath} L ${pts[pts.length - 1].x} 82 L ${pts[0].x} 82 Z" fill="url(#capCoralGrad)"/>
      <path d="${linePath}" fill="none" stroke="#18181A" stroke-width="1.6"/>
      ${pts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="2.7" fill="#18181A"/>`).join('')}
    `;

    const splitColors = ['#F76A56', '#F5CE5D', '#BBEBFB', '#C4D0C8'];
    document.getElementById('subject-split-legend').innerHTML = data.weekSubjects.length === 0
      ? `<span class="legend-pill"><i class="dot" style="background:#F76A56"></i> No subjects this week</span>`
      : data.weekSubjects.slice(0, 4).map((s, i) => {
          const share = data.weekMinutes > 0 ? Math.round((s.weekMinutes / data.weekMinutes) * 100) : 0;
          return `<span class="legend-pill"><i class="dot" style="background:${splitColors[i % splitColors.length]}"></i> ${esc(s.name)} ${share}%</span>`;
        }).join('');

    // Today & Revise Card
    document.getElementById('dash-exam-label').textContent = data.examDaysLeft === null
      ? 'exam: not set'
      : data.examDaysLeft >= 0 ? `${data.examDaysLeft}d to ${settings.examName || 'exam'}` : 'exam passed';
    document.getElementById('today-time-pill').textContent = `${formatDuration(data.todayMinutes)} today`;
    document.getElementById('today-count-pill').textContent = `${data.todayCount} session(s)`;

    // Today card: today's minutes against the daily slice of the weekly goal, then today's own list
    const todayTarget = data.goalMinutes > 0 ? Math.round(data.goalMinutes / 7) : 90;
    const todayPct = todayTarget > 0 ? Math.min(100, Math.round((data.todayMinutes / todayTarget) * 100)) : 0;
    document.getElementById('today-plan-val').textContent = `${formatDuration(data.todayMinutes)} of ${formatDuration(todayTarget)}`;
    const planFill = document.getElementById('today-plan-fill');
    planFill.style.width = `${todayPct}%`;
    planFill.classList.toggle('done', todayPct >= 100);
    document.getElementById('today-plan-note').textContent = data.todayCount === 0
      ? 'Nothing logged yet today'
      : todayPct >= 100
        ? `Plan done, ${formatDuration(data.todayMinutes - todayTarget)} past target`
        : `${todayPct}% of today's plan, ${formatDuration(todayTarget - data.todayMinutes)} to go`;

    const todaySessions = sessions
      .filter((r) => r.date === getTodayStr())
      .sort((a, b) => (String(a.savedAt) < String(b.savedAt) ? 1 : -1));
    document.getElementById('today-session-list').innerHTML = todaySessions.length === 0
      ? `<li class="empty">Log a session to fill today's list.</li>`
      : todaySessions.map((r) => `<li><span class="ts-subj">${esc(r.subject)}</span><span class="ts-topic">${esc(r.topic || 'no topic')}</span><span class="ts-mins">${r.minutes}m</span></li>`).join('');
    document.getElementById('revise-today-list').innerHTML = data.reviseList.length === 0
      ? `<li>Log sessions to see revise list.</li>`
      : data.reviseList.map((s) => `<li><strong>${esc(s.name)}</strong> • ${s.daysSince >= 3 ? `${s.daysSince}d ago` : `${s.avgConfidence.toFixed(1)}/5 conf`}</li>`).join('');

    // Clock Footer Recap Pills
    document.getElementById('recap-active-pill').innerHTML = `<i class="dot"></i> ${data.weekActiveDaysCount}/7 days`;
    document.getElementById('recap-conf-pill').innerHTML = `<i class="dot"></i> Avg: ${data.weekAvgConf !== null ? data.weekAvgConf.toFixed(1) + '/5' : '—'}`;
    document.getElementById('recap-top-pill').textContent = `Top: ${data.topWeekSubject ? data.topWeekSubject.name : '—'}`;
    dialBaseMins = data.weekMinutes;
    dialGoalMins = data.goalMinutes;
    renderDial();

    // Daily Pace Page (with Keep up / Slowing down status!)
    const paceEl = document.getElementById('pace-status-badge');
    paceEl.textContent = data.paceLabel;
    paceEl.className = `pace-status-badge ${data.paceClass}`;
    document.getElementById('ops-goal-pill').textContent = `${settings.weeklyGoalHours}h target`;
    document.getElementById('ops-goal-pill-m').textContent = `${settings.weeklyGoalHours}h target`;
    document.getElementById('ops-streak-pill').textContent = `${data.streak}d streak`;
    document.getElementById('ops-bars-row').innerHTML = data.last7Days.map((d) => {
      const h = d.minutes > 0 ? Math.max(12, Math.round((d.minutes / peakVal) * 100)) : 4;
      const isPeak = d.minutes === peakVal && d.minutes > 0;
      return `<div class="ops-col ${isPeak ? 'active' : ''}">${d.minutes > 0 ? `<span class="ops-badge ${isPeak ? 'dark' : ''}">${formatDuration(d.minutes)}</span>` : ''}<div class="ops-bar-bg"><div class="ops-bar-fill" style="height:${h}%"></div></div><span class="${isPeak ? 'ops-day-pill' : ''}">${d.label}</span></div>`;
    }).join('');
    document.getElementById('ops-summary-pills').innerHTML = `
      <span class="legend-pill">Weekly: ${formatDuration(data.weekMinutes)}</span>
      <span class="legend-pill">Active: ${data.weekActiveDaysCount}/7 days</span>
      <span class="legend-pill">Daily avg: ${formatDuration(data.weekMinutes / 7)}</span>
    `;
    const topSubj = data.topWeekSubject;
    const weakSubj = data.weakestSubject;
    document.getElementById('ops-recap-table').innerHTML = `
      <div class="sub-row">
        <span>Today Logged</span>
        <strong>${formatDuration(data.todayMinutes)}</strong>
        <span class="recap-sub">${data.todayCount} session(s) logged today</span>
      </div>
      <div class="sub-row">
        <span>Top Subject (7d)</span>
        <strong>${topSubj ? esc(topSubj.name) : '—'}</strong>
        <span class="recap-sub">${topSubj ? `${formatDuration(topSubj.weekMinutes)} this week` : 'No sessions this week yet'}</span>
      </div>
      <div class="sub-row">
        <span>Weakest Confidence</span>
        <strong>${weakSubj ? esc(weakSubj.name) : '—'}</strong>
        <span class="recap-sub">${weakSubj ? `${weakSubj.avgConfidence.toFixed(1)}/5 across ${weakSubj.count} session(s)` : 'Nothing logged yet'}</span>
      </div>
    `;

    // Subjects Page (Bigger Numbers!)
    document.getElementById('subj-view-count').textContent = `${data.subjectList.length} active`;
    document.getElementById('sv-total-hours').textContent = formatDuration(data.totalMinutes);
    document.getElementById('sv-avg-conf').textContent = data.totalAvgConf !== null ? `${data.totalAvgConf.toFixed(1)}/5` : '—';
    document.getElementById('subjects-detail-list').innerHTML = data.subjectList.length === 0
      ? `<div class="card-empty-line">No subjects logged yet. Add your first study session.</div>`
      : data.subjectList.map((s) => `
          <div class="worker-row" data-subj="${esc(s.name)}" role="button" tabindex="0" aria-label="Open ${esc(s.name)} details">
            <div class="w-info">
              <strong>${esc(s.name)}</strong> <span class="tag-pill dark-gold">Conf ${s.avgConfidence.toFixed(1)}/5</span>
              <p>${formatDuration(s.totalMinutes)} total • ${s.count} session(s) • ${s.daysSince === 0 ? 'Today' : `${s.daysSince}d ago`}</p>
            </div>
            <button class="mini-btn" data-sprint-subj="${esc(s.name)}">Sprint</button>
          </div>
        `).join('');
    document.querySelectorAll('[data-sprint-subj]').forEach((b) =>
      b.addEventListener('click', () => {
        document.getElementById('t-subject').value = b.dataset.sprintSubj;
        navigateTo('timer');
      })
    );

    document.querySelectorAll('#subjects-detail-list .worker-row[data-subj]').forEach((row) => {
      row.addEventListener('click', (e) => {
        if (e.target.closest('[data-sprint-subj]')) return;
        openSubjectDetail(row.dataset.subj);
      });
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          openSubjectDetail(row.dataset.subj);
        }
      });
    });

    // Interactive Priority Tiers
    renderPriorityTiers(data);

    // Syllabus Map Pins + Priority List
    document.getElementById('map-subj-pill').textContent = `${data.subjectList.length} subjects`;
    const pinPositions = [{ x: '24%', y: '32%' }, { x: '56%', y: '50%' }, { x: '76%', y: '30%' }, { x: '34%', y: '72%' }, { x: '70%', y: '74%' }];
    document.getElementById('map-pins-host').innerHTML = data.subjectList.length === 0
      ? `<div class="map-pin-chip" style="left:50%;top:50%;">No subjects logged yet</div>`
      : data.subjectList.slice(0, 5).map((s, i) => {
          const p = pinPositions[i % pinPositions.length];
          const isWeak = data.weakestSubject && s.key === data.weakestSubject.key;
          return `<div class="map-pin-chip ${isWeak ? 'weak' : ''}" style="left:${p.x}; top:${p.y};"><strong>${esc(s.name)}</strong> • ${s.avgConfidence.toFixed(1)}/5</div>`;
        }).join('');
    document.getElementById('map-priority-list').innerHTML = [...data.subjectList]
      .sort((a, b) => a.avgConfidence - b.avgConfidence)
      .map((s) => `<div class="report-item"><div class="rep-info"><strong>${esc(s.name)}</strong><p>${formatDuration(s.totalMinutes)} • Conf ${s.avgConfidence.toFixed(1)}/5</p></div></div>`)
      .join('');

    // Timer Today Timeline
    const todayItems = sessions.filter((s) => s.date === data.today);
    document.getElementById('timer-today-timeline').innerHTML = todayItems.length === 0
      ? `<div class="tl-row"><span class="tl-time">Today</span><div class="tl-card">No sessions logged today yet.</div></div>`
      : todayItems.map((s) => `<div class="tl-row"><span class="tl-time">${formatDuration(s.minutes)}</span><div class="tl-card"><strong>${esc(s.subject)}</strong>${s.topic ? ` — ${esc(s.topic)}` : ''} (Conf ${s.confidence}/5)</div></div>`).join('');

    // Datalist & History Dropdown
    const datalist = document.getElementById('known-subjects');
    const hSubj = document.getElementById('h-subject');
    const prev = hSubj.value;
    datalist.innerHTML = '';
    hSubj.innerHTML = '<option value="">All subjects</option>';
    [...data.subjectList].sort((a, b) => a.name.localeCompare(b.name)).forEach((s) => {
      const o1 = document.createElement('option'); o1.value = s.name; datalist.appendChild(o1);
      const o2 = document.createElement('option'); o2.value = s.key; o2.textContent = s.name; hSubj.appendChild(o2);
    });
    hSubj.value = prev;

    renderHistory();
    requestAnimationFrame(updateHistoryCue);
    refreshIcons();
  }

  function renderPriorityTiers(data) {
    const strong = data.subjectList.filter((s) => s.avgConfidence >= 4);
    const moderate = data.subjectList.filter((s) => s.avgConfidence > 2.5 && s.avgConfidence < 4);
    const weak = data.subjectList.filter((s) => s.avgConfidence <= 2.5);

    const plural = (n) => `${n} subject${n === 1 ? '' : 's'}`;
    document.getElementById('tier-strong-count').textContent = plural(strong.length);
    document.getElementById('tier-mod-count').textContent = plural(moderate.length);
    document.getElementById('tier-weak-count').textContent = `${weak.length} weak • ${data.untouchedSubjects.length} untouched`;
    document.getElementById('cat-streak-badge').textContent = `${data.streak}d streak`;
    document.getElementById('cat-weakest-title').textContent = data.weakestSubject
      ? `${data.weakestSubject.name.toUpperCase()} (${data.weakestSubject.avgConfidence.toFixed(1)}/5)`
      : 'NO SESSIONS YET';

    document.querySelectorAll('.tier-btn').forEach((btn) => {
      const isActive = btn.dataset.tier === activeTier;
      btn.classList.toggle('active-tier', isActive);
      btn.classList.toggle('tier-open', isActive);
    });

    const map = {
      strong: { label: 'STRONG (4–5 CONF)', items: strong },
      moderate: { label: 'MODERATE (3 CONF)', items: moderate },
      weak: { label: 'NEEDS REVISION (1–2.5)', items: weak }
    };
    const current = map[activeTier] || map.weak;
    document.getElementById('tier-detail-badge').textContent = current.label;

    const subjEl = document.getElementById('subject-folder-stack');
    if (subjEl) {
      const inTier = (s) => activeTier === 'strong'
        ? s.avgConfidence >= 4
        : activeTier === 'moderate'
          ? (s.avgConfidence > 2.5 && s.avgConfidence < 4)
          : s.avgConfidence <= 2.5;

      subjEl.innerHTML = data.subjectList.map((s, i) => `
        <button type="button" class="folder-row srow${inTier(s) ? ' tier-open' : ''}" data-subject="${esc(s.name)}">
          <span class="folder-num">${String(i + 1).padStart(2, '0')}</span>
          <span class="folder-label">${esc(s.name)}</span>
          <span class="folder-count">${s.avgConfidence.toFixed(1)}/5 • ${formatDuration(s.totalMinutes)}</span>
        </button>`).join('');

      subjEl.querySelectorAll('[data-subject]').forEach((b) => {
        b.addEventListener('click', () => {
          navigateTo('subjects', { after: () => openSubjectDetail(b.dataset.subject) });
        });
      });
    }
  }

  document.querySelectorAll('.tier-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeTier = btn.dataset.tier;
      renderPriorityTiers(computeAnalytics());
    });
  });

  // =========================================================
  // 5b. TIER HOVER / PRESS: ek tier ubrega, baaki dim,
  // aur us tier ke asli subjects ka chhota fan khulta hai
  // =========================================================
  const tierStack = document.getElementById('priority-tier-stack');
  let tierFanEl = null;

  function tierNames(tier) {
    const list = computeAnalytics().subjectList;
    const pick = tier === 'strong'
      ? list.filter((s) => s.avgConfidence >= 4)
      : tier === 'moderate'
        ? list.filter((s) => s.avgConfidence > 2.5 && s.avgConfidence < 4)
        : list.filter((s) => s.avgConfidence <= 2.5);
    return pick.slice(0, 3).map((s) => s.name);
  }

  function hideTierFan() {
    if (!tierFanEl) return;
    const el = tierFanEl;
    tierFanEl = null;
    tierStack.classList.remove('tier-hovering');
    tierStack.querySelectorAll('.tier-btn').forEach((b) => b.classList.remove('tier-hot'));
    if (window.gsap && !reducedMotion()) {
      gsap.to(el.querySelectorAll('.tier-fan-chip'), {
        opacity: 0, y: 8, duration: 0.18, ease: 'power2.in', onComplete: () => el.remove()
      });
    } else {
      el.remove();
    }
  }

  function showTierFan(btn) {
    if (!btn || !tierStack) return;
    if (tierFanEl && tierFanEl.dataset.tier === btn.dataset.tier) return;
    hideTierFan();
    const names = tierNames(btn.dataset.tier);
    if (!names.length) return;
    const stackRect = tierStack.getBoundingClientRect();
    const r = btn.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'tier-fan';
    el.dataset.tier = btn.dataset.tier;
    el.style.left = `${r.left - stackRect.left + r.width / 2}px`;
    // Top row ke liye fan neeche, warna upar — warna card ke bahar clip ho jaata hai.
    const nearTop = (r.top - stackRect.top) < 52;
    el.classList.toggle('fan-below', nearTop);
    el.style.top = `${(nearTop ? r.bottom : r.top) - stackRect.top}px`;
    names.forEach((n) => {
      const chip = document.createElement('span');
      chip.className = 'tier-fan-chip';
      chip.textContent = n;
      el.appendChild(chip);
    });
    tierStack.appendChild(el);
    tierFanEl = el;
    tierStack.classList.add('tier-hovering');
    btn.classList.add('tier-hot');
    if (window.gsap && !reducedMotion()) {
      gsap.from(el.querySelectorAll('.tier-fan-chip'), {
        opacity: 0, y: 12, scale: 0.82, duration: 0.28, stagger: 0.05, ease: 'power2.out'
      });
    }
  }

  if (tierStack) {
    tierStack.querySelectorAll('.tier-btn').forEach((btn) => {
      btn.addEventListener('pointerenter', () => showTierFan(btn));
      btn.addEventListener('pointerdown', () => showTierFan(btn));
      btn.addEventListener('focus', () => showTierFan(btn));
    });
    tierStack.addEventListener('pointerleave', hideTierFan);
    document.addEventListener('pointerdown', (e) => {
      if (tierFanEl && !tierStack.contains(e.target)) hideTierFan();
    });
  }

  // =========================================================
  // 5. NAVIGATION (WITH GSAP TRANSITIONS)
  // =========================================================
  const VIEW_TITLES = {
    dashboard: 'Dashboard', operations: 'Daily Pace', add: 'Add Session',
    history: 'History', subjects: 'Subjects', categories: 'Priority Tiers',
    points: 'Syllabus Map', timer: 'Focus Timing', tools: 'Backup & Tools',
    notes: 'Notes & Recall'
  };

  function applyView(view, opts) {
    const target = document.getElementById(`view-${view}`);
    if (!target) return;
    document.querySelectorAll('.dash-view').forEach((v) => v.classList.toggle('active', v.id === `view-${view}`));
    document.querySelectorAll('[data-nav]').forEach((b) => b.classList.toggle('active', b.dataset.nav === view));
    document.getElementById('crumb-title').textContent = VIEW_TITLES[view] || 'Dashboard';

    if (window.gsap) {
      gsap.fromTo(
        target.querySelectorAll('.card, .split-sheet-shell, .int-card'),
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.38, stagger: 0.04, ease: 'power3.out', clearProps: 'transform' }
      );
    }
    refreshIcons();
    if (view === 'history') requestAnimationFrame(updateHistoryCue);
    if (view !== 'subjects') closeSubjectDetail();
    if (opts && typeof opts.after === 'function') requestAnimationFrame(opts.after);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // =========================================================
  // 5b. PAGE TRANSITION: expanding pebble rings
  // One circle grows from the bottom edge, the layers behind it follow with a
  // gap so the stack reads as ripples, the view swaps under cover, then the
  // whole stack collapses back into the bottom edge.
  // =========================================================
  const PEBBLE_COLORS = ['#141415', '#C4D0C8', '#F3EFE3', '#BBEBFB', '#F76A56'];
  const PEBBLE_RING_COUNT = 9;
  let pebbleEl = null;
  let pebbleRings = [];
  const pebbleState = { p: 0 };
  let pebbleBusy = false;
  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function buildPebble() {
    if (pebbleEl) return;
    pebbleEl = document.createElement('div');
    pebbleEl.className = 'pebble-transition';
    pebbleEl.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < PEBBLE_RING_COUNT; i++) {
      const ring = document.createElement('span');
      ring.className = 'pebble-ring';
      ring.style.background = PEBBLE_COLORS[i % PEBBLE_COLORS.length];
      pebbleEl.appendChild(ring);
      pebbleRings.push(ring);
    }
    document.body.appendChild(pebbleEl);
  }

  function pebbleMetrics() {
    const frame = document.querySelector('.app-frame');
    const r = frame ? frame.getBoundingClientRect() : { left: 0, top: 0, right: window.innerWidth, bottom: window.innerHeight };
    const left = Math.max(0, r.left);
    const top = Math.max(0, r.top);
    const right = Math.min(window.innerWidth, r.right);
    const bottom = Math.min(window.innerHeight, r.bottom);
    const width = Math.max(1, right - left);
    const height = Math.max(1, bottom - top);
    const spacing = Math.max(width * 0.032, 22);
    const fullCover = Math.hypot(width / 2, height) + 2;
    const outerMax = fullCover + (pebbleRings.length - 1) * spacing;
    return { left, top, width, height, spacing, fullCover, outerMax };
  }

  function paintPebble(p) {
    // Har ring apne fixed hisse par: p=1 par poori screen rangon ki
    // concentric bands se bhari hoti hai, ek flat colour se nahi.
    const n = pebbleRings.length;
    pebbleRings.forEach((ring, i) => {
      const scale = Math.max(0, p * ((n - i) / n));
      ring.style.transform = `translate(-50%, -50%) scale(${scale})`;
    });
  }

  function playPebble(mid) {
    buildPebble();
    const m = pebbleMetrics();
    pebbleEl.style.left = `${m.left}px`;
    pebbleEl.style.top = `${m.top}px`;
    pebbleEl.style.width = `${m.width}px`;
    pebbleEl.style.height = `${m.height}px`;
    pebbleRings.forEach((ring) => {
      const base = (m.fullCover + 140) * 2;
      ring.style.width = `${base}px`;
      ring.style.height = `${base}px`;
    });
    pebbleBusy = true;
    pebbleState.p = 0;
    paintPebble(0);
    pebbleEl.classList.add('is-on');
    gsap.timeline()
      .to(pebbleState, {
        p: 1, duration: 0.45, ease: 'power2.in',
        onUpdate: () => paintPebble(pebbleState.p)
      })
      .add(() => { mid(); })
      .to(pebbleState, {
        p: 0, duration: 0.55, ease: 'power2.out',
        onUpdate: () => paintPebble(pebbleState.p)
      })
      .add(() => {
        pebbleEl.classList.remove('is-on');
        pebbleBusy = false;
      });
  }

  // =========================================================
  // 5c. PAGE TRANSITION: noodle wipe
  // Thick curved strokes crawl in from the left, U-turn at the right edge,
  // cover the screen, the view swaps underneath, then they retract.
  // =========================================================
  let noodleEl = null;
  const noodles = [];
  let noodleBusy = false;
  let lastTransition = null;

  function buildNoodles() {
    if (noodleEl) return;
    noodleEl = document.createElement('div');
    noodleEl.className = 'noodle-wipe';
    noodleEl.setAttribute('aria-hidden', 'true');
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('preserveAspectRatio', 'none');
    const defs = document.createElementNS(svgNS, 'defs');
    defs.innerHTML = '<linearGradient id="noodle-grad" x1="0" y1="0" x2="1" y2="1">'
      + '<stop offset="0%" stop-color="#F76A56"/><stop offset="100%" stop-color="#F5CE5D"/>'
      + '</linearGradient>'
      + '<linearGradient id="noodle-grad-b" x1="0" y1="0" x2="1" y2="1">'
      + '<stop offset="0%" stop-color="#F5CE5D"/><stop offset="100%" stop-color="#F79367"/>'
      + '</linearGradient>';
    svg.appendChild(defs);
    const group = document.createElementNS(svgNS, 'g');
    for (let i = 0; i < 4; i++) {
      const outline = document.createElementNS(svgNS, 'path');
      outline.setAttribute('fill', 'none');
      outline.setAttribute('stroke', '#141415');
      const fill = document.createElementNS(svgNS, 'path');
      fill.setAttribute('fill', 'none');
      fill.setAttribute('stroke', i % 2 ? 'url(#noodle-grad-b)' : 'url(#noodle-grad)');
      const wrap = { layers: [outline, fill] };
      group.appendChild(outline);
      group.appendChild(fill);
      svg.appendChild(group);
      noodles.push(wrap);
    }
    noodleEl.appendChild(svg);
    document.body.appendChild(noodleEl);
  }

  function layoutNoodles(width, height) {
    const band = height / 3.3;
    const rise = band * 0.5;
    const xTurn = width - band * 0.5;
    const xStart = -band * 1.1;
    noodles.forEach((n, i) => {
      const y1 = band * i;
      const y1End = y1 - rise;
      const y2 = y1 + band;
      const y2End = y1End + band;
      const turn = band / 2;
      const d = `M ${xStart} ${y1} L ${xTurn} ${y1End} A ${turn} ${turn} 0 0 1 ${xTurn} ${y2End} L ${xStart} ${y2}`;
      const [outline, fill] = n.layers;
      outline.setAttribute('d', d);
      fill.setAttribute('d', d);
      outline.setAttribute('stroke-width', band + 7);
      outline.setAttribute('stroke-linecap', 'round');
      fill.setAttribute('stroke-width', band);
      fill.setAttribute('stroke-linecap', 'round');
      n.layers.forEach((layer) => {
        layer.setAttribute('pathLength', '1');
        layer.style.strokeDasharray = '1';
        layer.style.strokeDashoffset = '1';
      });
    });
  }

  function playNoodle(mid) {
    buildNoodles();
    const m = pebbleMetrics();
    noodleEl.style.left = `${m.left}px`;
    noodleEl.style.top = `${m.top}px`;
    noodleEl.style.width = `${m.width}px`;
    noodleEl.style.height = `${m.height}px`;
    const svg = noodleEl.querySelector('svg');
    svg.setAttribute('viewBox', `0 0 ${m.width} ${m.height}`);
    svg.setAttribute('width', m.width);
    svg.setAttribute('height', m.height);
    layoutNoodles(m.width, m.height);
    noodleBusy = true;
    noodleEl.classList.add('is-on');
    const draw = 0.38;
    const stagger = 0.07;
    const coveredAt = draw + (noodles.length - 1) * stagger + 0.04;
    const tl = gsap.timeline();
    noodles.forEach((n, i) => {
      tl.to(n.layers, { strokeDashoffset: 0, duration: draw, ease: 'power2.out' }, i * stagger + (i % 2 ? 0.05 : 0));
    });
    tl.add(() => { mid(); }, coveredAt);
    noodles.forEach((n, i) => {
      tl.to(n.layers, { strokeDashoffset: 1, duration: 0.34, ease: 'power2.inOut' }, coveredAt + 0.04 + (noodles.length - 1 - i) * 0.07);
    });
    tl.add(() => {
      noodleEl.classList.remove('is-on');
      noodleBusy = false;
    });
  }

  function navigateTo(view, opts) {
    if (!document.getElementById(`view-${view}`)) return;
    const current = document.querySelector('.dash-view.active');
    const same = current && current.id === `view-${view}`;
    let style = opts && opts.style;
    if (!style) {
      style = lastTransition === 'pebble' ? 'noodle' : lastTransition === 'noodle' ? 'pebble' : (Math.random() < 0.5 ? 'pebble' : 'noodle');
      lastTransition = style;
    }
    if (same || pebbleBusy || noodleBusy || reducedMotion() || !window.gsap) {
      applyView(view, opts);
      return;
    }
    if (style === 'noodle') playNoodle(() => applyView(view, opts));
    else playPebble(() => applyView(view, opts));
  }

  document.querySelectorAll('[data-nav]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.nav === 'add' && !document.getElementById('edit-session-id').value && !document.getElementById('f-date').value) {
        document.getElementById('f-date').value = getTodayStr();
      }
      navigateTo(b.dataset.nav);
    });
  });

  // =========================================================
  // 6. SETTINGS SLIDE-OVER PANEL
  // =========================================================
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

  // =========================================================
  // 7. ADD / EDIT FORM WITH VALIDATION
  // =========================================================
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

  // =========================================================
  // 8. HISTORY: FILTER, SEARCH, EDIT, DELETE
  // =========================================================
  const hSearch = document.getElementById('h-search');
  const hSubj = document.getElementById('h-subject');
  const hFrom = document.getElementById('h-from');
  const hTo = document.getElementById('h-to');

  // per-subject hand-drawn icon, generic book stack for anything unmapped
  function subjectIcon(subject) {
    const k = (subject || '').toLowerCase();
    if (/math|ganit|algebra|geometry|trigono|calculus|statistic/.test(k)) return 'maths';
    if (/physic|bhautik|mechanic|optic/.test(k)) return 'physics';
    if (/chem|science|vigyan|bio|botan|zoolog|lab/.test(k)) return 'chem';
    if (/english|hindi|literat|grammar|language|sanskrit|poem|prose|essay/.test(k)) return 'english';
    if (/history|itihas|geo|civics|polity|social|econom/.test(k)) return 'history';
    return 'generic';
  }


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

  // The history list scrolls behind a floating add button, so show a fade + hint
  // whenever there are more rows below the fold.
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

  // =========================================================
  // 9. EXACT CLOCK + BACKGROUND-ACCURATE FOCUS TIMER
  // =========================================================
  document.querySelectorAll('.clock-ticks-layer').forEach((layer) => {
    layer.innerHTML = '';
    for (let i = 0; i < 60; i++) {
      const a = (i * 6 * Math.PI) / 180;
      const isH = i % 5 === 0;
      const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', (110 + (isH ? 35 : 38) * Math.cos(a)).toFixed(1));
      l.setAttribute('y1', (110 + (isH ? 35 : 38) * Math.sin(a)).toFixed(1));
      l.setAttribute('x2', (110 + 68 * Math.cos(a)).toFixed(1));
      l.setAttribute('y2', (110 + 68 * Math.sin(a)).toFixed(1));
      l.setAttribute('stroke', isH ? '#B9C2BD' : '#E0E5E2');
      l.setAttribute('stroke-width', isH ? '1.15' : '0.85');
      layer.appendChild(l);
    }
  });

  // =========================================================
  // DASHBOARD DIAL (FOCUS TIMING CARD)
  // =========================================================
  const DIAL = { c: 72, tickInner: 24, tickOuter: 56, gapDeg: 55, coralR: 21, paleR: 32.2, needleR: 40, handR: 50 };
  const DIAL_SWEEP = 360 - DIAL.gapDeg;
  let dialBaseMins = 0;
  let dialGoalMins = 0;

  function dialPt(r, deg) {
    const a = ((deg - 90) * Math.PI) / 180;
    return [DIAL.c + r * Math.cos(a), DIAL.c + r * Math.sin(a)];
  }

  function dialArc(r, fromDeg, toDeg) {
    const [x1, y1] = dialPt(r, fromDeg);
    const [x2, y2] = dialPt(r, toDeg);
    const delta = toDeg - fromDeg;
    return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${Math.abs(delta) > 180 ? 1 : 0} ${delta >= 0 ? 1 : 0} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
  }

  (function buildDialTicks() {
    let out = '';
    for (let i = 0; i < 80; i++) {
      const [x1, y1] = dialPt(DIAL.tickInner, i * 4.5);
      const [x2, y2] = dialPt(DIAL.tickOuter, i * 4.5);
      out += `<line x1="${x1.toFixed(2)}" y1="${y1.toFixed(2)}" x2="${x2.toFixed(2)}" y2="${y2.toFixed(2)}"/>`;
    }
    ['dial-ticks', 'timer-dial-ticks'].forEach((id) => {
      const layer = document.getElementById(id);
      if (layer) layer.innerHTML = out;
    });
  })();

  function renderDial() {
    const coral = document.getElementById('dial-coral-arc');
    const pale = document.getElementById('dial-pale-arc');
    const needle = document.getElementById('dial-needle');
    if (!coral || !pale || !needle) return;
    const runningMins = timerRunning ? Math.max(0, (timerTotalMs - timerRemainingMs) / 60000) : 0;
    const frac = dialGoalMins > 0 ? Math.max(0, Math.min(1, (dialBaseMins + runningMins) / dialGoalMins)) : 0;
    const elapsedDeg = frac * DIAL_SWEEP;
    const leftDeg = DIAL_SWEEP - elapsedDeg;

    coral.style.display = elapsedDeg < 1 ? 'none' : '';
    if (elapsedDeg >= 1) coral.setAttribute('d', dialArc(DIAL.coralR, -elapsedDeg, 0));
    pale.style.display = leftDeg < 1 ? 'none' : '';
    if (leftDeg >= 1) pale.setAttribute('d', dialArc(DIAL.paleR, 0, leftDeg));

    const [nx, ny] = dialPt(DIAL.needleR, -elapsedDeg);
    needle.setAttribute('x2', nx.toFixed(2));
    needle.setAttribute('y2', ny.toFixed(2));
  }

  function updateRealClock() {
    const now = new Date();
    const h = now.getHours(), m = now.getMinutes(), s = now.getSeconds();
    const pad = (n) => String(n).padStart(2, '0');
    document.querySelectorAll('#view-dashboard .live-clock').forEach((el) => (el.textContent = `${pad(h)}:${pad(m)}:${pad(s)}`));
    const secA = ((s * 6 - 90) * Math.PI) / 180;
    document.querySelectorAll('.clock-sec-hand').forEach((el) => {
      el.setAttribute('x2', (110 + 62 * Math.cos(secA)).toFixed(1));
      el.setAttribute('y2', (110 + 62 * Math.sin(secA)).toFixed(1));
    });
    const dialMin = document.getElementById('dial-min-hand');
    const dialSec = document.getElementById('dial-sec-hand');
    if (dialMin) {
      const [mx, my] = dialPt(DIAL.handR, (m + s / 60) * 6);
      dialMin.setAttribute('x2', mx.toFixed(2));
      dialMin.setAttribute('y2', my.toFixed(2));
    }
    if (dialSec) {
      const [sx, sy] = dialPt(DIAL.handR, s * 6);
      dialSec.setAttribute('x2', sx.toFixed(2));
      dialSec.setAttribute('y2', sy.toFixed(2));
    }
  }
  setInterval(updateRealClock, 1000);
  updateRealClock();

  const TIMER_CIRC = 2 * Math.PI * 32.2;
  let timerTotalMs = 25 * 60 * 1000;
  let timerRemainingMs = timerTotalMs;
  let timerEndTime = null;
  let timerInterval = null;
  let timerRunning = false;

  function updateTimerUI() {
    const totalSecs = Math.ceil(timerRemainingMs / 1000);
    const mm = String(Math.floor(totalSecs / 60)).padStart(2, '0');
    const ss = String(totalSecs % 60).padStart(2, '0');
    document.getElementById('timer-readout').textContent = `${mm}:${ss}`;
    const frac = timerTotalMs > 0 ? timerRemainingMs / timerTotalMs : 0;
    // Arc grows with elapsed time: empty at the start, full circle at zero.
    document.getElementById('timer-arc').setAttribute('stroke-dashoffset', (TIMER_CIRC * frac).toFixed(2));
    const handAngle = ((1 - frac) * 360 - 90) * (Math.PI / 180);
    const hand = document.getElementById('timer-sec-hand');
    hand.setAttribute('x2', (72 + 44 * Math.cos(handAngle)).toFixed(1));
    hand.setAttribute('y2', (72 + 44 * Math.sin(handAngle)).toFixed(1));
    renderDial();
  }

  function handOffTimer(mins) {
    resetSessionForm();
    document.getElementById('f-date').value = getTodayStr();
    document.getElementById('f-subject').value = document.getElementById('t-subject').value.trim().slice(0, 40);
    document.getElementById('f-topic').value = document.getElementById('t-topic').value.trim().slice(0, 80);
    document.getElementById('f-minutes').value = String(Math.max(1, Math.min(1440, mins)));
    document.getElementById('form-status-msg').textContent = 'Focus sprint finished! Rate confidence & save.';
    navigateTo('add');
  }

  function tickTimer() {
    if (!timerRunning || timerEndTime === null) return;
    timerRemainingMs = Math.max(0, timerEndTime - Date.now());
    updateTimerUI();
    if (timerRemainingMs <= 0) {
      clearInterval(timerInterval);
      timerRunning = false;
      timerEndTime = null;
      document.getElementById('timer-state-pill').textContent = 'DONE';
      document.getElementById('timer-start-btn').hidden = false;
      document.getElementById('timer-pause-btn').hidden = true;
      document.getElementById('timer-finish-btn').hidden = true;
      const mins = Math.max(1, Math.round(timerTotalMs / 60000));
      timerRemainingMs = timerTotalMs;
      updateTimerUI();
      handOffTimer(mins);
    }
  }

  document.addEventListener('visibilitychange', () => { if (!document.hidden && timerRunning) tickTimer(); });

  function setTimerMinutes(m) {
    if (timerRunning) return;
    const cl = Math.max(1, Math.min(180, Math.round(m)));
    timerTotalMs = cl * 60 * 1000;
    timerRemainingMs = timerTotalMs;
    document.getElementById('t-custom-mins').value = String(cl);
    document.querySelectorAll('.preset-btn').forEach((b) => b.classList.toggle('active', Number(b.dataset.mins) === cl));
    document.getElementById('timer-state-pill').textContent = 'READY';
    updateTimerUI();
  }

  document.querySelectorAll('.preset-btn').forEach((b) => b.addEventListener('click', () => setTimerMinutes(Number(b.dataset.mins))));
  document.getElementById('t-apply-mins').addEventListener('click', () => {
    const v = Number(document.getElementById('t-custom-mins').value);
    if (Number.isFinite(v) && v >= 1) setTimerMinutes(v);
  });

  document.getElementById('timer-start-btn').addEventListener('click', () => {
    if (timerRunning) return;
    timerRunning = true;
    timerEndTime = Date.now() + timerRemainingMs;
    document.getElementById('timer-state-pill').textContent = 'RUNNING';
    document.getElementById('timer-start-btn').hidden = true;
    document.getElementById('timer-pause-btn').hidden = false;
    document.getElementById('timer-finish-btn').hidden = false;
    clearInterval(timerInterval);
    timerInterval = setInterval(tickTimer, 250);
  });

  document.getElementById('timer-pause-btn').addEventListener('click', () => {
    if (!timerRunning) return;
    tickTimer();
    timerRunning = false;
    timerEndTime = null;
    clearInterval(timerInterval);
    document.getElementById('timer-state-pill').textContent = 'PAUSED';
    document.getElementById('timer-start-btn').textContent = 'Resume';
    document.getElementById('timer-start-btn').hidden = false;
    document.getElementById('timer-pause-btn').hidden = true;
  });

  document.getElementById('timer-reset-btn').addEventListener('click', () => {
    timerRunning = false;
    timerEndTime = null;
    clearInterval(timerInterval);
    timerRemainingMs = timerTotalMs;
    document.getElementById('timer-state-pill').textContent = 'READY';
    document.getElementById('timer-start-btn').textContent = 'Start Sprint';
    document.getElementById('timer-start-btn').hidden = false;
    document.getElementById('timer-pause-btn').hidden = true;
    document.getElementById('timer-finish-btn').hidden = true;
    updateTimerUI();
  });

  document.getElementById('timer-finish-btn').addEventListener('click', () => {
    if (timerRunning) tickTimer();
    const mins = Math.max(1, Math.round((timerTotalMs - timerRemainingMs) / 60000));
    document.getElementById('timer-reset-btn').click();
    handOffTimer(mins);
  });

  // =========================================================
  // 10. RULE-BASED STUDY ASSISTANT
  // =========================================================
  const assistantFeed = document.getElementById('assistant-feed');
  const assistantInput = document.getElementById('assistant-input');

  function answerQuestion(rawQ) {
    const q = rawQ.trim().toLowerCase();
    const data = computeAnalytics();
    if (!q) return 'Ask about your weekly hours, weakest subject, streak, today, or exam countdown.';
    if (q.includes('exam') || q.includes('countdown') || q.includes('days left')) {
      if (data.examDaysLeft === null) return 'No exam date set. Open Settings to add your exam name and date.';
      const lbl = settings.examName || 'your exam';
      if (data.examDaysLeft > 0) return `${data.examDaysLeft} day(s) until ${lbl} (${settings.examDate}).`;
      if (data.examDaysLeft === 0) return `${lbl} is today (${settings.examDate}).`;
      return `${lbl} was ${Math.abs(data.examDaysLeft)} day(s) ago.`;
    }
    if (sessions.length === 0) return `You have 0 saved sessions (0m total) against your ${settings.weeklyGoalHours}h weekly goal. Log your first session to begin.`;

    const subj = data.subjectList.find((s) => q.includes(s.key));
    if (subj) {
      return `${subj.name}: ${subj.count} session(s), ${formatDuration(subj.totalMinutes)} total (${formatDuration(subj.weekMinutes)} this week), avg confidence ${subj.avgConfidence.toFixed(1)}/5, last studied ${subj.daysSince === 0 ? 'today' : `${subj.daysSince}d ago`}.`;
    }
    if (q.includes('weak') || q.includes('lowest') || q.includes('conf')) {
      const w = data.weakestSubject;
      return `Weakest subject by confidence: ${w.name} at ${w.avgConfidence.toFixed(1)}/5 across ${w.count} session(s) (${formatDuration(w.totalMinutes)} total).`;
    }
    if (q.includes('week') || q.includes('goal') || q.includes('hour')) {
      return `Last 7 days: ${formatDuration(data.weekMinutes)} across ${data.weekCount} session(s) (${data.goalPct}% of your ${settings.weeklyGoalHours}h goal).`;
    }
    if (q.includes('today')) return `Today: ${formatDuration(data.todayMinutes)} across ${data.todayCount} session(s).`;
    if (q.includes('streak')) return `Current study streak: ${data.streak} consecutive day(s).`;
    if (q.includes('revise') || q.includes('next')) return data.alerts[0] ? data.alerts[0].text : 'Keep up your study streak!';
    return `Saved data: ${sessions.length} session(s), ${formatDuration(data.totalMinutes)} total, ${data.streak}d streak, weakest subject ${data.weakestSubject.name} (${data.weakestSubject.avgConfidence.toFixed(1)}/5).`;
  }

  function pushMsg(text, isUser) {
    const row = document.createElement('div');
    row.className = `ai-msg-row ${isUser ? 'user' : ''}`;
    row.innerHTML = isUser
      ? `<div class="ai-bubble">${esc(text)}</div>`
      : `<div class="avatar-slot"><img src="" alt="Assistant" class="asset-img" /><span class="img-fallback-txt">SS</span></div><div class="ai-bubble">${esc(text)}</div>`;
    assistantFeed.appendChild(row);
    assistantFeed.scrollTop = assistantFeed.scrollHeight;
    return row;
  }

  // =========================================================
  // 10b. CHAT REVEAL: bubble pops in, typing indicator, answer expands
  // =========================================================
  function bubbleIn(row) {
    if (!window.gsap || reducedMotion()) return;
    const bubble = row.querySelector('.ai-bubble');
    gsap.from(row, { opacity: 0, y: 10, scale: 0.94, duration: 0.3, ease: 'power2.out', clearProps: 'transform' });
    if (bubble) {
      gsap.from(bubble, {
        height: 0,
        paddingTop: 0,
        paddingBottom: 0,
        opacity: 0,
        duration: 0.34,
        delay: 0.06,
        ease: 'power2.out',
        onComplete: () => { bubble.style.height = ''; bubble.style.paddingTop = ''; bubble.style.paddingBottom = ''; }
      });
    }
  }

  function typingRow() {
    const row = document.createElement('div');
    row.className = 'ai-msg-row ai-typing-row';
    row.innerHTML = '<div class="avatar-slot"><img src="" alt="Assistant" class="asset-img" /><span class="img-fallback-txt">SS</span></div>'
      + '<div class="ai-bubble ai-typing"><span></span><span></span><span></span></div>';
    assistantFeed.appendChild(row);
    assistantFeed.scrollTop = assistantFeed.scrollHeight;
    return row;
  }

  function askAssistant(q) {
    if (!q.trim()) return;
    bubbleIn(pushMsg(q, true));
    const answer = answerQuestion(q);
    if (!window.gsap || reducedMotion()) {
      bubbleIn(pushMsg(answer, false));
      return;
    }
    const typing = typingRow();
    setTimeout(() => {
      typing.remove();
      bubbleIn(pushMsg(answer, false));
    }, 460);
  }
  document.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => askAssistant(b.dataset.ask)));
  document.getElementById('assistant-form').addEventListener('submit', (e) => { e.preventDefault(); askAssistant(assistantInput.value); assistantInput.value = ''; });
  document.getElementById('assistant-clear-btn').addEventListener('click', () => { assistantFeed.innerHTML = assistantFeed.firstElementChild.outerHTML; });

  // =========================================================
  // 11. BACKUP EXPORT, IMPORT & SAMPLE DATA CONTROLS
  // =========================================================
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
        reportEl.textContent = `Imported ${valid.length} valid session(s).${skipped.length ? ` Skipped ${skipped.length}: ${skipped.slice(0, 4).join('; ')}` : ' All rows valid.'}`;
      } catch {
        reportEl.textContent = 'Could not parse JSON file.';
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  // =========================================================
  // 11b. SCROLL TEXT: paragraph grey pills se asli shabdon mein khulta hai
  // =========================================================
  const scrollTextItems = [];

  function initScrollText() {
    const nodes = document.querySelectorAll('p, .ai-bubble');
    nodes.forEach((el) => {
      if (el.dataset.stReady) return;
      if (el.closest('#view-notes')) return;
      if (el.children.length) return;
      const text = el.textContent.trim();
      if (!text || text.split(/\s+/).length < 6) return;
      el.dataset.stReady = '1';
      el.innerHTML = text.split(/\s+/)
        .map((w) => `<span class="st-word">${esc(w)}</span>`)
        .join(' ');
      scrollTextItems.push({ el, words: [...el.querySelectorAll('.st-word')] });
    });
  }

  let stTicking = false;
  function updateScrollText() {
    stTicking = false;
    const vh = window.innerHeight;
    scrollTextItems.forEach(({ el, words }) => {
      const r = el.getBoundingClientRect();
      const start = vh * 0.92;
      const end = vh * 0.42;
      let p = (start - r.top) / (start - end);
      p = Math.max(0, Math.min(1, p));
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('st-on', i < n));
    });
  }
  function queueScrollText() {
    if (stTicking) return;
    stTicking = true;
    requestAnimationFrame(updateScrollText);
  }

  initScrollText();
  updateScrollText();
  window.addEventListener('scroll', queueScrollText, { passive: true });
  window.addEventListener('resize', queueScrollText);

  // =========================================================
  // 12. RECALL CHECK: real questions, one right answer each.
  //     Written from the CBSE Class 12 syllabus for these two
  //     topics; every numeric answer below was worked out, not
  //     recalled. Topics without a bank fall back to a self rating.
  // =========================================================
  const QUIZ_BANK = {
    'Algebra & Quadratics': [
      {
        q: 'The roots of x^2 - 5x + 6 = 0 are',
        o: ['2 and 3', '-2 and -3', '1 and 6', '-1 and -6'],
        a: 0,
        why: 'Factorise: two numbers that multiply to 6 and add to 5 are 2 and 3, so (x - 2)(x - 3) = 0, giving x = 2 or x = 3.'
      },
      {
        q: 'If a and b are the roots of 2x^2 - 7x + 3 = 0, then a + b equals',
        o: ['7/2', '-7/2', '3/2', '7/3'],
        a: 0,
        why: 'For ax^2 + bx + c = 0 the sum of roots is -b/a. Here a = 2, b = -7, so a + b = -(-7)/2 = 7/2.'
      },
      {
        q: 'The equation x^2 + kx + 9 = 0 has equal roots. The value of k is',
        o: ['+/-6', '+/-3', '+/-9', '+/-12'],
        a: 0,
        why: 'Equal roots means the discriminant is zero: k^2 - 4(1)(9) = 0, so k^2 = 36 and k = +/-6.'
      },
      {
        q: 'The nature of the roots of 3x^2 - 4x + 5 = 0 is',
        o: ['Two distinct real roots', 'Two equal real roots', 'No real roots', 'Exactly one real root'],
        a: 2,
        why: 'Discriminant = b^2 - 4ac = (-4)^2 - 4(3)(5) = 16 - 60 = -44. A negative discriminant means no real roots.'
      },
      {
        q: 'One root of x^2 - 6x + c = 0 is twice the other. Then c equals',
        o: ['8', '4', '12', '16'],
        a: 0,
        why: 'Let the roots be r and 2r. Sum = 3r = 6, so r = 2 and the roots are 2 and 4. Product = c = 2 x 4 = 8.'
      }
    ],
    'Optics & Lenses': [
      {
        q: 'An object is 30 cm in front of a concave mirror of focal length 15 cm. The image is formed',
        o: ['30 cm in front of the mirror, same size and inverted',
            '15 cm in front of the mirror, magnified and inverted',
            '30 cm behind the mirror, virtual and erect',
            '60 cm in front of the mirror, magnified and inverted'],
        a: 0,
        why: 'Mirror formula 1/v + 1/u = 1/f with u = -30 cm and f = -15 cm gives 1/v = 1/(-15) - 1/(-30) = -1/30, so v = -30 cm: the image is 30 cm in front of the mirror. Magnification m = -v/u = -(-30)/(-30) = -1, so it is the same size and inverted.'
      },
      {
        q: 'A convex lens of focal length 20 cm forms a real image at 60 cm. The object distance is',
        o: ['30 cm', '20 cm', '15 cm', '40 cm'],
        a: 0,
        why: '1/v - 1/u = 1/f with v = +60 cm and f = +20 cm gives 1/u = 1/60 - 1/20 = -2/60 = -1/30, so u = -30 cm: the object is 30 cm in front of the lens.'
      },
      {
        q: 'The power of a concave lens of focal length 25 cm is',
        o: ['-4 D', '+4 D', '-0.25 D', '+0.25 D'],
        a: 0,
        why: 'P = 1/f in metres. f = -25 cm = -0.25 m, so P = 1/(-0.25) = -4 D. A concave (diverging) lens always has negative power.'
      },
      {
        q: 'The critical angle for a glass-air interface with refractive index 1.5 is about',
        o: ['41.8 degrees', '48.6 degrees', '30.0 degrees', '60.0 degrees'],
        a: 0,
        why: 'sin C = 1/n = 1/1.5 = 0.667, so C = sin^-1(0.667) which is about 41.8 degrees.'
      },
      {
        q: 'An object is 5 cm from a convex lens of focal length 10 cm. The image is',
        o: ['10 cm on the same side as the object, virtual and erect, twice the size',
            '10 cm on the other side, real and inverted, twice the size',
            '20 cm on the same side, virtual and erect, four times the size',
            '30 cm on the other side, real and inverted, six times the size'],
        a: 0,
        why: '1/v - 1/u = 1/f with u = -5 cm and f = +10 cm gives 1/v = 1/10 + 1/(-5) = -1/10, so v = -10 cm: the image is 10 cm on the same side, virtual. m = v/u = -10/-5 = +2, so it is erect and twice the size.'
      }
    ]
  };

  // Fixed-seed shuffle: the right answer must not sit in the same slot every
  // time, but the order has to be identical on every reload.
  function seedFrom(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededRandom(seed) {
    let a = seed;
    return function next() {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleBank(bank) {
    Object.keys(bank).forEach((topic) => {
      bank[topic] = bank[topic].map((item, qi) => {
        const rnd = seededRandom(seedFrom(`${topic}#${qi}`));
        const order = item.o.map((_, i) => i);
        for (let i = order.length - 1; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1));
          const tmp = order[i];
          order[i] = order[j];
          order[j] = tmp;
        }
        return { ...item, o: order.map((i) => item.o[i]), a: order.indexOf(item.a) };
      });
    });
  }

  shuffleBank(QUIZ_BANK);

  let quiz = null;

  // =========================================================
  // 13. NOTES & RECALL
  //     Everything on this screen comes from the saved sessions:
  //     the topic list, the minutes, the confidence. The only
  //     thing the user adds is their own note and their own
  //     recall rating (which writes confidence, it is not a quiz).
  // =========================================================
  function topicRows() {
    const today = getTodayStr();
    const map = new Map();

    sessions.forEach((s) => {
      const topic = (s.topic || '').trim();
      if (!topic) return;
      const row = map.get(topic) || { topic, subject: s.subject, minutes: 0, count: 0, confSum: 0, lastDate: s.date };
      row.subject = s.subject;
      row.minutes += s.minutes;
      row.count++;
      row.confSum += s.confidence;
      if (s.date > row.lastDate) row.lastDate = s.date;
      map.set(topic, row);
    });

    return [...map.values()].map((row) => {
      const rated = recallStore[row.topic];
      const conf = rated && Number.isFinite(rated.value) ? rated.value : row.confSum / row.count;
      const note = noteStore[row.topic];
      return {
        ...row,
        conf,
        daysSince: diffDays(row.lastDate, today),
        hasNote: !!(note && note.body && note.body.trim())
      };
    }).sort((a, b) => (a.lastDate < b.lastDate ? 1 : a.lastDate > b.lastDate ? -1 : b.minutes - a.minutes));
  }

  function confDot(conf) {
    const band = Math.min(5, Math.max(1, Math.round(conf)));
    return `c${band}`;
  }

  function renderNotes() {
    const listEl = document.getElementById('notes-list');
    if (!listEl) return;

    const rows = topicRows();
    document.getElementById('notes-count').textContent = `${rows.length} topic${rows.length === 1 ? '' : 's'}`;

    if (rows.length === 0) {
      listEl.innerHTML = '';
      renderNoteDetail(null);
      return;
    }

    if (!activeNoteTopic || !rows.some((r) => r.topic === activeNoteTopic)) {
      activeNoteTopic = rows[0].topic;
    }

    listEl.innerHTML = rows.map((r) => `
      <button type="button" class="note-row${r.topic === activeNoteTopic ? ' is-active' : ''}" data-topic="${esc(r.topic)}">
        <span class="note-conf-dot ${confDot(r.conf)}"></span>
        <span class="note-row-main">
          <strong>${esc(r.topic)}</strong>
          <small>${esc(r.subject)} • ${r.minutes}m • ${r.daysSince === 0 ? 'studied today' : `${r.daysSince}d ago`}${r.hasNote ? ' • note' : ''}</small>
        </span>
        <span class="note-row-conf">${r.conf.toFixed(1)}</span>
      </button>
    `).join('');

    renderNoteDetail(rows.find((r) => r.topic === activeNoteTopic));
  }

  function renderNoteDetail(row) {
    const body = document.getElementById('note-detail-body');
    const empty = document.getElementById('note-empty');
    if (!body || !empty) return;

    if (!row) {
      body.hidden = true;
      empty.hidden = false;
      return;
    }
    body.hidden = false;
    empty.hidden = true;

    document.getElementById('note-subject').textContent = String(row.subject).toUpperCase();
    document.getElementById('note-minutes').textContent = `${row.minutes}m logged`;
    document.getElementById('note-title').textContent = String(row.topic).toUpperCase();

    const ta = document.getElementById('note-body');
    if (document.activeElement !== ta) {
      const saved = noteStore[row.topic];
      ta.value = saved && typeof saved.body === 'string' ? saved.body : '';
    }
    updateNoteHint(row.topic);

    if (quiz && quiz.topic !== row.topic) quiz = null;
    renderRecallBody(row);
  }

  // Answer reveal: the answer and its working fall into place in a small
  // stack, the way the reference video's cards settle (pinned, layered,
  // each layer arriving a beat after the one above it).
  function playAnswerReveal() {
    if (!window.gsap || reducedMotion()) return;
    const body = document.getElementById('recall-body');
    if (!body) return;
    const card = body.querySelector('.quiz-card');
    const answer = body.querySelector('.quiz-answer-card');
    const next = body.querySelector('.quiz-next');
    if (!answer) return;

    // The question card settles back into the stack, then the answer card
    // drops in on top of it and lands with a shadow.
    if (card) {
      gsap.fromTo(card, { y: 0, scale: 1 }, {
        y: -4, scale: 0.975, duration: 0.34, ease: 'power2.out', transformOrigin: '50% 0%'
      });
    }
    gsap.fromTo(answer,
      { y: -46, scale: 1.04, opacity: 0, rotate: -0.6 },
      { y: 0, scale: 1, opacity: 1, rotate: 0, duration: 0.46, delay: 0.1, ease: 'power3.out', transformOrigin: '50% 0%' }
    );
    if (next) {
      gsap.from(next, { y: 14, opacity: 0, duration: 0.3, delay: 0.34, ease: 'power2.out', clearProps: 'transform' });
    }
  }

  function quizConfidence(score, total) {
    return 1 + (score / total) * 4;
  }

  function renderRecallBody(row) {
    const body = document.getElementById('recall-body');
    const lastEl = document.getElementById('recall-last');
    if (!body || !row) return;

    const topic = row.topic;
    const bank = QUIZ_BANK[topic] || [];
    const rated = recallStore[topic];

    if (lastEl) {
      lastEl.textContent = rated && rated.score != null
        ? `last scored ${rated.score}/${rated.total} • ${rated.value.toFixed(1)} / 5`
        : rated && Number.isFinite(rated.value)
          ? `last rated ${rated.value.toFixed(1)} / 5`
          : 'not attempted';
    }

    if (bank.length === 0) {
      body.innerHTML = `
        <p class="quiz-none">Questions for this topic are not written yet. Rate yourself for now.</p>
        <div class="recall-btns">
          ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="recall-btn${rated && Number(rated.value) === n ? ' is-on' : ''}" data-recall="${n}">${n}</button>`).join('')}
        </div>`;
      return;
    }

    if (quiz && quiz.topic === topic && quiz.done) {
      body.innerHTML = `
        <div class="quiz-summary">
          <strong>${quiz.score} / ${bank.length} correct</strong>
          <span>Confidence set to ${quizConfidence(quiz.score, bank.length).toFixed(1)} / 5</span>
          <div class="quiz-actions">
            <button type="button" class="pill-cta dark" data-quiz-start>Try again</button>
            <button type="button" class="pill-cta ghost" data-quiz-close>Done</button>
          </div>
        </div>`;
      return;
    }

    if (quiz && quiz.topic === topic) {
      const item = bank[quiz.idx];
      const letters = ['A', 'B', 'C', 'D'];
      body.innerHTML = `
        <div class="quiz-card${quiz.revealed ? ' is-set' : ''}">
          <div class="quiz-head">
            <span class="quiz-count">Question ${quiz.idx + 1} of ${bank.length}</span>
            <span class="quiz-score">${quiz.score} correct</span>
          </div>
          <p class="quiz-q">${esc(item.q)}</p>
          <div class="quiz-opts">
            ${item.o.map((opt, i) => {
              let cls = 'quiz-opt';
              if (quiz.revealed) {
                if (i === item.a) cls += ' is-right';
                else if (i === quiz.picked) cls += ' is-wrong';
              }
              return `<button type="button" class="${cls}" data-quiz-opt="${i}"${quiz.revealed ? ' disabled' : ''}>
                <span class="quiz-key">${letters[i]}</span><span>${esc(opt)}</span></button>`;
            }).join('')}
          </div>
        </div>
        ${quiz.revealed ? `
          <div class="quiz-answer-card">
            <span class="quiz-answer-tag">${quiz.picked === item.a ? 'Correct' : `Correct answer: ${letters[item.a]}`}</span>
            <p>${esc(item.why)}</p>
          </div>
          <button type="button" class="pill-cta dark quiz-next" data-quiz-next>${quiz.idx + 1 === bank.length ? 'See score' : 'Next question'}</button>` : ''}
      `;
      return;
    }

    body.innerHTML = `
      <div class="quiz-start-row">
        <button type="button" class="pill-cta dark" data-quiz-start>Start recall check</button>
        <span class="quiz-start-meta">${bank.length} questions</span>
      </div>`;
  }

  function updateNoteHint(topic) {
    const hint = document.getElementById('note-save-hint');
    if (!hint || !topic) return;
    const saved = noteStore[topic];
    const ta = document.getElementById('note-body');
    const dirty = (saved ? saved.body || '' : '') !== ta.value;
    hint.textContent = dirty ? 'Unsaved changes' : 'Saved on this device';
    hint.classList.toggle('is-dirty', dirty);
  }

  function saveActiveNote() {
    if (!activeNoteTopic) return;
    const ta = document.getElementById('note-body');
    const text = ta.value;
    if (text.trim()) {
      noteStore[activeNoteTopic] = { body: text, updatedAt: new Date().toISOString() };
    } else {
      delete noteStore[activeNoteTopic];
    }
    writeStores();
    updateNoteHint(activeNoteTopic);
    renderNotes();
  }

  const notesView = document.getElementById('view-notes');
  if (notesView) {
    notesView.addEventListener('click', (e) => {
      const rowBtn = e.target.closest('.note-row');
      if (rowBtn) {
        activeNoteTopic = rowBtn.dataset.topic;
        renderNotes();
        return;
      }

      if (e.target.closest('[data-quiz-start]') && activeNoteTopic) {
        const bank = QUIZ_BANK[activeNoteTopic] || [];
        if (bank.length) {
          quiz = { topic: activeNoteTopic, idx: 0, score: 0, picked: null, revealed: false, done: false };
          renderNotes();
        }
        return;
      }

      const optBtn = e.target.closest('[data-quiz-opt]');
      if (optBtn && quiz && !quiz.revealed) {
        const picked = Number(optBtn.dataset.quizOpt);
        const item = (QUIZ_BANK[quiz.topic] || [])[quiz.idx];
        if (!item) return;
        quiz.picked = picked;
        quiz.revealed = true;
        if (picked === item.a) quiz.score++;
        renderNotes();
        playAnswerReveal();
        return;
      }

      if (e.target.closest('[data-quiz-next]') && quiz) {
        const bank = QUIZ_BANK[quiz.topic] || [];
        if (quiz.idx + 1 < bank.length) {
          quiz.idx++;
          quiz.picked = null;
          quiz.revealed = false;
          renderNotes();
        } else {
          quiz.done = true;
          recallStore[quiz.topic] = {
            value: quizConfidence(quiz.score, bank.length),
            at: new Date().toISOString(),
            score: quiz.score,
            total: bank.length
          };
          writeStores();
          renderAll(true);
        }
        return;
      }

      if (e.target.closest('[data-quiz-close]')) {
        quiz = null;
        renderNotes();
        return;
      }

      const recallBtn = e.target.closest('.recall-btn');
      if (recallBtn && activeNoteTopic) {
        const value = Number(recallBtn.dataset.recall);
        if (Number.isFinite(value)) {
          recallStore[activeNoteTopic] = { value, at: new Date().toISOString() };
          writeStores();
          renderAll(true);
        }
        return;
      }

      if (e.target.closest('#note-save-btn')) saveActiveNote();
    });

    const noteBodyEl = document.getElementById('note-body');
    if (noteBodyEl) noteBodyEl.addEventListener('input', () => updateNoteHint(activeNoteTopic));
  }

  // =========================================================
  // 13. SUBJECT DETAIL + PAINT-AWAY REVEAL
  //     Clicking a subject wipes the surface off and the detail
  //     underneath is what the wipe uncovers. Every row on it
  //     comes from the saved sessions.
  // =========================================================
  function subjectSessions(name) {
    const key = String(name).toLowerCase();
    return sessions.filter((s) => String(s.subject).toLowerCase() === key);
  }

  function openSubjectDetail(name) {
    const panel = document.getElementById('subject-detail');
    if (!panel || !name) return;

    const rows = subjectSessions(name);
    if (rows.length === 0) return;

    const totalMinutes = rows.reduce((sum, s) => sum + s.minutes, 0);
    const confOf = (s) => (s.topic && recallStore[s.topic] && Number.isFinite(recallStore[s.topic].value)
      ? recallStore[s.topic].value
      : s.confidence);
    const avgConf = rows.reduce((sum, s) => sum + confOf(s), 0) / rows.length;
    const today = getTodayStr();
    const lastDate = rows.reduce((max, s) => (s.date > max ? s.date : max), rows[0].date);
    const daysSince = diffDays(lastDate, today);

    document.getElementById('subj-detail-name').textContent = String(name).toUpperCase();
    document.getElementById('subj-detail-conf').textContent = `Conf ${avgConf.toFixed(1)}/5`;

    document.getElementById('subj-detail-stats').innerHTML = `
      <div class="subj-detail-stat"><strong>${formatDuration(totalMinutes)}</strong><span>Total logged</span></div>
      <div class="subj-detail-stat"><strong>${rows.length}</strong><span>Session${rows.length === 1 ? '' : 's'}</span></div>
      <div class="subj-detail-stat"><strong>${daysSince === 0 ? 'Today' : `${daysSince}d`}</strong><span>Last studied</span></div>
    `;

    // topics inside this subject
    const topicMap = new Map();
    rows.forEach((s) => {
      const topic = (s.topic || '').trim();
      if (!topic) return;
      const row = topicMap.get(topic) || { topic, minutes: 0, count: 0, confSum: 0 };
      row.minutes += s.minutes;
      row.count++;
      row.confSum += confOf(s);
      topicMap.set(topic, row);
    });
    const topics = [...topicMap.values()].sort((a, b) => b.minutes - a.minutes);
    document.getElementById('subj-detail-topics').innerHTML = topics.length === 0
      ? '<p class="subj-detail-empty">No topics logged under this subject yet.</p>'
      : topics.map((t) => {
        const note = noteStore[t.topic];
        const hasNote = !!(note && note.body && note.body.trim());
        return `
          <div class="subj-detail-row">
            <div><strong>${esc(t.topic)}</strong><small>${t.minutes}m • ${t.count} session${t.count === 1 ? '' : 's'}${hasNote ? ' • note' : ''}</small></div>
            <span class="sd-conf">${(t.confSum / t.count).toFixed(1)}</span>
          </div>`;
      }).join('');

    // recent sessions
    const recent = [...rows].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)).slice(0, 4);
    document.getElementById('subj-detail-recent').innerHTML = recent.map((s) => `
      <div class="subj-detail-row">
        <div><strong>${esc(s.topic || s.subject)}</strong><small>${s.date} • ${formatDuration(s.minutes)}</small></div>
        <span class="sd-conf">${confOf(s).toFixed(1)}</span>
      </div>`).join('');

    panel.hidden = false;
    panel.scrollTop = 0;
    playPaintAway(panel);
    refreshIcons();
  }

  function closeSubjectDetail() {
    const panel = document.getElementById('subject-detail');
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    const cover = document.getElementById('subj-paint');
    if (cover) {
      cover.hidden = true;
      cover.style.clipPath = '';
      cover.style.filter = '';
    }
    if (window.gsap) gsap.killTweensOf(paintState);
  }

  // The wipe: a lobed boundary sweeping off to the left. clip-path only,
  // a short blur on the cover so the edge reads as wet paint, nothing
  // on the content underneath.
  const paintState = { p: 1 };

  function paintPolygon(el, p) {
    const w = el.clientWidth || 1;
    const h = el.clientHeight || 1;
    const pad = 60;
    const edge = -pad + p * (w + pad * 2);
    const steps = 16;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const y = (h * i) / steps;
      const wob = Math.sin(i * 1.55 + p * 6.2) * 30 + Math.sin(i * 0.72 - p * 3.4) * 16;
      pts.push(`${(edge + wob).toFixed(1)}px ${y.toFixed(1)}px`);
    }
    return `polygon(${pts.join(',')}, ${w + pad}px ${h + pad}px, ${w + pad}px ${-pad}px)`;
  }

  function playPaintAway(panel) {
    const cover = document.getElementById('subj-paint');
    if (!cover) return;
    cover.hidden = false;
    cover.style.filter = 'blur(6px)';
    cover.style.clipPath = paintPolygon(cover, 0);

    if (!window.gsap) {
      cover.hidden = true;
      cover.style.filter = '';
      return;
    }

    paintState.p = 0;
    gsap.killTweensOf(paintState);
    gsap.to(paintState, {
      p: 1,
      duration: 0.72,
      ease: 'power2.inOut',
      onUpdate: () => { cover.style.clipPath = paintPolygon(cover, paintState.p); },
      onComplete: () => {
        cover.hidden = true;
        cover.style.filter = '';
        cover.style.clipPath = '';
      }
    });
  }

  const subjBack = document.getElementById('subj-detail-back');
  if (subjBack) subjBack.addEventListener('click', closeSubjectDetail);

  // =========================================================
  // 14. BOOT + GSAP ENTRANCE
  // =========================================================
  resetSessionForm();
  updateTimerUI();
  renderAll(true);

  if (window.gsap) {
    gsap.from('#view-dashboard .card', {
      y: 18,
      opacity: 0,
      duration: 0.55,
      stagger: 0.06,
      ease: 'power3.out',
      clearProps: 'transform'
    });
  }
})();
