/* StudySprint: quiz bank.
   app.js se alag kiya gaya hissa; index.html ise order me load karta hai. */

'use strict';

  function fmtMath(str) {
    let s = esc(String(str));
    for (let pass = 0; pass < 6; pass++) {
      const before = s;
      s = s.replace(/\\sqrt\{([^{}]*)\}/g, (m, r) =>
        `<span class="msqrt"><span class="mroot">\u221a</span><span class="mrad">${r}</span></span>`);
      s = s.replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, (m, n, d) =>
        `<span class="mfrac"><span class="mnum">${n}</span><span class="mden">${d}</span></span>`);
      if (s === before) break;
    }
    return s
      .replace(/\+\/-/g, '\u00b1')
      .replace(/\^(-?\d+|[a-zA-Z])/g, '<sup>$1</sup>')
      .replace(/_([0-9a-zA-Z])/g, '<sub>$1</sub>');
  }

  const QUIZ_BANK = {
    'Algebra & Quadratics': [
      {
        q: 'The roots of x^2 - 5x + 6 = 0 are',
        o: ['2 and 3', '-2 and -3', '1 and 6', '-1 and -6'],
        a: 0,
        why: 'Factorise: two numbers that multiply to 6 and add to 5 are 2 and 3, so (x - 2)(x - 3) = 0, giving x = 2 or x = 3.'
      },
      {
        q: 'If a and b are the roots of 2x^2 - 7x + 3 = 0, then a + b equals',
        o: ['7/2', '-7/2', '3/2', '7/3'],
        a: 0,
        why: 'For ax^2 + bx + c = 0 the sum of roots is \\frac{-b}{a}. Here a = 2, b = -7, so a + b = \\frac{-(-7)}{2} = \\frac{7}{2}.'
      },
      {
        q: 'The equation x^2 + kx + 9 = 0 has equal roots. The value of k is',
        o: ['+/-6', '+/-3', '+/-9', '+/-12'],
        a: 0,
        why: 'Equal roots means the discriminant is zero: k^2 - 4(1)(9) = 0, so k^2 = 36 and k = +/-6.'
      },
      {
        q: 'The nature of the roots of 3x^2 - 4x + 5 = 0 is',
        o: ['Two distinct real roots', 'Two equal real roots', 'No real roots', 'Exactly one real root'],
        a: 2,
        why: 'Discriminant = b^2 - 4ac = (-4)^2 - 4(3)(5) = 16 - 60 = -44. A negative discriminant means no real roots.'
      },
      {
        q: 'One root of x^2 - 6x + c = 0 is twice the other. Then c equals',
        o: ['8', '4', '12', '16'],
        a: 0,
        why: 'Let the roots be r and 2r. Sum = 3r = 6, so r = 2 and the roots are 2 and 4. Product = c = 2 x 4 = 8.'
      }
    ],
    'Optics & Lenses': [
      {
        q: 'An object is 30 cm in front of a concave mirror of focal length 15 cm. The image is formed',
        o: ['30 cm in front of the mirror, same size and inverted',
            '15 cm in front of the mirror, magnified and inverted',
            '30 cm behind the mirror, virtual and erect',
            '60 cm in front of the mirror, magnified and inverted'],
        a: 0,
        why: 'Mirror formula 1/v + 1/u = 1/f with u = -30 cm and f = -15 cm gives 1/v = 1/(-15) - 1/(-30) = -1/30, so v = -30 cm: the image is 30 cm in front of the mirror. Magnification m = -v/u = -(-30)/(-30) = -1, so it is the same size and inverted.'
      },
      {
        q: 'A convex lens of focal length 20 cm forms a real image at 60 cm. The object distance is',
        o: ['30 cm', '20 cm', '15 cm', '40 cm'],
        a: 0,
        why: '1/v - 1/u = 1/f with v = +60 cm and f = +20 cm gives 1/u = 1/60 - 1/20 = -2/60 = -1/30, so u = -30 cm: the object is 30 cm in front of the lens.'
      },
      {
        q: 'The power of a concave lens of focal length 25 cm is',
        o: ['-4 D', '+4 D', '-0.25 D', '+0.25 D'],
        a: 0,
        why: 'P = 1/f in metres. f = -25 cm = -0.25 m, so P = 1/(-0.25) = -4 D. A concave (diverging) lens always has negative power.'
      },
      {
        q: 'The critical angle for a glass-air interface with refractive index 1.5 is about',
        o: ['41.8 degrees', '48.6 degrees', '30.0 degrees', '60.0 degrees'],
        a: 0,
        why: 'sin C = \\frac{1}{n} = \\frac{1}{1.5} = 0.667, so C = sin^-1(0.667) which is about 41.8 degrees.'
      },
      {
        q: 'An object is 5 cm from a convex lens of focal length 10 cm. The image is',
        o: ['10 cm on the same side as the object, virtual and erect, twice the size',
            '10 cm on the other side, real and inverted, twice the size',
            '20 cm on the same side, virtual and erect, four times the size',
            '30 cm on the other side, real and inverted, six times the size'],
        a: 0,
        why: '1/v - 1/u = 1/f with u = -5 cm and f = +10 cm gives 1/v = 1/10 + 1/(-5) = -1/10, so v = -10 cm: the image is 10 cm on the same side, virtual. m = v/u = -10/-5 = +2, so it is erect and twice the size.'
      }
    ]
  };

  // time, but the order has to be identical on every reload.
  function seedFrom(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function seededRandom(seed) {
    let a = seed;
    return function next() {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffleBank(bank) {
    Object.keys(bank).forEach((topic) => {
      bank[topic] = bank[topic].map((item, qi) => {
        const rnd = seededRandom(seedFrom(`${topic}#${qi}`));
        const order = item.o.map((_, i) => i);
        for (let i = order.length - 1; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1));
          const tmp = order[i];
          order[i] = order[j];
          order[j] = tmp;
        }
        return { ...item, o: order.map((i) => item.o[i]), a: order.indexOf(item.a) };
      });
    });
  }

  shuffleBank(QUIZ_BANK);

  let quiz = null;

  function topicRows() {
    const today = getTodayStr();
    const map = new Map();

    sessions.forEach((s) => {
      const topic = (s.topic || '').trim();
      if (!topic) return;
      const row = map.get(topic) || { topic, subject: s.subject, minutes: 0, count: 0, confSum: 0, lastDate: s.date };
      row.subject = s.subject;
      row.minutes += s.minutes;
      row.count++;
      row.confSum += s.confidence;
      if (s.date > row.lastDate) row.lastDate = s.date;
      map.set(topic, row);
    });

    return [...map.values()].map((row) => {
      const rated = recallStore[row.topic];
      const conf = rated && Number.isFinite(rated.value) ? rated.value : row.confSum / row.count;
      const note = noteStore[row.topic];
      return {
        ...row,
        conf,
        daysSince: diffDays(row.lastDate, today),
        hasNote: !!(note && note.body && note.body.trim())
      };
    }).sort((a, b) => (a.lastDate < b.lastDate ? 1 : a.lastDate > b.lastDate ? -1 : b.minutes - a.minutes));
  }

  function confDot(conf) {
    const band = Math.min(5, Math.max(1, Math.round(conf)));
    return `c${band}`;
  }


