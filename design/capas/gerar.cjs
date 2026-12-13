// Matrizes vetoriais originais das capas. O gerador é sequencial para manter
// a mesma série de números nas cenas, inclusive nos grãos de papel.
const sharp = require("sharp");
const { readFileSync, writeFileSync } = require("node:fs");
const { join } = require("node:path");
const { createHash } = require("node:crypto");
const write = process.argv.includes("--write");
function output(file, bytes) {
  if (write) writeFileSync(file, bytes);
  else if (!readFileSync(file).equals(bytes)) throw new Error("Arquivo divergente: " + file);
  console.log(createHash("sha256").update(bytes).digest("hex"), file.split("/").pop());
}

let seed = 1972;
function random(n = 1) {
  seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
  return (seed / 4294967296) * n;
}
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const path = (d, f, s = "none", w = 1) =>
  '<path d="' + d + '" fill="' + f + '" stroke="' + s + '" stroke-width="' + w + '"/>';
const circ = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>';
const box = (x, y, w, h, c) =>
  '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '"/>';
function birds(x, y, c) {
  return rep(8, (i) => {
    let a = 4 + random(14);
    return path(
      "M" +
        (x + random(160)) +
        " " +
        (y + random(54)) +
        "q" +
        a * 0.7 +
        " 0 " +
        a +
        " " +
        a * 0.45 +
        "q4 -9 " +
        a +
        " -11",
      "none",
      c,
      2,
    );
  });
}
function waves(y, h, c) {
  return rep(570, () =>
    path(
      "M" + random(1500) + " " + (y + random(h)) + "l" + (8 + random(90)) + " " + (-1 + random(2)),
      "none",
      c,
      0.4 + random(2),
    ),
  );
}
function mountain(y, h, c, c2, phase) {
  const ridge = (x) =>
    y +
    h *
      (0.4 * Math.cos(x / 170 + phase) +
        0.34 * Math.cos(x / 97 + phase) +
        0.18 * Math.cos(x / 56 + phase) +
        0.09 * Math.cos(x / 29 + phase) +
        0.04 * Math.sin(x / 7));
  return (
    path("M0 520 " + rep(735, (i) => "L" + i * 2 + " " + (ridge(i * 2) + random(4))) + "V520Z", c) +
    rep(340, (i) => {
      let x = random(1480);
      return path("M" + x + " " + (ridge(x) + 3 + random(8)) + "l-38 " + (28 + random(22)), "none", c2, 1.1);
    })
  );
}
function tree(x, y, h, c, light) {
  let crown = y - h * 0.68,
    d = h * 0.32;
  return (
    path(
      "M" +
        x +
        " " +
        y +
        "l" +
        -h * 0.04 +
        " " +
        -h * 0.73 +
        "l" +
        h * 0.07 +
        " 0L" +
        (x + h * 0.023) +
        " " +
        y,
      c,
    ) +
    rep(75, () => {
      let a = random(6.28),
        rad = random(d);
      return circ(x + Math.sin(a) * rad * 1.2, crown + Math.cos(a) * rad, h * (0.04 + random(0.1)), c);
    }) +
    rep(135, () => {
      let dx = (random(2) - 1) * d;
      return circ(x + dx, crown - d * Math.sqrt(1 - (dx / d) ** 2) + random(d * 1.1), 1 + random(4), light);
    })
  );
}
function foliage(x, y, sc, dark, mid, light) {
  let leaves = rep(16, (i) => {
    let a = i * 11 - 78,
      l = 60 + random(195);
    return (
      '<g transform="rotate(' +
      a +
      ") scale(" +
      l / 180 +
      ')">' +
      path("M0 0Q-48 -108 -5 -180Q34 -128 0 0", i % 2 ? mid : dark) +
      path("M0 0Q-9 -130 -5 -180", "none", light, 1.5) +
      rep(13, (j) => path("M-4 " + (-12 - j * 10) + "l" + (j % 2 ? 13 : -14) + " -22", "none", light, 0.8)) +
      "</g>"
    );
  });
  return '<g transform="translate(' + x + " " + y + ") scale(" + sc + ')">' + leaves + "</g>";
}
function campus() {
  const ink = "#102974",
    blue = "#224cc4",
    ice = "#b6e0f8",
    white = "#fff9dd",
    gold = "#ffbc45";
  return (
    circ(1100, 138, 99, gold) +
    birds(735, 60, ink) +
    rep(4, (i) => path("M" + (780 + random(200)) + " " + (58 + i * 29) + "q49 -14 143 0h-143", white)) +
    mountain(242, 53, "#94c8e9", "#c1e4f4", 2) +
    mountain(286, 68, "#538bda", "#a2cee9", 4) +
    box(0, 314, 1480, 200, "#346ecd") +
    waves(320, 170, "#7bb2ed") +
    path("M680 317L1430 258V348L847 356Z", ink) +
    path("M810 202L1160 146 1310 190V315L810 310Z", white) +
    path("M1160 146L1310 190V312L1160 304Z", blue) +
    path("M810 214L1153 164V297L810 299Z", ink) +
    rep(42, (i) => path("M" + (811 + i * 8) + " " + (215 - i * 1.21) + "V296", "none", "#5778c5", 2)) +
    rep(9, (i) => {
      let x = 810 + i * 40,
        y = 208 - i * 5.7;
      return path("M" + x + " " + y + "h37q-25 18 -28 " + (300 - y) + "h-9Z", white);
    }) +
    rep(14, (i) => path("M" + (1166 + i * 10) + " " + (159 + i * 3) + "V308", "none", ink, 3)) +
    path("M791 299L1160 293 1328 313 1328 320 1160 306 791 307Z", white) +
    path("M686 337Q944 336 1130 269L1132 280Q965 359 699 348Z", white) +
    rep(12, () => tree(678 + random(194), 330, 45 + random(88), blue, ice)) +
    rep(10, () => tree(1170 + random(300), 340, 85 + random(149), ink, "#396bc6")) +
    tree(1329, 336, 282, blue, "#78aff1") +
    tree(1196, 340, 139, "#e89128", "#ffe779") +
    path("M1440 322Q1180 328 1060 377Q906 465 570 480H1440Z", ink) +
    rep(17, (i) => foliage(824 + i * 45, 492, 0.22 + i * 0.023, ink, "#1744a1", "#6a9aea")) +
    foliage(1420, 467, 1.3, ink, blue, "#87a8e8") +
    foliage(1303, 504, 0.93, ink, "#163b93", "#618bd3")
  );
}
function observatory() {
  const ink = "#023d52",
    cyan = "#80efe2",
    mid = "#0d7783",
    white = "#fffbdb";
  return (
    rep(490, () => circ(400 + random(1040), random(268), random(2), white)) +
    rep(7, (i) =>
      path(
        "M" + (818 + i * 77) + " " + (32 + random(95)) + "l2 10 10 2 -10 2 -2 10 -2 -10 -10 -2 10 -2Z",
        white,
      ),
    ) +
    circ(914, 102, 38, white) +
    circ(928, 90, 34, "#0e626e") +
    rep(3, (i) => path("M760 " + (208 + i * 11) + "Q938 39 1450 " + (88 + i * 16), "none", "#90e5db", 1.3)) +
    mountain(261, 82, "#6bbcb3", "#afe1c0", 5) +
    mountain(307, 100, "#24949a", "#67c1b7", 3.4) +
    path("M881 335L1264 260 1440 314V425H882Z", ink) +
    box(990, 219, 241, 95, white) +
    box(1138, 221, 98, 92, mid) +
    path("M981 226A130 130 0 0 1 1241 226Z", cyan) +
    path("M981 226A130 130 0 0 1 1241 226H1130Q1131 113 1091 100Q1016 106 981 226", ink) +
    path("M986 217Q1017 79 1110 101Q1044 109 1028 217Z", white) +
    path("M1149 222Q1158 125 1114 100Q1196 121 1216 222Z", mid) +
    path("M1005 171L921 127 938 98 1034 134Z", ink) +
    path("M918 131L938 93 952 100 931 139Z", white) +
    box(970, 217, 282, 11, ink) +
    box(981, 215, 253, 4, white) +
    rep(13, (i) => box(1000 + i * 18, 243, 11, 32, ink)) +
    mountain(347, 53, mid, "#3cacaa", 0.23) +
    mountain(414, 88, ink, "#2e7681", 3.5) +
    rep(74, (i) => {
      let x = 785 + random(710),
        h = 29 + random(70) + Math.max(0, x - 1210) * 0.72;
      return path("M" + x + " 494l" + -h * 0.2 + " 0 " + h * 0.2 + " " + -h + " " + h * 0.2 + " " + h, ink);
    }) +
    rep(21, (i) =>
      path(
        "M665 " +
          (455 + i * 3) +
          "Q810 " +
          (245 + i * 7) +
          " 1090 " +
          (372 + i * 4) +
          "T1500 " +
          (184 + i * 9),
        "none",
        "#5dc6c2",
        1.4,
      ),
    )
  );
}
function school() {
  const ink = "#432b7a",
    mid = "#7860b4",
    cream = "#fff0cf";
  return (
    circ(1132, 140, 83, cream) +
    birds(794, 65, ink) +
    mountain(248, 104, "#c394c6", "#e5bbce", 0.7) +
    mountain(310, 74, mid, "#cb9ac2", 5) +
    path("M895 312V212L1028 142 1150 212V325Z", cream) +
    path("M1028 142L1150 211V318H1321V227L1180 160Z", mid) +
    path("M862 213L1028 130 1189 208H1146L1028 151 880 224Z", ink) +
    rep(3, (i) => path("M" + (921 + 69 * i) + " 319v-60a22 22 0 0 1 44 0v60Z", ink)) +
    circ(1013, 196, 17, mid) +
    rep(11, (i) => tree(1135 + random(280), 337, 110 + random(155), ink, "#9872ab")) +
    mountain(373, 41, mid, "#b992c7", 2) +
    mountain(436, 65, ink, "#9469b0", 4) +
    rep(12, (i) => foliage(815 + i * 62, 491, 0.25 + i * 0.05, ink, mid, "#eaafce")) +
    tree(1420, 358, 337, ink, "#c276aa")
  );
}
async function render(name, sky, body) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 480" width="1440" height="480"><linearGradient id="s" x2="0" y2="1">' +
    sky.map((c, i) => '<stop offset="' + i / (sky.length - 1) + '" stop-color="' + c + '"/>').join("") +
    "</linearGradient>" +
    box(0, 0, 1440, 480, "url(#s)") +
    body +
    "</svg>";
  output(join(__dirname, "fontes", name + ".svg"), Buffer.from(svg));
  const pixels = await sharp(Buffer.from(svg)).removeAlpha().raw().toBuffer();
  for (let i = 0; i < pixels.length; i += 3) {
    let grain = (random() + random() - 1) * 32;
    for (let j = 0; j < 3; j++) pixels[i + j] = Math.min(255, Math.max(0, pixels[i + j] + grain));
  }
  for (const w of [576, 1152]) {
    const bytes = await sharp(pixels, { raw: { width: 1440, height: 480, channels: 3 } })
      .resize(w)
      .webp({ quality: w === 576 ? 83 : 76 })
      .toBuffer();
    output(join(__dirname, "../../apps/web/public/aberturas", name + "-" + w + ".webp"), bytes);
  }
}
(async () => {
  await render("enade", ["#7ec8fa", "#fff5ce", "#bce4fc"], campus());
  await render("poscomp", ["#082e51", "#0e626e", "#4dbdb5", "#fffabe", "#8dddc0"], observatory());
  await render("pnd", ["#a58bd2", "#fbbca4", "#ffcb92"], school());
})();
