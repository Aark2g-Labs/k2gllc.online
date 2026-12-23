// Things to play with: feed the wallet, pull the price tag, turn the 30-day
// dial, and a printed receipt of the visit. They work with Reduce Motion on,
// just without the movement. Nothing here is stored or sent.
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector, from = document) => from.querySelector(selector);
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const money = n => `$${n.toFixed(2)}`;
  const tell = (el, type, detail) => el.dispatchEvent(new CustomEvent(type, { detail }));
  document.documentElement.classList.add('js');

  const visit = { began: Date.now(), feet: 0, fed: [], pokes: 0, pulled: 0, days: 0 };

  // 1. Feed the wallet.
  const wallet = $('.hero-art .saver'), bubble = $('.bubble');
  const papers = [...document.querySelectorAll('.slip button')];
  const loose = () => papers.filter(paper => !paper.disabled && paper.offsetParent);
  const mouth = () => {
    const box = wallet.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height * .55, reach: box.width * .42 };
  };
  const middle = el => {
    const box = el.getBoundingClientRect();
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  };
  const feed = async (paper, moved = { x: 0, y: 0 }) => {
    if (paper.disabled) return;
    paper.disabled = true;
    const from = middle(paper), to = mouth();
    if (!calm) {
      paper.parentElement.classList.add('held');
      await paper.animate([
        { translate: `${moved.x}px ${moved.y}px`, scale: 1 },
        { translate: `${moved.x + to.x - from.x}px ${moved.y + to.y - from.y - 70}px`, scale: .6, offset: .6 },
        { translate: `${moved.x + to.x - from.x}px ${moved.y + to.y - from.y}px`, scale: .1 }
      ], { duration: 460, easing: 'ease-in' }).finished.catch(() => {});
    }
    paper.parentElement.hidden = true;
    visit.fed.push(+paper.dataset.total);
    const left = loose().length, total = money(visit.fed.reduce((sum, n) => sum + n, 0));
    bubble.textContent = left ? `Got it. ${visit.fed.length} saved, ${total} so far.` : `That's all of them. ${total}, saved.`;
    tell(wallet, left ? 'gulp' : 'cheer');
  };
  papers.forEach(paper => {
    let start = null, dragged = false, moved = { x: 0, y: 0 };
    paper.addEventListener('pointerdown', event => {
      dragged = false;
      // Fingers tap instead, so a swipe that begins on a receipt still scrolls.
      if (event.pointerType === 'touch' || event.button) return;
      start = { x: event.clientX, y: event.clientY };
      moved = { x: 0, y: 0 };
      paper.setPointerCapture(event.pointerId);
    });
    paper.addEventListener('pointermove', event => {
      if (!start) return;
      moved = { x: event.clientX - start.x, y: event.clientY - start.y };
      if (!dragged && Math.hypot(moved.x, moved.y) < 5) return;
      dragged = true;
      paper.parentElement.classList.add('held');
      paper.style.translate = `${moved.x}px ${moved.y}px`;
    });
    const drop = cancelled => {
      if (!start) return;
      start = null;
      if (!dragged) return;
      const at = middle(paper), to = mouth();
      if (!cancelled && Math.hypot(at.x - to.x, at.y - to.y) < to.reach) { feed(paper, moved); return; }
      paper.style.translate = '';
      paper.parentElement.classList.remove('held');
      if (!calm) paper.animate([{ translate: `${moved.x}px ${moved.y}px` }, { translate: '0 0' }],
        { duration: 380, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    };
    paper.addEventListener('pointerup', () => drop(false));
    paper.addEventListener('pointercancel', () => drop(true));
    paper.addEventListener('click', () => { if (!dragged) feed(paper); dragged = false; });
  });

  // 2. Pull the price tag down.
  const rig = $('.rig'), tag = $('.tag', rig), off = $('input', rig), PAID = 24.99;
  const showPrice = () => {
    const n = +off.value;
    rig.style.setProperty('--off', n);
    $('b', tag).textContent = money(PAID - n);
    $('#sign').textContent = money(PAID - n);
    $('#ask').textContent = n ? `${money(n)} back` : 'Nothing yet';
    off.setAttribute('aria-valuetext', `Sign says ${money(PAID - n)}, ${n ? `ask for ${money(n)} back` : 'nothing to ask for yet'}`);
  };
  const pulled = () => { visit.pulled = Math.max(visit.pulled, +off.value); };
  off.addEventListener('input', () => { showPrice(); pulled(); });
  off.addEventListener('change', () => { if (+off.value) tell($('.saver', rig), 'cheer'); });
  let pull = null;
  tag.addEventListener('pointerdown', event => {
    pull = { y: event.clientY, from: +off.value };
    tag.setPointerCapture(event.pointerId);
    rig.classList.add('held');
  });
  tag.addEventListener('pointermove', event => {
    if (!pull) return;
    const n = clamp(Math.round(pull.from + (event.clientY - pull.y) / 13), 0, 10);
    if (n !== +off.value) { off.value = n; showPrice(); pulled(); }
  });
  const letGo = () => {
    if (!pull) return;
    if (+off.value > pull.from) tell($('.saver', rig), 'cheer');
    pull = null;
    rig.classList.remove('held');
  };
  tag.addEventListener('pointerup', letGo);
  tag.addEventListener('pointercancel', letGo);
  showPrice();

  // 3. The 30-day dial.
  const dial = $('.dial'), day = $('input', dial), LAST = 31;
  const keeper = $('.saver', dial);
  let mood = 'idle';
  const showDay = () => {
    const n = +day.value, left = 30 - n;
    dial.style.setProperty('--turn', n / LAST);
    $('#left').textContent = left > 0 ? `${left} day${left === 1 ? '' : 's'} left` : left === 0 ? 'Last day' : 'Too late';
    $('#advice').textContent =
      n < 15 ? "Check the sign the next time you're in the store."
      : n < 23 ? 'Worth a look on your next trip.'
      : n < 30 ? 'PaperTrail reminds you on the last Friday before the 30 days end.'
      : n === 30 ? 'Ask at the membership counter today.'
      : 'The refund window has closed.';
    day.setAttribute('aria-valuetext', `Day ${n}. ${$('#left').textContent}`);
    $('#day').textContent = n === 0 ? 'The day you buy it' : `Day ${n}`;
    const next = n < 23 ? 'idle' : n <= 30 ? 'retry' : 'rest';
    if (next === mood) return;
    mood = next;
    $('img', keeper).src = `/assets/motion/${next}-still.webp`;
    tell(keeper, 'mood', { name: next, seconds: 2.6 });
  };
  day.addEventListener('input', () => { visit.days = Math.max(visit.days, +day.value); showDay(); });
  const ring = $('.ring', dial);
  let turning = false;
  const turn = (event, grabbed = false) => {
    const at = middle(ring);
    const angle = (Math.atan2(event.clientX - at.x, at.y - event.clientY) / (2 * Math.PI) + 1) % 1;
    const n = clamp(Math.round(angle * LAST), 0, LAST);
    const now = +day.value, apart = Math.abs(n - now);
    // Both ends meet at the top. Crossing it stops at the end you came from.
    const crossed = apart > LAST / 2 && (!grabbed || LAST - apart <= 3);
    const next = crossed ? (now > LAST / 2 ? LAST : 0) : n;
    if (next !== now) { day.value = next; visit.days = Math.max(visit.days, next); showDay(); }
  };
  ring.addEventListener('pointerdown', event => {
    turning = true;
    ring.setPointerCapture(event.pointerId);
    turn(event, true);
  });
  // Keeps the page from scrolling while a finger turns the dial.
  ring.addEventListener('touchstart', event => event.preventDefault(), { passive: false });
  ring.addEventListener('pointermove', event => { if (turning) turn(event); });
  ['pointerup', 'pointercancel'].forEach(type => ring.addEventListener(type, () => { turning = false; }));
  showDay();

  // 4. A receipt for the visit.
  let lastY = scrollY;
  addEventListener('scroll', () => { visit.feet += Math.abs(scrollY - lastY) / 96 / 12; lastY = scrollY; }, { passive: true });
  document.querySelectorAll('.saver').forEach(el => el.addEventListener('click', () => { visit.pokes += 1; }));
  const printer = $('.printer'), list = $('.lines', printer);
  const print = () => {
    const seconds = Math.round((Date.now() - visit.began) / 1000);
    const all = visit.fed.length + loose().length;
    const lines = [
      ['Time here', seconds < 60 ? `${seconds} sec` : `${Math.floor(seconds / 60)} min ${seconds % 60} sec`],
      ['Scrolled', `${Math.max(1, Math.round(visit.feet))} ft`],
      ['Receipts rescued', `${visit.fed.length} of ${all}`],
      ['Super Saver taps', `${visit.pokes}`]
    ];
    if (visit.pulled) lines.push(['Best price drop', money(visit.pulled)]);
    if (visit.days) lines.push(['Days on the dial', `${Math.min(visit.days, 30)}`]);
    list.replaceChildren(...lines.map(([name, value]) => {
      const row = document.createElement('div');
      row.append(Object.assign(document.createElement('span'), { textContent: name }),
        Object.assign(document.createElement('span'), { textContent: value }));
      return row;
    }));
    $('time', printer).textContent = new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' });
    printer.classList.add('printed');
  };
  if ('IntersectionObserver' in window) {
    const watch = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      watch.disconnect();
      print();
    }, { rootMargin: '0px 0px -28% 0px' });
    watch.observe($('.slot', printer));
  } else print();
})();
