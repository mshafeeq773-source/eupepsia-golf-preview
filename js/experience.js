/* The Golf Experience: the four chapters that rise over one another, and the bar below them that shows where you are.
   Everything follows the scroll position directly; nothing holds the page or moves by itself. Loaded before main.js, which looks
   after the header, menu, cookie notice, the entrances (data-in) and the frosted picture cards. */
(() => {
  const box = document.querySelector('.chapters');
  const chapters = [...box.querySelectorAll('.chapter')], marks = [...box.querySelectorAll('.mark')];
  const bar = box.querySelector('.x-bar');
  const wide = matchMedia('(min-width: 900px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0, x));
  let hold = 0, tall = 0;

  const measure = () => {
    box.classList.remove('stack');
    tall = innerHeight;
    if (!wide.matches || calm.matches) return;
    box.classList.add('stack');
    const room = tall - bar.offsetHeight - 56;
    if (chapters.some(c => c.querySelector('.words > div').offsetHeight > room)) return box.classList.remove('stack');
    hold = tall * .32;
    follow();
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
    /* A name's line fills from the moment its chapter stands still until the next one does; the name changes halfway up. */
    const now = Math.min(3, Math.max(0, Math.floor((past + tall / 2) / turn)));
    marks.forEach((m, n) => {
      m.style.setProperty('--fill', clamp((past - n * turn) / (n < 3 ? turn : hold)));
      n === now ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current');
    });
  };
  addEventListener('scroll', () => {
    if (box.classList.contains('stack')) follow();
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
