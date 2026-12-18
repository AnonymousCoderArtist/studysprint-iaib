'use strict';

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

  function makeWipe(cover) {
    const state = { p: 0 };
    return function wipe(setContent) {
      if (!cover || !window.gsap || reducedMotion()) {
        if (setContent) setContent();
        if (cover) { cover.hidden = true; cover.style.filter = ''; cover.style.clipPath = ''; }
        return;
      }
      cover.hidden = false;
      // Gooey edge: app ka #goo filter, phir halka blur.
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

  // 14. Entrance: pehla render seedha screen par, koi loader nahi
  requestAnimationFrame(() => {
    resetSessionForm();
    renderFolderField();
    updateTimerUI();
    requestAnimationFrame(() => {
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
    });
  });
