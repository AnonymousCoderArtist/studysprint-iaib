/* StudySprint: folder field aur tier fan.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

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

  const TIER_SLOTS = {
    '0L': { tier: 'weak',     label: 'NEEDS REVISION', num: '01', tone: '#F4604B' },
    '1R': { tier: 'moderate', label: 'MODERATE',       num: '02', tone: '#F7A93B' },
    '2L': { tier: 'strong',   label: 'STRONG',         num: '03', tone: '#FDE634' }
  };


  const INK = '#141415';
  const CREAM = '#F7EFE2';
  const OCHRE = '#F2B24A';
  const CORAL = '#F4604B';
  const SAGE = '#C4D0C8';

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
      const pad = fieldIsPhone ? 18 : 28;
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
      // Mouse wala hover par hi cards khol deta hai, touch wala tap par.
      row.addEventListener('pointerenter', (ev) => {
        if (hoverPointer() && ev.pointerType !== 'touch') openTierPop(row);
        else showTierFan(row);
      });
      row.addEventListener('focus', () => { if (popRow !== row) openTierPop(row); });
      row.addEventListener('click', (ev) => {
        ev.stopPropagation();
        // Tap par focus pehle hi khol deta hai; usi tap ka click use band na kare.
        if (popRow === row && performance.now() - popOpenedAt < 500) return;
        openTierPop(row);
      });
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
    const tier = row.dataset.tier;
    const tierSlug = tier === 'moderate' ? 'mod' : tier === 'strong' ? 'strong' : 'weak';
    // Chip par subject ka apna illustration, taaki hover par art dikhe, sirf naam nahi.
    el.innerHTML = names.map((n) => {
      const artKey = SUBJECT_ART_KEY[canonSubject(n.name)] || 'books';
      return `<span class="tier-fan-chip"><img class="fan-thumb" src="assets/tiers/tier-${artKey}-${tierSlug}.webp" alt="" loading="lazy" decoding="async"><span class="fan-name">${esc(n.name)}</span><span class="fan-val">${n.conf === null ? 'not started' : `${n.conf.toFixed(1)}/5`}</span></span>`;
    }).join('');
    field.appendChild(el);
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
  let popOpenedAt = 0;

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
    const base = phone ? 118 : 178;
    // Cards poore row me phailti hain, ek doosre par nahi chadhtin: har card
    // ka naam aur figure padha ja sake.
    const gap = phone ? 6 : 10;
    const avail = Math.max(200, fr.width - popLeft - 16);
    const cardW = Math.max(76, Math.min(base, Math.floor((avail - gap * (subs.length - 1)) / subs.length)));
    const artH = Math.round(cardW * (phone ? 1.7 : 1.1));
    // Desktop par cards row ke top edge se kaafi upar nikalte hain (card ki
    // height ka sirf ek tihai band ke peeche rehta hai). Phone par row ki apni
    // label chhoti hai, isliye fan poora label ke upar uthta hai. Chhoti window
    // par card upar wali heading se na takraye, isliye lift wahan clamp hota hai.
    let lift = phone ? artH + 6 : Math.round(artH * 0.66);
    const headingEl = document.querySelector('.tier-heading, .tier-headline');
    if (!phone && headingEl) {
      const room = Math.floor(r.top - headingEl.getBoundingClientRect().bottom - 28);
      if (room > 0) lift = Math.min(lift, room);
    }
    const tuck = artH - lift;
    el.style.setProperty('--cardw', `${cardW}px`);
    el.style.setProperty('--arth', `${artH}px`);
    el.style.setProperty('--tuck', `${tuck}px`);
    el.style.setProperty('--gap', `${gap}px`);
    // Itni hi chaudai jitni cards ko chahiye: do cards poore row me na phailein.
    el.style.width = `${Math.min(avail, cardW * subs.length + gap * (subs.length - 1))}px`;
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
    raisedRows = [...field.querySelectorAll(`.frow[data-i="${row.dataset.i}"]`)];
    raisedRows.forEach((el) => {
      el.dataset.z0 = el.style.zIndex;
      el.style.zIndex = '210';
      if (el !== row) el.classList.add('is-front');
    });
    row.setAttribute('aria-expanded', 'true');
    popEl = el; popRow = row; popOpenedAt = performance.now();
    requestAnimationFrame(() => el.classList.add('is-in'));
  }

  function renderPriorityTiers() {
    syncTierRows();
  }

  // Hover-capable pointer (mouse/trackpad) vs touch. Screen width se nahi,
  // input se decide hota hai.
  const hoverPointer = () => !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);

  const fieldEl = document.getElementById('folder-field');
  if (fieldEl) {
    fieldEl.addEventListener('pointerleave', (ev) => {
      // Touch par ungli uthane se bhi pointerleave aata hai; tab cards khule rehne chahiye.
      if (ev.pointerType === 'touch') return;
      hideTierFan(); closeTierPop();
    });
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

