/* The Golf Experience: the four chapters that rise over one another, and the list of names beside them that shows where you are.
   Everything follows the scroll position directly; nothing holds the page or moves by itself. Loaded before main.js, which looks
   after the header, menu, cookie notice, the entrances (data-in) and the frosted picture cards. */
(() => {
  const box = document.querySelector('.chapters');
  const chapters = [...box.querySelectorAll('.chapter')], marks = [...box.querySelectorAll('.mark')];
  const bar = box.querySelector('.x-bar');
  const wide = matchMedia('(min-width: 900px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0, x));
  let hold = 0, tall = 0;

  /* The names need room beside the text; without it the chapters do without them, and on low windows they simply follow one another. */
  const measure = () => {
    tall = innerHeight;
    hold = tall * .32;
    const fits = () => chapters.every(c => c.querySelector('.words > div').offsetHeight + 56 <= tall);
    const still = wide.matches && !calm.matches;
    box.classList.toggle('stack', still);
    box.classList.toggle('named', still);
    if (!fits()) box.classList.remove('named');
    if (!fits()) box.classList.remove('stack');
    if (box.classList.contains('stack')) follow();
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
    /* The mark stays at a name while its chapter is read and moves on with the next one; the names change halfway. */
    const step = Math.min(3, Math.max(0, Math.floor(past / turn)));
    bar.style.setProperty('--at', step < 3 ? step + clamp((past - step * turn - hold) / tall) : 3);
    const now = Math.min(3, Math.max(0, Math.floor((past + tall / 2) / turn)));
    marks.forEach((m, n) => n === now ? m.setAttribute('aria-current', 'step') : m.removeAttribute('aria-current'));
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
  box.closest('.fold-body').addEventListener('unfold', measure); /* it has no size while it is folded */
  measure();
})();
