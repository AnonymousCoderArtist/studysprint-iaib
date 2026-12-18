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
    stUpdateAll();
  }

  // Reference ke asli hisaab par arch reveal: 7 SVG circles + clip-path wala
  // circle. Circles sirf paint hain; asli reveal hole ka circle hai jo neeche
  // se khulta hai. App me scroll-pin wala section nahi hai, isliye progress
  // click ke transition tween se aata hai - maths wahi hai.
  const ARCH_LAYER_COUNT = 7;
  const ARCH_COLORS = ['#141415', '#C4D0C8', '#F3EFE3', '#BBEBFB', '#C4D0C8', '#F76A56', '#EFE9DA'];
  let archEl = null;
  let archCircles = [];
  let archHole = null;
  let archClone = null;
  const archState = { p: 0 };
  let archBusy = false;
  const reducedMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function buildArch() {
    if (archEl) return;
    archEl = document.createElement('div');
    archEl.className = 'arch-transition';
    archEl.setAttribute('aria-hidden', 'true');
    const circles = Array.from({ length: ARCH_LAYER_COUNT }, () => '<circle cx="50%" cy="100%" r="0"></circle>').join('');
    archEl.innerHTML = `
      <svg class="reveal-layers" aria-hidden="true">
        <defs>
          <mask id="arch-hole" maskUnits="userSpaceOnUse">
            <rect x="0" y="0" width="100%" height="100%" fill="#FFFFFF"></rect>
            <circle class="arch-hole" cx="50%" cy="100%" r="0" fill="#000000"></circle>
          </mask>
        </defs>
        <g mask="url(#arch-hole)">
          ${circles}
        </g>
      </svg>`;
    document.body.appendChild(archEl);
    archCircles = [...archEl.querySelectorAll('.reveal-layers g circle')];
    archHole = archEl.querySelector('.arch-hole');
  }

  // Ja raha page transition ke dauraan jaisa tha waisa hi neeche dikhta rahe;
  // overlay uski ek snapshot copy rakhta hai, koi apna background nahi.
  function snapshotOutgoing() {
    const shell = document.querySelector('.app-shell');
    if (!shell) return;
    if (archClone) { archClone.remove(); archClone = null; }
    const box = shell.getBoundingClientRect();
    const copy = shell.cloneNode(true);
    copy.removeAttribute('id');
    copy.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
    copy.querySelectorAll('[tabindex]').forEach((n) => n.setAttribute('tabindex', '-1'));
    // Wrapper viewport ke size ka hai (mask ka centre viewport ke bottom par
    // ho), page apni asli jagah aur apni poori height par uske andar.
    copy.style.position = 'absolute';
    copy.style.left = `${box.left}px`;
    copy.style.top = `${box.top}px`;
    copy.style.width = `${box.width}px`;
    copy.style.height = `${box.height}px`;
    const wrap = document.createElement('div');
    wrap.className = 'arch-outgoing';
    wrap.setAttribute('aria-hidden', 'true');
    wrap.appendChild(copy);
    // Abhi document me nahi daal rahe: applyView document-wide classes
    // toggle karta hai, jo clone ko bhi badal deta tha. Insert baad me.
    archClone = wrap;
  }

  // Reference ke constants, exactly isi order me.
  function archMetrics() {
    const viewportWidth = Math.max(1, window.innerWidth);
    const viewportHeight = Math.max(1, window.innerHeight);
    const layerSpacing = Math.max(viewportWidth * 0.06875, 48);
    const finalLayerIndex = archCircles.length - 1;
    const fullCoverRadius = Math.hypot(viewportWidth / 2, viewportHeight) + 2;
    const outerLayerMaxRadius = fullCoverRadius + finalLayerIndex * layerSpacing;
    const finalLayerStartProgress = (finalLayerIndex * layerSpacing) / outerLayerMaxRadius;
    const revealEntryOffset = viewportHeight * 0.9;
    const pinScrollDistance = revealEntryOffset / (1 - finalLayerStartProgress);
    return {
      viewportHeight, layerSpacing, finalLayerIndex, fullCoverRadius,
      outerLayerMaxRadius, finalLayerStartProgress, revealEntryOffset, pinScrollDistance
    };
  }

  function paintArch(p, m) {
    const outerLayerRadius = m.outerLayerMaxRadius * p;
    archCircles.forEach((layer, index) => {
      layer.setAttribute('r', String(Math.max(0, outerLayerRadius - index * m.layerSpacing)));
    });
    const finalLayerRadius = Math.max(0, outerLayerRadius - m.finalLayerIndex * m.layerSpacing);
    // Hole ka centre wahi hai jahan rings ka centre: bottom centre. Isliye
    // andar wala radius aur hole ka radius ek hi number hain, aur naya screen
    // hamesha hole ko poora bharta hai - koi khaali cream ring nahi.
    const clipCenterY = m.viewportHeight;
    archHole.setAttribute('r', String(finalLayerRadius));
    archHole.setAttribute('cy', `${clipCenterY}px`);
    // Purana page bhi isi circle ke bahar hi rehta hai, isliye hole me sirf
    // naya page dikhta hai aur baaki screen par kuch paint nahi hota.
    if (archClone) archClone.style.setProperty('--hole', `${finalLayerRadius}px`);
    return { finalLayerRadius, clipCenterY };
  }

  // Ek hi baar khulta hai: rings neeche se phailti hain aur naya screen
  // andar wale circle me pehle se hota hai. Ring wapas nahi sikudti.
  function playArch(mid) {
    buildArch();
    const m = archMetrics();
    archBusy = true;
    snapshotOutgoing();
    archState.p = 0.06;
    paintArch(archState.p, m);
    archEl.classList.add('is-on');
    mid();
    // Purana page ab document me: view switch ke baad, taaki clone par
    // applyView ka koi asar na pade.
    if (archClone) archEl.insertBefore(archClone, archEl.firstChild);
    gsap.timeline()
      .to(archState, {
        p: 1, duration: 0.85, ease: 'power2.inOut',
        onUpdate: () => paintArch(archState.p, m)
      })
      .add(() => {
        // Aakhri frame pehle paint hone do, phir snapshot aur overlay hatao -
        // warna handover par frame apni jagah par koodta dikhta hai.
        requestAnimationFrame(() => requestAnimationFrame(() => {
          archEl.classList.remove('is-on');
          if (archClone) { archClone.remove(); archClone = null; }
          archBusy = false;
        }));
      });
  }

  // Doosra transition: noodle wipe - 4 wavy bands jo screen cover karke
  // wapas khulti hain (e470556 se waisa hi wapas).
  let noodleEl = null;
  const noodles = [];
  let noodleBusy = false;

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
    const width = Math.max(1, window.innerWidth);
    const height = Math.max(1, window.innerHeight);
    noodleEl.style.left = '0px';
    noodleEl.style.top = '0px';
    noodleEl.style.width = `${width}px`;
    noodleEl.style.height = `${height}px`;
    const svg = noodleEl.querySelector('svg');
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
    svg.setAttribute('width', width);
    svg.setAttribute('height', height);
    layoutNoodles(width, height);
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
      // Naya page pehle se neeche painted hai, isliye overlay hatne par kuch
      // hilta nahi - do frame ka wahi intezaar.
      requestAnimationFrame(() => requestAnimationFrame(() => {
        noodleEl.classList.remove('is-on');
        noodleBusy = false;
      }));
    });
  }

  // Dono transitions baari-baari, tay order me: pehla move noodle, agla arch,
  // phir noodle. Session ke andar yaad rehta hai, reload par dobara noodle se.
  let lastTransition = null;

  function navigateTo(view, opts) {
    if (!document.getElementById(`view-${view}`)) return;
    const current = document.querySelector('.dash-view.active');
    const same = current && current.id === `view-${view}`;
    if (same || archBusy || noodleBusy || reducedMotion() || !window.gsap) {
      applyView(view, opts);
      return;
    }
    const style = lastTransition === 'noodle' ? 'arch' : 'noodle';
    lastTransition = style;
    if (style === 'noodle') playNoodle(() => applyView(view, opts));
    else playArch(() => applyView(view, opts));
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

