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

  // Boot loader: the percentage only moves when a real step finishes.
  const bootEl = document.getElementById('boot-loader');
  const bootFill = document.getElementById('boot-fill');
  const bootAt = performance.now();
  function bootStep(p) {
    // No invented percentage: the label just says what the app is doing.
    const sub = document.getElementById('boot-sub');
    if (!sub) return;
    if (p >= 92) sub.textContent = 'Almost there';
    else if (p >= 70) sub.textContent = 'Rendering your week';
    else if (p >= 45) sub.textContent = 'Loading your sessions';
  }
  function bootDone() {
    if (!bootEl) return;
    bootStep(100);
    // Hold it just long enough to read, then lift it away.
    const wait = Math.max(0, 620 - (performance.now() - bootAt));
    window.setTimeout(() => {
      bootEl.classList.add('is-gone');
      window.setTimeout(() => { bootEl.hidden = true; }, 430);
    }, wait);
  }
  bootStep(15);

  let sessions = loadInitialSessions();
  let settings = loadInitialSettings();
  bootStep(45);
  let selectedDayIdx = 5;
  let activeTier = 'weak';
  let pendingDeleteId = null;

  // Notes & recall: device-local, same place the sessions live.
  const NOTES_KEY = 'studysprint.notes';
  const RECALL_KEY = 'studysprint.recall';
  let noteStore = readStore(NOTES_KEY);
  let recallStore = readStore(RECALL_KEY);
  const SHORT_KEY = 'ss-short-notes-v1';
  let shortStore = readStore(SHORT_KEY);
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
      localStorage.setItem(SHORT_KEY, JSON.stringify(shortStore));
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
      goalMinutes, goalPct, goalRemainingMinutes, goalHit, examDaysLeft, examName: settings.examName || '', alerts, reviseList,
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
      : todayItems.map((s) => `<div class="tl-row"><span class="tl-time">${formatDuration(s.minutes)}</span><div class="tl-card"><strong>${esc(s.subject)}</strong>${s.topic ? ` — ${esc(s.topic)}` : ''} (Conf ${s.confidence}/5)<button type="button" class="tl-tick${s.focusDone ? ' is-done' : ''}" data-focus-tick="${esc(s.id)}" aria-pressed="${s.focusDone ? 'true' : 'false'}" title="Tick off for XP">${s.focusDone ? '\u2713 +10' : '+10'}</button></div></div>`).join('');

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

    renderFocusStats();
    renderHistory();
    requestAnimationFrame(updateHistoryCue);
    refreshIcons();
  }

  // =========================================================
  // 5a. PRIORITY TIERS: two interlocking folder columns
  // Geometry straight off the reference frames: tab strip 26, chamfer 30
  // across and 26 down, body 61, shape 87, row pitch 88. Left column bleeds
  // off the left edge, right column starts mid-screen and bleeds off the
  // right, every row has its own width and start so the columns cross
  // instead of lining up. Grey rows are showcase only: no label, no number,
  // nothing clickable, because any text on them would be invented content.
  // =========================================================
  // Two columns, rows stepping half a pitch at a time so the columns cross.
  // Widths and start offsets cycle through fixed patterns, so the layout is
  // identical on every reload and every row keeps its own width and offset.
  // Reference construction (measured off the video's demo frame at 1440x1080):
  // rows are anchored to the bottom, three per column, and they touch, so pitch
  // equals height. Each pair of rows shares one y: the left row's right edge is
  // exactly where the right row begins, which is what makes the two columns
  // interlock. No vertical offset anywhere.
  const FIELD_PATTERNS = {
    desktop: { rowH: 110, bleed: 10, pairs: 3,
               leftFrac: [0.50, 0.38, 0.50], rightOver: 64,
               tabFracL: [0.47, 0.57, 0.40], tabFracR: [0.40, 0.52, 0.44],
               tones: ['#D9D9D9', '#ABABAB'] },
    phone:   { rowH: 84,  bleed: 8, pairs: 3,
               leftFrac: [0.52, 0.40, 0.66], rightOver: 44,
               tabFracL: [0.52, 0.60, 0.46], tabFracR: [0.46, 0.56, 0.48],
               tones: ['#D9D9D9', '#ABABAB'] }
  };

  // The three real tiers are the only coloured rows, most urgent first: 01 is
  // NEEDS REVISION on the top left row, 02 MODERATE on the middle right row,
  // 03 STRONG on the bottom left row, so they count down the page. Everything else is a grey showcase row: no label, no number,
  // nothing clickable.
  const TIER_SLOTS = {
    '0L': { tier: 'weak',     label: 'NEEDS REVISION', num: '01', tone: '#F4604B' },
    '1R': { tier: 'moderate', label: 'MODERATE',       num: '02', tone: '#F7A93B' },
    '2L': { tier: 'strong',   label: 'STRONG',         num: '03', tone: '#FDE634' }
  };


  // =========================================================
  // SUBJECT ILLUSTRATIONS
  // One drawing per subject per tier: the bean mascot plus that subject's own
  // object, inline SVG so it stays sharp and needs no assets. Same family as
  // the app's other art: cream, ochre, coral and sage with a dark ink line, no
  // scenery, no people. The mascot's mood carries the tier, so the three read
  // differently at a glance. Unknown names fall back to the stack of books.
  // =========================================================
  const INK = '#141415';
  const CREAM = '#F7EFE2';
  const OCHRE = '#F2B24A';
  const CORAL = '#F4604B';
  const SAGE = '#C4D0C8';

  // The mascot: a cream bean with dot eyes, coral blush and stubby limbs. The
  // mood changes with the tier: cheerful for strong, calm for moderate, glum
  // with a sweat drop for the ones that need revision.
  function mascotArt(mood) {
    const body = `<path d="M24 12 c10 0 16 7.5 16 17 0 10.5 -6.5 18 -16 18 -9.5 0 -16 -7.5 -16 -18 0 -9.5 6 -17 16 -17 Z" fill="${CREAM}" stroke="${INK}" stroke-width="2.8" stroke-linejoin="round"/>`;
    const blush = `<ellipse cx="13.5" cy="37" rx="3.2" ry="2.2" fill="${CORAL}" opacity="0.55"/><ellipse cx="34.5" cy="37" rx="3.2" ry="2.2" fill="${CORAL}" opacity="0.55"/>`;
    const feet = `<path d="M17 46.5 v3.5 M31 46.5 v3.5" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
    if (mood === 'strong') {
      return `${body}
        <path d="M15.5 30 q4 -5 8 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M25 30 q4 -5 8 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M19.5 36.5 q4.5 6 9 0 Z" fill="${INK}" stroke="${INK}" stroke-width="1.6" stroke-linejoin="round"/>
        ${blush}${feet}
        <path d="M8.5 32 l-6 -8" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M39.5 32 l6 -8" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
        <circle cx="1.5" cy="22" r="2.8" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
        <circle cx="46.5" cy="22" r="2.8" fill="${CREAM}" stroke="${INK}" stroke-width="2"/>
        <path d="M43 8 l1.6 3.4 3.4 1.6 -3.4 1.6 -1.6 3.4 -1.6 -3.4 -3.4 -1.6 3.4 -1.6 Z" fill="${OCHRE}" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
    }
    if (mood === 'moderate') {
      return `${body}
        <circle cx="19" cy="31" r="2.7" fill="${INK}"/><circle cx="29" cy="31" r="2.7" fill="${INK}"/>
        <path d="M20 38 q4 3 8 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
        ${blush}${feet}
        <path d="M8.5 34 l-4.5 6" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
        <path d="M39.5 34 l4.5 6" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`;
    }
    return `${body}
      <circle cx="19.5" cy="32" r="2.6" fill="${INK}"/><circle cx="28.5" cy="32" r="2.6" fill="${INK}"/>
      <path d="M16 28.8 l6 -2.8" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M32 28.8 l-6 -2.8" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M20.5 41.5 q3.5 -3 7 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>
      ${blush}${feet}
      <path d="M8.5 34 l-3 8" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M39.5 34 l3 8" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M43 15 c4 4.5 4 8.5 0 10 -4 -1.5 -4 -5.5 0 -10 Z" fill="${SAGE}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>`;
  }

  // One object per subject, drawn in its own 64 box and placed beside the mascot.
  const SUBJECT_OBJECTS = {
    physics: `
      <g fill="none" stroke="${INK}" stroke-width="2.6">
        <ellipse cx="32" cy="32" rx="26" ry="10"/>
        <ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(60 32 32)"/>
        <ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(120 32 32)"/>
      </g>
      <circle cx="32" cy="32" r="6" fill="${CORAL}" stroke="${INK}" stroke-width="2.4"/>
      <circle cx="56" cy="21" r="3.4" fill="${OCHRE}" stroke="${INK}" stroke-width="2"/>`,
    chemistry: `
      <path d="M22 10 v30 a7 7 0 0 0 14 0 V10" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M22 32 v8 a7 7 0 0 0 14 0 v-8 Z" fill="${CORAL}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M20 10 h18" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="44" cy="18" r="3.2" fill="${SAGE}" stroke="${INK}" stroke-width="2"/>
      <circle cx="50" cy="30" r="2.4" fill="${OCHRE}" stroke="${INK}" stroke-width="2"/>`,
    maths: `
      <rect x="7" y="24" width="50" height="17" rx="3.5" fill="${OCHRE}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M16 24 v7 M25 24 v10 M34 24 v7 M43 24 v10 M50 24 v7" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="32" cy="12" r="3.6" fill="${CORAL}" stroke="${INK}" stroke-width="2.2"/>`,
    biology: `
      <path d="M52 12 C30 12 14 26 14 42 14 48 18 52 24 52 42 52 54 34 52 12 Z" fill="${SAGE}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M50 14 C40 26 30 38 18 50" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>
      <g stroke="${INK}" stroke-width="1.8" stroke-linecap="round" opacity="0.7">
        <path d="M43 22 l-9 2 M37 31 l-9 2 M31 40 l-8 2"/>
      </g>`,
    english: `
      <path d="M32 22 C25 16 16 15 9 17 v30 c7 -2 16 -1 23 4 Z" fill="#FFFFFF" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M32 22 C39 16 48 15 55 17 v30 c-7 -2 -16 -1 -23 4 Z" fill="${CREAM}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M32 22 v29" stroke="${INK}" stroke-width="2.2"/>
      <path d="M45 14 v17 l4.5 -4.5 4.5 4.5 V16" fill="${CORAL}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`,
    pe: `
      <circle cx="32" cy="32" r="23" fill="#FFFFFF" stroke="${INK}" stroke-width="2.8"/>
      <path d="M32 19 l11 8 -4.2 13 H25.2 L21 27 Z" fill="${OCHRE}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M32 19 v-9 M43 27 l8 -5 M38.8 40 l5 8 M25.2 40 l-5 8 M21 27 l-8 -5" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`,
    art: `
      <path d="M34 11 c13 0 22 7 22 18 0 7 -6 10 -12 10 -4 0 -5 2 -4 5 1 3 -2 6 -6 6 -12 0 -21 -9 -21 -21 0 -10 9 -18 21 -18 Z" fill="${CREAM}" stroke="${INK}" stroke-width="2.6" stroke-linejoin="round"/>
      <circle cx="23" cy="26" r="3.6" fill="${CORAL}" stroke="${INK}" stroke-width="2"/>
      <circle cx="35" cy="21" r="3.6" fill="${OCHRE}" stroke="${INK}" stroke-width="2"/>
      <circle cx="46" cy="29" r="3.6" fill="${SAGE}" stroke="${INK}" stroke-width="2"/>`,
    books: `
      <rect x="12" y="43" width="40" height="10" rx="2.5" fill="${SAGE}" stroke="${INK}" stroke-width="2.4"/>
      <rect x="16" y="32" width="36" height="10" rx="2.5" fill="${OCHRE}" stroke="${INK}" stroke-width="2.4"/>
      <rect x="20" y="21" width="32" height="10" rx="2.5" fill="${CORAL}" stroke="${INK}" stroke-width="2.4"/>`
  };

  // Subject name -> drawing. Science maps to biology so its data carries over,
  // history is deliberately absent: it stays in storage but leaves this screen.
  const SUBJECT_CANON = {
    physics: 'Physics',
    chemistry: 'Chemistry', chem: 'Chemistry',
    maths: 'Maths', math: 'Maths', mathematics: 'Maths',
    biology: 'Biology', science: 'Biology', lifescience: 'Biology',
    english: 'English', englishlanguage: 'English', englishliterature: 'English',
    physicaleducation: 'Physical Education', pe: 'Physical Education', sports: 'Physical Education', games: 'Physical Education',
    fineart: 'Fine Art', finearts: 'Fine Art', art: 'Fine Art', drawing: 'Fine Art', painting: 'Fine Art'
  };

  const SUBJECT_ART_KEY = {
    'Physics': 'physics', 'Chemistry': 'chemistry', 'Maths': 'maths',
    'Biology': 'biology', 'English': 'english',
    'Physical Education': 'pe', 'Fine Art': 'art'
  };

  function canonSubject(raw) {
    return SUBJECT_CANON[String(raw || '').toLowerCase().replace(/[^a-z]/g, '')] || null;
  }

  function subjectArt(name, tier) {
    const key = SUBJECT_ART_KEY[canonSubject(name)] || 'books';
    const mood = tier === 'strong' ? 'strong' : tier === 'moderate' ? 'moderate' : 'weak';
    return `<svg viewBox="0 0 96 64" aria-hidden="true">
      <g transform="translate(1 2) scale(1.02)">${mascotArt(mood)}</g>
      <g transform="translate(47 13) scale(0.72)">${SUBJECT_OBJECTS[key]}</g>
    </svg>`;
  }

  // The seven subjects the tier screen shows, in his order. Empty ones are real
  // subjects with no sessions yet: they come in with their drawings and no data.
  const TIER_SUBJECTS = ['Physics', 'Chemistry', 'Maths', 'Biology', 'English', 'Physical Education', 'Fine Art'];

  function tierSubjectRows() {
    const map = new Map(TIER_SUBJECTS.map((n) => [n, { name: n, minutes: 0, confSum: 0, count: 0 }]));
    sessions.forEach((s) => {
      const canon = canonSubject(s.subject);
      const rec = canon && map.get(canon);
      if (!rec) return;
      const conf = (s.topic && recallStore[s.topic] && Number.isFinite(recallStore[s.topic].value))
        ? recallStore[s.topic].value
        : s.confidence;
      rec.minutes += s.minutes;
      rec.confSum += conf;
      rec.count += 1;
    });
    return [...map.values()].map((r) => ({
      name: r.name,
      minutes: r.minutes,
      conf: r.count ? r.confSum / r.count : null
    }));
  }

  function buildFieldRows(width, phone) {
    const P = phone ? FIELD_PATTERNS.phone : FIELD_PATTERNS.desktop;
    const rows = [];
    for (let i = 0; i < P.pairs; i += 1) {
      const split = Math.round(width * P.leftFrac[i % P.leftFrac.length]);
      const top = i * P.rowH;
      const slotL = TIER_SLOTS[i + 'L'];
      const slotR = TIER_SLOTS[i + 'R'];
      const wl = split + P.bleed;
      const wr = width - split + P.rightOver;
      rows.push({
        col: 'L', top, left: -P.bleed, w: wl,
        tab: Math.round(wl * P.tabFracL[i % P.tabFracL.length]), i,
        ...(slotL || { tone: P.tones[i % P.tones.length] })
      });
      rows.push({
        col: 'R', top, left: split, w: wr,
        tab: Math.round(wr * P.tabFracR[i % P.tabFracR.length]), i,
        ...(slotR || { tone: P.tones[(i + 1) % P.tones.length] })
      });
    }
    return rows;
  }

  let fieldIsPhone = window.innerWidth <= 760;

  function renderFolderField() {
    const el = document.getElementById('folder-field');
    if (!el) return;
    fieldIsPhone = window.innerWidth <= 760;
    const width = el.clientWidth || (fieldIsPhone ? 390 : 1100);
    const rows = buildFieldRows(width, fieldIsPhone);
    el.innerHTML = rows.map((r, i) => {
      // Labels sit at the card's left edge on bleeding rows, so pad is card-relative.
      const pad = fieldIsPhone ? 18 : 28;
      // Lower rows paint over the row above, so each tab reads as a folder in front
      // of the one behind it. Tier rows only need to sit above the grey in their own pair.
      const z = 10 + r.i * 6 + (r.col === 'R' ? 2 : 0) + (r.tier ? 1 : 0);
      const style = `--tone:${r.tone};--tab:${r.tab}px;--pad:${pad}px;left:${r.left}px;top:${r.top}px;width:${r.w}px;z-index:${z}`;
      if (!r.tier) return `<span class="frow" aria-hidden="true" data-i="${r.i}" style="${style}"></span>`;
      return `<button type="button" class="frow tier-row" data-tier="${r.tier}" data-i="${r.i}" aria-label="${r.label}" style="${style}">`
        + `<span class="fnum">${r.num}</span><span class="flabel">${r.label}</span></button>`;
    }).join('');
    const ghost = document.getElementById('tier-ghost-word');
    if (ghost) {
      const d = computeAnalytics();
      const name = (d.examName || '').trim();
      const days = d.examDaysLeft;
      ghost.textContent = name
        ? (days === null ? name : (days >= 0 ? `${name} / ${days}d` : name))
        : (days === null ? '' : `${days}d to exam`);
    }
    el.querySelectorAll('.tier-row').forEach((row) => {
      row.addEventListener('pointerenter', () => showTierFan(row));
      row.addEventListener('focus', () => showTierFan(row));
      row.addEventListener('click', (ev) => { ev.stopPropagation(); openTierPop(row); });
      // Our app font is wider than the reference serif, so shrink a label that
      // would spill past its row instead of letting it clip.
      const lab = row.querySelector('.flabel');
      if (lab) {
        lab.style.fontSize = '';
        const avail = row.clientWidth - (fieldIsPhone ? 18 : 28) * 2;
        let size = parseFloat(getComputedStyle(lab).fontSize);
        while (lab.scrollWidth > avail && size > 12) {
          size -= 1;
          lab.style.fontSize = `${size}px`;
        }
      }
    });
    syncTierRows();
  }

  function syncTierRows() {
    document.querySelectorAll('.folder-field .tier-row').forEach((row) => {
      row.classList.toggle('is-active', row.dataset.tier === activeTier);
    });
  }

  // Hover fan: the tier's real subject names, tilted and staggered above the row.
  let fanEl = null;

  function tierBucket(tier) {
    return tierSubjectRows().filter((s) => {
      if (s.conf === null) return tier === 'weak';
      if (tier === 'strong') return s.conf >= 4;
      if (tier === 'moderate') return s.conf > 2.5 && s.conf < 4;
      return s.conf <= 2.5;
    });
  }

  function hideTierFan() {
    const field = document.getElementById('folder-field');
    if (!field) return;
    field.classList.remove('is-dimmed');
    field.querySelectorAll('.tier-row.is-hot').forEach((r) => { r.classList.remove('is-hot'); r.style.zIndex = ''; });
    if (fanEl) { fanEl.remove(); fanEl = null; }
  }

  function showTierFan(row) {
    const field = document.getElementById('folder-field');
    if (!field || !row || popEl) return;
    const names = tierBucket(row.dataset.tier).slice(0, 3);
    if (!names.length) return;
    hideTierFan();
    const fr = field.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'tier-fan';
    el.style.left = `${Math.max(10, r.left - fr.left + 40)}px`;
    el.style.top = `${r.top - fr.top}px`;
    el.innerHTML = names.map((n) => `<span class="tier-fan-chip"><span class="fan-name">${esc(n.name)}</span><span class="fan-val">${n.conf === null ? 'not started' : `${n.conf.toFixed(1)}/5`}</span></span>`).join('');
    field.appendChild(el);
    // Keep the fan inside the card: nudge it left if it would spill past the edge.
    const fb = el.getBoundingClientRect();
    if (fb.right > fr.right - 10) {
      const next = Math.max(10, parseFloat(el.style.left) - (fb.right - fr.right + 12));
      el.style.left = `${next}px`;
    }
    row.style.zIndex = '200';
    fanEl = el;
  }

  // Clicking a folder pops its real subjects out of the row's top edge.
  let popEl = null;
  let popRow = null;
  let popRowZ = '';
  let raisedRows = [];

  function closeTierPop() {
    const field = document.getElementById('folder-field');
    if (field) field.classList.remove('is-dimmed');
    if (popRow) {
      popRow.classList.remove('is-hot');
      popRow.setAttribute('aria-expanded', 'false');
    }
    raisedRows.forEach((el) => {
      el.style.zIndex = el.dataset.z0 || '';
      el.classList.remove('is-front');
      delete el.dataset.z0;
    });
    raisedRows = [];
    if (popEl) {
      const el = popEl;
      el.classList.remove('is-in');
      window.setTimeout(() => el.remove(), 300);
    }
    popEl = null; popRow = null; popRowZ = '';
  }

  function openTierPop(row) {
    const field = document.getElementById('folder-field');
    if (!field || !row) return;
    const tier = row.dataset.tier;
    const subs = tierBucket(tier);
    if (!subs.length) return;
    if (popRow === row) { closeTierPop(); return; }
    closeTierPop();
    hideTierFan();
    activeTier = tier;
    syncTierRows();
    const fr = field.getBoundingClientRect();
    const r = row.getBoundingClientRect();
    const el = document.createElement('div');
    el.className = 'tier-pop';
    const phone = window.innerWidth <= 760;
    const rowLeft = r.left - fr.left;
    const rowW = parseFloat(row.style.width) || r.width;
    const popLeft = Math.max(32, rowLeft + 26);
    el.style.top = `${r.top - fr.top}px`;
    el.style.left = `${popLeft}px`;
    // Cards rise from the folder's top edge and stay half tucked under it, so
    // the row paints over their bottom edge. They also stay inside the clicked
    // folder's own width, so they never poke into the folder beside it, and
    // shrink when a tier holds more cards than fit.
    const base = phone ? 118 : 178;
    // Cards overlap slightly, so the row of them reads as one tight hand.
    const overlap = phone ? 4 : 6;
    const avail = fr.width - popLeft - 16;
    const cardW = Math.max(76, Math.min(base, Math.floor((avail + overlap * (subs.length - 1)) / subs.length)));
    // Phone cards are narrow, so they run taller: the picture needs real height
    // above the folder line or the illustration is just a sliver.
    const tuck = phone ? 30 : 52;
    const artH = Math.round(cardW * (phone ? 1.7 : 1.1));
    el.style.setProperty('--cardw', `${cardW}px`);
    el.style.setProperty('--arth', `${artH}px`);
    el.style.setProperty('--tuck', `${tuck}px`);
    if (cardW < 96) el.classList.add('is-narrow');
    el.innerHTML = subs.map((s, i) => {
      const meta = s.conf === null
        ? 'Not started'
        : `${s.conf.toFixed(1)}/5 • ${formatDuration(s.minutes)}`;
      const artKey = SUBJECT_ART_KEY[canonSubject(s.name)] || 'books';
      const tierSlug = tier === 'moderate' ? 'mod' : tier === 'strong' ? 'strong' : 'weak';
      return `
      <button type="button" class="tier-pop-card${s.conf === null ? ' is-empty' : ''}" style="--i:${i}" data-subject="${esc(s.name)}"${s.conf === null ? ' disabled aria-disabled="true"' : ''}>
        <span class="pop-art">
          <img class="pop-img" src="assets/tiers/tier-${artKey}-${tierSlug}.webp" alt="" loading="lazy" decoding="async">
          <span class="pop-fallback">${subjectArt(s.name, tier)}</span>
        </span>
        <span class="pop-txt">
          <span class="pop-name">${esc(s.name)}</span>
          <span class="pop-meta">${meta}</span>
        </span>
      </button>`;
    }).join('');
    field.appendChild(el);
    // If a generated illustration is missing, fall back to the drawn SVG pair.
    el.querySelectorAll('.pop-img').forEach((img) => {
      img.addEventListener('error', () => {
        const card = img.closest('.tier-pop-card');
        if (card) card.classList.add('no-img');
      });
    });
    // Keep the popped cards inside the card.
    const pb = el.getBoundingClientRect();
    if (pb.right > fr.right - 12) {
      el.style.left = `${Math.max(32, parseFloat(el.style.left) - (pb.right - fr.right + 16))}px`;
    }
    el.querySelectorAll('[data-subject]:not([disabled])').forEach((b) => {
      b.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const name = b.dataset.subject;
        closeTierPop();
        navigateTo('subjects', { after: () => openSubjectDetail(name) });
      });
    });
    popRowZ = row.style.zIndex;
    // The folder in the next column of the same pair starts a little lower, so it
    // has to paint above the cards too, or their bottom edge shows through the gap.
    raisedRows = [...field.querySelectorAll(`.frow[data-i="${row.dataset.i}"]`)];
    raisedRows.forEach((el) => {
      el.dataset.z0 = el.style.zIndex;
      el.style.zIndex = '210';
      if (el !== row) el.classList.add('is-front');
    });
    row.setAttribute('aria-expanded', 'true');
    popEl = el; popRow = row;
    requestAnimationFrame(() => el.classList.add('is-in'));
  }

  function renderPriorityTiers() {
    syncTierRows();
  }

  const fieldEl = document.getElementById('folder-field');
  if (fieldEl) {
    fieldEl.addEventListener('pointerleave', hideTierFan);
    fieldEl.addEventListener('click', (ev) => {
      if (ev.target.closest('.tier-row') || ev.target.closest('.tier-pop-card')) return;
      closeTierPop();
    });
  }
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && popEl) closeTierPop();
  });

  let fieldResizeRaf = 0;
  window.addEventListener('resize', () => {
    if (fieldResizeRaf) cancelAnimationFrame(fieldResizeRaf);
    fieldResizeRaf = requestAnimationFrame(() => {
      fieldResizeRaf = 0;
      const view = document.getElementById('view-categories');
      if (view && view.classList.contains('active')) renderFolderField();
    });
  });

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
    // Field rows are sized to the card, which only has a height once the view is shown.
    if (view === 'categories') requestAnimationFrame(() => renderFolderField());
    // The deck's stage is sized to the pane, which only has a height once the
    // view is on screen.
    if (view === 'notes') requestAnimationFrame(() => { sizeShortStage(); syncShortDeck(); });
    if (view !== 'subjects') closeSubjectDetail();
    if (opts && typeof opts.after === 'function') requestAnimationFrame(opts.after);
    window.scrollTo({ top: 0, behavior: 'auto' });
    stSplit(target);
    stReplay(target);
    stQueueSettle();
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
  let pebbleBand = 16;
  let pebbleOuter = 1000;
  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function buildPebble() {
    if (pebbleEl) return;
    pebbleEl = document.createElement('div');
    pebbleEl.className = 'pebble-transition';
    pebbleEl.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < PEBBLE_RING_COUNT; i++) {
      const ring = document.createElement('span');
      ring.className = 'pebble-ring';
      // A band, not a disc: the page stays visible between the rings.
      ring.style.borderColor = PEBBLE_COLORS[i % PEBBLE_COLORS.length];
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
    // Har ring apne fixed hisse par chalti hai. Ring ek patti hai, poori disc
    // nahi: diameter badhta hai par patti ki motai utni hi rehti hai, isliye
    // expanding hone par bhi page uske beech se dikhta rehta hai.
    const n = pebbleRings.length;
    pebbleRings.forEach((ring, i) => {
      const d = Math.max(0, p * ((n - i) / n)) * pebbleOuter * 2;
      ring.style.width = `${d.toFixed(1)}px`;
      ring.style.height = `${d.toFixed(1)}px`;
      ring.style.transform = 'translate(-50%, -50%)';
      ring.style.borderWidth = `${pebbleBand}px`;
    });
  }

  function playPebble(mid) {
    buildPebble();
    const m = pebbleMetrics();
    pebbleEl.style.left = `${m.left}px`;
    pebbleEl.style.top = `${m.top}px`;
    pebbleEl.style.width = `${m.width}px`;
    pebbleEl.style.height = `${m.height}px`;
    pebbleBand = Math.max(10, Math.round(Math.min(m.width, m.height) * 0.016));
    pebbleOuter = m.outerMax;
    pebbleBusy = true;
    pebbleState.p = 0;
    paintPebble(0);
    hideNavLoad();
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
        flashNavLoad();
      });
  }

  // =========================================================
  // 5b-2. LOADING BEAT AFTER THE TRANSITION
  // The reel order is: page transition, then a short loading state. The new
  // view is already rendered under the cover, so this is a beat, not a wait:
  // it holds just long enough to read, then lifts and the cards rise in.
  // =========================================================
  let navLoadEl = null;
  let navLoadTimer = 0;

  function buildNavLoad() {
    if (navLoadEl) return;
    navLoadEl = document.createElement('div');
    navLoadEl.className = 'nav-load';
    navLoadEl.setAttribute('aria-hidden', 'true');
    navLoadEl.innerHTML = '<div class="nav-load-card">'
      + '<span class="nav-load-badge">Ss</span>'
      + '<span class="nav-load-label" id="nav-load-label">Loading</span>'
      + '<span class="nav-load-bar"><span></span></span>'
      + '</div>';
    document.body.appendChild(navLoadEl);
  }

  function hideNavLoad() {
    if (!navLoadEl) return;
    window.clearTimeout(navLoadTimer);
    navLoadEl.classList.remove('is-on');
  }

  function flashNavLoad() {
    const view = document.querySelector('.dash-view.active');
    if (!view || reducedMotion()) return;
    buildNavLoad();
    // Cover the page area only: the sidebar and the phone header stay put, so
    // it reads as the page loading, not the whole app restarting.
    const r = view.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return;
    const top = Math.max(0, Math.round(r.top));
    navLoadEl.style.left = `${Math.round(r.left)}px`;
    navLoadEl.style.top = `${top}px`;
    navLoadEl.style.width = `${Math.round(r.width)}px`;
    // A tall page is longer than the screen: cover what is on screen, and keep
    // the loader centred in that, not in the page's full height.
    navLoadEl.style.height = `${Math.min(Math.round(r.height), window.innerHeight - top)}px`;
    const key = view.id.replace('view-', '');
    document.getElementById('nav-load-label').textContent = `Loading ${VIEW_TITLES[key] || 'page'}`;
    navLoadEl.classList.add('is-on');
    window.clearTimeout(navLoadTimer);
    navLoadTimer = window.setTimeout(() => {
      navLoadEl.classList.remove('is-on');
      if (window.gsap) {
        gsap.fromTo(
          view.querySelectorAll('.card, .split-sheet-shell, .int-card'),
          { y: 14, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.34, stagger: 0.035, ease: 'power3.out', clearProps: 'transform' }
        );
      }
      // The reveal should be seen from the start, not finish behind the loader.
      stReplay(view);
    }, 460);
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
    hideNavLoad();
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
      flashNavLoad();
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


  // =========================================================
  // 5c. FOCUS STREAK, XP AND CHECK-OFFS
  //     The LockedIn counters, read off the sessions this app already
  //     stores: a tick is +10 XP, a fully ticked day is +40, a level is
  //     150 XP, and the streak counts back over the days he actually
  //     logged something. Nothing here touches the timer.
  // =========================================================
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
    syncLockHref();
  }

  document.querySelectorAll('.preset-btn').forEach((b) => b.addEventListener('click', () => setTimerMinutes(Number(b.dataset.mins))));
  document.getElementById('t-apply-mins').addEventListener('click', () => {
    const v = Number(document.getElementById('t-custom-mins').value);
    if (Number.isFinite(v) && v >= 1) setTimerMinutes(v);
  });

  function startSprint() {
    if (timerRunning) return;
    lockNote('');
    timerRunning = true;
    timerEndTime = Date.now() + timerRemainingMs;
    document.getElementById('timer-state-pill').textContent = 'RUNNING';
    document.getElementById('timer-start-btn').hidden = true;
    document.getElementById('timer-pause-btn').hidden = false;
    document.getElementById('timer-finish-btn').hidden = false;
    clearInterval(timerInterval);
    timerInterval = setInterval(tickTimer, 250);
  }
  document.getElementById('timer-start-btn').addEventListener('click', startSprint);

  // Hand the sprint to the LockedIn Android app: it is the half that actually
  // locks the phone. The link shape is fixed with the app side:
  // lockedin://focus?minutes=N&subject=<urlencoded>&task=<urlencoded>
  const lockNoteEl = document.getElementById('timer-lock-note');
  function lockNote(msg) {
    if (!lockNoteEl) return;
    lockNoteEl.textContent = msg || '';
    lockNoteEl.hidden = !msg;
  }

  // The control is a real anchor: Chrome on Android only follows a custom
  // scheme when a tap navigates an anchor, not when a page redirects itself.
  // So the href is kept current and the tap does the navigation natively.
  const lockEl = document.getElementById('timer-lock-btn');
  function lockHref() {
    const mins = Math.max(1, Math.min(180, Math.round(timerTotalMs / 60000)));
    const subject = document.getElementById('t-subject').value.trim().slice(0, 40);
    const task = document.getElementById('t-topic').value.trim().slice(0, 80);
    return `lockedin://focus?minutes=${mins}&subject=${encodeURIComponent(subject)}&task=${encodeURIComponent(task)}`;
  }
  function syncLockHref() {
    if (!lockEl) return '';
    const url = lockHref();
    lockEl.setAttribute('href', url);
    return url;
  }
  ['t-subject', 't-topic'].forEach((id) => document.getElementById(id).addEventListener('input', syncLockHref));
  syncLockHref();

  lockEl.addEventListener('click', (ev) => {
    if (timerRunning) {
      ev.preventDefault();
      lockNote('A sprint is already running here. Reset it first to lock the phone again.');
      return;
    }
    // Last chance to make sure the href matches what is on screen right now.
    syncLockHref();
    lockNote('');
    startSprint();
    // If the app takes over, this tab gets hidden or blurred. If nothing
    // happens, there is no LockedIn on this device: say so plainly instead of
    // leaving him staring at a button that did nothing.
    let handedOff = false;
    const mark = () => { handedOff = true; };
    // Only the app actually taking over counts: a stray blur (a click somewhere
    // else) must not hide the "app not installed" message.
    document.addEventListener('visibilitychange', mark, { once: true });
    window.addEventListener('pagehide', mark, { once: true });
    window.setTimeout(() => {
      if (!handedOff && !document.hidden) {
        lockNote('LockedIn is not installed on this device, so the phone lock did not start. Your sprint is running here.');
      }
    }, 1400);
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
    lockNote('');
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
  // 11b. SCROLL TEXT (link 7): har paragraph grey pills se shuru hota hai
  //      aur asli shabdon mein khulta hai. Do key words coloured chip mein
  //      land karte hain. Library nahi: plain JS + rAF.
  //      - jahan scroll hota hai (window ya card ke andar) wahan scroll se scrub
  //      - jahan scroll hi nahi ho sakta wahan view khulte hi apne aap poora
  //      - notes/quiz/late render bhi cover, kyunki split har render par chalta hai
  // =========================================================
  const stBlocks = [];
  const ST_CHIP_WORDS = new Set([
    'confidence', 'streak', 'weakest', 'weak', 'exam', 'hours', 'subjects',
    'countdown', 'untouched', 'revise', 'revision', 'sprint'
  ]);
  const ST_CHIP_ICON = '<svg class="st-chip-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.5 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.5l-5.2 2.8 1.1-5.8L3.6 9.4l5.9-.8z"/></svg>';

  // Which words land in a chip: at most two per block, never the opening word,
  // the block's own key words first, a number only when there is no key word.
  function stChipPicks(words) {
    const picks = new Set();
    words.forEach((w, i) => {
      if (i === 0 || picks.size >= 2) return;
      const bare = w.replace(/[^A-Za-z0-9]/g, '').toLowerCase();
      if (bare && ST_CHIP_WORDS.has(bare)) picks.add(i);
    });
    if (!picks.size) {
      words.forEach((w, i) => {
        if (i === 0 || picks.size) return;
        if (/\d/.test(w)) picks.add(i);
      });
    }
    return picks;
  }

  // The nearest thing that can actually scroll this block, or null when nothing can.
  function stScrollerFor(el) {
    let node = el.parentElement;
    while (node && node !== document.body) {
      const cs = getComputedStyle(node);
      if (/(auto|scroll)/.test(cs.overflowY) && node.scrollHeight > node.clientHeight + 2) return node;
      node = node.parentElement;
    }
    const de = document.scrollingElement || document.documentElement;
    return de.scrollHeight > window.innerHeight + 2 ? de : null;
  }

  let stSplitting = false;
  function stSplit(root) {
    const scope = root && root.querySelectorAll ? root : document;
    stSplitting = true;
    scope.querySelectorAll('p, .ai-bubble, .note-body').forEach((el) => {
      if (el.dataset.stReady) return;
      if (el.closest('[data-st-skip]')) return;
      // Question stems, options, the answer explanation and the score summary are
      // maths and answer text: never split them and never chip them.
      if (el.closest('.quiz-card, .quiz-answer-card, .quiz-summary, .quiz-opt, .recall-card')) return;
      if (el.children.length) return;
      const text = el.textContent.replace(/\s+/g, ' ').trim();
      // Data rows ("2h 45m • 3 session(s) • Today") are not prose: leave them alone.
      if (text.indexOf('\u2022') !== -1 || text.indexOf('|') !== -1) return;
      const words = text ? text.split(' ') : [];
      if (words.length < 6) return;
      el.dataset.stReady = '1';
      const picks = stChipPicks(words);
      el.innerHTML = words.map((w, i) => {
        const chip = picks.has(i);
        // trailing punctuation stays outside the chip, so the chip holds just the word
        const core = w.replace(/[.,;:!?]+$/, '');
        const tail = w.slice(core.length);
        // when punctuation follows, the chip closes right at the last letter, so
        // there is no pad between the word and its comma
        const tight = chip && tail ? ' st-chip-tight' : '';
        return `<span class="st-word${chip ? ' st-chip' : ''}${tight}">${chip ? ST_CHIP_ICON : ''}${esc(core)}</span>${esc(tail)}`;
      }).join(' ');
      stBlocks.push({
        el,
        words: [...el.querySelectorAll('.st-word')],
        n: words.length,
        scroller: stScrollerFor(el),
        startedAt: 0,
        dur: Math.min(1200, 240 + words.length * 28)
      });
    });
    stSplitting = false;
  }

  function stPaint(block, p) {
    const n = Math.round(p * block.n);
    block.words.forEach((w, i) => w.classList.toggle('st-on', i < n));
  }

  function stPositional(block) {
    const de = document.scrollingElement || document.documentElement;
    const r = block.el.getBoundingClientRect();
    const isWin = block.scroller === de;
    const sRect = isWin ? { top: 0, bottom: window.innerHeight } : block.scroller.getBoundingClientRect();
    const vTop = Math.max(sRect.top, 0);
    const vBot = Math.min(sRect.bottom, window.innerHeight);
    // already scrolled past: stays revealed
    if (r.bottom <= vTop) { stPaint(block, 1); return; }
    // reveal exactly as much as the block has come into sight, so a block that is
    // fully visible is always fully revealed and nothing is left half split
    const seen = Math.min(r.bottom, vBot) - Math.max(r.top, vTop);
    stPaint(block, Math.max(0, Math.min(1, seen / Math.max(1, r.height))));
  }

  let stRaf = 0;
  function stTick(now) {
    stRaf = 0;
    let running = false;
    stBlocks.forEach((b) => {
      if (b.scroller || !b.startedAt) return;
      const p = Math.min(1, (now - b.startedAt) / b.dur);
      stPaint(b, p);
      if (p < 1) running = true;
    });
    if (running) stRaf = requestAnimationFrame(stTick);
  }

  function stStart(root) {
    if (reducedMotion()) {
      stBlocks.forEach((b) => { if (!root || root.contains(b.el)) stPaint(b, 1); });
      return;
    }
    stBlocks.forEach((b) => {
      if (root && !root.contains(b.el)) return;
      if (b.scroller) { stPositional(b); return; }
      if (!b.startedAt) b.startedAt = performance.now();
    });
    if (!stRaf) stRaf = requestAnimationFrame(stTick);
  }

  // A view that just came into sight plays its reveal again from the start.
  function stReplay(view) {
    if (!view) return;
    if (reducedMotion()) { stStart(view); return; }
    stBlocks.forEach((b) => {
      if (b.scroller || !view.contains(b.el)) return;
      stPaint(b, 0);
      b.startedAt = 0;
    });
    stStart(view);
  }

  function stUpdateAll() {
    stBlocks.forEach((b) => { if (b.scroller) stPositional(b); });
  }

  // When the scrolling stops, anything already on screen finishes at once, so a
  // half split block is never left sitting there waiting for a scroll.
  let stSettleTimer = 0;
  function stSettle() {
    stBlocks.forEach((b) => {
      if (!b.scroller) return;
      const r = b.el.getBoundingClientRect();
      const de = document.scrollingElement || document.documentElement;
      const isWin = b.scroller === de;
      const sRect = isWin ? { top: 0, bottom: window.innerHeight } : b.scroller.getBoundingClientRect();
      const vTop = Math.max(sRect.top, 0);
      const vBot = Math.min(sRect.bottom, window.innerHeight);
      if (r.bottom > vTop && r.top < vBot) stPaint(b, 1);
    });
  }
  function stQueueSettle() {
    window.clearTimeout(stSettleTimer);
    stSettleTimer = window.setTimeout(stSettle, 600);
  }

  let stPending = 0;
  function stQueue() {
    if (stPending || stSplitting) return;
    stPending = window.setTimeout(() => {
      stPending = 0;
      stSplit(document);
      stStart(document);
      stUpdateAll();
      stQueueSettle();
    }, 120);
  }

  stSplit(document);
  stStart(document);
  // internal scrollers scroll too, not only the window: capture catches both
  document.addEventListener('scroll', () => { stUpdateAll(); stQueueSettle(); }, { capture: true, passive: true });
  window.addEventListener('resize', () => { stUpdateAll(); stQueueSettle(); });
  stQueueSettle();
  // anything drawn after boot (notes, quiz, session lists) gets the same treatment
  new MutationObserver(stQueue).observe(document.body, { childList: true, subtree: true });

  // =========================================================
  // 12. RECALL CHECK: real questions, one right answer each.
  //     Written from the CBSE Class 12 syllabus for these two
  //     topics; every numeric answer below was worked out, not
  //     recalled. Topics without a bank fall back to a self rating.
  // =========================================================
  // Maths in the question bank is written in plain text (x^2, +/-, sin^-1),
  // so it is turned into real marks before it reaches the screen: exponents
  // become superscripts and +/- becomes the plus-minus sign.
  function fmtMath(str) {
    let s = esc(String(str));
    // \sqrt{..} and \frac{..}{..} are turned into real marks: a radical with a
    // bar over what it covers, and a stacked fraction with a rule between the
    // two parts, the way a textbook prints them. Roots are unwrapped first so
    // a root inside a fraction has no braces left when the fraction is read.
    for (let pass = 0; pass < 6; pass++) {
      const before = s;
      s = s.replace(/\\sqrt\{([^{}]*)\}/g, (m, r) =>
        `<span class="msqrt"><span class="mroot">\u221a</span><span class="mrad">${r}</span></span>`);
      s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (m, n, d) =>
        `<span class="mfrac"><span class="mnum">${n}</span><span class="mden">${d}</span></span>`);
      if (s === before) break;
    }
    return s
      .replace(/\+\/-/g, '\u00b1')
      .replace(/\^(-?\d+|[a-zA-Z])/g, '<sup>$1</sup>')
      .replace(/_([0-9a-zA-Z])/g, '<sub>$1</sub>');
  }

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
        why: 'For ax^2 + bx + c = 0 the sum of roots is \\frac{-b}{a}. Here a = 2, b = -7, so a + b = \\frac{-(-7)}{2} = \\frac{7}{2}.'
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
        why: 'sin C = \\frac{1}{n} = \\frac{1}{1.5} = 0.667, so C = sin^-1(0.667) which is about 41.8 degrees.'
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


  // Short notes: written ahead of time and shipped as static data, so the
  // build needs no key and no network. Class 12 CBSE level, one idea per
  // card. Every card is editable and every edited card wins over the seed.
  const SHORT_NOTES = {
    'Algebra & Quadratics': [
      { t: 'The quadratic formula', b: 'x = \\frac{-b +/- \\sqrt{b^2 - 4ac}}{2a} solves any ax^2 + bx + c = 0 with a not 0.' },
      { t: 'Discriminant tells the nature', b: 'D = b^2 - 4ac. D > 0 two distinct real roots, D = 0 equal roots, D < 0 no real roots.' },
      { t: 'Sum and product of roots', b: 'For ax^2 + bx + c = 0, sum of roots = \\frac{-b}{a} and product = \\frac{c}{a}.' },
      { t: 'Factorising by splitting', b: 'Split the middle term into two numbers that multiply to a x c and add to b, then group.' }
    ],
    'Optics & Lenses': [
      { t: 'Mirror formula', b: '\\frac{1}{v} + \\frac{1}{u} = \\frac{1}{f}. All distances are measured from the pole, with the sign convention applied.' },
      { t: 'Lens formula', b: '\\frac{1}{v} - \\frac{1}{u} = \\frac{1}{f} for a thin lens; f is positive for convex, negative for concave.' },
      { t: 'Magnification', b: 'm = \\frac{h\'}{h} = -\\frac{v}{u} for a mirror and m = \\frac{v}{u} for a lens. Negative m means the image is inverted.' },
      { t: 'Power of a lens', b: 'P = \\frac{1}{f} with f in metres. Unit is the dioptre; a concave lens has negative power.' }
    ],
    'Grammar & Comprehension': [
      { t: 'Subject and verb must agree', b: 'A singular subject takes a singular verb. Phrases between them do not change the number.' },
      { t: 'Tense consistency', b: 'Keep one tense across a sentence unless the time actually changes; reported speech shifts back one step.' },
      { t: 'Inference questions', b: 'The answer is implied by the passage, not stated word for word. Reject options the passage never supports.' },
      { t: 'Tone and purpose', b: 'Ask why the writer wrote it and how they feel about it: the tone words sit in the adjectives they choose.' }
    ],
    'Trigonometry Practice': [
      { t: 'The three basic ratios', b: 'sin = \\frac{opposite}{hypotenuse}, cos = \\frac{adjacent}{hypotenuse}, tan = \\frac{opposite}{adjacent}.' },
      { t: 'Standard angles', b: 'sin 30 = \\frac{1}{2}, sin 45 = \\frac{1}{\\sqrt{2}}, sin 60 = \\frac{\\sqrt{3}}{2}; cos runs the other way round.' },
      { t: 'The Pythagorean identity', b: 'sin^2 A + cos^2 A = 1, and 1 + tan^2 A = sec^2 A.' },
      { t: 'Heights and distances', b: 'Angle of elevation is measured up from the horizontal, depression down. Draw the right triangle first.' }
    ],
    'Chemical Reactions': [
      { t: 'Balancing an equation', b: 'Atoms of each element must match on both sides. Change coefficients only, never the formulae.' },
      { t: 'Combination and decomposition', b: 'Combination joins two or more reactants into one product; decomposition breaks one compound into two or more.' },
      { t: 'Displacement reactions', b: 'A more reactive metal displaces a less reactive metal from its salt solution.' },
      { t: 'Oxidation and reduction', b: 'Oxidation is loss of electrons, reduction is gain. Both always happen together.' }
    ],
    'Modern World Notes': [
      { t: 'Causes of the First World War', b: 'Militarism, alliances, imperialism and nationalism, set off by the assassination at Sarajevo in 1914.' },
      { t: 'The Russian Revolution', b: '1917: food shortages and war losses brought down the Tsar, and the Bolsheviks took power under Lenin.' },
      { t: 'Rise of dictatorships', b: 'The Depression and weak democracies let Mussolini, Hitler and others build one-party states in the 1930s.' },
      { t: 'Causes of the Second World War', b: 'The Treaty of Versailles, expansionism and the failure of the League of Nations, opened by the invasion of Poland in 1939.' }
    ],
    'Electricity Numericals': [
      { t: "Ohm's law", b: 'V = IR. Current rises with voltage and falls as resistance rises, at constant temperature.' },
      { t: 'Series and parallel', b: 'Series adds resistances. In parallel the reciprocal adds: \\frac{1}{R} = \\frac{1}{R_1} + \\frac{1}{R_2}.' },
      { t: 'Power and energy', b: 'P = VI = I^2 R = \\frac{V^2}{R}. Energy in kWh is power in kW times hours.' },
      { t: "Heating effect", b: 'Heat produced is H = I^2 R t, which is why a fuse wire with high resistance melts first.' }
    ],
    'Coordinate Geometry': [
      { t: 'Distance formula', b: 'Distance between two points = \\sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}.' },
      { t: 'Section formula', b: 'A point dividing a segment in ratio m:n has x = \\frac{m x_2 + n x_1}{m + n}, and the same for y.' },
      { t: 'Midpoint', b: 'The midpoint is the average of the two x values and the two y values.' },
      { t: 'Slope and collinearity', b: 'Slope = \\frac{y_2 - y_1}{x_2 - x_1}. Three points are collinear when two slopes between them are equal.' }
    ]
  };

  function shortCards(topic) {
    const seed = SHORT_NOTES[topic] || [];
    const saved = shortStore[topic] || {};
    return seed.map((c, i) => ({
      title: saved[i] && saved[i].title != null ? saved[i].title : c.t,
      body: saved[i] && saved[i].body != null ? saved[i].body : c.b,
      edited: !!(saved[i] && (saved[i].body != null || saved[i].title != null))
    }));
  }

  function sizeShortStage() {
    const stage = document.getElementById('sn-stage');
    const pane = document.getElementById('note-detail');
    const pin = document.getElementById('sn-pin');
    const tail = document.querySelector('.note-tail');
    if (!stage || !pane || !pin) return;

    // The stage is sized to what the deck actually holds (head + card + hint),
    // then stuck in the middle of the pane on desktop: the whole card is on
    // screen before the deck pins, and while it is pinned it sits centred with
    // the same air above and below instead of one big empty block.
    const phone = window.innerWidth <= 760;
    const nav = document.querySelector('.mobile-bottom-nav');
    const navH = phone && nav ? nav.offsetHeight + 26 : 0;
    const head = stage.querySelector('.sn-stage-head');
    const all = [...stage.querySelectorAll('.sn-card')];
    const headH = head ? head.offsetHeight : 16;
    // Every card is as tall as its own text, so the deck is measured against
    // the tallest one in this topic; a short card then has normal padding
    // instead of a block of white space under the words.
    const cardH = all.length ? Math.max(...all.map((c) => c.offsetHeight)) : 320;
    const cardTop = headH + 20;
    stage.style.setProperty('--sn-card-top', `${cardTop}px`);
    const h = cardTop + cardH + 34;
    stage.style.height = `${h}px`;
    // Phone keeps the deck at the top of its pane (the pane is short and the
    // tab bar takes the bottom); desktop centres it in the pane.
    const maxH = pane.clientHeight - 44 - navH;
    const stickTop = phone ? 0 : Math.max(0, Math.round((Math.min(maxH, pane.clientHeight) - h) / 2));
    stage.style.top = `${stickTop}px`;
    stage.dataset.stickTop = String(stickTop);

    // The pin is the scroll track the deck travels over: one step per card
    // that actually leaves (the last card stays, so the deck never ends blank).
    const n = stage.querySelectorAll('.sn-card').length || 1;
    const steps = Math.max(0, n - 2);
    const per = 150;
    pin.style.height = `${stage.offsetHeight + steps * per}px`;

    // The pane has to be able to scroll far enough for the deck to finish.
    if (tail) {
      tail.style.height = '120px';
      const total = pin.offsetHeight - stage.offsetHeight;
      const pinTopInPane = pin.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop;
      const needed = pinTopInPane + total + 24;
      const have = pane.scrollHeight - pane.clientHeight;
      if (needed > have) tail.style.height = `${120 + (needed - have)}px`;
    }
  }

  function renderShortDeck(row) {
    const stage = document.getElementById('sn-stage');
    const block = document.getElementById('sn-block');
    const pin = document.getElementById('sn-pin');
    if (!stage || !block || !pin) return;
    if (!row) { block.hidden = true; return; }
    const cards = shortCards(row.topic);
    block.hidden = cards.length === 0;
    block.classList.remove('is-hidden');
    if (!cards.length) return;

    stage.innerHTML = `
      <div class="sn-stage-head">
        <span class="rev-stat-label">SHORT NOTES · ${esc(String(row.topic).toUpperCase())}</span>
        <span class="sn-tag">AI generated · editable</span>
      </div>` + cards.map((c, i) => `
      <article class="sn-card${i === 0 ? ' is-front is-top' : ''}" data-sn="${i}" style="z-index:${20 - i}">
        <span class="sn-kicker">CARD ${i + 1} OF ${cards.length}${c.edited ? ' · EDITED' : ''}</span>
        <h3 class="sn-title">${esc(c.title)}</h3>
        <p class="sn-body">${fmtMath(c.body)}</p>
        <button type="button" class="sn-edit" data-sn-edit="${i}">Edit</button>
      </article>`).join('') + '<p class="sn-hint">Scroll to flip through the cards</p>';

    sizeShortStage();
    const stageH = stage.offsetHeight || 280;
    pin.style.height = `${stageH + (cards.length - 1) * 200}px`;
    deckState = { flipped: false, cards: [...stage.querySelectorAll('.sn-card')], stage, pin };
    syncShortDeck();
  }

  let deckState = null;
  let deckRaf = 0;

  function syncShortDeck() {
    if (!deckState) return;
    const { cards, stage, pin } = deckState;
    if (!cards.length) return;
    const block = document.getElementById('sn-block');
    if (block) block.classList.toggle('is-quiz', !!quiz);
    const pane = document.getElementById('note-detail');
    const paneR = pane.getBoundingClientRect();
    const pinR = pin.getBoundingClientRect();
    const total = Math.max(1, pin.offsetHeight - stage.offsetHeight);
    // How far the pinned stage has travelled over the pin: 0 at the start,
    // 1 when the deck has played out. Measured from the pane's scroll position
    // so the stage's own sticky offset (it is stuck mid-pane on desktop) does
    // not read as travel.
    const stickTop = Number(stage.dataset.stickTop || 0);
    const pinTop = pinR.top - paneR.top + pane.scrollTop;
    const p = Math.min(1, Math.max(0, (pane.scrollTop - pinTop + stickTop) / total));

    // 1. enter: the cards rise into place
    const enter = Math.min(1, Math.max(0, p / 0.12));
    // 2. flip at 18%: the front card turns away, the rest fan out facing us
    const wantFlip = p > 0.18;
    if (wantFlip !== deckState.flipped) {
      deckState.flipped = wantFlip;
      if (window.gsap && !reducedMotion()) {
        gsap.to(cards[0], { rotateY: wantFlip ? 180 : 0, duration: 1.05, ease: 'elastic.out(1, 0.62)', overwrite: true });
        cards.slice(1).forEach((c, k) => {
          gsap.to(c, {
            rotateY: wantFlip ? 0 : -180,
            rotate: wantFlip ? tiltOf(k) : 0,
            duration: 1.05,
            delay: wantFlip ? k * 0.05 : 0,
            ease: 'elastic.out(1, 0.62)',
            overwrite: true
          });
        });
      } else {
        cards[0].style.transform = `rotateY(${wantFlip ? 180 : 0}deg)`;
        cards.slice(1).forEach((c, k) => { c.style.transform = `rotateY(${wantFlip ? 0 : -180}deg) rotate(${wantFlip ? tiltOf(k) : 0}deg)`; });
      }
    }

    // 3. dismiss: the card on top leaves first, so the notes read 1, 2, 3, 4
    const leaves = Math.max(0, cards.length - 2);   // the last card stays
    const step = leaves ? 0.62 / leaves : 1;
    const locals = cards.map((c, i) => {
      if (i === 0 || i > leaves) return 0;
      const start = 0.3 + (i - 1) * step;
      return Math.min(1, Math.max(0, (p - start) / step));
    });

    // A card arrives from the right as the one above it leaves and settles
    // into the deck; the front card does the same on first scroll.
    const settle = (t) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);
    const clamp01 = (t) => Math.min(1, Math.max(0, t));
    // Each card's arrival window starts when the card above it starts to go.
    const startOf = (j) => (j <= 0 ? 0 : 0.3 + (j - 1) * step);

    const opac = cards.map(() => 1);
    cards.forEach((c, i) => {
      if (i === 0) return;   // the front card sits still; it only flips
      const local = locals[i];
      const lift = -local * 60;
      // The card that is leaving drifts up and to the left, so the one sliding
      // in from the right is not hidden behind it.
      const outX = -local * 50;
      // The card slides in from the right over the first stretch of its
      // arrival window, then sits at 0 for the rest of the deck's life.
      const arrive = clamp01((p - startOf(i - 1)) / step);
      const ease = (t) => t * t * (3 - 2 * t);
      const inX = (1 - ease(arrive)) * 70;
      const op = Math.min(1, arrive * 1.5, Math.max(0, 1 - local * 1.8));
      opac[i] = op;
      c.style.opacity = String(op);
      if (window.gsap && !reducedMotion()) gsap.set(c, { y: lift, x: inX + outX, rotate: tiltOf(i - 1) + local * 18 });
      else c.style.transform = `translateX(${inX + outX}px) translateY(${lift}px)`;
    });

    // Only the card on top carries text; the ones behind it read as edges.
    // The card carrying the text is the one that has arrived and not yet left,
    // so the words travel with the card sliding in instead of staying on the
    // one that is fading out.
    let top = 0;
    if (wantFlip) {
      // The brightest card behind the front one carries the text, so the words
      // come in with the card that is arriving and fade out with the one going.
      let best = -1;
      for (let i = 1; i < cards.length; i++) {
        if (opac[i] > best) { best = opac[i]; top = i; }
      }
      if (best <= 0.05) top = cards.length - 1;
    }
    cards.forEach((c, i) => c.classList.toggle('is-top', i === top));
  }

  function tiltOf(k) {
    return [-5, 3, -2, 6][k % 4];
  }

  function openShortEditor(i) {
    const stage = document.getElementById('sn-stage');
    const topic = activeNoteTopic;
    if (!stage || !topic) return;
    const cards = shortCards(topic);
    const card = cards[i];
    if (!card) return;
    let ed = document.getElementById('sn-editor');
    if (!ed) {
      ed = document.createElement('div');
      ed.id = 'sn-editor';
      ed.className = 'sn-editor';
      stage.appendChild(ed);
    }
    ed.hidden = false;
    ed.innerHTML = `
      <span class="rev-stat-label">EDIT CARD ${i + 1}</span>
      <input type="text" id="sn-ed-title" value="${esc(card.title)}">
      <textarea id="sn-ed-body">${esc(card.body)}</textarea>
      <div class="note-save-row">
        <span class="note-hint">Generated note, edit as you like</span>
        <span class="sn-ed-actions">
          <button type="button" class="pill-cta ghost" data-sn-cancel>Cancel</button>
          <button type="button" class="pill-cta dark" data-sn-save="${i}">Save</button>
        </span>
      </div>`;
  }

  function saveShortEditor(i) {
    const ed = document.getElementById('sn-editor');
    if (!ed || !activeNoteTopic) return;
    const title = document.getElementById('sn-ed-title').value.trim();
    const body = document.getElementById('sn-ed-body').value.trim();
    if (!shortStore[activeNoteTopic]) shortStore[activeNoteTopic] = {};
    shortStore[activeNoteTopic][i] = { title, body };
    writeStores();
    ed.hidden = true;
    renderShortDeck(topicRows().find((r) => r.topic === activeNoteTopic));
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
    renderShortDeck(row);
    const deckBlock = document.getElementById('sn-block');
    if (deckBlock) deckBlock.classList.toggle('is-hidden', !!quiz);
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

  // Scratch to reveal (link 4): the answer sits under a sheet whose SVG mask
  // is eaten away by stamped blobs that the goo filter melts together. The
  // video has no end state, so this adds one: once enough of the card is
  // scratched the rest of the sheet fades out and the answer is fully open.
  let scratchState = null;

  function initScratch() {
    const cover = document.getElementById('scratch-cover');
    if (!cover || !quiz || quiz.scratched || !quiz.scratchOn) return;
    const svg = cover.querySelector('.scratch-svg');
    const sheet = cover.querySelector('.scratch-sheet');
    const blobs = cover.querySelector('.scratch-blobs');
    if (!svg || !sheet || !blobs) return;

    let rect = cover.getBoundingClientRect();
    let W = Math.round(rect.width), H = Math.round(rect.height);
    if (!W || !H) return;
    const fit = () => {
      rect = cover.getBoundingClientRect();
      W = Math.round(rect.width);
      H = Math.round(rect.height);
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      sheet.setAttribute('width', String(W));
      sheet.setAttribute('height', String(H));
      const base = svg.querySelector('mask rect');
      if (base) { base.setAttribute('width', String(W)); base.setAttribute('height', String(H)); }
      if (scratchState) { scratchState.W = W; scratchState.H = H; }
    };
    fit();

    const cols = 10;
    const rows = Math.max(3, Math.round(H / 22));
    const cells = new Set();
    const need = Math.ceil(cols * rows * 0.7);
    const R = Math.max(16, Math.min(30, Math.round(H * 0.3)));
    scratchState = { cells, need, cols, rows, W, H, R, last: null, done: false, cover };

    const stamp = (x, y) => {
      const st = scratchState;
      if (!st || st.done) return;
      if (st.last && Math.abs(x - st.last[0]) + Math.abs(y - st.last[1]) < 9) return;
      st.last = [x, y];
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('cx', x.toFixed(1));
      c.setAttribute('cy', y.toFixed(1));
      c.setAttribute('r', '0');
      blobs.appendChild(c);
      if (window.gsap && !reducedMotion()) {
        gsap.to(c, { attr: { r: st.R }, duration: 0.24, ease: 'power2.out' });
      } else {
        c.setAttribute('r', String(st.R));
      }
      const gx = Math.min(cols - 1, Math.floor(x / (W / cols)));
      const gy = Math.min(rows - 1, Math.floor(y / (H / rows)));
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const cx2 = gx + dx, cy2 = gy + dy;
          if (cx2 >= 0 && cx2 < cols && cy2 >= 0 && cy2 < rows) cells.add(`${cx2}:${cy2}`);
        }
      }
      if (cells.size >= need) finishScratch();
    };

    const point = (ev) => {
      const r = cover.getBoundingClientRect();
      if (Math.abs(r.width - W) > 1 || Math.abs(r.height - H) > 1) fit();
      stamp(ev.clientX - r.left, ev.clientY - r.top);
    };
    cover.addEventListener('pointerdown', (ev) => { cover.setPointerCapture?.(ev.pointerId); point(ev); });
    cover.addEventListener('pointermove', point);
  }

  function finishScratch() {
    const st = scratchState;
    if (!st || st.done) return;
    st.done = true;
    if (quiz) quiz.scratched = true;
    const cover = st.cover;
    cover.classList.add('is-done');
    if (window.gsap && !reducedMotion()) {
      gsap.to(cover, { opacity: 0, duration: 0.42, ease: 'power2.out', onComplete: () => { cover.hidden = true; } });
    } else {
      cover.hidden = true;
    }
    cover.closest('.quiz-answer-card')?.classList.add('is-scratched');
    const cap = document.getElementById('scratch-caption');
    if (cap) cap.hidden = true;
  }

  // A question card arrives on the stack the way the reference video's cards
  // do: from below, once, and it lands flat.
  function playQuizIn() {
    if (!window.gsap || reducedMotion()) return;
    const body = document.getElementById('recall-body');
    if (!body) return;
    const card = body.querySelector('.quiz-card, .quiz-summary, .quiz-none, .quiz-start-row');
    if (!card) return;
    gsap.from(card, { y: 18, opacity: 0, duration: 0.34, ease: 'power3.out', clearProps: 'transform,opacity' });
    const opts = card.querySelectorAll('.quiz-opt');
    if (opts.length) {
      gsap.from(opts, { y: 12, opacity: 0, duration: 0.3, delay: 0.12, stagger: 0.05, ease: 'power2.out', clearProps: 'transform,opacity' });
    }
  }

  // The question card and its options arrive when the card scrolls into the
  // pane's view, not before.
  function maybePlayQuizIn() {
    const pane = document.getElementById('note-detail');
    const card = document.querySelector('.quiz-card');
    if (!pane || !card || card.dataset.played === '1') return;
    const pr = pane.getBoundingClientRect();
    const cr = card.getBoundingClientRect();
    if (cr.top < pr.bottom - 40 && cr.bottom > pr.top + 20) {
      card.dataset.played = '1';
      playQuizIn();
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
          <p class="quiz-q">${fmtMath(item.q)}</p>
          <div class="quiz-opts">
            ${item.o.map((opt, i) => {
              let cls = 'quiz-opt';
              if (quiz.revealed) {
                if (i === item.a) cls += ' is-right';
                else if (i === quiz.picked) cls += ' is-wrong';
              }
              return `<button type="button" class="${cls}" data-quiz-opt="${i}"${quiz.revealed ? ' disabled' : ''}>
                <span class="quiz-key">${letters[i]}</span><span>${fmtMath(opt)}</span></button>`;
            }).join('')}
          </div>
        </div>
        ${quiz.revealed && !quiz.scratchOn ? `
          <div class="quiz-answer-card is-locked">
            <button type="button" class="quiz-reveal-btn" data-quiz-reveal>Reveal answer</button>
          </div>` : ''}
        ${quiz.revealed && quiz.scratchOn ? `
          ${quiz.scratched ? '' : '<span class="scratch-caption" id="scratch-caption">Scratch to reveal the answer</span>'}
          <div class="quiz-answer-card${quiz.scratched ? ' is-scratched' : ' is-covered'}">
            <span class="quiz-answer-tag">${quiz.picked === item.a ? 'Correct' : `Correct answer: ${letters[item.a]}`}</span>
            <p>${fmtMath(item.why)}</p>
            ${quiz.scratched ? '' : `<div class="scratch-cover" id="scratch-cover">
              <svg class="scratch-svg" aria-hidden="true">
                <defs>
                  <filter id="scratch-goo" x="-30%" y="-30%" width="160%" height="160%">
                    <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
                    <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" />
                  </filter>
                  <mask id="scratch-mask">
                    <rect x="0" y="0" width="100%" height="100%" fill="white" />
                    <g class="scratch-blobs" fill="black" filter="url(#scratch-goo)"></g>
                  </mask>
                </defs>
                <rect class="scratch-sheet" x="0" y="0" width="100%" height="100%" fill="#F1EEE3" mask="url(#scratch-mask)" />
              </svg>
            </div>`}
          </div>
          <button type="button" class="pill-cta dark quiz-next" data-quiz-next>${quiz.idx + 1 === bank.length ? 'See score' : 'Next question'}</button>` : ''}
      `;
      initScratch();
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
      const editBtn = e.target.closest('[data-sn-edit]');
      if (editBtn) { openShortEditor(Number(editBtn.dataset.snEdit)); return; }
      if (e.target.closest('[data-sn-cancel]')) { const ed = document.getElementById('sn-editor'); if (ed) ed.hidden = true; return; }
      const saveBtn = e.target.closest('[data-sn-save]');
      if (saveBtn) { saveShortEditor(Number(saveBtn.dataset.snSave)); return; }

      const rowBtn = e.target.closest('.note-row');
      if (rowBtn) {
        const next = rowBtn.dataset.topic;
        if (next === activeNoteTopic) return;
        noteWipe(() => { activeNoteTopic = next; renderNotes(); });
        return;
      }

      if (e.target.closest('[data-quiz-start]') && activeNoteTopic) {
        const bank = QUIZ_BANK[activeNoteTopic] || [];
        if (bank.length) {
          const restarting = !!(quiz && quiz.done);
          const start = () => {
            quiz = { topic: activeNoteTopic, idx: 0, score: 0, picked: null, revealed: false, scratchOn: false, scratched: false, done: false };
            renderNotes();
          };
          if (restarting) noteWipe(start);
          else { start(); playQuizIn(); }
        }
        return;
      }

      if (e.target.closest('[data-quiz-reveal]') && quiz && quiz.revealed && !quiz.scratchOn) {
        quiz.scratchOn = true;
        renderNotes();
        playAnswerReveal();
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
          quiz.scratchOn = false;
          quiz.scratched = false;
          renderNotes();
          playQuizIn();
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

    const notePane = document.getElementById('note-detail');
    if (notePane) notePane.addEventListener('scroll', () => {
      if (deckRaf) return;
      deckRaf = requestAnimationFrame(() => {
        deckRaf = 0;
        syncShortDeck();
        maybePlayQuizIn();
      });
    });
    window.addEventListener('resize', () => { sizeShortStage(); syncShortDeck(); });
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
          <button type="button" class="subj-detail-row is-jump" data-jump-topic="${esc(t.topic)}">
            <div><strong>${esc(t.topic)}</strong><small>${t.minutes}m • ${t.count} session${t.count === 1 ? '' : 's'}${hasNote ? ' • note' : ''}</small></div>
            <span class="sd-jump">NOTES ›</span>
            <span class="sd-conf">${(t.confSum / t.count).toFixed(1)}</span>
          </button>`;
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

  // One wipe per cover. The paint lands on the surface, the new content is
  // set underneath it, then the paint is wiped off to the left and the
  // content is what the wipe uncovers. No GSAP or reduced motion: the swap
  // just happens.
  function makeWipe(cover) {
    const state = { p: 0 };
    return function wipe(setContent) {
      if (!cover || !window.gsap || reducedMotion()) {
        if (setContent) setContent();
        if (cover) { cover.hidden = true; cover.style.filter = ''; cover.style.clipPath = ''; }
        return;
      }
      cover.hidden = false;
      cover.style.filter = 'url(#goo) blur(2px)';
      cover.style.clipPath = paintPolygon(cover, 0);
      if (setContent) setContent();
      state.p = 0;
      gsap.killTweensOf(state);
      gsap.to(state, {
        p: 1,
        duration: 0.72,
        delay: 0.05,
        ease: 'power2.inOut',
        onUpdate: () => { cover.style.clipPath = paintPolygon(cover, state.p); },
        onComplete: () => {
          cover.hidden = true;
          cover.style.filter = '';
          cover.style.clipPath = '';
        }
      });
    };
  }

  const subjWipe = makeWipe(document.getElementById('subj-paint'));
  const noteWipe = makeWipe(document.getElementById('note-paint'));

  function playPaintAway() {
    subjWipe();
  }

  const subjBack = document.getElementById('subj-detail-back');
  if (subjBack) subjBack.addEventListener('click', closeSubjectDetail);

  // Tapping a topic inside a subject wipes the subject sheet off, lands on
  // Notes with that topic open, and the note pane is wiped open under the paint.
  const subjTopicsEl = document.getElementById('subj-detail-topics');
  if (subjTopicsEl) {
    subjTopicsEl.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-jump-topic]');
      if (!btn) return;
      const topic = btn.dataset.jumpTopic;
      closeSubjectDetail();
      navigateTo('notes', {
        after: () => {
          activeNoteTopic = topic;
          renderNotes();
          noteWipe();
        }
      });
    });
  }

  // =========================================================
  // 14. BOOT + GSAP ENTRANCE
  // =========================================================
  // The first paint and the first render are split across two frames so the
  // loader is on screen while the app is actually being built, and the
  // percentage moves only when a real step finishes.
  requestAnimationFrame(() => {
    resetSessionForm();
    renderFolderField();
    updateTimerUI();
    bootStep(70);
    requestAnimationFrame(() => {
      renderAll(true);
      bootStep(92);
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
      bootDone();
    });
  });
})();
