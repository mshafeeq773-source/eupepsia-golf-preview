/* The Golf Experience: the four steps in their box, and the pictures that open their lists.
   Loaded before main.js, which looks after the header, menu, cookie notice and the entrances (data-in). */
(() => {
  const root = document.documentElement;
  const section = document.querySelector('.expect'), box = section.querySelector('.box'), stage = section.querySelector('.x-hold');
  const steps = [...section.querySelectorAll('.step')], views = [...section.querySelectorAll('.view')];
  const wide = matchMedia('(min-width: 900px)');
  root.classList.add('live');
  let on = -1, due = false;

  const show = k => {
    if (k === on) return;
    on = k;
    steps.forEach((s, n) => {
      s.classList.toggle('now', n === k);
      s.classList.toggle('far1', n - k === 2);
      s.classList.toggle('far2', n - k === 3);
      s.querySelector('button').setAttribute('aria-expanded', String(n === k));
    });
    views.forEach((v, n) => v.classList.toggle('on', n <= k));
  };

  /* The box is as tall as its longest step needs, so it never changes its size. Then: does it fit into the window? */
  const measure = () => {
    if (!wide.matches) return;
    const list = section.querySelector('.path'), css = getComputedStyle(list);
    const names = 3 * 46, need = Math.max(...steps.map(s => s.querySelector('.fold > div').scrollHeight));
    box.style.setProperty('--tall', Math.ceil(need + names + 30 + parseFloat(css.paddingTop) + parseFloat(css.paddingBottom)) + 'px');
    section.classList.remove('free');
    section.classList.toggle('free', stage.firstElementChild.offsetHeight > innerHeight - 8);
    tick();
  };
  const run = () => section.offsetHeight - innerHeight;
  const tick = () => {
    due = false;
    if (!wide.matches || section.classList.contains('free')) return show(Math.max(on, 0));
    const p = Math.min(1, Math.max(0, -section.getBoundingClientRect().top / Math.max(1, run())));
    show(Math.min(3, Math.floor(p * 4)));
  };
  const ask = () => { if (!due) { due = true; requestAnimationFrame(tick); } };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', measure);
  document.fonts?.ready.then(measure);

  steps.forEach((s, k) => s.querySelector('button').addEventListener('click', () => {
    if (section.classList.contains('free')) show(k);
    else scrollTo({ top: section.getBoundingClientRect().top + scrollY + run() * (k + .5) / 4 });
  }));

  /* Have the pictures ready before their turn. */
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting || !wide.matches) return;
    near.disconnect();
    views.forEach(v => { v.querySelector('img').loading = 'eager'; });
  }, { rootMargin: '100% 0px' });
  near.observe(section);

  /* What the stay includes: one list at a time, on hover, on a tap or by keyboard. */
  const tiles = [...document.querySelectorAll('.tile')];
  const light = t => tiles.forEach(x => {
    x.classList.toggle('shows', x === t);
    x.querySelector('button').setAttribute('aria-expanded', String(x === t));
  });
  tiles.forEach(t => {
    const button = t.querySelector('button');
    button.addEventListener('click', () => light(t));
    button.addEventListener('focus', () => light(t));
    button.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') light(t); });
  });

  /* Number the parts that arrive one after another. */
  document.querySelectorAll('.rise, .fold > div, .tiles').forEach(g => [...g.children].forEach((el, n) => el.style.setProperty('--n', n)));
  measure();
})();
