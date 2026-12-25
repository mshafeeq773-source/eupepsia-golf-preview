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
  let frame, hole = 0;
  /* The cards follow the same time and easing: --flight in css/style.css. */
  const fly = (i, ms = 1300) => {
    hole = i;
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

  /* The spaces, told by scrolling: grow to full screen, one space after another, shrink back.
     Returns the function the arrows, keys and swipe use to move by one space. */
  const story = (root, slides, show) => {
    const stage = root.querySelector('.stage');
    const panels = slides.map(s => s.querySelector('.panel'));
    const set = (el, k, v) => el.style.setProperty(k, v);
    const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
    let zoom, steps, starts, over, len, on = 0, due = false, last = 0, aim = null, aimTimer;
    const now = { g: 0, p: 0, y: slides.map(() => 0) };

    const layout = () => {
      root.classList.add('story');
      const W = stage.offsetWidth, H = stage.offsetHeight, small = W < 900;
      const u = Math.min(W, 2400) / 1920;
      const fx = small ? 14 : (W - document.querySelector('.purpose').offsetWidth) / 2;
      set(root, '--fx', fx);
      set(root, '--fy', 0);
      set(root, '--pad', 0);
      const tall = panels.map(p => p.lastElementChild.offsetTop + p.lastElementChild.offsetHeight - p.firstElementChild.offsetTop);
      let fy = 36;
      if (!small) {
        const h = Math.min(H * .92, Math.max(767 * u, Math.max(...tall) + 152 * u));
        fy = (H - h) / 2;
        set(root, '--pad', clamp((h - Math.max(...tall)) / 2, 28, 76 * u));
      }
      set(root, '--fy', fy);
      const bar = parseFloat(getComputedStyle(root).marginTop) - parseFloat(getComputedStyle(root).marginBottom);
      over = panels.map((p, k) => {
        const c = getComputedStyle(p);
        return Math.max(0, Math.ceil(tall[k] - (p.clientHeight - parseFloat(c.paddingTop) - parseFloat(c.paddingBottom))));
      });
      slides.forEach((s, k) => { if (!over[k]) { now.y[k] = 0; set(s, '--y', 0); set(s, '--t', 0); } });
      set(root, '--z', Math.max(1 - 2 * fx / W, 1 - (2 * fy + bar) / H));
      /* Scroll distances: a longer stay for a longer text. */
      zoom = H * .6;
      steps = tall.map((t, k) => H * .8 + Math.min(t, H) * .4 + over[k] * 1.25);
      starts = steps.map((_, k) => zoom + steps.slice(0, k).reduce((a, b) => a + b, 0));
      len = zoom * 2 + steps.reduce((a, b) => a + b, 0);
      set(root, '--len', len);
    };

    const tick = time => {
      due = false;
      const pull = 1 - Math.exp(-Math.min(200, Math.max(8, time - last)) / 75);
      last = time;
      const x = clamp(-root.getBoundingClientRect().top, 0, len);
      const open = clamp(Math.min(x, len - x) / zoom);
      let k = slides.length - 1;
      while (k && x < starts[k]) k--;
      const part = clamp((x - starts[k]) / steps[k]);
      if (k !== on) { on = k; show(k); root.classList.add('moved'); }
      /* Ease towards the scroll position, so wheel steps do not show. */
      let moving = false;
      const ease = (from, to, tiny) => {
        if (Math.abs(to - from) < tiny) return to;
        moving = true;
        return from + (to - from) * pull;
      };
      now.g = ease(now.g, open * open * (3 - 2 * open), .0005);
      now.p = ease(now.p, .08 + .92 * (k + part) / slides.length, .0005);
      set(root, '--g', now.g.toFixed(4));
      set(root, '--p', now.p.toFixed(4));
      slides.forEach((s, n) => {
        if (!over[n]) return;
        const t = n < k ? 1 : n > k ? 0 : clamp((part - .15) / .65);
        now.y[n] = ease(now.y[n], t * over[n], .3);
        set(s, '--y', now.y[n].toFixed(1));
        set(s, '--t', clamp(now.y[n] / Math.min(over[n], 160)).toFixed(3));
      });
      if (moving) ask();
    };
    const ask = () => { if (!due) { due = true; requestAnimationFrame(tick); } };

    layout();
    ask();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', () => { layout(); ask(); });
    document.fonts?.ready.then(() => { layout(); ask(); });

    return by => {
      aim = clamp((aim ?? on) + by, 0, slides.length - 1);
      clearTimeout(aimTimer);
      aimTimer = setTimeout(() => { aim = null; }, 900);
      scrollTo({ top: scrollY + root.getBoundingClientRect().top + starts[aim] + steps[aim] * .1, behavior: 'smooth' });
      return aim;
    };
  };

  /* The journey, told by scrolling: the section holds while its cards change one by one.
     Returns the function for the arrows, or nothing while the screen is too small to hold it. */
  const tour = (root, slides, show) => {
    const section = root.closest('.journey');
    const title = root.querySelector('h2'), cards = root.querySelector('.slides');
    const set = (k, v) => section.style.setProperty(k, v);
    let top = 0, stay = 1, on = 0, held = false, width = 0, due = false, aim = null, aimTimer;

    const layout = () => {
      const H = innerHeight, small = innerWidth < 900;
      /* A phone's address bar changes the height all the time: nothing to do then. */
      if (small && width === innerWidth) return;
      width = innerWidth;
      section.classList.add('tour', 'sizing');
      const fits = () => small
        ? slides.every(s => s.scrollHeight <= s.clientHeight + 1)
        : cards.offsetTop + cards.offsetHeight - title.offsetTop <= H - 40;
      let k = 1;
      set('--k', k);
      const least = small ? .875 : .74;
      while (!fits() && k > least) set('--k', k = Math.max(least, k - .025));
      held = fits();
      top = 0;
      if (!small) {
        /* Too short even so: let the heading go, but never the ball path. */
        const from = root.offsetTop + title.offsetTop, to = root.offsetTop + cards.offsetTop + cards.offsetHeight;
        top = Math.max(0, held ? from - (H - to + from) / 2 : to - H + 14);
        held = top < Math.min(innerWidth, 2400) / 1920 * 205;
      }
      section.classList.remove('sizing');
      section.classList.toggle('tour', held);
      stay = H * .75;
      set('--top', top);
      set('--len', stay * slides.length);
    };

    const tick = () => {
      due = false;
      if (!held) return;
      const x = -section.getBoundingClientRect().top - top;
      const k = Math.min(slides.length - 1, Math.max(0, Math.floor(x / stay)));
      if (k !== on) { on = k; show(k); }
    };
    const ask = () => { if (!due) { due = true; requestAnimationFrame(tick); } };

    layout();
    ask();
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', () => { layout(); ask(); });
    document.fonts?.ready.then(() => { width = 0; layout(); ask(); });

    return by => {
      if (!held) return null;
      aim = Math.min(slides.length - 1, Math.max(0, (aim ?? on) + by));
      clearTimeout(aimTimer);
      aimTimer = setTimeout(() => { aim = null; }, 900);
      scrollTo({ top: scrollY + section.getBoundingClientRect().top + top + stay * (aim + .3), behavior: 'smooth' });
      return aim;
    };
  };

  /* Sliders: buttons, arrow keys and swipe. */
  document.querySelectorAll('[data-slider]').forEach(root => {
    const slides = [...root.querySelectorAll('.slide')];
    const status = root.querySelector('[data-status]');
    let i = 0, timer;
    const say = n => { status.textContent = `${n + 1} of ${slides.length}: ${slides[n].querySelector('h3').textContent}`; };
    const go = n => {
      const old = slides[i];
      root.classList.toggle('back', n < i);
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.classList.toggle('was', s === old); });
      clearTimeout(timer);
      timer = setTimeout(() => old.classList.remove('was'), 1400);
      root.style.setProperty('--i', i);
      if (root.closest('.journey')) fly(i);
    };
    const travel = anim && (root.matches('.spaces') ? story : tour)(root, slides, go);
    const step = by => {
      const to = travel ? travel(by) : null;
      if (to === null) go(i + by);
      say(to ?? i);
    };
    root.querySelector('[data-prev]').addEventListener('click', () => step(-1));
    root.querySelector('[data-next]').addEventListener('click', () => step(1));
    root.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });
    const area = root.querySelector('.slides');
    let x = null, y = 0;
    area.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    area.addEventListener('touchend', e => {
      if (x === null) return;
      const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      x = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    }, { passive: true });
  });

  if (!anim) return;

  /* Number the parts that arrive one after another. */
  document.querySelectorAll('.intro-text, .purpose > div:last-child, .pillars, .card ul')
    .forEach(group => [...group.children].forEach((el, n) => el.style.setProperty('--n', n)));

  /* Start each block when it scrolls into view, once. */
  const reveal = (selector, inset) => {
    const seen = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      e.target.classList.add('in');
    }), { rootMargin: `0px 0px -${inset}% 0px` });
    document.querySelectorAll(selector).forEach(el => seen.observe(el));
  };
  reveal('[data-in]', 14);
  reveal('[data-dissolve]', 28);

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
    fly(hole, 2600);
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
