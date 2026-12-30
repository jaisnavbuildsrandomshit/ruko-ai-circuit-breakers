// The sound of the thing, synthesised live with Web Audio: no files. Quiet and far off: a low drone, slow
// notes slightly out of tune that drift in and out of a long room, a faint breath, long gaps, and total
// silence at the freeze. It starts on the first key press or click, M mutes, - and + set the volume, and the
// deck works fully without it.
'use strict';
window.Sound = () => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  const LEVEL = 0.47;                    // the whole output at volume 7
  const NOTES = [155.6, 164.8, 207.7, 233.1, 311.1, 329.6, 415.3];
  let ac, master, out, meter, bus, drone, shade, room, noise, muted = false, was = '', volume = 7;
  let seed = 7, nextNote = 0.5, nextBreath = 6;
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

    // the drone: two strings a hair apart and two sines, under a dark low-pass that opens with the tension
    shade = new BiquadFilterNode(ac, { type: 'lowpass', frequency: 100, Q: 3 });
    drone = new GainNode(ac, { gain: 0 });
    for (const [type, frequency, gain] of [['sawtooth', 41.2, 0.35], ['sine', 41.55, 0.5], ['sine', 61.7, 0.4], ['sine', 87.3, 0.1]]) {
      const o = new OscillatorNode(ac, { type, frequency });
      o.connect(new GainNode(ac, { gain })).connect(shade);
      o.start();
    }
    shade.connect(drone).connect(master);
    hush();
  }

  // one-shots go through their own bus, so a skipped move takes its pending sounds with it
  function hush() {
    if (!ac) return;
    const old = bus;
    if (old) { old.gain.setTargetAtTime(0, ac.currentTime, 0.03); setTimeout(() => old.disconnect(), 500); }
    bus = new GainNode(ac, { gain: 0.27 }); // the struck sounds are turned down the most
    bus.connect(master);
    bus.connect(new GainNode(ac, { gain: 0.6 })).connect(room);
  }

  // one far-off note: two strings slowly sliding out of tune, swelling over seconds and dying into the room
  function note(at, level) {
    const frequency = NOTES[random()*NOTES.length | 0], g = new GainNode(ac, { gain: 0 });
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + 3.5);
    g.gain.setTargetAtTime(0, at + 4.5, 1.5);
    for (const cents of [-6, 5]) {
      const o = new OscillatorNode(ac, { type: 'sine', frequency });
      o.detune.setValueAtTime(cents, at);
      o.detune.linearRampToValueAtTime(cents*5, at + 11);
      o.connect(g);
      o.start(at);
      o.stop(at + 11);
    }
    g.connect(room);
    g.connect(new GainNode(ac, { gain: 0.25 })).connect(master);
  }
  // a breath somewhere in the dark: in, a catch, and slowly out
  function breath(at, level) {
    const src = new AudioBufferSourceNode(ac, { buffer: noise, loop: true });
    const band = new BiquadFilterNode(ac, { type: 'bandpass', frequency: 640, Q: 1.3 });
    const g = new GainNode(ac, { gain: 0 });
    g.gain.setValueAtTime(0, at);
    for (const [when, v] of [[1.6, 1], [2.3, 0.1], [2.9, 0.65], [5.5, 0]]) g.gain.linearRampToValueAtTime(level*v, at + when);
    src.connect(band).connect(g).connect(room);
    g.connect(new GainNode(ac, { gain: 0.4 })).connect(master);
    src.start(at, random());
    src.stop(at + 5.6);
  }

  // a struck tone that dies away, sliding in pitch from one frequency to another
  function ping(from, to, length, level, delay = 0, type = 'sine') {
    const at = ac.currentTime + delay, o = new OscillatorNode(ac, { type }), g = new GainNode(ac, { gain: 0 });
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + length);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(level, at + 0.03); // a soft edge: nothing snaps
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

  const SOUNDS = {
    impact() { ping(90, 33, 1.5, 0.26); burst('lowpass', 420, 0.6, 0.16, 0, 0.04); },                    // gate, lever, seal, tear
    lock() { burst('bandpass', 1900, 0.09, 0.07); ping(523, 515, 0.9, 0.03); ping(554, 548, 1.1, 0.022); ping(90, 45, 0.6, 0.14); },
    layer() { burst('bandpass', 700, 1.2, 0.13, 0, 0.5); ping(73, 40, 1.1, 0.14, 0.25); },               // a layer peels open
    sub() { ping(52, 31, 2.6, 0.24); burst('lowpass', 150, 1.9, 0.15, 0, 0.7); },                        // the Thing moves
    wash() { burst('bandpass', 900, 3, 0.07, 0, 1.6); },
    tick() { ping(880, 868, 0.2, 0.022); },
    red() { ping(311, 220, 1.3, 0.04, 0, 'triangle'); },
    alarm() { for (let i = 0; i < 3; i++) { ping(466, 462, 0.25, 0.035, i*0.3, 'triangle'); ping(440, 437, 0.25, 0.035, i*0.3, 'triangle'); } }, // starts, and stops
    type() { for (let i = 0; i < 24; i++) burst('highpass', 3000, 0.04, 0.02, i*0.08, 0.004); },
  };
  const BY_NAME = [
    ['impact', /^(slam|seal|tear|stopAll|gate)/],
    ['lock', /^lock/],
    ['layer', /^layer/],
    ['sub', /^(face|bend|mouth|throat|takeover|split|open|turn|look|rise|come|finger|hand|stir|press|eyes|slip|talk|assemble|lean|out)/],
    ['wash', /^(flood|rupees|network|fall|threads|walk|bar)/],
    ['tick', /^(refused|touch|rule|verified|notVerified|row|drop|g\d|adv|lit|sliver|ghost|taskDark|stop\d)/],
    ['red', /^(red|danger)/],
    ['alarm', /^alarm$/],
    ['type', /^type$/],
  ];

  return {
    start,
    hush,
    cue(step, name) {
      if (!ac || muted) return;
      if (name === 'freeze' || name === 'black') return hush();
      // the one gate that only slides, and the one gate that lights up rather than falls
      const kind = step === 'solution.2' && name === 'gate' ? 'wash' : step === 'regulation.2' && name === 'lit' ? 'impact' : BY_NAME.find(([, re]) => re.test(name))?.[0];
      if (kind) SOUNDS[kind]();
    },
    // tension 0 to 1 comes from the world; `silent` is the freeze and the black before the last words;
    // while paused the room falls back and no new note or breath begins
    update(tension, silent, paused) {
      if (!ac) return;
      const t = ac.currentTime, off = silent || muted;
      if (off || paused) { nextNote = Math.max(nextNote, t + 2.5); nextBreath = Math.max(nextBreath, t + 5); } // a gap after silence
      else {
        if (t >= nextNote) { note(t + 0.05, 0.03 + 0.022*tension); nextNote = t + 8 + 7*random() - 3*tension; }
        if (t >= nextBreath) { breath(t + 0.05, 0.12 + 0.1*tension); nextBreath = t + 12 + 8*random(); }
      }
      const level = Math.round(tension*50)/50, now = `${off} ${level} ${!!paused}`;
      if (now === was) return;
      was = now;
      master.gain.cancelScheduledValues(t);
      if (off) master.gain.setValueAtTime(0, t); // all at once: no tail
      else master.gain.setTargetAtTime(paused ? 0.2 : 0.8, t, paused ? 0.4 : 0.1);
      drone.gain.setTargetAtTime(0.013 + 0.1*level*level, t, 0.4);
      shade.frequency.setTargetAtTime(80 + 260*level, t, 0.4);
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
