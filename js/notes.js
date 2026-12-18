/* StudySprint: notes aur recall.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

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

    const phone = window.innerWidth <= 760;
    const nav = document.querySelector('.mobile-bottom-nav');
    const navH = phone && nav ? nav.offsetHeight + 26 : 0;
    const head = stage.querySelector('.sn-stage-head');
    const all = [...stage.querySelectorAll('.sn-card')];
    const headH = head ? head.offsetHeight : 16;
    const cardH = all.length ? Math.max(...all.map((c) => c.offsetHeight)) : 320;
    const cardTop = headH + 20;
    stage.style.setProperty('--sn-card-top', `${cardTop}px`);
    const h = cardTop + cardH + 34;
    stage.style.height = `${h}px`;
    // tab bar takes the bottom); desktop centres it in the pane.
    const maxH = pane.clientHeight - 44 - navH;
    const stickTop = phone ? 0 : Math.max(0, Math.round((Math.min(maxH, pane.clientHeight) - h) / 2));
    stage.style.top = `${stickTop}px`;
    stage.dataset.stickTop = String(stickTop);

    const n = stage.querySelectorAll('.sn-card').length || 1;
    const steps = Math.max(0, n - 2);
    const per = 150;
    pin.style.height = `${stage.offsetHeight + steps * per}px`;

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
    const stickTop = Number(stage.dataset.stickTop || 0);
    const pinTop = pinR.top - paneR.top + pane.scrollTop;
    const p = Math.min(1, Math.max(0, (pane.scrollTop - pinTop + stickTop) / total));

    // 1. enter: the cards rise into place
    const enter = Math.min(1, Math.max(0, p / 0.12));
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

    const leaves = Math.max(0, cards.length - 2);   // the last card stays
    const step = leaves ? 0.62 / leaves : 1;
    const locals = cards.map((c, i) => {
      if (i === 0 || i > leaves) return 0;
      const start = 0.3 + (i - 1) * step;
      return Math.min(1, Math.max(0, (p - start) / step));
    });

    // into the deck; the front card does the same on first scroll.
    const clamp01 = (t) => Math.min(1, Math.max(0, t));
    const startOf = (j) => (j <= 0 ? 0 : 0.3 + (j - 1) * step);

    const opac = cards.map(() => 1);
    cards.forEach((c, i) => {
      if (i === 0) return;   // the front card sits still; it only flips
      const local = locals[i];
      const lift = -local * 60;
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

    let top = 0;
    if (wantFlip) {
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

