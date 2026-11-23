(() => {
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  const hero = document.querySelector('.hero-art');
  let observer, frame = 0;
  let pointerX = 0, pointerY = 0;
  function render() {
    frame = 0;
    if (preference.matches || !hero) return;
    const depth = Math.min(window.scrollY, 800);
    hero.style.setProperty('--scroll-depth', `${depth}px`);
    hero.style.setProperty('--pointer-x', `${pointerX}px`);
    hero.style.setProperty('--pointer-y', `${pointerY}px`);
  }
  function schedule() { if (!frame && !preference.matches) frame = requestAnimationFrame(render); }
  function configure() {
    observer?.disconnect();
    document.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
    if (preference.matches) {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      hero?.style.removeProperty('--scroll-depth');
      hero?.style.removeProperty('--pointer-x');
      hero?.style.removeProperty('--pointer-y');
      return;
    }
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      }, { threshold: .08 });
      document.querySelectorAll('.section-head, .feature, .how > *, .faq > *, .closing').forEach((el, i) => {
        // Do not hide anything already in the viewport or above it.
        if (el.getBoundingClientRect().top < innerHeight) return;
        el.style.setProperty('--reveal-delay', `${i % 2 * 80}ms`);
        el.classList.add('reveal');
        el.classList.remove('is-visible');
        observer.observe(el);
      });
    }
    schedule();
  }
  window.addEventListener('scroll', schedule, { passive: true });
  if (matchMedia('(hover: hover) and (pointer: fine)').matches && hero) {
    hero.addEventListener('pointermove', e => {
      const rect = hero.getBoundingClientRect();
      pointerX = (e.clientX - rect.left - rect.width / 2) * .045;
      pointerY = (e.clientY - rect.top - rect.height / 2) * .045;
      schedule();
    });
    hero.addEventListener('pointerleave', () => { pointerX = 0; pointerY = 0; schedule(); });
  }
  preference.addEventListener('change', configure);
  configure();
})();
