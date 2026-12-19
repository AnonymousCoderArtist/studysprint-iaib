/* StudySprint: study assistant aur Gemini.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  // 10. Study assistant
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
      return `${subj.name}: ${plural(subj.count, 'session')}, ${formatDuration(subj.totalMinutes)} total (${formatDuration(subj.weekMinutes)} this week), avg confidence ${subj.avgConfidence.toFixed(1)}/5, last studied ${subj.daysSince === 0 ? 'today' : `${subj.daysSince}d ago`}.`;
    }
    if (q.includes('weak') || q.includes('lowest') || q.includes('conf')) {
      const w = data.weakestSubject;
      return `Weakest subject by confidence: ${w.name} at ${w.avgConfidence.toFixed(1)}/5 across ${plural(w.count, 'session')} (${formatDuration(w.totalMinutes)} total).`;
    }
    if (q.includes('week') || q.includes('goal') || q.includes('hour')) {
      return `Last 7 days: ${formatDuration(data.weekMinutes)} across ${plural(data.weekCount, 'session')} (${data.goalPct}% of your ${settings.weeklyGoalHours}h goal).`;
    }
    if (q.includes('today')) return `Today: ${formatDuration(data.todayMinutes)} across ${plural(data.todayCount, 'session')}.`;
    if (q.includes('streak')) return `Current study streak: ${data.streak} consecutive day(s).`;
    if (q.includes('revise') || q.includes('next')) return data.alerts[0] ? data.alerts[0].text : 'Keep up your study streak!';
    return `Saved data: ${plural(sessions.length, 'session')}, ${formatDuration(data.totalMinutes)} total, ${data.streak}d streak, weakest subject ${data.weakestSubject.name} (${data.weakestSubject.avgConfidence.toFixed(1)}/5).`;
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

  // 10b. Chat reveal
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

  // 10c. Gemini (optional). No key: the offline answer above is the whole assistant.
  // With a key: the question goes to Gemini with the student's own numbers as context,
  // and any failure says what went wrong and then falls back to the offline answer.
  const GEMINI_KEY_STORE = 'studysprint.gemini_key_v1';
  // Model ids retire: gemini-2.0-flash was shut down on 1 June 2026, which is what a 404
  // means here. Flash-Lite is the class with the most generous free tier, and 3.1 is the
  // older of the two lite models still served, so it is the one to ask for first.
  const GEMINI_MODELS = ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite'];
  const geminiUrl = (model) => 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent';

  function geminiKey() {
    try { return localStorage.getItem(GEMINI_KEY_STORE) || ''; } catch (err) { return ''; }
  }

  function geminiContext() {
    const d = computeAnalytics();
    return JSON.stringify({
      goalHours: settings.weeklyGoalHours,
      weekMinutes: d.weekMinutes,
      weekSessions: d.weekCount,
      todayMinutes: d.todayMinutes,
      streakDays: d.streak,
      exam: settings.examName || null,
      examDaysLeft: d.examDaysLeft,
      weakestSubject: d.weakestSubject ? { name: d.weakestSubject.name, confidence: Number(d.weakestSubject.avgConfidence.toFixed(1)) } : null,
      subjects: d.subjectList.map((x) => ({ name: x.name, minutes: x.totalMinutes, sessions: x.count, confidence: Number(x.avgConfidence.toFixed(1)) }))
    });
  }

  function geminiErrorText(err) {
    if (err && err.name === 'TypeError') return 'Could not reach Gemini. Check your connection.';
    if (!err || !err.status) return 'Gemini sent back something unreadable.';
    if (err.status === 400 || err.status === 403) return 'Gemini rejected this key. Check it and save it again.';
    if (err.status === 404) return 'Gemini no longer serves this model, so the app needs an update.';
    if (err.status === 429) return 'Gemini is rate-limiting this key. Try again in a minute.';
    if (err.status >= 500) return 'Gemini is having trouble right now.';
    return `Gemini returned ${err.status}.`;
  }

  async function askGemini(question) {
    const key = geminiKey();
    const prompt = 'You are StudySprint, a study planner assistant for a school student. '
      + 'Answer in two short sentences at most, using only these saved numbers: ' + geminiContext() + '. '
      + 'If the numbers do not cover the question, say what is missing. Question: ' + question;
    let res = null;
    for (let i = 0; i < GEMINI_MODELS.length; i += 1) {
      res = await fetch(geminiUrl(GEMINI_MODELS[i]), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: 220 }
        })
      });
      // Only a missing model falls through to the next one; a bad key or a rate limit is final.
      if (res.ok || res.status !== 404) break;
    }
    if (!res.ok) {
      const detail = await res.json().catch(() => null);
      const err = new Error((detail && detail.error && detail.error.message) || 'HTTP ' + res.status);
      err.status = res.status;
      throw err;
    }
    const data = await res.json();
    const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
    const text = (parts || []).map((p) => p.text || '').join('').trim();
    if (!text) { const err = new Error('empty response'); err.status = 0; throw err; }
    return text;
  }

  function askAssistant(q) {
    if (!q.trim()) return;
    bubbleIn(pushMsg(q, true));
    const offline = answerQuestion(q);
    const typing = typingRow();
    const settle = (answer) => {
      typing.remove();
      bubbleIn(pushMsg(answer, false));
    };
    if (!geminiKey()) {
      if (!window.gsap || reducedMotion()) { typing.remove(); bubbleIn(pushMsg(offline, false)); return; }
      setTimeout(() => settle(offline), 460);
      return;
    }
    askGemini(q).then((answer) => {
      settle(answer);
      keyStatus('Answered by Gemini.', false);
    }).catch((err) => {
      settle(geminiErrorText(err) + ' Here is the answer from your saved sessions: ' + offline);
      keyStatus(geminiErrorText(err), true);
    });
  }
  // 10d. Key field: stored in this browser only, never in the repo.
  const keyToggle = document.getElementById('ai-key-toggle');
  const keyPanel = document.getElementById('ai-key-panel');
  const keyInput = document.getElementById('ai-key-input');
  const keyLabel = document.getElementById('ai-key-label');
  const keyStatusEl = document.getElementById('ai-key-status');
  const keyClear = document.getElementById('ai-key-clear');

  function keyStatus(msg, bad) {
    if (!keyStatusEl) return;
    keyStatusEl.textContent = msg || '';
    keyStatusEl.classList.toggle('is-bad', !!bad);
  }

  function syncKeyUI() {
    const has = !!geminiKey();
    if (keyLabel) keyLabel.textContent = has ? 'Gemini connected' : 'Connect Gemini';
    if (keyToggle) keyToggle.classList.toggle('is-on', has);
    if (keyClear) keyClear.hidden = !has;
    if (keyInput && has && !keyInput.value) keyInput.placeholder = 'Key saved on this device';
  }

  if (keyToggle && keyPanel) {
    keyToggle.addEventListener('click', () => {
      const open = keyPanel.hidden;
      keyPanel.hidden = !open;
      keyToggle.setAttribute('aria-expanded', String(open));
      if (open && keyInput) keyInput.focus();
    });
    document.getElementById('ai-key-save').addEventListener('click', () => {
      const v = (keyInput.value || '').trim();
      if (v.length < 20) { keyStatus('That does not look like a Gemini key.', true); return; }
      try { localStorage.setItem(GEMINI_KEY_STORE, v); } catch (err) { keyStatus('This browser will not let the app save the key.', true); return; }
      keyInput.value = '';
      keyPanel.hidden = true;
      keyToggle.setAttribute('aria-expanded', 'false');
      syncKeyUI();
      keyStatus('Key saved on this device. Ask a question to use it.', false);
    });
    keyClear.addEventListener('click', () => {
      try { localStorage.removeItem(GEMINI_KEY_STORE); } catch (err) { /* nothing to clear */ }
      keyInput.value = '';
      syncKeyUI();
      keyStatus('Key removed. The assistant is back to your saved sessions.', false);
    });
    syncKeyUI();
  }

  document.querySelectorAll('[data-ask]').forEach((b) => b.addEventListener('click', () => askAssistant(b.dataset.ask)));
  document.getElementById('assistant-form').addEventListener('submit', (e) => { e.preventDefault(); askAssistant(assistantInput.value); assistantInput.value = ''; });
  document.getElementById('assistant-clear-btn').addEventListener('click', () => { assistantFeed.innerHTML = assistantFeed.firstElementChild.outerHTML; });

