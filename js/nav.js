/* StudySprint: views aur transitions.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  // 5. Navigation aur transitions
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
    // Welcome line sirf dashboard par: shell par flag, CSS baaki screens par chhupa deta hai.
    const frame = document.querySelector('.app-frame');
    if (frame) frame.classList.toggle('on-dashboard', view === 'dashboard');

    if (window.gsap) {
      gsap.fromTo(
        target.querySelectorAll('.card, .split-sheet-shell, .int-card'),
        { y: 12, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.38, stagger: 0.04, ease: 'power3.out', clearProps: 'transform' }
      );
    }
    refreshIcons();
    if (view === 'history') requestAnimationFrame(updateHistoryCue);
    if (view === 'categories') requestAnimationFrame(() => renderFolderField());
    // view is on screen.
    if (view === 'notes') requestAnimationFrame(() => { sizeShortStage(); syncShortDeck(); });
    if (view !== 'subjects') closeSubjectDetail();
    if (opts && typeof opts.after === 'function') requestAnimationFrame(opts.after);
    window.scrollTo({ top: 0, behavior: 'auto' });
    stSplit(target);
    stReplay(target);
    stQueueSettle();
  }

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

  // Poori screen, edge to edge: rings screen ke bottom centre se ugte hain.
  function pebbleMetrics() {
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    const fullCover = Math.hypot(width / 2, height) + 2;
    const band = fullCover / pebbleRings.length;
    return { left: 0, top: 0, width, height, band, fullCover };
  }

  // Har ring ek moti patti hai aur pattiyan ek doosre se sati hui hain, isliye
  // beech me koi gap nahi bachta. p = 1 par sabse andar wali patti ka inner
  // radius zero ho jata hai, yaani screen poora bhar jata hai.
  function paintPebble(p) {
    pebbleRings.forEach((ring, i) => {
      const outer = Math.max(0, p * (pebbleOuter - i * pebbleBand));
      ring.style.width = `${(outer * 2).toFixed(1)}px`;
      ring.style.height = `${(outer * 2).toFixed(1)}px`;
      ring.style.transform = 'translate(-50%, -50%)';
      ring.style.borderWidth = `${pebbleBand.toFixed(1)}px`;
    });
  }

  function playPebble(mid) {
    buildPebble();
    const m = pebbleMetrics();
    pebbleEl.style.left = `${m.left}px`;
    pebbleEl.style.top = `${m.top}px`;
    pebbleEl.style.width = `${m.width}px`;
    pebbleEl.style.height = `${m.height}px`;
    pebbleBand = m.band;
    pebbleOuter = m.fullCover;
    pebbleBusy = true;
    pebbleState.p = 0;
    paintPebble(0);
    pebbleEl.classList.add('is-on');
    gsap.timeline()
      .to(pebbleState, {
        p: 1, duration: 0.8, ease: 'power2.in',
        onUpdate: () => paintPebble(pebbleState.p)
      })
      .add(() => { mid(); })
      .to(pebbleState, {
        p: 0, duration: 0.9, ease: 'power2.out',
        onUpdate: () => paintPebble(pebbleState.p)
      })
      .add(() => {
        pebbleEl.classList.remove('is-on');
        pebbleBusy = false;
      });
  }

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

  // Pehla view dashboard hota hai, isliye welcome line load par hi lag jati hai.
  {
    const frame = document.querySelector('.app-frame');
    if (frame) frame.classList.add('on-dashboard');
  }

  document.querySelectorAll('[data-nav]').forEach((b) => {
    b.addEventListener('click', () => {
      if (b.dataset.nav === 'add' && !document.getElementById('edit-session-id').value && !document.getElementById('f-date').value) {
        document.getElementById('f-date').value = getTodayStr();
      }
      navigateTo(b.dataset.nav);
    });
  });

  // 5b. More screens sheet (phone only)
  const moreBtn = document.getElementById('m-more-btn');
  const moreSheet = document.getElementById('m-more-backdrop');
  function closeMoreSheet() {
    if (!moreSheet || moreSheet.hidden) return;
    moreSheet.hidden = true;
    if (moreBtn) moreBtn.setAttribute('aria-expanded', 'false');
  }
  if (moreBtn && moreSheet) {
    moreBtn.addEventListener('click', () => {
      moreSheet.hidden = !moreSheet.hidden;
      moreBtn.setAttribute('aria-expanded', String(!moreSheet.hidden));
    });
    moreSheet.addEventListener('click', (ev) => {
      if (ev.target === moreSheet || ev.target.closest('[data-nav]')) closeMoreSheet();
    });
  }

