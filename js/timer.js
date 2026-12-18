/* StudySprint: clock, dial aur focus timer.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  // 9. Clock aur focus timer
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

  // DASHBOARD DIAL (FOCUS TIMING CARD)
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

  const lockNoteEl = document.getElementById('timer-lock-note');
  function lockNote(msg) {
    if (!lockNoteEl) return;
    lockNoteEl.textContent = msg || '';
    lockNoteEl.hidden = !msg;
  }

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
    syncLockHref();
    lockNote('');
    startSprint();
    let handedOff = false;
    const mark = () => { handedOff = true; };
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

