// Tap four times and the band comes in on the next beat, at your speed.
// Keep tapping and it follows you.
{
  const $ = id => document.getElementById(id);
  const tap = $('tap'), stop = $('stop'), say = $('say'), pips = [...document.querySelectorAll('.pips i')];
  const band = [...document.querySelectorAll('.players img')];
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const sounds = {};
  let audio, taps = [], period = 0, next = 0, step = 0, timer = 0, playing = [];

  const load = () => {
    audio = new (window.AudioContext || window.webkitAudioContext)();
    for (const name of ['kick', 'snare', 'hat'])
      fetch(`/assets/drums/${name}.wav`).then(r => r.arrayBuffer())
        .then(b => new Promise((ok, no) => audio.decodeAudioData(b, ok, no)))
        .then(b => { sounds[name] = b; }).catch(() => {});
  };
  const now = () => performance.now() / 1000;
  const hit = (name, at, level) => {
    if (!sounds[name] || audio.state !== 'running') return;
    const source = audio.createBufferSource(), gain = audio.createGain();
    source.buffer = sounds[name];
    gain.gain.value = level;
    source.connect(gain).connect(audio.destination);
    // Allow for the time the sound takes to reach the speaker.
    source.start(Math.max(audio.currentTime, audio.currentTime + at - now() - (audio.outputLatency || 0)));
    playing.push(source);
    source.onended = () => { playing = playing.filter(s => s !== source); };
  };
  const show = n => pips.forEach((p, i) => p.classList.toggle('on', i === n));
  const bounce = (beat, at) => setTimeout(() => {
    if (!timer) return;
    show(beat);
    if (still.matches) return;
    band.forEach((el, i) => el.animate(
      [{ transform: 'translateY(0) scaleY(.965)' }, { transform: `translateY(-${i % 2 === beat % 2 ? 7 : 3}%) scaleY(1.01)` }, { transform: 'none' }],
      { duration: period * 920, easing: 'ease-out' }));
  }, Math.max(0, (at - now()) * 1000));
  const run = () => {
    while (next < now() + .12) {
      const beat = step % 4;
      hit(beat % 2 ? 'snare' : 'kick', next, beat % 2 ? .75 : .95);
      hit('hat', next, .4);
      hit('hat', next + period / 2, .26);
      bounce(beat, next);
      next += period;
      step++;
    }
  };
  const quiet = () => {
    clearInterval(timer);
    timer = 0; taps = []; step = 0;
    playing.forEach(s => { try { s.stop(); } catch {} });
    stop.hidden = true;
    tap.textContent = 'Tap';
    show(-1);
  };
  // The browser's own time for the tap: starting the sound can delay this code.
  const beat = e => {
    if (!audio) load();
    if (audio.state !== 'running') audio.resume();
    const t = e.timeStamp / 1000, last = taps[taps.length - 1];
    if (last && t - last < .22) return;
    if (last && t - last > 1.7) taps = [];
    taps = [...taps, t].slice(-5);
    const count = taps.length;
    if (count > 1) period = Math.min(1.5, Math.max(.3, (t - taps[0]) / (count - 1)));
    if (timer) {
      if (count < 3) return;
      // A tap ahead of the coming beat is that beat, so play it now.
      next = next - t < period / 2 ? t : t + period;
      say.textContent = `Following you at ${Math.round(60 / period)} BPM.`;
      return;
    }
    show(count - 1);
    if (count < 4) { say.textContent = `${4 - count} more, nice and even.`; return; }
    next = t + period;
    step = 0;
    timer = setInterval(run, 25);
    say.textContent = `The band’s in at ${Math.round(60 / period)} BPM. Tap faster or slower.`;
    stop.hidden = false;
  };
  const rest = () => { quiet(); say.textContent = 'Tap four even beats. The band joins in.'; };
  tap.addEventListener('pointerdown', e => { if (e.button === 0) beat(e); });
  tap.addEventListener('keydown', e => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); beat(e); } });
  stop.addEventListener('click', rest);
  document.addEventListener('visibilitychange', () => { if (document.hidden && timer) rest(); });
}
