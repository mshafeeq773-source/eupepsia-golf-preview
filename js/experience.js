/* The Golf Experience: the four chapters that rise over one another. The list of their names at the right edge was
   removed on 2027-01-02 (Shafeeq). Everything follows the scroll position directly; nothing holds the page or moves by itself. Loaded before main.js, which looks
   after the header, menu, cookie notice, the entrances (data-in) and the frosted picture cards. */
(() => {
  const box = document.querySelector('.chapters');
  const chapters = [...box.querySelectorAll('.chapter')];
  const wide = matchMedia('(min-width: 900px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = x => Math.min(1, Math.max(0, x));
  let hold = 0, tall = 0;

  /* On windows too low for the texts the chapters simply follow one another. */
  const measure = () => {
    tall = innerHeight;
    hold = tall * .32;
    const fits = chapters.every(c => c.querySelector('.words > div').offsetHeight + 56 <= tall);
    box.classList.toggle('stack', wide.matches && !calm.matches && fits);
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
  };
  addEventListener('scroll', () => {
    if (box.classList.contains('stack')) follow();
  }, { passive: true });
  addEventListener('resize', measure);
  calm.addEventListener('change', measure);
  document.fonts?.ready.then(measure);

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
