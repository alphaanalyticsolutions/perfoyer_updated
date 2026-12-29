/* Small QR code maker (byte mode, error level Q, versions 1–10). Returns a square array of true/false. */
window.makeQR = function (text) {
  var bytes = Array.from(new TextEncoder().encode(text));
  var EC = [0, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24], NB = [0, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8];
  var TOT = [0, 26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
  var AL = [0, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
  var v = 1, cap;
  for (; v <= 10; v++) { cap = TOT[v] - EC[v] * NB[v]; if (bytes.length * 8 + 4 + (v < 10 ? 8 : 16) <= cap * 8) break; }
  if (v > 10) return null;

  // data bits
  var bits = [];
  function put(val, n) { for (var i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); }
  put(4, 4); put(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { put(b, 8); });
  put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
  var data = []; for (var i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(""), 2));
  for (var pad = 0xEC; data.length < cap; pad ^= 0xEC ^ 0x11) data.push(pad);

  // Reed–Solomon
  function mul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
  var n = EC[v], gen = new Array(n).fill(0); gen[n - 1] = 1;
  for (var r = 1, a = 0; a < n; a++) { for (var j = 0; j < n; j++) { gen[j] = mul(gen[j], r); if (j + 1 < n) gen[j] ^= gen[j + 1]; } r = mul(r, 2); }
  function ecc(d) { var res = new Array(n).fill(0); d.forEach(function (b) { var f = b ^ res.shift(); res.push(0); gen.forEach(function (g, i) { res[i] ^= mul(g, f); }); }); return res; }
  var blocks = [], short = NB[v] - TOT[v] % NB[v], len = Math.floor(TOT[v] / NB[v]), k = 0;
  for (i = 0; i < NB[v]; i++) { var d = data.slice(k, k + len - n + (i < short ? 0 : 1)); k += d.length; blocks.push({ d: d, e: ecc(d) }); }
  var out = [];
  for (i = 0; i <= len - n; i++) blocks.forEach(function (b) { if (i < b.d.length) out.push(b.d[i]); });
  for (i = 0; i < n; i++) blocks.forEach(function (b) { out.push(b.e[i]); });

  // matrix
  var S = v * 4 + 17, m = [], fn = [];
  for (i = 0; i < S; i++) { m.push(new Array(S).fill(false)); fn.push(new Array(S).fill(false)); }
  function set(x, y, on) { if (x >= 0 && y >= 0 && x < S && y < S) { m[y][x] = !!on; fn[y][x] = true; } }
  for (i = 0; i < S; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  [[3, 3], [S - 4, 3], [3, S - 4]].forEach(function (c) {
    for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var q = Math.max(Math.abs(dx), Math.abs(dy)); set(c[0] + dx, c[1] + dy, q !== 2 && q !== 4); }
  });
  AL[v].forEach(function (x, xi) { AL[v].forEach(function (y, yi) {
    var L = AL[v].length - 1; if ((xi === 0 && yi === 0) || (xi === 0 && yi === L) || (xi === L && yi === 0)) return;
    for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) set(x + dx, y + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }); });
  function format(mask) {
    var f = 3 << 3 | mask, rem = f; for (var i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    var b = (f << 10 | rem) ^ 0x5412, g = function (i) { return (b >>> i) & 1; };
    for (i = 0; i <= 5; i++) set(8, i, g(i));
    set(8, 7, g(6)); set(8, 8, g(7)); set(7, 8, g(8));
    for (i = 9; i < 15; i++) set(14 - i, 8, g(i));
    for (i = 0; i < 8; i++) set(S - 1 - i, 8, g(i));
    for (i = 8; i < 15; i++) set(8, S - 15 + i, g(i));
    set(8, S - 8, 1);
  }
  format(0);
  if (v >= 7) {
    var rem = v; for (i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25);
    var vb = v << 12 | rem;
    for (i = 0; i < 18; i++) { var on = (vb >>> i) & 1, p = S - 11 + i % 3, q = Math.floor(i / 3); set(p, q, on); set(q, p, on); }
  }
  k = 0;
  for (var right = S - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (var vert = 0; vert < S; vert++) for (j = 0; j < 2; j++) {
      var x = right - j, y = ((right + 1) & 2) === 0 ? S - 1 - vert : vert;
      if (!fn[y][x] && k < out.length * 8) { m[y][x] = !!((out[k >>> 3] >>> (7 - (k & 7))) & 1); k++; }
    }
  }
  var MK = [function (x, y) { return (x + y) % 2; }, function (x, y) { return y % 2; }, function (x) { return x % 3; }, function (x, y) { return (x + y) % 3; },
    function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2; }, function (x, y) { return x * y % 2 + x * y % 3; },
    function (x, y) { return (x * y % 2 + x * y % 3) % 2; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; }];
  function apply(mk) { for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) if (!fn[y][x] && MK[mk](x, y) === 0) m[y][x] = !m[y][x]; }
  function score() {
    var s = 0, dark = 0, x, y, dir;
    for (dir = 0; dir < 2; dir++) for (y = 0; y < S; y++) {
      var run = 0, prev = null, line = "";
      for (x = 0; x < S; x++) { var c = dir ? m[x][y] : m[y][x]; line += c ? 1 : 0; if (c === prev) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else { prev = c; run = 1; } }
      for (x = 0; x + 11 <= S; x++) { var w = line.substr(x, 11); if (w === "10111010000" || w === "00001011101") s += 40; }
    }
    for (y = 0; y < S; y++) for (x = 0; x < S; x++) { if (m[y][x]) dark++; if (x && y && m[y][x] === m[y - 1][x] && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x - 1]) s += 3; }
    return s + Math.floor(Math.abs(dark * 20 - S * S * 10) / (S * S)) * 10;
  }
  var best = 0, bs = Infinity;
  for (i = 0; i < 8; i++) { apply(i); format(i); var sc = score(); if (sc < bs) { bs = sc; best = i; } apply(i); }
  apply(best); format(best);
  return m;
};
