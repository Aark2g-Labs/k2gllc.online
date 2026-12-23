// Character animations, scroll scenes and parallax. Without this file, or with
// Reduce Motion on, the page shows still pictures and finished scenes.
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  const root = document.documentElement;
  root.classList.add('motion');
  const clamp = (n, min = 0, max = 1) => Math.min(max, Math.max(min, n));

  // Characters: 48 frames on an 8 x 6 sheet, loaded shortly before they are seen.
  const COLUMNS = 8, ROWS = 6, FRAMES = COLUMNS * ROWS;
  const loadSheet = name => {
    if (name === 'rest') return Promise.reject(new Error('still only'));
    const image = new Image();
    image.src = `/assets/motion/${name}.webp`;
    return image.decode().then(() => image.src);
  };
  const visible = new Set();
  let ticking = false;
  const wake = () => { if (!ticking && visible.size) { ticking = true; requestAnimationFrame(tick); } };
  const show = (hero, frame) => {
    if (hero.frame === frame) return;
    hero.frame = frame;
    hero.sheet.style.backgroundPosition =
      `${frame % COLUMNS / (COLUMNS - 1) * 100}% ${Math.floor(frame / COLUMNS) / (ROWS - 1) * 100}%`;
  };
  // Swaps in another animation. `then` runs when a single pass has finished.
  const perform = (hero, { url, seconds, once = false, then = null }) => {
    hero.sheet.style.backgroundImage = `url(${url})`;
    Object.assign(hero, { url, seconds, once, then, start: null, frame: null, done: false });
    show(hero, 0);
    wake();
  };

  // Where the cursor is. Touch screens have none, so characters stay upright.
  let cursor = null;
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    addEventListener('pointermove', event => { cursor = { x: event.clientX, y: event.clientY }; wake(); }, { passive: true });
    root.addEventListener('pointerleave', () => { cursor = null; wake(); });
  }
  // Leans a character toward the cursor. Returns true while it is still moving.
  const lean = hero => {
    let x = 0, y = 0;
    if (cursor) {
      const box = hero.el.getBoundingClientRect();
      x = clamp((cursor.x - box.left - box.width / 2) / (innerWidth * .4), -1, 1);
      y = clamp((cursor.y - box.top - box.height / 2) / (innerHeight * .5), -1, 1);
    }
    hero.x += (x - hero.x) * .1;
    hero.y += (y - hero.y) * .1;
    const moving = Math.abs(x - hero.x) + Math.abs(y - hero.y) > .002;
    if (!moving) { hero.x = x; hero.y = y; }
    hero.sheet.style.transform = `perspective(700px) translate(${(hero.x * 12).toFixed(2)}px,${(hero.y * 7).toFixed(2)}px) `
      + `rotateY(${(hero.x * 17).toFixed(2)}deg) rotateX(${(hero.y * -9).toFixed(2)}deg) rotate(${(hero.x * 5).toFixed(2)}deg)`;
    return moving;
  };
  const tick = now => {
    let busy = false;
    visible.forEach(hero => {
      if (!hero.ready) return;
      if (lean(hero)) busy = true;
      if (hero.done) return;
      busy = true;
      hero.start ??= now;
      const passes = (now - hero.start) / 1000 / hero.seconds;
      if (hero.once && passes >= 1) {
        show(hero, FRAMES - 1);
        hero.done = true;
        const { then } = hero;
        hero.then = null;
        then?.();
        return;
      }
      show(hero, Math.floor(passes % 1 * FRAMES));
    });
    ticking = busy;
    if (busy) requestAnimationFrame(tick);
  };

  // Clicks and taps: a hop, then a cheer or a burst of confetti.
  let cheerSheet;
  const loadCheer = () => cheerSheet ??= loadSheet('success').catch(() => { cheerSheet = null; });
  const COLORS = ['#ffcd2e', '#d8432b', '#2fb39f', '#8095b5'];
  const confetti = el => {
    for (let i = 0; i < 16; i++) {
      const bit = document.createElement('i');
      bit.className = 'bit';
      bit.style.background = COLORS[i % COLORS.length];
      el.append(bit);
      const angle = Math.PI * (1.1 + Math.random() * .8), reach = el.offsetWidth * (.3 + Math.random() * .3);
      const x = Math.cos(angle) * reach, y = Math.sin(angle) * reach;
      bit.animate([
        { transform: 'translate(0,0)', opacity: 1 },
        { transform: `translate(${x}px,${y}px) rotate(200deg)`, opacity: 1, offset: .45, easing: 'ease-in' },
        { transform: `translate(${x * 1.25}px,${y + reach * .9}px) rotate(520deg)`, opacity: 0 }
      ], { duration: 1100 + Math.random() * 300, easing: 'cubic-bezier(.1,.8,.4,1)' }).finished.finally(() => bit.remove());
    }
  };
  const hopOnce = hero => hero.el.querySelector('.hop').animate([
      { transform: 'none' },
      { transform: 'scale(1.07,.9)', offset: .16 },
      { transform: 'translateY(-9%) scale(.96,1.05)', offset: .48 },
      { transform: 'scale(1.04,.95)', offset: .8 },
      { transform: 'none' }
    ], { duration: 560, easing: 'ease-out' });
  const react = async hero => {
    if (!hero.ready || hero.reacting) return;
    hero.reacting = true;
    const hop = hopOnce(hero);
    const url = 'cheers' in hero.el.dataset && await loadCheer();
    // The opening scene is left to finish before anything replaces it.
    if (!url || hero.opening) {
      confetti(hero.el);
      await hop.finished.catch(() => {});
      hero.reacting = false;
      return;
    }
    const { url: before, seconds, once } = hero;
    perform(hero, { url, seconds: 2, once: true, then: () => {
      hero.reacting = false;
      if (!once) perform(hero, { url: before, seconds });
    } });
  };

  const heroes = new Map([...document.querySelectorAll('[data-hero]')].map(el => [el, { el, x: 0, y: 0 }]));
  const near = new IntersectionObserver(entries => entries.forEach(async ({ target, isIntersecting }) => {
    if (!isIntersecting) return;
    near.unobserve(target);
    const hero = heroes.get(target);
    const { hero: name, seconds, next } = target.dataset;
    try {
      const url = await loadSheet(name);
      const nextSheet = next && loadSheet(next).catch(() => null);
      const hopper = document.createElement('span');
      hopper.className = 'hop';
      hero.sheet = document.createElement('span');
      hero.sheet.className = 'sheet';
      hopper.append(hero.sheet);
      target.append(hopper);
      hero.opening = Boolean(next);
      perform(hero, { url, seconds: +seconds, once: 'once' in target.dataset, then: next && (async () => {
        const nextUrl = await nextSheet;
        hero.opening = false;
        if (nextUrl) perform(hero, { url: nextUrl, seconds: 2.6 });
      }) });
      hero.ready = true;
      if (!hero.mood || hero.mood === name) target.classList.add('ready');
      wake();
    } catch { /* The still picture stays. */ }
  }), { rootMargin: '500px' });
  const seen = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
    const hero = heroes.get(target);
    if (isIntersecting) { visible.add(hero); wake(); } else visible.delete(hero);
  }), { threshold: .35 });
  heroes.forEach((hero, el) => {
    near.observe(el);
    seen.observe(el);
    el.addEventListener('click', () => react(hero));
    el.addEventListener('cheer', () => react(hero));
    el.addEventListener('gulp', () => { if (hero.ready) hopOnce(hero); });
    el.addEventListener('mood', async ({ detail: { name, seconds } }) => {
      hero.mood = name;
      const url = await loadSheet(name).catch(() => null);
      if (hero.mood !== name || !hero.sheet) return;
      // A mood without an animation shows its still picture.
      el.classList.toggle('ready', Boolean(url));
      if (url) perform(hero, { url, seconds });
    });
    if ('cheers' in el.dataset) el.addEventListener('pointerenter', loadCheer, { once: true });
  });

  // Scroll scenes.
  const top = document.querySelector('.hero');
  const art = top.querySelector('.hero-art');
  const slips = [...document.querySelectorAll('.slip')];
  const layers = [...document.querySelectorAll('[data-depth]')].map(el => ({ el, depth: +el.dataset.depth }));
  const scan = document.querySelector('.scan');
  const pin = scan.querySelector('.pin');
  const paper = scan.querySelector('.paper');
  const lines = [...paper.querySelectorAll('[data-line]')];
  const rows = [...scan.querySelectorAll('.found [data-line]')];
  const steps = [...document.querySelectorAll('.step')];
  const screens = [...document.querySelectorAll('.screens img')];
  let view = 0, slipStart = 0, scanBox, linePositions = [];

  const pageTop = el => {
    let y = 0;
    for (let node = el; node; node = node.offsetParent) y += node.offsetTop;
    return y;
  };
  const measure = () => {
    view = innerHeight;
    // On phones the picture sits below the text, so the receipts wait until it is in view.
    slipStart = Math.max(0, pageTop(art) + art.offsetHeight / 2 - view * .5);
    layers.forEach(layer => { layer.middle = pageTop(layer.el) + layer.el.offsetHeight / 2; });
    scanBox = { top: pageTop(scan), length: scan.offsetHeight - pin.offsetHeight, held: getComputedStyle(pin).position === 'sticky' };
    linePositions = lines.map(line => (line.offsetTop + line.offsetHeight) / paper.offsetHeight);
    steps.forEach(step => { step.middle = pageTop(step) + step.offsetHeight / 2; });
  };
  const render = () => {
    queued = false;
    const y = scrollY;
    const small = innerWidth < 900 ? .55 : 1;

    const gone = clamp((y - slipStart) / ((top.offsetHeight - slipStart) * .8));
    if (y < top.offsetHeight) slips.forEach(slip => {
      const { x, y: rise, turn } = slip.dataset;
      slip.style.transform = `translate3d(${x * gone * small}px,${rise * gone * small}px,0) rotate(${turn * gone}deg)`;
    });
    layers.forEach(({ el, depth, middle }) => {
      const offset = middle - y - view / 2;
      if (Math.abs(offset) < view * 1.3) el.style.transform = `translate3d(0,${(offset * depth * small).toFixed(1)}px,0)`;
    });

    if (scanBox.held) {
      // The first and last parts are pauses, so nothing is missed.
      const progress = clamp(((y - scanBox.top) / scanBox.length - .08) / .74);
      paper.style.setProperty('--scan', progress);
      paper.classList.toggle('scanning', progress > 0 && progress < 1);
      lines.forEach((line, i) => {
        const read = progress >= linePositions[i] || progress === 1;
        line.classList.toggle('read', read);
        rows[i].classList.toggle('read', read);
      });
    } else {
      [...lines, ...rows].forEach(el => el.classList.add('read'));
    }

    let current = 0;
    steps.forEach((step, i) => { if (step.middle - y < view * .72) current = i; });
    screens.forEach((screen, i) => screen.classList.toggle('current', i === current));
  };
  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(render); } };
  const refresh = () => { measure(); queue(); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', refresh);
  addEventListener('load', refresh);
  document.fonts?.ready.then(refresh);
  new ResizeObserver(refresh).observe(document.body);
  refresh();
})();
