{
  const $ = (q, el = document) => [...el.querySelectorAll(q)];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const ease = 'cubic-bezier(.22, .7, .2, 1)', spring = 'cubic-bezier(.3, 1.55, .5, 1)';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pages = $('[data-page]');

  // Page changes: three paper sheets sweep up, the page swaps behind them, and they lift away
  const box = document.querySelector('.sheets'), sheets = $('.sheets svg');
  let current = pages[0], turn = 0, hold = 0;
  const show = animate => {
    const el = document.getElementById(location.hash.slice(1) || 'home') || pages[0];
    const page = el.closest('[data-page]') || pages[0];
    const mine = ++turn;
    if (page === current && !page.hidden) {
      const smooth = animate && !still.matches ? 'smooth' : 'instant';
      if (el === page) scrollTo({ top: 0, behavior: smooth }); else el.scrollIntoView({ behavior: smooth });
      return;
    }
    const swap = () => {
      pages.forEach(p => { p.hidden = p !== page; });
      current = page;
      document.title = page.dataset.title;
      if (el === page) scrollTo({ top: 0, behavior: 'instant' }); else el.scrollIntoView({ behavior: 'instant' });
    };
    sheets.forEach(s => s.getAnimations().forEach(a => a.cancel()));
    if (!animate || still.matches) { swap(); box.style.visibility = ''; return; }
    sheets[2].querySelector('path').style.fill = getComputedStyle(page).getPropertyValue('--c');
    box.style.visibility = 'visible';
    hold = performance.now() + 1050;
    sheets.forEach((s, i) => s.animate({ transform: ['translateY(105%)', 'translateY(-16%)'] }, { duration: 560, delay: i * 90, easing: 'cubic-bezier(.6, 0, .2, 1)', fill: 'both' }));
    setTimeout(() => {
      if (mine !== turn) return;
      swap();
      hold = performance.now() + 260;
      sheets.forEach((s, i) => {
        const a = s.animate({ transform: ['translateY(-16%)', 'translateY(-112%)'] }, { duration: 620, delay: (2 - i) * 90, easing: 'cubic-bezier(.6, 0, .2, 1)', fill: 'both' });
        if (i === 0) a.onfinish = () => { if (mine === turn) box.style.visibility = ''; };
      });
    }, 780);
  };
  addEventListener('hashchange', () => show(true));
  if (location.hash) show(false);

  // Areas of work: one opens as the other closes, both sliding
  const areas = $('.areas details');
  const isOpen = d => d.open && !d.classList.contains('closing');
  const draw = (svg, delay = 0, time = 900) => {
    if (still.matches || !svg) return;
    $('path', svg).forEach((p, i) => p.animate({ strokeDashoffset: [1, 0] }, { duration: time, delay: delay + i * 130, easing: 'ease-in-out', fill: 'backwards' }));
  };
  const fold = (d, open) => {
    const body = d.querySelector('.areas-body');
    const from = d.open ? { height: body.offsetHeight + 'px', paddingBottom: getComputedStyle(body).paddingBottom, opacity: getComputedStyle(body).opacity } : { height: '0px', paddingBottom: '0px', opacity: 0 };
    body.getAnimations().forEach(a => a.cancel());
    d.classList.toggle('closing', !open);
    if (open) d.open = true;
    const done = () => { body.style.overflow = ''; if (!open) { d.open = false; d.classList.remove('closing'); } };
    if (still.matches) { done(); return; }
    const to = open ? { height: body.offsetHeight + 'px', paddingBottom: getComputedStyle(body).paddingBottom, opacity: 1 } : { height: '0px', paddingBottom: '0px', opacity: 0 };
    body.style.overflow = 'hidden';
    body.animate([from, to], { duration: 520, easing: ease }).onfinish = done;
    if (!open) return;
    draw(d.querySelector('summary svg'));
    $('li', body).forEach((li, i) => li.animate({ opacity: [0, 1], translate: ['26px 0', '0 0'] }, { duration: 520, delay: 120 + i * 45, easing: spring, fill: 'backwards' }));
  };
  areas.forEach(d => {
    d.removeAttribute('name');
    d.querySelector('summary').addEventListener('click', e => {
      e.preventDefault();
      const open = !isOpen(d);
      areas.forEach(o => { if (o !== d && isOpen(o)) fold(o, false); });
      fold(d, open);
    });
  });

  // Hero photo: colour gathers from the pointer (or a tap) and drains away when it leaves
  const cut = document.querySelector('.cut'), scene = cut.closest('.scene');
  const light = (e, tap) => {
    const r = cut.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    const inside = x > 0 && x < 1 && y > 0 && y < 1, lit = cut.classList.contains('lit');
    if (inside && !lit) { cut.style.setProperty('--x', x * 100 + '%'); cut.style.setProperty('--y', y * 100 + '%'); }
    cut.classList.toggle('lit', tap ? inside && !lit : inside);
  };
  scene.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') light(e); });
  scene.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') cut.classList.remove('lit'); });
  scene.addEventListener('click', e => { if (e.pointerType === 'touch') light(e, true); });

  if (!still.matches && 'IntersectionObserver' in window) {
    // Headlines: each word is dropped into place
    $('h1').forEach(h => {
      const words = h.textContent.trim().split(/\s+/);
      h.textContent = '';
      words.forEach((w, i) => {
        const s = document.createElement('span');
        s.className = 'word'; s.textContent = w;
        h.append(...(i ? [' ', s] : [s]));
      });
    });
    const count = b => {
      const m = b.textContent.match(/[\d,]+/), end = +m[0].replace(/,/g, ''), rest = b.textContent.slice(m[0].length), t0 = performance.now() + Math.max(0, hold - performance.now());
      const tick = t => {
        const k = clamp((t - t0) / 1300, 0, 1);
        b.textContent = Math.round(end * (1 - (1 - k) ** 3)).toLocaleString('en') + rest;
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    // Everything else lands like a piece of paper the first time it is seen
    const seen = new IntersectionObserver(list => {
      list.filter(e => e.isIntersecting).forEach((e, i) => {
        const el = e.target, delay = Math.max(0, hold - performance.now()) + Math.min(i, 8) * 80;
        seen.unobserve(el);
        el.classList.remove('wait');
        if (el.matches('.sketch')) { draw(el, delay + 250); return; }
        if (el.matches('h1')) {
          $('.word', el).forEach((w, n) => w.animate({ opacity: [0, 1, 1], translate: ['0 .7em', '0 0'], rotate: [(n % 2 ? 9 : -7) + 'deg', '0deg'] }, { duration: 720, delay: delay + n * 60, easing: spring, fill: 'backwards' }));
          return;
        }
        if (el.matches('.pop')) { el.animate({ opacity: [0, 1, 1], scale: [.4, 1], rotate: ['-25deg', '0deg'] }, { duration: 850, delay: delay + (+el.dataset.after || 0), easing: spring, fill: 'backwards' }); return; }
        if (el.matches('.cut')) { el.animate({ transform: ['translate(-50%, 70%) rotate(7deg)', 'translate(-50%, 0) rotate(0deg)'] }, { duration: 1050, delay: delay + 200, easing: 'cubic-bezier(.25, 1.3, .45, 1)', fill: 'backwards' }); return; }
        if (el.matches('.car')) {
          el.animate({ transform: ['translateX(-720px)', 'translateX(0)'] }, { duration: 1900, delay, easing: 'cubic-bezier(.15, .75, .3, 1)', fill: 'backwards' });
          $('.wheel', el).forEach(w => w.animate({ rotate: ['-1080deg', '0deg'] }, { duration: 1900, delay, easing: 'cubic-bezier(.15, .75, .3, 1)', fill: 'backwards' }));
          return;
        }
        const tilt = el.matches('.card, .work-main, .quotes figure, .steps li, .figures .wrap > div, .about .photo, .story figure, .item, .press a');
        el.animate({ opacity: [0, 1, 1], translate: [tilt ? '0 70px' : '0 34px', '0 0'], ...(tilt ? { rotate: [(i % 2 ? 7 : -6) + 'deg', getComputedStyle(el).rotate === 'none' ? '0deg' : getComputedStyle(el).rotate] } : {}) }, { duration: tilt ? 900 : 750, delay, easing: tilt ? spring : ease, fill: 'backwards' });
        $('b', el).forEach(count);
        $('.sketch:not(.wait)', el).forEach(s => draw(s, delay + 350));
      });
    }, { threshold: .06 });
    $('h1, .hero-text > :not(h1, .mark), .pop, .cut, .car, .sketch.solo, .press .wrap > *, .areas-intro > :not(svg), .areas details, .work > h2, .group, .work-grid article, .quotes figure, .about > .photo, .about > div:last-child > *, .band .wrap > p, .story-top p, .sub a, .list article, .steps li, .figures .wrap > div, .story section, .story figure, .seen h2, .seen .item, footer .wrap > *').forEach(el => { el.classList.add('wait'); seen.observe(el); });

    // Depth: paper layers slide at different speeds as you scroll and as the pointer moves
    const layers = $('[data-depth]').map(el => ({ el, d: +el.dataset.depth }));
    const waves = $('.waves path[data-x]').map(el => ({ el, d: +el.dataset.x, svg: el.ownerSVGElement }));
    const flights = $('.flight').map(svg => { const path = svg.querySelector('.trail'); return { svg, path, plane: svg.querySelector('.plane'), len: 0 }; });
    let px = 0, py = 0, x = 0, y = 0, queued = false;
    const frame = () => {
      queued = false;
      x += (px - x) * .1; y += (py - y) * .1;
      const s = scrollY, vh = innerHeight;
      if (current.id === 'home' && s < vh * 1.3) layers.forEach(({ el, d }) => { el.style.translate = `${(x * d).toFixed(2)}px ${(y * d * .6 + s * d * .006).toFixed(2)}px`; });
      waves.forEach(({ el, d, svg }) => {
        const r = svg.getBoundingClientRect();
        if (r.width && r.bottom > -50 && r.top < vh + 50) el.style.transform = `translateX(${((r.top / vh - .5) * d).toFixed(1)}px)`;
      });
      flights.forEach(f => {
        const r = f.svg.getBoundingClientRect();
        if (!r.width || r.top > vh || r.bottom < 0) return;
        f.len ||= f.path.getTotalLength();
        const k = clamp((vh - r.top) / Math.min(r.height * 1.15, vh), .02, .98) * f.len, a = f.path.getPointAtLength(k), b = f.path.getPointAtLength(k + 2);
        f.plane.setAttribute('transform', `translate(${a.x} ${a.y}) rotate(${Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI})`);
      });
      if (Math.abs(px - x) + Math.abs(py - y) > .004) ask();
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(frame); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    addEventListener('hashchange', () => setTimeout(ask, 900));
    ask();

    if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
      addEventListener('pointermove', e => { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; ask(); }, { passive: true });
      // Cards tilt toward the pointer
      $('.work-main, .card').forEach(c => {
        c.addEventListener('pointermove', e => {
          const r = c.getBoundingClientRect();
          c.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * 9 + 'deg');
          c.style.setProperty('--rx', (.5 - (e.clientY - r.top) / r.height) * 9 + 'deg');
        });
        c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
      });
      // A marker line follows the pointer across the hero and fades
      const cv = document.querySelector('.scribble'), hero = cv.parentElement, ctx = cv.getContext('2d');
      let pts = [], live = false;
      const paint = () => {
        const now = performance.now();
        pts = pts.filter(p => now - p.t < 650);
        ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.strokeStyle = '#fff'; ctx.lineCap = 'round';
        for (let i = 1; i < pts.length; i++) {
          ctx.lineWidth = 16 * (1 - (now - pts[i].t) / 650);
          ctx.beginPath(); ctx.moveTo(pts[i - 1].x, pts[i - 1].y); ctx.lineTo(pts[i].x, pts[i].y); ctx.stroke();
        }
        if (pts.length) requestAnimationFrame(paint); else live = false;
      };
      hero.addEventListener('pointermove', e => {
        const r = cv.getBoundingClientRect();
        if (cv.width !== Math.round(r.width)) { cv.width = Math.round(r.width); cv.height = Math.round(r.height); }
        pts.push({ x: e.clientX - r.left, y: e.clientY - r.top, t: performance.now() });
        if (!live) { live = true; requestAnimationFrame(paint); }
      }, { passive: true });
    }
  }
}
