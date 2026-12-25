(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const anim = document.documentElement.classList.contains('anim');

  /* Hero video: css shows its first frame until it plays. */
  const hero = document.querySelector('.hero');
  const video = hero.querySelector('video');
  const motion = hero.querySelector('.motion');
  if (!calm.matches && !navigator.connection?.saveData) {
    const file = innerWidth / innerHeight <= .8 ? 'portrait' : innerWidth < 900 ? '540' : '1080';
    let paused = false;
    video.src = `assets/video/hero-${file}.mp4`;
    video.addEventListener('playing', () => { motion.hidden = false; }, { once: true });
    video.muted = true;
    video.play().catch(() => {});
    motion.addEventListener('click', () => {
      paused = !paused;
      paused ? video.pause() : video.play();
      hero.classList.toggle('is-paused', paused);
      motion.setAttribute('aria-label', paused ? 'Play background video' : 'Pause background video');
    });
    /* Rest the video while it is off screen. */
    new IntersectionObserver(([e]) => {
      if (!paused) e.isIntersecting ? video.play().catch(() => {}) : video.pause();
    }).observe(hero);
  }

  /* Hero heading: one element per word, so the words can arrive in turn. */
  const h1 = hero.querySelector('h1');
  if (anim) {
    let n = 0;
    const words = node => [...node.childNodes].forEach(child => {
      if (child.nodeType !== 3) return words(child);
      child.replaceWith(...child.data.split(/(\s+)/).map(part => {
        if (!part.trim()) return part;
        const w = document.createElement('i');
        w.textContent = part;
        w.style.setProperty('--n', n++);
        return w;
      }));
    });
    words(h1);
    h1.classList.add('ready');
  }

  /* Ball flight: one stop on the arc for each journey card. */
  const NS = 'http://www.w3.org/2000/svg';
  const arcs = [...document.querySelectorAll('.arc')].map(svg => {
    const path = svg.querySelector('path');
    const small = svg.classList.contains('arc-narrow');
    const total = path.getTotalLength();
    const trail = path.cloneNode();
    trail.setAttribute('class', 'trail');
    path.after(trail);
    const lengthAt = x => {
      let lo = 0, hi = total;
      for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2;
        path.getPointAtLength(mid).x < x ? lo = mid : hi = mid;
      }
      return lo;
    };
    const dot = (cls, r) => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('class', cls);
      c.setAttribute('r', r);
      svg.append(c);
      return c;
    };
    const put = (c, len) => {
      const p = path.getPointAtLength(len);
      c.setAttribute('cx', p.x);
      c.setAttribute('cy', p.y);
    };
    const stops = svg.dataset.stops.split(',').map(Number).map(lengthAt);
    stops.forEach(len => put(dot('stop', small ? 4 : 7), len));
    const halo = dot('halo', small ? 7 : 11);
    const ball = dot('ball', small ? 7 : 11);
    const move = len => {
      put(ball, len);
      put(halo, len);
      trail.style.strokeDasharray = `${len} ${total}`;
    };
    /* With motion on, the ball waits at the start of the arc until the section is in view. */
    const at = anim ? 0 : stops[0];
    move(at);
    return { stops, at, move };
  });
  let frame;
  const fly = (i, ms = 1300) => {
    cancelAnimationFrame(frame);
    const from = arcs.map(a => a.at);
    const start = performance.now();
    const step = now => {
      const t = calm.matches ? 1 : Math.min(1, Math.max(0, (now - start) / ms));
      const ease = 1 - Math.pow(1 - t, 4);
      arcs.forEach((a, k) => { a.at = from[k] + (a.stops[i] - from[k]) * ease; a.move(a.at); });
      if (t < 1) frame = requestAnimationFrame(step);
    };
    step(start);
  };

  /* Sliders: buttons, arrow keys and swipe. */
  document.querySelectorAll('[data-slider]').forEach(root => {
    const slides = [...root.querySelectorAll('.slide')];
    const status = root.querySelector('[data-status]');
    let i = 0, timer;
    const go = n => {
      const old = slides[i];
      root.classList.toggle('back', n < i);
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.classList.toggle('was', s === old); });
      clearTimeout(timer);
      timer = setTimeout(() => old.classList.remove('was'), 1250);
      root.style.setProperty('--i', i);
      status.textContent = `${i + 1} of ${slides.length}: ${slides[i].querySelector('h3').textContent}`;
      if (root.closest('.journey')) fly(i);
    };
    root.querySelector('[data-prev]').addEventListener('click', () => go(i - 1));
    root.querySelector('[data-next]').addEventListener('click', () => go(i + 1));
    root.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') go(i - 1);
      if (e.key === 'ArrowRight') go(i + 1);
    });
    const area = root.querySelector('.slides');
    let x = null, y = 0;
    area.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    area.addEventListener('touchend', e => {
      if (x === null) return;
      const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      x = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) go(i + (dx < 0 ? 1 : -1));
    }, { passive: true });
  });

  if (!anim) return;

  /* Number the parts that arrive one after another. */
  document.querySelectorAll('.intro-text, .purpose > div:last-child, .life-text, .pillars, .motto, .card ul')
    .forEach(group => [...group.children].forEach((el, n) => el.style.setProperty('--n', n)));

  /* Start each block when it scrolls into view, once. */
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    seen.unobserve(e.target);
    e.target.classList.add('in');
  }), { rootMargin: '0px 0px -14% 0px' });
  document.querySelectorAll('[data-in]').forEach(el => seen.observe(el));

  /* The course picture opens to full width once most of it is on screen.
     Watch the section, not the picture: its clip-path would count as hidden area. */
  const purpose = document.querySelector('.purpose');
  const grow = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    grow.disconnect();
    purpose.classList.add('grown');
  }, { rootMargin: '0px 0px -45% 0px' });
  grow.observe(purpose);

  /* The first flight, when the arc itself is on screen. */
  const launch = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    launch.disconnect();
    fly(0, 2600);
  }, { rootMargin: '0px 0px -35% 0px' });
  launch.observe(document.querySelector('#journey-title'));

  /* Drift tied to scrolling. */
  const drifting = [...document.querySelectorAll('[data-drift]')];
  let due = false;
  const drift = () => {
    due = false;
    const vh = innerHeight;
    hero.style.setProperty('--s', Math.min(1, Math.max(0, scrollY / hero.offsetHeight)).toFixed(4));
    drifting.forEach(el => {
      const box = el.getBoundingClientRect();
      if (box.bottom < -200 || box.top > vh + 200) return;
      const d = (box.top + box.height / 2 - vh / 2) / ((vh + box.height) / 2);
      el.style.setProperty('--d', Math.min(1, Math.max(-1, d)).toFixed(4));
    });
  };
  const ask = () => { if (!due) { due = true; requestAnimationFrame(drift); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  drift();
})();
