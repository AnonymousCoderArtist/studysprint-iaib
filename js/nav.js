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

  function navigateTo(view, opts) {
    if (!document.getElementById(`view-${view}`)) return;
    const current = document.querySelector('.dash-view.active');
    const same = current && current.id === `view-${view}`;
    // Ek hi transition: neeche se khulti hui arch reveal.
    if (same || archBusy || reducedMotion() || !window.gsap) {
      applyView(view, opts);
      return;
    }
    playArch(() => applyView(view, opts));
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

