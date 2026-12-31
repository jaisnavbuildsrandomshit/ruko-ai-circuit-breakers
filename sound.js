// The sound of the city, synthesised live with Web Audio: no files. Mains hum, a transformer, far-off
// ventilation and a slow pulse in time with the windows. The hum climbs to the freeze, then nothing. While the world
// is stopped there is only room tone and one low held note. It starts on the first key press or click, M mutes,
// - and + set the volume, and the deck works fully without it.
'use strict';
window.Sound = () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  const LEVEL = 0.47;                    // the whole output at volume 7
  let ac, master, out, meter, bus, drone, shade, room, noise, air, muted = false, was = '', volume = 7;
  let seed = 7, nextPulse = 0, nextGroan = 0, still = false, held;
  const random = () => (seed = seed*16807 % 2147483647)/2147483647; // repeatable, so loudness can be measured

  function start() {
    if (ac) return void ac.resume();
    ac = new Audio();
    // everything -> master (where silence happens) -> limiter -> a fixed ceiling and the volume keys
    const limiter = new DynamicsCompressorNode(ac, { threshold: -18, knee: 0, ratio: 20, attack: 0.003, release: 0.25 });
    master = new GainNode(ac, { gain: 0 });
    out = new GainNode(ac, { gain: LEVEL });
    meter = new AnalyserNode(ac, { fftSize: 2048 });
    master.connect(limiter).connect(out).connect(meter).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate*2, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = random()*2 - 1;

    // a long dark room: whatever should sound far away goes through it
    const echo = ac.createBuffer(2, Math.round(ac.sampleRate*3.5), ac.sampleRate);
    for (let c = 0; c < 2; c++) {
      const tail = echo.getChannelData(c);
      for (let i = 0; i < tail.length; i++) tail[i] = (random()*2 - 1)*(1 - i/tail.length)**3.2;
    }
    room = new ConvolverNode(ac, { buffer: echo });
    room.connect(new BiquadFilterNode(ac, { type: 'lowpass', frequency: 1800 })).connect(master);

    // mains hum at 50 Hz and its harmonics, and a transformer's buzz, under a low-pass that opens with the tension
    shade = new BiquadFilterNode(ac, { type: 'lowpass', frequency: 160, Q: 1 });
    drone = new GainNode(ac, { gain: 0 });
    for (const [type, frequency, gain] of [['sine', 50, 0.5], ['sine', 100, 0.4], ['sine', 150.3, 0.15], ['sawtooth', 100.2, 0.1]]) {
      const o = new OscillatorNode(ac, { type, frequency });
      o.connect(new GainNode(ac, { gain })).connect(shade);
      o.start();
    }
    // two low strings a hair apart, so the hum slowly breathes against itself
    for (const [frequency, gain] of [[55, 0.075], [55.31, 0.075], [82.63, 0.035]]) {
      const o = new OscillatorNode(ac, { type: 'sawtooth', frequency });
      o.connect(new GainNode(ac, { gain })).connect(shade);
      o.start();
    }
    shade.connect(drone).connect(master);
    // ventilation a long way off: the room tone, there whenever there is any sound at all
    air = new GainNode(ac, { gain: 0.045 });
    const fan = new AudioBufferSourceNode(ac, { buffer: noise, loop: true });
    fan.connect(new BiquadFilterNode(ac, { type: 'lowpass', frequency: 240 })).connect(air);
    air.connect(master);
    air.connect(room);
    // a thin wind that wanders in pitch and from one ear to the other
    const wind = new BiquadFilterNode(ac, { type: 'bandpass', frequency: 760, Q: 9 }), ear = new StereoPannerNode(ac, { pan: 0 });
    fan.connect(wind).connect(new GainNode(ac, { gain: 0.9 })).connect(ear).connect(air);
    wander(wind.frequency, 0.043, 330);
    wander(ear.pan, 0.071, 0.8);
    fan.start();
    // the one low note that is held while the world is stopped
    held = new GainNode(ac, { gain: 0 });
    const low = new OscillatorNode(ac, { type: 'sine', frequency: 82.4 });
    low.connect(held).connect(master);
    low.start();
    for (const [frequency, gain] of [[82.71, 0.55], [123.6, 0.3]]) { // a second voice that beats against it, and a fifth above
      const o = new OscillatorNode(ac, { type: 'sine', frequency });
      o.connect(new GainNode(ac, { gain })).connect(held);
      o.start();
    }
    hush(still);
  }

  // a value that drifts slowly up and down for as long as the deck is open
  function wander(param, rate, depth) {
    const o = new OscillatorNode(ac, { type: 'sine', frequency: rate });
    o.connect(new GainNode(ac, { gain: depth })).connect(param);
    o.start();
  }

  // one-shots go through their own bus, so a skipped move takes its pending sounds with it
  function hush(stopped) {
    still = !!stopped;
    if (!ac) return;
    const old = bus;
    if (old) { old.gain.setTargetAtTime(0, ac.currentTime, 0.03); setTimeout(() => old.disconnect(), 500); }
    bus = new GainNode(ac, { gain: still ? 0.12 : 0.27 }); // the struck sounds are turned down the most
    bus.connect(master);
    bus.connect(new GainNode(ac, { gain: 0.6 })).connect(room);
  }

  // a struck tone that dies away, sliding in pitch from one frequency to another
  function ping(from, to, length, level, delay = 0, type = 'sine', attack = 0.03) {
    const at = ac.currentTime + delay, o = new OscillatorNode(ac, { type }), g = new GainNode(ac, { gain: 0 });
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + length);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + attack); // a soft edge: nothing snaps
    g.gain.exponentialRampToValueAtTime(0.001, at + length);
    o.connect(g).connect(bus);
    o.start(at);
    o.stop(at + length + 0.05);
  }
  // a burst of filtered noise
  function burst(type, frequency, length, level, delay = 0, attack = 0.02) {
    const at = ac.currentTime + delay, src = new AudioBufferSourceNode(ac, { buffer: noise, loop: true }), g = new GainNode(ac, { gain: 0 });
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + attack);
    g.gain.exponentialRampToValueAtTime(0.001, at + length);
    src.connect(new BiquadFilterNode(ac, { type, frequency })).connect(g).connect(bus);
    src.start(at, random());
    src.stop(at + length + 0.05);
  }

  // a swell of current, with no pitch of its own to startle: it rises and settles
  function surge(level = 0.1) { ping(100, 100, 1.8, level, 0, 'sine', 0.5); burst('lowpass', 170, 1.6, 0.09, 0, 0.7); }

  // The runaway: voices an octave apart that all climb and never arrive (each fades in low and out high), and a tick for
  // every copy, sooner and sooner. All of it is on the bus, so the freeze takes it in one frame.
  function runaway(length = 6.2) {
    const at = ac.currentTime, all = new GainNode(ac, { gain: 0.001 });
    all.gain.exponentialRampToValueAtTime(0.13, at + length);
    all.connect(new BiquadFilterNode(ac, { type: 'lowpass', frequency: 1500 })).connect(bus);
    for (let v = 0; v < 6; v++) {
      const steps = 40, bell = [], pitch = [];
      for (let i = 0; i <= steps; i++) {
        const p = i/steps, octave = v - 1 + 2.4*p**1.7;
        pitch.push(55*2**octave);
        bell.push(0.3*Math.exp(-((octave - 2.2)**2)/2.2));
      }
      const o = new OscillatorNode(ac, { type: v % 2 ? 'sine' : 'triangle' }), g = new GainNode(ac, { gain: 0 });
      o.frequency.setValueCurveAtTime(pitch, at, length);
      g.gain.setValueCurveAtTime(bell, at, length);
      o.connect(g).connect(all);
      o.start(at);
      o.stop(at + length + 0.3);
    }
    for (let when = 2.2, gap = 0.42; when < length - 0.2; when += gap, gap = Math.max(0.05, gap*0.88)) burst('bandpass', 1300 + 900*random(), 0.06, 0.07, when, 0.004);
  }
  // the switch: one deep, soft, heavy thing, felt more than heard
  function thud() { ping(58, 31, 1.6, 0.34, 0, 'sine', 0.045); burst('lowpass', 150, 0.5, 0.2, 0, 0.045); }
  // रुको arrives: one low struck bell, let ring in the empty room
  function bell() { for (const [f, level, length] of [[82.4, 0.20, 5.5], [123.6, 0.10, 4.5], [196.4, 0.05, 3.2], [331, 0.022, 2.2]]) ping(f, f*0.998, length, level, 0, 'sine', 0.02); }
  // far off, something large settles in its frame
  function groan() { const f = 92 + 40*random(); ping(f, f*0.86, 5.5, 0.035, 0, 'triangle', 2.2); ping(f*2.76, f*2.5, 3.5, 0.008, 0.6, 'sine', 1.4); }
  // window after window: one, two, then rain
  function windows() {
    for (let i = 0, when = 0; when < 4.2; i++, when += Math.max(0.035, 0.62*0.86**i)) {
      burst('bandpass', 1700 + 1500*random(), 0.05, i < 3 ? 0.2 : 0.09, when, 0.004);
    }
  }
  function chord() { for (const [i, f] of [110, 164.8, 220, 277.2, 329.6].entries()) ping(f, f, 7, 0.085, 1.1 + 0.07*i, i ? 'sine' : 'triangle', 1.3); }

  const SOUNDS = {
    runaway, thud, bell, windows, chord,
    impact() { ping(80, 38, 1.4, 0.18); burst('lowpass', 380, 0.6, 0.11, 0, 0.04); },                    // gate, lever, seal
    lock() { burst('bandpass', 1900, 0.09, 0.06); ping(90, 45, 0.6, 0.12); },
    layer() { burst('bandpass', 700, 1.2, 0.11, 0, 0.5); ping(73, 40, 1.1, 0.11, 0.25); },               // a layer opens
    surge,
    wash() { burst('bandpass', 900, 3, 0.06, 0, 1.6); },
    tick() { ping(880, 868, 0.2, 0.018); },
    relay() { burst('bandpass', 1400, 0.07, 0.06); burst('bandpass', 1100, 0.07, 0.05, 0.28); },         // a lamp switches
    type() { for (let i = 0; i < 24; i++) burst('highpass', 3000, 0.04, 0.02, i*0.08, 0.004); },
    lamp() { burst('bandpass', 2400, 0.05, 0.22); ping(180, 160, 0.12, 0.08); },                         // one small lamp
  };
  const BY_NAME = [
    ['runaway', /^runaway$/],
    ['thud', /^thrown$/],
    ['bell', /^ruko$/],
    ['windows', /^spread$/],
    ['chord', /^spell$/],
    ['impact', /^(slam|seal|tear|stopAll|gate|gap$)/],
    ['lock', /^lock/],
    ['layer', /^layer/],
    ['lamp', /^(lamp|message)$/],
    ['surge', /^(face|bend|mouth|throat|takeover|split|open|turn|look|rise|come|finger|hand|stir|press|eyes|slip|talk|assemble|lean|out|send)/],
    ['wash', /^(flood|rupees|network|fall|threads|walk|bar)/],
    ['tick', /^(refused|touch|rule|verified|notVerified|row|drop|g\d|adv|lit|sliver|ghost|taskDark|stop\d)/],
    ['relay', /^(red|danger|alarm)/],
    ['type', /^type$/],
  ];

  return {
    start,
    hush,
    cue(step, name) {
      if (!ac || muted) return;
      if (name === 'freeze' || name === 'black') return hush(name === 'black' && still);
      // the one gate that only slides, and the one gate that lights up rather than falls
      const kind = step === 'solution.2' && name === 'gate' ? 'wash' : step === 'regulation.2' && name === 'lit' ? 'impact' : BY_NAME.find(([, re]) => re.test(name))?.[0];
      if (kind) SOUNDS[kind]();
    },
    // tension 0 to 1 comes from the world; `silent` is the freeze; `stopped` leaves room tone and the held note;
    // `beat` is the seconds between pulses; on the last slide (`ending`) the hum goes on, quieter
    update(tension, silent, paused, stopped, beat, ending) {
      if (!ac) return;
      const t = ac.currentTime, off = silent || muted;
      if (!off && !paused && beat && t >= nextPulse) { ping(62, 50, Math.min(0.4, beat), ending ? 0.02 : 0.09*Math.min(1, beat)); nextPulse = t + beat; }
      if (!off && !paused && !stopped && !ending && beat && t >= nextGroan) { if (nextGroan) groan(); nextGroan = t + 8 + 7*random(); }
      const level = Math.round(tension*50)/50, now = `${off} ${level} ${!!paused} ${!!stopped} ${!!ending}`;
      if (now === was) return;
      const cut = was.startsWith('true') && !paused;
      was = now;
      master.gain.cancelScheduledValues(t);
      if (off) master.gain.setValueAtTime(0, t); // all at once: no tail
      else if (cut) master.gain.setValueAtTime(0, t), master.gain.linearRampToValueAtTime(0.8, t + 0.008); // out of silence at once
      else master.gain.setTargetAtTime(paused ? 0.2 : 0.8, t, paused ? 0.4 : 0.1);
      drone.gain.setTargetAtTime(stopped ? 0 : ending ? 0.004 : 0.02 + 0.09*level*level, t, 0.4);
      held.gain.setTargetAtTime(stopped ? 0.009 : 0, t, 0.6);
      shade.frequency.setTargetAtTime(160 + 340*level, t, 0.4);
      air.gain.setTargetAtTime(stopped ? 0.022 : ending ? 0.02 : 0.045, t, 0.6);
    },
    // the rewind: a swell played backwards, rising out of nothing and cut off at its top
    swell() {
      if (!ac || muted) return;
      const at = ac.currentTime + 0.05, src = new AudioBufferSourceNode(ac, { buffer: noise, loop: true }), g = new GainNode(ac, { gain: 0 });
      const band = new BiquadFilterNode(ac, { type: 'lowpass', frequency: 200 });
      band.frequency.exponentialRampToValueAtTime(2400, at + 1.6);
      g.gain.setValueAtTime(0.001, at);
      g.gain.exponentialRampToValueAtTime(0.035, at + 1.6);
      g.gain.linearRampToValueAtTime(0, at + 1.63);
      src.connect(band).connect(g).connect(bus);
      src.start(at);
      src.stop(at + 1.7);
    },
    toggle() { muted = !muted; return muted; },
    volume(step) { // 0 to 10; returns the new setting
      volume = Math.max(0, Math.min(10, volume + step));
      out?.gain.setTargetAtTime(LEVEL*(volume/7)**2, ac.currentTime, 0.05);
      return volume;
    },
    pause() { ac?.suspend(); },
    resume() { ac?.resume(); },
    get state() { return ac?.state ?? 'not started'; },
    peak() { // the loudest sample of the last moment, for tests
      if (!ac) return 0;
      const a = new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(a);
      return a.reduce((m, x) => Math.max(m, Math.abs(x)), 0);
    },
  };
};
