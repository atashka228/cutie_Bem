"use strict";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const centerOf = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

/* ---------- тексты и спрайты в разметке ---------- */
const getText = path => path.split(".").reduce((o, k) => o?.[k], TEXTS);
$$("[data-t]").forEach(el => { const v = getText(el.dataset.t); if (typeof v === "string") el.textContent = v; });

function setSprite(img, name) {
  img.src = spriteURL(name);
  img.style.setProperty("--w", spriteSize(name)[0]);
}
$$("img[data-sprite]").forEach(img => setSprite(img, img.dataset.sprite));
$('link[rel="icon"]').href = spriteURL("heart");

/* ---------- эффекты ---------- */
function burst(x, y, n = 10, kinds = ["heart"]) {
  if (calm) n = Math.min(n, 3);
  for (let i = 0; i < n; i++) {
    const img = document.createElement("img");
    img.className = "sprite fx";
    img.alt = "";
    setSprite(img, pick(kinds));
    const a = rand(0, Math.PI * 2), d = rand(60, 170);
    img.style.left = x + "px";
    img.style.top = y + "px";
    img.style.setProperty("--px", Math.round(rand(3, 6)) + "px");
    img.style.setProperty("--dx", Math.cos(a) * d + "px");
    img.style.setProperty("--dy", Math.sin(a) * d - 40 + "px");
    img.style.setProperty("--r", rand(-70, 70) + "deg");
    img.addEventListener("animationend", () => img.remove());
    document.body.append(img);
  }
}

function say(el, text) {
  el.textContent = text;
  el.classList.remove("show");
  void el.offsetWidth; // перезапуск анимации
  el.classList.add("show");
}

function toast(text) {
  $$(".toast").forEach(t => t.remove());
  const t = document.createElement("div");
  t.className = "toast";
  t.setAttribute("role", "status");
  t.textContent = text;
  t.addEventListener("animationend", () => t.remove());
  document.body.append(t);
}

// фон: медленно всплывающие спрайты, у каждой страницы свои
const BG_BASE = ["heart", "flower", "heart", "star"];
const BG_THEMES = {
  catch: ["spiderling", "web", "spiderling", "heart"],
  scratch: ["star", "candle", "star", "heart"],
  jar: ["firefly", "firefly", "heart", "firefly"],
};
let bgTheme = "base";
function retheme(id) {
  const t = BG_THEMES[id] ? id : "base";
  if (t === bgTheme) return;
  bgTheme = t;
  $$("#bg .floater").forEach(img => setSprite(img, pick(BG_THEMES[id] || BG_BASE)));
}
for (let i = 0; i < 14 && !calm; i++) {
  const img = document.createElement("img");
  img.className = "sprite floater";
  img.alt = "";
  setSprite(img, pick(BG_BASE));
  img.style.left = rand(0, 100) + "%";
  img.style.setProperty("--px", Math.round(rand(3, 5)) + "px");
  img.style.setProperty("--sway", rand(-60, 60) + "px");
  img.style.animationDuration = rand(14, 26) + "s";
  img.style.animationDelay = -rand(0, 26) + "s";
  $("#bg").append(img);
}

/* ---------- навигация ---------- */
const ORDER = ["wake", "lock", "pet", "catch", "scratch", "jar", "ask", "memory", "final"];
const PROGRESS = ORDER.slice(2);
const hooks = {}; // id -> { enter, leave }
let current = "wake";

PROGRESS.forEach(() => {
  const img = document.createElement("img");
  img.className = "sprite";
  img.alt = "";
  setSprite(img, "paw");
  $("#paws").append(img);
});

function go(id) {
  hooks[current]?.leave?.();
  $(`#s-${current}`).classList.remove("active");
  current = id;
  const scr = $(`#s-${id}`);
  scr.classList.add("active");
  scr.scrollTop = 0;
  const idx = PROGRESS.indexOf(id);
  $("#paws").style.visibility = idx < 0 ? "hidden" : "";
  $$("#paws img").forEach((p, i) => {
    p.classList.toggle("done", i < idx);
    p.classList.toggle("now", i === idx);
  });
  retheme(id);
  hooks[id]?.enter?.();
}
const showNext = id => { $(`#s-${id} .next`).hidden = false; };
$$("[data-next]").forEach(b => b.addEventListener("click", () => { sfx("tap"); go(b.dataset.next); }));

const soundBtn = $("#sound");
soundBtn.addEventListener("click", () => {
  const off = Music.toggle();
  soundBtn.classList.toggle("off", off);
  soundBtn.setAttribute("aria-label", off ? "Включить музыку" : "Выключить музыку");
});

/* ---------- 0. спящий котик ---------- */
$("#wakeCat").addEventListener("click", e => {
  const btn = e.currentTarget;
  Music.start();
  soundBtn.hidden = false;
  setSprite($("#wakeImg"), "catHappy");
  btn.classList.add("awake");
  burst(...centerOf(btn), 12);
  sfx("win");
  setTimeout(() => go("lock"), 1200);
}, { once: true });

/* ---------- 1. пароль ---------- */
{
  const code = $("#code"), hint = $("#lockHint"), cat = $("#lockCat");
  let digits = "", tries = 0, unlocked = false;

  function render() {
    code.innerHTML = "";
    for (let i = 0; i < 8; i++) {
      const s = document.createElement("span");
      s.className = "slot" + (i === digits.length ? " cur" : "");
      s.textContent = digits[i] ?? "";
      code.append(s);
      if (i === 1 || i === 3) { const d = document.createElement("span"); d.className = "dot"; d.textContent = "."; code.append(d); }
    }
    code.setAttribute("aria-label", "Введено цифр: " + digits.length + " из 8");
  }

  function check() {
    if (digits === TEXTS.password) {
      unlocked = true;
      code.classList.add("ok");
      hint.textContent = TEXTS.lock.ok;
      setSprite(cat, "catHappy");
      burst(...centerOf(code), 16);
      sfx("win");
      setTimeout(() => go("pet"), 1600);
    } else {
      tries++;
      setSprite(cat, "frown" + Math.min(tries, 3)); // с каждой ошибкой хмурится сильнее
      hint.textContent = TEXTS.lock.wrong[Math.min(tries - 1, TEXTS.lock.wrong.length - 1)];
      code.classList.remove("shake"); cat.classList.remove("no");
      void code.offsetWidth;
      code.classList.add("shake"); cat.classList.add("no");
      sfx("wrong");
      setTimeout(() => { digits = ""; render(); }, 500);
    }
  }

  function press(k) {
    if (unlocked) return;
    if (k === "del") digits = digits.slice(0, -1);
    else if (k === "clr") digits = "";
    else if (digits.length < 8) digits += k;
    sfx("tap");
    render();
    if (digits.length === 8) check();
  }

  [["1"], ["2"], ["3"], ["4"], ["5"], ["6"], ["7"], ["8"], ["9"], ["clr", "✕", "Стереть всё"], ["0"], ["del", "⌫", "Стереть цифру"]]
    .forEach(([k, label = k, aria = k]) => {
      const b = document.createElement("button");
      b.className = "pbtn alt";
      b.textContent = label;
      b.setAttribute("aria-label", aria);
      b.addEventListener("click", () => press(k));
      $("#keypad").append(b);
    });

  // на ноутбуке можно печатать с клавиатуры
  addEventListener("keydown", e => {
    if (current !== "lock") return;
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === "Backspace") press("del");
  });
  render();
}

/* ---------- 2. погладь котёнка ---------- */
{
  const area = $("#petCat"), img = $("#petImg"), bubble = $("#petBubble"), meter = $("#petMeter");
  const GOAL = 15, comps = shuffle(TEXTS.pet.compliments);
  let lx = null, ly = 0, dist = 0, pets = 0, ci = 0, stopT = 0, done = false;

  function stop() {
    area.classList.remove("petting");
    setSprite(img, "cat");
    Music.purr(false);
    lx = null;
  }

  area.addEventListener("pointermove", e => {
    if (lx === null) { lx = e.clientX; ly = e.clientY; return; }
    dist += Math.hypot(e.clientX - lx, e.clientY - ly);
    lx = e.clientX; ly = e.clientY;
    if (!area.classList.contains("petting")) { area.classList.add("petting"); setSprite(img, "catHappy"); Music.purr(true); }
    clearTimeout(stopT);
    stopT = setTimeout(stop, 400);

    if (dist < 110) return;
    dist = 0;
    pets++;
    burst(e.clientX, e.clientY, 2);
    meter.style.width = Math.min(100, (pets / GOAL) * 100) + "%";
    if (pets % 5 === 0) say(bubble, comps[ci++ % comps.length]);
    if (pets >= GOAL && !done) {
      done = true;
      setTimeout(() => say(bubble, TEXTS.pet.done), 1800);
      showNext("pet");
    }
  });
  area.addEventListener("pointerdown", e => { lx = e.clientX; ly = e.clientY; });
  area.addEventListener("pointerup", () => { lx = null; });
  area.addEventListener("pointerleave", stop);
  hooks.pet = { leave: stop };
}

/* ---------- 3. котик-паук ловит сердечки ---------- */
{
  const cv = $("#catchCanvas"), ctx = cv.getContext("2d"), bubble = $("#catchBubble"), scoreEl = $("#catchScore");
  const GOAL = TEXTS.catch.goal, comps = shuffle(TEXTS.catch.compliments);
  let W = 0, H = 0, u = 4, raf = 0, last = 0, started = false, done = false;
  let items = [], pops = [], city = [];
  let score = 0, nextAt = 5, ci = 0, tx = 0, cx = 0, ax = 0, spawnIn = 0;
  let hat = 0, webHeart = null; // паучки на голове котика и паутинное сердце после победы
  // паучки на ниточках по краям игрового поля
  const spiders = [{ fx: 0.1, ph: 0 }, { fx: 0.9, ph: 2.1 }].map(s => ({ ...s, len: 0, hideUntil: 0, shy: 0, x: 0, y: 0 }));

  function resize() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
    W = r.width; H = r.height;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
    u = W < 420 ? 4 : 5;
    if (!tx) tx = cx = ax = W / 2;
    tx = clamp(tx, 0, W);
    // пиксельный город на фоне
    city = [];
    for (let x = -10; x < W;) {
      const w = Math.round(rand(34, 70)), h = Math.round(rand(H * 0.12, H * 0.34));
      const wins = [];
      for (let wy = H - h + 10; wy < H - 12; wy += 16) for (let wx = x + 8; wx < x + w - 10; wx += 14) if (Math.random() < 0.55) wins.push([wx, wy]);
      city.push({ x, w, h, wins });
      x += w + 4;
    }
  }

  function draw(name, x, y, scale, rot = 0) {
    const c = spriteCanvas(name), w = c.width * scale, h = c.height * scale;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (rot) ctx.rotate(rot);
    ctx.drawImage(c, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  function onScore(pts, x, y) {
    score += pts;
    scoreEl.textContent = score;
    pops.push({ x, y, t: 0, s: "+" + pts });
    sfx("catch");
    if (score >= GOAL && !done) {
      done = true;
      webHeart = { t: 0 };
      say(bubble, TEXTS.catch.done);
      burst(...centerOf(cv), 16, ["heart", "goldHeart", "flower"]);
      sfx("win");
      showNext("catch");
    } else if (score >= nextAt) {
      nextAt += 5;
      say(bubble, comps[ci++ % comps.length]);
    }
  }

  function frame(t) {
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t;
    const catW = 16 * u, catH = 17 * u, cy = H - catH / 2 - 16;

    spawnIn -= dt;
    if (spawnIn <= 0) {
      spawnIn = rand(0.4, 0.8);
      const r = Math.random();
      items.push({ x: rand(20, W - 20), y: -20, vy: rand(110, 170) * clamp(H / 600, 0.8, 1.3), k: r < 0.07 ? "spiderling" : r < 0.18 ? "goldHeart" : r < 0.55 ? "flower" : "heart", ph: rand(0, 6) });
    }
    // котик тянется за пальцем, точка крепления паутины — медленнее: получается раскачивание
    cx += (tx - cx) * Math.min(1, dt * 7);
    ax += (tx - ax) * Math.min(1, dt * 2.2);

    for (const it of items) {
      it.y += it.vy * dt;
      it.ph += dt * 3;
      it.dx = it.x + Math.sin(it.ph) * 6;
      if (Math.abs(it.dx - cx) < catW / 2 + 6 && Math.abs(it.y - cy) < catH / 2 + 4) {
        it.got = true;
        if (it.k === "spiderling") hat++; // пойманный паучок садится котику на голову
        onScore(it.k === "goldHeart" ? 3 : it.k === "spiderling" ? 2 : 1, it.dx, it.y);
      }
    }
    items = items.filter(it => !it.got && it.y < H + 30);

    ctx.clearRect(0, 0, W, H);
    for (const b of city) {
      ctx.fillStyle = "#f3c3cf";
      ctx.fillRect(b.x, H - b.h, b.w, b.h);
      ctx.fillStyle = "#fff4e8";
      for (const [wx, wy] of b.wins) ctx.fillRect(wx, wy, 6, 8);
    }
    const R = Math.min(W, H) * 0.24;
    drawWeb(0, 1, R, t);
    drawWeb(W, -1, R, t);
    for (const s of spiders) drawSpider(s, t, dt);
    if (webHeart) drawWebHeart(dt, catH, cy);
    const ang = Math.atan2(cx - ax, cy);
    // паутинка: белая нить с тёмной обводкой, чтобы видно на светлом фоне
    [["rgba(91,54,68,.35)", 5], ["#fff", 2]].forEach(([c, w]) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(ax, 0);
      ctx.lineTo(cx, cy - catH / 2 + 2);
      ctx.stroke();
    });
    for (const it of items) draw(it.k, it.dx, it.y, u - 1);
    // котик и шапка из паучков поворачиваются вместе
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    ctx.rotate(-ang * 0.8);
    ctx.drawImage(spriteCanvas("spider"), -catW / 2, -catH / 2, catW, catH);
    const sp = spriteCanvas("spiderling"), sw = sp.width * (u - 1), sh = sp.height * (u - 1);
    for (let i = 0; i < Math.min(hat, 6); i++) {
      ctx.drawImage(sp, -sw / 2 + (i % 2 ? 6 : -6), -catH / 2 - sh * 0.8 * (i + 1) + 6, sw, sh);
    }
    ctx.restore();

    ctx.font = `${u * 3}px "Press Start 2P", monospace`;
    ctx.textAlign = "center";
    for (const p of pops) {
      p.t += dt;
      ctx.globalAlpha = Math.max(0, 1 - p.t);
      ctx.fillStyle = "#c25a7d";
      ctx.fillText(p.s, p.x, p.y - p.t * 50);
    }
    ctx.globalAlpha = 1;
    pops = pops.filter(p => p.t < 1);

    raf = requestAnimationFrame(frame);
  }

  // паутина в углу: лучи из угла и три кольца; дрожит, когда котик рядом
  function drawWeb(x0, dir, R, t) {
    const near = Math.max(0, 1 - Math.abs(cx - x0) / (R * 1.4));
    const pt = (i, r) => {
      const a = (i / 4) * (Math.PI / 2), j = Math.sin(t / 40 + i * 2 + r * 6) * near * 4;
      return [x0 + dir * Math.cos(a) * R * r + j, Math.sin(a) * R * r + j];
    };
    [["rgba(91,54,68,.22)", 4], ["rgba(255,255,255,.95)", 1.5]].forEach(([c, w]) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i < 5; i++) { ctx.moveTo(x0, 0); ctx.lineTo(...pt(i, 1)); }
      for (const r of [0.35, 0.65, 0.95]) for (let i = 0; i < 5; i++) ctx[i ? "lineTo" : "moveTo"](...pt(i, r));
      ctx.stroke();
    });
  }

  function drawSpider(s, t, dt) {
    const target = performance.now() < s.hideUntil ? -30 : (0.2 + 0.07 * Math.sin(t / 1600 + s.ph)) * H;
    s.len += (target - s.len) * Math.min(1, dt * 2.5);
    s.x = s.fx * W + Math.sin(t / 650 + s.ph) * 6;
    s.y = s.len;
    const ax0 = s.fx * W;
    ctx.strokeStyle = "rgba(91,54,68,.5)";
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(ax0, 0); ctx.lineTo(s.x, s.y); ctx.stroke();
    const blink = (t / 1000 + s.ph) % 3.2 < 0.15;
    draw(blink ? "spiderBlink" : "spiderling", s.x, s.y + 3.5 * (u - 1), u - 1);
    if (s.shy > 0) { // смутился: сердечко над головой
      s.shy -= dt;
      ctx.globalAlpha = Math.min(1, s.shy * 2);
      draw("heart", s.x, s.y - 4 * u, u - 2);
      ctx.globalAlpha = 1;
    }
  }

  // после победы котик выпускает паутину, и она складывается в сердце
  function drawWebHeart(dt, catH, cy) {
    webHeart.t += dt;
    const k = Math.min(W, H) / 40, hx0 = W / 2, hy0 = H * 0.34, N = 90;
    const shown = Math.floor(N * Math.min(1, webHeart.t / 1.4));
    const P = i => {
      const a = (i / N) * Math.PI * 2;
      return [hx0 + 16 * Math.sin(a) ** 3 * k * 0.9, hy0 - (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) * k * 0.9];
    };
    [["rgba(91,54,68,.25)", 4], ["#fff", 2]].forEach(([c, w]) => {
      ctx.strokeStyle = c;
      ctx.lineWidth = w;
      ctx.beginPath();
      for (let i = 0; i <= shown; i++) ctx[i ? "lineTo" : "moveTo"](...P(i));
      if (shown === N) for (let i = 0; i < N; i += 15) { ctx.moveTo(hx0, hy0); ctx.lineTo(...P(i)); } // лучи паутинки
      if (shown < N) { ctx.moveTo(cx, cy - catH / 2); ctx.lineTo(...P(shown)); } // выстрел паутиной
      ctx.stroke();
    });
  }

  const run = () => { cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
  const aim = e => { tx = clamp(e.clientX - cv.getBoundingClientRect().left, 8 * u, W - 8 * u); };
  cv.addEventListener("pointerdown", e => {
    const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    const s = spiders.find(s => Math.hypot(px - s.x, py - s.y - 3.5 * u) < 9 * u);
    if (s && performance.now() > s.hideUntil) { // тапнули по паучку — смущается и уползает
      s.hideUntil = performance.now() + 3500;
      s.shy = 1.2;
      sfx("boop");
      return;
    }
    aim(e);
  });
  cv.addEventListener("pointermove", aim);
  addEventListener("keydown", e => {
    if (current !== "catch" || !started) return;
    if (e.key === "ArrowLeft") tx = clamp(tx - 40, 8 * u, W - 8 * u);
    if (e.key === "ArrowRight") tx = clamp(tx + 40, 8 * u, W - 8 * u);
  });
  addEventListener("resize", () => { if (current === "catch") resize(); });

  [3, 8, 92, 97].forEach((left, i) => {
    const b = document.createElement("button");
    b.className = "hanger";
    b.setAttribute("aria-label", "Паучок");
    b.style.left = left + "%";
    b.style.setProperty("--len", Math.round(rand(70, 230)) + "px");
    b.style.animationDelay = -i * 0.8 + "s";
    const img = document.createElement("img");
    img.className = "sprite";
    img.alt = "";
    setSprite(img, "spiderling");
    b.append(img);
    b.addEventListener("click", () => {
      if (b.classList.contains("up")) return;
      b.classList.add("up");
      burst(...centerOf(b), 3);
      sfx("boop");
      setTimeout(() => b.classList.remove("up"), 3500);
    });
    $("#hangers").append(b);
  });

  $("#catchStart").addEventListener("click", () => {
    $("#catchIntro").hidden = true;
    started = true;
    sfx("tap");
    resize();
    run();
  });

  hooks.catch = {
    enter: () => { resize(); if (started) run(); },
    leave: () => cancelAnimationFrame(raf),
  };
}

/* ---------- 4. волшебный пергамент ---------- */
{
  const cv = $("#scratchCover"), ctx = cv.getContext("2d"), wiz = $("#wizard");
  let painted = false, done = false, drawing = false, lx = 0, ly = 0, moves = 0, dpr = 1;

  function wrapText(text, x, y, maxW, lh) {
    const lines = [];
    let line = "";
    for (const word of text.split(" ")) {
      const test = line ? line + " " + word : word;
      if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = word; } else line = test;
    }
    lines.push(line);
    const top = y - ((lines.length - 1) * lh) / 2;
    lines.forEach((l, i) => ctx.fillText(l, x, top + i * lh));
  }

  function paint() {
    const r = cv.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2);
    cv.width = Math.round(r.width * dpr);
    cv.height = Math.round(r.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, r.width, r.height);
    g.addColorStop(0, "#ecd2a4");
    g.addColorStop(1, "#d8b07a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, r.width, r.height);
    ctx.fillStyle = "rgba(110, 70, 35, .13)";
    for (let i = 0; i < 220; i++) ctx.fillRect(Math.round(rand(0, r.width)), Math.round(rand(0, r.height)), 3, 3);
    ctx.strokeStyle = "rgba(90, 55, 30, .45)";
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, r.width - 24, r.height - 24);
    ctx.fillStyle = "#6b4226";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fs = Math.round(clamp(r.width / 24, 11, 16));
    ctx.font = `${fs}px "Press Start 2P", monospace`;
    wrapText(TEXTS.scratch.cover,r.width / 2, r.height / 2, r.width - 60, fs * 1.3);
    ctx.font = `${fs}px sans-serif`;
    ctx.fillText("✦", 30, 32); ctx.fillText("✦", r.width - 30, r.height - 30);
    painted = true;
  }

  function scratch(x, y) {
    ctx.globalCompositeOperation = "destination-out";
    ctx.strokeStyle = "#000"; // стирает только непрозрачная кисть
    ctx.lineCap = "round";
    ctx.lineWidth = 46;
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(lx, ly);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.globalCompositeOperation = "source-over";
    lx = x; ly = y;
  }

  function check() {
    const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
    let clear = 0, total = 0;
    for (let i = 3; i < d.length; i += 4 * 23) { total++; if (d[i] < 40) clear++; }
    if (clear / total > 0.75) finish();
  }

  function finish() {
    done = true;
    cv.classList.add("gone");
    $("#pawTrail").classList.add("gone");
    wiz.classList.remove("casting");
    $("#scratchHint").textContent = TEXTS.scratch.done;
    burst(...centerOf(cv), 14, ["star", "heart"]);
    sfx("magic");
    clearInterval(trailTimer);
    showNext("scratch");
  }

  const pos = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  cv.addEventListener("pointerdown", e => {
    if (done) return;
    drawing = true;
    cv.setPointerCapture(e.pointerId);
    [lx, ly] = pos(e);
    scratch(lx + 0.1, ly);
    wiz.classList.add("casting");
  });
  cv.addEventListener("pointermove", e => {
    if (!drawing || done) return;
    scratch(...pos(e));
    if (++moves % 6 === 0) burst(e.clientX, e.clientY, 1, ["star"]);
    if (moves % 12 === 0) check();
  });
  const up = () => { drawing = false; wiz.classList.remove("casting"); if (!done && painted) check(); };
  cv.addEventListener("pointerup", up);
  cv.addEventListener("pointercancel", up);

  /* --- следы лапок, как на Карте Мародёров --- */
  const trail = $("#pawTrail");
  const walkers = TEXTS.scratch.pawNames.map((name, i) => {
    const label = document.createElement("span");
    label.className = "paw-name";
    label.textContent = name;
    trail.append(label);
    return { label, i, p: i * 0.4, side: 1 };
  });
  let trailTimer = 0;
  function walk() {
    const w = trail.clientWidth, h = trail.clientHeight;
    if (!w) return;
    for (const k of walkers) {
      const dir = k.i ? -1 : 1;
      const at = p => [dir > 0 ? p * w : (1 - p) * w, h * (k.i ? 0.72 : 0.3) + Math.sin(p * 7 + k.i) * h * 0.12];
      const [x, y] = at(k.p), [x2, y2] = at(k.p + 0.01);
      const ang = Math.atan2(y2 - y, x2 - x);
      k.side *= -1;
      const img = document.createElement("img");
      img.className = "sprite";
      img.alt = "";
      setSprite(img, "pawPrint");
      img.style.left = x - Math.sin(ang) * 5 * k.side - 7 + "px";
      img.style.top = y + Math.cos(ang) * 5 * k.side - 7 + "px";
      img.style.rotate = ang + Math.PI / 2 + "rad"; // пальчики смотрят по ходу движения
      img.addEventListener("animationend", () => img.remove());
      trail.append(img);
      k.label.style.transition = k.p === 0 ? "none" : "";
      k.label.style.left = x + "px";
      k.label.style.top = y + "px";
      k.p = k.p >= 1 ? 0 : k.p + 0.06;
    }
  }

  /* --- свечи, дементоры, снитч --- */
  const layer = $("#magicLayer");
  [[5, 13], [19, 7], [50, 3], [81, 9], [94, 15]].forEach(([l, tp], i) => {
    const c = document.createElement("img");
    c.className = "sprite candle";
    c.alt = "";
    setSprite(c, "candle");
    c.style.left = l + "%";
    c.style.top = tp + "%";
    c.style.animationDelay = -i * 0.7 + "s";
    layer.append(c);
  });

  const flyer = (cls, sprite, label) => {
    const b = document.createElement("button");
    b.className = "flying " + cls;
    b.setAttribute("aria-label", label);
    const img = document.createElement("img");
    img.className = "sprite";
    img.alt = "";
    setSprite(img, sprite);
    b.append(img);
    $("#s-scratch").append(b); // поверх страницы, чтобы не прятались за пергаментом
    return { b, img };
  };
  const dementors = Array.from({ length: innerWidth >= 768 ? 3 : 2 }, () => {
    const d = flyer("dementor", "dementor", "Дементор");
    Object.assign(d, { x: rand(0, innerWidth - 70), y: rand(innerHeight * 0.25, innerHeight * 0.8), vx: rand(-30, 30) || 20, vy: rand(-20, 20), ph: rand(0, 6), saved: false });
    d.b.addEventListener("click", () => expecto(d));
    return d;
  });

  function expecto(d) {
    if (d.saved) return;
    d.saved = true;
    d.b.classList.add("saved");
    wiz.classList.add("casting");
    setTimeout(() => wiz.classList.remove("casting"), 900);
    sfx("magic");
    const [x0, y0] = centerOf($("#wizard .wand")), [x1, y1] = centerOf(d.b);
    const p = document.createElement("img");
    p.className = "sprite patronus";
    p.alt = "";
    setSprite(p, "patronus");
    const at = (x, y, sc) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${sc})`;
    p.style.left = "0"; p.style.top = "0";
    p.style.transform = at(x0, y0, 0.3); // иначе до старта анимации мелькает в углу
    p.style.opacity = "0";
    document.body.append(p);
    p.animate([
      { transform: at(x0, y0, 0.3), opacity: 0 },
      { opacity: 1, offset: 0.25 },
      { transform: at(x1, y1, 1), opacity: 1 },
    ], { duration: 1300, easing: "ease-in-out" }).onfinish = () => {
      p.remove();
      // дементор превращается в сердечко
      setSprite(d.img, "heart");
      d.img.style.setProperty("--px", "7px");
      burst(x1, y1, 10, ["heart", "star"]);
      sfx("win");
      const sp = document.createElement("span");
      sp.className = "spell";
      sp.textContent = TEXTS.scratch.patronus;
      sp.style.left = x1 + "px"; sp.style.top = y1 + "px";
      sp.addEventListener("animationend", () => sp.remove());
      document.body.append(sp);
      d.b.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, delay: 1200, fill: "forwards" });
      setTimeout(() => { // через пару секунд прилетает новый
        setSprite(d.img, "dementor");
        d.img.style.removeProperty("--px");
        d.x = Math.random() < 0.5 ? -70 : innerWidth + 10;
        d.vx = d.x < 0 ? rand(20, 35) : -rand(20, 35);
        d.y = rand(innerHeight * 0.25, innerHeight * 0.8);
        d.saved = false;
        d.b.classList.remove("saved");
        d.b.getAnimations().forEach(a => a.cancel());
      }, 5000);
    };
  }

  const snitch = flyer("snitch", "snitch", "Снитч");
  snitch.b.hidden = true;
  let snitchAt = 0, sx = 0, sy0 = 0, sdir = 1, snitchIdx = 0;
  snitch.b.addEventListener("pointerdown", e => {
    e.preventDefault();
    if (snitch.b.hidden) return;
    snitch.b.hidden = true;
    snitchAt = performance.now() + rand(12000, 18000);
    burst(e.clientX, e.clientY, 12, ["star", "goldHeart"]);
    sfx("win");
    toast(TEXTS.scratch.snitch[snitchIdx++ % TEXTS.scratch.snitch.length]);
  });

  let raf = 0, last = 0;
  function fly(t) {
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t;
    const W = innerWidth, H = innerHeight;
    for (const d of dementors) {
      if (!d.saved) {
        d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.x < -20 && d.vx < 0 || d.x > W - 50 && d.vx > 0) d.vx *= -1;
        if (d.y < 70 && d.vy < 0 || d.y > H - 90 && d.vy > 0) d.vy *= -1;
      }
      d.b.style.transform = `translate(${d.x}px, ${d.y + Math.sin(t / 700 + d.ph) * 10}px)`;
    }
    if (snitch.b.hidden && t > snitchAt) { // снитч пролетает через экран
      snitch.b.hidden = false;
      sdir = Math.random() < 0.5 ? 1 : -1;
      sx = sdir > 0 ? -60 : W + 10;
      sy0 = rand(H * 0.2, H * 0.7);
    }
    if (!snitch.b.hidden) {
      sx += sdir * (W / 4.5 + 60) * dt;
      snitch.b.style.transform = `translate(${sx}px, ${sy0 + Math.sin(t / 180) * 35 + Math.sin(t / 600) * 50}px)`;
      if (sx < -80 || sx > W + 30) { snitch.b.hidden = true; snitchAt = t + rand(6000, 11000); }
    }
    raf = requestAnimationFrame(fly);
  }

  hooks.scratch = {
    enter: () => {
      last = performance.now();
      if (!snitchAt) snitchAt = last + 5000;
      raf = requestAnimationFrame(fly);
      if (!done) { walk(); trailTimer = setInterval(walk, 420); }
      if (painted) return;
      // ждём пиксельный шрифт, иначе надпись на пергаменте нарисуется запасным
      const ready = document.fonts?.load('16px "Press Start 2P"') ?? Promise.resolve();
      ready.catch(() => {}).then(paint);
    },
    leave: () => { cancelAnimationFrame(raf); clearInterval(trailTimer); },
  };
}

/* ---------- 5. банка комплиментов ---------- */
{
  const jar = $("#jar"), note = $("#note"), count = $("#jarCount"), garland = $("#garland"), jarCat = $("#jarCat");
  const NOTE_COLORS = ["#ffffff", "#ffe3ea", "#fff3c4", "#e3f1ff", "#eaffea"];
  const hung = new Set();
  let queue = [], opened = 0, lastPop = 0, asked = false, prev = null, catT = 0;

  function showNote(text) {
    note.textContent = text;
    note.classList.remove("show");
    void note.offsetWidth;
    note.classList.add("show");
  }

  // каждая достанная записка вешается на гирлянду — по тапу её можно перечитать
  function hang(text) {
    if (hung.has(text)) return;
    hung.add(text);
    const m = document.createElement("button");
    m.className = "mini";
    m.setAttribute("aria-label", "Перечитать записку: " + text);
    m.style.setProperty("--c", pick(NOTE_COLORS));
    m.style.setProperty("--r", rand(-12, 12) + "deg");
    m.addEventListener("click", () => { showNote(text); sfx("flip"); });
    garland.append(m);
  }

  function popNote() {
    const now = Date.now();
    if (now - lastPop < 700) return;
    lastPop = now;
    if (!queue.length) queue = shuffle(TEXTS.jar.compliments);
    const text = queue.pop();
    showNote(text);
    hang(text);
    jar.classList.remove("shake");
    void jar.offsetWidth;
    jar.classList.add("shake");
    setSprite(jarCat, "catHappy"); // котик радуется записке
    clearTimeout(catT);
    catT = setTimeout(() => setSprite(jarCat, "cat"), 1200);
    sfx("pop");
    burst(...centerOf(jar), 5, ["heart", "star"]);
    opened++;
    count.textContent = TEXTS.jar.count + opened;
    if (opened >= 5) showNext("jar");
  }

  function onMotion(e) {
    if (current !== "jar") return;
    const a = e.accelerationIncludingGravity;
    if (!a || a.x == null) return;
    if (prev && Math.abs(a.x - prev.x) + Math.abs(a.y - prev.y) + Math.abs(a.z - prev.z) > 28) popNote();
    prev = { x: a.x, y: a.y, z: a.z };
  }

  jar.addEventListener("click", async () => {
    // iPhone просит разрешение на датчик движения — спрашиваем при первом тапе
    if (!asked && typeof DeviceMotionEvent?.requestPermission === "function") {
      asked = true;
      try { if (await DeviceMotionEvent.requestPermission() === "granted") addEventListener("devicemotion", onMotion); } catch {}
    }
    popNote();
  });
  if (typeof DeviceMotionEvent !== "undefined" && typeof DeviceMotionEvent.requestPermission !== "function") {
    addEventListener("devicemotion", onMotion);
  }
}

/* ---------- 6. ты меня любишь? ---------- */
{
  const yes = $("#yes"), no = $("#no"), cat = $("#askCat");
  let n = 0, answered = false, lastDodge = 0;

  function dodge(e) {
    e.preventDefault();
    // одно касание шлёт pointerenter + pointerdown + click — считаем это за один побег
    if (answered || Date.now() - lastDodge < 350) return;
    lastDodge = Date.now();
    n++;
    burst(...centerOf(no), 6, ["star"]); // убегая, кнопка оставляет пыльку
    setSprite(cat, "sad" + Math.min(n, 4)); // котик грустит всё сильнее
    no.textContent = TEXTS.ask.noLines[Math.min(n - 1, TEXTS.ask.noLines.length - 1)];
    const r = no.getBoundingClientRect();
    no.classList.add("run");
    no.style.left = rand(12, innerWidth - r.width - 12) + "px";
    no.style.top = rand(70, innerHeight - r.height - 20) + "px";
    no.style.transform = `scale(${Math.max(0.45, 1 - n * 0.08)})`;
    yes.style.transform = `scale(${Math.min(1.7, 1 + n * 0.1)})`;
    sfx("boop");
  }
  no.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") dodge(e); });
  no.addEventListener("pointerdown", dodge);
  no.addEventListener("click", dodge);

  yes.addEventListener("click", () => {
    if (answered) return;
    answered = true;
    no.hidden = true;
    setSprite(cat, "catHappy");
    cat.classList.add("spin");
    // друзья прибегают обниматься
    $$(".friend").forEach(f => f.classList.add("arrive"));
    setTimeout(() => {
      $$(".friend").forEach(f => f.classList.add("hug"));
      burst(...centerOf(cat), 12, ["heart", "star"]);
    }, 900);
    $("#askAfter").textContent = TEXTS.ask.after;
    burst(...centerOf(yes), 24, ["heart", "heart", "goldHeart", "flower"]);
    sfx("win");
    showNext("ask");
  });
}

/* ---------- 7. найди пары ---------- */
{
  const grid = $("#cards"), bubble = $("#memBubble");
  const kinds = Object.keys(TEXTS.memory.pairs);
  let first = null, lock = false, found = 0;

  shuffle([...kinds, ...kinds]).forEach(kind => {
    const b = document.createElement("button");
    b.className = "card k-" + kind;
    b.setAttribute("aria-label", "Закрытая карточка");
    b.innerHTML = '<span class="inner"><span class="face back"><img class="sprite" alt=""></span><span class="face front"><img class="sprite" alt=""></span></span>';
    const [back, front] = $$("img", b);
    setSprite(back, "paw");
    setSprite(front, kind);
    b.addEventListener("click", () => flip(b, kind));
    grid.append(b);
  });

  function flip(card, kind) {
    if (lock || card === first || card.classList.contains("ok")) return;
    card.classList.add("open");
    card.setAttribute("aria-label", "Карточка: " + kind);
    sfx("flip");
    if (!first) { first = card; first.kind = kind; return; }
    const a = first;
    first = null;
    if (a.kind === kind) {
      a.classList.add("ok"); card.classList.add("ok");
      found++;
      setTimeout(() => {
        burst(...centerOf(card), 6, kind === "wizard" ? ["star"] : ["heart"]); // волшебник сыплет искрами
        sfx("catch");
        if (found === kinds.length) {
          say(bubble, TEXTS.memory.done);
          sfx("win");
          showNext("memory");
        } else say(bubble, TEXTS.memory.pairs[kind]);
      }, 450);
    } else {
      lock = true;
      setTimeout(() => { a.classList.add("nope"); card.classList.add("nope"); }, 420);
      setTimeout(() => {
        a.classList.remove("open", "nope"); card.classList.remove("open", "nope");
        a.setAttribute("aria-label", "Закрытая карточка"); card.setAttribute("aria-label", "Закрытая карточка");
        lock = false;
      }, 950);
    }
  }
}

/* ---------- 8. финал: салют ---------- */
{
  const cv = $("#fireworks"), ctx = cv.getContext("2d");
  const COLORS = ["#ff6f91", "#ffcf4d", "#ffb3c4", "#ef8aa5", "#78c27c", "#ffffff", "#3f6fd8"];
  let W = 0, H = 0, raf = 0, last = 0, rocketIn = 0, rockets = [], parts = [];

  TEXTS.final.letter.forEach((t, i) => {
    const p = document.createElement("p");
    p.textContent = t;
    p.style.animationDelay = 0.4 + i * 0.7 + "s";
    $("#letter").append(p);
  });

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  function explode(x, y, power = 1) {
    const n = Math.round((calm ? 12 : 34) * power);
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2), v = rand(60, 230) * Math.sqrt(power);
      const r = Math.random();
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, c: pick(COLORS), s: r < 0.06 ? "cat" : r < 0.3 ? "heart" : null });
    }
  }

  function frame(t) {
    const dt = Math.min(0.033, (t - last) / 1000 || 0.016);
    last = t;
    rocketIn -= dt;
    if (rocketIn <= 0) {
      rocketIn = rand(0.7, 1.4);
      rockets.push({ x: rand(W * 0.1, W * 0.9), y: H, vy: -rand(H * 0.8, H * 1.1), ty: rand(H * 0.1, H * 0.45) });
    }
    ctx.clearRect(0, 0, W, H);
    for (const r of rockets) {
      r.y += r.vy * dt;
      ctx.fillStyle = "#fff";
      ctx.fillRect(r.x - 2, r.y, 4, 10);
      if (r.y <= r.ty) { r.dead = true; explode(r.x, r.y); }
    }
    rockets = rockets.filter(r => !r.dead);
    for (const p of parts) {
      if (p.drag) { p.vx *= 0.94; p.vy = p.vy * 0.94 + 12 * dt; } // сердце держит форму и медленно опускается
      else { p.vy += 140 * dt; p.vx *= 0.985; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt * 0.6;
      ctx.globalAlpha = Math.max(0, p.life);
      if (p.s) {
        const c = spriteCanvas(p.s), k = p.s === "cat" ? 2 : 3;
        ctx.drawImage(c, Math.round(p.x - c.width * k / 2), Math.round(p.y - c.height * k / 2), c.width * k, c.height * k);
      } else {
        ctx.fillStyle = p.c;
        ctx.fillRect(Math.round(p.x), Math.round(p.y), 5, 5);
      }
    }
    ctx.globalAlpha = 1;
    parts = parts.filter(p => p.life > 0 && p.y < H + 40);
    raf = requestAnimationFrame(frame);
  }

  $("#s-final").addEventListener("pointerdown", e => {
    if (e.target.closest(".letter, button")) return;
    explode(e.clientX, e.clientY);
    sfx("boom");
  });
  // салют в форме сердца: частицы разлетаются по кривой сердечка
  function explodeHeart(x, y) {
    const k = Math.min(W, H) / 110;
    for (let i = 0; i < 90; i++) {
      const t = (i / 90) * Math.PI * 2;
      const hx = 16 * Math.sin(t) ** 3, hy = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      parts.push({ x, y, vx: hx * k * 6, vy: hy * k * 6, life: 1.3, c: pick(["#ff6f91", "#ffb3c4", "#ef8aa5"]), s: i % 9 === 0 ? "heart" : null, drag: true });
    }
  }

  // «ещё салют»: залп из 18 взрывов, потом большое сердце
  $("#again").addEventListener("click", () => {
    for (let i = 0; i < 18; i++) {
      setTimeout(() => {
        explode(rand(W * 0.1, W * 0.9), rand(H * 0.1, H * 0.55), rand(1, 1.8));
        if (i % 2 === 0) sfx("boom");
      }, i * 140);
    }
    setTimeout(() => { explodeHeart(W / 2, H * 0.35); sfx("win"); }, 18 * 140 + 300);
  });
  $("#restart").addEventListener("click", () => location.reload());
  addEventListener("resize", () => { if (current === "final") resize(); });

  hooks.final = {
    enter: () => {
      resize();
      last = performance.now();
      raf = requestAnimationFrame(frame);
      setTimeout(() => { explode(W / 2, H * 0.3); sfx("win"); }, 300);
    },
    leave: () => cancelAnimationFrame(raf),
  };
}

// для проверки: открой сайт с #pet, #jar и т.п., чтобы сразу попасть на нужный экран
if (ORDER.includes(location.hash.slice(1))) {
  addEventListener("pointerdown", () => Music.start(), { once: true });
  soundBtn.hidden = false;
  go(location.hash.slice(1));
}
