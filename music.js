"use strict";
/* Музыка и звуки. Если в texts.js указан TEXTS.music — играет этот файл, иначе 8-битная мелодия ниже. */

const Music = (() => {
  let ac = null, master, musicBus, sfxBus, timer = 0, step = 0, nextTime = 0, muted = false, audio = null, purr = null;
  const BPM = 88, STEP = 60 / BPM / 2; // шаг = восьмая нота
  const SEMI = { C: 0, "C#": 1, D: 2, "D#": 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, "A#": 10, B: 11 };
  const hz = n => { const [, p, o] = n.match(/^([A-G]#?)(\d)$/); return 440 * 2 ** ((SEMI[p] + (o - 4) * 12 - 9) / 12); };

  // 8 тактов по 8 восьмых: "_" — тянуть предыдущую ноту
  const MELODY = `
    E5 _ G5 _ C6 _ B5 G5    A5 _ E5 _ C5 _ E5 _
    F5 _ A5 _ C6 _ A5 F5    G5 _ _ _ D5 E5 F5 _
    E5 _ G5 _ C6 _ E6 D6    C6 _ A5 _ E5 _ A5 _
    F5 A5 C6 A5 G5 _ E5 _   D5 _ G5 _ C5 _ _ _`.trim().split(/\s+/);
  const ARPS = {
    C: "C3 G3 C4 E4 G4 E4 C4 G3".split(" "),
    Am: "A2 E3 A3 C4 E4 C4 A3 E3".split(" "),
    F: "F2 C3 F3 A3 C4 A3 F3 C3".split(" "),
    G: "G2 D3 G3 B3 D4 B3 G3 D3".split(" "),
  };
  const CHORDS = ["C", "Am", "F", "G", "C", "Am", "F", "G"];
  console.assert(MELODY.length === 64, "мелодия должна быть 64 шага");

  function tone(freq, t, dur, type, vol, out, slideTo) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function tick() {
    while (nextTime < ac.currentTime + 0.15) {
      const i = step % 64, n = MELODY[i];
      if (n !== "_") {
        let len = 1;
        while (MELODY[(i + len) % 64] === "_") len++;
        tone(hz(n), nextTime, STEP * len * 0.95, "triangle", 0.16, musicBus);
        tone(hz(n) * 2, nextTime, STEP * len * 0.5, "sine", 0.025, musicBus); // лёгкий «колокольчик»
      }
      tone(hz(ARPS[CHORDS[i >> 3]][i % 8]), nextTime, STEP * 0.9, "square", 0.022, musicBus);
      step++;
      nextTime += STEP;
    }
  }

  function startChip() {
    if (timer) return;
    nextTime = ac.currentTime + 0.1;
    tick();
    timer = setInterval(tick, 40);
  }

  function start() {
    if (ac) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    // на iPhone без этого звук молчит при беззвучном режиме
    if (navigator.audioSession) try { navigator.audioSession.type = "playback"; } catch {}
    ac = new AC();
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3200;
    master = ac.createGain();
    master.gain.value = 0.7;
    master.connect(lp).connect(ac.destination);
    musicBus = ac.createGain();
    musicBus.connect(master);
    sfxBus = ac.createGain();
    sfxBus.gain.value = 0.8;
    sfxBus.connect(master);
    ac.resume();

    if (TEXTS.music) {
      audio = new Audio(TEXTS.music);
      audio.loop = true;
      audio.volume = 0.6;
      audio.addEventListener("error", startChip); // файла нет — играем мелодию
      audio.play().catch(startChip);
    } else startChip();
  }

  function toggle() {
    muted = !muted;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.7, ac.currentTime, 0.05);
    if (audio) audio.muted = muted;
    if (muted) setPurr(false);
    return muted;
  }

  const SFX = {
    tap: t => tone(740, t, 0.06, "square", 0.05, sfxBus),
    catch: t => tone(880, t, 0.12, "square", 0.05, sfxBus, 1760),
    pop: t => tone(320, t, 0.18, "triangle", 0.25, sfxBus, 900),
    flip: t => tone(520, t, 0.07, "triangle", 0.15, sfxBus, 700),
    boop: t => tone(300, t, 0.15, "square", 0.05, sfxBus, 180),
    wrong: t => { tone(330, t, 0.12, "square", 0.05, sfxBus); tone(247, t + 0.13, 0.2, "square", 0.05, sfxBus); },
    win: t => ["C5", "E5", "G5", "C6"].forEach((n, i) => tone(hz(n), t + i * 0.09, 0.25, "triangle", 0.22, sfxBus)),
    magic: t => ["G5", "B5", "D6", "G6", "B6"].forEach((n, i) => tone(hz(n), t + i * 0.06, 0.3, "sine", 0.12, sfxBus)),
    boom: t => tone(160, t, 0.3, "triangle", 0.25, sfxBus, 60),
  };
  const sfx = k => { if (ac && !muted && SFX[k]) SFX[k](ac.currentTime); };

  // мурчание: низкий «жужжащий» тон, пульсирующий ~23 раза в секунду
  function setPurr(on) {
    if (!ac) return;
    if (on && !purr && !muted) {
      const o = ac.createOscillator(), f = ac.createBiquadFilter(), am = ac.createGain(), env = ac.createGain();
      const lfo = ac.createOscillator(), depth = ac.createGain();
      o.type = "sawtooth"; o.frequency.value = 38;
      f.type = "lowpass"; f.frequency.value = 260;
      am.gain.value = 0.5; lfo.frequency.value = 23; depth.gain.value = 0.5;
      lfo.connect(depth).connect(am.gain);
      env.gain.value = 0.0001;
      env.gain.setTargetAtTime(0.35, ac.currentTime, 0.1);
      o.connect(f).connect(am).connect(env).connect(sfxBus);
      o.start(); lfo.start();
      purr = { o, lfo, env };
    } else if (!on && purr) {
      const p = purr; purr = null;
      p.env.gain.setTargetAtTime(0.0001, ac.currentTime, 0.08);
      p.o.stop(ac.currentTime + 0.5); p.lfo.stop(ac.currentTime + 0.5);
    }
  }

  // свернула браузер — музыка на паузе
  document.addEventListener("visibilitychange", () => {
    if (!ac) return;
    if (document.hidden) { ac.suspend(); audio?.pause(); }
    else { ac.resume(); if (audio && !muted) audio.play().catch(() => {}); }
  });

  return { start, toggle, sfx, purr: setPurr };
})();
const sfx = k => Music.sfx(k);
