// The strings are playable. Four even strums bring the band in on the next
// beat, at your speed, and it keeps following you after that.
{
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const now = () => performance.now() / 1000;
  const move = (el, frames, options) => { if (!still.matches && el) return el.animate(frames, options); };

  // Sound
  let audio, out, drums;
  const sounds = {}, plucks = {}, live = new Set();
  const wake = () => {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      out = audio.createDynamicsCompressor();
      out.connect(audio.destination);
      drums = Promise.all(['kick', 'snare', 'hat'].map(name => fetchSound(`/assets/drums/${name}.wav`).then(b => { sounds[name] = b; }).catch(() => {})));
    }
    if (audio.state !== 'running') audio.resume();
  };
  const fetchSound = url => fetch(url).then(r => { if (!r.ok) throw r; return r.arrayBuffer(); })
    .then(b => new Promise((ok, no) => audio.decodeAudioData(b, ok, no)));
  const play = (buffer, at, level, loop) => {
    if (!buffer) return;
    const source = audio.createBufferSource(), gain = audio.createGain();
    source.buffer = buffer;
    gain.gain.value = level;
    source.connect(gain).connect(out);
    if (loop) { source.loop = true; [source.loopStart, source.loopEnd] = loop; }
    source.start(at, loop ? loop[0] : 0);
    live.add(source);
    source.onended = () => live.delete(source);
    return source;
  };
  // When to start a sound so that it's heard at a page time.
  const when = t => Math.max(audio.currentTime, audio.currentTime + t - now() - (audio.outputLatency || 0));
  const hit = (name, t, level) => { if (audio.state === 'running') play(sounds[name], when(t), level); };
  // A plucked string: noise going round a short, slightly damped loop.
  const string = (midi, bright = .5) => {
    const key = `${midi}/${bright}`;
    if (plucks[key]) return plucks[key];
    const rate = audio.sampleRate, size = Math.round(rate / (440 * 2 ** ((midi - 69) / 12)));
    const buffer = audio.createBuffer(1, Math.round(rate * 1.8), rate), data = buffer.getChannelData(0);
    let soft = 0;
    for (let i = 0; i < size; i++) data[i] = soft += (Math.random() * 2 - 1 - soft) * bright;
    for (let i = size; i < data.length; i++) data[i] = .4975 * (data[i - size] + data[Math.max(0, i - size - 1)]);
    for (let i = 0; i < 2000; i++) data[data.length - 1 - i] *= i / 2000;
    return plucks[key] = buffer;
  };
  const silence = () => { live.forEach(s => { try { s.stop(); } catch {} }); live.clear(); };

  // Shred's lead: a recorded electric guitar, one note at a time, with the
  // bends, slides and vibrato of a real hand, through a small echo.
  const takes = { 63: 'Eb4', 66: 'Gb4', 69: 'A4', 72: 'C5', 75: 'Eb5', 78: 'Gb5', 81: 'A5', 84: 'C6', 87: 'Eb6' };
  let guitar, amp, held;
  const tune = () => guitar ||= Promise.all(Object.entries(takes).map(([midi, name]) => fetchSound(`/assets/guitar/${name}.mp3`).then(b => {
    // Skip the silence some browsers leave at the front.
    const data = b.getChannelData(0), top = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    sounds[`g${midi}`] = { buffer: b, from: Math.max(0, data.findIndex(v => Math.abs(v) > top * .05) / b.sampleRate - .002), level: .16 / top };
  }))).catch(e => { guitar = null; throw e; });
  const lead = (midi, t, long, how = '', loud = 1) => {
    const near = Object.keys(takes).reduce((a, b) => Math.abs(b - midi) < Math.abs(a - midi) ? b : a), take = sounds[`g${near}`];
    if (audio.state !== 'running' || !take) return;
    if (!amp) {
      amp = audio.createGain();
      const tone = audio.createBiquadFilter(), echo = audio.createDelay(1), again = audio.createGain(), wet = audio.createGain();
      tone.type = 'lowpass'; tone.frequency.value = 4800;
      echo.delayTime.value = .29; again.gain.value = .28; wet.gain.value = .2;
      amp.connect(tone).connect(out);
      tone.connect(echo).connect(again).connect(echo);
      echo.connect(wet).connect(out);
    }
    const at = when(t), source = audio.createBufferSource(), gain = audio.createGain(), stay = long + .12;
    // A guitarist's finger ends one note as the next begins.
    if (held && held.until > at) { held.gain.cancelScheduledValues(at); held.gain.setTargetAtTime(0, at, .012); }
    source.buffer = take.buffer;
    // Pitch, in cents, drawn over the whole note.
    const base = 2 ** ((midi - near) / 12), curve = new Float32Array(Math.max(8, Math.round(stay * 120)));
    for (let i = 0; i < curve.length; i++) {
      const age = i / (curve.length - 1) * stay;
      let cents = 0;
      if (how.includes('b')) { const p = Math.min(1, Math.max(0, (age - .05) / Math.min(.24, long * .45))); cents = -200 * (1 - p * p * (3 - 2 * p)); }
      if (how.includes('s')) cents = -200 * Math.max(0, 1 - age / .07);
      if (how.includes('v')) cents += Math.min(1, Math.max(0, (age - .28) / .35)) * 26 * Math.sin((age - .28) * 2 * Math.PI * 5.4);
      curve[i] = base * 2 ** (cents / 1200);
    }
    source.playbackRate.setValueCurveAtTime(curve, at, stay);
    // Hammer-ons and pull-offs aren't picked, so they start softly and past the pick.
    const soft = how.includes('h');
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(take.level * loud * (soft ? .8 : 1), at + (soft ? .014 : .003));
    gain.gain.setTargetAtTime(0, at + long, .035);
    source.connect(gain).connect(amp);
    source.start(at, take.from + (soft ? .07 : 0));
    source.stop(at + stay + .15);
    live.add(source);
    source.onended = () => live.delete(source);
    held = { gain: gain.gain, until: at + long };
  };

  // Strings
  const open = [40, 45, 50, 55, 59, 64];
  const chords = { C: [null, 3, 2, 0, 1, 0], G: [3, 2, 0, 0, 0, 3], Am: [null, 0, 2, 2, 1, 0], F: [1, 3, 3, 2, 1, 1] };
  const roots = { C: 36, G: 43, Am: 45, F: 41 };
  const colors = ['#f364bc', '#ffb04a', '#fffdfb', '#5ff0da', '#8d7bff', '#f5c0ff'];
  const neck = $('neck'), pen = neck.getContext('2d'), shake = Array(6).fill(-9);
  let chord = 'C', wide = 0, high = 0, drawing = false;
  const x = i => wide * (i + .5) / 6;
  const draw = () => {
    const t = now();
    let moving = false;
    pen.clearRect(0, 0, wide, high);
    shake.forEach((start, i) => {
      const age = t - start, swing = still.matches || age > 1.1 ? 0 : 11 * Math.exp(-age * 4.2) * Math.sin(age * (62 + i * 9));
      moving ||= age < 1.1;
      pen.globalAlpha = age < 1.1 ? 1 : .72;
      pen.strokeStyle = colors[i];
      pen.lineWidth = 5.5 - i * .7;
      pen.beginPath();
      pen.moveTo(x(i), 0);
      pen.quadraticCurveTo(x(i) + swing * 2, high / 2, x(i), high);
      pen.stroke();
    });
    drawing = moving;
    if (moving) requestAnimationFrame(draw);
  };
  const size = () => {
    const scale = Math.min(2, devicePixelRatio || 1);
    wide = neck.clientWidth; high = neck.clientHeight;
    neck.width = wide * scale; neck.height = high * scale;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
    draw();
  };
  const pluck = (i, delay = 0) => {
    const fret = chords[chord][i];
    if (fret === null) return;
    play(string(open[i] + fret), audio.currentTime + delay, .34);
    shake[i] = now() + delay;
    if (!drawing) { drawing = true; requestAnimationFrame(draw); }
  };
  const float = () => {
    if (still.matches || document.querySelectorAll('.note').length > 8) return;
    const note = document.createElement('i');
    note.className = 'note';
    note.style.left = `${12 + Math.random() * 76}%`;
    note.style.background = colors[Math.floor(Math.random() * 6)];
    $('stage').append(note);
    note.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.random() * 90 - 45}px,-230px) rotate(${Math.random() * 60 - 30}deg)`, opacity: 0 }],
      { duration: 1500, easing: 'cubic-bezier(.2,.6,.4,1)' }).onfinish = () => note.remove();
  };

  // The band
  const say = $('say'), stop = $('stop'), pips = [...document.querySelectorAll('.pips i')];
  const band = [...document.querySelectorAll('.players img')];
  let strums = [], period = 0, next = 0, step = 0, timer = 0;
  // The solo is built from licks, one bar each, written for every chord:
  // [beat, length, note, how]. b bends up, s slides, h isn't picked, v is vibrato.
  const solo = $('solo'), shred = document.querySelector('.players .shred');
  const licks = {
    C: [
      [[0, 1, 76, 'b'], [1, .5, 79], [1.5, .5, 76, 'h'], [2, .5, 74], [2.5, .5, 72, 'h'], [3, .5, 69], [3.5, .5, 72]],
      [[0, .25, 74], [.25, 2.6, 76, 'sv']],
      [[0, .5, 72], [.5, .5, 74, 'h'], [1, .5, 76], [1.5, 1, 79, 'v'], [2.5, .5, 81], [3, .5, 79, 'h'], [3.5, .5, 76]],
      [[0, .5, 79], [.5, .5, 81, 'h'], [1, 1.4, 84, 'sv'], [2.5, .5, 81], [3, .5, 79, 'h'], [3.5, .5, 76]],
    ],
    G: [
      [[0, 1, 74, 'b'], [1, .5, 79], [1.5, .5, 76, 'h'], [2, .5, 74], [2.5, .5, 72, 'h'], [3, .9, 71]],
      [[0, .25, 72], [.25, 2.6, 74, 'sv']],
      [[0, .5, 71], [.5, .5, 74], [1, .5, 76, 'h'], [1.5, 1, 79, 'v'], [2.5, .5, 81], [3, .5, 79, 'h'], [3.5, .5, 74]],
      [[0, .5, 79], [.5, .5, 81, 'h'], [1, 1.4, 83, 'bv'], [2.5, .5, 81], [3, .5, 79, 'h'], [3.5, .5, 76]],
    ],
    Am: [
      [[0, 1, 76, 'b'], [1, .5, 72], [1.5, .5, 74, 'h'], [2, .5, 72], [2.5, 1.4, 69, 'v']],
      [[0, .25, 67], [.25, 2.6, 69, 'sv']],
      [[0, .5, 69], [.5, .5, 72, 'h'], [1, .5, 74], [1.5, .5, 76, 'h'], [2, 1.4, 81, 'bv'], [3.5, .5, 79]],
      [[0, .5, 84, 's'], [.5, .5, 81, 'h'], [1, .5, 79], [1.5, .5, 81, 'h'], [2, .5, 79], [2.5, .5, 76, 'h'], [3, .9, 72, 'v']],
    ],
    F: [
      [[0, 1, 81, 'b'], [1, .5, 79], [1.5, .5, 76, 'h'], [2, .5, 77], [2.5, .5, 76, 'h'], [3, .9, 72]],
      [[0, .25, 79], [.25, 2.6, 81, 'sv']],
      [[0, .5, 69], [.5, .5, 72, 'h'], [1, .5, 74], [1.5, 1, 77, 'v'], [2.5, .5, 79], [3, .5, 77, 'h'], [3.5, .5, 74]],
      [[0, .5, 81], [.5, .5, 84], [1, 1.4, 84, 'v'], [2.5, .5, 81], [3, .5, 79, 'h'], [3.5, .5, 77]],
    ],
  };
  // A busy bar is answered by a long note, which leaves room to breathe.
  const tales = [[0, 1, 2, 1], [2, 1, 3, 1], [0, 1, 3, 1], [3, 1, 0, 1]];
  let soloing = false, tale = tales[0], first = null;
  const soloBeat = (n, t) => {
    if (n % 4 === 0) {
      first ??= n / 4;
      if ((n / 4 - first) % 4 === 0) tale = tales[Math.floor(Math.random() * 4)];
    }
    if (first === null) return;
    const bar = licks[chord][tale[(Math.floor(n / 4) - first) % 4]], beat = n % 4;
    bar.filter(([at]) => at >= beat && at < beat + 1).forEach(([at, long, midi, how]) => {
      // Off the beat, a hand lands a touch late, and no two notes are equally loud.
      const late = at % 1 ? .006 + Math.random() * .01 : 0;
      lead(midi, t + (at - beat) * period + late, long * period, how, (at % 1 ? .86 : 1) * (.93 + Math.random() * .14));
    });
  };
  const setSolo = on => {
    soloing = on; first = null;
    solo.setAttribute('aria-pressed', on);
    shred.classList.toggle('front', on);
    if (!on && held && audio) held.gain.setTargetAtTime(0, audio.currentTime, .03);
  };
  const show = n => pips.forEach((p, i) => p.classList.toggle('on', i === n));
  const bounce = (beat, t) => setTimeout(() => {
    if (!timer) return;
    show(beat);
    if (soloing) float();
    dispatchEvent(new CustomEvent('laya-beat', { detail: period }));
    const time = { duration: period * 920, easing: 'ease-out' };
    // Up slowing, down speeding up, as a real jump does. They land on the next beat.
    const rise = 'cubic-bezier(.33,.67,.67,1)', fall = 'cubic-bezier(.33,0,.67,.33)';
    const high = Math.min(1, period / .6);
    band.forEach((el, i) => {
      const big = i % 2 === beat % 2, up = (big ? 9 : 3) * high * high, turn = big ? (beat < 2 ? -3 : 3) : 0;
      move(el, [
        { transform: `scale(${big ? 1.03 : 1.015},${big ? .94 : .97})`, easing: 'ease-out' },
        { transform: 'none', offset: .1, easing: rise },
        { transform: `translateY(${-up}%) rotate(${turn}deg)`, offset: .55, easing: fall },
        { transform: 'none' },
      ], { duration: period * 1000 });
    });
    move($('ring'), [{ transform: 'scale(.35)', opacity: beat ? .5 : .95 }, { transform: 'scale(1.25)', opacity: 0 }], time);
    move($('glow'), [{ opacity: beat ? .55 : 1 }, { opacity: 0 }], time);
    move(document.querySelector('.brand .icon'), [{ transform: 'scale(1.16)' }, { transform: 'none' }], time);
  }, Math.max(0, (t - now()) * 1000));
  const run = () => {
    while (next < now() + .12) {
      const beat = step % 4;
      hit(beat % 2 ? 'snare' : 'kick', next, beat % 2 ? .75 : .95);
      hit('hat', next, .4);
      hit('hat', next + period / 2, .26);
      if (beat % 2 === 0 && audio.state === 'running') play(string(roots[chord], .12), when(next), .8);
      if (soloing) soloBeat(step, next);
      bounce(beat, next);
      next += period;
      step++;
    }
  };
  const quiet = () => {
    clearInterval(timer);
    timer = 0; strums = []; step = 0;
    stop.hidden = true;
    show(-1);
  };
  const rest = () => { quiet(); setSolo(false); silence(); say.textContent = 'Strum four even beats. The band joins in.'; };
  // The browser's own time for the strum: starting the sound can delay this code.
  const beat = t => {
    float();
    const last = strums[strums.length - 1];
    if (last && t - last < .22) return;
    if (last && t - last > 1.7) strums = [];
    strums = [...strums, t].slice(-5);
    const count = strums.length;
    if (count > 1) period = Math.min(1.5, Math.max(.3, (t - strums[0]) / (count - 1)));
    if (timer) {
      if (count < 3) return;
      // A strum ahead of the coming beat is that beat, so play it now.
      next = next - t < period / 2 ? t : t + period;
      say.textContent = `Following you at ${Math.round(60 / period)} BPM.`;
      return;
    }
    show(count - 1);
    if (count < 4) { say.textContent = `${4 - count} more, nice and even.`; return; }
    next = t + period;
    step = 0;
    timer = setInterval(run, 25);
    say.textContent = `The band’s in at ${Math.round(60 / period)} BPM. ${soloing ? 'Go, Shred!' : 'Speed up or slow down.'}`;
    stop.hidden = false;
  };
  const strum = t => { wake(); hush(); for (let i = 0; i < 6; i++) pluck(i, i * .012); beat(t); };

  $('tap').addEventListener('pointerdown', e => { if (e.button === 0) strum(e.timeStamp / 1000); });
  $('tap').addEventListener('keydown', e => { if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); strum(e.timeStamp / 1000); } });
  stop.addEventListener('click', rest);
  solo.addEventListener('click', () => {
    wake(); hush();
    setSolo(!soloing);
    if (soloing) tune().catch(() => { setSolo(false); say.textContent = 'Couldn’t load the guitar. Press Solo to try again.'; });
    if (timer) say.textContent = soloing ? 'Shred’s in on the next bar. Try changing chords.' : `Back to the band at ${Math.round(60 / period)} BPM.`;
    else say.textContent = soloing ? 'Shred’s ready to solo. Strum four even beats.' : 'Strum four even beats. The band joins in.';
  });
  // Each swipe across the strings is a strum. Turning back starts a new one.
  let from = null, way = 0, crossed = -9;
  const place = e => e.clientX - neck.getBoundingClientRect().left;
  neck.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    wake(); hush();
    from = place(e); way = 0;
    try { neck.setPointerCapture(e.pointerId); } catch {}
    for (let i = 0; i < 6; i++) if (Math.abs(x(i) - from) < wide / 24) pluck(i);
  });
  neck.addEventListener('pointermove', e => {
    if (from === null) return;
    const to = place(e), t = e.timeStamp / 1000, dir = Math.sign(to - from);
    for (let k = 0; k < 6; k++) {
      const i = dir > 0 ? k : 5 - k;
      if ((x(i) - from) * dir <= 0 || (x(i) - to) * dir > 0) continue;
      pluck(i);
      if (dir !== way || t - crossed > .3) beat(t);
      way = dir; crossed = t;
    }
    from = to;
  });
  for (const end of ['pointerup', 'pointercancel']) neck.addEventListener(end, () => { from = null; });
  const pickers = [...document.querySelectorAll('.chords [data-chord]')];
  pickers.forEach(b => b.addEventListener('click', () => {
    chord = b.dataset.chord;
    pickers.forEach(p => p.setAttribute('aria-pressed', p === b));
    if (!timer) { wake(); hush(); for (let i = 0; i < 6; i++) pluck(i, i * .02); }
  }));

  // Styles: each press plays the next of that style's three beats.
  const styles = [...document.querySelectorAll('.tiles button')], bars = 16 * 60 / 84, turn = {};
  let styleOn = null, ask = 0;
  const film = $('live');
  const hush = () => {
    ask++;
    film.pause();
    if (jamOn) { jamOn.end(); silence(); }
    if (!styleOn) return;
    styleOn.setAttribute('aria-pressed', false);
    styleOn.querySelector('small').textContent = 'Play';
    styleOn = null;
    silence();
  };
  styles.forEach(b => b.addEventListener('click', async () => {
    const key = b.dataset.style, again = styleOn === b, n = (turn[key] || 0) + 1;
    wake();
    // After the third beat, one more press stops it.
    if (again && n > 3) { hush(); turn[key] = 0; return; }
    if (timer) rest();
    hush();
    const mine = ask, label = b.querySelector('small');
    styleOn = b; turn[key] = n > 3 ? 1 : n;
    b.setAttribute('aria-pressed', true);
    label.textContent = 'Loading';
    try {
      const name = `${key}-${turn[key]}`;
      sounds[name] ||= await fetchSound(`/assets/beats/${name}.m4a`);
      if (mine !== ask) return;
      label.textContent = `Beat ${turn[key]} of 3`;
      play(sounds[name], audio.currentTime, .9, [.12, .12 + bars]);
    } catch {
      if (mine !== ask) return;
      hush(); turn[key] = 0;
      label.textContent = 'Couldn’t play. Try again.';
    }
  }));

  // One sound at a time: the film quiets the page, and the page pauses the film.
  film.addEventListener('play', () => {
    if (timer) rest();
    ask++;
    if (jamOn) jamOn.end();
    if (styleOn) { styleOn.setAttribute('aria-pressed', false); styleOn.querySelector('small').textContent = 'Play'; styleOn = null; }
    if (audio) silence();
  });

  // Real jams: the player and the band are two recordings started together,
  // so the band can be switched off and on without losing the place.
  let jamOn = null;
  document.querySelectorAll('[data-jam]').forEach(card => {
    const key = card.dataset.jam, long = +card.dataset.long, go = card.querySelector('.go'), line = card.querySelector('.show u'), video = card.querySelector('video'), title = card.querySelector('h3').textContent.toLowerCase();
    const sub = card.querySelector('.jamtop p'), usual = sub.textContent, picks = [...card.querySelectorAll('.pick button')];
    let withBand = true, level = null, began = 0;
    const end = () => {
      if (jamOn === card) jamOn = null;
      card.classList.remove('on');
      level = null;
      line.style.transform = '';
      video.pause();
      go.setAttribute('aria-label', `Play the ${title}`);
    };
    card.end = end;
    const follow = () => {
      if (jamOn !== card || !level) return;
      const at = audio.currentTime - (audio.outputLatency || 0) - began;
      if (at >= long) return end();
      line.style.transform = `scaleX(${Math.max(0, at / long)})`;
      // Keep the picture on the sound: nudge small gaps, jump over big ones.
      if (at > 0 && !still.matches && video.readyState > 2) {
        if (video.paused && !video.ended) video.play().catch(() => {});
        const gap = at - video.currentTime;
        if (Math.abs(gap) > .25) video.currentTime = at + .03;
        else video.playbackRate = Math.abs(gap) > .015 ? 1 + Math.max(-.3, Math.min(.3, gap * 2)) : 1;
      }
      requestAnimationFrame(follow);
    };
    go.addEventListener('click', async () => {
      wake();
      const stopping = jamOn === card;
      if (timer) rest();
      hush();
      if (stopping) return;
      const mine = ask;
      jamOn = card;
      card.classList.add('on');
      sub.textContent = usual;
      go.setAttribute('aria-label', `Stop the ${title}`);
      try {
        const [player, band] = await Promise.all(['guitar', 'band'].map(async part => sounds[`${key}-${part}`] ||= await fetchSound(`/assets/jams/${key}-${part}.m4a`)));
        // Give the picture a moment to load, but never let it hold up the sound.
        if (!still.matches) {
          video.preload = 'auto';
          if (video.readyState < 3) await new Promise(ok => { video.addEventListener('canplay', ok, { once: true }); setTimeout(ok, 2500); if (!video.currentTime) video.load(); });
          video.currentTime = 0;
        }
        if (mine !== ask) return;
        began = audio.currentTime + .05;
        level = audio.createGain();
        level.gain.value = withBand ? 1 : 0;
        level.connect(audio.destination);
        for (const [buffer, to] of [[player, audio.destination], [band, level]]) {
          const source = audio.createBufferSource();
          source.buffer = buffer;
          source.connect(to);
          source.start(began);
          live.add(source);
          source.onended = () => live.delete(source);
        }
        follow();
      } catch {
        if (mine !== ask) return;
        end();
        sub.textContent = 'Couldn’t load this jam. Press play to try again.';
      }
    });
    video.addEventListener('click', () => go.click());
    picks.forEach(b => b.addEventListener('click', () => {
      withBand = b.dataset.band === '1';
      picks.forEach(p => p.setAttribute('aria-pressed', p === b));
      card.classList.toggle('alone', !withBand);
      if (level) level.gain.setTargetAtTime(withBand ? 1 : 0, audio.currentTime, .02);
    }));
  });

  // Tap a character for a word and a few notes.
  const words = {
    dot: ['Ready when you are.', 'I saved you a spot.', 'Want to try that again?'],
    shred: ['Louder?', 'Felt right.', 'Who said that?'],
    riff: ['I brought my bass.', 'You’re welcome.', 'They’re all my solo.'],
    loop: ['One, two, three, four!', 'Again! Again!', 'Don’t stop now.'],
  };
  const riffs = {
    dot: t => [60, 64, 67, 72].forEach((m, i) => play(string(m), t + i * .13, .5)),
    shred: t => [[40, 47, 52], [43, 50, 55], [45, 52, 57]].forEach((c, i) => c.forEach(m => play(string(m, .95), t + i * .24, .42))),
    riff: t => [40, 40, 43, 45, 40].forEach((m, i) => play(string(m, .15), t + [0, .2, .4, .6, .85][i], 1)),
    loop: t => ['kick', 'hat', 'snare', 'hat', 'kick', 'kick', 'snare'].forEach((s, i) => play(sounds[s], t + i * .15, .8)),
  };
  document.querySelectorAll('.members button').forEach(b => {
    const who = b.dataset.who, art = b.querySelector('img'), bubble = b.querySelector('.bubble'), usual = art.src, cheer = new Image();
    let turnOf = 0, back = 0;
    b.addEventListener('pointerenter', () => { cheer.src ||= `/assets/${who}-cheer.webp`; });
    b.addEventListener('click', () => {
      wake(); hush();
      cheer.src = `/assets/${who}-cheer.webp`;
      art.src = cheer.src;
      bubble.textContent = words[who][turnOf++ % 3];
      bubble.classList.add('on');
      if (!timer) drums.then(() => { if (!timer && !styleOn) { silence(); riffs[who](audio.currentTime + .06); } });
      const up = 'cubic-bezier(.33,.67,.67,1)', down = 'cubic-bezier(.33,0,.67,.33)';
      move(art, [
        { transform: 'none', easing: 'ease-out' }, { transform: 'scale(1.05,.88)', offset: .1, easing: 'ease-in' },
        { transform: 'none', offset: .16, easing: up }, { transform: 'translateY(-15%) rotate(-5deg)', offset: .4, easing: down },
        { transform: 'none', offset: .64, easing: 'ease-out' }, { transform: 'scale(1.04,.92)', offset: .7, easing: 'ease-in' },
        { transform: 'none', offset: .76, easing: up }, { transform: 'translateY(-3.8%)', offset: .88, easing: down }, { transform: 'none' },
      ], { duration: 1000 });
      clearTimeout(back);
      back = setTimeout(() => { art.src = usual; bubble.classList.remove('on'); }, 2200);
    });
  });

  // Phones lean towards the pointer. Sections rise a little as they arrive.
  if (matchMedia('(hover: hover)').matches) document.querySelectorAll('.phone').forEach(p => {
    const area = p.closest('section');
    area.addEventListener('pointermove', e => {
      if (still.matches) return;
      const r = p.getBoundingClientRect();
      const lean = (v, max) => Math.max(-max, Math.min(max, v * max));
      p.style.transform = `perspective(1100px) rotateY(${lean((e.clientX - r.left - r.width / 2) / innerWidth * 2, 14)}deg) rotateX(${lean(-(e.clientY - r.top - r.height / 2) / innerHeight, 7)}deg)`;
    });
    area.addEventListener('pointerleave', () => { p.style.transform = ''; });
  });
  if (window.IntersectionObserver) {
    const seen = new IntersectionObserver(list => list.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return;
      seen.unobserve(target);
      const i = [...target.parentNode.children].indexOf(target);
      move(target, [{ opacity: 0, translate: '0 44px' }, { opacity: 1, translate: '0 0' }], { duration: 650, delay: Math.min(i, 5) * 80, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
    }));
    document.querySelectorAll('.jams h2,.more,.jams li,.how h2,.facts li,.title,.members li,.styles h2,.tiles li,.keep h2,details').forEach(el => { if (el.getBoundingClientRect().top > innerHeight) seen.observe(el); });
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { if (timer) rest(); hush(); } });
  addEventListener('resize', size);
  size();
}
