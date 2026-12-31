// The dot in the logo is a ball. It hops across the letters at random, under
// one constant gravity, and they give under it like springs. It then drops
// home and bounces to rest. While the band plays, it lands on the beat.
{
  const ball = document.querySelector('.word .dot'), letters = [...document.querySelectorAll('.word g')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const G = 1080, R = 10, home = { x: 233, y: 77 };   // logo units, seconds
  const spots = [{ x: 13, y: -6, on: 0 }, { x: 62, y: 15, on: 1 }, { x: 103, y: 14, on: 2 }, { x: 152, y: 14, on: 2 }, { x: 184, y: 15, on: 3 }];
  const now = () => performance.now() / 1000;
  const give = letters.map(() => ({ at: -9, amp: 0 }));
  let at = home, state = null, hops = 0, running = false, timer = 0, beat = { at: -9, period: 0 };

  const paint = (x, y, wide = 1, tall = 1, tilt = 0) => {
    ball.style.transform = `translate(${x - home.x}px,${y - home.y}px) rotate(${tilt}rad) scale(${wide},${tall}) rotate(${-tilt}rad)`;
  };
  const band = t => t - beat.at < beat.period * 1.5;
  const away = () => { const list = spots.filter(s => s !== at); return list[Math.floor(Math.random() * list.length)]; };
  // Leave for a place, either to peak a given height above it or to land at a given time.
  const fly = (t, to, clear, flight) => {
    let vy;
    if (flight) vy = (at.y - to.y + G * flight * flight / 2) / flight;
    else {
      const peak = Math.min(at.y, to.y) - clear;
      vy = Math.sqrt(2 * G * (at.y - peak));
      flight = (vy + Math.sqrt(2 * G * (to.y - peak))) / G;
    }
    state = { kind: 'air', t, from: at, to, vy, vx: (to.x - at.x) / flight, flight };
  };
  const leave = t => {
    if (still.matches) return finish();
    if (band(t)) {
      // Aim for the next beat. Slow beats get two hops, or the ball would leave the page.
      const gap = beat.period / Math.ceil(beat.period / .64);
      let land = beat.at + Math.ceil((t + .2 - beat.at) / gap) * gap;
      if (land - t > .66) land -= gap / 2;
      hops = 0;
      return fly(t, away(), 0, land - t);
    }
    if (hops-- > 0) return fly(t, away(), 17 + Math.random() * 12);
    fly(t, { x: 226, y: 77, home: true }, 17 + Math.random() * 6);
  };
  const finish = () => {
    state = null; running = false; at = home; hops = 0;
    ball.style.transform = '';
    clearTimeout(timer);
    timer = setTimeout(start, 1400 + Math.random() * 2400);
  };
  const start = () => {
    clearTimeout(timer);
    if (running) return;
    if (still.matches || document.hidden) return finish();
    hops = 2 + Math.floor(Math.random() * 5);
    state = { kind: 'crouch', t: now() };
    running = true;
    requestAnimationFrame(frame);
  };
  const frame = () => {
    const t = now();
    // Several short steps can end within one frame.
    for (let guard = 0; state && guard < 6; guard++) {
      const s = state, age = t - s.t;
      if (s.kind === 'crouch') {
        const long = band(t) ? .05 : .2;
        if (age >= long) { leave(s.t + long); continue; }
        const d = 4.5 * Math.sin(age / long * Math.PI / 2);
        paint(at.x, at.y + d, 1 + d / 22, 1 - d / R * .9);
        break;
      }
      if (s.kind === 'air') {
        if (age >= s.flight) {
          const hard = G * s.flight - s.vy;
          at = s.to;
          state = { kind: 'touch', t: s.t + s.flight, hard, vx: s.vx, amp: Math.min(6.5, hard * .014), long: .085 };
          if (at.on !== undefined) give[at.on] = { at: state.t, amp: state.amp, long: state.long };
          continue;
        }
        const vy = G * age - s.vy, speed = Math.hypot(s.vx, vy), stretch = Math.min(.09, speed / 6000);
        paint(s.from.x + s.vx * age, s.from.y - s.vy * age + G * age * age / 2, 1 + stretch, 1 - stretch * .8, Math.atan2(vy, s.vx));
        break;
      }
      // Touching: the ball flattens most in the middle, with its base on the letter.
      if (age >= s.long) {
        const t2 = s.t + s.long;
        if (!at.home) { leave(t2); continue; }
        // Home is solid ground. Each bounce keeps just over half the speed.
        const vy = s.hard * .56;
        if (band(t2)) { at = home; leave(t2); continue; }
        if (vy < 34) { finish(); break; }
        const flight = 2 * vy / G, x = at.x + (home.x - at.x) * .55;
        state = { kind: 'air', t: t2, from: at, to: { x, y: 77, home: true }, vy, vx: (x - at.x) / flight, flight };
        continue;
      }
      const d = s.amp * Math.sin(age / s.long * Math.PI), tall = 1 - d / R * .62;
      paint(at.x, at.y + R * (1 - tall) + (at.home ? 0 : d * .5), 1 / Math.sqrt(tall), tall);
      break;
    }
    letters.forEach((el, i) => {
      const { at: hitAt, amp, long } = give[i], age = t - hitAt;
      if (age > 1.2) { if (el.style.transform) el.style.transform = ''; return; }
      const d = age < long ? amp * .5 * Math.sin(age / long * Math.PI) : -amp * .5 * Math.exp(-(age - long) * 8) * Math.sin((age - long) * 34);
      el.style.transform = `scale(${1 + d / 90},${1 - d / 48})`;
    });
    if (running || give.some(g => t - g.at <= 1.3)) requestAnimationFrame(frame);
  };
  addEventListener('laya-beat', e => {
    beat = { at: now(), period: e.detail };
    if (!running && !still.matches) start();
  });
  timer = setTimeout(start, 900);
}
