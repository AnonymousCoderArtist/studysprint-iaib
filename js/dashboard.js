/* StudySprint: dashboard ka render.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  // 4. Render

  // Card chhupa hua ho tab naapiye mat; view khulte hi dobara fit karo.
  (function watchRecapFit() {
    const card = document.querySelector('.recap-card');
    if (!card) return;
    const run = () => { if (card.clientWidth > 0) fitRecapFigures(); };
    if (window.ResizeObserver) new ResizeObserver(run).observe(card);
    window.addEventListener('resize', run);
  })();

  // Bada figure row me fit hota hai: naam lamba ho to font apne aap chhota
  // hota hai, 50px se bada kabhi nahi. Label ke saath kabhi takrata nahi.
  function fitRecapFigures() {
    document.querySelectorAll('.recap-card .sub-row').forEach((row) => {
      const fig = row.querySelector('strong');
      const label = row.querySelector('.recap-label');
      const sub = row.querySelector('.recap-sub');
      if (!fig || !label) return;
      const cs = getComputedStyle(row);
      const inner = row.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      if (sub) sub.style.whiteSpace = '';
      let textW = Math.max(label.scrollWidth, sub ? sub.scrollWidth : 0);
      // Bahut lamba supporting line ho to wapas wrap karne do.
      if (sub && textW > inner * 0.62) {
        sub.style.whiteSpace = 'normal';
        textW = Math.max(label.scrollWidth, Math.round(inner * 0.5));
      }
      const avail = Math.max(72, Math.min(inner - textW - 20, Math.round(inner * 0.5)));
      fig.style.fontSize = '';
      let size = parseFloat(getComputedStyle(fig).fontSize);
      while (fig.scrollWidth > avail && size > 18) {
        size -= 1;
        fig.style.fontSize = `${size}px`;
      }
    });
  }

  function renderAll(animateBars = false) {
    const data = computeAnalytics();
    renderNotes();

    document.getElementById('dash-empty-banner').hidden = sessions.length > 0;
    document.getElementById('add-empty-note').textContent = sessions.length === 0
      ? 'Log your first study session to start tracking.'
      : `${plural(sessions.length, 'study session')} saved offline.`;
    document.getElementById('timer-empty-note').hidden = sessions.length > 0;
    document.getElementById('top-alert-dot').hidden = data.alerts.length === 0;
    document.getElementById('m-alert-dot').hidden = data.alerts.length === 0;

    // Greetings & Exam Pills
    const stuName = settings.studentName || 'Student';
    // Welcome line: dashboard par hi dikhta hai (dekho applyView), aur hard reload
    // ke baad bhi pehle render me naam ke saath bharta hai.
    const welcome = document.getElementById('dash-welcome');
    if (welcome) welcome.textContent = `Welcome back, ${stuName}`;
    const mGreet = document.getElementById('m-greeting-name');
    if (mGreet) mGreet.textContent = stuName;
    // Avatar initial follows the name in settings, so it never drifts from the greeting.
    const initial = (stuName.trim()[0] || 'S').toUpperCase();
    ['avatar-initial', 'm-avatar-initial'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.textContent = initial;
    });
    // Assistant greets the same name, so the whole app says one name and not three.
    const intro = document.getElementById('assistant-intro');
    if (intro) {
      intro.textContent = `Hi ${stuName}! Ask me about your saved study logs: weekly hours, weakest subject, untouched subjects, streak, or exam countdown.`;
    }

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
      : data.weekSubjects.map((s, i) => {
          const share = data.weekMinutes > 0 ? Math.round((s.weekMinutes / data.weekMinutes) * 100) : 0;
          return `<span class="legend-pill"><i class="dot" style="background:${splitColors[i % splitColors.length]}"></i> ${esc(s.name)} ${share}%</span>`;
        }).join('');

    // Today & Revise Card
    document.getElementById('dash-exam-label').textContent = data.examDaysLeft === null
      ? 'exam: not set'
      : data.examDaysLeft >= 0 ? `${data.examDaysLeft}d to ${settings.examName || 'exam'}` : 'exam passed';
    document.getElementById('today-time-pill').textContent = `${formatDuration(data.todayMinutes)} today`;
    document.getElementById('today-count-pill').textContent = plural(data.todayCount, 'session');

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
    // Har row me bada number baayein aur uski supporting line daayein.
    document.getElementById('ops-recap-table').innerHTML = `
      <div class="sub-row">
        <span class="recap-text"><span class="recap-label">Today Logged</span><span class="recap-sub">${plural(data.todayCount, 'session')} logged today</span></span>
        <strong>${formatDuration(data.todayMinutes)}</strong>
      </div>
      <div class="sub-row">
        <span class="recap-text"><span class="recap-label">Top Subject (7d)</span><span class="recap-sub">${topSubj ? `${formatDuration(topSubj.weekMinutes)} this week` : 'No sessions this week yet'}</span></span>
        <strong>${topSubj ? esc(topSubj.name) : '&mdash;'}</strong>
      </div>
      <div class="sub-row">
        <span class="recap-text"><span class="recap-label">Weakest Confidence</span><span class="recap-sub">${weakSubj ? `${weakSubj.avgConfidence.toFixed(1)}/5 across ${plural(weakSubj.count, 'session')}` : 'Nothing logged yet'}</span></span>
        <strong>${weakSubj ? esc(weakSubj.name) : '&mdash;'}</strong>
      </div>
    `;

    fitRecapFigures();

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
              <p>${formatDuration(s.totalMinutes)} total • ${plural(s.count, 'session')} • ${s.daysSince === 0 ? 'Today' : `${s.daysSince}d ago`}</p>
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

