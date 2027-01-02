(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');

  const anim = document.documentElement.classList.contains('anim');

  /* Hero video: css shows its first frame until it plays. */
  const hero = document.querySelector('.hero');
  const video = hero.querySelector('video');
  const motion = hero.querySelector('.motion');
  if (video && !calm.matches && !navigator.connection?.saveData) {
    const file = innerWidth / innerHeight <= 1 ? 'phone' : innerWidth < 900 ? '540' : '1080';
    let paused = false;
    video.src = `assets/video/hero-8-${file}.mp4`;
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

  /* Menu. A dialog, so the keyboard stays inside it and Escape closes it. */
  const menu = document.querySelector('.menu'), root = document.documentElement;
  [...menu.querySelectorAll('li, .tel')].forEach((el, n) => el.style.setProperty('--n', n));
  const closeMenu = () => {
    if (!menu.classList.contains('is-open')) return;
    menu.classList.remove('is-open');
    root.classList.remove('locked');
    root.style.paddingRight = '';
    setTimeout(() => { if (!menu.classList.contains('is-open')) menu.close(); }, anim ? 600 : 0);
  };
  addEventListener('pointerdown', () => root.classList.add('by-pointer'), true);
  addEventListener('keydown', e => { if (e.key === 'Tab') root.classList.remove('by-pointer'); }, true); /* only Tab moves the focus; Escape, arrows and shortcuts do not */
  const openMenu = e => {
    menu.classList.toggle('from-bar', !!e.currentTarget.closest('.bar'));
    if (!menu.open) menu.showModal();
    root.style.paddingRight = innerWidth - root.clientWidth + 'px'; /* keeps the page still where scrollbars take up room */
    root.classList.add('locked');
    menu.offsetWidth; /* so the glass slides in from its starting place */
    menu.classList.add('is-open');
  };
  menu.querySelector('.close').addEventListener('click', closeMenu);
  menu.addEventListener('cancel', e => { e.preventDefault(); closeMenu(); });
  menu.addEventListener('close', () => { menu.classList.remove('is-open'); root.classList.remove('locked'); root.style.paddingRight = ''; });
  menu.addEventListener('click', e => {
    if (e.target === menu && (e.clientX > menu.getBoundingClientRect().right || e.clientY < menu.getBoundingClientRect().top)) closeMenu();
    if (e.target.closest('nav a')) closeMenu(); /* the link itself then takes the page to its section */
  });

  /* The header again, for a visitor who scrolls up below the banner's own one. Scrolling down hides it, and so do the page's own
     moves (hush): menu links, the arrows of the full-screen sections, the full-screen pictures. */
  const bar = document.createElement('div');
  bar.className = 'bar';
  {
    const logo = new Image();
    logo.src = 'assets/img/logo.svg';
    logo.width = 298; logo.height = 146; logo.alt = '';
    bar.append(hero.querySelector('.burger').cloneNode(true), hero.querySelector('.phone').cloneNode(true), logo, hero.querySelector('.contact').cloneNode(true));
    bar.inert = true;
    hero.after(bar);
  }
  document.querySelectorAll('.burger').forEach(b => b.addEventListener('click', openMenu));
  const showBar = on => { bar.classList.toggle('shown', on); bar.inert = !on; };
  let was = scrollY, risen = 0, quiet = false, rest;
  const settle = () => { clearTimeout(rest); rest = setTimeout(() => { quiet = false; }, 200); };
  const hush = () => { quiet = true; showBar(false); settle(); };
  ['wheel', 'touchmove'].forEach(type => addEventListener(type, () => { quiet = false; }, { passive: true }));
  addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) hush(); });
  /* Never over a blue button that opens and closes a section: a visitor who scrolls up to it wants to use it. */
  const caps = [...document.querySelectorAll('.fold-head button')];
  const capped = () => caps.some(cap => { const r = cap.getBoundingClientRect(); return r.top < bar.offsetHeight && r.bottom > 0; });
  addEventListener('scroll', () => {
    const y = Math.min(Math.max(scrollY, 0), root.scrollHeight - innerHeight), by = y - was; /* a phone's bounce at the ends does not count */
    was = y;
    if (quiet) { risen = 0; return settle(); }
    if (menu.open || !by) return;
    risen = by < 0 ? Math.max(risen, 0) - by : Math.min(risen, 0) - by;
    if (y < hero.offsetHeight * .3 || risen < -4 || capped()) showBar(false);
    else if (risen > 24) showBar(true);
  }, { passive: true });

  /* The bar with the names: darker below the banner, where the page is white. */
  const resorts = document.querySelector('.resorts');
  new IntersectionObserver(([e]) => resorts.classList.toggle('off-banner', !e.isIntersecting), { rootMargin: '0px 0px -95%' }).observe(hero);
  /* On small screens its row can be pushed sideways: it fades out only at the end where more names follow. */
  const names = resorts.querySelector('ul');
  const more = () => {
    names.style.setProperty('--more-left', names.scrollLeft > 4 ? '40px' : '0px');
    names.style.setProperty('--more-right', names.scrollWidth - names.clientWidth - names.scrollLeft > 4 ? '40px' : '0px');
  };
  names.addEventListener('scroll', more, { passive: true });
  new ResizeObserver(more).observe(names);
  document.fonts?.ready.then(more);
  /* Pointing at a name, or reaching it with the keyboard, brings the blue dot over to it; leaving sends the dot back to "you are here". */
  const here = names.querySelector('[aria-current]');
  const middle = a => { const r = a.getBoundingClientRect(); return r.left + r.width / 2; };
  const point = to => {
    names.querySelector('.at')?.classList.remove('at');
    names.classList.toggle('pointing', !!to);
    to?.classList.add('at');
    here.style.setProperty('--dot', `${to ? middle(to) - middle(here) : 0}px`);
  };
  const focused = () => names.querySelector('a:focus-visible');
  names.addEventListener('pointerover', e => { const a = e.target.closest('a'); if (a && e.pointerType !== 'touch') point(a); });
  names.addEventListener('pointerleave', () => point(focused()));
  names.addEventListener('focusin', () => { if (focused()) point(focused()); });
  names.addEventListener('focusout', () => point());
  addEventListener('resize', () => point(focused()));

  /* The sections at the far left: which one is on screen, and which dots stand over a picture and so turn white. The name of the section
     shows from its start until the next one in the list begins; on the banner and on the footer there is none. */
  const places = document.querySelector('.places'), dots = [...places.querySelectorAll('li')];
  const goals = dots.map(li => document.querySelector(li.firstElementChild.hash));
  const spaces = document.querySelector('.spaces.story'), sky = document.querySelector('.sky');
  const dark = [...document.querySelectorAll('.hero, .journey, .fold-head button, .chapter .pic, .footer')];
  const grass = document.querySelectorAll('.life, .begin'), back = document.querySelector('.included'), foot = document.querySelector('.footer');
  let current = -1, waiting = false;
  const place = () => {
    waiting = false;
    if (!places.offsetHeight) return;
    const now = Math.max(0, goals.findLastIndex(g => g.getBoundingClientRect().top < innerHeight * .5));
    if (now !== current) dots.forEach((li, n) => {
      li.dataset.far = Math.abs(n - now);
      n === now ? li.firstElementChild.setAttribute('aria-current', 'true') : li.firstElementChild.removeAttribute('aria-current');
    });
    current = now;
    const name = dots[now].querySelector('span');
    places.classList.toggle('away', goals[0].getBoundingClientRect().top >= innerHeight * .5 || foot.getBoundingClientRect().top < Math.max(innerHeight * .5, name.getBoundingClientRect().bottom + 12));
    /* The dark parts of the page at this distance from the left edge */
    const zones = x => {
      const found = dark.map(e => e.getBoundingClientRect()).filter(r => r.left < x).map(r => [r.top, r.bottom]);
      if (sky) { const r = sky.getBoundingClientRect(); found.push([r.top + innerHeight * .62, r.bottom]); }
      grass.forEach(g => { const r = g.getBoundingClientRect(); found.push([r.top, r.top + r.height * .58]); });
      { const r = back.getBoundingClientRect(); found.push([r.bottom - r.height * .55 * .58, r.bottom]); }
      if (spaces) {
        const v = getComputedStyle(spaces), r = spaces.firstElementChild.getBoundingClientRect();
        if (v.getPropertyValue('--fx') * (1 - v.getPropertyValue('--g')) < x) found.push([r.top, r.bottom]);
      }
      return found;
    };
    const light = (all, among) => all.forEach(e => {
      const r = e.getBoundingClientRect(), y = r.top + r.height / 2;
      e.classList.toggle('lit', among.some(([a, b]) => y >= a && y < b));
    });
    light(dots, zones(dots[0].offsetWidth * .6));
    const at = name.getBoundingClientRect();
    light([name], zones(at.left + at.width / 2));
  };
  const placeSoon = () => { if (!waiting) { waiting = true; requestAnimationFrame(place); } };
  addEventListener('scroll', placeSoon, { passive: true });
  new ResizeObserver(placeSoon).observe(document.body);
  addEventListener('resize', placeSoon);
  place();

  /* The sections folded behind a blue button: The Golf Experience under the golfer, Why We Walk under Golf for Life. The page gets its full
     new height at once; what moves is only the part on screen: the content is uncovered from the button down while the sections below slide
     away, and the button travels to the top of the window. Closing runs the same way back, with the button staying where it is. */
  document.querySelectorAll('.fold').forEach(fold => {
    const body = fold.querySelector('.fold-body'), button = document.querySelector(`[aria-controls="${body.id}"]`);
    /* Have its first picture ready before anyone opens it. */
    const near = new IntersectionObserver(([e]) => { if (e.isIntersecting) { near.disconnect(); body.querySelector('img').loading = 'eager'; } }, { rootMargin: '50% 0px' });
    near.observe(button.closest('section'));
    let busy = false;
    const say = on => button.setAttribute('aria-expanded', String(on));
    const go = y => scrollTo({ top: y, behavior: 'instant' });
    /* The browser is not to follow the sections below when something opens above them: that is done here. */
    const loose = on => { root.style.overflowAnchor = on ? 'none' : ''; };
    const unfold = () => { body.hidden = false; say(true); body.dispatchEvent(new Event('unfold')); };
    /* Shows the first "part" pixels of the content while the page scrolls along to y. */
    const run = (from, to, y, done) => {
      const all = body.offsetHeight, lap = -parseFloat(getComputedStyle(body).marginTop), y0 = scrollY, start = performance.now(), ms = 950;
      /* Of the sections below, those that can come into view */
      const below = [];
      for (let e = fold.nextElementSibling, tall = 0; e && tall < innerHeight * 1.5; e = e.nextElementSibling) { below.push(e); tall += e.offsetHeight; }
      /* What slides up into view when the section closes is simply there, without its entrance. */
      if (to < from) below.forEach(part => [part, ...part.querySelectorAll('[data-in], [data-dissolve]')].filter(e => e.matches('[data-in], [data-dissolve]') && !e.classList.contains('in')).forEach(e => {
        e.classList.add('in');
        e.getAnimations({ subtree: true }).forEach(a => { if (a.timeline === document.timeline) a.finish(); });
      }));
      let steer = true;
      const release = () => { steer = false; };
      ['wheel', 'touchstart'].forEach(t => addEventListener(t, release, { passive: true }));
      busy = true;
      hush();
      const frame = now => {
        const t = Math.min(1, Math.max(0, (now - start) / ms)), k = t < .5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2, part = Math.round(from + (to - from) * k);
        body.style.clipPath = `inset(0 0 ${all - part}px)`;
        below.forEach(e => { e.style.transform = `translateY(${part - all + lap * (to > from ? 1 - k : k)}px)`; });
        if (steer) go(y0 + (y - y0) * k);
        if (t < 1) return requestAnimationFrame(frame);
        ['wheel', 'touchstart'].forEach(t => removeEventListener(t, release));
        body.style.clipPath = '';
        below.forEach(e => { e.style.transform = ''; });
        done?.();
        busy = false;
        requestAnimationFrame(() => requestAnimationFrame(() => loose(false)));
      };
      frame(start);
    };
    button.addEventListener('click', () => {
      if (busy) return;
      loose(true);
      if (!body.hidden) {
        say(false);
        const shut = () => { body.hidden = true; };
        if (anim) return run(Math.min(body.offsetHeight, Math.max(0, innerHeight - body.getBoundingClientRect().top)), 0, scrollY, shut);
        shut();
        return loose(false);
      }
      /* While the journey holds its picture, the button stands still but its place in the page is further down: go there first, unseen. */
      const ahead = fold.getBoundingClientRect().top - button.parentElement.getBoundingClientRect().bottom;
      if (ahead > 2) go(scrollY + ahead);
      unfold();
      if (anim) run(0, Math.min(body.offsetHeight, innerHeight), scrollY + button.getBoundingClientRect().top - parseFloat(getComputedStyle(button).scrollMarginTop) - resorts.offsetHeight);
      else loose(false);
    });
    /* A link to the section or to anything in it opens it before the page goes there. */
    const inside = hash => { try { return hash.length > 1 && fold.contains(document.querySelector(hash)); } catch { return false; } };
    addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || !body.hidden || !inside(a.hash)) return;
      /* From further down the page: what the visitor sees stays in place while the section opens above it, then the page goes up to it. */
      const from = a.getBoundingClientRect().top;
      loose(true);
      unfold();
      go(scrollY + a.getBoundingClientRect().top - from);
      requestAnimationFrame(() => requestAnimationFrame(() => loose(false)));
    }, true);
    const arrive = () => {
      if (!body.hidden || !inside(location.hash)) return;
      unfold();
      document.querySelector(location.hash).scrollIntoView({ behavior: 'instant' });
    };
    addEventListener('hashchange', arrive);
    arrive();
    if (inside(location.hash)) { /* the page above still changes its height while it loads: stay at the place until it is done, or until the visitor moves */
      const place = document.querySelector(location.hash), stay = new ResizeObserver(() => { hush(); place.scrollIntoView({ behavior: 'instant' }); });
      const leave = () => stay.disconnect();
      stay.observe(document.body);
      ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(t => addEventListener(t, leave, { passive: true, once: true }));
      addEventListener('load', () => setTimeout(leave, 1500), { once: true });
    }
  });

  /* Cookie notice: shown until the visitor answers it, and remembered on this device. */
  const cookies = document.querySelector('.cookies');
  let seen = false;
  try { seen = localStorage.getItem('cookies-understood') === 'yes'; } catch {}
  if (!seen) {
    cookies.classList.add('arriving');
    cookies.hidden = false;
    root.classList.add('has-cookies');
    setTimeout(() => cookies.classList.remove('arriving'), anim ? 1800 : 0);
    new IntersectionObserver(([e]) => cookies.classList.toggle('off-banner', !e.isIntersecting), { rootMargin: '-85% 0px 0px' }).observe(hero);
    cookies.querySelector('button').addEventListener('click', () => {
      try { localStorage.setItem('cookies-understood', 'yes'); } catch {}
      cookies.classList.add('leaving');
      root.classList.remove('has-cookies');
      setTimeout(() => { cookies.hidden = true; }, 500);
    });
  }

  /* Hero heading: one element per word, so the words can arrive in turn. */
  if (anim) document.querySelectorAll('.hero h1').forEach(h1 => {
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
  });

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
    return { move, at: q => {
      const n = Math.min(stops.length - 1, Math.max(0, Math.floor(q)));
      if (q < 0) return move(stops[0] * Math.max(0, 1 + q));
      move(stops[n] + ((stops[n + 1] ?? stops[n]) - stops[n]) * Math.min(1, q - n));
    } };
  });
  /* Glides to a number and can be sent elsewhere at any moment without a jump in place or speed.
     The slides, the cards and the ball all move this way. pace 5.2 takes about 1.3 seconds. */
  const PACE = 5.2;
  const glide = (x, draw) => {
    let v = 0, to = x, pace = PACE, last = 0, frame = 0;
    const step = now => {
      const dt = Math.min(.05, Math.max(.001, (now - last) / 1000)), d = x - to, n = (v + pace * d) * dt, e = Math.exp(-pace * dt);
      last = now;
      x = to + (d + n) * e;
      v = (v - pace * n) * e;
      const done = Math.abs(x - to) < .0008 && Math.abs(v) < .01;
      if (done) { x = to; v = 0; }
      draw(x);
      frame = done ? 0 : requestAnimationFrame(step);
    };
    draw(x);
    return (n, now = false, speed = PACE) => {
      to = n;
      pace = speed;
      if (now || calm.matches) {
        cancelAnimationFrame(frame);
        frame = v = 0;
        draw(x = n);
      } else if (!frame) {
        last = performance.now();
        frame = requestAnimationFrame(step);
      }
    };
  };

  /* With motion on, the ball waits at the start of the arc (-1) until the section is in view. */
  const ball = glide(anim ? -1 : 0, q => arcs.forEach(a => a.at(q)));
  let hole = 0, launched = !anim;
  const fly = (n, now, pace) => {
    hole = n;
    if (launched) ball(n, now, pace);
  };

  /* The spaces, told by scrolling: grow to full screen, one space after another, shrink back.
     Returns the function the arrows, keys and swipe use to move by one space. */
  const story = (root, slides, show) => {
    const stage = root.querySelector('.stage');
    const panels = slides.map(s => s.querySelector('.panel'));
    const set = (el, k, v) => el.style.setProperty(k, v);
    const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
    let zoom, steps, starts, over, len, on = 0, due = false, last = 0, was = null, aim = null, aimTimer;
    const now = { g: 0, p: 0, y: slides.map(() => 0) };

    const place = () => clamp(-root.getBoundingClientRect().top, 0, len);
    const slideAt = x => {
      let k = slides.length - 1;
      while (k && x < starts[k]) k--;
      return k;
    };

    const layout = () => {
      /* When the window changes size, stay at the same point of the story. */
      const x = len ? clamp(-(was ?? root.getBoundingClientRect().top), 0, len) : 0, k = len ? slideAt(x) : 0;
      const old = x > 0 && x < len && { x, k, zoom, len, part: (x - starts[k]) / steps[k] };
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
      if (old) {
        const to = old.x < old.zoom ? old.x / old.zoom * zoom : old.x > old.len - old.zoom ? len - (old.len - old.x) / old.zoom * zoom : starts[old.k] + old.part * steps[old.k];
        if (Math.abs(to - place()) > 2) hush(), scrollBy({ top: to - place(), behavior: 'instant' });
        was = null;
      }
    };

    const tick = time => {
      due = false;
      const top = root.getBoundingClientRect().top;
      /* After a leap (page reloaded halfway, window resized) take the new place at once. */
      const leap = was === null || Math.abs(top - was) > innerHeight * 2.5;
      was = top;
      const pull = leap ? 1 : 1 - Math.exp(-Math.min(200, Math.max(8, time - last)) / 75);
      last = time;
      const x = clamp(-top, 0, len);
      const open = clamp(Math.min(x, len - x) / zoom);
      const k = slideAt(x);
      const part = clamp((x - starts[k]) / steps[k]);
      if (k !== on) { on = k; show(k, leap); }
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
      const told = (now.p - .08) / .92 * slides.length;
      slides.forEach((s, n) => {
        set(s, '--q', clamp(told - n).toFixed(4));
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
      hush();
      scrollTo({ top: scrollY + root.getBoundingClientRect().top + starts[aim] + steps[aim] * .1, behavior: 'smooth' });
      return aim;
    };
  };

  /* The journey, told by scrolling: the section holds while its cards change one by one.
     Returns the function for the arrows, or nothing while the screen is too small to hold it. */
  const tour = (root, slides, show) => {
    const section = root.closest('.journey');
    const title = root.querySelector('.journey-head'), lead = root.querySelector('.journey-lead'), cards = root.querySelector('.slides'), blue = section.querySelector('.fold-head');
    const set = (k, v) => section.style.setProperty(k, v);
    let top = 0, stay = 1, on = 0, held = false, width = 0, due = false, was = null, aim = null, aimTimer;

    const layout = () => {
      const H = innerHeight, S = resorts.offsetHeight, small = innerWidth < 900; /* S: the bar at the very top, which nothing may hide under */
      /* A phone's address bar changes the height all the time: nothing to do then. */
      if (small && width === innerWidth) return;
      const x = was ?? -section.getBoundingClientRect().top - top, old = held && x > 0 && x < stay * slides.length ? x / stay : null;
      width = innerWidth;
      section.classList.add('tour');
      section.style.removeProperty('--m');
      set('--down', '0px');
      const short = () => Math.max(...slides.map(s => s.firstElementChild.scrollHeight - s.clientHeight)); /* phones: what the longest card lacks */
      const fits = () => small
        ? short() <= 1
        : cards.offsetTop + cards.offsetHeight - title.offsetTop <= H - S - 40;
      /* Phones: the heading and its text scroll by, then the picture holds. */
      const above = Math.round(lead.getBoundingClientRect().bottom - root.getBoundingClientRect().top) - S;
      if (small) set('--top', above);
      let k = 1;
      set('--k', k);
      set('--cta', '0px');
      if (small && !fits()) {
        /* A little short: the button goes closer to the edge, and the card gets up to 5% smaller. Much too short: the button waits below the screen. */
        for (k = 1; k > .94 && !fits(); k -= .025) {
          set('--k', k);
          set('--cta', '0px');
          set('--cta', `${Math.min(10, Math.max(0, short()))}px`);
        }
        k = fits() ? k + .025 : 1;
        set('--k', k);
        if (!fits()) set('--cta', '76px');
      }
      const least = small ? .875 : .74;
      while (!fits() && k > least) set('--k', k = Math.max(least, k - .025));
      held = fits();
      top = small && held ? above : 0;
      if (top) {
        /* Tall phones: the picture grows to the width of the window; what is still left goes half to the sky, half to the grass below the golfer. */
        const edge = parseFloat(getComputedStyle(cards).marginTop), m = (edge - 20) / 303, more = Math.min(innerWidth / 390 - m, (cards.offsetTop - lead.offsetTop - lead.offsetHeight - edge) / 303);
        if (more > .01) set('--m', `${m + more}px`);
        set('--down', `${Math.min(50 * (m + more), Math.max(0, cards.offsetTop - lead.offsetTop - lead.offsetHeight - parseFloat(getComputedStyle(cards).marginTop)) / 2)}px`);
      }
      if (!small) {
        /* Too short even so: let the heading go, but never the ball path. */
        const from = root.offsetTop + title.offsetTop, to = root.offsetTop + cards.offsetTop + cards.offsetHeight;
        top = Math.max(0, held ? from - S - (H - S - to + from) / 2 : to - H + 14);
        /* Where the window is tall enough, the blue button under the golfer is in view all the while. */
        const foot = root.offsetTop + root.offsetHeight + blue.offsetHeight + 24 - H;
        if (held && foot > top && from - foot >= S + 20) top = foot;
        held = top < Math.min(innerWidth, 2400) / 1920 * 205;
      }
      section.classList.toggle('tour', held);
      stay = H * .75;
      set('--top', top);
      set('--len', stay * slides.length);
      if (old !== null && held) {
        const by = old * stay + section.getBoundingClientRect().top + top;
        if (Math.abs(by) > 2) hush(), scrollBy({ top: by, behavior: 'instant' });
        was = null;
      }
    };

    const tick = () => {
      due = false;
      if (!held) return;
      const x = -section.getBoundingClientRect().top - top;
      const leap = was === null || Math.abs(x - was) > innerHeight * 2.5;
      was = x;
      const k = Math.min(slides.length - 1, Math.max(0, Math.floor(x / stay)));
      if (k !== on) { on = k; show(k, leap); }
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
      hush();
      scrollTo({ top: scrollY + section.getBoundingClientRect().top + top + stay * (aim + .3), behavior: 'smooth' });
      return aim;
    };
  };

  /* The places to stay: two pictures side by side. The chosen one grows from its place until it fills the screen; the close
     button or Escape takes it back. */
  if (document.querySelector('.duo')) {
  const duo = document.querySelector('.duo'), halves = [...duo.querySelectorAll('.half')], both = duo.querySelector('.both');
  let moving = false;
  /* The box of a half, and the place of its whole picture, cut-off parts included. */
  const measure = half => {
    const img = half.querySelector('picture img'), b = img.getBoundingClientRect();
    const at = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
    const k = Math.max(b.width / img.naturalWidth, b.height / img.naturalHeight);
    const w = img.naturalWidth * k, h = img.naturalHeight * k;
    return { box: half.getBoundingClientRect(), x: b.left + (b.width - w) * at[0], y: b.top + (b.height - h) * at[1], w, h };
  };
  const carry = async (half, small, back) => {
    const img = half.querySelector('picture img'), full = measure(half), { box } = small;
    const from = [box.top, full.box.right - box.right, full.box.bottom - box.bottom, box.left].map(v => `${v}px`).join(' ');
    half.style.setProperty('--from', from);
    if (!anim || !img.naturalWidth) return;
    /* For the journey the picture is laid out whole, so it only has to be moved and scaled. */
    Object.assign(img.style, { inset: 'auto', left: `${full.x}px`, top: `${full.y}px`, width: `${full.w}px`, height: `${full.h}px`, maxWidth: 'none' });
    const how = { duration: 1000, easing: 'cubic-bezier(.5, 0, .15, 1)', direction: back ? 'reverse' : 'normal', fill: 'both' };
    if (back) how.easing = 'cubic-bezier(.85, 0, .5, 1)'; /* the same curve, seen backwards */
    const runs = [
      half.animate({ clipPath: [`inset(${from})`, 'inset(0px)'] }, how),
      img.animate({ transform: [`translate(${small.x - full.x}px, ${small.y - full.y}px) scale(${small.w / full.w})`, 'none'] }, how),
    ];
    await Promise.all(runs.map(r => r.finished)).catch(() => {});
    return () => { runs.forEach(r => r.cancel()); img.removeAttribute('style'); };
  };
  const unfold = async half => {
    if (moving) return;
    moving = true;
    const small = measure(half);
    root.style.paddingRight = innerWidth - root.clientWidth + 'px';
    root.classList.add('locked');
    half.classList.add('is-full');
    const run = carry(half, small);
    half.offsetWidth; /* so the shades and texts fade from where they are */
    hush();
    half.classList.add('is-open');
    duo.classList.add('has-open');
    half.querySelector('.open').setAttribute('aria-expanded', 'true');
    both.focus({ preventScroll: true });
    (await run)?.();
    moving = false;
  };
  const fold = async () => {
    const half = halves.find(h => h.classList.contains('is-open'));
    if (moving || !half) return;
    moving = true;
    half.classList.remove('is-full');
    const small = measure(half); /* the window may have changed since */
    half.classList.add('is-full');
    const run = carry(half, small, true);
    half.classList.remove('is-open');
    duo.classList.remove('has-open');
    const end = await run;
    half.classList.remove('is-full');
    half.pick(0, true);
    end?.();
    root.classList.remove('locked');
    root.style.paddingRight = '';
    const button = half.querySelector('.open');
    button.setAttribute('aria-expanded', 'false');
    button.focus({ preventScroll: true });
    moving = false;
  };
  /* On the full screen: the row of small pictures chooses the large one. The first is the half's own picture; the others are
     laid over it in .views when they are asked for. */
  halves.forEach(half => {
    const picks = [...half.querySelectorAll('.strip button')], strip = half.querySelector('.strip'), views = half.querySelector('.views');
    const load = pick => { if (pick?.dataset.src) new Image().src = pick.dataset.src; };
    let on = 0, asked = 0;
    half.pick = async (n, now) => {
      n = (n + picks.length) % picks.length;
      if (now) { asked++; views.replaceChildren(); }
      if (n === on) return;
      on = n;
      const turn = ++asked;
      picks.forEach((b, k) => k === n ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
      half.querySelector('.steps b').textContent = n + 1;
      const b = picks[n];
      strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: anim && !now ? 'smooth' : 'auto' });
      if (now) return;
      const first = half.querySelector('picture img'), img = new Image();
      img.alt = '';
      img.src = b.dataset.src || first.currentSrc;
      if (b.dataset.src) img.style.setProperty('--at', b.dataset.at || '50%');
      else img.style.objectPosition = getComputedStyle(first).objectPosition;
      await img.decode().catch(() => {});
      if (turn !== asked) return; /* another one was chosen meanwhile */
      views.append(img);
      load(picks[(n + 1) % picks.length]);
      setTimeout(() => { while (views.firstChild !== img && img.isConnected) views.firstChild.remove(); }, anim ? 1150 : 0);
    };
    half.step = by => half.pick(on + by);
    half.querySelector('.open').addEventListener('click', () => { unfold(half); load(picks[1]); });
    picks.forEach((b, n) => b.addEventListener('click', () => half.pick(n)));
    half.querySelectorAll('[data-by]').forEach(b => b.addEventListener('click', () => half.step(+b.dataset.by)));
    let x = null, y = 0;
    half.addEventListener('touchstart', e => { x = e.target.closest('.strip') ? null : e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    half.addEventListener('touchend', e => {
      if (x === null || !half.classList.contains('is-open')) return;
      const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) half.step(dx < 0 ? 1 : -1);
    }, { passive: true });
  });
  both.addEventListener('click', fold);
  addEventListener('keydown', e => {
    if (!duo.classList.contains('has-open')) return;
    if (e.key === 'Escape') fold();
    const half = halves.find(h => h.classList.contains('is-open'));
    if (e.key === 'ArrowLeft') half.step(-1);
    if (e.key === 'ArrowRight') half.step(1);
    if (e.key === 'Tab') { /* stays inside the full screen */
      e.preventDefault();
      const stops = [both, ...half.querySelectorAll('.foot button')], at = stops.indexOf(document.activeElement);
      stops[(at + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
    }
  });
  } /* .duo */

  /* On phones the journey picture starts below the text above it (--lead in css). */
  const lead = document.querySelector('.journey-lead'), journey = lead?.closest('.journey');
  if (lead) new ResizeObserver(() => journey.style.setProperty('--lead', `${Math.round(lead.getBoundingClientRect().bottom - journey.getBoundingClientRect().top)}px`)).observe(lead);

  /* Sliders: buttons, arrow keys and swipe. */
  document.querySelectorAll('[data-slider]').forEach(root => {
    const slides = [...root.querySelectorAll('.slide')];
    const status = root.querySelector('[data-status]');
    const picks = root.querySelectorAll('[data-go]');
    let i = 0;
    /* The slides lie on top of each other. Each one is uncovered (--f, 0 to 1) over the one before it, and
       covered again on the way back, so a quick or half-finished change never shows a jump. */
    const turn = anim && glide(0, x => slides.forEach((s, n) => {
      if (!n) root.style.setProperty('--x', x.toFixed(4));
      const f = n ? Math.min(1, Math.max(0, x - n + 1)) : 1;
      const covered = n < slides.length - 1 && x >= n + 1;
      s.style.setProperty('--f', f.toFixed(4));
      s.style.setProperty('--away', Math.min(1, Math.max(-1, (x - n) / .4)).toFixed(4)); /* a text is gone before the next one starts */
      s.style.visibility = f && !covered ? 'visible' : 'hidden';
    }));
    const say = n => { status.textContent = `${n + 1} of ${slides.length}: ${slides[n].querySelector('h3').textContent}`; };
    const go = (n, now) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('is-on', k === i));
      root.style.setProperty('--i', i);
      picks.forEach((b, k) => k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'));
      if (turn) turn(i, now, root.matches('.spaces') ? PACE : 3.6);
      if (root.closest('.journey')) fly(i, now, 3.6);
    };
    /* Have the pictures ready before their turn. */
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      slides.forEach(s => { const img = s.querySelector('img'); if (!img) return; img.loading = 'eager'; img.decode?.().catch(() => {}); });
    }, { rootMargin: '150% 0px' });
    near.observe(root);
    const travel = anim && (root.matches('.spaces') ? story : tour)(root, slides, go);
    const step = by => {
      const to = travel ? travel(by) : null;
      if (to === null) go(i + by);
      say(to ?? i);
    };
    root.querySelector('[data-prev]')?.addEventListener('click', () => step(-1));
    root.querySelector('[data-next]')?.addEventListener('click', () => step(1));
    picks.forEach((b, n) => b.addEventListener('click', () => step(n - i)));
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

  /* Nourishment: one picture at a time, the next one coming by itself while the section is on screen.
     The count pauses and plays; with reduced motion nothing moves by itself and the count shows the next picture. */
  if (document.querySelector('.reel')) {
    const STAY = 5200;
    const reel = document.querySelector('.reel'), shots = [...reel.querySelectorAll('.shot')], count = reel.querySelector('.count');
    let at = 0, timer, shown = false, paused = !anim;
    shots.forEach((s, n) => { s.ariaHidden = String(n !== 0); });
    const ready = n => { const img = shots[n % shots.length].querySelector('img'); img.loading = 'eager'; return img.decode().catch(() => {}); };
    const next = async () => {
      const to = (at + 1) % shots.length;
      await ready(to);
      shots.forEach((s, n) => {
        s.classList.toggle('on', n === to);
        s.classList.toggle('next', n === to);
        s.classList.toggle('was', n === at);
        s.ariaHidden = String(n !== to);
      });
      at = to;
      count.querySelector('b').textContent = at + 1;
      ready(at + 1);
    };
    const run = () => {
      clearTimeout(timer);
      if (shown && !paused && !document.hidden) timer = setTimeout(async () => { await next(); run(); }, STAY);
    };
    if (!anim) count.setAttribute('aria-label', 'Next picture');
    count.addEventListener('click', () => {
      if (!anim) return next();
      paused = !paused;
      count.classList.toggle('paused', paused);
      count.setAttribute('aria-label', paused ? 'Play the pictures' : 'Pause the pictures');
      run();
    });
    document.addEventListener('visibilitychange', run);
    new IntersectionObserver(([e]) => { shown = e.isIntersecting; if (shown) ready(at + 1); run(); }, { threshold: .3 }).observe(reel);
  }

  /* Wellness, Nature, The Farm: css shows the text to a mouse; this does it for a tap and for the keyboard, one at a time. */
  {
    const worlds = [...document.querySelectorAll('.worlds li')];
    const open = li => worlds.forEach(w => {
      w.classList.toggle('lit', w === li);
      w.querySelector('button').setAttribute('aria-expanded', String(w === li));
    });
    worlds.forEach(li => {
      const button = li.querySelector('button');
      li.addEventListener('click', e => { if (e.pointerType !== 'mouse') open(li.classList.contains('lit') ? null : li); });
      button.addEventListener('focus', () => { if (button.matches(':focus-visible') && !root.classList.contains('by-pointer')) open(li); });
      button.addEventListener('blur', () => { if (li.classList.contains('lit')) open(null); });
      button.addEventListener('keydown', e => { if (e.key === 'Escape') open(null); });
    });
  }

  if (!anim) return;

  /* Number the parts that arrive one after another. */
  document.querySelectorAll('.intro-text, .stay-text, .tale-head, .tale-text, .purpose > div:last-child, .pillars, .card ul, .footer .wrap')
    .forEach(group => [...group.children].forEach((el, n) => el.style.setProperty('--n', n)));

  /* Start each block when it scrolls into view, once. Blocks already passed count as seen. */
  const ABOVE = '1000000px';
  const reveal = (selector, inset) => {
    const seen = new IntersectionObserver(entries => entries.forEach(e => {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      e.target.classList.add('in');
    }), { rootMargin: `${ABOVE} 0px -${inset}% 0px` });
    document.querySelectorAll(selector).forEach(el => seen.observe(el));
  };
  reveal('[data-in]', 14);
  reveal('[data-dissolve]', 10);

  /* The course picture opens to full width once most of it is on screen.
     Watch the section, not the picture: its clip-path would count as hidden area. */
  const purpose = document.querySelector('.purpose');
  const grow = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    grow.disconnect();
    purpose.classList.add('grown');
  }, { rootMargin: `${ABOVE} 0px -45% 0px` });
  if (purpose) grow.observe(purpose);

  /* The free height beside a picture, for its text to travel through (see "ride" in css). */
  const rides = [...document.querySelectorAll('.ride')].map(el => {
    const text = el.lastElementChild, pic = el.firstElementChild;
    const room = new ResizeObserver(() => {
      const c = getComputedStyle(text);
      el.style.setProperty('--room', Math.max(0, pic.offsetHeight - text.offsetHeight - parseFloat(c.marginTop) - parseFloat(c.marginBottom)));
    });
    room.observe(text);
    room.observe(pic);
    return { el, p: null };
  });

  /* The first flight, when the arc itself is on screen. */
  const launch = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    launch.disconnect();
    launched = true;
    ball(hole, false, 2.6);
  }, { rootMargin: `${ABOVE} 0px -35% 0px` });
  if (lead) launch.observe(lead);

  /* Drift tied to scrolling. Browsers that can do it in css (see "drift" there) do it more smoothly themselves. */
  const own = !CSS.supports('animation-timeline: view()');
  const drifting = [...document.querySelectorAll('[data-drift]')].filter(el => own || el.matches('.scene')).map(el => ({ el, d: null }));
  let due = false, last = 0;
  const drift = now => {
    due = false;
    const vh = innerHeight, pull = 1 - Math.exp(-Math.min(200, Math.max(8, now - last)) / 90);
    last = now;
    let moving = false;
    if (own) hero.style.setProperty('--s', Math.min(1, Math.max(0, scrollY / hero.offsetHeight)).toFixed(4));
    if (own) rides.forEach(o => {
      const b = o.el.getBoundingClientRect(), free = vh - b.height, u = Math.min(innerWidth, 2400) / 1920;
      const [early, late] = o.el.matches('.stay') ? [0, 0] : [40, 40];
      const from = Math.max(free, 0) + early * u, till = Math.min(free, 0) - late * u;
      const to = Math.min(1, Math.max(0, (from - b.top) / (from - till || 1)));
      if (o.p === null || Math.abs(to - o.p) < .0008) o.p = to;
      else { o.p += (to - o.p) * pull; moving = true; }
      o.el.style.setProperty('--ride', o.p.toFixed(4));
    });
    drifting.forEach(o => {
      const top = o.el.parentElement.getBoundingClientRect().top + o.el.offsetTop, h = o.el.offsetHeight;
      const to = Math.min(1, Math.max(-1, (top + h / 2 - vh / 2) / ((vh + h) / 2)));
      if (o.d === null || Math.abs(to) === 1 || Math.abs(to - o.d) < .0008) o.d = to;
      else { o.d += (to - o.d) * pull; moving = true; }
      o.el.style.setProperty('--d', o.d.toFixed(4));
    });
    if (moving) ask();
  };
  const ask = () => { if (!due) { due = true; requestAnimationFrame(drift); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  drift(performance.now());
})();
