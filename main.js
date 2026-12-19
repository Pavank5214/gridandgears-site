// Grid & Gears / RYDEX ONE: scroll storytelling. The page still reads top to bottom without JS.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const NAV_H = 56;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- reveal on scroll ----------
  const reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !reduce) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); countUp(e.target); }
    }), { threshold: 0.15 });
    reveals.forEach((el) => io.observe(el));
  } else reveals.forEach((el) => el.classList.add('in'));

  function countUp(el) {
    const b = el.querySelector && el.querySelector('b[data-count]');
    if (!b || reduce) return;
    const end = parseFloat(b.dataset.count), dec = +(b.dataset.dec || 0);
    const suffix = b.textContent.replace(/[\d.]+/, '');
    const t0 = performance.now(), dur = 1100;
    const step = (t) => {
      const k = clamp((t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      b.textContent = (end * e).toFixed(dec) + suffix;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  // ---------- frame-sequence scrubbers ----------
  const SEQ = {
    twist: { last: 70, done: 0.85 },                 // seats at frame 31, locks at 61
    exploded: { last: 70, done: 0.72, labelsFrom: 44 },
  };
  const scrubs = [];
  fetch('assets/seq/seq.json').then((r) => r.json()).then((meta) => {
    $$('.scrub[data-seq]').forEach((sec) => {
      const name = sec.dataset.seq, m = meta[name], cfg = SEQ[name];
      if (!m) return;
      const canvas = $('canvas', sec), ctx = canvas.getContext('2d');
      canvas.width = m.w; canvas.height = m.h;
      const box = $('.callout-box', sec);
      if (box) box.style.setProperty('--ar', (m.w / m.h).toFixed(4));
      const imgs = new Array(m.frames + 1);
      let loading = false, drawn = -1;
      const load = (i) => new Promise((res) => {
        const im = new Image(); im.decoding = 'async';
        im.onload = () => { imgs[i] = im; res(); }; im.onerror = res;
        im.src = `assets/seq/${name}/${String(i).padStart(3, '0')}.webp`;
      });
      const loadAll = async () => {
        if (loading) return; loading = true;
        const order = [1, cfg.last];                 // ends first, then fill in coarse-to-fine
        for (let s = 16; s >= 1; s = s >> 1) for (let i = 1; i <= cfg.last; i += s) if (!order.includes(i)) order.push(i);
        for (let k = 0; k < order.length; k += 6) {
          await Promise.all(order.slice(k, k + 6).map(load));
          drawn = -1; s.update();
        }
      };
      const nearest = (f) => { for (let d = 0; d < cfg.last; d++) { if (imgs[f - d]) return f - d; if (imgs[f + d]) return f + d; } return 0; };

      // callouts (exploded)
      let cos = [];
      const layer = $('.callouts', sec);
      if (layer && m.callouts) cos = m.callouts.map((c) => {
        const el = document.createElement('div'); el.className = 'co ' + c.side;
        el.style.setProperty('--o', c.side === 'L' ? '100%' : '0%');
        const short = { '1.75\u2033 AMOLED display': 'Display', 'Twist-lock plate': 'Lock plate', 'Compass sensor': 'Compass' }[c.text] || c.text;
        el.innerHTML = `<i></i><b><span class="long">${c.text}</span><span class="short">${short}</span></b>`; layer.appendChild(el); return el;
      });
      const placeCallouts = (f) => {
        if (!cos.length) return;
        const W = box.clientWidth, H = box.clientHeight, row = m.labels[f];
        const g = Math.max(40, Math.min(170, (box.parentElement.clientWidth - W) / 2 - 2));
        cos.forEach((el, k) => {
          const r = row && row[k];
          const on = r && f >= cfg.labelsFrom + k * 2;
          el.classList.toggle('on', !!on);
          if (!r) return;
          const y = r[1] * H;
          if (el.classList.contains('L')) { const x = r[2] * W - 12; el.style.left = -g + 'px'; el.style.width = (x + g) + 'px'; el.style.top = y + 'px'; }
          else { const x = r[3] * W + 12; el.style.left = x + 'px'; el.style.width = (W + g - x) + 'px'; el.style.top = y + 'px'; }
        });
      };

      const steps = $$('.stepper > span', sec), bar = $('.scrub-bar', sec);
      const s = {
        sec,
        near() { const r = sec.getBoundingClientRect(); return r.top < innerHeight * 2.5 && r.bottom > -innerHeight; },
        update() {
          const r = sec.getBoundingClientRect();
          const p = sec.classList.contains('static') ? 1 : clamp((NAV_H - r.top) / (r.height - (innerHeight - NAV_H)));
          if (!loading && s.near()) loadAll();
          const f = 1 + Math.round(clamp(p / cfg.done) * (cfg.last - 1));
          const g = nearest(f);
          if (g && g !== drawn) { ctx.clearRect(0, 0, m.w, m.h); ctx.drawImage(imgs[g], 0, 0, m.w, m.h); drawn = g; }
          placeCallouts(f);
          steps.forEach((sp) => sp.classList.toggle('on', p >= +sp.dataset.from && p < +sp.dataset.to));
          if (bar) bar.style.setProperty('--p', clamp(p / cfg.done).toFixed(3));
        },
      };
      if (reduce) { sec.classList.add('static'); loadAll(); }
      scrubs.push(s); s.update();
    });
  }).catch(() => {});

  // ---------- screens: scroll story (wide screens) or tap grid ----------
  const screens = $('#screens');
  const chips = $$('.screen-chip');
  const A = $('#screenA'), B = $('#screenB'), title = $('#screenTitle'), cap = $('#screenCaption');
  let cur = 0, front = A, back = B;
  const scrolly = () => screens.classList.contains('scrolly');
  const setMode = () => screens.classList.toggle('scrolly', !reduce && innerWidth > 900 && innerHeight > 620);
  setMode();
  chips.forEach((c) => { const i = new Image(); i.src = `assets/${c.dataset.img}.webp`; });   // warm the cache
  function show(i) {
    if (i === cur) return; cur = i;
    const c = chips[i];
    chips.forEach((x) => x.classList.toggle('active', x === c));
    title.textContent = c.textContent.trim(); cap.textContent = c.dataset.cap;
    back.onload = () => { back.classList.add('show'); front.classList.remove('show'); back.alt = `RYDEX ONE showing ${title.textContent.toLowerCase()}`; front.alt = ''; [front, back] = [back, front]; };
    back.src = `assets/${c.dataset.img}.webp`;
    if (back.complete && back.naturalWidth) back.onload();
  }
  chips.forEach((c, i) => c.addEventListener('click', () => {
    if (scrolly()) {
      const r = screens.getBoundingClientRect(), span = r.height - (innerHeight - NAV_H);
      scrollTo({ top: scrollY + r.top - NAV_H + span * ((i + 0.5) / chips.length), behavior: reduce ? 'auto' : 'smooth' });
    } else show(i);
  }));
  function updateScreens() {
    if (!scrolly()) return;
    const r = screens.getBoundingClientRect();
    const p = clamp((NAV_H - r.top) / (r.height - (innerHeight - NAV_H)));
    show(Math.min(chips.length - 1, Math.floor(p * chips.length)));
  }

  // ---------- hero parallax, nav progress, active link ----------
  const hero = $('.hero'), navBar = $('.nav-progress');
  const links = $$('.nav nav a[href^="#"]').map((a) => [a, $(a.getAttribute('href'))]).filter(([, t]) => t);
  function updateChrome() {
    const h = document.documentElement;
    navBar.style.setProperty('--p', (scrollY / (h.scrollHeight - innerHeight)).toFixed(4));
    if (!reduce) hero.style.setProperty('--hp', clamp(scrollY / innerHeight).toFixed(3));
    let on = null;
    links.forEach(([a, t]) => { const r = t.getBoundingClientRect(); if (r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.4) on = a; });
    links.forEach(([a]) => a.classList.toggle('on', a === on));
  }

  let ticking = false;
  const frame = () => { ticking = false; updateChrome(); updateScreens(); scrubs.forEach((s) => s.update()); };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', () => { setMode(); onScroll(); });
  frame();

  const y = $('#year'); if (y) y.textContent = String(new Date().getFullYear());
})();
