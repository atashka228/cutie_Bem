"use strict";
/* Пиксельные спрайты. Каждая буква — цвет из PALETTE, точка — прозрачный пиксель.
   Симметричные спрайты рисуются половинкой (8 символов) и отзеркаливаются. */

const PALETTE = {
  k: "#4a2c34", // контур
  o: "#ffd6ad", // шёрстка
  s: "#f3ae7a", // полоски
  w: "#fffaf4", // белый
  p: "#ffb3c4", // розовый (ушки, щёчки)
  n: "#ff6f91", // носик / сердечко
  e: "#2b1b22", // глазки
  r: "#e5414f", R: "#9e2232", // красный костюм
  b: "#3f6fd8", // синий костюм
  y: "#ffcf4d", // золото
  h: "#4b3a78", // шляпа
  c: "#b97b4a", // пробка / палочка
  j: "#dff2f7", J: "#ffffff", // стекло банки
  m: "#ff8fb8", // лепестки
  l: "#78c27c", // листик
  t: "#7cc3ee", // слёзки
  d: "#6b6383", D: "#8a83a3", // плащ дементора
  u: "#7a4a28", // следы лапок на пергаменте
  v: "#9b7b86", // паутинка
  P: "#eaf7ff", Q: "#bfe6ff", q: "#7cc3ee", // светящийся патронус
};

const mirror = rows => rows.map(r => r + [...r].reverse().join(""));
const withDots = (rows, dots) => {
  const g = rows.map(r => [...r]);
  dots.forEach(([x, y, c]) => (g[y][x] = c));
  return g.map(r => r.join(""));
};
const recolor = (rows, map) => rows.map(r => [...r].map(c => map[c] ?? c).join(""));

const CAT_TOP = [".kk.....", "kpok....", "kppokkkk", "koooosoo", "kooooooo"];
const CAT_LOW = ["kppoooon", "kooookok", "koooooko", "kooooooo", ".kkooooo", "..koooww", "..koowww", "..koowww", "..kowwkw", "..kkkkkk"];
const EYES = {
  open: ["kooweooo", "kooeeooo"],
  happy: ["kooeeooo", "koeooeoo"],
  sleep: ["koeooeoo", "kooeeooo"],
};
const cat = eyes => mirror([...CAT_TOP, ...EYES[eyes], ...CAT_LOW]);

// Мордочки: меняем только строки лба (бровки), глаз, носа/щёк и рта
const CAT_BODY = CAT_LOW.slice(3);
const face = ({ r3 = "koooosoo", r4 = "kooooooo", eyes = EYES.open, nose = "kppoooon", m1 = "kooookok", m2 = "koooooko" }) =>
  mirror([...CAT_TOP.slice(0, 3), r3, r4, ...eyes, nose, m1, m2, ...CAT_BODY]);
const FROWN_MOUTH = { m1: "kooooook", m2: "koooooko" }; // рот уголками вниз
const FLAT_MOUTH = { m1: "kooooooo", m2: "koooookk" };  // рот ровной линией

const HAT = [".......k", "......kh", ".....khh", ".....khy", "....khhh", "...khhhh", "..kyyyyy", "kkkhhhhh", "kkkkkkkk"];
const GLASSES = ["kookkooo", "kokwekkk", "kokeekoo", "kppkkoon"];

const HEART = [".kk.kk.", "knnknnk", "knwnnnk", "knnnnnk", ".knnnk.", "..knk..", "...k..."];

const SPIDERLING = mirror(["....e", "k.eee", ".eewe", ".eewe", "kepee", ".eeee", "k.k.e"]);

const SPRITES = {
  cat: cat("open"),
  catHappy: cat("happy"),
  catSleep: cat("sleep"),
  // хмурится всё сильнее (неверный пароль)
  frown1: face({ r4: "koooeeoo", ...FLAT_MOUTH }),
  frown2: face({ r3: "kooeosoo", r4: "koooeeoo", eyes: ["kooeeooo", "kooeeooo"], ...FROWN_MOUTH }),
  frown3: face({ r3: "koeeosoo", r4: "koooeeoo", eyes: ["kooeeooo", "kooeeooo"], nose: "knnoooon", ...FROWN_MOUTH }),
  // грустит всё сильнее (кнопка «нет»)
  sad1: face({ r3: "kooooeoo", r4: "kooeeooo", ...FLAT_MOUTH }),
  sad2: face({ r3: "kooooeoo", r4: "kooeeooo", ...FROWN_MOUTH }),
  sad3: face({ r3: "kooooeoo", r4: "kooeeooo", nose: "kpptooon", ...FROWN_MOUTH }),
  sad4: face({ r3: "kooooeoo", r4: "kooeeooo", nose: "kpptooon", m1: "kootoook", m2: "kootooko" }),
  spider: mirror([
    ".kk.....", "krRk....", "krrRkkkk", "krrrrrrR", "krkkkkrR", "kkwwwwkR", "krkwwwkR", "krrkkkrR",
    "kRrrrrrR", "krRrrrRR", "krrRRRRR", ".kkrrrrr", "..kbbrrr", "..kbbrkk", "..kbbrrk", "..krrkbb", "..kkkkkk",
  ]),
  // шляпа, очки и шарф — отсылка к Хогвартсу, шрамик-молния на лбу
  wizard: withDots(mirror([
    ...HAT, "koooosoo", ...GLASSES, "kooookok", "koooooko", "kooooooo", ".kryryry",
    "..koooww", "..koowww", "..koowww", "..kowwkw", "..kkkkkk",
  ]), [[10, 9, "R"], [9, 10, "R"]]),
  heart: HEART,
  goldHeart: recolor(HEART, { n: "y" }),
  flower: ["..kkk..", ".kmmmk.", "kmmymmk", "kmyyymk", "kmmymmk", ".kmmmk.", "...l...", ".lll...", "...l..."],
  jar: withDots(mirror([
    "..kkkkkk", "..kccccc", "..kccccc", "..kkkkkk", "...kjjjj", ".kkjjjjj", "kjJjjjjj", "kjJjjjjj",
    "kjJjjjjj", "kjjjjjjj", "kjjjjjjj", "kjjjjjjj", "kjjjjjjj", "kjjjjjjj", ".kjjjjjj", "..kkkkkk",
  ]), [
    [3, 9, "m"], [4, 9, "m"], [9, 9, "b"], [10, 9, "b"], [6, 10, "p"], [7, 10, "p"], [11, 10, "y"], [12, 10, "y"],
    [3, 11, "n"], [4, 11, "n"], [9, 11, "m"], [10, 11, "m"], [6, 12, "y"], [7, 12, "y"], [2, 12, "b"],
    [4, 13, "y"], [5, 13, "y"], [8, 13, "p"], [9, 13, "p"], [11, 13, "b"], [12, 13, "b"], [6, 14, "n"], [7, 14, "n"],
  ]),
  wand: ["......y.", ".....yyy", "......y.", ".....c..", "....c...", "...c....", "..c.....", ".c......"],
  star: ["..y..", "..y..", "yywyy", "..y..", "..y.."],
  paw: [".n.n.", "n...n", ".nnn.", "nnnnn", ".nnn."],
  pawPrint: [".u.u.", "u...u", ".uuu.", "uuuuu", ".uuu."],
  // маленький паучок с румяными щёчками
  spiderling: SPIDERLING,
  spiderBlink: recolor(SPIDERLING, { w: "e" }),
  // милый дементор в капюшончике
  dementor: mirror([
    "....kk", "...kdd", "..kddd", ".kddee", ".kdewe", ".kdpee", "kdddee", "kddddd",
    "kddDdd", "kddddd", "kdDddd", ".kdddd", ".kd.kd", "..k..k",
  ]),
  // котик-патронус: тот же котик, только светится
  patronus: recolor(cat("happy"), { k: "q", o: "P", s: "Q", w: "P", p: "Q", n: "Q", e: "q" }),
  snitch: mirror(["ww..kk", ".wwkyJ", "..wkyy", "....kk"]),
  candle: ["..y..", ".yyy.", ".yny.", "..y..", ".kkk.", ".kwk.", ".kwk.", ".kwk.", ".kwk.", ".kkk."],
  web: ["v...v...v", ".vvvvvvv.", ".vv.v.vv.", ".v.vvv.v.", "vvvv.vvvv", ".v.vvv.v.", ".vv.v.vv.", ".vvvvvvv.", "v...v...v"],
  firefly: [".y.", "ywy", ".y."],
  arm: [".kkkkk.", "kooowwk", "kooowwk", ".kkkkk."],
};

const _canvases = {}, _urls = {};
function spriteCanvas(name) {
  if (_canvases[name]) return _canvases[name];
  const rows = SPRITES[name];
  const c = document.createElement("canvas");
  c.width = rows[0].length;
  c.height = rows.length;
  const ctx = c.getContext("2d");
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (!PALETTE[ch]) return;
    ctx.fillStyle = PALETTE[ch];
    ctx.fillRect(x, y, 1, 1);
  }));
  return (_canvases[name] = c);
}
const spriteURL = name => _urls[name] ??= spriteCanvas(name).toDataURL();
const spriteSize = name => [SPRITES[name][0].length, SPRITES[name].length];
