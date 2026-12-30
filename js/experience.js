/* The Golf Experience: the four chapters that rise over one another, and the golf ball that rolls from one to the next.
   Everything follows the scroll position directly; nothing holds the page or moves by itself. Loaded before main.js, which looks
   after the header, menu, cookie notice, the entrances (data-in) and the frosted picture cards. */
(() => {
  const box = document.querySelector('.chapters');
  const chapters = [...box.querySelectorAll('.chapter')], marks = [...box.querySelectorAll('.mark')];
  const ball = box.querySelector('.roll'), track = box.querySelector('.x-line');
  const wide = matchMedia('(min-width: 900px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const STOPS = [0, .31, .62, .9]; // where the marks sit on the line; the hole is at 1
  marks.forEach((m, n) => m.style.setProperty('--y', STOPS[n] * 100 + '%'));
  const clamp = x => Math.min(1, Math.max(0, x));
  let hold = 0, tall = 0, long = 0, goal = 0, at = 0, frame = 0;

  const measure = () => {
    box.classList.remove('stack');
    tall = innerHeight;
    const fits = chapters.every(c => c.querySelector('.words > div').offsetHeight + 72 <= tall);
    if (!wide.matches || calm.matches || !fits) return;
    box.classList.add('stack');
    hold = tall * .32;
    long = track.offsetHeight;
    follow();
    at = goal;
    paint();
  };
  const paint = () => {
    const drop = clamp((at - .975) / .025), y = at * long;
    ball.style.transform = `translateY(${y}px) rotate(${y / 16}rad) scale(${1 - drop * .45})`;
    ball.style.opacity = 1 - drop;
    track.style.setProperty('--at', at);
    marks.forEach((m, n) => m.classList.toggle('past', at > STOPS[n] - .01));
  };
  /* The ball runs a little behind the page, as if it had weight. */
  const roll = () => {
    at += (goal - at) * .14;
    if (Math.abs(goal - at) < .0004) at = goal;
    paint();
    frame = at === goal ? 0 : requestAnimationFrame(roll);
  };
  const follow = () => {
    const past = -box.getBoundingClientRect().top, turn = tall + hold;
    chapters.forEach((c, n) => {
      const i = clamp((past - (n - 1) * turn - hold) / tall);
      c.style.setProperty('--in', i);
      c.style.setProperty('--on', clamp((past - n * turn) / hold));
      c.style.setProperty('--out', n < 3 ? clamp((past - n * turn - hold) / tall) : 0);
      c.inert = n < 3 && past >= (n + 1) * turn - 1;
    });
    /* A quarter of each way while a chapter is read, the rest while the next one comes up. */
    const n = Math.min(3, Math.max(0, Math.floor(past / turn))), rest = past - n * turn;
    const read = clamp(rest / hold), rise = clamp((rest - hold) / tall), next = STOPS[n + 1] ?? 1;
    goal = past <= 0 ? 0 : STOPS[n] + (next - STOPS[n]) * (n === 3 ? clamp(rest / (hold * .8)) : read * .22 + rise * .78);
  };
  addEventListener('scroll', () => {
    if (!box.classList.contains('stack')) return;
    follow();
    frame ||= requestAnimationFrame(roll);
  }, { passive: true });
  addEventListener('resize', measure);
  calm.addEventListener('change', measure);
  document.fonts?.ready.then(measure);
  marks.forEach((m, n) => m.addEventListener('click', e => {
    e.preventDefault();
    scrollTo({ top: box.getBoundingClientRect().top + scrollY + n * (tall + hold) + 2 });
  }));

  /* Have the pictures ready before their turn. */
  const near = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    near.disconnect();
    chapters.forEach(c => { c.querySelector('img').loading = 'eager'; });
  }, { rootMargin: '100% 0px' });
  near.observe(box);

  /* Number the parts that arrive one after another. */
  document.querySelectorAll('.rise').forEach(g => [...g.children].forEach((el, n) => el.style.setProperty('--n', n)));
  measure();
})();
