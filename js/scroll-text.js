/* StudySprint: scroll par text.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  const stBlocks = [];
  const ST_CHIP_WORDS = new Set([
    'confidence', 'streak', 'weakest', 'weak', 'exam', 'hours', 'subjects',
    'countdown', 'untouched', 'revise', 'revision', 'sprint'
  ]);
  const ST_CHIP_ICON = '<svg class="st-chip-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.5 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.5l-5.2 2.8 1.1-5.8L3.6 9.4l5.9-.8z"/></svg>';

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
      // maths and answer text: never split them and never chip them.
      // Quiz, options aur answer text kabhi split nahi hote.
      if (el.closest('.quiz-card, .quiz-answer-card, .quiz-summary, .quiz-opt, .recall-card')) return;
      if (el.children.length) return;
      const text = el.textContent.replace(/\s+/g, ' ').trim();
      if (text.indexOf('\u2022') !== -1 || text.indexOf('|') !== -1) return;
      const words = text ? text.split(' ') : [];
      if (words.length < 6) return;
      el.dataset.stReady = '1';
      const picks = stChipPicks(words);
      el.innerHTML = words.map((w, i) => {
        const chip = picks.has(i);
        const core = w.replace(/[.,;:!?]+$/, '');
        const tail = w.slice(core.length);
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

  // Har word apni position par reveal hota hai: viewport ki reveal line cross
  // karte hi on, aur phir on hi rehta hai. Neeche se aate hue smooth, aur
  // upar scroll karke wapas aane par flicker nahi.
  function stPositional(block) {
    const de = document.scrollingElement || document.documentElement;
    const isWin = block.scroller === de;
    const sRect = isWin ? { top: 0, bottom: window.innerHeight } : block.scroller.getBoundingClientRect();
    const vTop = Math.max(sRect.top, 0);
    const vBot = Math.min(sRect.bottom, window.innerHeight);
    if (vBot <= vTop) return;
    const line = vTop + (vBot - vTop) * 0.82;
    block.words.forEach((w) => {
      if (w.classList.contains('st-on')) return;
      const r = w.getBoundingClientRect();
      // Chhupi hui view ke words (display:none) ka koi box nahi hota; unhe
      // abhi reveal nahi karna, warna view khulne par animation khatam milti hai.
      if (!r.width && !r.height) return;
      if (r.top < line) w.classList.add('st-on');
    });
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
      // Sirf tab shuru karo jab block screen par ho.
      if (!b.startedAt && b.el.getClientRects().length) b.startedAt = performance.now();
    });
    if (!stRaf) stRaf = requestAnimationFrame(stTick);
  }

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

  let stPending = 0;
  function stQueue() {
    if (stPending || stSplitting) return;
    stPending = window.setTimeout(() => {
      stPending = 0;
      stSplit(document);
      stStart(document);
      stUpdateAll();
    }, 120);
  }

  stSplit(document);
  stStart(document);
  // Scroll par har event pe naapo mat: ek frame me ek baar.
  let stScrollQueued = false;
  function stOnScroll() {
    if (stScrollQueued) return;
    stScrollQueued = true;
    requestAnimationFrame(() => { stScrollQueued = false; stUpdateAll(); });
  }
  document.addEventListener('scroll', stOnScroll, { capture: true, passive: true });
  // View badalte hi naye dikhe hue block reveal karna shuru karein.
  document.addEventListener('click', (ev) => {
    if (!ev.target.closest || !ev.target.closest('[data-nav]')) return;
    requestAnimationFrame(() => { stStart(document); stUpdateAll(); });
  }, true);
  window.addEventListener('resize', stOnScroll);
  stUpdateAll();
  new MutationObserver(stQueue).observe(document.body, { childList: true, subtree: true });

