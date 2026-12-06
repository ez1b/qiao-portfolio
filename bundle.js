(() => {
  var __toBinary = Uint8Array.fromBase64 || /* @__PURE__ */ (() => {
    var table = new Uint8Array(128);
    for (var i = 0; i < 64; i++) table[i < 26 ? i + 65 : i < 52 ? i + 71 : i < 62 ? i - 4 : i * 4 - 205] = i;
    return (base64) => {
      var n = base64.length, bytes = new Uint8Array((n - (base64[n - 1] == "=") - (base64[n - 2] == "=")) * 3 / 4 | 0);
      for (var i2 = 0, j = 0; i2 < n; ) {
        var c0 = table[base64.charCodeAt(i2++)], c1 = table[base64.charCodeAt(i2++)];
        var c2 = table[base64.charCodeAt(i2++)], c3 = table[base64.charCodeAt(i2++)];
        bytes[j++] = c0 << 2 | c1 >> 4;
        bytes[j++] = c1 << 4 | c2 >> 2;
        bytes[j++] = c2 << 6 | c3;
      }
      return bytes;
    };
  })();

  // src/config.js
  var W = 1920;
  var H = 1080;
  var FPS = 60;
  var BPM = 120;
  var BP = 60 / BPM;
  var BAR = BP * 4;
  var DUR = 20.5;
  var PAL = {
    ink: "#08070C",
    // 近黑（带紫调，取自参考片实测中位 8,7,12）
    paper: "#E6E4F2",
    // 前景浅色：黑底上的文字/线条
    bg: "#E6E4F2",
    // 浅底镜头的背景色（与 paper 解耦，可单独压暗）
    bgEnd: "#F8F7FD",
    // 结尾定版专用：最亮一档，因为它会定格成网站首屏并向下滚动
    accent: "#2625E4",
    // 电光蓝（取自参考片实测主簇 38,37,228）
    accentDeep: "#15134D",
    // 强调色的暗部：立体挤出层的最深色，不能比深底更暗否则层次消失
    ink2: "#15131F",
    // 近黑提亮一档，用于层次
    paper2: "#D0CDE0",
    // 浅色压暗一档（色板用）
    dim: "#6C6A80"
  };
  var SHOTS = [
    [0, 0.5, "boot", "ink"],
    [0.5, 2.5, "q", "ink"],
    [2.5, 4.5, "ia", "paper"],
    [4.5, 6.5, "assemble", "ink"],
    [6.5, 8.5, "drop", "ink"],
    [8.5, 10.5, "tunnel", "ink"],
    [10.5, 12.5, "grid", "paper"],
    [12.5, 14.5, "field", "ink"],
    [14.5, 16.5, "cuts", "mix"],
    [16.5, 18.5, "merge", "ink"],
    [18.5, 20.5, "lockup", "bgEnd"]
  ];
  var HITS = [0.5, 1.75, 2.5, 3.75, 4.5, 5, 5.75, 6.5];

  // src/util.js
  var clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  var lerp = (a, b, t) => a + (b - a) * t;
  var seg = (t, a, b) => clamp((t - a) / (b - a));
  var eout = (t) => 1 - Math.pow(1 - clamp(t), 3);
  var ein = (t) => Math.pow(clamp(t), 3);
  var eio = (t) => {
    t = clamp(t);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  var expo = (t) => {
    t = clamp(t);
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
  };
  var beatPulse = (t, bp, k = 7) => Math.exp(-((t % bp + bp) % bp) * k);
  var hit = (t, t0, k = 9, a = 1) => {
    const p = t - t0;
    return p >= 0 && p < 0.8 ? Math.exp(-p * k) * a : 0;
  };
  var rng = (seed) => {
    let s = seed >>> 0 || 1;
    return () => {
      s = Math.imul(s, 1664525) + 1013904223 >>> 0;
      return s / 4294967296;
    };
  };
  var hash = (x, y = 0, z = 0) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  var vnoise = (x, y, z = 0) => {
    const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
    const xf = x - xi, yf = y - yi, zf = z - zi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    return lerp(
      lerp(lerp(hash(xi, yi, zi), hash(xi + 1, yi, zi), u), lerp(hash(xi, yi + 1, zi), hash(xi + 1, yi + 1, zi), u), v),
      lerp(lerp(hash(xi, yi, zi + 1), hash(xi + 1, yi, zi + 1), u), lerp(hash(xi, yi + 1, zi + 1), hash(xi + 1, yi + 1, zi + 1), u), v),
      w
    );
  };
  var fbm = (x, y, z = 0, oct = 3) => {
    let a = 0.5, s = 0, f = 1;
    for (let i = 0; i < oct; i++) {
      s += a * vnoise(x * f, y * f, z * f);
      f *= 2;
      a *= 0.5;
    }
    return s;
  };
  var hex2rgb = (h) => {
    const n = parseInt(h.slice(1), 16);
    return [n >> 16 & 255, n >> 8 & 255, n & 255];
  };
  var mixHex = (h1, h2, t) => {
    const a = hex2rgb(h1), b = hex2rgb(h2);
    const c = a.map((v, i) => Math.round(lerp(v, b[i], clamp(t))));
    return `rgb(${c[0]},${c[1]},${c[2]})`;
  };
  var FONT = {
    display: '"Space Grotesk", sans-serif',
    mono: '"Space Mono", monospace'
  };
  var setFont = (ctx, size, weight = 400, fam = FONT.mono) => {
    ctx.font = `${weight} ${size}px ${fam}`;
  };
  var spaced = (ctx, str, x, y, sp = 0, align = "left") => {
    const chars = [...str];
    let w = 0;
    for (const c of chars) w += ctx.measureText(c).width + sp;
    w -= sp;
    let cx = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
    const old = ctx.textAlign;
    ctx.textAlign = "left";
    for (const c of chars) {
      ctx.fillText(c, cx, y);
      cx += ctx.measureText(c).width + sp;
    }
    ctx.textAlign = old;
    return w;
  };
  var spacedWidth = (ctx, str, sp = 0) => {
    let w = 0;
    for (const c of [...str]) w += ctx.measureText(c).width + sp;
    return w - sp;
  };
  var GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/#<>*+=";
  var scramble = (str, p, seed = 0, t = 0) => {
    if (p >= 1) return str;
    const out = [];
    const chars = [...str];
    const tick = Math.floor(t * 30);
    chars.forEach((c, i) => {
      if (c === " ") {
        out.push(c);
        return;
      }
      const th = (i + 1) / chars.length;
      if (p >= th) out.push(c);
      else if (p >= th - 0.28) out.push(GLYPHS[Math.floor(hash(i * 7.3 + seed, tick, 1.7) * GLYPHS.length)]);
      else out.push(" ");
    });
    return out.join("");
  };

  // src/wordmark.js
  var SW = 0.165;
  var R = 0.5 - SW / 2;
  var APEX = 0.16;
  var G1 = 0.3;
  var G2 = 0.26;
  var G3 = 0.3;
  var LETTERS = [
    { ch: "Q", x: 0, w: 1 },
    { ch: "I", x: 1 + G1, w: SW },
    { ch: "A", x: 1 + G1 + SW + G2, w: 1 },
    { ch: "O", x: 1 + G1 + SW + G2 + 1 + G3, w: 1 }
  ];
  var WM_W = 1 + G1 + SW + G2 + 1 + G3 + 1;
  var WM_H = 1;
  var arcLen = 2 * Math.PI * R;
  var LEG = Math.hypot(0.5, 1 - APEX);
  var EXT = 0.1922;
  var PRIMS = {
    Q: [
      { k: "arc", cx: 0.5, cy: 0.5, r: R, a0: -Math.PI / 2, a1: Math.PI * 1.5, len: arcLen, accent: false },
      { k: "line", x1: 0.6, y1: 0.6, x2: 1, y2: 1, len: Math.hypot(0.4, 0.4), accent: true }
    ],
    I: [{ k: "line", x1: SW / 2, y1: 0, x2: SW / 2, y2: 1, len: 1, accent: false }],
    A: [{ k: "chevron", x1: -0.119, y1: 1.2, x2: 0.5, y2: APEX, x3: 1.119, y3: 1.2, accent: false, clipBase: true }],
    O: [{ k: "arc", cx: 0.5, cy: 0.5, r: R, a0: -Math.PI / 2, a1: Math.PI * 1.5, len: arcLen, accent: false }]
  };
  var tracePrim = (ctx, pr, p) => {
    p = clamp(p);
    if (p <= 0) return;
    ctx.beginPath();
    if (pr.k === "arc") {
      ctx.arc(pr.cx, pr.cy, pr.r, pr.a0, pr.a0 + (pr.a1 - pr.a0) * p);
    } else if (pr.k === "line") {
      ctx.moveTo(pr.x1, pr.y1);
      ctx.lineTo(pr.x1 + (pr.x2 - pr.x1) * p, pr.y1 + (pr.y2 - pr.y1) * p);
    } else if (pr.k === "leg") {
      const t = pr.t0 + (pr.t1 - pr.t0) * p;
      ctx.moveTo(pr.x1, pr.y1);
      ctx.lineTo(pr.x1 + (pr.x2 - pr.x1) * t, pr.y1 + (pr.y2 - pr.y1) * t);
    } else if (pr.k === "chevron") {
      const p1 = clamp(p * 2), p2 = clamp(p * 2 - 1);
      const t1 = EXT + (1 - EXT) * p1;
      ctx.moveTo(pr.x1, pr.y1);
      ctx.lineTo(pr.x1 + (pr.x2 - pr.x1) * t1, pr.y1 + (pr.y2 - pr.y1) * t1);
      if (p2 > 0) {
        const t2 = p2;
        ctx.lineTo(pr.x2 + (pr.x3 - pr.x2) * t2, pr.y2 + (pr.y3 - pr.y2) * t2);
      }
    }
  };
  var primProgress = (pr, p) => pr.half === void 0 ? p : clamp(p * 2 - pr.half);
  var drawWordmark = (ctx, o) => {
    const { cx, cy, h, color, accent = color, mode = "solid" } = o;
    const p = o.p || [1, 1, 1, 1];
    const pTail = o.pTail === void 0 ? p[0] : o.pTail;
    const dx = o.dx || [0, 0, 0, 0];
    const dy = o.dy || [0, 0, 0, 0];
    const sc = o.sc || [1, 1, 1, 1];
    const lw = o.lw !== void 0 ? o.lw : mode === "solid" ? SW * h : Math.max(1.5, h * 0.012);
    const s = h;
    const x0 = o.focus !== void 0 ? cx - (LETTERS[o.focus].x + LETTERS[o.focus].w / 2) * s : cx - WM_W * s / 2;
    const y0 = cy - WM_H * s / 2;
    ctx.save();
    ctx.lineCap = "butt";
    ctx.lineJoin = "miter";
    ctx.miterLimit = 20;
    ctx.lineWidth = lw / s;
    if (o.alpha !== void 0) ctx.globalAlpha = o.alpha;
    LETTERS.forEach((L, i) => {
      const pr = PRIMS[L.ch];
      ctx.save();
      const lcx = x0 + (L.x + L.w / 2) * s;
      const lcy = y0 + 0.5 * s;
      ctx.translate(lcx + dx[i], lcy + dy[i]);
      ctx.scale(sc[i] * s, sc[i] * s);
      ctx.translate(-L.w / 2, -0.5);
      for (const q2 of pr) {
        const pp = q2.accent ? pTail : primProgress(q2, p[i]);
        if (pp <= 0) continue;
        if (q2.clipBase) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(-2, -2, 4, 3);
          ctx.clip();
        }
        if (o.halo) {
          ctx.strokeStyle = o.halo.color;
          ctx.lineWidth = (lw + o.halo.gap * 2) / s;
          tracePrim(ctx, q2, pp);
          ctx.stroke();
          ctx.lineWidth = lw / s;
        }
        ctx.strokeStyle = q2.accent ? accent : color;
        tracePrim(ctx, q2, pp);
        ctx.stroke();
        if (q2.clipBase) ctx.restore();
      }
      ctx.restore();
    });
    ctx.restore();
  };
  var letterBox = (i, cx, cy, h) => {
    const s = h;
    const x0 = cx - WM_W * s / 2;
    const y0 = cy - WM_H * s / 2;
    const L = LETTERS[i];
    return { x: x0 + L.x * s, y: y0, w: L.w * s, h: s };
  };
  var drawLetter = (ctx, i, cx, cy, h, color, accent, p = 1, pTail = 1, mode = "solid") => {
    const L = LETTERS[i];
    const pr = PRIMS[L.ch];
    const lw = mode === "solid" ? SW * h : Math.max(2, h * 0.012);
    ctx.save();
    ctx.lineCap = "butt";
    ctx.lineJoin = "miter";
    ctx.miterLimit = 20;
    ctx.lineWidth = lw / h;
    ctx.translate(cx - L.w * h / 2, cy - h / 2);
    ctx.scale(h, h);
    for (const q2 of pr) {
      const pp = q2.accent ? pTail : primProgress(q2, p);
      if (pp <= 0) continue;
      ctx.strokeStyle = q2.accent ? accent : color;
      if (q2.clipBase) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-2, -2, 4, 3);
        ctx.clip();
      }
      tracePrim(ctx, q2, pp);
      ctx.stroke();
      if (q2.clipBase) ctx.restore();
    }
    ctx.restore();
  };

  // src/gfx.js
  var drawOrbit = (ctx, o) => {
    const { cx, cy, R: R2, T } = o;
    const color = o.color || PAL.paper;
    const accent = o.accent || PAL.accent;
    const prog = o.prog === void 0 ? 1 : o.prog;
    const rings = o.rings || [1, 0.82, 0.64, 0.46, 0.3];
    const rot = o.rot || 0;
    const speed = o.speed === void 0 ? 1 : o.speed;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = (o.alpha === void 0 ? 1 : o.alpha) * prog;
    ctx.strokeStyle = color;
    ctx.lineWidth = o.lw || 1.5;
    rings.forEach((k, i) => {
      const rr = R2 * k;
      const p = clamp(prog * 1.6 - i * 0.12);
      if (p <= 0) return;
      ctx.globalAlpha = (o.alpha === void 0 ? 1 : o.alpha) * (i === 0 ? 0.9 : 0.35);
      ctx.beginPath();
      ctx.arc(0, 0, rr, -Math.PI / 2 + rot * 0.2 * (i % 2 ? 1 : -1), -Math.PI / 2 + rot * 0.2 * (i % 2 ? 1 : -1) + Math.PI * 2 * p);
      ctx.stroke();
    });
    const NT = o.ticks || 96;
    ctx.globalAlpha = (o.alpha === void 0 ? 1 : o.alpha) * 0.55;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    for (let i = 0; i < NT; i++) {
      if (i / NT > prog) break;
      const a = i / NT * Math.PI * 2 + rot * 0.15;
      const major = i % 8 === 0;
      const r0 = R2 * 1.035;
      const r1 = R2 * (major ? 1.11 : 1.06);
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
    }
    ctx.stroke();
    const arcs = o.arcs || [
      { k: 0.91, a: 0.55, sp: 0.9, w: 5, acc: true },
      { k: 0.73, a: 0.9, sp: -1.3, w: 2.5, acc: false },
      { k: 0.55, a: 0.4, sp: 1.8, w: 8, acc: false },
      { k: 0.38, a: 1.1, sp: -2.2, w: 2.5, acc: true }
    ];
    arcs.forEach((A, i) => {
      const p = clamp(prog * 1.8 - 0.25 - i * 0.08);
      if (p <= 0) return;
      const a0 = T * A.sp * speed + i * 1.7;
      ctx.globalAlpha = (o.alpha === void 0 ? 1 : o.alpha) * p;
      ctx.strokeStyle = A.acc ? accent : color;
      ctx.lineWidth = A.w * (o.lwScale || 1);
      ctx.lineCap = "butt";
      ctx.beginPath();
      ctx.arc(0, 0, R2 * A.k, a0, a0 + A.a * p);
      ctx.stroke();
    });
    const dots = o.dots || 3;
    for (let i = 0; i < dots; i++) {
      const k = [1, 0.82, 0.64][i % 3];
      const a = T * (0.7 + i * 0.5) * (i % 2 ? -1 : 1) * speed + i * 2.1;
      const x = Math.cos(a) * R2 * k, y = Math.sin(a) * R2 * k;
      ctx.globalAlpha = o.alpha === void 0 ? 1 : o.alpha;
      ctx.fillStyle = i % 2 ? accent : color;
      ctx.fillRect(x - 4, y - 4, 8, 8);
    }
    ctx.restore();
  };
  var drawRingText = (ctx, o) => {
    const { cx, cy, r, text, T } = o;
    const color = o.color || PAL.paper;
    const rot = o.rot || 0;
    const size = o.size || 40;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.fillStyle = color;
    ctx.globalAlpha = o.alpha === void 0 ? 1 : o.alpha;
    setFont(ctx, size, 700, FONT.display);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const chars = [...text];
    const n = chars.length;
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -r);
      ctx.fillText(chars[i], 0, 0);
      ctx.restore();
    }
    ctx.restore();
  };
  var drawGrid = (ctx, o) => {
    const { x, y, w, h, step, color, alpha = 0.3, prog = 1 } = o;
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1;
    ctx.globalAlpha = alpha;
    ctx.setLineDash(o.dash || [4, 6]);
    ctx.beginPath();
    const nx = Math.round(w / step), ny = Math.round(h / step);
    for (let i = 0; i <= nx; i++) {
      const p = clamp(prog * 1.4 - i / nx * 0.4);
      if (p <= 0) continue;
      const xx = x + i * step;
      ctx.moveTo(xx, y + h / 2 * (1 - p));
      ctx.lineTo(xx, y + h - h / 2 * (1 - p));
    }
    for (let j = 0; j <= ny; j++) {
      const p = clamp(prog * 1.4 - j / ny * 0.4);
      if (p <= 0) continue;
      const yy = y + j * step;
      ctx.moveTo(x + w / 2 * (1 - p), yy);
      ctx.lineTo(x + w - w / 2 * (1 - p), yy);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  };
  var drawBezier = (ctx, o) => {
    const { p0, p1, p2, p3, color, accent, prog = 1, alpha = 1, lw = 3 } = o;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = "butt";
    const hp = clamp(prog * 2.2);
    if (hp > 0) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.5;
      ctx.globalAlpha = alpha * 0.6;
      ctx.beginPath();
      ctx.moveTo(p0[0], p0[1]);
      ctx.lineTo(lerp(p0[0], p1[0], hp), lerp(p0[1], p1[1], hp));
      ctx.moveTo(p3[0], p3[1]);
      ctx.lineTo(lerp(p3[0], p2[0], hp), lerp(p3[1], p2[1], hp));
      ctx.stroke();
      ctx.globalAlpha = alpha * hp;
      ctx.fillStyle = o.bg || PAL.paper;
      ctx.lineWidth = 1.5;
      [[p1, p0], [p2, p3]].forEach(([c, a]) => {
        const x = lerp(a[0], c[0], hp), y = lerp(a[1], c[1], hp);
        ctx.beginPath();
        ctx.arc(x, y, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }
    const cp = clamp((prog - 0.15) / 0.85);
    if (cp > 0) {
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = accent;
      ctx.lineWidth = lw;
      ctx.beginPath();
      const N = 80;
      const m = Math.max(1, Math.round(N * cp));
      for (let i = 0; i <= m; i++) {
        const t = i / N;
        const mt = 1 - t;
        const x = mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0];
        const y = mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1];
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = accent;
      ctx.fillRect(p0[0] - 5, p0[1] - 5, 10, 10);
      if (cp >= 1) ctx.fillRect(p3[0] - 5, p3[1] - 5, 10, 10);
    }
    ctx.restore();
  };
  var drawDim = (ctx, o) => {
    const { x1, y1, x2, y2, label, color, alpha = 1, prog = 1, off = 0 } = o;
    const p = clamp(prog);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha * p;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.5;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const a = lerp(mx, x1, p), b = lerp(my, y1, p);
    const c = lerp(mx, x2, p), d = lerp(my, y2, p);
    ctx.beginPath();
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.stroke();
    const ang = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2;
    const tx = Math.cos(ang) * 7, ty = Math.sin(ang) * 7;
    ctx.beginPath();
    ctx.moveTo(a - tx, b - ty);
    ctx.lineTo(a + tx, b + ty);
    ctx.moveTo(c - tx, d - ty);
    ctx.lineTo(c + tx, d + ty);
    ctx.stroke();
    if (label) {
      setFont(ctx, 17, 400, FONT.mono);
      ctx.textAlign = "center";
      ctx.textBaseline = "bottom";
      const nx = Math.cos(ang) * (16 + off), ny = Math.sin(ang) * (16 + off);
      ctx.fillText(label, mx + nx, my + ny + 6);
    }
    ctx.restore();
  };
  var drawWidget = (ctx, o) => {
    const { x, y, w, h, kind, color, accent, prog = 1, alpha = 1, label } = o;
    const p = clamp(prog);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2;
    const rad = kind === "btn" ? 10 : kind === "card" ? 14 : 6;
    const per = 2 * (w + h);
    ctx.setLineDash([per * p, per]);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, rad);
    ctx.stroke();
    ctx.setLineDash([]);
    const tp = clamp((p - 0.35) / 0.65);
    if (tp > 0) {
      ctx.globalAlpha = alpha * tp;
      setFont(ctx, 20, 400, FONT.mono);
      ctx.textBaseline = "middle";
      if (kind === "btn") {
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, rad);
        ctx.fill();
        ctx.fillStyle = PAL.ink;
        ctx.textAlign = "center";
        spaced(ctx, label || "BUTTON", x + w / 2, y + h / 2 + 1, 3, "center");
      } else if (kind === "input") {
        ctx.fillStyle = color;
        ctx.textAlign = "left";
        ctx.fillText(label || "name@studio", x + 18, y + h / 2 + 1);
        const cw = ctx.measureText(label || "name@studio").width;
        if (Math.floor((o.T || 0) * 4) % 2 === 0) ctx.fillStyle = accent;
        ctx.fillRect(x + 22 + cw, y + h / 2 - 13, 3, 26);
      } else if (kind === "card") {
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(x + 16, y + 16, w - 32, h * 0.42, 6);
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.fillRect(x + 16, y + h * 0.42 + 32, (w - 32) * 0.62 * tp, 9);
        ctx.globalAlpha = alpha * tp * 0.45;
        ctx.fillRect(x + 16, y + h * 0.42 + 52, (w - 32) * 0.85 * tp, 7);
        ctx.fillRect(x + 16, y + h * 0.42 + 70, (w - 32) * 0.5 * tp, 7);
      } else if (kind === "toggle") {
        const tw = 86, th = 44, tx = x + (w - tw) / 2, ty = y + (h - th) / 2;
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(tx, ty, tw, th, th / 2);
        ctx.stroke();
        const k = eout(tp);
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(tx + th / 2 + (tw - th) * k, ty + th / 2, th / 2 - 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  };
  var drawField = (ctx, o) => {
    const { cx, cy, T } = o;
    const cols = o.cols || 44, rows = o.rows || 20;
    const color = o.color || PAL.paper;
    const accent = o.accent || PAL.accent;
    const amp = o.amp === void 0 ? 1 : o.amp;
    const prog = o.prog === void 0 ? 1 : o.prog;
    const alpha = o.alpha === void 0 ? 1 : o.alpha;
    const tilt = o.tilt === void 0 ? 0.62 : o.tilt;
    const fov = o.fov || 900;
    ctx.save();
    ctx.translate(cx, cy);
    const pts = [];
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const u = i / (cols - 1) - 0.5;
        const v = j / (rows - 1) - 0.5;
        const n = fbm(i * 0.16 + 3.1, j * 0.16 + 7.7, T * 0.55, 3);
        const n2 = fbm(i * 0.31 + 11.3, j * 0.31 + 2.9, T * 0.9, 2);
        const lift = (n - 0.5) * 2 * amp;
        const X = u * (o.w || 2200);
        const Z0 = v * (o.h || 1500);
        const Y = lift * 190;
        const cz = Z0 * Math.cos(tilt) - Y * Math.sin(tilt);
        const cyy = Z0 * Math.sin(tilt) + Y * Math.cos(tilt);
        const s = fov / (fov + cz + 620);
        const sx = X * s, sy = cyy * s;
        const e = n2;
        pts.push({ x: sx, y: sy, s, e, n, i, j });
      }
    }
    pts.sort((a, b) => a.s - b.s);
    if (o.links !== false) {
      ctx.lineWidth = 1;
      for (let k = 0; k < pts.length; k++) {
        const a = pts[k];
        if (a.e < 0.58) continue;
        for (let m = 1; m <= 3; m++) {
          const b = pts[(k + m * 7) % pts.length];
          if (Math.abs(a.x - b.x) > 140 || Math.abs(a.y - b.y) > 140) continue;
          const d = Math.hypot(a.x - b.x, a.y - b.y);
          if (d > 130) continue;
          ctx.globalAlpha = alpha * 0.34 * clamp((a.e - 0.58) * 5) * prog;
          ctx.strokeStyle = color;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    const dot = o.dot || 1;
    for (const pt of pts) {
      const p = clamp(prog * 1.5 - pt.j / rows * 0.5);
      if (p <= 0) continue;
      const hot = pt.e > 0.66;
      const r = (hot ? 5.2 : 2.6) * pt.s * (0.7 + pt.e * 0.9) * dot;
      ctx.globalAlpha = alpha * p * (hot ? 1 : 0.4 + pt.e * 0.55);
      ctx.fillStyle = hot ? accent : color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, Math.max(0.6, r), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  };
  var drawTextWall = (ctx, o) => {
    const { cx, cy, T, lines } = o;
    const size = o.size || 120;
    const ang = o.angle === void 0 ? -0.22 : o.angle;
    const lh = size * 1.08;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.textBaseline = "middle";
    setFont(ctx, size, 700, FONT.display);
    const total = lines.length * lh;
    lines.forEach((L, i) => {
      const tw = spacedWidth(ctx, L.text, 0) + size * 0.5;
      const sp = (L.speed === void 0 ? 1 : L.speed) * (o.speed === void 0 ? 1 : o.speed);
      const off = (T * 220 * sp * (L.dir || 1) % tw + tw) % tw;
      const y = -total / 2 + lh * (i + 0.5);
      for (let k = -2; k < 5; k++) {
        const x = -tw * 1.6 + off + k * tw;
        ctx.globalAlpha = (o.alpha === void 0 ? 1 : o.alpha) * (L.a === void 0 ? 1 : L.a);
        if (L.style === "outline") {
          ctx.strokeStyle = L.color || o.color || PAL.paper;
          ctx.lineWidth = 2;
          ctx.strokeText(L.text, x, y);
        } else if (L.style === "accent") {
          ctx.fillStyle = o.accent || PAL.accent;
          ctx.fillText(L.text, x, y);
        } else {
          ctx.fillStyle = L.color || o.color || PAL.paper;
          ctx.fillText(L.text, x, y);
        }
      }
    });
    ctx.restore();
  };
  var drawLeader = (ctx, o) => {
    const { x, y, tx, ty, label, sub, color, accent, alpha = 1, prog = 1, align = "left" } = o;
    const p = clamp(prog);
    if (p <= 0) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
    const p1 = clamp(p * 2.2);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(lerp(x, tx, p1), lerp(y, ty, p1));
    if (p1 >= 1) {
      const p2 = clamp((p - 0.45) / 0.55);
      const ex = align === "left" ? tx + 190 : tx - 190;
      ctx.lineTo(lerp(tx, ex, p2), ty);
    }
    ctx.stroke();
    const tp = clamp((p - 0.5) / 0.5);
    if (tp > 0 && label) {
      ctx.globalAlpha = alpha * tp;
      setFont(ctx, 19, 700, FONT.mono);
      ctx.textBaseline = "bottom";
      ctx.textAlign = align === "left" ? "left" : "right";
      const lx = align === "left" ? tx + 8 : tx - 8;
      ctx.fillStyle = accent || color;
      ctx.fillText(label, lx, ty - 8);
      if (sub) {
        setFont(ctx, 16, 400, FONT.mono);
        ctx.fillStyle = color;
        ctx.globalAlpha = alpha * tp * 0.65;
        ctx.textBaseline = "top";
        ctx.fillText(sub, lx, ty + 8);
      }
    }
    ctx.restore();
  };
  var drawBurst = (ctx, o) => {
    const { cx, cy, T, t0 } = o;
    const p = T - t0;
    if (p < 0 || p > 1.2) return;
    const color = o.color || PAL.accent;
    const n = o.n || 64;
    const k = expo(clamp(p / 0.5));
    const fade = 1 - clamp((p - 0.25) / 0.9);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.globalAlpha = (o.alpha === void 0 ? 1 : o.alpha) * fade;
    const r = rng(o.seed || 7);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2 + r() * 0.08;
      const r0 = (o.r0 || 120) + k * (o.spread || 520) * (0.55 + r() * 0.6);
      const r1 = r0 + (o.len || 260) * (0.3 + r() * 0.9) * (1 - k * 0.55);
      ctx.strokeStyle = r() > 0.62 ? color : o.color2 || PAL.paper;
      ctx.lineWidth = r() > 0.8 ? 4 : 1.5;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
      ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1);
      ctx.stroke();
    }
    ctx.restore();
  };
  var drawSpeed = (ctx, o) => {
    const { cx, cy, T } = o;
    const n = o.n || 46;
    const r = rng(o.seed || 23);
    ctx.save();
    ctx.translate(cx, cy);
    const dir = o.dir === void 0 ? 1 : o.dir;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const depth = 0.25 + r() * 0.75;
      const sp = 0.6 + r() * 1.4;
      const ph = (T * sp * (o.speed || 1) + r() * 10) % 1;
      const r0 = 90 + ph * ph * 1500 * depth;
      const len = (30 + 240 * ph) * depth;
      ctx.globalAlpha = (o.alpha === void 0 ? 0.5 : o.alpha) * clamp(ph * 3) * (1 - ph) * 1.6;
      ctx.strokeStyle = r() > 0.72 ? o.accent || PAL.accent : o.color || PAL.paper;
      ctx.lineWidth = 1 + depth * 2.2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r0 * dir, Math.sin(a) * r0 * dir);
      ctx.lineTo(Math.cos(a) * (r0 + len) * dir, Math.sin(a) * (r0 + len) * dir);
      ctx.stroke();
    }
    ctx.restore();
  };
  var drawDotGrid = (ctx, o) => {
    const { x, y, w, h, step, color, alpha = 0.2, prog = 1 } = o;
    ctx.save();
    ctx.fillStyle = color;
    for (let j = 0; j * step <= h; j++) {
      for (let i = 0; i * step <= w; i++) {
        const d = Math.hypot(i * step - w / 2, j * step - h / 2) / Math.hypot(w / 2, h / 2);
        const p = clamp(prog * 1.6 - d * 0.6);
        if (p <= 0) continue;
        ctx.globalAlpha = alpha * p;
        ctx.fillRect(x + i * step - 1, y + j * step - 1, 2, 2);
      }
    }
    ctx.restore();
  };

  // src/shots.js
  var CX = W / 2;
  var CY = H / 2;
  var cam = (ctx, s = 1, rot = 0, cx = CX, cy = CY) => {
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(s, s);
    ctx.translate(-cx, -cy);
  };
  var fillBg = (ctx, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, W, H);
  };
  var fillFull = (ctx, c, env) => {
    const v = env && env.view;
    if (!v) {
      fillBg(ctx, c);
      return;
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, v.cw, v.ch);
    ctx.restore();
  };
  var fitSize = (ctx, str, size, maxW, weight = 700, fam = FONT.display, sp = 0) => {
    setFont(ctx, size, weight, fam);
    let w = spacedWidth(ctx, str, sp);
    if (w > maxW) {
      size = Math.floor(size * maxW / w);
      setFont(ctx, size, weight, fam);
    }
    return size;
  };
  function boot(ctx, T, lt) {
    drawDotGrid(ctx, { x: 96, y: 96, w: W - 192, h: H - 192, step: 60, color: PAL.paper, alpha: 0.16, prog: seg(lt, 0, 0.42) });
    const p = expo(seg(lt, 0.02, 0.42));
    ctx.save();
    ctx.strokeStyle = PAL.paper;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.moveTo(CX - 560 * p, CY);
    ctx.lineTo(CX + 560 * p, CY);
    ctx.stroke();
    const cp = eout(seg(lt, 0.1, 0.45));
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(CX, CY - 46 * cp);
    ctx.lineTo(CX, CY + 46 * cp);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    setFont(ctx, 19, 400, FONT.mono);
    ctx.fillStyle = PAL.paper;
    ctx.globalAlpha = 0.75;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(scramble("INITIALISING VISUAL SYSTEM", seg(lt, 0.04, 0.5), 5, T), CX, CY - 26);
    ctx.globalAlpha = 0.5;
    ctx.textBaseline = "top";
    ctx.fillText(scramble("QIAO \u2014 PORTFOLIO 2026", seg(lt, 0.1, 0.5), 11, T), CX, CY + 26);
    ctx.restore();
  }
  function q(ctx, T, lt, dur) {
    const h = 560;
    const ring = expo(seg(lt, 0, 0.75));
    const tail = expo(seg(lt, 1.25, 1.5));
    const hold = seg(lt, 1.68, 1.95);
    const punch = hit(lt, 0, 9, 1) + hit(lt, 1.25, 10, 1);
    const s = 1 + punch * 0.045 - eio(hold) * 0.07;
    drawDotGrid(ctx, { x: 96, y: 96, w: W - 192, h: H - 192, step: 60, color: PAL.paper, alpha: 0.1, prog: 1 });
    ctx.save();
    cam(ctx, s * (1 + lt * 0.022));
    drawOrbit(ctx, {
      cx: CX,
      cy: CY,
      R: 430,
      T,
      color: PAL.paper,
      accent: PAL.accent,
      prog: seg(lt, 0.05, 1.1),
      alpha: 0.55 - hold * 0.25,
      rot: lt * 0.5,
      speed: 0.5 + punch * 2.5,
      rings: [1, 0.86, 0.72, 0.58],
      arcs: [
        { k: 1.06, a: 0.5, sp: 0.8, w: 4, acc: true },
        { k: 0.93, a: 1, sp: -1.1, w: 2, acc: false },
        { k: 0.79, a: 0.35, sp: 1.6, w: 6, acc: false }
      ]
    });
    const wire = eio(hold);
    drawWordmark(ctx, {
      cx: CX,
      cy: CY,
      h,
      focus: 0,
      p: [ring, 0, 0, 0],
      pTail: tail,
      color: PAL.paper,
      accent: PAL.accent,
      mode: wire > 0.5 ? "wire" : "solid",
      lw: lerp(SW * h, 3, wire)
    });
    ctx.restore();
    drawLeader(ctx, {
      x: CX + 250,
      y: CY - 250,
      tx: CX + 470,
      ty: CY - 380,
      label: "Q \u2014 01",
      sub: "ORIGIN / RING",
      color: PAL.paper,
      accent: PAL.accent,
      prog: seg(lt, 0.55, 1.15),
      alpha: 1 - hold * 0.6
    });
    ctx.save();
    ctx.globalAlpha = seg(lt, 0.3, 0.7) * (1 - hold * 0.5);
    setFont(ctx, 22, 700, FONT.mono);
    ctx.fillStyle = PAL.paper;
    ctx.textBaseline = "alphabetic";
    ctx.fillText("Q", 300, H - 250);
    setFont(ctx, 17, 400, FONT.mono);
    ctx.globalAlpha *= 0.65;
    ctx.fillText("RING + 45\xB0 TAIL", 300, H - 222);
    ctx.restore();
  }
  function ia(ctx, T, lt, dur) {
    const h = 430;
    const s = 1 + lt * 0.02;
    const iDrop = expo(seg(lt, 0, 0.3));
    const aDraw = expo(seg(lt, 1.25, 1.62));
    const gridP = seg(lt, 0.45, 1.3);
    const punch = hit(lt, 0, 10, 1) + hit(lt, 1.25, 10, 1);
    ctx.save();
    cam(ctx, s * (1 + punch * 0.02));
    drawGrid(ctx, { x: 150, y: 150, w: W - 300, h: H - 300, step: 86, color: PAL.ink, alpha: 0.22, prog: gridP });
    const gl = eout(seg(lt, 0.5, 1));
    ctx.save();
    ctx.strokeStyle = PAL.accent;
    ctx.lineWidth = 1.5;
    ctx.globalAlpha = 0.85;
    const y0 = CY - h / 2, y1 = CY + h / 2;
    ctx.beginPath();
    ctx.moveTo(lerp(CX, 250, gl), y0);
    ctx.lineTo(lerp(CX, W - 250, gl), y0);
    ctx.moveTo(lerp(CX, 250, gl), y1);
    ctx.lineTo(lerp(CX, W - 250, gl), y1);
    ctx.stroke();
    ctx.restore();
    ctx.save();
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = PAL.ink;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.3 * gl;
    const bx = letterBox(0, CX, CY, h), bo = letterBox(3, CX, CY, h);
    ctx.beginPath();
    ctx.arc(bx.x + bx.w / 2, CY, h * 0.5 - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bo.x + bo.w / 2, CY, h * 0.5 - 2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
    drawWordmark(ctx, {
      cx: CX,
      cy: CY,
      h,
      p: [0, 1, aDraw, 0],
      color: PAL.ink,
      accent: PAL.accent,
      dy: [0, lerp(-560, 0, iDrop), 0, 0]
    });
    const bi = letterBox(1, CX, CY, h);
    if (lt < 1.25 && Math.floor(lt * 8) % 2 === 0) {
      ctx.save();
      ctx.fillStyle = PAL.accent;
      ctx.fillRect(bi.x + bi.w + 22, CY - h * 0.32, 16, h * 0.64);
      ctx.restore();
    }
    const ba = letterBox(2, CX, CY, h);
    drawDim(ctx, {
      x1: ba.x + ba.w + 42,
      y1: y0,
      x2: ba.x + ba.w + 42,
      y2: y1,
      label: "H 1.00",
      color: PAL.ink,
      alpha: 0.8,
      prog: seg(lt, 1.4, 1.85),
      off: 30
    });
    drawDim(ctx, {
      x1: ba.x,
      y1: y1 + 42,
      x2: ba.x + ba.w,
      y2: y1 + 42,
      label: "W 1.00",
      color: PAL.ink,
      alpha: 0.8,
      prog: seg(lt, 1.5, 1.95),
      off: 6
    });
    ctx.restore();
    drawLeader(ctx, {
      x: bi.x + bi.w / 2,
      y: y0 - 6,
      tx: bi.x + bi.w / 2 + 120,
      ty: y0 - 110,
      label: "I \u2014 02",
      sub: "CARET / LINE",
      color: PAL.ink,
      accent: PAL.accent,
      prog: seg(lt, 0.3, 0.8),
      alpha: 1
    });
    drawLeader(ctx, {
      x: ba.x + ba.w / 2,
      y: y0 - 2,
      tx: ba.x + ba.w / 2 + 150,
      ty: y0 - 110,
      label: "A \u2014 03",
      sub: "APEX / 53\xB0",
      color: PAL.ink,
      accent: PAL.accent,
      prog: seg(lt, 1.35, 1.85),
      alpha: 1
    });
  }
  function assemble(ctx, T, lt, dur) {
    const h = 300;
    const cy = CY - 70;
    const fly = expo(seg(lt, 0, 0.42));
    const oDraw = expo(seg(lt, 0, 0.5));
    const punch = hit(lt, 0.5, 9, 1);
    const s = 1 + punch * 0.09;
    drawDotGrid(ctx, { x: 96, y: 96, w: W - 192, h: H - 192, step: 60, color: PAL.paper, alpha: 0.1, prog: 1 });
    ctx.save();
    cam(ctx, s * (1 + lt * 0.015));
    const bar = seg(lt, 0.5, 0.95);
    if (bar > 0 && bar < 1) {
      ctx.save();
      const bw = 1400 * expo(bar);
      ctx.fillStyle = PAL.accent;
      ctx.globalAlpha = 0.9 * (1 - bar);
      ctx.fillRect(CX - bw / 2, cy + h / 2 + 34, bw, 6);
      ctx.restore();
    }
    drawWordmark(ctx, {
      cx: CX,
      cy,
      h,
      p: [1, 1, 1, oDraw],
      color: PAL.paper,
      accent: PAL.accent,
      dx: [lerp(-520, 0, fly), lerp(0, 0, fly), lerp(520, 0, fly), lerp(900, 0, fly)],
      dy: [lerp(260, 0, fly), lerp(-420, 0, fly), lerp(300, 0, fly), 0],
      sc: [lerp(0.4, 1, fly), lerp(1.8, 1, fly), lerp(0.4, 1, fly), 1]
    });
    ctx.restore();
    const roles = ["PRODUCT DESIGNER", "UI DESIGNER", "AI"];
    const rp = seg(lt, 1.25, 1.75);
    if (rp > 0) {
      ctx.save();
      const y0 = cy + h / 2 + 96;
      const lh = 54;
      setFont(ctx, 34, 700, FONT.display);
      const bw = Math.max(...roles.map((r) => spacedWidth(ctx, r, 4))) + 34;
      const bx = CX - bw / 2;
      roles.forEach((r, i) => {
        const p = expo(seg(lt, 1.25 + i * 0.07, 1.25 + i * 0.07 + 0.32));
        if (p <= 0) return;
        ctx.globalAlpha = p;
        const y = y0 + i * lh + (1 - p) * 26;
        ctx.fillStyle = PAL.accent;
        ctx.fillRect(bx, y - 8, 14, 14);
        ctx.fillStyle = PAL.paper;
        ctx.textBaseline = "middle";
        spaced(ctx, r, bx + 34, y, 4);
      });
      ctx.restore();
    }
  }
  function drop(ctx, T, lt, dur, env) {
    const h = 300;
    const cy = CY - 60;
    const b = lt / BP;
    const beat = Math.floor(b);
    const pulse = beatPulse(lt, BP, 7);
    const pop = expo(seg(lt, 0, 0.42));
    const s = lerp(1.75, 1, pop) * (1 + pulse * 0.035) * (1 + lt * 0.03);
    drawBurst(ctx, { cx: CX, cy, T, t0: 0, color: PAL.accent, color2: PAL.paper, n: 72, r0: 150, spread: 700, len: 320, seed: 11 });
    drawSpeed(ctx, { cx: CX, cy, T, n: 54, color: PAL.paper, accent: PAL.accent, alpha: 0.55, speed: 1.2, seed: 31 });
    ctx.save();
    cam(ctx, s);
    drawOrbit(ctx, {
      cx: CX,
      cy,
      R: 520,
      T,
      color: PAL.paper,
      accent: PAL.accent,
      prog: 1,
      alpha: 0.5,
      rot: lt * 0.9,
      speed: 1 + pulse * 3,
      lwScale: 1.4,
      rings: [1, 0.84, 0.68, 0.52],
      ticks: 120
    });
    const n = 22, depth = 74;
    for (let i = n; i >= 1; i--) {
      const k = i / n;
      const c = mixHex(PAL.accent, PAL.accentDeep, Math.pow(k, 0.8));
      drawWordmark(ctx, { cx: CX + depth * 0.62 * k, cy: cy + depth * 0.5 * k, h, p: [1, 1, 1, 1], color: c, accent: c });
    }
    drawWordmark(ctx, { cx: CX, cy, h, p: [1, 1, 1, 1], color: PAL.paper, accent: PAL.accent });
    ctx.restore();
    const roles = ["PRODUCT DESIGNER", "UI DESIGNER", "AI"];
    ctx.save();
    const y = cy + h / 2 + 150;
    setFont(ctx, 26, 700, FONT.mono);
    ctx.textBaseline = "middle";
    const gap = 56;
    const ws = roles.map((r) => spacedWidth(ctx, r, 3));
    const total = ws.reduce((a, c) => a + c, 0) + gap * (roles.length - 1);
    let x = CX - total / 2;
    roles.forEach((r, i) => {
      const on = beat === i || beat >= 3;
      ctx.globalAlpha = on ? 1 : 0.32;
      ctx.fillStyle = on ? PAL.accent : PAL.paper;
      spaced(ctx, r, x, y, 3);
      x += ws[i] + gap;
    });
    ctx.restore();
  }
  function tunnel(ctx, T, lt, dur) {
    const b = lt / BP;
    const beat = Math.floor(b);
    const pulse = beatPulse(lt, BP, 6);
    const adv = lt * 1.25 + beat * 0.5 + expo(seg(lt % BP, 0, 0.16)) * 0.5;
    const N = 10;
    const cx = CX, cy = CY;
    const RINGS = ["PRODUCT DESIGNER \xB7 UI DESIGNER \xB7 AI \xB7 ", "QIAO \xB7 PORTFOLIO 2026 \xB7 ", "MOTION \xB7 INTERFACE \xB7 INTELLIGENCE \xB7 "];
    ctx.save();
    for (let i = N; i >= 0; i--) {
      const z = i - adv % 1;
      if (z < 0) continue;
      const r = 58 * Math.pow(1.52, z);
      if (r > 2600) continue;
      const a = clamp(z / 1.6) * clamp((N - z) / 2.2);
      if (a <= 0) continue;
      const idx = (i + Math.floor(adv)) % 3;
      ctx.globalAlpha = a * 0.85;
      ctx.strokeStyle = PAL.paper;
      ctx.lineWidth = Math.max(1.5, 3.2 * (r / 400));
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = PAL.accent;
      ctx.lineWidth = Math.max(2, 9 * (r / 400));
      const a0 = T * (idx % 2 ? -0.9 : 0.7) + i * 1.3;
      ctx.beginPath();
      ctx.arc(cx, cy, r * 1.045, a0, a0 + 0.55 + pulse * 0.25);
      ctx.stroke();
      ctx.strokeStyle = PAL.paper;
      ctx.lineWidth = Math.max(1, 2 * (r / 400));
      ctx.globalAlpha = a * 0.5;
      const nt = 48;
      ctx.beginPath();
      for (let k = 0; k < nt; k++) {
        const ang = k / nt * Math.PI * 2 - T * 0.25 * (idx % 2 ? 1 : -1);
        const r0 = r * 0.955, r1 = r * (k % 4 === 0 ? 0.915 : 0.94);
        ctx.moveTo(cx + Math.cos(ang) * r0, cy + Math.sin(ang) * r0);
        ctx.lineTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      }
      ctx.stroke();
      if (r > 290 && r < 1500) {
        drawRingText(ctx, {
          cx,
          cy,
          r: r * 0.86,
          text: RINGS[idx],
          T,
          rot: T * (idx % 2 ? 0.35 : -0.28) + i,
          size: Math.max(10, r * 0.115),
          color: idx === 1 ? PAL.accent : PAL.paper,
          alpha: a * 0.9
        });
      }
    }
    ctx.restore();
    const s = 1 + pulse * 0.06;
    ctx.save();
    cam(ctx, s);
    drawWordmark(ctx, { cx, cy, h: 150, p: [1, 1, 1, 1], color: PAL.paper, accent: PAL.accent });
    ctx.restore();
    drawSpeed(ctx, { cx, cy, T, n: 40, color: PAL.paper, accent: PAL.accent, alpha: 0.5, speed: 1.6, seed: 47 });
  }
  function grid(ctx, T, lt, dur) {
    const beat = Math.floor(lt / BP);
    const pulse = beatPulse(lt, BP, 8);
    const s = 1 + lt * 0.018;
    ctx.save();
    cam(ctx, s * (1 + pulse * 0.012));
    drawGrid(ctx, { x: 150, y: 150, w: W - 300, h: H - 300, step: 86, color: PAL.ink, alpha: 0.2, prog: seg(lt, 0, 0.5) });
    ctx.save();
    ctx.fillStyle = PAL.ink;
    ctx.strokeStyle = PAL.ink;
    ctx.globalAlpha = 0.55;
    setFont(ctx, 13, 400, FONT.mono);
    ctx.textBaseline = "top";
    for (let i = 0; i <= 40; i++) {
      const x = 150 + i * 40.5;
      const big = i % 5 === 0;
      ctx.fillRect(x, 150, 1, big ? 12 : 6);
      if (big) ctx.fillText(String(i * 40), x + 4, 150);
    }
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let j = 0; j <= 20; j++) {
      const y = 150 + j * 39;
      const big = j % 5 === 0;
      ctx.fillRect(150, y, big ? 12 : 6, 1);
      if (big) ctx.fillText(String(j * 40), 144, y);
    }
    ctx.restore();
    const P = (i) => expo(seg(lt, i * BP, i * BP + 0.34));
    const ink = PAL.ink, acc = PAL.accent;
    drawWidget(ctx, { x: 260, y: 236, w: 340, h: 96, kind: "btn", color: ink, accent: acc, prog: P(0), T, label: "GET IN TOUCH" });
    drawDim(ctx, { x1: 260, y1: 354, x2: 600, y2: 354, label: "340", color: ink, alpha: 0.7, prog: seg(lt, 0.3, 0.6), off: 4 });
    drawDim(ctx, { x1: 200, y1: 332, x2: 200, y2: 408, label: "24", color: acc, alpha: 0.9, prog: seg(lt, 0.55, 0.85), off: 26 });
    drawWidget(ctx, { x: 260, y: 408, w: 620, h: 96, kind: "input", color: ink, accent: acc, prog: P(1), T, label: "hello@qiao.design" });
    drawDim(ctx, { x1: 260, y1: 526, x2: 880, y2: 526, label: "620", color: ink, alpha: 0.7, prog: seg(lt, 0.8, 1.1), off: 4 });
    drawDim(ctx, { x1: 200, y1: 504, x2: 200, y2: 580, label: "24", color: acc, alpha: 0.9, prog: seg(lt, 1.05, 1.35), off: 26 });
    drawWidget(ctx, { x: 1e3, y: 214, w: 420, h: 560, kind: "card", color: ink, accent: acc, prog: P(2), T });
    drawDim(ctx, { x1: 1452, y1: 214, x2: 1452, y2: 774, label: "560", color: ink, alpha: 0.7, prog: seg(lt, 1.3, 1.6), off: 30 });
    drawWidget(ctx, { x: 260, y: 580, w: 340, h: 110, kind: "toggle", color: ink, accent: acc, prog: P(3), T });
    const sw = seg(lt, 1.5, 1.95);
    if (sw > 0) {
      const cols = [
        [PAL.ink, "INK " + PAL.ink.slice(1).toUpperCase()],
        [PAL.accent, "ACC " + PAL.accent.slice(1).toUpperCase()],
        [PAL.paper2, "PAP " + PAL.paper2.slice(1).toUpperCase()]
      ];
      cols.forEach(([c, lab], i) => {
        const p = expo(seg(lt, 1.5 + i * 0.07, 1.5 + i * 0.07 + 0.3));
        if (p <= 0) return;
        ctx.save();
        ctx.globalAlpha = p;
        const x = 260 + i * 210, y = 760;
        ctx.fillStyle = c;
        ctx.fillRect(x, y, 56 * p, 56);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, 56, 56);
        setFont(ctx, 15, 400, FONT.mono);
        ctx.fillStyle = ink;
        ctx.textBaseline = "middle";
        ctx.textAlign = "left";
        ctx.fillText(lab, x + 68, y + 28);
        ctx.restore();
      });
    }
    const bz = seg(lt, 0.15, 1.1);
    const wob = Math.sin(lt * 2.2) * 40;
    drawBezier(ctx, {
      p0: [1540, 840],
      p1: [1540 + wob, 440],
      p2: [1680 - wob, 920],
      p3: [1780, 330],
      color: ink,
      accent: acc,
      bg: PAL.bg,
      prog: bz,
      lw: 4
    });
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = seg(lt, 0.05, 0.4);
    setFont(ctx, 20, 700, FONT.mono);
    ctx.fillStyle = PAL.ink;
    ctx.textBaseline = "alphabetic";
    ctx.fillText("PRODUCT DESIGNER", 260, 196);
    ctx.fillStyle = PAL.accent;
    ctx.fillRect(260, 206, 60, 3);
    ctx.globalAlpha = seg(lt, 0.55, 0.9);
    ctx.fillStyle = PAL.ink;
    ctx.fillText("UI DESIGNER", 1e3, 196);
    ctx.fillStyle = PAL.accent;
    ctx.fillRect(1e3, 206, 60, 3);
    ctx.restore();
  }
  function field(ctx, T, lt, dur) {
    const beat = Math.floor(lt / BP);
    const pulse = beatPulse(lt, BP, 7);
    const s = 1 + lt * 0.02;
    drawTextWall(ctx, {
      cx: CX,
      cy: CY,
      T,
      angle: -0.2,
      size: 118,
      speed: 1 + pulse * 0.6,
      color: PAL.paper,
      accent: PAL.accent,
      alpha: 0.55,
      lines: [
        { text: "AI \xB7 MODEL \xB7 PROMPT \xB7 ", dir: 1, style: "outline" },
        { text: "GENERATE \xB7 AGENT \xB7 ", dir: -1, style: "fill", speed: 1.3 },
        { text: "DIFFUSION \xB7 AI \xB7 MODEL \xB7 ", dir: 1, style: "outline", speed: 0.8 }
      ]
    });
    ctx.save();
    cam(ctx, s);
    drawField(ctx, {
      cx: CX,
      cy: CY + 40,
      T,
      cols: 46,
      rows: 22,
      w: 2300,
      h: 1500,
      color: PAL.paper,
      accent: PAL.accent,
      amp: 0.9 + pulse * 0.9,
      prog: seg(lt, 0, 0.6),
      alpha: 1,
      tilt: 0.66,
      dot: 1.9
    });
    ctx.restore();
    drawLeader(ctx, {
      x: CX + 300,
      y: CY - 190,
      tx: CX + 520,
      ty: CY - 330,
      label: "AI \u2014 04",
      sub: "FIELD / LATENT",
      color: PAL.paper,
      accent: PAL.accent,
      prog: seg(lt, 0.3, 0.85),
      alpha: 1
    });
  }
  function cuts(ctx, T, lt, dur, env) {
    const SLOT = BP / 2;
    const i = Math.min(7, Math.floor(lt / SLOT));
    const st = lt - i * SLOT;
    const pop = expo(seg(st, 0, 0.14));
    const s = lerp(1.07, 1, pop);
    const CFG = [
      { bg: PAL.accent, fg: PAL.ink, kind: "letter", li: 0, tag: "Q" },
      { bg: PAL.ink, fg: PAL.paper, kind: "letter", li: 1, tag: "I" },
      { bg: PAL.bg, fg: PAL.ink, kind: "letter", li: 2, tag: "A" },
      { bg: PAL.ink, fg: PAL.accent, kind: "letter", li: 3, tag: "O" },
      { bg: PAL.ink, fg: PAL.paper, kind: "text", txt: "PRODUCT DESIGNER", tag: "01" },
      { bg: PAL.bg, fg: PAL.ink, kind: "text", txt: "UI DESIGNER", tag: "02" },
      { bg: PAL.accent, fg: PAL.ink, kind: "text", txt: "AI", tag: "03" },
      { bg: PAL.ink, fg: PAL.paper, kind: "wm", tag: "QIAO" }
    ];
    const c = CFG[i];
    fillFull(ctx, c.bg, env);
    ctx.save();
    cam(ctx, s);
    if (c.kind === "letter") {
      drawLetter(ctx, c.li, CX, CY, 720, c.fg, c.bg === PAL.ink ? PAL.accent : c.fg, 1, 1, "solid");
      drawOrbit(ctx, {
        cx: CX,
        cy: CY,
        R: 500,
        T,
        color: c.fg,
        accent: c.fg,
        prog: 1,
        alpha: 0.3,
        rot: st * 3 + i,
        speed: 2,
        rings: [1, 0.88],
        arcs: [{ k: 1.05, a: 0.6, sp: 1.4, w: 4, acc: false }]
      });
    } else if (c.kind === "text") {
      const base = c.txt.length <= 4 ? 470 : 190;
      const size = fitSize(ctx, c.txt, base, W - 260, 700, FONT.display, 6);
      ctx.fillStyle = c.fg;
      ctx.textBaseline = "middle";
      spaced(ctx, c.txt, CX, CY + 6, 6, "center");
    } else {
      drawWordmark(ctx, { cx: CX, cy: CY, h: 300, p: [1, 1, 1, 1], color: PAL.paper, accent: PAL.accent });
    }
    ctx.restore();
    ctx.save();
    ctx.globalAlpha = 0.75;
    setFont(ctx, 20, 700, FONT.mono);
    ctx.fillStyle = c.fg;
    ctx.textBaseline = "alphabetic";
    ctx.fillText(`${c.tag}`, 190, 190);
    ctx.textAlign = "right";
    ctx.fillText(`${String(i + 1).padStart(2, "0")} / 08`, W - 190, H - 180);
    ctx.restore();
  }
  function merge(ctx, T, lt, dur) {
    const beat = Math.floor(lt / BP);
    const pulse = beatPulse(lt, BP, 7);
    const conv = eio(seg(lt, 1.05, 1.95));
    const s = lerp(1.22, 1, expo(seg(lt, 0, 1.3))) * (1 + pulse * 0.02);
    const h = 300;
    const D = lerp(250, 0, conv);
    const RR = lerp(300, 285, conv);
    const cy = CY - 50;
    drawDotGrid(ctx, { x: 96, y: 96, w: W - 192, h: H - 192, step: 60, color: PAL.paper, alpha: 0.07, prog: 1 });
    const SYS = [
      { a: -150, name: "01 ORBIT", kind: "orbit" },
      { a: -30, name: "02 GRID", kind: "grid" },
      { a: 90, name: "03 FIELD", kind: "field" }
    ];
    ctx.save();
    cam(ctx, s);
    SYS.forEach((S, i) => {
      const ang = S.a * Math.PI / 180 + lt * 0.25 * (i % 2 ? 1 : -1) * (1 - conv);
      const x2 = CX + Math.cos(ang) * D, y = cy + Math.sin(ang) * D;
      const appear = expo(seg(lt, i * 0.1, i * 0.1 + 0.5));
      if (appear <= 0) return;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x2, y, RR * appear, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalAlpha = 0.9;
      if (S.kind === "orbit") {
        drawOrbit(ctx, {
          cx: x2,
          cy: y,
          R: RR * 0.94,
          T,
          color: PAL.paper,
          accent: PAL.accent,
          prog: appear,
          alpha: 0.55,
          rot: lt * 1.4,
          speed: 1.6 + pulse * 3,
          lwScale: 1.2,
          rings: [1, 0.8, 0.6, 0.4],
          ticks: 96
        });
      } else if (S.kind === "grid") {
        drawGrid(ctx, { x: x2 - RR, y: y - RR, w: RR * 2, h: RR * 2, step: 62, color: PAL.paper, alpha: 0.32, prog: appear });
        const wob = Math.sin(lt * 2.6) * 40;
        drawBezier(ctx, {
          p0: [x2 - RR * 0.7, y + RR * 0.5],
          p1: [x2 - RR * 0.7 + wob, y - RR * 0.6],
          p2: [x2 + RR * 0.7 - wob, y + RR * 0.6],
          p3: [x2 + RR * 0.7, y - RR * 0.5],
          color: PAL.paper,
          accent: PAL.accent,
          bg: PAL.ink,
          prog: appear,
          alpha: 0.8,
          lw: 3
        });
      } else {
        drawField(ctx, {
          cx: x2,
          cy: y,
          T,
          cols: 22,
          rows: 22,
          w: RR * 2.4,
          h: RR * 2.4,
          color: PAL.paper,
          accent: PAL.accent,
          amp: 0.9 + pulse * 0.7,
          prog: appear,
          alpha: 0.6,
          tilt: 0.66,
          dot: 1.5
        });
      }
      ctx.restore();
      ctx.save();
      ctx.globalAlpha = appear;
      ctx.strokeStyle = PAL.paper;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x2, y, RR * appear, 0, Math.PI * 2);
      ctx.stroke();
      const lx = x2 + Math.cos(ang) * (RR + 30), ly = y + Math.sin(ang) * (RR + 30);
      setFont(ctx, 21, 700, FONT.mono);
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      const num = S.name.slice(0, 2), nm = S.name.slice(3);
      const w1 = ctx.measureText(num).width, w2 = ctx.measureText(nm).width;
      const tot = w1 + 10 + w2;
      const ca = Math.cos(ang);
      const sx = ca > 0.3 ? lx : ca < -0.3 ? lx - tot : lx - tot / 2;
      ctx.fillStyle = PAL.accent;
      ctx.fillText(num, sx, ly);
      ctx.fillStyle = PAL.paper;
      ctx.fillText(nm, sx + w1 + 10, ly);
      ctx.restore();
    });
    const solid = eio(seg(lt, 1.1, 1.9));
    drawWordmark(ctx, {
      cx: CX,
      cy,
      h,
      p: [1, 1, 1, 1],
      color: PAL.paper,
      accent: PAL.accent,
      mode: solid > 0.5 ? "solid" : "wire",
      lw: lerp(4, SW * h, solid),
      halo: { color: PAL.ink, gap: lerp(16, 14, solid) }
    });
    ctx.restore();
    ctx.save();
    const ap = seg(lt, 0.2, 0.7);
    setFont(ctx, 24, 700, FONT.mono);
    ctx.textBaseline = "middle";
    const roles = ["PRODUCT DESIGNER", "UI DESIGNER", "AI"];
    const gap = 52;
    const ws = roles.map((r) => spacedWidth(ctx, r, 3));
    const total = ws.reduce((a, c) => a + c, 0) + gap * 2;
    let x = CX - total / 2;
    roles.forEach((r, i) => {
      const on = beat % 3 === i;
      ctx.globalAlpha = ap * (on ? 1 : 0.4);
      ctx.fillStyle = on ? PAL.accent : PAL.paper;
      spaced(ctx, r, x, CY + 410, 3);
      x += ws[i] + gap;
    });
    ctx.restore();
  }
  var LOCK_H = 300;
  var LOCK_CY = CY - 80;
  var NAV_SWITCH = 0.06;
  function lockup(ctx, T, lt, dur, env) {
    const sp = env && env.sp || 0;
    const nav = env && env.nav;
    const pop = expo(seg(lt, 0, 0.5));
    const s0 = lerp(1.05, 1, pop) * (1 - lt * 4e-3);
    const s = lerp(s0, 1, seg(sp, 0, 0.3));
    const k = eio(seg(sp, 0, 1));
    const h = nav ? lerp(LOCK_H, nav.h, k) : LOCK_H;
    const cx = nav ? lerp(CX, nav.cx, k) : CX;
    const cy = nav ? lerp(LOCK_CY, nav.cy, k) : LOCK_CY;
    const fade = 1 - seg(sp, 0, 0.34);
    ctx.save();
    cam(ctx, s);
    drawOrbit(ctx, {
      cx: CX,
      cy: LOCK_CY,
      R: 520,
      T,
      color: PAL.ink,
      accent: PAL.accent,
      prog: 1,
      alpha: 0.16 * (1 - seg(sp, 0, 0.55)),
      rot: lt * 0.4,
      speed: 0.5,
      rings: [1, 0.86, 0.72],
      ticks: 120,
      arcs: [{ k: 1.05, a: 0.5, sp: 0.6, w: 3, acc: true }, { k: 0.93, a: 0.9, sp: -0.5, w: 2, acc: false }]
    });
    if (sp <= NAV_SWITCH) {
      drawWordmark(ctx, { cx, cy, h, p: [1, 1, 1, 1], color: PAL.ink, accent: PAL.accent });
    }
    ctx.restore();
    if (fade <= 0) return;
    ctx.save();
    const drift = (1 - fade) * -40;
    const y = LOCK_CY + LOCK_H / 2 + 100 + drift;
    const rp = expo(seg(lt, 0.15, 0.6));
    ctx.globalAlpha = rp * fade;
    setFont(ctx, 28, 700, FONT.mono);
    ctx.textBaseline = "middle";
    const roles = ["PRODUCT DESIGNER", "UI DESIGNER", "AI"];
    const gap = 60;
    const ws = roles.map((r) => spacedWidth(ctx, r, 4));
    const total = ws.reduce((a, c) => a + c, 0) + gap * 2;
    let x = CX - total / 2;
    roles.forEach((r, i) => {
      ctx.fillStyle = PAL.ink;
      spaced(ctx, r, x, y + (1 - rp) * 18, 4);
      x += ws[i];
      if (i < 2) {
        ctx.fillStyle = PAL.accent;
        ctx.fillRect(x + gap / 2 - 5, y - 5 + (1 - rp) * 18, 10, 10);
      }
      x += gap;
    });
    const lp = expo(seg(lt, 0.35, 0.95));
    ctx.fillStyle = PAL.accent;
    ctx.fillRect(CX - 150 * lp, y + 44, 300 * lp, 3);
    const sp2 = seg(lt, 0.55, 1.1);
    ctx.globalAlpha = sp2 * 0.7 * fade;
    setFont(ctx, 19, 400, FONT.mono);
    ctx.fillStyle = PAL.ink;
    ctx.textAlign = "center";
    ctx.fillText(scramble("PORTFOLIO 2026 \u2014 AVAILABLE FOR WORK", sp2, 21, T), CX, y + 84);
    ctx.restore();
  }
  var FN = { boot, q, ia, assemble, drop, tunnel, grid, field, cuts, merge, lockup };
  var drawContent = (ctx, T, env) => {
    let idx = SHOTS.length - 1;
    for (let i = 0; i < SHOTS.length; i++) {
      if (T >= SHOTS[i][0] && T < SHOTS[i][1]) {
        idx = i;
        break;
      }
    }
    const [a, b, name, bg] = SHOTS[idx];
    const v = env && env.view || { S: 1, ox: 0, oy: 0, cw: W, ch: H };
    const c = bg === "mix" ? PAL.ink : bg === "paper" ? PAL.bg : PAL[bg];
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = c;
    ctx.fillRect(0, 0, v.cw, v.ch);
    ctx.setTransform(v.S, 0, 0, v.S, v.ox, v.oy);
    FN[name](ctx, T, T - a, b - a, env);
    ctx.restore();
    return { idx, name, bg };
  };
  var drawHeroScroll = (ctx, T, sp, env) => {
    const v = env.view;
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = PAL.bgEnd;
    ctx.fillRect(0, 0, v.cw, v.ch);
    ctx.setTransform(v.S, 0, 0, v.S, v.ox, v.oy);
    lockup(ctx, T, T - 18.5, 2, { ...env, sp });
    ctx.restore();
  };
  var drawNavWordmark = (ctx, sp, env) => {
    if (sp <= NAV_SWITCH) return;
    const v = env.view, nav = env.nav;
    const k = eio(seg(sp, 0, 1));
    ctx.save();
    ctx.setTransform(v.S, 0, 0, v.S, v.ox, v.oy);
    drawWordmark(ctx, {
      cx: lerp(CX, nav.cx, k),
      cy: lerp(LOCK_CY, nav.cy, k),
      h: lerp(LOCK_H, nav.h, k),
      p: [1, 1, 1, 1],
      color: PAL.ink,
      accent: PAL.accent
    });
    ctx.restore();
  };
  var bloomAt = (T) => {
    const dark = T >= 0 && T < 2.5 || T >= 4.5 && T < 10.5 || T >= 12.5 && T < 14.5 || T >= 16.5 && T < 18.5;
    return dark ? 0.42 : 0;
  };
  var hudInkAt = (T) => {
    if (T >= 14.5 && T < 16.5) {
      const i = Math.min(7, Math.floor((T - 14.5) / (BP / 2)));
      return [PAL.accent, PAL.paper, PAL.ink, PAL.paper, PAL.paper, PAL.ink, PAL.ink, PAL.paper][i];
    }
    const dark = T >= 0 && T < 2.5 || T >= 4.5 && T < 10.5 || T >= 12.5 && T < 14.5 || T >= 16.5 && T < 18.5;
    return dark ? PAL.paper : PAL.ink;
  };

  // src/hud.js
  var M0 = 46;
  var BL0 = 30;
  var PAD0 = M0 + 16;
  var tc = (T) => {
    const f = Math.floor(T * 60);
    const ff = f % 60, s = Math.floor(f / 60) % 60;
    return `00:00:${String(s).padStart(2, "0")}:${String(ff).padStart(2, "0")}`;
  };
  var drawHud = (ctx, o) => {
    const vw = o.vw || 1920, vh = o.vh || 1080;
    const k = o.hs || 1;
    const M = M0 * k, BL = BL0 * k;
    const T = o.T;
    const ink = o.ink || PAL.paper;
    const accent = o.accent || PAL.accent;
    const boot3 = o.boot === void 0 ? 1 : o.boot;
    const A = o.alpha === void 0 ? 1 : o.alpha;
    const sp = o.sp || 0;
    const rects = {};
    if (A <= 0 || boot3 <= 0) return rects;
    ctx.save();
    ctx.lineCap = "butt";
    const bp = eout(clamp(boot3 * 1.4));
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2 * k;
    ctx.globalAlpha = A * 0.9;
    const corners = [
      [M, M, 1, 1],
      [vw - M, M, -1, 1],
      [M, vh - M, 1, -1],
      [vw - M, vh - M, -1, -1]
    ];
    corners.forEach(([x, y, sx, sy]) => {
      const l = BL * bp;
      ctx.beginPath();
      ctx.moveTo(x + sx * l, y);
      ctx.lineTo(x, y);
      ctx.lineTo(x, y + sy * l);
      ctx.stroke();
    });
    const tp = clamp((boot3 - 0.25) / 0.75);
    const ta = A * 0.72 * tp;
    const pad = PAD0 * k;
    const brandA = 1 - seg(sp, 0, 0.16);
    const scr = seg(sp, 0.02, 0.3);
    const scrolled = sp > 0.02;
    ctx.textBaseline = "top";
    ctx.textAlign = "left";
    if (brandA > 0) {
      ctx.fillStyle = ink;
      ctx.globalAlpha = ta * brandA;
      setFont(ctx, 17 * k, 700, FONT.mono);
      spaced(ctx, scramble("QIAO / PORTFOLIO 2026", tp, 3, T), pad, pad, 2.2 * k);
      setFont(ctx, 15 * k, 400, FONT.mono);
      ctx.globalAlpha = ta * 0.6 * brandA;
      spaced(ctx, scramble("VISUAL SYSTEM \u2014 MOTION / UI / AI", tp, 9, T), pad, pad + 26 * k, 1.6 * k);
    }
    ctx.textAlign = "right";
    ctx.globalAlpha = ta;
    setFont(ctx, 17 * k, 700, FONT.mono);
    ctx.fillStyle = ink;
    ctx.fillText(
      scrolled ? scramble(`SCROLL ${String(Math.round((o.page || 0) * 100)).padStart(3, "0")}%`, scr, 5, T) : `TC ${tc(T)}`,
      vw - pad,
      pad
    );
    setFont(ctx, 15 * k, 400, FONT.mono);
    ctx.globalAlpha = ta * 0.6;
    ctx.fillText(o.live || "1920\xD71080 \xB7 60FPS", vw - pad, pad + 26 * k);
    const beat = o.beat !== void 0 ? o.beat : Math.floor(T / BP + 1e-6);
    const bar = Math.floor(beat / 4) + 1;
    const bt = beat % 4 + 1;
    ctx.textAlign = "left";
    ctx.textBaseline = "bottom";
    ctx.globalAlpha = ta;
    setFont(ctx, 17 * k, 700, FONT.mono);
    ctx.fillStyle = ink;
    ctx.fillText("120 BPM \u2014 4/4", pad, vh - pad - 24 * k);
    setFont(ctx, 15 * k, 400, FONT.mono);
    ctx.globalAlpha = ta * 0.6;
    ctx.fillText(
      scrolled ? scramble(`SCROLL ${String(Math.round(o.scrollPx || 0)).padStart(4, "0")}PX`, scr, 7, T) : `BAR ${String(bar).padStart(2, "0")}.${bt}`,
      pad,
      vh - pad
    );
    const bx = pad + 152 * k, by = vh - pad - 36 * k;
    for (let i = 0; i < 4; i++) {
      const on = beat % 4 === i;
      ctx.globalAlpha = ta * (on ? 1 : 0.25);
      ctx.fillStyle = on ? accent : ink;
      ctx.fillRect(bx + i * 13 * k, by, 9 * k, 12 * k);
    }
    if (o.controls !== false) {
      setFont(ctx, 15 * k, 700, FONT.mono);
      ctx.textBaseline = "bottom";
      const cyb = vh - pad;
      let cxp = pad + 236 * k;
      const sLabel = o.sound ? "SOUND ON" : o.blocked ? "TAP FOR SOUND" : "SOUND OFF";
      const sW = spacedWidth(ctx, sLabel, 1.6 * k);
      const blink = o.blocked && !o.sound ? 0.55 + 0.45 * Math.abs(Math.sin((T || 0) * 3.2)) : 1;
      ctx.globalAlpha = ta * (o.sound ? 1 : 0.8) * blink;
      ctx.fillStyle = o.sound || o.blocked ? accent : ink;
      spaced(ctx, sLabel, cxp, cyb, 1.6 * k);
      rects.sound = { x: cxp - 10 * k, y: cyb - 24 * k, w: sW + 20 * k, h: 30 * k };
      cxp += sW + 36 * k;
      if (o.replay) {
        const rW = spacedWidth(ctx, "REPLAY", 1.6 * k);
        ctx.globalAlpha = ta * 0.9;
        ctx.fillStyle = ink;
        spaced(ctx, "REPLAY", cxp, cyb, 1.6 * k);
        rects.replay = { x: cxp - 10 * k, y: cyb - 24 * k, w: rW + 20 * k, h: 30 * k };
      }
    }
    const spec = o.spec;
    const NB = spec ? spec.length : 0;
    const sw = 5 * k, sg = 3 * k, sh = 46 * k;
    const totalW = NB * (sw + sg) - sg;
    const sx0 = vw - pad - totalW;
    const sy0 = vh - pad - 26 * k;
    for (let i = 0; i < NB; i++) {
      const v = spec[i];
      const hgt = Math.max(2 * k, v * sh * tp);
      ctx.globalAlpha = ta * (0.55 + v * 0.45);
      ctx.fillStyle = v > 0.72 ? accent : ink;
      ctx.fillRect(sx0 + i * (sw + sg), sy0 + sh - hgt, sw, hgt);
    }
    ctx.textAlign = "right";
    ctx.textBaseline = "bottom";
    ctx.globalAlpha = ta;
    setFont(ctx, 17 * k, 700, FONT.mono);
    ctx.fillStyle = ink;
    ctx.fillText(
      scrolled ? scramble(`SECTION ${String(o.section || 0).padStart(2, "0")}`, scr, 11, T) : `SCENE ${String(o.scene || 1).padStart(2, "0")}`,
      vw - pad,
      vh - pad - 62 * k
    );
    setFont(ctx, 15 * k, 400, FONT.mono);
    ctx.globalAlpha = ta * 0.6;
    ctx.fillText(
      scrolled ? scramble(o.sectionName || "INDEX", scr, 13, T) : `${String(Math.round(T * 10) / 10).padStart(4, "0")}s / ${DUR}s`,
      vw - pad,
      vh - pad
    );
    ctx.globalAlpha = A * 0.3 * tp;
    ctx.fillStyle = ink;
    const nx = 60;
    const rx0 = pad + 210 * k, rx1 = vw - pad - 210 * k;
    for (let i = 0; i <= nx; i++) {
      const x = lerp(rx0, rx1, i / nx);
      const hgt = (i % 5 === 0 ? 8 : 4) * k;
      ctx.fillRect(x, M, Math.max(1, k), hgt);
      ctx.fillRect(x, vh - M - hgt, Math.max(1, k), hgt);
    }
    const prog = scrolled ? o.page || 0 : clamp(T / DUR);
    const px = lerp(rx0, rx1, prog);
    ctx.globalAlpha = A * 0.95 * tp;
    ctx.fillStyle = accent;
    ctx.fillRect(px - k, M - 5 * k, 2 * k, 18 * k);
    ctx.restore();
    return rects;
  };

  // src/timeline.js
  var CUTS = [2.5, 4.5, 8.5, 10.5, 12.5, 16.5, 18.5];
  var postAt = (T) => {
    const p = {
      ca: 1.1,
      zoom: 0,
      flash: 0,
      flashCol: [1, 1, 1],
      grain: 0.05,
      vig: 0.18,
      slice: 0,
      squash: 0,
      invert: 0
    };
    for (const h of HITS) {
      const e = hit(T, h, 9, 1);
      p.ca += e * 6.5;
      p.zoom += e * 0.5;
    }
    if (T >= 4.5 && T < 18.5) {
      const k = T >= 6.5 ? 1 : 0.45;
      const e = beatPulse(T - 6.5 + 100, BP, 8) * (T >= 6.5 ? 1 : 0);
      p.ca += e * 2.4 * k;
      p.zoom += e * 0.12 * k;
    }
    p.flash = Math.max(
      hit(T, 0.5, 15, 0.5),
      hit(T, 2.5, 14, 0.95),
      hit(T, 4.5, 14, 0.75),
      hit(T, 6.5, 10, 1),
      hit(T, 10.5, 14, 0.85),
      hit(T, 12.5, 14, 0.7),
      hit(T, 18.5, 13, 0.95)
    );
    if (T >= 14.5 && T < 16.5) {
      const st = (T - 14.5) % (BP / 2);
      p.flash = Math.max(p.flash, Math.exp(-st * 30) * 0.28);
      p.ca += Math.exp(-st * 22) * 3.2;
    }
    if (T >= 18.5) {
      const k = seg(T, 18.5, 19.6);
      p.grain = 0.05 - 0.03 * k;
      p.vig = 0.18 - 0.13 * k;
    }
    for (const c of CUTS) {
      if (T >= c - 0.11 && T < c) p.slice = Math.max(p.slice, ein(seg(T, c - 0.11, c - 0.02)));
      else if (T >= c && T < c + 0.08) p.slice = Math.max(p.slice, 1 - seg(T, c, c + 0.08));
    }
    if (T >= 6 && T < 6.5) p.squash = ein(seg(T, 6.02, 6.5));
    else if (T >= 6.5 && T < 6.62) p.squash = 1 - seg(T, 6.5, 6.62);
    return p;
  };
  var sceneAt = (T) => {
    for (let i = 0; i < SHOTS.length; i++) if (T >= SHOTS[i][0] && T < SHOTS[i][1]) return i + 1;
    return SHOTS.length;
  };

  // src/post.js
  var POST_FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform vec2  uRes;
uniform float uTime;
uniform float uCA;      // \u8272\u5DEE\u50CF\u7D20
uniform float uZoom;    // \u5F84\u5411\u6A21\u7CCA\u5F3A\u5EA6
uniform float uFlash;   // \u95EA\u767D 0..1
uniform vec3  uFlashCol;
uniform float uGrain;
uniform float uVig;
uniform float uSlice;   // \u6545\u969C\u5207\u7247 0..1
uniform float uSquash;  // \u538B\u6210\u7EC6\u7EBF 0..1
uniform float uInvert;  // \u53CD\u76F8 0..1
varying vec2 vUv;

float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }
float h21(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }

void main(){
  vec2 uv = vUv;

  // \u538B\u6210\u7EC6\u7EBF\uFF1A\u753B\u9762\u7EB5\u5411\u538B\u7F29\u5230\u4E2D\u5FC3\u4E00\u6761\u7EBF
  if (uSquash > 0.0) {
    float k = 1.0 - uSquash * 0.992;
    float yy = (uv.y - 0.5) / max(k, 1e-4) + 0.5;
    if (yy < 0.0 || yy > 1.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    uv.y = yy;
  }

  // \u6545\u969C\u5207\u7247\uFF1A\u6309\u884C\u5E26\u6574\u4F53\u5E73\u79FB
  if (uSlice > 0.0) {
    float band = floor(uv.y * 26.0);
    float r = h11(band * 7.31 + floor(uTime * 30.0) * 3.17);
    float amt = step(1.0 - uSlice * 0.75, r);
    float sh = (h11(band * 3.7 + floor(uTime * 30.0) * 1.3) - 0.5) * 0.34 * uSlice;
    uv.x += amt * sh;
  }

  vec2 c = uv - 0.5;
  float d = length(c);

  // \u5F84\u5411\u7F29\u653E\u6A21\u7CCA + \u8272\u5DEE
  vec3 col = vec3(0.0);
  const int N = 12;
  float ca = uCA / uRes.x;
  for (int i = 0; i < N; i++) {
    float t = float(i) / float(N - 1);
    float s = 1.0 - uZoom * t * 0.16;
    vec2 p = c * s + 0.5;
    float o = ca * (0.35 + d * 2.2);
    col.r += texture2D(uTex, p + vec2(o, 0.0)).r;
    col.g += texture2D(uTex, p).g;
    col.b += texture2D(uTex, p - vec2(o, 0.0)).b;
  }
  col /= float(N);

  // \u53CD\u76F8
  col = mix(col, 1.0 - col, uInvert);

  // \u95EA\u767D
  col = mix(col, uFlashCol, clamp(uFlash, 0.0, 1.0));

  // \u6697\u89D2
  float v = smoothstep(0.95, 0.25, d * 1.25);
  col *= mix(1.0, v, uVig);

  // \u9897\u7C92
  float g = h21(gl_FragCoord.xy + fract(uTime * 7.13) * 913.0) - 0.5;
  col += g * uGrain;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;
  var POST_VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; vUv.y = 1.0 - vUv.y; gl_Position = vec4(aPos, 0.0, 1.0); }`;

  // node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-400-normal.woff
  var space_grotesk_latin_400_normal_default = __toBinary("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");

  // node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff
  var space_grotesk_latin_500_normal_default = __toBinary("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");

  // node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff
  var space_grotesk_latin_700_normal_default = __toBinary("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");

  // node_modules/@fontsource/space-mono/files/space-mono-latin-400-normal.woff
  var space_mono_latin_400_normal_default = __toBinary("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");

  // node_modules/@fontsource/space-mono/files/space-mono-latin-700-normal.woff
  var space_mono_latin_700_normal_default = __toBinary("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");

  // audio/spec.json
  var spec_default = { fps: 60, bands: 28, spec: [[0.52, 0, 0.5, 0.5, 0.53, 0.55, 0.56, 0.4, 0.7, 0.92, 0.79, 0.72, 0.67, 0.62, 0.43, 0.6, 0.63, 0.54, 0.61, 0.69, 0.66, 0.83, 0.75, 0.57, 0.75, 0.77, 0.55, 0.66], [0.45, 0, 0.49, 0.4, 0.26, 0.42, 0.6, 0.55, 0.56, 0.94, 0.85, 0.67, 0.76, 0.47, 0.39, 0.54, 0.68, 0.75, 0.69, 0.83, 0.81, 0.95, 0.82, 0.76, 0.99, 0.91, 0.63, 0.78], [0.47, 0, 0.53, 0.47, 0.37, 0.34, 0.52, 0.56, 0.4, 0.87, 0.74, 0.47, 0.74, 0.47, 0.36, 0.47, 0.61, 0.74, 0.72, 0.87, 0.79, 0.98, 0.8, 0.72, 0.92, 0.8, 0.55, 0.62], [0.47, 0, 0.46, 0.23, 0.42, 0.4, 0.39, 0.55, 0.31, 0.82, 0.52, 0.28, 0.71, 0.41, 0.26, 0.43, 0.48, 0.58, 0.67, 0.7, 0.73, 0.78, 0.59, 0.48, 0.53, 0.49, 0.25, 0.26], [0.31, 0, 0.24, 0.27, 0.35, 0.29, 0.39, 0.34, 0.1, 0.78, 0.36, 0.23, 0.65, 0.27, 0.21, 0.3, 0.59, 0.5, 0.37, 0.49, 0.48, 0.51, 0.33, 0.24, 0.25, 0.27, 0.11, 0.12], [0.15, 0, 0.06, 0.14, 0.17, 0.1, 0.25, 0.15, 0.17, 0.69, 0.27, 0.21, 0.54, 0.27, 0.18, 0.17, 0.51, 0.26, 0.2, 0.59, 0.32, 0.36, 0.13, 0.13, 0.13, 0.15, 0.06, 0.1], [0.09, 0, 0.02, 0.04, 0.05, 0.17, 0.3, 0.12, 0.14, 0.61, 0.21, 0.21, 0.37, 0.22, 0.14, 0.22, 0.37, 0.24, 0.16, 0.44, 0.28, 0.24, 0.09, 0.08, 0.09, 0.14, 0.05, 0.09], [0.05, 0, 0.01, 0.03, 0.04, 0.16, 0.25, 0.11, 0.09, 0.57, 0.21, 0.17, 0.38, 0.21, 0.08, 0.15, 0.37, 0.26, 0.13, 0.44, 0.21, 0.23, 0.09, 0.08, 0.08, 0.13, 0.06, 0.07], [0.01, 0, 0.01, 0.01, 0.02, 0.08, 0.2, 0.12, 0.14, 0.49, 0.13, 0.13, 0.37, 0.16, 0.08, 0.09, 0.29, 0.2, 0.12, 0.31, 0.23, 0.15, 0.09, 0.07, 0.08, 0.12, 0.04, 0.06], [0, 0, 0, 0.01, 0.01, 0.04, 0.08, 0.05, 0.1, 0.47, 0.13, 0.12, 0.32, 0.12, 0.05, 0.09, 0.23, 0.1, 0.09, 0.33, 0.14, 0.17, 0.08, 0.06, 0.05, 0.11, 0.04, 0.05], [0, 0, 0, 0, 0.01, 0.02, 0.03, 0.07, 0.06, 0.44, 0.15, 0.09, 0.25, 0.13, 0.03, 0.09, 0.26, 0.12, 0.08, 0.34, 0.13, 0.09, 0.07, 0.07, 0.04, 0.08, 0.03, 0.04], [0, 0, 0, 0, 0, 0.02, 0.04, 0.04, 0.04, 0.38, 0.12, 0.07, 0.16, 0.08, 0.03, 0.06, 0.21, 0.1, 0.05, 0.25, 0.17, 0.1, 0.07, 0.05, 0.06, 0.06, 0.02, 0.03], [0, 0, 0, 0, 0.01, 0, 0.03, 0.03, 0.03, 0.33, 0.14, 0.07, 0.27, 0.12, 0.04, 0.05, 0.21, 0.07, 0.03, 0.23, 0.15, 0.11, 0.04, 0.05, 0.04, 0.05, 0.02, 0.03], [0, 0, 0, 0, 0, 0.01, 0.04, 0.03, 0.06, 0.37, 0.09, 0.07, 0.32, 0.15, 0.04, 0.05, 0.22, 0.12, 0.06, 0.25, 0.16, 0.1, 0.04, 0.03, 0.03, 0.05, 0.02, 0.03], [0, 0, 0, 0, 0, 0.01, 0.02, 0.04, 0.09, 0.43, 0.12, 0.04, 0.32, 0.19, 0.02, 0.03, 0.19, 0.08, 0.06, 0.14, 0.12, 0.09, 0.03, 0.03, 0.03, 0.04, 0.01, 0.02], [0.14, 0, 0.13, 0.12, 0.11, 0.08, 0.04, 0.06, 0.1, 0.42, 0.15, 0.05, 0.31, 0.17, 0.04, 0.06, 0.19, 0.12, 0.14, 0.21, 0.14, 0.1, 0.08, 0.04, 0.09, 0.14, 0.05, 0.06], [0.15, 0, 0.11, 0.17, 0.17, 0.16, 0.26, 0.3, 0.56, 0.63, 0.32, 0.18, 0.42, 0.28, 0.36, 0.63, 0.43, 0.41, 0.59, 0.71, 0.43, 0.29, 0.39, 0.17, 0.33, 0.45, 0.19, 0.26], [0.11, 0, 0.07, 0.04, 0.12, 0.33, 0.36, 0.48, 0.8, 0.81, 0.51, 0.56, 0.66, 0.45, 0.49, 0.73, 0.37, 0.44, 0.61, 0.68, 0.53, 0.43, 0.34, 0.3, 0.28, 0.27, 0.12, 0.21], [0.03, 0, 0.03, 0.06, 0.22, 0.41, 0.37, 0.44, 0.75, 0.83, 0.55, 0.63, 0.72, 0.38, 0.42, 0.65, 0.46, 0.5, 0.65, 0.55, 0.69, 0.55, 0.41, 0.42, 0.29, 0.26, 0.12, 0.18], [0.02, 0, 0, 0.09, 0.22, 0.44, 0.45, 0.32, 0.79, 0.87, 0.53, 0.62, 0.81, 0.32, 0.55, 0.81, 0.43, 0.48, 0.65, 0.6, 0.59, 0.53, 0.31, 0.41, 0.29, 0.26, 0.13, 0.19], [0.01, 0, 0.01, 0.05, 0.22, 0.43, 0.41, 0.33, 0.72, 0.83, 0.59, 0.55, 0.76, 0.45, 0.42, 0.9, 0.31, 0.56, 0.67, 0.59, 0.51, 0.41, 0.33, 0.33, 0.28, 0.21, 0.12, 0.17], [0.01, 0, 0.01, 0.08, 0.15, 0.41, 0.39, 0.29, 0.71, 0.77, 0.46, 0.51, 0.76, 0.49, 0.46, 0.8, 0.36, 0.56, 0.59, 0.51, 0.47, 0.45, 0.32, 0.28, 0.25, 0.22, 0.11, 0.16], [0.01, 0, 0.01, 0.01, 0.21, 0.41, 0.36, 0.25, 0.52, 0.68, 0.33, 0.37, 0.71, 0.54, 0.37, 0.63, 0.34, 0.5, 0.68, 0.46, 0.54, 0.43, 0.33, 0.27, 0.25, 0.22, 0.11, 0.17], [0, 0, 0.02, 0.08, 0.16, 0.4, 0.39, 0.21, 0.47, 0.61, 0.31, 0.37, 0.77, 0.5, 0.28, 0.61, 0.2, 0.47, 0.7, 0.41, 0.5, 0.33, 0.25, 0.25, 0.26, 0.21, 0.12, 0.15], [0.01, 0, 0, 0.06, 0.19, 0.4, 0.33, 0.29, 0.47, 0.57, 0.37, 0.34, 0.8, 0.48, 0.25, 0.59, 0.21, 0.37, 0.55, 0.34, 0.42, 0.3, 0.25, 0.23, 0.23, 0.17, 0.09, 0.14], [0.01, 0, 0.02, 0.02, 0.21, 0.4, 0.33, 0.17, 0.48, 0.6, 0.31, 0.31, 0.73, 0.4, 0.26, 0.6, 0.17, 0.37, 0.5, 0.28, 0.3, 0.26, 0.17, 0.18, 0.2, 0.15, 0.07, 0.12], [0, 0, 0.02, 0.05, 0.17, 0.38, 0.34, 0.1, 0.45, 0.57, 0.3, 0.27, 0.67, 0.37, 0.2, 0.52, 0.11, 0.35, 0.55, 0.32, 0.37, 0.24, 0.16, 0.16, 0.14, 0.14, 0.06, 0.11], [0, 0, 0.02, 0.02, 0.19, 0.37, 0.31, 0.09, 0.43, 0.58, 0.25, 0.24, 0.62, 0.35, 0.2, 0.54, 0.09, 0.39, 0.43, 0.29, 0.35, 0.18, 0.13, 0.13, 0.12, 0.11, 0.06, 0.09], [0.01, 0, 0.01, 0.03, 0.16, 0.33, 0.27, 0.1, 0.34, 0.48, 0.23, 0.16, 0.55, 0.23, 0.13, 0.58, 0.09, 0.38, 0.37, 0.28, 0.29, 0.16, 0.11, 0.11, 0.09, 0.09, 0.05, 0.08], [0.01, 0, 0, 0.02, 0.13, 0.3, 0.24, 0.07, 0.3, 0.49, 0.2, 0.2, 0.43, 0.13, 0.1, 0.5, 0.08, 0.36, 0.55, 0.25, 0.26, 0.13, 0.1, 0.1, 0.07, 0.08, 0.04, 0.07], [0.59, 0, 0.67, 0.74, 0.79, 0.77, 0.8, 0.74, 0.63, 0.58, 0.65, 0.59, 0.59, 0.5, 0.33, 0.45, 0.23, 0.29, 0.44, 0.33, 0.19, 0.19, 0.12, 0.09, 0.13, 0.15, 0.07, 0.09], [0.83, 0, 0.96, 1, 0.96, 0.84, 0.88, 0.78, 0.64, 0.61, 0.65, 0.52, 0.54, 0.46, 0.51, 0.42, 0.37, 0.48, 0.69, 0.69, 0.5, 0.45, 0.26, 0.26, 0.36, 0.42, 0.18, 0.26], [0.95, 0, 1, 0.98, 0.7, 0.59, 0.61, 0.64, 0.58, 0.52, 0.68, 0.52, 0.46, 0.5, 0.56, 0.45, 0.41, 0.62, 0.65, 0.52, 0.49, 0.43, 0.2, 0.24, 0.24, 0.19, 0.08, 0.12], [1, 0, 1, 0.81, 0.69, 0.47, 0.67, 0.63, 0.69, 0.62, 0.66, 0.59, 0.48, 0.63, 0.68, 0.46, 0.44, 0.69, 0.62, 0.6, 0.52, 0.44, 0.19, 0.18, 0.18, 0.11, 0.04, 0.06], [1, 0, 0.87, 0.78, 0.62, 0.48, 0.38, 0.66, 0.67, 0.61, 0.48, 0.68, 0.56, 0.5, 0.78, 0.48, 0.57, 0.58, 0.73, 0.66, 0.57, 0.57, 0.21, 0.19, 0.16, 0.11, 0.05, 0.07], [0.96, 0, 0.87, 0.75, 0.5, 0.37, 0.22, 0.64, 0.81, 0.53, 0.54, 0.73, 0.52, 0.42, 0.84, 0.51, 0.57, 0.55, 0.66, 0.63, 0.5, 0.51, 0.16, 0.16, 0.17, 0.11, 0.05, 0.06], [0.93, 0, 0.84, 0.69, 0.46, 0.36, 0.19, 0.67, 0.79, 0.52, 0.59, 0.72, 0.59, 0.35, 0.92, 0.38, 0.51, 0.5, 0.6, 0.65, 0.59, 0.45, 0.16, 0.15, 0.17, 0.1, 0.04, 0.05], [0.92, 0, 0.8, 0.6, 0.36, 0.42, 0.27, 0.64, 0.78, 0.54, 0.63, 0.62, 0.47, 0.3, 0.92, 0.39, 0.45, 0.48, 0.53, 0.56, 0.43, 0.42, 0.11, 0.15, 0.12, 0.08, 0.03, 0.04], [0.78, 0, 0.7, 0.65, 0.53, 0.44, 0.36, 0.66, 0.72, 0.54, 0.62, 0.51, 0.49, 0.39, 0.87, 0.4, 0.33, 0.49, 0.44, 0.48, 0.35, 0.31, 0.12, 0.11, 0.13, 0.06, 0.03, 0.03], [0.44, 0, 0.24, 0.18, 0.22, 0.22, 0.17, 0.6, 0.65, 0.4, 0.59, 0.37, 0.4, 0.35, 0.78, 0.32, 0.15, 0.42, 0.35, 0.42, 0.28, 0.25, 0.09, 0.08, 0.11, 0.05, 0.02, 0.02], [0.28, 0, 0.07, 0.03, 0.17, 0.15, 0.08, 0.57, 0.66, 0.49, 0.53, 0.41, 0.37, 0.19, 0.69, 0.23, 0.18, 0.35, 0.4, 0.32, 0.22, 0.22, 0.08, 0.06, 0.08, 0.04, 0.01, 0.02], [0.14, 0, 0.03, 0.04, 0.15, 0.13, 0.09, 0.54, 0.68, 0.36, 0.48, 0.43, 0.37, 0.13, 0.64, 0.2, 0.17, 0.25, 0.37, 0.31, 0.17, 0.18, 0.06, 0.05, 0.05, 0.03, 0.01, 0.02], [0.07, 0, 0.02, 0.06, 0.14, 0.09, 0.05, 0.49, 0.69, 0.4, 0.39, 0.4, 0.28, 0.12, 0.62, 0.15, 0.1, 0.23, 0.31, 0.28, 0.14, 0.17, 0.04, 0.04, 0.04, 0.02, 0.01, 0.01], [0.02, 0, 0, 0.05, 0.16, 0.15, 0.08, 0.53, 0.68, 0.32, 0.4, 0.28, 0.28, 0.14, 0.55, 0.17, 0.08, 0.2, 0.21, 0.26, 0.12, 0.11, 0.05, 0.04, 0.02, 0.02, 0.01, 0.01], [0.01, 0, 0, 0.05, 0.14, 0.12, 0.06, 0.54, 0.71, 0.34, 0.4, 0.29, 0.18, 0.11, 0.45, 0.12, 0.08, 0.18, 0.24, 0.17, 0.12, 0.09, 0.04, 0.02, 0.02, 0.02, 0.01, 0.01], [0.14, 0, 0.13, 0.13, 0.12, 0.04, 0.08, 0.55, 0.63, 0.32, 0.33, 0.31, 0.14, 0.1, 0.3, 0.11, 0.08, 0.14, 0.18, 0.2, 0.13, 0.13, 0.12, 0.04, 0.1, 0.13, 0.05, 0.06], [0.15, 0, 0.12, 0.16, 0.05, 0.1, 0.34, 0.48, 0.56, 0.57, 0.53, 0.65, 0.43, 0.32, 0.37, 0.31, 0.28, 0.56, 0.48, 0.34, 0.35, 0.52, 0.55, 0.21, 0.45, 0.44, 0.18, 0.3], [0.11, 0, 0.08, 0.05, 0.13, 0.16, 0.5, 0.7, 0.36, 0.73, 0.58, 0.79, 0.41, 0.53, 0.66, 0.47, 0.41, 0.73, 0.58, 0.6, 0.38, 0.46, 0.45, 0.22, 0.3, 0.2, 0.08, 0.14], [0.04, 0, 0.02, 0.07, 0.11, 0.17, 0.49, 0.74, 0.5, 0.64, 0.55, 0.81, 0.53, 0.5, 0.83, 0.57, 0.41, 0.61, 0.54, 0.8, 0.33, 0.41, 0.35, 0.24, 0.22, 0.16, 0.07, 0.09], [0.03, 0, 0.02, 0.09, 0.08, 0.1, 0.46, 0.57, 0.54, 0.48, 0.51, 0.78, 0.43, 0.55, 0.9, 0.49, 0.45, 0.53, 0.58, 0.83, 0.33, 0.47, 0.37, 0.25, 0.24, 0.19, 0.08, 0.11], [0.02, 0, 0.01, 0.07, 0, 0.2, 0.5, 0.69, 0.65, 0.55, 0.46, 0.79, 0.4, 0.66, 0.95, 0.44, 0.38, 0.58, 0.58, 0.83, 0.3, 0.56, 0.46, 0.28, 0.24, 0.2, 0.08, 0.09], [0.02, 0, 0.01, 0.04, 0.12, 0.23, 0.36, 0.53, 0.61, 0.36, 0.46, 0.79, 0.35, 0.7, 0.91, 0.39, 0.26, 0.68, 0.54, 0.81, 0.2, 0.4, 0.28, 0.26, 0.22, 0.21, 0.06, 0.09], [0.02, 0, 0.01, 0.01, 0.05, 0.12, 0.24, 0.39, 0.61, 0.41, 0.31, 0.77, 0.21, 0.66, 0.9, 0.27, 0.21, 0.59, 0.44, 0.69, 0.2, 0.36, 0.28, 0.22, 0.19, 0.2, 0.05, 0.07], [0, 0, 0.01, 0.01, 0.01, 0.05, 0.26, 0.37, 0.52, 0.39, 0.32, 0.7, 0.11, 0.51, 0.85, 0.21, 0.23, 0.71, 0.38, 0.59, 0.15, 0.28, 0.26, 0.15, 0.13, 0.16, 0.05, 0.05], [0, 0, 0.01, 0.03, 0.05, 0.03, 0.25, 0.39, 0.42, 0.34, 0.29, 0.63, 0.11, 0.4, 0.8, 0.14, 0.2, 0.57, 0.23, 0.57, 0.1, 0.24, 0.19, 0.13, 0.09, 0.1, 0.04, 0.04], [0, 0, 0, 0.02, 0.01, 0.04, 0.18, 0.4, 0.52, 0.25, 0.17, 0.61, 0.16, 0.35, 0.75, 0.12, 0.14, 0.42, 0.27, 0.46, 0.08, 0.18, 0.14, 0.08, 0.07, 0.07, 0.02, 0.03], [0, 0, 0.01, 0.02, 0.04, 0.07, 0.08, 0.45, 0.5, 0.24, 0.22, 0.54, 0.09, 0.36, 0.69, 0.12, 0.13, 0.3, 0.19, 0.29, 0.07, 0.18, 0.16, 0.06, 0.06, 0.05, 0.02, 0.02], [0, 0, 0.01, 0.01, 0.03, 0.06, 0.08, 0.4, 0.5, 0.27, 0.1, 0.54, 0.05, 0.33, 0.63, 0.1, 0.09, 0.22, 0.16, 0.29, 0.08, 0.13, 0.1, 0.04, 0.06, 0.04, 0.01, 0.01], [0, 0, 0, 0.02, 0.03, 0.01, 0.08, 0.24, 0.38, 0.22, 0.14, 0.52, 0.06, 0.32, 0.49, 0.12, 0.06, 0.2, 0.15, 0.21, 0.06, 0.11, 0.1, 0.04, 0.04, 0.03, 0.01, 0.01], [0, 0, 0, 0.01, 0.01, 0.02, 0.07, 0.07, 0.16, 0.19, 0.13, 0.49, 0.07, 0.24, 0.37, 0.1, 0.05, 0.22, 0.16, 0.15, 0.04, 0.1, 0.1, 0.04, 0.03, 0.02, 0.01, 0.01], [0.22, 0, 0.24, 0.28, 0.33, 0.37, 0.43, 0.27, 0.32, 0.63, 0.72, 0.58, 0.32, 0.39, 0.54, 0.55, 0.62, 0.42, 0.5, 0.47, 0.44, 0.51, 0.54, 0.47, 0.57, 0.52, 0.34, 0.49], [0.48, 0, 0.47, 0.3, 0.33, 0.47, 0.65, 0.66, 0.65, 0.85, 0.86, 0.7, 0.6, 0.51, 0.66, 0.75, 0.81, 0.82, 0.83, 0.74, 0.92, 0.98, 0.86, 0.81, 1, 1, 0.7, 1], [0.45, 0, 0.54, 0.49, 0.41, 0.44, 0.61, 0.62, 0.6, 0.79, 0.88, 0.62, 0.53, 0.49, 0.65, 0.77, 0.84, 0.95, 0.91, 0.86, 0.94, 1, 0.92, 0.86, 1, 0.99, 0.69, 1], [0.49, 0, 0.47, 0.18, 0.43, 0.37, 0.69, 0.8, 0.54, 0.75, 0.74, 0.7, 0.59, 0.61, 0.72, 0.77, 0.77, 0.8, 0.78, 0.89, 0.82, 0.95, 0.75, 0.69, 0.85, 0.82, 0.6, 0.85], [0.3, 0, 0.24, 0.26, 0.36, 0.23, 0.56, 0.63, 0.55, 0.52, 0.71, 0.68, 0.55, 0.53, 0.83, 0.72, 0.65, 0.84, 0.67, 0.9, 0.81, 0.75, 0.61, 0.52, 0.71, 0.66, 0.49, 0.71], [0.14, 0, 0.04, 0.12, 0.2, 0.23, 0.54, 0.53, 0.48, 0.45, 0.71, 0.66, 0.54, 0.53, 0.81, 0.56, 0.47, 0.74, 0.6, 0.88, 0.87, 0.63, 0.45, 0.41, 0.45, 0.5, 0.33, 0.47], [0.1, 0, 0.03, 0.03, 0.1, 0.29, 0.48, 0.59, 0.32, 0.52, 0.71, 0.65, 0.65, 0.52, 0.68, 0.51, 0.44, 0.65, 0.52, 0.77, 0.87, 0.52, 0.32, 0.31, 0.33, 0.27, 0.21, 0.26], [0.05, 0, 0.03, 0.04, 0.12, 0.09, 0.38, 0.5, 0.34, 0.38, 0.71, 0.65, 0.64, 0.46, 0.53, 0.41, 0.34, 0.54, 0.46, 0.64, 0.81, 0.37, 0.25, 0.19, 0.2, 0.17, 0.11, 0.13], [0.02, 0, 0.03, 0.03, 0.06, 0.1, 0.26, 0.53, 0.46, 0.39, 0.68, 0.62, 0.6, 0.4, 0.49, 0.32, 0.36, 0.43, 0.34, 0.62, 0.79, 0.37, 0.18, 0.11, 0.12, 0.09, 0.05, 0.06], [0.01, 0, 0.01, 0.02, 0.02, 0.14, 0.3, 0.57, 0.36, 0.37, 0.62, 0.56, 0.43, 0.32, 0.51, 0.16, 0.41, 0.46, 0.25, 0.5, 0.69, 0.32, 0.14, 0.1, 0.1, 0.05, 0.02, 0.03], [0, 0, 0.01, 0.03, 0.04, 0.08, 0.25, 0.53, 0.29, 0.39, 0.55, 0.55, 0.38, 0.33, 0.48, 0.14, 0.29, 0.44, 0.24, 0.36, 0.61, 0.22, 0.12, 0.07, 0.07, 0.03, 0.02, 0.02], [0, 0, 0.01, 0.01, 0.03, 0.02, 0.2, 0.52, 0.23, 0.18, 0.51, 0.54, 0.32, 0.27, 0.47, 0.12, 0.2, 0.38, 0.19, 0.27, 0.52, 0.17, 0.07, 0.06, 0.06, 0.03, 0.01, 0.01], [0, 0, 0.01, 0.02, 0.05, 0.03, 0.17, 0.46, 0.19, 0.18, 0.46, 0.47, 0.29, 0.24, 0.35, 0.1, 0.19, 0.3, 0.14, 0.32, 0.41, 0.15, 0.05, 0.04, 0.04, 0.02, 0.01, 0.01], [0, 0, 0.01, 0, 0.03, 0.04, 0.14, 0.44, 0.23, 0.19, 0.45, 0.47, 0.26, 0.22, 0.25, 0.09, 0.12, 0.3, 0.12, 0.33, 0.31, 0.11, 0.04, 0.04, 0.04, 0.01, 0.01, 0.01], [0, 0, 0.01, 0.02, 0.03, 0.03, 0.11, 0.32, 0.17, 0.21, 0.44, 0.45, 0.28, 0.17, 0.25, 0.09, 0.08, 0.2, 0.12, 0.2, 0.19, 0.09, 0.04, 0.03, 0.03, 0.01, 0.01, 0.01], [0.14, 0, 0.13, 0.13, 0.1, 0.06, 0.08, 0.15, 0.16, 0.21, 0.42, 0.44, 0.25, 0.16, 0.25, 0.06, 0.09, 0.15, 0.1, 0.23, 0.23, 0.13, 0.07, 0.07, 0.08, 0.14, 0.05, 0.06], [0.15, 0, 0.11, 0.17, 0.14, 0, 0.1, 0.27, 0.29, 0.44, 0.62, 0.45, 0.35, 0.39, 0.37, 0.3, 0.62, 0.43, 0.34, 0.58, 0.67, 0.42, 0.22, 0.35, 0.27, 0.44, 0.2, 0.31], [0.12, 0, 0.05, 0.08, 0.14, 0.19, 0.39, 0.33, 0.29, 0.62, 0.78, 0.55, 0.47, 0.62, 0.56, 0.46, 0.73, 0.46, 0.52, 0.63, 0.64, 0.52, 0.26, 0.28, 0.26, 0.2, 0.1, 0.13], [0.04, 0, 0.05, 0.09, 0.01, 0.15, 0.6, 0.48, 0.35, 0.66, 0.81, 0.5, 0.45, 0.75, 0.52, 0.41, 0.69, 0.45, 0.73, 0.71, 0.53, 0.48, 0.22, 0.22, 0.29, 0.15, 0.09, 0.05], [0.04, 0, 0.03, 0.06, 0.05, 0.21, 0.69, 0.6, 0.2, 0.55, 0.8, 0.52, 0.46, 0.73, 0.48, 0.45, 0.65, 0.43, 0.8, 0.64, 0.46, 0.48, 0.23, 0.17, 0.23, 0.13, 0.08, 0.05], [0.02, 0, 0.03, 0.06, 0.09, 0.04, 0.74, 0.58, 0.3, 0.57, 0.81, 0.47, 0.4, 0.77, 0.43, 0.45, 0.8, 0.39, 0.74, 0.72, 0.49, 0.45, 0.23, 0.19, 0.22, 0.13, 0.06, 0.06], [0.03, 0, 0.01, 0.05, 0.03, 0.12, 0.74, 0.6, 0.18, 0.59, 0.83, 0.47, 0.4, 0.84, 0.4, 0.42, 0.71, 0.34, 0.75, 0.62, 0.64, 0.35, 0.19, 0.21, 0.19, 0.11, 0.06, 0.05], [0.01, 0, 0, 0.01, 0.04, 0.12, 0.72, 0.6, 0.28, 0.59, 0.82, 0.46, 0.38, 0.85, 0.38, 0.33, 0.55, 0.28, 0.63, 0.55, 0.52, 0.42, 0.16, 0.2, 0.15, 0.09, 0.06, 0.04], [0.01, 0, 0.01, 0.01, 0.01, 0.12, 0.7, 0.56, 0.16, 0.59, 0.81, 0.42, 0.36, 0.84, 0.19, 0.26, 0.54, 0.22, 0.65, 0.48, 0.47, 0.36, 0.13, 0.17, 0.13, 0.08, 0.05, 0.03], [0, 0, 0, 0.03, 0.01, 0.08, 0.67, 0.52, 0.16, 0.55, 0.77, 0.42, 0.37, 0.81, 0.27, 0.21, 0.46, 0.21, 0.45, 0.47, 0.46, 0.24, 0.1, 0.14, 0.08, 0.05, 0.04, 0.02], [0, 0, 0.01, 0.02, 0.02, 0.08, 0.64, 0.5, 0.14, 0.46, 0.71, 0.4, 0.33, 0.72, 0.28, 0.17, 0.37, 0.17, 0.33, 0.44, 0.31, 0.24, 0.08, 0.09, 0.06, 0.04, 0.03, 0.02], [0.01, 0, 0.01, 0.01, 0.03, 0.08, 0.6, 0.45, 0.17, 0.39, 0.63, 0.36, 0.32, 0.54, 0.24, 0.19, 0.33, 0.15, 0.32, 0.27, 0.21, 0.15, 0.06, 0.06, 0.04, 0.02, 0.02, 0.01], [0, 0, 0, 0.02, 0.03, 0.09, 0.55, 0.41, 0.14, 0.33, 0.59, 0.34, 0.27, 0.38, 0.15, 0.14, 0.33, 0.16, 0.27, 0.16, 0.19, 0.12, 0.05, 0.05, 0.03, 0.02, 0.01, 0.01], [0, 0, 0.01, 0.01, 0.02, 0.07, 0.49, 0.38, 0.07, 0.33, 0.58, 0.33, 0.24, 0.24, 0.1, 0.1, 0.38, 0.14, 0.17, 0.16, 0.19, 0.08, 0.03, 0.04, 0.03, 0.01, 0.01, 0.01], [0, 0, 0.01, 0, 0.02, 0.05, 0.42, 0.33, 0.1, 0.31, 0.55, 0.29, 0.18, 0.26, 0.07, 0.08, 0.3, 0.14, 0.21, 0.17, 0.18, 0.08, 0.03, 0.03, 0.02, 0.01, 0.01, 0], [0.14, 0, 0.13, 0.12, 0.1, 0.1, 0.34, 0.24, 0.06, 0.3, 0.51, 0.26, 0.14, 0.24, 0.08, 0.05, 0.28, 0.12, 0.17, 0.17, 0.25, 0.1, 0.08, 0.05, 0.08, 0.13, 0.05, 0.05], [0.15, 0, 0.12, 0.17, 0.08, 0.15, 0.27, 0.24, 0.21, 0.59, 0.57, 0.36, 0.36, 0.33, 0.36, 0.32, 0.6, 0.41, 0.42, 0.57, 0.68, 0.39, 0.4, 0.19, 0.26, 0.43, 0.18, 0.25], [0.12, 0, 0.06, 0.08, 0.13, 0.27, 0.39, 0.16, 0.44, 0.73, 0.58, 0.39, 0.57, 0.52, 0.51, 0.48, 0.69, 0.47, 0.54, 0.52, 0.67, 0.44, 0.37, 0.19, 0.17, 0.2, 0.08, 0.11], [0.03, 0, 0.03, 0.06, 0.09, 0.28, 0.41, 0.29, 0.33, 0.8, 0.56, 0.45, 0.71, 0.56, 0.51, 0.44, 0.7, 0.67, 0.56, 0.63, 0.52, 0.46, 0.3, 0.21, 0.19, 0.13, 0.06, 0.06], [0.03, 0, 0.02, 0.07, 0.04, 0.14, 0.31, 0.35, 0.34, 0.9, 0.49, 0.4, 0.68, 0.49, 0.53, 0.42, 0.6, 0.77, 0.43, 0.57, 0.4, 0.46, 0.21, 0.18, 0.17, 0.12, 0.06, 0.05], [0.03, 0, 0.03, 0.07, 0.05, 0.11, 0.18, 0.4, 0.42, 0.94, 0.45, 0.55, 0.68, 0.51, 0.38, 0.35, 0.7, 0.76, 0.51, 0.61, 0.5, 0.46, 0.22, 0.16, 0.12, 0.12, 0.04, 0.04], [0.02, 0, 0.01, 0.03, 0.05, 0.19, 0.28, 0.4, 0.37, 0.95, 0.55, 0.6, 0.74, 0.59, 0.41, 0.41, 0.76, 0.77, 0.45, 0.54, 0.53, 0.42, 0.19, 0.17, 0.13, 0.1, 0.05, 0.04], [0.02, 0, 0, 0.04, 0.11, 0.17, 0.25, 0.41, 0.28, 0.95, 0.45, 0.59, 0.8, 0.52, 0.35, 0.33, 0.57, 0.69, 0.34, 0.57, 0.61, 0.35, 0.18, 0.16, 0.1, 0.09, 0.04, 0.03], [0.01, 0, 0.02, 0.02, 0.06, 0.17, 0.23, 0.3, 0.29, 0.94, 0.47, 0.49, 0.82, 0.51, 0.26, 0.28, 0.51, 0.57, 0.3, 0.46, 0.46, 0.41, 0.17, 0.14, 0.08, 0.09, 0.03, 0.03], [0.01, 0, 0.01, 0.01, 0.04, 0.08, 0.32, 0.26, 0.28, 0.91, 0.46, 0.39, 0.81, 0.47, 0.28, 0.24, 0.5, 0.58, 0.38, 0.4, 0.44, 0.34, 0.15, 0.1, 0.06, 0.07, 0.03, 0.02], [0, 0, 0.01, 0.02, 0.01, 0.18, 0.3, 0.16, 0.16, 0.87, 0.41, 0.32, 0.79, 0.42, 0.25, 0.2, 0.44, 0.38, 0.31, 0.39, 0.44, 0.24, 0.12, 0.08, 0.05, 0.05, 0.02, 0.02], [0, 0, 0, 0.01, 0.01, 0.18, 0.29, 0.25, 0.25, 0.84, 0.44, 0.29, 0.72, 0.37, 0.21, 0.22, 0.34, 0.39, 0.16, 0.4, 0.32, 0.23, 0.1, 0.05, 0.04, 0.04, 0.02, 0.01], [0, 0, 0, 0.01, 0.01, 0.18, 0.31, 0.17, 0.2, 0.77, 0.32, 0.27, 0.61, 0.26, 0.19, 0.12, 0.31, 0.33, 0.16, 0.26, 0.23, 0.16, 0.06, 0.04, 0.02, 0.03, 0.01, 0.01], [0, 0, 0.01, 0, 0.02, 0.18, 0.3, 0.12, 0.19, 0.68, 0.35, 0.26, 0.43, 0.22, 0.17, 0.14, 0.32, 0.18, 0.12, 0.17, 0.2, 0.13, 0.04, 0.03, 0.02, 0.02, 0.01, 0.01], [0.01, 0, 0.01, 0, 0.01, 0.16, 0.29, 0.16, 0.14, 0.63, 0.33, 0.19, 0.21, 0.16, 0.11, 0.15, 0.36, 0.09, 0.12, 0.1, 0.16, 0.1, 0.04, 0.03, 0.02, 0.02, 0.01, 0], [0.59, 0, 0.67, 0.74, 0.79, 0.77, 0.8, 0.75, 0.67, 0.59, 0.66, 0.59, 0.6, 0.5, 0.34, 0.27, 0.4, 0.23, 0.18, 0.15, 0.22, 0.12, 0.09, 0.06, 0.09, 0.13, 0.05, 0.06], [0.84, 0, 0.96, 1, 0.96, 0.85, 0.88, 0.78, 0.64, 0.55, 0.63, 0.51, 0.56, 0.44, 0.28, 0.25, 0.36, 0.21, 0.22, 0.15, 0.27, 0.23, 0.16, 0.1, 0.23, 0.42, 0.18, 0.24], [0.95, 0, 1, 0.98, 0.7, 0.58, 0.63, 0.67, 0.5, 0.54, 0.35, 0.24, 0.27, 0.1, 0.11, 0.11, 0.3, 0.11, 0.11, 0.13, 0.16, 0.09, 0.07, 0.05, 0.11, 0.17, 0.06, 0.1], [1, 0, 1, 0.81, 0.69, 0.49, 0.68, 0.57, 0.36, 0.55, 0.36, 0.19, 0.22, 0.12, 0.04, 0.07, 0.19, 0.13, 0.09, 0.14, 0.14, 0.06, 0.04, 0.02, 0.03, 0.03, 0.02, 0.02], [1, 0, 0.88, 0.78, 0.61, 0.47, 0.38, 0.22, 0.16, 0.53, 0.29, 0.11, 0.19, 0.11, 0.05, 0.05, 0.15, 0.1, 0.06, 0.08, 0.12, 0.05, 0.04, 0.02, 0.02, 0.03, 0.01, 0.02], [0.96, 0, 0.87, 0.75, 0.5, 0.39, 0.26, 0.1, 0.09, 0.53, 0.3, 0.1, 0.19, 0.07, 0.04, 0.04, 0.17, 0.06, 0.05, 0.1, 0.16, 0.04, 0.03, 0.01, 0.01, 0.02, 0.01, 0.01], [0.93, 0, 0.84, 0.69, 0.45, 0.38, 0.15, 0.07, 0.12, 0.59, 0.3, 0.08, 0.2, 0.1, 0.04, 0.03, 0.17, 0.05, 0.04, 0.08, 0.17, 0.04, 0.02, 0.01, 0.01, 0.01, 0, 0], [0.92, 0, 0.8, 0.6, 0.36, 0.43, 0.27, 0.25, 0.22, 0.62, 0.23, 0.12, 0.19, 0.14, 0.15, 0.22, 0.34, 0.14, 0.21, 0.16, 0.2, 0.11, 0.14, 0.16, 0.12, 0.13, 0.09, 0.14], [0.78, 0, 0.71, 0.65, 0.53, 0.44, 0.42, 0.36, 0.33, 0.57, 0.32, 0.26, 0.31, 0.34, 0.5, 0.65, 0.73, 0.53, 0.64, 0.53, 0.64, 0.62, 0.52, 0.55, 0.59, 0.65, 0.47, 0.72], [0.4, 0, 0.17, 0.16, 0.13, 0.25, 0.18, 0.21, 0.11, 0.57, 0.32, 0.29, 0.44, 0.4, 0.55, 0.69, 0.78, 0.83, 0.8, 0.75, 0.76, 0.85, 0.77, 0.64, 0.89, 0.87, 0.6, 0.92], [0.2, 0, 0.22, 0.21, 0.2, 0.14, 0.06, 0.18, 0.13, 0.52, 0.26, 0.22, 0.34, 0.45, 0.57, 0.78, 0.73, 0.81, 0.85, 0.75, 0.66, 0.77, 0.72, 0.64, 0.81, 0.81, 0.63, 0.92], [0.19, 0, 0.1, 0.08, 0.06, 0.07, 0.05, 0.04, 0.08, 0.52, 0.27, 0.16, 0.26, 0.39, 0.59, 0.69, 0.76, 0.59, 0.66, 0.67, 0.61, 0.64, 0.61, 0.51, 0.76, 0.71, 0.54, 0.78], [0.09, 0, 0.03, 0.02, 0.03, 0.03, 0.04, 0.04, 0.14, 0.48, 0.24, 0.12, 0.21, 0.38, 0.51, 0.54, 0.55, 0.56, 0.53, 0.52, 0.51, 0.53, 0.48, 0.42, 0.54, 0.6, 0.4, 0.57], [0.02, 0, 0.01, 0.01, 0.01, 0.02, 0.04, 0.03, 0.09, 0.48, 0.23, 0.06, 0.2, 0.23, 0.34, 0.43, 0.35, 0.39, 0.39, 0.39, 0.36, 0.39, 0.34, 0.29, 0.36, 0.36, 0.28, 0.37], [0.01, 0, 0.01, 0.01, 0.01, 0.01, 0.02, 0.02, 0.07, 0.48, 0.21, 0.09, 0.11, 0.15, 0.26, 0.31, 0.27, 0.31, 0.21, 0.19, 0.23, 0.22, 0.2, 0.17, 0.19, 0.2, 0.13, 0.17], [0.19, 0, 0.23, 0.28, 0.34, 0.37, 0.42, 0.24, 0.19, 0.62, 0.71, 0.47, 0.3, 0.35, 0.41, 0.46, 0.29, 0.28, 0.27, 0.35, 0.38, 0.46, 0.48, 0.39, 0.53, 0.41, 0.2, 0.19], [0.42, 0, 0.44, 0.3, 0.36, 0.48, 0.63, 0.59, 0.57, 0.83, 0.88, 0.71, 0.46, 0.49, 0.53, 0.61, 0.65, 0.61, 0.52, 0.74, 0.9, 0.94, 0.79, 0.75, 0.99, 0.92, 0.61, 0.77], [0.47, 0, 0.53, 0.48, 0.35, 0.39, 0.5, 0.61, 0.37, 0.62, 0.89, 0.47, 0.49, 0.63, 0.59, 0.54, 0.8, 0.68, 0.73, 0.84, 0.91, 1, 0.81, 0.76, 0.95, 0.81, 0.56, 0.64], [0.47, 0, 0.46, 0.24, 0.43, 0.41, 0.64, 0.61, 0.37, 0.67, 0.8, 0.5, 0.44, 0.74, 0.55, 0.51, 0.73, 0.66, 0.88, 0.79, 0.72, 0.76, 0.6, 0.5, 0.61, 0.5, 0.26, 0.24], [0.32, 0, 0.25, 0.28, 0.36, 0.33, 0.7, 0.58, 0.14, 0.56, 0.79, 0.46, 0.46, 0.73, 0.48, 0.46, 0.66, 0.55, 0.81, 0.68, 0.47, 0.58, 0.37, 0.27, 0.3, 0.27, 0.11, 0.09], [0.15, 0, 0.07, 0.15, 0.16, 0.14, 0.74, 0.58, 0.32, 0.56, 0.81, 0.42, 0.41, 0.78, 0.42, 0.45, 0.8, 0.39, 0.75, 0.73, 0.51, 0.48, 0.24, 0.2, 0.23, 0.15, 0.07, 0.06], [0.09, 0, 0.02, 0.04, 0.02, 0.11, 0.74, 0.6, 0.13, 0.62, 0.83, 0.45, 0.41, 0.84, 0.41, 0.42, 0.71, 0.3, 0.76, 0.62, 0.64, 0.35, 0.19, 0.22, 0.19, 0.11, 0.07, 0.05], [0.04, 0, 0.01, 0.01, 0.05, 0.11, 0.73, 0.6, 0.26, 0.62, 0.82, 0.42, 0.38, 0.85, 0.37, 0.33, 0.57, 0.27, 0.63, 0.56, 0.52, 0.42, 0.16, 0.2, 0.15, 0.1, 0.06, 0.04], [0.02, 0, 0.03, 0.02, 0.02, 0.13, 0.71, 0.56, 0.14, 0.61, 0.81, 0.38, 0.35, 0.84, 0.18, 0.26, 0.56, 0.24, 0.66, 0.49, 0.47, 0.36, 0.13, 0.18, 0.13, 0.08, 0.05, 0.03], [0.01, 0, 0, 0.04, 0.02, 0.09, 0.68, 0.53, 0.15, 0.6, 0.77, 0.38, 0.37, 0.81, 0.26, 0.21, 0.47, 0.21, 0.45, 0.47, 0.47, 0.24, 0.1, 0.14, 0.09, 0.05, 0.04, 0.02], [0, 0, 0.01, 0.02, 0.01, 0.08, 0.65, 0.49, 0.12, 0.52, 0.71, 0.36, 0.34, 0.72, 0.29, 0.17, 0.38, 0.16, 0.33, 0.43, 0.31, 0.24, 0.08, 0.09, 0.06, 0.04, 0.03, 0.02], [0.01, 0, 0.01, 0.01, 0.04, 0.07, 0.61, 0.47, 0.17, 0.4, 0.62, 0.31, 0.31, 0.54, 0.24, 0.19, 0.35, 0.14, 0.32, 0.26, 0.2, 0.15, 0.06, 0.06, 0.05, 0.02, 0.02, 0.01], [0, 0, 0, 0.02, 0.03, 0.09, 0.55, 0.41, 0.16, 0.43, 0.57, 0.27, 0.25, 0.38, 0.15, 0.14, 0.36, 0.12, 0.27, 0.16, 0.17, 0.11, 0.05, 0.05, 0.03, 0.02, 0.01, 0.01], [0, 0, 0.01, 0.01, 0.02, 0.07, 0.49, 0.39, 0.09, 0.46, 0.57, 0.25, 0.23, 0.24, 0.09, 0.1, 0.39, 0.1, 0.17, 0.14, 0.16, 0.08, 0.03, 0.03, 0.03, 0.01, 0.01, 0.01], [0, 0, 0.01, 0, 0.02, 0.05, 0.43, 0.33, 0.12, 0.34, 0.52, 0.18, 0.17, 0.26, 0.06, 0.09, 0.31, 0.08, 0.21, 0.16, 0.16, 0.08, 0.03, 0.03, 0.02, 0.01, 0.01, 0], [0.14, 0, 0.13, 0.12, 0.1, 0.09, 0.35, 0.23, 0.08, 0.42, 0.49, 0.14, 0.13, 0.23, 0.06, 0.04, 0.27, 0.06, 0.14, 0.11, 0.16, 0.09, 0.05, 0.04, 0.07, 0.13, 0.05, 0.05], [0.15, 0, 0.11, 0.16, 0.13, 0.08, 0.28, 0.22, 0.04, 0.39, 0.47, 0.11, 0.1, 0.18, 0.06, 0.06, 0.18, 0.13, 0.25, 0.14, 0.22, 0.23, 0.17, 0.11, 0.23, 0.42, 0.18, 0.24], [0.12, 0, 0.07, 0.03, 0.06, 0.01, 0.22, 0.14, 0.02, 0.31, 0.43, 0.1, 0.07, 0.2, 0.06, 0.06, 0.12, 0.1, 0.19, 0.1, 0.12, 0.1, 0.06, 0.06, 0.09, 0.16, 0.06, 0.1], [0.04, 0, 0.03, 0.02, 0.03, 0.01, 0.15, 0.12, 0.06, 0.32, 0.41, 0.09, 0.05, 0.13, 0.04, 0.04, 0.12, 0.05, 0.12, 0.08, 0.1, 0.07, 0.03, 0.02, 0.03, 0.04, 0.02, 0.03], [0.04, 0, 0.02, 0.04, 0.03, 0.03, 0.08, 0.09, 0.09, 0.38, 0.43, 0.07, 0.04, 0.1, 0.03, 0.04, 0.12, 0.04, 0.08, 0.07, 0.11, 0.05, 0.02, 0.02, 0.02, 0.03, 0.01, 0.02], [0.03, 0, 0.02, 0.02, 0.02, 0.01, 0.07, 0.05, 0.08, 0.3, 0.43, 0.05, 0.03, 0.07, 0.03, 0.02, 0.11, 0.05, 0.05, 0.08, 0.09, 0.04, 0.02, 0.02, 0.02, 0.02, 0.01, 0.01], [0.02, 0, 0, 0, 0, 0.01, 0.06, 0.06, 0.07, 0.31, 0.39, 0.05, 0.04, 0.09, 0.03, 0.02, 0.09, 0.03, 0.04, 0.05, 0.05, 0.04, 0.01, 0.01, 0.01, 0.01, 0, 0], [0.01, 0, 0, 0, 0, 0, 0.07, 0.04, 0.05, 0.32, 0.37, 0.05, 0.03, 0.12, 0.02, 0.03, 0.08, 0.02, 0.04, 0.05, 0.05, 0.03, 0.01, 0.01, 0.01, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0.07, 0.05, 0.04, 0.21, 0.31, 0.03, 0.04, 0.15, 0.02, 0.03, 0.07, 0.02, 0.05, 0.04, 0.05, 0.03, 0.01, 0.01, 0.01, 0, 0, 0], [0, 0, 0, 0, 0, 0.01, 0.06, 0.04, 0.05, 0.31, 0.31, 0.04, 0.04, 0.15, 0.02, 0.03, 0.07, 0.02, 0.04, 0.03, 0.05, 0.02, 0.01, 0.01, 0.01, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0.05, 0.03, 0.04, 0.27, 0.31, 0.03, 0.03, 0.13, 0.01, 0.02, 0.06, 0.02, 0.04, 0.04, 0.03, 0.02, 0.01, 0.01, 0.01, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0.04, 0.03, 0.02, 0.24, 0.28, 0.03, 0.02, 0.13, 0.01, 0.02, 0.07, 0.02, 0.06, 0.04, 0.04, 0.02, 0.01, 0.01, 0.01, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0.03, 0.02, 0.03, 0.26, 0.26, 0.03, 0.02, 0.11, 0.02, 0.02, 0.05, 0.02, 0.05, 0.04, 0.03, 0.02, 0.01, 0.01, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0.03, 0.02, 0.02, 0.19, 0.23, 0.03, 0.01, 0.07, 0.02, 0.02, 0.04, 0.02, 0.03, 0.03, 0.02, 0.02, 0.01, 0.01, 0, 0, 0, 0], [0.01, 0, 0.01, 0.01, 0.01, 0.01, 0.03, 0.02, 0.03, 0.22, 0.24, 0.03, 0.03, 0.04, 0.01, 0.02, 0.04, 0.01, 0.03, 0.03, 0.03, 0.02, 0.01, 0.01, 0, 0, 0, 0], [0.59, 0, 0.67, 0.74, 0.79, 0.77, 0.8, 0.75, 0.66, 0.67, 0.66, 0.59, 0.6, 0.49, 0.32, 0.28, 0.24, 0.17, 0.15, 0.15, 0.17, 0.11, 0.08, 0.07, 0.09, 0.14, 0.05, 0.07], [0.84, 0, 0.96, 1, 0.96, 0.85, 0.88, 0.79, 0.63, 0.65, 0.69, 0.67, 0.61, 0.53, 0.81, 0.55, 0.73, 0.48, 0.6, 0.6, 0.77, 0.51, 0.36, 0.37, 0.4, 0.46, 0.24, 0.35], [0.95, 0, 1, 0.98, 0.7, 0.59, 0.65, 0.64, 0.56, 0.73, 0.79, 0.68, 0.66, 0.64, 0.88, 0.55, 0.71, 0.46, 0.66, 0.74, 0.76, 0.62, 0.42, 0.34, 0.35, 0.27, 0.19, 0.26], [1, 0, 1, 0.81, 0.69, 0.5, 0.77, 0.58, 0.36, 0.66, 0.81, 0.6, 0.42, 0.76, 0.8, 0.43, 0.6, 0.52, 0.75, 0.78, 0.58, 0.52, 0.37, 0.32, 0.32, 0.17, 0.16, 0.16], [1, 0, 0.87, 0.78, 0.61, 0.49, 0.69, 0.62, 0.26, 0.57, 0.8, 0.76, 0.47, 0.72, 0.73, 0.47, 0.63, 0.44, 0.8, 0.67, 0.52, 0.51, 0.36, 0.27, 0.26, 0.16, 0.12, 0.13], [0.96, 0, 0.87, 0.75, 0.5, 0.39, 0.72, 0.57, 0.33, 0.56, 0.81, 0.78, 0.39, 0.77, 0.72, 0.42, 0.78, 0.44, 0.76, 0.73, 0.57, 0.5, 0.3, 0.25, 0.22, 0.15, 0.1, 0.12], [0.93, 0, 0.84, 0.69, 0.45, 0.4, 0.73, 0.6, 0.18, 0.59, 0.83, 0.74, 0.49, 0.84, 0.68, 0.45, 0.68, 0.4, 0.74, 0.65, 0.7, 0.43, 0.25, 0.23, 0.21, 0.13, 0.09, 0.1], [0.92, 0, 0.8, 0.6, 0.34, 0.41, 0.71, 0.6, 0.24, 0.59, 0.82, 0.76, 0.42, 0.85, 0.65, 0.37, 0.57, 0.35, 0.64, 0.63, 0.58, 0.47, 0.22, 0.23, 0.18, 0.12, 0.09, 0.08], [0.77, 0, 0.7, 0.65, 0.53, 0.44, 0.72, 0.55, 0.32, 0.6, 0.81, 0.74, 0.5, 0.84, 0.58, 0.34, 0.57, 0.31, 0.65, 0.55, 0.54, 0.48, 0.47, 0.27, 0.34, 0.2, 0.11, 0.15], [0.44, 0, 0.23, 0.19, 0.14, 0.15, 0.69, 0.52, 0.37, 0.55, 0.77, 0.76, 0.83, 0.81, 0.62, 0.44, 0.51, 0.45, 0.66, 0.51, 0.59, 0.44, 0.58, 0.3, 0.48, 0.24, 0.13, 0.18], [0.27, 0, 0.06, 0.05, 0.09, 0.11, 0.67, 0.6, 0.59, 0.55, 0.66, 0.63, 0.9, 0.81, 0.68, 0.47, 0.54, 0.74, 0.79, 0.59, 0.56, 0.52, 0.49, 0.3, 0.37, 0.2, 0.1, 0.12], [0.15, 0, 0.03, 0.04, 0.06, 0.21, 0.57, 0.46, 0.58, 0.63, 0.66, 0.57, 0.9, 0.66, 0.75, 0.57, 0.5, 0.63, 0.93, 0.54, 0.61, 0.5, 0.44, 0.35, 0.29, 0.18, 0.1, 0.11], [0.07, 0, 0.01, 0.03, 0.09, 0.19, 0.53, 0.43, 0.52, 0.63, 0.59, 0.52, 0.81, 0.52, 0.68, 0.67, 0.33, 0.5, 0.85, 0.41, 0.82, 0.52, 0.39, 0.34, 0.24, 0.18, 0.09, 0.11], [0.02, 0, 0, 0.01, 0.03, 0.24, 0.42, 0.4, 0.54, 0.65, 0.54, 0.45, 0.71, 0.38, 0.61, 0.64, 0.46, 0.5, 0.92, 0.37, 0.78, 0.47, 0.45, 0.34, 0.19, 0.18, 0.1, 0.11], [0.01, 0, 0.01, 0.01, 0.11, 0.21, 0.43, 0.32, 0.62, 0.66, 0.5, 0.3, 0.76, 0.38, 0.5, 0.77, 0.46, 0.4, 0.91, 0.26, 0.8, 0.5, 0.4, 0.27, 0.24, 0.17, 0.11, 0.15], [0.14, 0, 0.13, 0.12, 0.07, 0.21, 0.33, 0.28, 0.6, 0.65, 0.49, 0.32, 0.8, 0.35, 0.33, 0.65, 0.39, 0.28, 0.82, 0.24, 0.68, 0.45, 0.44, 0.31, 0.24, 0.26, 0.11, 0.18], [0.16, 0, 0.11, 0.16, 0.09, 0.18, 0.38, 0.48, 0.56, 0.66, 0.58, 0.56, 0.83, 0.85, 0.68, 0.5, 0.91, 0.56, 0.77, 0.38, 0.78, 0.67, 0.54, 0.43, 0.59, 0.49, 0.26, 0.44], [0.12, 0, 0.08, 0.04, 0.13, 0.19, 0.55, 0.55, 0.6, 0.84, 0.57, 0.74, 0.81, 0.87, 0.72, 0.54, 0.95, 0.71, 0.8, 0.57, 0.69, 0.61, 0.46, 0.39, 0.46, 0.35, 0.22, 0.36], [0.03, 0, 0.03, 0.03, 0.03, 0.19, 0.58, 0.77, 0.66, 0.7, 0.47, 0.81, 0.82, 0.85, 0.8, 0.5, 0.86, 0.59, 0.73, 0.72, 0.62, 0.53, 0.41, 0.34, 0.36, 0.27, 0.14, 0.2], [0.04, 0, 0.02, 0.07, 0.02, 0.1, 0.51, 0.47, 0.58, 0.56, 0.56, 0.76, 0.82, 0.82, 0.89, 0.44, 0.82, 0.53, 0.79, 0.78, 0.6, 0.52, 0.38, 0.29, 0.35, 0.22, 0.12, 0.16], [0.02, 0, 0.03, 0.05, 0.08, 0.2, 0.52, 0.6, 0.45, 0.59, 0.59, 0.78, 0.73, 0.79, 0.93, 0.45, 0.76, 0.59, 0.71, 0.77, 0.65, 0.55, 0.37, 0.27, 0.32, 0.2, 0.1, 0.14], [0.02, 0, 0.01, 0.04, 0.12, 0.23, 0.43, 0.52, 0.47, 0.51, 0.48, 0.78, 0.71, 0.73, 0.9, 0.43, 0.69, 0.69, 0.62, 0.76, 0.56, 0.46, 0.36, 0.25, 0.25, 0.2, 0.1, 0.13], [0.02, 0, 0.01, 0.03, 0.11, 0.15, 0.3, 0.45, 0.48, 0.45, 0.52, 0.77, 0.64, 0.71, 0.89, 0.37, 0.67, 0.64, 0.52, 0.71, 0.53, 0.41, 0.33, 0.22, 0.26, 0.19, 0.09, 0.12], [0.01, 0, 0.01, 0.03, 0.07, 0.13, 0.27, 0.51, 0.52, 0.47, 0.52, 0.72, 0.58, 0.66, 0.85, 0.28, 0.65, 0.71, 0.51, 0.54, 0.54, 0.45, 0.45, 0.22, 0.33, 0.21, 0.11, 0.15], [0.01, 0, 0.01, 0.06, 0.11, 0.21, 0.46, 0.54, 0.5, 0.67, 0.58, 0.81, 0.56, 0.55, 0.8, 0.41, 0.63, 0.81, 0.58, 0.66, 0.4, 0.51, 0.57, 0.25, 0.38, 0.19, 0.11, 0.17], [0, 0, 0.01, 0.04, 0.04, 0.12, 0.51, 0.8, 0.69, 0.7, 0.55, 0.77, 0.64, 0.6, 0.8, 0.55, 0.54, 0.76, 0.56, 0.79, 0.47, 0.47, 0.39, 0.24, 0.26, 0.15, 0.08, 0.1], [0.01, 0, 0.02, 0.05, 0.08, 0.14, 0.47, 0.73, 0.67, 0.55, 0.53, 0.81, 0.64, 0.54, 0.91, 0.53, 0.5, 0.61, 0.58, 0.84, 0.37, 0.42, 0.4, 0.25, 0.25, 0.2, 0.08, 0.11], [0.01, 0, 0.01, 0.06, 0.04, 0.2, 0.46, 0.63, 0.56, 0.58, 0.45, 0.79, 0.62, 0.58, 0.98, 0.47, 0.39, 0.6, 0.58, 0.83, 0.36, 0.57, 0.45, 0.28, 0.27, 0.21, 0.08, 0.09], [0.01, 0, 0.01, 0.05, 0.11, 0.2, 0.49, 0.6, 0.58, 0.41, 0.52, 0.8, 0.61, 0.67, 0.94, 0.45, 0.3, 0.65, 0.6, 0.83, 0.27, 0.53, 0.41, 0.29, 0.24, 0.21, 0.07, 0.09], [0, 0, 0.01, 0.03, 0.11, 0.14, 0.28, 0.42, 0.55, 0.33, 0.35, 0.82, 0.6, 0.69, 0.92, 0.33, 0.29, 0.67, 0.52, 0.78, 0.24, 0.36, 0.31, 0.26, 0.23, 0.21, 0.06, 0.08], [0.21, 0, 0.24, 0.28, 0.32, 0.37, 0.37, 0.4, 0.61, 0.67, 0.72, 0.76, 0.6, 0.61, 0.9, 0.55, 0.6, 0.74, 0.55, 0.69, 0.47, 0.59, 0.57, 0.49, 0.56, 0.53, 0.34, 0.48], [0.48, 0, 0.46, 0.3, 0.33, 0.46, 0.63, 0.71, 0.74, 0.87, 0.87, 0.84, 0.68, 0.57, 0.87, 0.74, 0.84, 0.9, 0.85, 0.87, 0.91, 0.96, 0.87, 0.82, 1, 1, 0.69, 1], [0.44, 0, 0.54, 0.49, 0.41, 0.45, 0.6, 0.66, 0.66, 0.79, 0.88, 0.73, 0.62, 0.58, 0.87, 0.76, 0.83, 0.95, 0.93, 0.91, 0.92, 1, 0.93, 0.85, 1, 0.99, 0.68, 1], [0.49, 0, 0.47, 0.17, 0.42, 0.37, 0.69, 0.79, 0.58, 0.74, 0.73, 0.78, 0.64, 0.63, 0.85, 0.77, 0.79, 0.83, 0.8, 0.92, 0.82, 0.92, 0.75, 0.68, 0.87, 0.81, 0.6, 0.87], [0.3, 0, 0.24, 0.26, 0.35, 0.21, 0.57, 0.67, 0.59, 0.55, 0.73, 0.71, 0.61, 0.58, 0.89, 0.72, 0.65, 0.85, 0.66, 0.91, 0.82, 0.76, 0.62, 0.53, 0.73, 0.66, 0.48, 0.7], [0.14, 0, 0.03, 0.13, 0.21, 0.23, 0.54, 0.54, 0.54, 0.46, 0.71, 0.74, 0.55, 0.59, 0.87, 0.57, 0.47, 0.76, 0.59, 0.89, 0.87, 0.63, 0.47, 0.41, 0.46, 0.5, 0.33, 0.47], [0.11, 0, 0.03, 0.04, 0.1, 0.28, 0.48, 0.58, 0.16, 0.54, 0.72, 0.67, 0.66, 0.52, 0.73, 0.5, 0.46, 0.68, 0.54, 0.78, 0.86, 0.54, 0.34, 0.3, 0.33, 0.28, 0.21, 0.26], [0.05, 0, 0.02, 0.05, 0.12, 0.08, 0.37, 0.53, 0.41, 0.37, 0.71, 0.7, 0.66, 0.48, 0.62, 0.4, 0.33, 0.59, 0.47, 0.66, 0.81, 0.39, 0.29, 0.19, 0.21, 0.18, 0.11, 0.13], [0.02, 0, 0.04, 0.03, 0.05, 0.09, 0.26, 0.56, 0.44, 0.44, 0.7, 0.65, 0.65, 0.42, 0.59, 0.29, 0.41, 0.53, 0.35, 0.69, 0.86, 0.43, 0.22, 0.26, 0.15, 0.14, 0.09, 0.11], [0.01, 0, 0.03, 0.08, 0.09, 0.1, 0.34, 0.59, 0.44, 0.56, 0.76, 0.62, 0.54, 0.57, 0.66, 0.4, 0.73, 0.6, 0.45, 0.69, 0.89, 0.57, 0.26, 0.34, 0.22, 0.16, 0.1, 0.12], [0.01, 0, 0.04, 0.08, 0.1, 0.19, 0.51, 0.53, 0.35, 0.61, 0.81, 0.64, 0.5, 0.73, 0.69, 0.45, 0.74, 0.6, 0.68, 0.73, 0.8, 0.57, 0.29, 0.28, 0.29, 0.15, 0.09, 0.06], [0.01, 0, 0.02, 0.03, 0.11, 0.11, 0.65, 0.63, 0.31, 0.64, 0.83, 0.64, 0.46, 0.75, 0.59, 0.4, 0.64, 0.55, 0.77, 0.68, 0.67, 0.52, 0.24, 0.22, 0.27, 0.14, 0.08, 0.05], [0, 0, 0.02, 0.02, 0.08, 0.17, 0.72, 0.56, 0.29, 0.51, 0.82, 0.55, 0.52, 0.74, 0.55, 0.43, 0.74, 0.44, 0.79, 0.76, 0.64, 0.48, 0.23, 0.18, 0.22, 0.11, 0.07, 0.05], [0.01, 0, 0.01, 0.05, 0.09, 0.07, 0.74, 0.65, 0.31, 0.6, 0.83, 0.57, 0.53, 0.81, 0.37, 0.46, 0.79, 0.45, 0.77, 0.69, 0.63, 0.4, 0.21, 0.21, 0.21, 0.12, 0.06, 0.06], [0, 0, 0.02, 0.04, 0.07, 0.13, 0.73, 0.59, 0.24, 0.57, 0.83, 0.58, 0.45, 0.85, 0.46, 0.37, 0.59, 0.36, 0.67, 0.65, 0.64, 0.37, 0.19, 0.21, 0.17, 0.09, 0.07, 0.05], [0.14, 0, 0.14, 0.13, 0.08, 0.08, 0.72, 0.56, 0.27, 0.58, 0.82, 0.51, 0.49, 0.86, 0.3, 0.26, 0.58, 0.27, 0.63, 0.56, 0.53, 0.42, 0.16, 0.19, 0.17, 0.16, 0.08, 0.07], [0.15, 0, 0.11, 0.17, 0.11, 0.19, 0.69, 0.57, 0.23, 0.7, 0.81, 0.53, 0.4, 0.83, 0.33, 0.39, 0.71, 0.48, 0.65, 0.67, 0.77, 0.45, 0.41, 0.22, 0.28, 0.43, 0.19, 0.25], [0.11, 0, 0.05, 0.08, 0.14, 0.27, 0.67, 0.5, 0.45, 0.71, 0.75, 0.43, 0.61, 0.83, 0.45, 0.47, 0.73, 0.48, 0.6, 0.65, 0.75, 0.5, 0.36, 0.21, 0.18, 0.2, 0.08, 0.11], [0.03, 0, 0.04, 0.07, 0.09, 0.28, 0.57, 0.47, 0.33, 0.81, 0.71, 0.5, 0.68, 0.74, 0.49, 0.43, 0.71, 0.65, 0.61, 0.7, 0.57, 0.51, 0.29, 0.23, 0.19, 0.13, 0.07, 0.06], [0.02, 0, 0.02, 0.06, 0.04, 0.09, 0.56, 0.5, 0.37, 0.9, 0.62, 0.49, 0.67, 0.59, 0.51, 0.45, 0.61, 0.77, 0.47, 0.56, 0.42, 0.48, 0.22, 0.2, 0.17, 0.12, 0.07, 0.05], [0.03, 0, 0.02, 0.06, 0.05, 0.15, 0.5, 0.34, 0.42, 0.93, 0.56, 0.6, 0.71, 0.55, 0.38, 0.34, 0.74, 0.76, 0.54, 0.61, 0.52, 0.47, 0.22, 0.17, 0.13, 0.12, 0.05, 0.04], [0.03, 0, 0, 0.03, 0.06, 0.18, 0.5, 0.49, 0.37, 0.95, 0.63, 0.66, 0.75, 0.6, 0.41, 0.4, 0.77, 0.77, 0.48, 0.58, 0.56, 0.43, 0.19, 0.18, 0.14, 0.1, 0.05, 0.04], [0.02, 0, 0.01, 0.04, 0.11, 0.17, 0.41, 0.39, 0.28, 0.95, 0.52, 0.59, 0.81, 0.56, 0.37, 0.32, 0.59, 0.69, 0.37, 0.58, 0.64, 0.37, 0.18, 0.16, 0.1, 0.09, 0.04, 0.03], [0.01, 0, 0.02, 0.03, 0.07, 0.16, 0.34, 0.39, 0.42, 0.94, 0.51, 0.49, 0.82, 0.52, 0.32, 0.41, 0.56, 0.59, 0.47, 0.65, 0.53, 0.42, 0.32, 0.16, 0.15, 0.14, 0.06, 0.06], [0.01, 0, 0.01, 0.01, 0.16, 0.26, 0.28, 0.45, 0.72, 0.91, 0.56, 0.46, 0.84, 0.5, 0.44, 0.73, 0.6, 0.66, 0.66, 0.77, 0.59, 0.44, 0.41, 0.19, 0.2, 0.17, 0.07, 0.07], [0.02, 0, 0.01, 0.05, 0.15, 0.39, 0.5, 0.45, 0.77, 0.96, 0.53, 0.59, 0.91, 0.5, 0.46, 0.74, 0.55, 0.54, 0.67, 0.66, 0.62, 0.41, 0.32, 0.23, 0.15, 0.11, 0.05, 0.05], [0, 0, 0.03, 0.05, 0.25, 0.45, 0.45, 0.42, 0.8, 0.87, 0.63, 0.64, 0.89, 0.45, 0.48, 0.76, 0.52, 0.59, 0.58, 0.65, 0.58, 0.4, 0.24, 0.2, 0.16, 0.09, 0.05, 0.04], [0.01, 0, 0.02, 0.1, 0.17, 0.42, 0.38, 0.31, 0.77, 0.95, 0.65, 0.58, 0.87, 0.45, 0.48, 0.81, 0.45, 0.52, 0.67, 0.59, 0.54, 0.46, 0.24, 0.2, 0.19, 0.09, 0.05, 0.04], [0, 0, 0.03, 0.06, 0.24, 0.43, 0.34, 0.33, 0.75, 0.82, 0.58, 0.58, 0.83, 0.53, 0.41, 0.78, 0.41, 0.57, 0.66, 0.59, 0.55, 0.39, 0.22, 0.19, 0.15, 0.08, 0.04, 0.04], [0.01, 0, 0.02, 0.06, 0.16, 0.43, 0.46, 0.31, 0.64, 0.79, 0.5, 0.46, 0.79, 0.58, 0.44, 0.66, 0.44, 0.48, 0.52, 0.58, 0.45, 0.36, 0.2, 0.16, 0.15, 0.07, 0.04, 0.04], [0.14, 0, 0.14, 0.15, 0.15, 0.43, 0.44, 0.25, 0.53, 0.69, 0.45, 0.47, 0.82, 0.57, 0.37, 0.52, 0.38, 0.47, 0.53, 0.48, 0.42, 0.27, 0.2, 0.15, 0.15, 0.15, 0.06, 0.06], [0.15, 0, 0.11, 0.17, 0.22, 0.43, 0.35, 0.25, 0.48, 0.66, 0.49, 0.43, 0.88, 0.57, 0.41, 0.64, 0.59, 0.57, 0.57, 0.61, 0.74, 0.4, 0.44, 0.21, 0.27, 0.44, 0.18, 0.25], [0.12, 0, 0.05, 0.04, 0.24, 0.44, 0.46, 0.24, 0.48, 0.8, 0.57, 0.42, 0.88, 0.59, 0.45, 0.62, 0.67, 0.51, 0.54, 0.54, 0.69, 0.42, 0.38, 0.18, 0.18, 0.21, 0.08, 0.11], [0.04, 0, 0.05, 0.09, 0.19, 0.4, 0.4, 0.25, 0.46, 0.79, 0.51, 0.48, 0.86, 0.62, 0.49, 0.5, 0.68, 0.67, 0.58, 0.62, 0.55, 0.46, 0.32, 0.22, 0.2, 0.13, 0.07, 0.06], [0.03, 0, 0.03, 0.05, 0.21, 0.36, 0.34, 0.34, 0.4, 0.94, 0.52, 0.42, 0.79, 0.55, 0.52, 0.45, 0.6, 0.76, 0.45, 0.55, 0.42, 0.48, 0.22, 0.19, 0.17, 0.13, 0.06, 0.05], [0.03, 0, 0.03, 0.04, 0.19, 0.34, 0.32, 0.4, 0.51, 0.91, 0.48, 0.54, 0.77, 0.52, 0.41, 0.37, 0.69, 0.76, 0.5, 0.61, 0.48, 0.45, 0.22, 0.16, 0.11, 0.11, 0.04, 0.04], [0.03, 0, 0.01, 0.03, 0.13, 0.27, 0.21, 0.4, 0.28, 0.96, 0.52, 0.6, 0.79, 0.59, 0.41, 0.45, 0.76, 0.77, 0.47, 0.56, 0.52, 0.42, 0.19, 0.17, 0.13, 0.1, 0.05, 0.04], [0.02, 0, 0.01, 0.04, 0.08, 0.22, 0.34, 0.42, 0.41, 0.94, 0.49, 0.6, 0.82, 0.53, 0.36, 0.35, 0.57, 0.69, 0.34, 0.58, 0.6, 0.36, 0.18, 0.16, 0.1, 0.09, 0.04, 0.03], [0.02, 0, 0.02, 0.01, 0.07, 0.12, 0.17, 0.3, 0.35, 0.95, 0.51, 0.48, 0.82, 0.51, 0.32, 0.39, 0.58, 0.58, 0.35, 0.57, 0.63, 0.46, 0.2, 0.27, 0.11, 0.14, 0.08, 0.09], [0.01, 0, 0.02, 0.06, 0.12, 0.18, 0.33, 0.32, 0.38, 0.86, 0.69, 0.42, 0.81, 0.59, 0.5, 0.43, 0.78, 0.62, 0.53, 0.62, 0.74, 0.56, 0.26, 0.33, 0.2, 0.18, 0.11, 0.11], [0.01, 0, 0.03, 0.06, 0.04, 0.25, 0.46, 0.42, 0.32, 0.9, 0.79, 0.53, 0.77, 0.73, 0.57, 0.38, 0.76, 0.53, 0.68, 0.74, 0.66, 0.57, 0.27, 0.26, 0.27, 0.16, 0.08, 0.06], [0.02, 0, 0.01, 0.04, 0.13, 0.13, 0.65, 0.58, 0.45, 0.73, 0.79, 0.52, 0.74, 0.74, 0.47, 0.4, 0.67, 0.57, 0.75, 0.73, 0.52, 0.53, 0.23, 0.2, 0.25, 0.14, 0.08, 0.05], [0.01, 0, 0.01, 0.04, 0.04, 0.24, 0.73, 0.59, 0.37, 0.76, 0.8, 0.41, 0.69, 0.73, 0.49, 0.4, 0.77, 0.5, 0.78, 0.72, 0.53, 0.48, 0.24, 0.17, 0.2, 0.12, 0.06, 0.05], [0.01, 0, 0.03, 0.05, 0.09, 0.2, 0.72, 0.59, 0.35, 0.76, 0.82, 0.47, 0.48, 0.82, 0.41, 0.47, 0.81, 0.38, 0.76, 0.63, 0.58, 0.42, 0.21, 0.2, 0.2, 0.13, 0.06, 0.05], [0.01, 0, 0.01, 0.02, 0.07, 0.13, 0.72, 0.59, 0.31, 0.58, 0.81, 0.47, 0.42, 0.85, 0.42, 0.36, 0.63, 0.31, 0.65, 0.63, 0.62, 0.38, 0.18, 0.2, 0.16, 0.09, 0.07, 0.05], [0.59, 0, 0.66, 0.74, 0.79, 0.77, 0.73, 0.77, 0.68, 0.71, 0.88, 0.64, 0.62, 0.87, 0.36, 0.36, 0.62, 0.3, 0.63, 0.55, 0.53, 0.42, 0.17, 0.19, 0.17, 0.16, 0.08, 0.07], [0.83, 0, 0.96, 1, 0.96, 0.84, 0.87, 0.72, 0.61, 0.76, 0.85, 0.55, 0.61, 0.84, 0.36, 0.42, 0.69, 0.44, 0.66, 0.68, 0.76, 0.44, 0.39, 0.21, 0.28, 0.43, 0.19, 0.25], [0.95, 0, 1, 0.98, 0.7, 0.58, 0.66, 0.69, 0.4, 0.76, 0.74, 0.46, 0.59, 0.82, 0.47, 0.46, 0.7, 0.45, 0.58, 0.63, 0.72, 0.48, 0.35, 0.2, 0.18, 0.21, 0.08, 0.11], [1, 0, 1, 0.81, 0.69, 0.46, 0.65, 0.47, 0.48, 0.83, 0.71, 0.44, 0.66, 0.72, 0.49, 0.41, 0.69, 0.66, 0.59, 0.68, 0.56, 0.49, 0.28, 0.21, 0.19, 0.12, 0.06, 0.06], [1, 0, 0.87, 0.78, 0.61, 0.47, 0.6, 0.46, 0.36, 0.89, 0.6, 0.38, 0.66, 0.59, 0.51, 0.45, 0.59, 0.76, 0.45, 0.56, 0.4, 0.47, 0.22, 0.19, 0.16, 0.12, 0.06, 0.05], [0.96, 0, 0.87, 0.75, 0.5, 0.4, 0.52, 0.35, 0.4, 0.93, 0.53, 0.57, 0.7, 0.54, 0.37, 0.35, 0.73, 0.75, 0.52, 0.6, 0.47, 0.46, 0.22, 0.17, 0.12, 0.11, 0.04, 0.04], [0.93, 0, 0.84, 0.69, 0.44, 0.41, 0.5, 0.47, 0.41, 0.95, 0.6, 0.59, 0.75, 0.6, 0.41, 0.4, 0.77, 0.76, 0.48, 0.57, 0.53, 0.41, 0.19, 0.17, 0.13, 0.09, 0.05, 0.04], [0.92, 0, 0.8, 0.6, 0.34, 0.44, 0.41, 0.32, 0.33, 0.95, 0.46, 0.58, 0.81, 0.56, 0.35, 0.32, 0.59, 0.68, 0.36, 0.56, 0.6, 0.36, 0.18, 0.16, 0.09, 0.09, 0.04, 0.03], [0.77, 0, 0.7, 0.65, 0.53, 0.44, 0.32, 0.15, 0.46, 0.94, 0.52, 0.47, 0.81, 0.52, 0.29, 0.41, 0.55, 0.57, 0.46, 0.63, 0.51, 0.41, 0.32, 0.15, 0.14, 0.14, 0.05, 0.06], [0.44, 0, 0.24, 0.2, 0.25, 0.23, 0.3, 0.43, 0.72, 0.91, 0.53, 0.41, 0.83, 0.5, 0.42, 0.73, 0.59, 0.65, 0.65, 0.77, 0.58, 0.43, 0.4, 0.18, 0.19, 0.17, 0.07, 0.07], [0.28, 0, 0.08, 0.05, 0.15, 0.39, 0.5, 0.44, 0.77, 0.96, 0.51, 0.61, 0.9, 0.49, 0.44, 0.74, 0.55, 0.53, 0.67, 0.66, 0.62, 0.41, 0.33, 0.22, 0.15, 0.11, 0.05, 0.05], [0.14, 0, 0.03, 0.05, 0.25, 0.45, 0.45, 0.42, 0.8, 0.87, 0.63, 0.66, 0.89, 0.44, 0.47, 0.76, 0.52, 0.58, 0.58, 0.66, 0.58, 0.4, 0.25, 0.2, 0.16, 0.09, 0.05, 0.04], [0.07, 0, 0.02, 0.1, 0.17, 0.42, 0.38, 0.3, 0.77, 0.96, 0.63, 0.56, 0.87, 0.46, 0.48, 0.81, 0.45, 0.51, 0.67, 0.59, 0.53, 0.45, 0.24, 0.2, 0.19, 0.08, 0.05, 0.04], [0.03, 0, 0.03, 0.06, 0.24, 0.42, 0.34, 0.33, 0.75, 0.83, 0.56, 0.59, 0.83, 0.53, 0.41, 0.78, 0.42, 0.57, 0.66, 0.59, 0.53, 0.38, 0.22, 0.18, 0.14, 0.08, 0.04, 0.04], [0.01, 0, 0.03, 0.06, 0.16, 0.43, 0.46, 0.32, 0.64, 0.8, 0.47, 0.41, 0.79, 0.57, 0.43, 0.66, 0.45, 0.47, 0.51, 0.59, 0.43, 0.35, 0.2, 0.16, 0.15, 0.07, 0.04, 0.04], [0.19, 0, 0.23, 0.27, 0.37, 0.49, 0.39, 0.31, 0.56, 0.71, 0.72, 0.51, 0.81, 0.6, 0.46, 0.55, 0.39, 0.49, 0.54, 0.55, 0.52, 0.48, 0.49, 0.39, 0.53, 0.4, 0.19, 0.19], [0.42, 0, 0.44, 0.3, 0.33, 0.52, 0.65, 0.6, 0.66, 0.9, 0.86, 0.72, 0.9, 0.59, 0.59, 0.65, 0.58, 0.71, 0.69, 0.76, 0.93, 0.92, 0.82, 0.73, 0.97, 0.92, 0.6, 0.78], [0.47, 0, 0.53, 0.47, 0.39, 0.45, 0.54, 0.58, 0.55, 0.81, 0.73, 0.48, 0.87, 0.57, 0.51, 0.58, 0.66, 0.73, 0.71, 0.76, 0.93, 0.97, 0.83, 0.73, 0.93, 0.8, 0.56, 0.64], [0.47, 0, 0.46, 0.24, 0.42, 0.41, 0.48, 0.56, 0.49, 0.79, 0.57, 0.46, 0.86, 0.62, 0.47, 0.53, 0.7, 0.76, 0.72, 0.7, 0.75, 0.77, 0.64, 0.49, 0.55, 0.47, 0.24, 0.24], [0.31, 0, 0.24, 0.29, 0.39, 0.42, 0.4, 0.33, 0.4, 0.94, 0.5, 0.39, 0.79, 0.54, 0.52, 0.43, 0.6, 0.8, 0.5, 0.59, 0.52, 0.57, 0.37, 0.27, 0.24, 0.27, 0.1, 0.09], [0.15, 0, 0.05, 0.11, 0.09, 0.31, 0.3, 0.39, 0.52, 0.91, 0.48, 0.55, 0.77, 0.51, 0.41, 0.38, 0.69, 0.76, 0.5, 0.61, 0.49, 0.46, 0.22, 0.17, 0.12, 0.13, 0.05, 0.05], [0.09, 0, 0.02, 0.04, 0.16, 0.28, 0.22, 0.4, 0.31, 0.96, 0.5, 0.59, 0.79, 0.59, 0.41, 0.46, 0.75, 0.77, 0.46, 0.55, 0.51, 0.41, 0.19, 0.17, 0.13, 0.1, 0.05, 0.04], [0.05, 0, 0.01, 0.06, 0.09, 0.21, 0.34, 0.41, 0.4, 0.94, 0.47, 0.59, 0.82, 0.52, 0.36, 0.35, 0.56, 0.68, 0.34, 0.58, 0.59, 0.35, 0.17, 0.16, 0.09, 0.09, 0.04, 0.03], [0.01, 0, 0.02, 0.01, 0.07, 0.12, 0.18, 0.29, 0.33, 0.95, 0.49, 0.47, 0.82, 0.51, 0.31, 0.39, 0.57, 0.58, 0.35, 0.57, 0.62, 0.45, 0.2, 0.27, 0.11, 0.14, 0.08, 0.09], [0.01, 0, 0.02, 0.06, 0.12, 0.18, 0.34, 0.32, 0.37, 0.87, 0.7, 0.4, 0.8, 0.59, 0.49, 0.44, 0.77, 0.62, 0.53, 0.62, 0.73, 0.56, 0.24, 0.32, 0.19, 0.18, 0.1, 0.11], [0, 0, 0.03, 0.06, 0.03, 0.25, 0.45, 0.42, 0.31, 0.9, 0.78, 0.53, 0.77, 0.73, 0.57, 0.37, 0.76, 0.53, 0.68, 0.74, 0.66, 0.56, 0.27, 0.25, 0.27, 0.16, 0.09, 0.06], [0.01, 0, 0.01, 0.04, 0.14, 0.13, 0.65, 0.58, 0.44, 0.74, 0.79, 0.51, 0.74, 0.74, 0.46, 0.4, 0.67, 0.56, 0.75, 0.73, 0.52, 0.52, 0.23, 0.19, 0.25, 0.14, 0.08, 0.05], [0, 0, 0.02, 0.05, 0.02, 0.23, 0.73, 0.59, 0.36, 0.75, 0.8, 0.42, 0.68, 0.73, 0.49, 0.4, 0.77, 0.49, 0.77, 0.72, 0.53, 0.47, 0.23, 0.16, 0.2, 0.11, 0.06, 0.05], [0.01, 0, 0.02, 0.05, 0.09, 0.19, 0.72, 0.59, 0.33, 0.76, 0.82, 0.46, 0.48, 0.81, 0.4, 0.47, 0.81, 0.38, 0.75, 0.63, 0.57, 0.42, 0.21, 0.2, 0.2, 0.12, 0.06, 0.05], [0.01, 0, 0.01, 0.02, 0.07, 0.14, 0.72, 0.59, 0.28, 0.58, 0.81, 0.48, 0.42, 0.84, 0.42, 0.36, 0.63, 0.31, 0.65, 0.63, 0.61, 0.38, 0.18, 0.2, 0.16, 0.09, 0.07, 0.05], [0.14, 0, 0.13, 0.12, 0.08, 0.13, 0.72, 0.56, 0.32, 0.71, 0.81, 0.39, 0.37, 0.84, 0.25, 0.27, 0.6, 0.29, 0.62, 0.55, 0.52, 0.41, 0.16, 0.18, 0.16, 0.16, 0.08, 0.07], [0.14, 0, 0.11, 0.18, 0.13, 0.19, 0.69, 0.54, 0.33, 0.73, 0.8, 0.4, 0.4, 0.82, 0.29, 0.4, 0.69, 0.44, 0.66, 0.68, 0.76, 0.44, 0.39, 0.21, 0.27, 0.43, 0.19, 0.25], [0.12, 0, 0.06, 0.09, 0.15, 0.26, 0.67, 0.49, 0.48, 0.77, 0.73, 0.43, 0.59, 0.82, 0.47, 0.46, 0.71, 0.45, 0.59, 0.63, 0.73, 0.48, 0.36, 0.21, 0.17, 0.2, 0.08, 0.11], [0.04, 0, 0.04, 0.07, 0.1, 0.28, 0.57, 0.46, 0.4, 0.83, 0.7, 0.43, 0.67, 0.73, 0.5, 0.42, 0.7, 0.66, 0.59, 0.69, 0.56, 0.5, 0.28, 0.22, 0.19, 0.13, 0.07, 0.06], [0.02, 0, 0.02, 0.07, 0.03, 0.11, 0.56, 0.49, 0.36, 0.9, 0.6, 0.38, 0.67, 0.59, 0.52, 0.45, 0.6, 0.77, 0.45, 0.56, 0.41, 0.47, 0.22, 0.19, 0.17, 0.12, 0.06, 0.05], [0.02, 0, 0.03, 0.07, 0.05, 0.15, 0.5, 0.35, 0.41, 0.94, 0.54, 0.58, 0.7, 0.54, 0.37, 0.35, 0.74, 0.76, 0.53, 0.6, 0.48, 0.46, 0.23, 0.17, 0.12, 0.12, 0.05, 0.04], [0.03, 0, 0, 0.04, 0.05, 0.17, 0.5, 0.48, 0.41, 0.95, 0.6, 0.6, 0.75, 0.6, 0.41, 0.41, 0.77, 0.76, 0.48, 0.57, 0.53, 0.41, 0.19, 0.17, 0.13, 0.1, 0.05, 0.04], [0.02, 0, 0.01, 0.04, 0.11, 0.17, 0.41, 0.38, 0.29, 0.95, 0.46, 0.58, 0.81, 0.56, 0.36, 0.33, 0.59, 0.68, 0.36, 0.56, 0.61, 0.36, 0.18, 0.16, 0.09, 0.09, 0.04, 0.03], [0.01, 0, 0.02, 0.03, 0.08, 0.17, 0.34, 0.37, 0.43, 0.94, 0.51, 0.49, 0.82, 0.52, 0.29, 0.42, 0.55, 0.57, 0.46, 0.63, 0.51, 0.42, 0.32, 0.15, 0.14, 0.14, 0.05, 0.06], [0, 0, 0.01, 0.01, 0.17, 0.27, 0.28, 0.44, 0.72, 0.91, 0.53, 0.41, 0.83, 0.5, 0.42, 0.73, 0.59, 0.66, 0.65, 0.77, 0.58, 0.43, 0.4, 0.18, 0.2, 0.17, 0.07, 0.07], [0.01, 0, 0.01, 0.06, 0.14, 0.39, 0.49, 0.44, 0.77, 0.96, 0.5, 0.61, 0.9, 0.49, 0.44, 0.74, 0.55, 0.53, 0.67, 0.66, 0.61, 0.41, 0.32, 0.22, 0.14, 0.11, 0.05, 0.05], [0.01, 0, 0.02, 0.04, 0.25, 0.45, 0.45, 0.42, 0.79, 0.87, 0.63, 0.66, 0.89, 0.44, 0.47, 0.76, 0.52, 0.58, 0.57, 0.65, 0.58, 0.4, 0.24, 0.19, 0.16, 0.09, 0.05, 0.04], [0, 0, 0.02, 0.09, 0.18, 0.42, 0.37, 0.31, 0.77, 0.95, 0.63, 0.56, 0.87, 0.45, 0.48, 0.81, 0.45, 0.51, 0.67, 0.59, 0.53, 0.45, 0.24, 0.2, 0.18, 0.08, 0.05, 0.04], [0.01, 0, 0.03, 0.06, 0.24, 0.42, 0.34, 0.33, 0.75, 0.83, 0.56, 0.59, 0.83, 0.53, 0.41, 0.78, 0.42, 0.57, 0.66, 0.59, 0.53, 0.38, 0.22, 0.19, 0.14, 0.08, 0.04, 0.04], [0.01, 0, 0.03, 0.07, 0.17, 0.43, 0.46, 0.32, 0.64, 0.8, 0.47, 0.41, 0.79, 0.57, 0.43, 0.66, 0.45, 0.47, 0.51, 0.59, 0.43, 0.35, 0.2, 0.16, 0.15, 0.07, 0.04, 0.04], [0.59, 0, 0.66, 0.74, 0.79, 0.79, 0.79, 0.74, 0.66, 0.59, 0.67, 0.6, 0.8, 0.59, 0.46, 0.68, 0.66, 0.52, 0.61, 0.56, 0.53, 0.39, 0.38, 0.42, 0.37, 0.42, 0.3, 0.45], [0.83, 0, 0.95, 1, 0.96, 0.85, 0.88, 0.79, 0.66, 0.64, 0.66, 0.54, 0.87, 0.53, 0.61, 0.8, 0.79, 0.73, 0.91, 0.77, 0.83, 0.81, 0.71, 0.61, 0.78, 0.8, 0.55, 0.85], [0.95, 0, 1, 0.98, 0.71, 0.63, 0.63, 0.65, 0.58, 0.59, 0.65, 0.55, 0.82, 0.5, 0.68, 0.72, 0.75, 0.83, 0.9, 0.76, 0.78, 0.82, 0.77, 0.65, 0.88, 0.85, 0.63, 0.91], [1, 0, 1, 0.8, 0.68, 0.54, 0.7, 0.62, 0.72, 0.7, 0.69, 0.59, 0.78, 0.56, 0.72, 0.68, 0.75, 0.77, 0.85, 0.72, 0.7, 0.74, 0.67, 0.55, 0.76, 0.73, 0.56, 0.8], [1, 0, 0.87, 0.78, 0.62, 0.54, 0.4, 0.66, 0.7, 0.71, 0.5, 0.67, 0.71, 0.47, 0.77, 0.71, 0.73, 0.65, 0.78, 0.73, 0.71, 0.73, 0.56, 0.46, 0.65, 0.61, 0.46, 0.67], [0.96, 0, 0.87, 0.74, 0.51, 0.4, 0.3, 0.64, 0.8, 0.56, 0.55, 0.73, 0.67, 0.44, 0.83, 0.49, 0.65, 0.61, 0.7, 0.68, 0.62, 0.58, 0.36, 0.33, 0.46, 0.47, 0.32, 0.46], [0.93, 0, 0.84, 0.69, 0.47, 0.31, 0.31, 0.67, 0.8, 0.6, 0.56, 0.72, 0.65, 0.31, 0.93, 0.42, 0.51, 0.53, 0.61, 0.64, 0.59, 0.49, 0.29, 0.25, 0.32, 0.25, 0.2, 0.25], [0.92, 0, 0.8, 0.6, 0.36, 0.39, 0.33, 0.64, 0.79, 0.5, 0.62, 0.62, 0.56, 0.31, 0.93, 0.47, 0.47, 0.51, 0.51, 0.57, 0.45, 0.46, 0.18, 0.18, 0.17, 0.15, 0.1, 0.12], [0.77, 0, 0.7, 0.65, 0.53, 0.47, 0.37, 0.66, 0.71, 0.53, 0.62, 0.52, 0.43, 0.39, 0.88, 0.49, 0.39, 0.55, 0.55, 0.62, 0.43, 0.34, 0.29, 0.13, 0.18, 0.13, 0.06, 0.07], [0.44, 0, 0.24, 0.16, 0.25, 0.2, 0.35, 0.56, 0.8, 0.76, 0.61, 0.42, 0.55, 0.36, 0.81, 0.72, 0.43, 0.55, 0.63, 0.74, 0.52, 0.39, 0.38, 0.17, 0.21, 0.16, 0.07, 0.07], [0.28, 0, 0.08, 0.04, 0.22, 0.39, 0.41, 0.57, 0.75, 0.83, 0.62, 0.65, 0.75, 0.37, 0.73, 0.74, 0.44, 0.53, 0.71, 0.63, 0.54, 0.41, 0.32, 0.22, 0.17, 0.1, 0.04, 0.05], [0.14, 0, 0.03, 0.03, 0.18, 0.42, 0.44, 0.49, 0.76, 0.85, 0.63, 0.7, 0.78, 0.3, 0.71, 0.75, 0.49, 0.55, 0.61, 0.59, 0.5, 0.38, 0.24, 0.2, 0.17, 0.09, 0.05, 0.04], [0.06, 0, 0.02, 0.08, 0.22, 0.44, 0.38, 0.51, 0.86, 0.87, 0.59, 0.57, 0.82, 0.43, 0.7, 0.81, 0.37, 0.49, 0.7, 0.56, 0.5, 0.48, 0.24, 0.21, 0.2, 0.08, 0.05, 0.04], [0.04, 0, 0.01, 0.09, 0.24, 0.43, 0.39, 0.56, 0.82, 0.83, 0.59, 0.57, 0.81, 0.5, 0.63, 0.79, 0.36, 0.58, 0.67, 0.58, 0.5, 0.36, 0.23, 0.19, 0.15, 0.08, 0.04, 0.04], [0.01, 0, 0.02, 0.09, 0.19, 0.41, 0.42, 0.56, 0.74, 0.74, 0.46, 0.46, 0.78, 0.55, 0.54, 0.65, 0.33, 0.48, 0.54, 0.58, 0.41, 0.34, 0.21, 0.16, 0.15, 0.07, 0.04, 0.04], [0.14, 0, 0.14, 0.16, 0.19, 0.42, 0.4, 0.57, 0.7, 0.66, 0.38, 0.45, 0.8, 0.55, 0.46, 0.5, 0.25, 0.45, 0.51, 0.44, 0.38, 0.27, 0.19, 0.14, 0.14, 0.15, 0.06, 0.06], [0.16, 0, 0.11, 0.16, 0.19, 0.42, 0.36, 0.52, 0.63, 0.63, 0.51, 0.45, 0.87, 0.55, 0.36, 0.62, 0.59, 0.55, 0.56, 0.62, 0.72, 0.4, 0.43, 0.21, 0.28, 0.42, 0.18, 0.26], [0.12, 0, 0.05, 0.06, 0.26, 0.45, 0.47, 0.43, 0.64, 0.79, 0.55, 0.43, 0.88, 0.59, 0.44, 0.62, 0.68, 0.5, 0.55, 0.55, 0.68, 0.41, 0.37, 0.18, 0.18, 0.18, 0.08, 0.11], [0.03, 0, 0.04, 0.09, 0.16, 0.39, 0.4, 0.48, 0.62, 0.78, 0.49, 0.43, 0.86, 0.63, 0.52, 0.49, 0.69, 0.67, 0.59, 0.63, 0.54, 0.46, 0.32, 0.22, 0.2, 0.13, 0.06, 0.06], [0.03, 0, 0.03, 0.04, 0.22, 0.36, 0.34, 0.45, 0.57, 0.93, 0.43, 0.4, 0.79, 0.55, 0.48, 0.43, 0.61, 0.76, 0.46, 0.54, 0.41, 0.47, 0.23, 0.18, 0.17, 0.13, 0.06, 0.06], [0.03, 0, 0.03, 0.05, 0.19, 0.34, 0.32, 0.52, 0.66, 0.91, 0.46, 0.54, 0.77, 0.52, 0.39, 0.38, 0.68, 0.75, 0.49, 0.61, 0.5, 0.45, 0.22, 0.16, 0.11, 0.11, 0.04, 0.04], [0.03, 0, 0.02, 0.03, 0.11, 0.26, 0.22, 0.37, 0.42, 0.96, 0.52, 0.58, 0.78, 0.58, 0.41, 0.46, 0.74, 0.76, 0.45, 0.55, 0.52, 0.41, 0.18, 0.17, 0.12, 0.09, 0.05, 0.04], [0.02, 0, 0.02, 0.03, 0.08, 0.21, 0.34, 0.49, 0.44, 0.94, 0.45, 0.58, 0.81, 0.52, 0.36, 0.36, 0.56, 0.69, 0.34, 0.58, 0.6, 0.35, 0.18, 0.16, 0.09, 0.09, 0.04, 0.03], [0.02, 0, 0.02, 0.01, 0.06, 0.12, 0.18, 0.4, 0.47, 0.95, 0.49, 0.47, 0.81, 0.5, 0.33, 0.39, 0.57, 0.58, 0.35, 0.56, 0.63, 0.46, 0.19, 0.26, 0.11, 0.14, 0.08, 0.09], [0.01, 0, 0.02, 0.07, 0.11, 0.17, 0.33, 0.43, 0.5, 0.87, 0.67, 0.4, 0.8, 0.58, 0.49, 0.44, 0.77, 0.62, 0.53, 0.62, 0.74, 0.55, 0.24, 0.32, 0.19, 0.18, 0.1, 0.11], [0.01, 0, 0.03, 0.06, 0.03, 0.25, 0.45, 0.45, 0.49, 0.9, 0.77, 0.53, 0.77, 0.72, 0.57, 0.37, 0.75, 0.53, 0.68, 0.74, 0.66, 0.55, 0.27, 0.25, 0.27, 0.16, 0.08, 0.06], [0.02, 0, 0.01, 0.04, 0.13, 0.13, 0.65, 0.59, 0.52, 0.73, 0.78, 0.5, 0.74, 0.73, 0.49, 0.39, 0.66, 0.57, 0.75, 0.73, 0.51, 0.52, 0.22, 0.19, 0.25, 0.14, 0.08, 0.04], [0.01, 0, 0.02, 0.05, 0.03, 0.23, 0.73, 0.61, 0.4, 0.75, 0.79, 0.42, 0.68, 0.73, 0.51, 0.4, 0.76, 0.5, 0.77, 0.73, 0.53, 0.47, 0.23, 0.16, 0.21, 0.12, 0.06, 0.05], [0.01, 0, 0.02, 0.05, 0.09, 0.19, 0.72, 0.59, 0.38, 0.74, 0.82, 0.46, 0.48, 0.81, 0.43, 0.47, 0.8, 0.38, 0.75, 0.63, 0.57, 0.42, 0.2, 0.2, 0.2, 0.13, 0.06, 0.05], [0.01, 0, 0.01, 0.03, 0.06, 0.14, 0.72, 0.6, 0.31, 0.59, 0.81, 0.47, 0.42, 0.84, 0.44, 0.36, 0.62, 0.31, 0.65, 0.62, 0.62, 0.37, 0.18, 0.2, 0.16, 0.09, 0.06, 0.05], [0.59, 0, 0.66, 0.74, 0.79, 0.77, 0.73, 0.77, 0.7, 0.7, 0.87, 0.64, 0.59, 0.86, 0.37, 0.56, 0.75, 0.42, 0.72, 0.62, 0.62, 0.51, 0.38, 0.44, 0.37, 0.43, 0.3, 0.45], [0.83, 0, 0.95, 1, 0.95, 0.84, 0.87, 0.73, 0.63, 0.69, 0.85, 0.56, 0.61, 0.85, 0.61, 0.69, 0.82, 0.68, 0.9, 0.84, 0.84, 0.82, 0.68, 0.61, 0.77, 0.8, 0.55, 0.86], [0.94, 0, 1, 0.98, 0.71, 0.59, 0.67, 0.67, 0.53, 0.61, 0.83, 0.56, 0.47, 0.83, 0.68, 0.73, 0.77, 0.8, 0.9, 0.81, 0.8, 0.82, 0.76, 0.64, 0.88, 0.85, 0.62, 0.9], [1, 0, 1, 0.8, 0.68, 0.45, 0.67, 0.58, 0.68, 0.6, 0.69, 0.59, 0.54, 0.75, 0.72, 0.65, 0.72, 0.77, 0.86, 0.76, 0.7, 0.74, 0.64, 0.56, 0.74, 0.73, 0.55, 0.8], [1, 0, 0.87, 0.78, 0.61, 0.48, 0.6, 0.64, 0.65, 0.56, 0.62, 0.69, 0.55, 0.53, 0.76, 0.7, 0.76, 0.68, 0.79, 0.72, 0.72, 0.72, 0.56, 0.47, 0.65, 0.61, 0.46, 0.66], [0.96, 0, 0.87, 0.74, 0.49, 0.4, 0.52, 0.66, 0.82, 0.45, 0.62, 0.73, 0.55, 0.5, 0.83, 0.51, 0.71, 0.59, 0.68, 0.67, 0.63, 0.58, 0.36, 0.34, 0.45, 0.47, 0.32, 0.45], [0.93, 0, 0.84, 0.69, 0.46, 0.36, 0.43, 0.66, 0.79, 0.49, 0.69, 0.72, 0.58, 0.4, 0.93, 0.41, 0.58, 0.52, 0.61, 0.66, 0.63, 0.48, 0.28, 0.26, 0.32, 0.26, 0.19, 0.25], [0.92, 0, 0.79, 0.6, 0.36, 0.42, 0.42, 0.64, 0.77, 0.54, 0.69, 0.62, 0.46, 0.35, 0.92, 0.41, 0.46, 0.5, 0.54, 0.56, 0.47, 0.46, 0.18, 0.18, 0.17, 0.15, 0.1, 0.12], [0.77, 0, 0.7, 0.65, 0.53, 0.44, 0.31, 0.65, 0.73, 0.6, 0.7, 0.51, 0.42, 0.43, 0.87, 0.47, 0.35, 0.54, 0.57, 0.62, 0.43, 0.32, 0.3, 0.13, 0.18, 0.13, 0.06, 0.07], [0.44, 0, 0.24, 0.17, 0.27, 0.23, 0.36, 0.57, 0.81, 0.76, 0.67, 0.42, 0.55, 0.39, 0.81, 0.73, 0.44, 0.55, 0.64, 0.76, 0.52, 0.38, 0.38, 0.18, 0.21, 0.16, 0.07, 0.08], [0.28, 0, 0.08, 0.04, 0.23, 0.39, 0.43, 0.57, 0.75, 0.83, 0.66, 0.65, 0.75, 0.37, 0.73, 0.75, 0.44, 0.52, 0.71, 0.64, 0.54, 0.41, 0.31, 0.21, 0.17, 0.1, 0.04, 0.05], [0.15, 0, 0.04, 0.02, 0.2, 0.43, 0.43, 0.5, 0.77, 0.86, 0.67, 0.7, 0.78, 0.3, 0.7, 0.75, 0.47, 0.54, 0.61, 0.58, 0.49, 0.39, 0.25, 0.2, 0.17, 0.08, 0.05, 0.04], [0.06, 0, 0.03, 0.08, 0.23, 0.45, 0.4, 0.51, 0.86, 0.87, 0.63, 0.58, 0.82, 0.43, 0.69, 0.81, 0.37, 0.49, 0.69, 0.56, 0.49, 0.47, 0.24, 0.21, 0.19, 0.08, 0.05, 0.04], [0.03, 0, 0.02, 0.1, 0.25, 0.43, 0.4, 0.55, 0.83, 0.84, 0.6, 0.57, 0.8, 0.5, 0.63, 0.79, 0.34, 0.58, 0.66, 0.58, 0.5, 0.37, 0.22, 0.19, 0.15, 0.08, 0.04, 0.04], [0.01, 0, 0.02, 0.09, 0.2, 0.41, 0.42, 0.56, 0.73, 0.74, 0.52, 0.46, 0.78, 0.56, 0.54, 0.65, 0.34, 0.48, 0.54, 0.58, 0.41, 0.34, 0.2, 0.16, 0.15, 0.07, 0.04, 0.04], [0.14, 0, 0.14, 0.16, 0.2, 0.42, 0.4, 0.57, 0.69, 0.67, 0.45, 0.45, 0.8, 0.56, 0.46, 0.51, 0.24, 0.45, 0.51, 0.44, 0.38, 0.26, 0.2, 0.14, 0.14, 0.15, 0.06, 0.06], [0.16, 0, 0.11, 0.16, 0.19, 0.42, 0.37, 0.5, 0.63, 0.63, 0.52, 0.44, 0.87, 0.55, 0.36, 0.63, 0.59, 0.54, 0.56, 0.61, 0.72, 0.39, 0.43, 0.2, 0.26, 0.43, 0.17, 0.25], [0.12, 0, 0.05, 0.07, 0.26, 0.45, 0.46, 0.44, 0.64, 0.78, 0.58, 0.42, 0.88, 0.59, 0.44, 0.62, 0.67, 0.49, 0.55, 0.56, 0.69, 0.41, 0.37, 0.18, 0.18, 0.2, 0.07, 0.11], [0.03, 0, 0.04, 0.09, 0.16, 0.39, 0.4, 0.47, 0.63, 0.77, 0.49, 0.43, 0.86, 0.62, 0.53, 0.49, 0.69, 0.66, 0.59, 0.63, 0.55, 0.46, 0.31, 0.22, 0.2, 0.13, 0.06, 0.06], [0.03, 0, 0.03, 0.04, 0.21, 0.36, 0.34, 0.44, 0.55, 0.93, 0.48, 0.39, 0.79, 0.54, 0.48, 0.44, 0.61, 0.75, 0.45, 0.54, 0.41, 0.46, 0.22, 0.18, 0.17, 0.12, 0.06, 0.06], [0.03, 0, 0.02, 0.05, 0.2, 0.34, 0.32, 0.52, 0.66, 0.91, 0.49, 0.54, 0.76, 0.51, 0.38, 0.37, 0.68, 0.75, 0.49, 0.61, 0.49, 0.45, 0.22, 0.16, 0.11, 0.11, 0.04, 0.04], [0.03, 0, 0.02, 0.03, 0.11, 0.26, 0.22, 0.37, 0.44, 0.96, 0.49, 0.58, 0.78, 0.58, 0.41, 0.46, 0.74, 0.76, 0.45, 0.55, 0.52, 0.41, 0.18, 0.17, 0.13, 0.09, 0.05, 0.04], [0.02, 0, 0.01, 0.03, 0.08, 0.22, 0.34, 0.49, 0.46, 0.94, 0.46, 0.58, 0.81, 0.51, 0.35, 0.36, 0.56, 0.69, 0.35, 0.58, 0.6, 0.35, 0.18, 0.16, 0.1, 0.09, 0.04, 0.03], [0.02, 0, 0.02, 0.01, 0.06, 0.12, 0.17, 0.39, 0.47, 0.95, 0.49, 0.46, 0.81, 0.5, 0.33, 0.38, 0.57, 0.58, 0.35, 0.57, 0.62, 0.46, 0.19, 0.26, 0.11, 0.14, 0.08, 0.09], [0.01, 0, 0.01, 0.06, 0.11, 0.18, 0.34, 0.43, 0.48, 0.87, 0.69, 0.39, 0.8, 0.58, 0.49, 0.43, 0.77, 0.62, 0.53, 0.63, 0.74, 0.55, 0.24, 0.32, 0.2, 0.18, 0.1, 0.11], [0.01, 0, 0.03, 0.06, 0.02, 0.25, 0.45, 0.46, 0.51, 0.9, 0.78, 0.52, 0.76, 0.72, 0.57, 0.36, 0.75, 0.53, 0.68, 0.74, 0.66, 0.55, 0.27, 0.26, 0.27, 0.16, 0.08, 0.05], [0.02, 0, 0.01, 0.05, 0.13, 0.13, 0.64, 0.59, 0.5, 0.74, 0.78, 0.5, 0.73, 0.74, 0.48, 0.39, 0.66, 0.56, 0.75, 0.73, 0.51, 0.51, 0.23, 0.2, 0.24, 0.14, 0.08, 0.04], [0.01, 0, 0.03, 0.05, 0.03, 0.23, 0.73, 0.61, 0.41, 0.75, 0.8, 0.42, 0.68, 0.73, 0.51, 0.39, 0.76, 0.49, 0.77, 0.72, 0.53, 0.47, 0.23, 0.16, 0.2, 0.11, 0.06, 0.05], [0.01, 0, 0.03, 0.06, 0.09, 0.19, 0.72, 0.59, 0.38, 0.75, 0.82, 0.46, 0.48, 0.81, 0.42, 0.47, 0.8, 0.38, 0.75, 0.62, 0.57, 0.42, 0.21, 0.19, 0.19, 0.12, 0.06, 0.05], [0.01, 0, 0, 0.02, 0.07, 0.14, 0.72, 0.6, 0.31, 0.58, 0.81, 0.47, 0.42, 0.84, 0.44, 0.36, 0.62, 0.31, 0.65, 0.62, 0.61, 0.37, 0.18, 0.2, 0.16, 0.09, 0.06, 0.05], [0.24, 0, 0.21, 0.19, 0.15, 0.17, 0.72, 0.56, 0.44, 0.7, 0.81, 0.39, 0.39, 0.84, 0.4, 0.5, 0.74, 0.41, 0.72, 0.61, 0.6, 0.67, 0.6, 0.77, 1, 0.7, 0.48, 0.49], [0.35, 0, 0.25, 0.15, 0.14, 0.23, 0.66, 0.62, 0.39, 0.66, 0.81, 0.51, 0.51, 0.85, 0.54, 0.71, 0.81, 0.74, 0.83, 0.78, 0.84, 0.98, 0.9, 0.99, 1, 1, 0.75, 0.92], [0.22, 0, 0.17, 0.17, 0.17, 0.27, 0.6, 0.58, 0.54, 0.77, 0.85, 0.61, 0.59, 0.82, 0.64, 0.76, 0.81, 0.88, 0.81, 0.87, 0.82, 0.94, 0.83, 0.74, 1, 0.9, 0.67, 0.95], [0.22, 0, 0.17, 0.16, 0.09, 0.06, 0.61, 0.73, 0.51, 0.76, 0.83, 0.72, 0.59, 0.68, 0.73, 0.75, 0.77, 0.76, 0.75, 0.92, 0.78, 0.82, 0.67, 0.61, 0.81, 0.76, 0.58, 0.86], [0.07, 0, 0.03, 0.04, 0.03, 0.06, 0.53, 0.6, 0.52, 0.55, 0.78, 0.65, 0.52, 0.55, 0.83, 0.72, 0.68, 0.81, 0.68, 0.91, 0.82, 0.73, 0.6, 0.51, 0.71, 0.63, 0.48, 0.71], [0.05, 0, 0.02, 0.01, 0.12, 0.2, 0.6, 0.59, 0.49, 0.55, 0.77, 0.64, 0.54, 0.56, 0.8, 0.56, 0.56, 0.74, 0.62, 0.88, 0.87, 0.62, 0.45, 0.41, 0.45, 0.49, 0.33, 0.46], [0.07, 0, 0.01, 0.06, 0.14, 0.29, 0.57, 0.56, 0.37, 0.59, 0.76, 0.64, 0.66, 0.55, 0.66, 0.49, 0.51, 0.64, 0.54, 0.79, 0.87, 0.52, 0.32, 0.3, 0.33, 0.27, 0.21, 0.26], [0.1, 0, 0.06, 0.07, 0.14, 0.12, 0.47, 0.54, 0.37, 0.5, 0.75, 0.65, 0.65, 0.49, 0.51, 0.4, 0.44, 0.54, 0.49, 0.64, 0.81, 0.38, 0.25, 0.19, 0.2, 0.17, 0.1, 0.13], [0.04, 0, 0.02, 0.05, 0.03, 0.14, 0.37, 0.52, 0.51, 0.45, 0.73, 0.64, 0.62, 0.44, 0.49, 0.32, 0.4, 0.51, 0.43, 0.62, 0.81, 0.51, 0.42, 0.15, 0.29, 0.12, 0.08, 0.14], [0.01, 0, 0, 0.04, 0.1, 0.25, 0.4, 0.62, 0.52, 0.7, 0.7, 0.73, 0.53, 0.49, 0.64, 0.4, 0.46, 0.74, 0.55, 0.61, 0.75, 0.56, 0.55, 0.24, 0.37, 0.13, 0.09, 0.16], [0.01, 0, 0.01, 0.05, 0.04, 0.16, 0.54, 0.81, 0.65, 0.74, 0.64, 0.84, 0.54, 0.53, 0.84, 0.55, 0.43, 0.73, 0.54, 0.78, 0.67, 0.49, 0.39, 0.23, 0.25, 0.13, 0.06, 0.08], [0, 0, 0.02, 0.06, 0.09, 0.11, 0.49, 0.73, 0.66, 0.56, 0.65, 0.81, 0.57, 0.52, 0.89, 0.53, 0.4, 0.58, 0.55, 0.84, 0.6, 0.45, 0.36, 0.25, 0.23, 0.19, 0.08, 0.11], [0.01, 0, 0.01, 0.05, 0.08, 0.2, 0.41, 0.54, 0.52, 0.51, 0.55, 0.81, 0.41, 0.61, 0.94, 0.47, 0.48, 0.56, 0.59, 0.83, 0.54, 0.56, 0.42, 0.27, 0.24, 0.2, 0.08, 0.09], [0.01, 0, 0.01, 0.04, 0.1, 0.22, 0.47, 0.51, 0.55, 0.42, 0.58, 0.8, 0.38, 0.7, 0.93, 0.42, 0.33, 0.64, 0.59, 0.84, 0.38, 0.51, 0.4, 0.29, 0.23, 0.2, 0.07, 0.09], [0.01, 0, 0.01, 0.04, 0.11, 0.15, 0.3, 0.49, 0.55, 0.4, 0.47, 0.79, 0.39, 0.67, 0.92, 0.3, 0.23, 0.66, 0.5, 0.79, 0.28, 0.34, 0.29, 0.26, 0.22, 0.2, 0.06, 0.08], [0.59, 0, 0.66, 0.73, 0.78, 0.77, 0.8, 0.76, 0.68, 0.64, 0.63, 0.76, 0.58, 0.65, 0.89, 0.29, 0.32, 0.68, 0.46, 0.63, 0.4, 0.63, 0.65, 0.74, 0.98, 0.7, 0.4, 0.34], [0.83, 0, 0.96, 1, 0.95, 0.84, 0.88, 0.73, 0.68, 0.73, 0.69, 0.74, 0.54, 0.44, 0.83, 0.42, 0.41, 0.78, 0.57, 0.7, 0.66, 0.86, 0.87, 1, 1, 0.87, 0.61, 0.56], [0.94, 0, 1, 0.98, 0.7, 0.59, 0.68, 0.74, 0.62, 0.79, 0.55, 0.81, 0.48, 0.46, 0.85, 0.52, 0.47, 0.76, 0.56, 0.67, 0.5, 0.61, 0.61, 0.59, 0.72, 0.55, 0.32, 0.29], [1, 0, 1, 0.81, 0.69, 0.49, 0.65, 0.79, 0.54, 0.71, 0.55, 0.78, 0.47, 0.5, 0.9, 0.56, 0.47, 0.66, 0.61, 0.76, 0.42, 0.47, 0.36, 0.23, 0.33, 0.2, 0.12, 0.12], [1, 0, 0.87, 0.78, 0.61, 0.46, 0.52, 0.36, 0.53, 0.52, 0.53, 0.81, 0.46, 0.54, 0.93, 0.49, 0.45, 0.58, 0.56, 0.8, 0.44, 0.45, 0.31, 0.17, 0.24, 0.19, 0.1, 0.1], [0.96, 0, 0.87, 0.74, 0.5, 0.35, 0.55, 0.62, 0.48, 0.52, 0.43, 0.79, 0.4, 0.61, 0.97, 0.44, 0.43, 0.58, 0.55, 0.77, 0.57, 0.53, 0.3, 0.17, 0.23, 0.18, 0.07, 0.07], [0.93, 0, 0.84, 0.69, 0.46, 0.32, 0.42, 0.51, 0.4, 0.46, 0.53, 0.8, 0.33, 0.69, 0.92, 0.42, 0.31, 0.71, 0.51, 0.76, 0.46, 0.42, 0.29, 0.17, 0.19, 0.17, 0.07, 0.06], [0.91, 0, 0.79, 0.6, 0.34, 0.41, 0.35, 0.43, 0.51, 0.36, 0.46, 0.79, 0.26, 0.65, 0.9, 0.31, 0.28, 0.66, 0.43, 0.7, 0.34, 0.35, 0.24, 0.15, 0.2, 0.16, 0.06, 0.05], [0.77, 0, 0.7, 0.64, 0.52, 0.45, 0.4, 0.51, 0.44, 0.49, 0.38, 0.7, 0.39, 0.55, 0.86, 0.21, 0.29, 0.72, 0.41, 0.53, 0.42, 0.43, 0.41, 0.16, 0.28, 0.17, 0.08, 0.13], [0.43, 0, 0.23, 0.22, 0.18, 0.18, 0.46, 0.56, 0.49, 0.67, 0.54, 0.83, 0.42, 0.42, 0.79, 0.38, 0.42, 0.81, 0.57, 0.66, 0.39, 0.5, 0.56, 0.22, 0.36, 0.16, 0.1, 0.16], [0.28, 0, 0.09, 0.04, 0.03, 0.12, 0.51, 0.79, 0.68, 0.7, 0.6, 0.79, 0.53, 0.55, 0.79, 0.55, 0.42, 0.76, 0.58, 0.78, 0.39, 0.44, 0.38, 0.22, 0.25, 0.14, 0.06, 0.08], [0.14, 0, 0.04, 0.03, 0.08, 0.15, 0.46, 0.72, 0.67, 0.56, 0.55, 0.83, 0.52, 0.51, 0.9, 0.54, 0.39, 0.62, 0.58, 0.83, 0.36, 0.41, 0.38, 0.23, 0.24, 0.19, 0.08, 0.11], [0.06, 0, 0.01, 0.05, 0.03, 0.19, 0.44, 0.62, 0.55, 0.56, 0.4, 0.81, 0.4, 0.6, 0.98, 0.47, 0.44, 0.6, 0.57, 0.82, 0.35, 0.56, 0.42, 0.26, 0.27, 0.2, 0.08, 0.09], [0.03, 0, 0.01, 0.05, 0.11, 0.2, 0.48, 0.59, 0.59, 0.47, 0.56, 0.81, 0.37, 0.68, 0.93, 0.44, 0.29, 0.63, 0.59, 0.82, 0.27, 0.52, 0.39, 0.28, 0.23, 0.2, 0.07, 0.08], [0.01, 0, 0, 0.03, 0.11, 0.14, 0.28, 0.41, 0.56, 0.36, 0.36, 0.82, 0.27, 0.7, 0.91, 0.32, 0.25, 0.67, 0.5, 0.77, 0.24, 0.34, 0.29, 0.25, 0.21, 0.2, 0.06, 0.08], [0.22, 0, 0.24, 0.28, 0.32, 0.37, 0.36, 0.38, 0.61, 0.66, 0.71, 0.76, 0.35, 0.62, 0.89, 0.54, 0.61, 0.74, 0.54, 0.68, 0.47, 0.6, 0.56, 0.48, 0.55, 0.54, 0.34, 0.48], [0.47, 0, 0.46, 0.29, 0.33, 0.49, 0.64, 0.64, 0.7, 0.84, 0.86, 0.83, 0.75, 0.54, 0.87, 0.72, 0.81, 0.91, 0.84, 0.84, 0.88, 0.99, 0.88, 0.81, 1, 1, 0.71, 1], [0.44, 0, 0.53, 0.49, 0.42, 0.41, 0.56, 0.64, 0.67, 0.57, 0.79, 0.65, 0.87, 0.66, 0.85, 0.79, 0.81, 0.97, 0.97, 0.9, 0.89, 1, 0.95, 0.86, 1, 0.98, 0.69, 1], [0.49, 0, 0.46, 0.17, 0.44, 0.41, 0.44, 0.61, 0.58, 0.52, 0.55, 0.62, 0.91, 0.65, 0.87, 0.74, 0.7, 0.71, 0.94, 0.84, 0.73, 0.83, 0.81, 0.68, 0.86, 0.81, 0.6, 0.85], [0.29, 0, 0.23, 0.27, 0.37, 0.28, 0.41, 0.54, 0.65, 0.63, 0.47, 0.55, 0.85, 0.6, 0.83, 0.77, 0.65, 0.7, 0.89, 0.71, 0.81, 0.64, 0.61, 0.55, 0.71, 0.65, 0.49, 0.71], [0.14, 0, 0.06, 0.15, 0.18, 0.24, 0.35, 0.33, 0.51, 0.59, 0.35, 0.54, 0.74, 0.47, 0.72, 0.66, 0.51, 0.58, 0.9, 0.52, 0.83, 0.61, 0.52, 0.52, 0.5, 0.52, 0.34, 0.49], [0.11, 0, 0.02, 0.03, 0.1, 0.24, 0.26, 0.23, 0.56, 0.64, 0.4, 0.4, 0.72, 0.35, 0.62, 0.73, 0.46, 0.48, 0.91, 0.36, 0.77, 0.54, 0.47, 0.43, 0.4, 0.35, 0.24, 0.29], [0.06, 0, 0.01, 0.04, 0.09, 0.2, 0.15, 0.16, 0.64, 0.64, 0.27, 0.51, 0.78, 0.34, 0.5, 0.72, 0.35, 0.38, 0.89, 0.28, 0.78, 0.48, 0.41, 0.39, 0.33, 0.28, 0.16, 0.2], [0.02, 0, 0.02, 0.04, 0.04, 0.17, 0.19, 0.31, 0.57, 0.62, 0.35, 0.44, 0.8, 0.31, 0.46, 0.53, 0.31, 0.4, 0.74, 0.29, 0.62, 0.53, 0.54, 0.39, 0.4, 0.28, 0.11, 0.21], [0.01, 0, 0.01, 0.05, 0.07, 0.19, 0.41, 0.55, 0.55, 0.76, 0.54, 0.78, 0.83, 0.45, 0.53, 0.44, 0.44, 0.67, 0.71, 0.44, 0.58, 0.54, 0.56, 0.39, 0.42, 0.27, 0.1, 0.2], [0.01, 0, 0.02, 0.01, 0.03, 0.13, 0.52, 0.75, 0.6, 0.72, 0.58, 0.82, 0.84, 0.51, 0.79, 0.64, 0.45, 0.68, 0.66, 0.72, 0.44, 0.53, 0.39, 0.38, 0.35, 0.22, 0.08, 0.12], [0, 0, 0.02, 0.04, 0.06, 0.11, 0.47, 0.66, 0.71, 0.65, 0.52, 0.79, 0.84, 0.5, 0.85, 0.61, 0.39, 0.53, 0.62, 0.82, 0.4, 0.5, 0.35, 0.4, 0.34, 0.25, 0.08, 0.12], [0, 0, 0, 0.06, 0.07, 0.21, 0.44, 0.62, 0.47, 0.55, 0.42, 0.81, 0.78, 0.59, 0.92, 0.48, 0.44, 0.54, 0.63, 0.8, 0.39, 0.56, 0.42, 0.36, 0.35, 0.23, 0.08, 0.1], [0, 0, 0.01, 0.04, 0.09, 0.21, 0.47, 0.56, 0.6, 0.54, 0.52, 0.79, 0.7, 0.69, 0.92, 0.43, 0.3, 0.63, 0.63, 0.8, 0.32, 0.53, 0.4, 0.34, 0.31, 0.23, 0.07, 0.09], [0.01, 0, 0, 0.02, 0.12, 0.16, 0.27, 0.43, 0.56, 0.42, 0.34, 0.8, 0.64, 0.68, 0.91, 0.29, 0.24, 0.65, 0.53, 0.77, 0.25, 0.35, 0.3, 0.3, 0.28, 0.23, 0.06, 0.08], [0.14, 0, 0.12, 0.12, 0.13, 0.06, 0.23, 0.36, 0.61, 0.45, 0.38, 0.73, 0.56, 0.61, 0.87, 0.23, 0.23, 0.67, 0.46, 0.58, 0.23, 0.38, 0.27, 0.25, 0.22, 0.25, 0.08, 0.08], [0.15, 0, 0.12, 0.15, 0.08, 0.13, 0.3, 0.46, 0.54, 0.36, 0.37, 0.7, 0.7, 0.49, 0.84, 0.36, 0.41, 0.7, 0.49, 0.64, 0.33, 0.44, 0.62, 0.36, 0.51, 0.45, 0.21, 0.29], [0.11, 0, 0.07, 0.06, 0.11, 0.07, 0.39, 0.48, 0.63, 0.41, 0.47, 0.65, 0.85, 0.63, 0.8, 0.46, 0.46, 0.69, 0.66, 0.54, 0.44, 0.45, 0.49, 0.28, 0.37, 0.26, 0.11, 0.15], [0.04, 0, 0.03, 0.05, 0.07, 0.19, 0.3, 0.58, 0.6, 0.53, 0.42, 0.63, 0.88, 0.61, 0.89, 0.53, 0.39, 0.69, 0.88, 0.58, 0.52, 0.52, 0.51, 0.31, 0.36, 0.21, 0.1, 0.12], [0.04, 0, 0.02, 0.07, 0.11, 0.22, 0.32, 0.48, 0.65, 0.63, 0.4, 0.51, 0.81, 0.53, 0.84, 0.64, 0.44, 0.51, 0.9, 0.54, 0.71, 0.5, 0.39, 0.33, 0.24, 0.18, 0.09, 0.11], [0.03, 0, 0.02, 0.06, 0.06, 0.21, 0.32, 0.35, 0.52, 0.61, 0.36, 0.53, 0.65, 0.41, 0.74, 0.64, 0.4, 0.47, 0.86, 0.42, 0.8, 0.5, 0.45, 0.37, 0.22, 0.19, 0.09, 0.11], [0.03, 0, 0.01, 0.02, 0.08, 0.23, 0.27, 0.17, 0.57, 0.65, 0.34, 0.42, 0.58, 0.34, 0.62, 0.73, 0.4, 0.49, 0.9, 0.3, 0.74, 0.48, 0.43, 0.28, 0.21, 0.17, 0.11, 0.13], [0.01, 0, 0, 0.02, 0.09, 0.21, 0.15, 0.13, 0.64, 0.65, 0.15, 0.49, 0.68, 0.33, 0.49, 0.72, 0.31, 0.36, 0.89, 0.24, 0.77, 0.48, 0.41, 0.3, 0.23, 0.18, 0.11, 0.15], [0, 0, 0.01, 0.02, 0.03, 0.18, 0.2, 0.34, 0.57, 0.62, 0.37, 0.44, 0.72, 0.3, 0.4, 0.51, 0.31, 0.38, 0.75, 0.28, 0.62, 0.53, 0.54, 0.33, 0.34, 0.25, 0.11, 0.2], [0, 0, 0.01, 0.04, 0.07, 0.2, 0.41, 0.55, 0.56, 0.77, 0.54, 0.78, 0.78, 0.45, 0.54, 0.45, 0.44, 0.67, 0.73, 0.45, 0.59, 0.55, 0.56, 0.33, 0.38, 0.25, 0.11, 0.2], [0.01, 0, 0.02, 0.01, 0.03, 0.14, 0.52, 0.76, 0.6, 0.73, 0.58, 0.82, 0.81, 0.52, 0.8, 0.64, 0.45, 0.69, 0.67, 0.72, 0.44, 0.52, 0.39, 0.31, 0.27, 0.21, 0.08, 0.12], [0.01, 0, 0.02, 0.04, 0.06, 0.11, 0.47, 0.66, 0.71, 0.66, 0.53, 0.78, 0.82, 0.5, 0.86, 0.61, 0.39, 0.53, 0.62, 0.82, 0.39, 0.49, 0.34, 0.3, 0.25, 0.24, 0.08, 0.12], [0.01, 0, 0, 0.06, 0.07, 0.22, 0.44, 0.62, 0.47, 0.54, 0.43, 0.81, 0.76, 0.58, 0.93, 0.48, 0.44, 0.53, 0.64, 0.8, 0.4, 0.55, 0.43, 0.27, 0.27, 0.22, 0.08, 0.11], [0, 0, 0.01, 0.04, 0.1, 0.22, 0.47, 0.56, 0.61, 0.54, 0.51, 0.79, 0.69, 0.69, 0.92, 0.44, 0.3, 0.62, 0.63, 0.81, 0.32, 0.52, 0.4, 0.28, 0.24, 0.21, 0.07, 0.09], [0.02, 0, 0.02, 0.03, 0.12, 0.16, 0.28, 0.43, 0.56, 0.44, 0.3, 0.79, 0.63, 0.68, 0.91, 0.29, 0.24, 0.64, 0.53, 0.77, 0.27, 0.33, 0.3, 0.25, 0.23, 0.21, 0.06, 0.08], [0.7, 0, 0.75, 0.8, 0.82, 0.75, 0.62, 0.75, 0.79, 0.87, 0.91, 0.84, 0.73, 0.71, 0.91, 0.27, 0.4, 0.7, 0.53, 0.61, 0.42, 0.5, 0.37, 0.32, 0.25, 0.25, 0.1, 0.1], [0.93, 0, 1, 1, 0.89, 0.99, 1, 1, 0.91, 0.95, 1, 0.98, 0.83, 0.71, 0.97, 0.78, 0.71, 0.75, 0.81, 0.86, 0.86, 0.83, 0.72, 0.55, 0.61, 0.48, 0.24, 0.33], [0.92, 0, 0.86, 1, 1, 1, 0.93, 0.68, 0.95, 1, 1, 1, 0.76, 0.72, 0.93, 0.84, 0.71, 0.81, 0.84, 0.84, 0.8, 0.89, 0.74, 0.66, 0.72, 0.51, 0.33, 0.44], [0.89, 0, 0.91, 0.98, 0.98, 0.99, 0.91, 0.93, 0.83, 1, 0.89, 0.95, 0.74, 0.82, 0.81, 0.89, 0.73, 0.76, 0.79, 0.9, 0.76, 0.86, 0.63, 0.59, 0.67, 0.47, 0.31, 0.37], [0.8, 0, 0.77, 0.58, 0.97, 0.93, 0.92, 0.83, 0.79, 0.94, 0.87, 0.89, 0.86, 0.9, 0.94, 0.85, 0.73, 0.66, 0.75, 0.9, 0.81, 0.84, 0.7, 0.59, 0.63, 0.43, 0.27, 0.36], [0.75, 0, 0.85, 0.93, 0.92, 0.78, 0.8, 0.88, 0.85, 0.91, 0.93, 0.87, 0.88, 0.81, 0.98, 0.75, 0.81, 0.72, 0.79, 0.89, 0.76, 0.89, 0.63, 0.51, 0.6, 0.41, 0.28, 0.32], [0.72, 0, 0.75, 0.8, 0.73, 0.91, 0.88, 0.76, 0.97, 0.95, 0.81, 0.92, 0.89, 0.87, 1, 0.85, 0.78, 0.8, 0.72, 0.85, 0.72, 0.7, 0.51, 0.44, 0.53, 0.38, 0.21, 0.26], [0.76, 0, 0.83, 0.88, 0.91, 0.88, 0.93, 0.93, 0.85, 0.91, 0.97, 0.81, 0.85, 0.86, 1, 0.81, 0.79, 0.83, 0.76, 0.78, 0.61, 0.72, 0.51, 0.4, 0.5, 0.36, 0.18, 0.24], [0.72, 0, 0.79, 0.92, 0.87, 0.72, 0.8, 0.91, 0.78, 0.85, 0.98, 0.74, 0.81, 0.89, 0.91, 0.7, 0.8, 0.79, 0.85, 0.82, 0.67, 0.74, 0.48, 0.39, 0.43, 0.31, 0.17, 0.25], [0.7, 0, 0.7, 0.9, 0.98, 0.9, 0.86, 0.88, 0.85, 0.93, 0.84, 0.68, 0.79, 0.97, 0.85, 0.88, 0.82, 0.9, 0.82, 0.78, 0.7, 0.75, 0.5, 0.46, 0.46, 0.3, 0.16, 0.34], [0.7, 0, 0.7, 0.78, 0.7, 0.76, 0.74, 0.83, 0.95, 0.82, 0.91, 0.68, 0.86, 0.85, 0.89, 0.91, 0.83, 0.91, 0.88, 0.72, 0.62, 0.69, 0.42, 0.39, 0.38, 0.25, 0.14, 0.28], [0.84, 0, 0.81, 0.87, 0.87, 0.7, 0.91, 0.84, 0.96, 0.91, 0.91, 0.75, 0.85, 0.92, 0.77, 0.82, 0.8, 0.8, 0.73, 0.74, 0.72, 0.65, 0.42, 0.42, 0.34, 0.21, 0.14, 0.25], [0.93, 0, 0.84, 0.72, 0.82, 0.82, 0.84, 0.93, 0.91, 0.93, 0.87, 0.54, 0.78, 0.87, 0.87, 0.85, 0.73, 0.86, 0.74, 0.81, 0.66, 0.66, 0.39, 0.34, 0.31, 0.2, 0.1, 0.21], [0.87, 0, 0.66, 0.87, 0.88, 0.79, 0.77, 0.87, 0.84, 0.84, 0.85, 0.58, 0.77, 0.8, 0.99, 0.92, 0.71, 0.97, 0.82, 0.81, 0.69, 0.66, 0.36, 0.31, 0.27, 0.18, 0.11, 0.19], [0.64, 0, 0.85, 0.94, 0.88, 0.56, 0.87, 0.77, 0.77, 0.91, 0.86, 0.76, 0.85, 0.69, 1, 0.73, 0.67, 0.95, 0.85, 0.8, 0.71, 0.52, 0.36, 0.3, 0.26, 0.17, 0.09, 0.17], [0.7, 0, 0.74, 0.82, 0.93, 0.87, 0.91, 0.91, 0.94, 0.84, 0.75, 0.88, 0.97, 0.79, 0.93, 0.85, 0.75, 0.95, 0.86, 0.85, 0.7, 0.54, 0.65, 0.7, 0.74, 0.33, 0.16, 0.26], [0.75, 0, 0.84, 0.84, 0.73, 0.92, 0.96, 0.97, 1, 0.95, 0.8, 0.89, 0.94, 0.93, 0.89, 0.87, 0.91, 0.99, 0.86, 0.96, 0.84, 0.72, 0.64, 0.67, 0.71, 0.38, 0.15, 0.29], [0.86, 0, 0.84, 0.87, 0.66, 0.9, 0.84, 0.95, 0.97, 0.82, 0.89, 0.85, 0.81, 0.92, 0.78, 0.85, 1, 1, 0.89, 0.92, 0.77, 0.77, 0.53, 0.59, 0.54, 0.31, 0.15, 0.29], [0.79, 0, 0.75, 0.85, 0.93, 0.92, 0.94, 0.98, 0.93, 0.68, 0.91, 0.74, 0.75, 0.9, 0.98, 0.93, 0.95, 1, 0.9, 0.9, 0.82, 0.72, 0.5, 0.57, 0.54, 0.24, 0.12, 0.22], [0.78, 0, 0.77, 0.8, 0.74, 0.84, 0.85, 0.86, 0.84, 0.79, 0.79, 0.74, 0.77, 0.95, 0.93, 1, 0.93, 0.96, 0.88, 0.96, 0.9, 0.72, 0.47, 0.47, 0.42, 0.2, 0.09, 0.17], [0.77, 0, 0.65, 0.64, 0.72, 0.65, 0.66, 0.85, 0.98, 0.62, 0.82, 0.78, 0.68, 0.94, 0.92, 1, 0.98, 1, 0.9, 0.89, 0.89, 0.72, 0.5, 0.38, 0.35, 0.15, 0.08, 0.14], [0.86, 0, 0.79, 0.77, 0.82, 0.78, 0.74, 0.82, 0.99, 0.84, 0.92, 0.73, 0.8, 0.96, 0.79, 0.92, 0.94, 1, 0.89, 0.89, 0.87, 0.73, 0.48, 0.32, 0.28, 0.13, 0.07, 0.11], [0.81, 0, 0.58, 0.53, 0.59, 0.72, 0.75, 0.83, 0.94, 0.9, 0.86, 0.64, 0.71, 0.93, 0.71, 0.91, 0.78, 0.9, 0.87, 0.89, 0.78, 0.77, 0.45, 0.3, 0.24, 0.11, 0.05, 0.09], [0.79, 0, 0.61, 0.7, 0.81, 0.8, 0.68, 0.81, 0.89, 0.88, 0.83, 0.68, 0.8, 0.93, 0.81, 0.91, 0.85, 1, 0.93, 0.92, 0.9, 0.78, 0.5, 0.34, 0.37, 0.23, 0.14, 0.27], [0.84, 0, 0.72, 0.73, 0.69, 0.72, 0.52, 0.74, 0.75, 0.9, 0.85, 0.63, 0.99, 0.95, 0.89, 1, 1, 1, 1, 0.88, 0.99, 0.78, 0.63, 0.51, 0.57, 0.46, 0.26, 0.48], [0.83, 0, 0.61, 0.73, 0.81, 0.77, 0.7, 0.83, 0.95, 0.87, 0.81, 0.74, 0.79, 0.92, 0.94, 1, 1, 1, 1, 0.88, 0.95, 0.9, 0.61, 0.5, 0.43, 0.4, 0.21, 0.42], [0.85, 0, 0.71, 0.78, 0.56, 0.75, 0.72, 0.74, 0.89, 0.84, 0.86, 0.73, 0.8, 0.83, 0.8, 1, 0.98, 1, 1, 0.89, 0.99, 0.84, 0.56, 0.54, 0.39, 0.35, 0.2, 0.39], [0.9, 0, 0.67, 0.74, 0.72, 0.65, 0.63, 0.79, 0.87, 0.76, 0.9, 0.69, 0.86, 0.77, 0.85, 0.84, 0.82, 1, 1, 0.97, 1, 0.93, 0.57, 0.47, 0.35, 0.3, 0.18, 0.36], [0.85, 0, 0.71, 0.74, 0.73, 0.62, 0.59, 0.82, 0.8, 0.75, 0.85, 0.68, 0.91, 0.86, 0.84, 0.89, 0.94, 0.93, 1, 0.9, 1, 0.87, 0.61, 0.47, 0.35, 0.32, 0.19, 0.33], [0.81, 0, 0.51, 0.71, 0.76, 0.56, 0.75, 0.85, 0.93, 0.82, 0.87, 0.74, 0.9, 0.8, 0.81, 0.83, 0.96, 0.95, 1, 0.85, 0.99, 0.96, 0.63, 0.46, 0.37, 0.31, 0.19, 0.33], [0.89, 0, 0.7, 0.8, 0.77, 0.78, 0.8, 0.65, 0.85, 0.72, 0.85, 0.76, 0.92, 0.9, 0.84, 0.77, 0.93, 0.96, 1, 0.92, 0.98, 0.95, 0.63, 0.5, 0.44, 0.47, 0.28, 0.38], [0.85, 0, 0.97, 0.99, 0.87, 0.95, 1, 0.76, 0.86, 0.86, 0.99, 0.82, 0.97, 0.9, 0.81, 0.97, 0.86, 0.95, 0.99, 0.92, 0.99, 0.83, 0.65, 0.48, 0.58, 0.95, 0.81, 1], [0.87, 0, 0.86, 1, 1, 0.98, 0.9, 0.84, 0.91, 0.95, 0.99, 0.79, 0.89, 0.85, 0.69, 1, 0.84, 0.92, 0.96, 0.87, 0.78, 0.8, 0.73, 0.57, 0.5, 1, 0.81, 1], [0.86, 0, 0.87, 0.96, 0.95, 0.98, 0.89, 0.75, 0.86, 0.86, 0.87, 0.79, 0.82, 0.86, 0.85, 0.99, 0.86, 0.83, 0.85, 0.9, 0.81, 0.84, 0.71, 0.58, 0.49, 1, 0.76, 0.92], [0.82, 0, 0.73, 0.67, 0.95, 0.9, 0.89, 0.84, 0.74, 0.62, 0.71, 0.8, 0.78, 0.84, 0.88, 0.81, 0.85, 0.81, 0.86, 0.94, 0.89, 0.81, 0.7, 0.6, 0.47, 1, 0.69, 0.83], [0.83, 0, 0.81, 0.89, 0.88, 0.75, 0.78, 0.83, 0.94, 0.61, 0.78, 0.75, 0.82, 0.73, 0.93, 0.93, 0.8, 0.79, 0.9, 1, 0.84, 0.8, 0.68, 0.56, 0.42, 1, 0.69, 0.69], [0.82, 0, 0.77, 0.81, 0.72, 0.89, 0.87, 0.87, 0.86, 0.8, 0.83, 0.87, 0.92, 0.88, 0.76, 0.85, 0.78, 0.92, 0.89, 0.95, 0.87, 0.79, 0.64, 0.54, 0.35, 0.89, 0.56, 0.6], [0.78, 0, 0.79, 0.86, 0.9, 0.84, 0.88, 0.89, 0.84, 0.59, 0.95, 0.76, 0.81, 0.87, 0.74, 0.81, 0.87, 0.85, 0.98, 0.96, 0.84, 0.84, 0.65, 0.49, 0.32, 0.81, 0.5, 0.51], [0.71, 0, 0.77, 0.9, 0.86, 0.58, 0.8, 0.87, 0.76, 0.76, 0.96, 0.76, 0.78, 0.87, 0.73, 0.84, 0.89, 0.88, 0.96, 0.92, 0.92, 0.87, 0.63, 0.53, 0.37, 0.8, 0.47, 0.47], [0.8, 0, 0.75, 0.9, 0.97, 0.87, 0.87, 0.79, 0.92, 0.67, 0.89, 0.7, 0.85, 0.94, 0.78, 0.78, 0.97, 0.85, 0.98, 0.96, 1, 0.83, 0.67, 0.58, 0.48, 0.73, 0.44, 0.46], [0.79, 0, 0.74, 0.81, 0.64, 0.75, 0.68, 0.81, 0.88, 0.7, 0.78, 0.79, 0.91, 0.92, 0.76, 0.77, 0.92, 0.84, 0.92, 0.89, 0.95, 0.82, 0.65, 0.5, 0.46, 0.65, 0.34, 0.34], [0.89, 0, 0.8, 0.89, 0.89, 0.7, 0.9, 0.91, 0.93, 0.82, 0.81, 0.81, 0.87, 0.84, 0.81, 0.74, 0.95, 0.92, 1, 0.92, 0.91, 0.87, 0.67, 0.53, 0.42, 0.61, 0.31, 0.29], [0.95, 0, 0.83, 0.74, 0.83, 0.81, 0.82, 0.83, 0.8, 0.82, 0.91, 0.7, 0.88, 0.84, 0.86, 0.81, 0.77, 0.89, 0.97, 0.81, 0.87, 0.84, 0.6, 0.46, 0.37, 0.49, 0.27, 0.25], [0.84, 0, 0.66, 0.84, 0.85, 0.78, 0.79, 0.84, 0.81, 0.63, 0.72, 0.58, 0.86, 0.8, 0.85, 0.86, 0.91, 0.92, 0.91, 0.81, 0.85, 0.87, 0.64, 0.48, 0.32, 0.48, 0.22, 0.22], [0.61, 0, 0.82, 0.91, 0.85, 0.61, 0.86, 0.82, 0.8, 0.73, 0.86, 0.7, 0.82, 0.75, 0.75, 0.77, 0.89, 0.98, 0.82, 0.85, 0.84, 0.92, 0.59, 0.43, 0.29, 0.44, 0.19, 0.2], [0.77, 0, 0.63, 0.86, 0.85, 0.7, 0.79, 0.86, 0.98, 0.88, 0.88, 0.65, 0.81, 0.76, 0.78, 0.68, 0.86, 0.85, 0.88, 0.86, 0.86, 0.94, 0.67, 0.45, 0.27, 0.46, 0.21, 0.18], [0.75, 0, 0.76, 0.88, 0.77, 0.74, 0.86, 0.92, 0.93, 0.92, 0.66, 0.84, 0.93, 0.98, 0.89, 0.84, 0.9, 0.97, 0.92, 0.92, 0.96, 0.93, 0.74, 0.64, 0.57, 0.59, 0.3, 0.37], [0.88, 0, 0.84, 0.86, 0.83, 0.79, 0.77, 0.93, 0.83, 0.95, 0.85, 0.75, 0.95, 0.96, 0.86, 0.74, 0.98, 0.94, 0.91, 1, 0.92, 1, 0.77, 0.62, 0.77, 0.66, 0.37, 0.53], [0.79, 0, 0.65, 0.72, 0.77, 0.77, 0.83, 0.96, 0.84, 1, 0.88, 0.7, 0.77, 0.88, 0.83, 0.87, 0.98, 0.98, 0.88, 1, 0.96, 1, 0.85, 0.6, 0.79, 0.6, 0.38, 0.45], [0.78, 0, 0.69, 0.7, 0.51, 0.71, 0.82, 0.86, 0.91, 0.88, 0.77, 0.74, 0.75, 0.86, 0.83, 0.98, 0.92, 0.89, 0.9, 1, 0.93, 0.97, 0.88, 0.63, 0.65, 0.57, 0.36, 0.46], [0.76, 0, 0.53, 0.56, 0.64, 0.54, 0.67, 0.87, 0.87, 0.79, 0.78, 0.76, 0.72, 0.98, 0.74, 0.98, 1, 0.91, 0.81, 1, 1, 1, 0.81, 0.57, 0.63, 0.52, 0.34, 0.41], [0.83, 0, 0.73, 0.75, 0.8, 0.73, 0.61, 0.84, 0.79, 0.74, 0.87, 0.67, 0.71, 0.9, 0.83, 0.89, 1, 1, 0.86, 0.99, 0.97, 0.99, 0.79, 0.55, 0.61, 0.48, 0.29, 0.35], [0.77, 0, 0.67, 0.75, 0.72, 0.58, 0.65, 0.65, 0.7, 0.82, 0.76, 0.68, 0.86, 0.95, 0.84, 0.87, 0.89, 0.91, 0.91, 1, 1, 0.97, 0.8, 0.5, 0.63, 0.46, 0.28, 0.33], [0.69, 0, 0.54, 0.7, 0.71, 0.59, 0.58, 0.64, 0.89, 0.88, 0.75, 0.66, 0.92, 0.88, 0.82, 0.88, 0.92, 0.94, 0.89, 0.95, 1, 1, 0.8, 0.52, 0.57, 0.41, 0.26, 0.32], [0.8, 0, 0.73, 0.74, 0.66, 0.52, 0.59, 0.7, 0.79, 0.83, 0.77, 0.73, 0.95, 0.81, 0.86, 0.88, 0.95, 1, 0.87, 1, 1, 0.97, 0.81, 0.52, 0.6, 0.48, 0.26, 0.38], [0.78, 0, 0.51, 0.71, 0.74, 0.65, 0.57, 0.78, 0.85, 0.89, 0.82, 0.51, 0.93, 0.7, 0.8, 0.84, 0.91, 0.96, 0.84, 0.99, 1, 0.95, 0.8, 0.51, 0.52, 0.4, 0.24, 0.34], [0.78, 0, 0.61, 0.74, 0.63, 0.66, 0.72, 0.84, 0.85, 0.84, 0.89, 0.66, 0.92, 0.6, 0.8, 0.82, 0.94, 0.88, 0.88, 0.99, 0.93, 0.97, 0.71, 0.47, 0.5, 0.38, 0.22, 0.27], [0.81, 0, 0.2, 0.76, 0.71, 0.5, 0.64, 0.72, 0.8, 0.84, 0.79, 0.65, 0.92, 0.77, 0.89, 0.65, 0.91, 0.98, 0.91, 0.95, 0.89, 0.9, 0.72, 0.47, 0.44, 0.32, 0.18, 0.23], [0.81, 0, 0.72, 0.77, 0.74, 0.57, 0.61, 0.74, 0.66, 0.76, 0.84, 0.67, 0.95, 0.79, 0.87, 0.74, 0.91, 0.98, 0.99, 1, 0.99, 0.98, 0.66, 0.48, 0.38, 0.34, 0.18, 0.23], [0.77, 0, 0.52, 0.64, 0.71, 0.52, 0.68, 0.84, 0.9, 0.83, 0.79, 0.6, 0.89, 0.83, 0.74, 0.83, 0.86, 0.97, 0.82, 1, 1, 0.93, 0.66, 0.42, 0.41, 0.36, 0.15, 0.23], [0.89, 0, 0.76, 0.81, 0.83, 0.64, 0.78, 0.97, 0.9, 0.88, 0.8, 0.72, 0.94, 0.9, 0.85, 0.78, 0.82, 0.97, 0.93, 0.97, 1, 0.96, 0.77, 0.73, 0.75, 0.43, 0.19, 0.3], [0.91, 0, 0.99, 0.98, 0.76, 0.87, 1, 1, 1, 0.94, 0.96, 0.81, 0.98, 0.93, 0.89, 0.86, 0.87, 0.99, 0.92, 0.96, 0.99, 0.91, 0.76, 0.73, 0.73, 0.55, 0.25, 0.37], [0.82, 0, 0.88, 1, 0.96, 0.91, 0.91, 0.86, 0.85, 0.97, 0.98, 0.81, 0.95, 0.88, 0.93, 0.88, 0.88, 0.89, 0.91, 0.97, 1, 0.94, 0.74, 0.64, 0.68, 0.6, 0.32, 0.48], [0.85, 0, 0.93, 1, 1, 0.94, 0.82, 0.98, 1, 1, 0.94, 0.81, 0.78, 0.85, 0.88, 0.77, 0.89, 0.87, 0.94, 1, 0.89, 0.96, 0.82, 0.59, 0.71, 0.51, 0.33, 0.44], [0.81, 0, 0.84, 0.84, 0.84, 0.9, 0.86, 0.94, 0.89, 0.86, 0.68, 0.77, 0.89, 0.87, 0.87, 0.83, 0.78, 0.87, 0.9, 1, 0.89, 0.97, 0.83, 0.56, 0.59, 0.43, 0.32, 0.37], [0.84, 0, 0.81, 0.89, 0.86, 0.78, 0.76, 0.88, 0.94, 0.8, 0.66, 0.8, 0.9, 0.83, 0.92, 0.78, 0.95, 0.93, 0.83, 0.97, 0.86, 0.91, 0.75, 0.53, 0.59, 0.46, 0.37, 0.35], [0.83, 0, 0.67, 0.71, 0.71, 0.88, 0.84, 0.59, 0.84, 0.79, 0.78, 0.85, 0.89, 0.8, 0.93, 0.86, 0.89, 0.95, 0.81, 0.95, 0.85, 0.83, 0.71, 0.56, 0.54, 0.43, 0.38, 0.31], [0.82, 0, 0.85, 0.86, 0.87, 0.87, 0.9, 0.85, 0.98, 0.78, 0.83, 0.82, 0.87, 0.81, 0.81, 0.91, 0.85, 0.98, 0.91, 0.99, 0.96, 0.81, 0.74, 0.55, 0.56, 0.41, 0.51, 0.31], [0.68, 0, 0.73, 0.89, 0.87, 0.8, 0.74, 0.51, 0.9, 0.76, 0.92, 0.84, 0.84, 0.76, 0.91, 0.84, 0.86, 0.97, 0.88, 0.97, 0.91, 0.87, 0.77, 0.58, 0.53, 0.42, 0.54, 0.31], [0.8, 0, 0.79, 0.92, 0.96, 0.81, 0.89, 0.73, 0.89, 0.88, 0.94, 0.86, 0.93, 0.83, 0.98, 0.79, 0.91, 1, 0.95, 0.86, 0.88, 0.79, 0.8, 0.53, 0.55, 0.45, 0.49, 0.42], [0.78, 0, 0.76, 0.85, 0.72, 0.56, 0.93, 0.9, 0.83, 0.78, 0.84, 0.8, 1, 0.8, 0.91, 0.84, 0.82, 0.99, 0.93, 0.86, 0.88, 0.87, 0.77, 0.53, 0.5, 0.3, 0.5, 0.31], [0.9, 0, 0.84, 0.88, 0.81, 0.73, 0.88, 0.77, 0.88, 0.79, 0.77, 0.74, 0.98, 0.79, 0.68, 0.67, 0.86, 0.92, 0.81, 0.9, 0.86, 0.75, 0.67, 0.56, 0.45, 0.27, 0.47, 0.24], [0.98, 0, 0.86, 0.69, 0.82, 0.81, 0.78, 0.75, 0.91, 0.76, 0.78, 0.78, 0.96, 0.83, 0.69, 0.76, 0.86, 0.74, 0.79, 0.81, 0.74, 0.75, 0.63, 0.49, 0.45, 0.27, 0.43, 0.22], [0.87, 0, 0.72, 0.79, 0.79, 0.73, 0.81, 0.77, 0.93, 0.73, 0.72, 0.73, 0.76, 0.71, 0.65, 0.69, 0.81, 0.94, 0.8, 0.85, 0.82, 0.73, 0.53, 0.49, 0.34, 0.24, 0.41, 0.18], [0.6, 0, 0.78, 0.84, 0.76, 0.52, 0.71, 0.74, 0.86, 0.83, 0.82, 0.81, 0.83, 0.69, 0.84, 0.83, 0.83, 0.92, 0.82, 0.93, 0.86, 0.73, 0.56, 0.5, 0.37, 0.23, 0.36, 0.17], [0.79, 0, 0.7, 0.71, 0.75, 0.64, 0.75, 0.77, 0.84, 0.86, 0.87, 0.7, 0.84, 0.63, 0.78, 0.8, 0.74, 0.96, 0.87, 0.9, 0.8, 0.73, 0.56, 0.47, 0.33, 0.22, 0.32, 0.16], [0.79, 0, 0.71, 0.72, 0.75, 0.77, 0.78, 0.79, 0.86, 0.86, 0.85, 0.72, 0.88, 0.69, 0.93, 0.81, 0.9, 0.93, 0.93, 0.96, 0.83, 0.96, 0.63, 0.59, 0.59, 0.46, 0.4, 0.39], [0.91, 0, 0.87, 0.81, 0.67, 0.78, 0.8, 0.76, 0.82, 0.76, 0.91, 0.75, 0.87, 0.86, 0.99, 0.86, 0.99, 0.98, 0.94, 0.98, 0.83, 1, 0.65, 0.54, 0.69, 0.39, 0.4, 0.42], [0.8, 0, 0.51, 0.72, 0.72, 0.77, 0.82, 0.74, 0.83, 0.75, 0.88, 0.78, 0.87, 0.97, 0.96, 0.86, 0.98, 0.86, 0.9, 0.98, 0.85, 0.98, 0.57, 0.54, 0.61, 0.32, 0.36, 0.3], [0.81, 0, 0.67, 0.76, 0.77, 0.74, 0.84, 0.7, 0.87, 0.76, 0.91, 0.79, 0.8, 0.98, 0.84, 0.79, 0.95, 0.91, 0.92, 1, 0.87, 0.96, 0.59, 0.56, 0.55, 0.32, 0.34, 0.33], [0.79, 0, 0.66, 0.78, 0.63, 0.54, 0.64, 0.6, 0.73, 0.8, 0.95, 0.78, 0.78, 1, 0.67, 0.85, 0.95, 0.92, 0.86, 0.96, 0.88, 0.95, 0.58, 0.58, 0.64, 0.31, 0.32, 0.29], [0.83, 0, 0.76, 0.8, 0.76, 0.69, 0.69, 0.58, 0.85, 0.69, 0.91, 0.75, 0.68, 1, 0.77, 0.85, 0.87, 0.94, 0.93, 0.99, 0.95, 0.88, 0.49, 0.53, 0.53, 0.28, 0.29, 0.29], [0.74, 0, 0.69, 0.78, 0.74, 0.56, 0.68, 0.59, 0.78, 0.79, 0.84, 0.73, 0.8, 1, 0.75, 0.78, 0.9, 0.93, 0.88, 1, 1, 0.86, 0.53, 0.5, 0.51, 0.27, 0.25, 0.28], [0.66, 0, 0.56, 0.71, 0.7, 0.59, 0.66, 0.7, 0.82, 0.66, 0.79, 0.68, 0.77, 1, 0.83, 0.79, 0.89, 0.81, 0.83, 0.94, 0.86, 0.91, 0.6, 0.54, 0.49, 0.33, 0.26, 0.32], [0.76, 0, 0.71, 0.72, 0.63, 0.55, 0.77, 0.79, 0.76, 0.76, 0.81, 0.66, 0.87, 1, 0.94, 0.98, 0.94, 0.93, 0.87, 0.91, 0.88, 0.9, 0.63, 0.6, 0.6, 0.49, 0.35, 0.47], [0.72, 0, 0.44, 0.61, 0.67, 0.63, 0.64, 0.58, 0.87, 0.81, 0.71, 0.65, 0.77, 0.93, 0.92, 0.81, 0.85, 0.99, 0.91, 0.94, 0.81, 0.85, 0.65, 0.5, 0.57, 0.4, 0.28, 0.41], [0.75, 0, 0.61, 0.57, 0.61, 0.67, 0.54, 0.67, 0.78, 0.85, 0.57, 0.66, 0.67, 0.84, 0.9, 0.78, 0.89, 0.98, 0.85, 0.99, 0.79, 0.83, 0.68, 0.49, 0.6, 0.34, 0.26, 0.39], [0.78, 0, 0.5, 0.6, 0.53, 0.5, 0.49, 0.64, 0.73, 0.78, 0.63, 0.69, 0.72, 0.78, 0.77, 0.82, 0.82, 0.96, 0.79, 0.96, 0.78, 0.82, 0.72, 0.42, 0.43, 0.38, 0.22, 0.35], [0.79, 0, 0.69, 0.63, 0.59, 0.56, 0.5, 0.57, 0.76, 0.76, 0.53, 0.74, 0.81, 0.83, 0.8, 0.86, 0.94, 0.9, 0.84, 0.92, 0.82, 0.79, 0.68, 0.41, 0.5, 0.34, 0.21, 0.33], [0.76, 0, 0.57, 0.58, 0.59, 0.49, 0.72, 0.72, 0.82, 0.79, 0.68, 0.72, 0.78, 0.89, 0.79, 0.83, 0.82, 0.97, 0.86, 0.97, 0.86, 0.78, 0.68, 0.46, 0.52, 0.36, 0.23, 0.3], [0.9, 0, 0.78, 0.88, 0.84, 0.74, 0.67, 0.83, 0.88, 0.89, 0.89, 0.74, 0.94, 0.9, 0.81, 0.73, 0.83, 0.84, 0.8, 0.95, 0.83, 0.8, 0.72, 0.71, 0.77, 0.46, 0.24, 0.35], [0.92, 0, 1, 1, 0.96, 1, 1, 1, 0.94, 0.95, 1, 0.86, 0.93, 0.93, 0.94, 0.82, 0.8, 0.98, 0.72, 0.76, 0.8, 0.77, 0.77, 0.66, 0.74, 0.51, 0.27, 0.42], [0.79, 0, 0.86, 0.98, 0.97, 1, 0.94, 0.84, 0.88, 0.95, 0.98, 0.82, 0.97, 0.9, 0.93, 0.82, 0.78, 0.99, 0.69, 0.8, 0.71, 0.86, 0.75, 0.6, 0.62, 0.56, 0.28, 0.42], [0.84, 0, 0.92, 0.99, 0.99, 1, 0.87, 0.88, 1, 1, 0.92, 0.84, 0.99, 0.86, 0.98, 0.82, 0.72, 0.87, 0.68, 0.73, 0.77, 0.81, 0.7, 0.54, 0.61, 0.48, 0.28, 0.34], [0.82, 0, 0.83, 0.86, 0.88, 0.93, 0.87, 0.93, 0.8, 0.81, 0.76, 0.83, 0.94, 0.86, 0.91, 0.76, 0.86, 0.89, 0.75, 0.74, 0.68, 0.69, 0.7, 0.52, 0.55, 0.39, 0.25, 0.3], [0.85, 0, 0.82, 0.87, 0.55, 0.81, 0.87, 0.9, 0.92, 0.82, 0.75, 0.89, 0.85, 0.85, 0.96, 0.64, 0.75, 0.83, 0.75, 0.71, 0.66, 0.72, 0.62, 0.48, 0.56, 0.37, 0.31, 0.3], [0.84, 0, 0.71, 0.82, 0.78, 0.86, 0.85, 0.82, 0.85, 0.78, 0.73, 0.81, 0.79, 0.78, 0.9, 0.82, 0.72, 0.81, 0.69, 0.72, 0.6, 0.6, 0.52, 0.42, 0.46, 0.38, 0.37, 0.24], [0.83, 0, 0.85, 0.93, 1, 0.98, 0.9, 0.91, 0.96, 0.82, 0.85, 0.82, 0.82, 0.79, 0.82, 0.74, 0.77, 0.79, 0.79, 0.77, 0.68, 0.58, 0.48, 0.47, 0.44, 0.29, 0.45, 0.21], [0.7, 0, 0.7, 0.78, 0.87, 0.98, 0.91, 0.64, 0.81, 0.83, 0.89, 0.9, 0.86, 0.73, 0.84, 0.81, 0.78, 0.71, 0.69, 0.73, 0.58, 0.56, 0.55, 0.5, 0.47, 0.3, 0.5, 0.27], [0.8, 0, 0.75, 0.84, 0.96, 0.92, 0.84, 0.73, 0.79, 0.84, 0.88, 0.77, 0.91, 0.83, 0.89, 1, 0.98, 0.69, 0.87, 0.82, 0.69, 0.57, 0.62, 0.59, 0.56, 0.44, 0.46, 0.45], [0.81, 0, 0.79, 0.84, 0.72, 0.86, 0.83, 0.76, 0.77, 0.69, 0.85, 0.79, 0.9, 0.78, 0.71, 0.89, 0.91, 0.73, 0.94, 0.69, 0.71, 0.72, 0.67, 0.58, 0.47, 0.39, 0.47, 0.4], [0.9, 0, 0.83, 0.89, 0.89, 0.7, 0.91, 0.63, 0.91, 0.89, 0.73, 0.77, 0.92, 0.79, 0.6, 0.83, 0.82, 0.67, 0.91, 0.65, 0.74, 0.68, 0.57, 0.62, 0.37, 0.33, 0.45, 0.35], [0.97, 0, 0.87, 0.72, 0.83, 0.82, 0.77, 0.75, 0.88, 0.76, 0.67, 0.79, 0.94, 0.69, 0.73, 0.83, 0.74, 0.66, 0.86, 0.62, 0.78, 0.73, 0.52, 0.54, 0.34, 0.3, 0.4, 0.34], [0.85, 0, 0.67, 0.77, 0.71, 0.79, 0.82, 0.75, 0.8, 0.68, 0.71, 0.76, 0.96, 0.66, 0.77, 0.84, 0.7, 0.65, 0.81, 0.62, 0.8, 0.61, 0.58, 0.51, 0.32, 0.31, 0.39, 0.3], [0.64, 0, 0.77, 0.83, 0.62, 0.65, 0.66, 0.71, 0.87, 0.82, 0.72, 0.79, 0.97, 0.66, 0.71, 0.88, 0.69, 0.62, 0.88, 0.58, 0.77, 0.69, 0.56, 0.49, 0.36, 0.3, 0.37, 0.31], [0.79, 0, 0.69, 0.76, 0.84, 0.8, 0.76, 0.78, 0.83, 0.82, 0.71, 0.75, 0.98, 0.57, 0.63, 0.81, 0.71, 0.67, 0.94, 0.62, 0.76, 0.72, 0.46, 0.5, 0.35, 0.33, 0.36, 0.31], [0.8, 0, 0.71, 0.73, 0.67, 0.78, 0.8, 0.79, 0.8, 0.84, 0.77, 0.77, 0.91, 0.75, 0.78, 0.86, 0.77, 0.74, 0.88, 0.74, 0.76, 0.7, 0.59, 0.46, 0.54, 0.44, 0.33, 0.41], [0.91, 0, 0.86, 0.81, 0.63, 0.72, 0.79, 0.8, 0.87, 0.82, 0.83, 0.75, 0.95, 0.88, 0.72, 0.96, 0.73, 0.73, 0.92, 0.8, 0.71, 0.73, 0.59, 0.48, 0.47, 0.42, 0.31, 0.5], [0.79, 0, 0.6, 0.77, 0.78, 0.68, 0.75, 0.75, 0.85, 0.88, 0.88, 0.72, 0.93, 0.91, 0.76, 0.91, 0.85, 0.71, 0.95, 0.62, 0.81, 0.83, 0.58, 0.45, 0.42, 0.35, 0.32, 0.43], [0.79, 0, 0.66, 0.78, 0.69, 0.49, 0.79, 0.7, 0.68, 0.87, 0.93, 0.76, 0.92, 0.89, 0.7, 0.86, 0.86, 0.66, 0.95, 0.66, 0.75, 0.76, 0.45, 0.48, 0.35, 0.28, 0.29, 0.38], [0.77, 0, 0.64, 0.78, 0.63, 0.56, 0.65, 0.6, 0.74, 0.82, 0.89, 0.76, 0.94, 0.88, 0.63, 0.84, 0.82, 0.67, 0.8, 0.68, 0.86, 0.73, 0.4, 0.47, 0.3, 0.31, 0.26, 0.34], [0.82, 0, 0.73, 0.8, 0.78, 0.69, 0.62, 0.52, 0.73, 0.86, 0.87, 0.75, 0.95, 0.87, 0.59, 0.97, 0.87, 0.76, 0.85, 0.6, 0.84, 0.58, 0.46, 0.45, 0.29, 0.27, 0.26, 0.29], [0.71, 0, 0.7, 0.79, 0.75, 0.63, 0.65, 0.54, 0.74, 0.87, 0.83, 0.73, 1, 0.89, 0.51, 0.93, 0.76, 0.7, 0.88, 0.67, 0.75, 0.68, 0.48, 0.41, 0.33, 0.29, 0.24, 0.31], [0.63, 0, 0.59, 0.71, 0.68, 0.54, 0.67, 0.63, 0.63, 0.79, 0.78, 0.7, 0.99, 0.9, 0.61, 0.87, 0.78, 0.69, 0.85, 0.62, 0.71, 0.63, 0.44, 0.36, 0.32, 0.31, 0.2, 0.29], [0.74, 0, 0.68, 0.69, 0.63, 0.56, 0.77, 0.76, 0.76, 0.82, 0.78, 0.73, 0.97, 0.9, 0.65, 0.93, 0.71, 0.71, 0.82, 0.6, 0.61, 0.62, 0.45, 0.39, 0.38, 0.35, 0.2, 0.4], [0.73, 0, 0.49, 0.6, 0.68, 0.66, 0.6, 0.54, 0.68, 0.81, 0.77, 0.68, 0.93, 0.82, 0.58, 0.83, 0.73, 0.65, 0.79, 0.59, 0.59, 0.64, 0.46, 0.43, 0.34, 0.35, 0.21, 0.42], [0.75, 0, 0.6, 0.63, 0.67, 0.69, 0.56, 0.62, 0.52, 0.7, 0.77, 0.67, 0.91, 0.69, 0.65, 0.82, 0.74, 0.75, 0.84, 0.6, 0.66, 0.75, 0.44, 0.43, 0.28, 0.28, 0.2, 0.39], [0.8, 0, 0.52, 0.58, 0.51, 0.49, 0.51, 0.59, 0.61, 0.77, 0.76, 0.7, 0.9, 0.64, 0.64, 0.88, 0.7, 0.66, 0.76, 0.53, 0.52, 0.66, 0.33, 0.36, 0.23, 0.26, 0.17, 0.37], [0.8, 0, 0.67, 0.62, 0.6, 0.56, 0.47, 0.56, 0.73, 0.71, 0.74, 0.65, 0.79, 0.66, 0.61, 0.91, 0.65, 0.66, 0.76, 0.47, 0.6, 0.5, 0.33, 0.35, 0.25, 0.26, 0.16, 0.34], [0.77, 0, 0.56, 0.56, 0.59, 0.42, 0.68, 0.71, 0.51, 0.71, 0.81, 0.67, 0.81, 0.65, 0.64, 0.96, 0.63, 0.65, 0.84, 0.6, 0.6, 0.52, 0.42, 0.35, 0.22, 0.25, 0.16, 0.33], [0.86, 0, 0.68, 0.81, 0.72, 0.74, 0.71, 0.66, 0.8, 0.88, 0.89, 0.73, 0.88, 0.72, 0.68, 0.94, 0.63, 0.65, 0.84, 0.59, 0.65, 0.65, 0.43, 0.4, 0.3, 0.28, 0.17, 0.32], [0.87, 0, 0.97, 0.97, 0.86, 0.97, 1, 0.82, 0.91, 0.9, 1, 0.73, 0.9, 0.79, 0.84, 0.97, 0.62, 0.86, 0.86, 0.76, 0.72, 0.71, 0.66, 0.5, 0.56, 0.47, 0.24, 0.43], [0.8, 0, 0.85, 0.99, 1, 1, 0.91, 0.83, 0.95, 0.9, 1, 0.79, 0.97, 0.81, 0.86, 0.95, 0.68, 0.93, 0.82, 0.9, 0.63, 0.8, 0.76, 0.61, 0.58, 0.58, 0.29, 0.46], [0.84, 0, 0.88, 0.9, 0.8, 0.95, 0.87, 0.94, 0.99, 0.97, 1, 0.83, 0.88, 0.83, 0.89, 0.93, 0.65, 0.96, 0.86, 0.71, 0.74, 0.75, 0.78, 0.55, 0.59, 0.52, 0.29, 0.38], [0.81, 0, 0.74, 0.67, 0.84, 0.69, 0.85, 0.92, 0.94, 0.87, 0.94, 0.77, 0.89, 0.81, 0.79, 0.83, 0.63, 0.87, 0.9, 0.7, 0.73, 0.7, 0.69, 0.52, 0.52, 0.42, 0.25, 0.37], [0.85, 0, 0.82, 0.92, 0.97, 0.9, 0.71, 0.67, 0.8, 0.87, 0.91, 0.78, 0.9, 0.78, 0.83, 0.81, 0.62, 0.78, 0.83, 0.68, 0.84, 0.69, 0.65, 0.55, 0.56, 0.42, 0.25, 0.37], [0.82, 0, 0.72, 0.71, 0.86, 0.93, 0.76, 0.8, 0.87, 0.72, 0.83, 0.65, 0.95, 0.78, 0.81, 0.89, 0.56, 0.87, 0.82, 0.68, 0.82, 0.67, 0.6, 0.44, 0.46, 0.35, 0.22, 0.29], [0.82, 0, 0.81, 0.82, 0.87, 0.72, 0.83, 0.89, 0.95, 0.84, 0.9, 0.65, 0.97, 0.79, 0.82, 0.86, 0.62, 0.79, 0.86, 0.7, 0.81, 0.56, 0.53, 0.42, 0.43, 0.33, 0.19, 0.26], [0.7, 0, 0.72, 0.85, 0.86, 0.72, 0.63, 0.78, 0.95, 0.8, 0.95, 0.7, 0.97, 0.76, 0.74, 0.94, 0.61, 0.73, 0.82, 0.67, 0.75, 0.62, 0.52, 0.37, 0.37, 0.31, 0.17, 0.29], [0.82, 0, 0.74, 0.83, 0.83, 0.72, 0.8, 0.74, 0.82, 0.83, 0.97, 0.71, 0.95, 0.74, 0.85, 0.97, 0.69, 0.6, 1, 0.69, 0.65, 0.55, 0.57, 0.38, 0.35, 0.3, 0.22, 0.46], [0.81, 0, 0.68, 0.77, 0.77, 0.47, 0.79, 0.77, 0.82, 0.83, 0.92, 0.74, 0.95, 0.77, 0.82, 1, 0.63, 0.7, 0.91, 0.57, 0.78, 0.47, 0.47, 0.36, 0.35, 0.24, 0.16, 0.29], [0.9, 0, 0.75, 0.69, 0.72, 0.78, 0.83, 0.86, 0.85, 0.8, 0.85, 0.65, 0.91, 0.74, 0.75, 0.9, 0.66, 0.87, 0.85, 0.67, 0.83, 0.5, 0.43, 0.31, 0.35, 0.22, 0.15, 0.26], [0.96, 0, 0.87, 0.59, 0.8, 0.69, 0.78, 0.81, 0.96, 0.76, 0.77, 0.61, 0.9, 0.67, 0.69, 0.78, 0.55, 0.76, 0.79, 0.64, 0.76, 0.47, 0.43, 0.29, 0.28, 0.21, 0.16, 0.22], [0.84, 0, 0.5, 0.85, 0.89, 0.81, 0.8, 0.73, 0.86, 0.58, 0.82, 0.61, 0.85, 0.54, 0.68, 0.8, 0.51, 0.66, 0.77, 0.53, 0.66, 0.45, 0.44, 0.33, 0.3, 0.2, 0.16, 0.26], [0.64, 0, 0.8, 0.86, 0.35, 0.74, 0.73, 0.77, 0.88, 0.85, 0.82, 0.65, 0.85, 0.53, 0.59, 0.87, 0.48, 0.61, 0.69, 0.58, 0.61, 0.44, 0.41, 0.31, 0.33, 0.18, 0.14, 0.25], [0.79, 0, 0.71, 0.78, 0.95, 0.9, 0.86, 0.95, 0.87, 0.78, 0.78, 0.75, 0.83, 0.61, 0.63, 0.79, 0.43, 0.49, 0.7, 0.64, 0.71, 0.47, 0.62, 0.66, 0.67, 0.34, 0.18, 0.31], [0.76, 0, 0.82, 0.81, 0.85, 0.92, 0.89, 0.89, 0.85, 0.81, 0.79, 0.78, 0.85, 0.73, 0.81, 0.97, 0.66, 0.75, 0.94, 0.74, 0.83, 0.69, 0.61, 0.63, 0.67, 0.37, 0.29, 0.5], [0.89, 0, 0.81, 0.82, 0.6, 0.84, 0.8, 0.91, 0.97, 0.8, 0.68, 1, 0.8, 0.72, 0.96, 1, 0.63, 0.77, 0.98, 0.84, 0.95, 0.68, 0.58, 0.58, 0.53, 0.35, 0.26, 0.48], [0.81, 0, 0.72, 0.76, 0.82, 0.86, 0.9, 0.99, 0.98, 0.7, 0.75, 1, 0.81, 0.72, 0.9, 1, 0.68, 0.74, 0.86, 0.79, 1, 0.62, 0.57, 0.56, 0.52, 0.29, 0.19, 0.39], [0.79, 0, 0.73, 0.81, 0.85, 0.85, 0.81, 0.91, 0.95, 0.74, 0.74, 1, 0.65, 0.66, 0.91, 0.88, 0.69, 0.69, 0.85, 0.93, 0.93, 0.67, 0.46, 0.48, 0.48, 0.28, 0.16, 0.34], [0.75, 0, 0.65, 0.74, 0.66, 0.69, 0.71, 0.82, 0.88, 0.6, 0.75, 1, 0.73, 0.69, 0.9, 0.82, 0.59, 0.72, 0.8, 0.9, 0.91, 0.56, 0.46, 0.4, 0.43, 0.26, 0.14, 0.33], [0.83, 0, 0.72, 0.61, 0.65, 0.7, 0.72, 0.8, 0.93, 0.7, 0.74, 1, 0.58, 0.63, 0.94, 0.82, 0.63, 0.83, 0.63, 0.8, 0.84, 0.56, 0.43, 0.33, 0.38, 0.24, 0.13, 0.26], [0.71, 0, 0.67, 0.66, 0.63, 0.66, 0.74, 0.83, 0.89, 0.65, 0.76, 0.95, 0.49, 0.56, 0.91, 0.8, 0.6, 0.76, 0.66, 0.73, 0.85, 0.46, 0.42, 0.33, 0.37, 0.24, 0.1, 0.25], [0.66, 0, 0.55, 0.73, 0.81, 0.79, 0.63, 0.83, 0.87, 0.58, 0.67, 0.97, 0.58, 0.56, 0.94, 0.82, 0.66, 0.71, 0.66, 0.83, 0.85, 0.48, 0.41, 0.31, 0.32, 0.24, 0.13, 0.27], [0.73, 0, 0.67, 0.7, 0.76, 0.73, 0.58, 0.79, 0.81, 0.76, 0.56, 1, 0.69, 0.58, 1, 0.87, 0.57, 0.96, 0.55, 0.82, 0.94, 0.58, 0.42, 0.33, 0.37, 0.32, 0.17, 0.33], [0.71, 0, 0.61, 0.68, 0.78, 0.77, 0.75, 0.8, 0.88, 0.62, 0.58, 0.98, 0.66, 0.64, 1, 0.74, 0.54, 0.91, 0.55, 0.76, 0.82, 0.5, 0.37, 0.31, 0.32, 0.24, 0.18, 0.3], [0.73, 0, 0.66, 0.72, 0.73, 0.76, 0.69, 0.7, 0.8, 0.72, 0.57, 0.96, 0.6, 0.55, 0.98, 0.7, 0.53, 0.85, 0.57, 0.72, 0.77, 0.54, 0.43, 0.31, 0.28, 0.21, 0.15, 0.24], [0.83, 0, 0.64, 0.62, 0.67, 0.6, 0.56, 0.72, 0.76, 0.58, 0.55, 0.97, 0.57, 0.54, 0.84, 0.7, 0.51, 0.83, 0.54, 0.74, 0.83, 0.42, 0.4, 0.33, 0.28, 0.18, 0.11, 0.21], [0.81, 0, 0.68, 0.68, 0.64, 0.53, 0.57, 0.76, 0.82, 0.59, 0.55, 0.94, 0.46, 0.53, 0.8, 0.69, 0.52, 0.89, 0.49, 0.73, 0.81, 0.41, 0.42, 0.28, 0.25, 0.16, 0.12, 0.23], [0.76, 0, 0.37, 0.62, 0.64, 0.33, 0.66, 0.81, 0.89, 0.62, 0.44, 0.94, 0.52, 0.51, 0.8, 0.7, 0.55, 0.8, 0.48, 0.81, 0.77, 0.4, 0.45, 0.27, 0.24, 0.18, 0.13, 0.19], [0.86, 0, 0.67, 0.77, 0.72, 0.75, 0.78, 0.68, 0.81, 0.79, 0.81, 0.93, 0.62, 0.49, 0.83, 0.72, 0.53, 0.72, 0.44, 0.72, 0.83, 0.53, 0.48, 0.36, 0.31, 0.34, 0.24, 0.26], [0.88, 0, 0.97, 0.97, 0.85, 0.97, 0.98, 0.85, 0.97, 0.84, 1, 0.93, 0.68, 0.72, 0.93, 0.81, 0.57, 0.98, 0.68, 0.82, 0.83, 0.74, 0.62, 0.43, 0.54, 0.89, 0.78, 1], [0.82, 0, 0.87, 0.99, 1, 1, 0.92, 0.9, 0.99, 0.83, 1, 0.9, 0.71, 0.74, 0.93, 0.76, 0.53, 0.97, 0.67, 0.92, 0.71, 0.65, 0.69, 0.56, 0.51, 1, 0.81, 1], [0.83, 0, 0.87, 0.91, 0.83, 0.95, 0.91, 0.86, 0.97, 0.82, 0.89, 0.88, 0.72, 0.68, 0.8, 0.71, 0.48, 0.94, 0.6, 0.98, 0.83, 0.58, 0.67, 0.57, 0.53, 1, 0.75, 0.94], [0.8, 0, 0.76, 0.73, 0.82, 0.71, 0.82, 0.91, 0.94, 0.76, 0.84, 0.9, 0.69, 0.67, 0.81, 0.71, 0.47, 0.93, 0.62, 0.97, 0.85, 0.61, 0.59, 0.55, 0.47, 0.98, 0.66, 0.82], [0.85, 0, 0.81, 0.92, 0.96, 0.88, 0.68, 0.85, 0.92, 0.73, 0.78, 0.86, 0.67, 0.7, 0.92, 0.74, 0.44, 0.9, 0.62, 0.99, 0.8, 0.5, 0.7, 0.49, 0.43, 0.99, 0.68, 0.68], [0.82, 0, 0.72, 0.76, 0.87, 0.93, 0.76, 0.84, 0.96, 0.76, 0.72, 0.9, 0.63, 0.74, 1, 0.69, 0.44, 0.94, 0.51, 0.92, 0.82, 0.45, 0.58, 0.47, 0.37, 0.87, 0.53, 0.6], [0.82, 0, 0.81, 0.83, 0.86, 0.71, 0.83, 0.85, 0.96, 0.62, 0.87, 0.86, 0.67, 0.68, 1, 0.7, 0.48, 0.77, 0.5, 0.82, 0.8, 0.41, 0.53, 0.45, 0.34, 0.76, 0.48, 0.49], [0.69, 0, 0.71, 0.86, 0.85, 0.72, 0.63, 0.78, 0.93, 0.72, 0.91, 0.86, 0.7, 0.68, 0.97, 0.57, 0.66, 0.76, 0.58, 0.77, 0.82, 0.46, 0.49, 0.45, 0.3, 0.77, 0.45, 0.43], [0.81, 0, 0.74, 0.84, 0.85, 0.75, 0.83, 0.81, 0.83, 0.81, 0.92, 0.88, 0.77, 0.83, 0.94, 0.51, 0.87, 0.82, 0.57, 0.89, 0.81, 0.52, 0.53, 0.48, 0.42, 0.69, 0.42, 0.43], [0.81, 0, 0.69, 0.77, 0.75, 0.22, 0.78, 0.86, 0.93, 0.67, 0.86, 0.9, 0.72, 0.81, 0.88, 0.53, 0.79, 0.62, 0.6, 0.86, 0.8, 0.55, 0.47, 0.42, 0.38, 0.63, 0.34, 0.33], [0.89, 0, 0.75, 0.72, 0.7, 0.76, 0.83, 0.76, 0.87, 0.77, 0.77, 0.82, 0.68, 0.73, 0.8, 0.56, 0.75, 0.69, 0.62, 0.86, 0.68, 0.58, 0.45, 0.44, 0.32, 0.56, 0.3, 0.29], [0.96, 0, 0.87, 0.53, 0.79, 0.68, 0.76, 0.82, 0.95, 0.65, 0.66, 0.81, 0.62, 0.59, 0.79, 0.57, 0.68, 0.74, 0.6, 0.79, 0.73, 0.42, 0.4, 0.38, 0.28, 0.46, 0.28, 0.29], [0.84, 0, 0.53, 0.84, 0.88, 0.8, 0.79, 0.78, 0.88, 0.64, 0.72, 0.76, 0.66, 0.58, 0.8, 0.55, 0.62, 0.67, 0.49, 0.63, 0.61, 0.47, 0.37, 0.36, 0.27, 0.47, 0.23, 0.25], [0.65, 0, 0.8, 0.85, 0.36, 0.72, 0.76, 0.61, 0.86, 0.7, 0.73, 0.78, 0.6, 0.49, 0.79, 0.55, 0.58, 0.68, 0.46, 0.67, 0.7, 0.44, 0.44, 0.37, 0.26, 0.44, 0.18, 0.27], [0.8, 0, 0.57, 0.79, 0.89, 0.82, 0.72, 0.85, 0.78, 0.75, 0.73, 0.72, 0.62, 0.59, 0.75, 0.5, 0.56, 0.76, 0.5, 0.65, 0.74, 0.47, 0.4, 0.37, 0.26, 0.35, 0.17, 0.21], [0.77, 0, 0.73, 0.76, 0.77, 0.83, 0.74, 0.81, 0.8, 0.87, 0.67, 0.79, 0.82, 0.76, 0.86, 0.74, 0.74, 0.8, 0.64, 0.76, 0.85, 0.81, 0.56, 0.56, 0.62, 0.44, 0.24, 0.35], [0.89, 0, 0.82, 0.8, 0.8, 0.82, 0.73, 0.79, 0.95, 0.82, 0.72, 0.99, 0.81, 0.88, 0.84, 0.76, 0.85, 0.75, 0.77, 0.83, 0.98, 0.92, 0.67, 0.6, 0.69, 0.54, 0.28, 0.4], [0.8, 0, 0.6, 0.59, 0.41, 0.65, 0.77, 1, 1, 0.91, 0.79, 1, 0.71, 0.91, 0.83, 0.79, 0.8, 0.87, 0.74, 1, 0.91, 0.89, 0.65, 0.58, 0.63, 0.48, 0.26, 0.35], [0.78, 0, 0.63, 0.71, 0.77, 0.76, 0.78, 0.88, 0.97, 0.78, 0.68, 0.98, 0.8, 0.89, 0.82, 0.75, 0.83, 0.9, 0.78, 0.96, 0.79, 0.78, 0.69, 0.62, 0.58, 0.39, 0.26, 0.34], [0.77, 0, 0.57, 0.68, 0.3, 0.61, 0.57, 0.66, 0.8, 0.72, 0.72, 0.95, 0.75, 0.92, 0.79, 0.7, 0.74, 0.85, 0.68, 0.9, 0.82, 0.84, 0.59, 0.58, 0.66, 0.39, 0.24, 0.32], [0.81, 0, 0.68, 0.69, 0.66, 0.61, 0.53, 0.79, 0.86, 0.66, 0.76, 0.98, 0.74, 0.96, 0.88, 0.67, 0.72, 0.86, 0.7, 0.85, 0.88, 0.76, 0.51, 0.46, 0.57, 0.36, 0.2, 0.28], [0.73, 0, 0.68, 0.73, 0.67, 0.48, 0.62, 0.87, 0.91, 0.76, 0.79, 0.94, 0.72, 0.94, 0.88, 0.66, 0.66, 0.8, 0.68, 0.83, 0.93, 0.7, 0.55, 0.42, 0.5, 0.33, 0.18, 0.24], [0.64, 0, 0.5, 0.7, 0.75, 0.66, 0.56, 0.83, 0.94, 0.78, 0.83, 0.96, 0.72, 0.92, 0.89, 0.66, 0.65, 0.72, 0.75, 0.83, 0.88, 0.66, 0.52, 0.46, 0.47, 0.31, 0.2, 0.22], [0.74, 0, 0.69, 0.68, 0.57, 0.27, 0.53, 0.75, 0.83, 0.83, 0.81, 0.96, 0.76, 0.94, 0.93, 0.92, 0.78, 0.77, 0.62, 0.7, 0.81, 0.77, 0.61, 0.46, 0.53, 0.38, 0.2, 0.29], [0.72, 0, 0.55, 0.64, 0.71, 0.66, 0.65, 0.7, 0.77, 0.86, 0.78, 0.96, 0.67, 0.82, 0.93, 0.86, 0.77, 0.73, 0.74, 0.87, 0.83, 0.7, 0.53, 0.37, 0.4, 0.3, 0.14, 0.23], [0.74, 0, 0.62, 0.69, 0.7, 0.7, 0.68, 0.74, 0.78, 0.81, 0.76, 0.96, 0.72, 0.7, 0.9, 0.79, 0.78, 0.81, 0.66, 0.89, 0.79, 0.75, 0.49, 0.42, 0.35, 0.25, 0.14, 0.21], [0.79, 0, 0.49, 0.67, 0.62, 0.52, 0.53, 0.84, 0.84, 0.75, 0.76, 0.95, 0.76, 0.62, 0.86, 0.78, 0.57, 0.85, 0.66, 0.86, 0.81, 0.74, 0.58, 0.44, 0.36, 0.19, 0.14, 0.22], [0.79, 0, 0.66, 0.68, 0.66, 0.53, 0.59, 0.71, 0.79, 0.74, 0.78, 0.94, 0.79, 0.73, 0.86, 0.76, 0.73, 0.91, 0.53, 0.89, 0.85, 0.77, 0.5, 0.38, 0.34, 0.24, 0.13, 0.2], [0.76, 0, 0.49, 0.57, 0.58, 0.4, 0.55, 0.8, 0.87, 0.74, 0.63, 0.94, 0.84, 0.75, 0.87, 0.74, 0.82, 0.88, 0.54, 0.93, 0.76, 0.66, 0.48, 0.38, 0.36, 0.25, 0.14, 0.19], [0.88, 0, 0.76, 0.82, 0.82, 0.65, 0.78, 0.93, 0.89, 0.86, 0.85, 0.94, 0.98, 0.8, 0.88, 0.77, 0.77, 0.82, 0.65, 0.79, 0.84, 0.74, 0.66, 0.69, 0.69, 0.35, 0.17, 0.26], [0.9, 0, 0.98, 0.97, 0.82, 0.8, 0.96, 1, 1, 0.91, 0.99, 0.97, 0.94, 0.89, 0.87, 0.84, 0.92, 0.9, 0.64, 0.75, 0.85, 0.78, 0.71, 0.65, 0.67, 0.45, 0.24, 0.33], [0.79, 0, 0.85, 0.96, 0.85, 0.84, 0.85, 0.83, 0.94, 0.99, 0.94, 0.91, 0.93, 0.9, 0.78, 0.78, 0.94, 0.8, 0.76, 0.88, 0.73, 0.85, 0.67, 0.61, 0.6, 0.48, 0.27, 0.34], [0.85, 0, 0.9, 0.97, 0.97, 0.94, 0.84, 1, 1, 1, 0.89, 0.89, 0.9, 0.8, 0.87, 0.79, 0.88, 0.84, 0.76, 0.85, 0.75, 0.82, 0.73, 0.55, 0.68, 0.45, 0.29, 0.29], [0.81, 0, 0.8, 0.81, 0.75, 0.88, 0.9, 0.98, 0.9, 0.85, 0.77, 0.92, 0.91, 0.77, 0.79, 0.73, 0.88, 0.77, 0.72, 0.75, 0.81, 0.68, 0.62, 0.51, 0.59, 0.36, 0.26, 0.29], [0.85, 0, 0.83, 0.85, 0.75, 0.78, 0.68, 0.83, 0.92, 0.79, 0.71, 0.84, 0.9, 0.75, 0.62, 0.83, 0.8, 0.79, 0.61, 0.81, 0.77, 0.64, 0.58, 0.49, 0.53, 0.38, 0.31, 0.26], [0.83, 0, 0.74, 0.76, 0.72, 0.85, 0.72, 0.61, 0.81, 0.86, 0.72, 0.88, 0.94, 0.79, 0.72, 0.75, 0.83, 0.84, 0.67, 0.72, 0.67, 0.64, 0.55, 0.45, 0.47, 0.35, 0.34, 0.22], [0.82, 0, 0.83, 0.86, 0.91, 0.88, 0.88, 0.84, 0.87, 0.83, 0.84, 0.8, 0.95, 0.76, 0.7, 0.74, 0.83, 0.73, 0.7, 0.77, 0.73, 0.6, 0.53, 0.48, 0.42, 0.3, 0.46, 0.22], [0.7, 0, 0.72, 0.84, 0.8, 0.74, 0.69, 0.79, 0.8, 0.84, 0.87, 0.78, 0.87, 0.74, 0.64, 0.79, 0.88, 0.76, 0.66, 0.7, 0.66, 0.62, 0.58, 0.53, 0.42, 0.33, 0.51, 0.21], [0.81, 0, 0.72, 0.83, 0.9, 0.79, 0.78, 0.71, 0.75, 0.85, 0.88, 0.89, 0.93, 0.8, 0.64, 0.81, 1, 0.75, 0.78, 0.73, 0.8, 0.59, 0.61, 0.57, 0.52, 0.37, 0.45, 0.32], [0.8, 0, 0.69, 0.65, 0.7, 0.69, 0.84, 0.82, 0.73, 0.71, 0.78, 0.87, 0.8, 0.86, 0.8, 0.7, 0.92, 0.71, 0.73, 0.68, 0.75, 0.6, 0.56, 0.49, 0.45, 0.31, 0.46, 0.22], [0.9, 0, 0.8, 0.85, 0.85, 0.71, 0.82, 0.71, 0.72, 0.83, 0.64, 0.82, 0.8, 0.89, 0.79, 0.67, 0.89, 0.66, 0.7, 0.78, 0.64, 0.69, 0.55, 0.49, 0.38, 0.26, 0.44, 0.18], [0.97, 0, 0.88, 0.7, 0.88, 0.83, 0.8, 0.72, 0.77, 0.64, 0.7, 0.81, 0.74, 0.75, 0.6, 0.63, 0.85, 0.71, 0.64, 0.82, 0.61, 0.64, 0.54, 0.48, 0.36, 0.26, 0.41, 0.21], [0.85, 0, 0.53, 0.85, 0.84, 0.71, 0.76, 0.86, 0.71, 0.78, 0.65, 0.81, 0.82, 0.77, 0.52, 0.64, 0.87, 0.69, 0.63, 0.85, 0.61, 0.66, 0.55, 0.47, 0.34, 0.27, 0.39, 0.19], [0.62, 0, 0.8, 0.84, 0.74, 0.47, 0.68, 0.77, 0.68, 0.65, 0.59, 0.76, 0.84, 0.75, 0.62, 0.63, 0.77, 0.67, 0.64, 0.74, 0.69, 0.67, 0.48, 0.43, 0.34, 0.3, 0.36, 0.19], [0.78, 0, 0.63, 0.69, 0.65, 0.61, 0.69, 0.85, 0.61, 0.63, 0.7, 0.72, 0.89, 0.71, 0.62, 0.55, 0.78, 0.73, 0.6, 0.7, 0.67, 0.7, 0.39, 0.39, 0.31, 0.32, 0.34, 0.18], [0.79, 0, 0.76, 0.82, 0.75, 0.69, 0.62, 0.83, 0.63, 0.6, 0.8, 0.78, 0.85, 0.78, 0.81, 0.69, 0.96, 0.8, 0.74, 0.71, 0.81, 0.84, 0.52, 0.57, 0.56, 0.45, 0.37, 0.33], [0.9, 0, 0.85, 0.8, 0.84, 0.83, 0.7, 0.68, 0.7, 0.66, 0.86, 0.84, 0.9, 0.96, 0.86, 0.81, 1, 0.63, 0.79, 0.82, 0.87, 0.94, 0.46, 0.49, 0.51, 0.41, 0.31, 0.28], [0.78, 0, 0.51, 0.64, 0.57, 0.72, 0.76, 0.63, 0.61, 0.76, 0.9, 0.83, 0.85, 0.94, 0.87, 0.72, 1, 0.72, 0.81, 0.89, 0.78, 0.84, 0.43, 0.47, 0.49, 0.31, 0.3, 0.2], [0.78, 0, 0.66, 0.79, 0.84, 0.77, 0.76, 0.82, 0.61, 0.64, 0.87, 0.78, 0.83, 0.94, 0.92, 0.66, 1, 0.72, 0.75, 0.93, 0.72, 0.84, 0.37, 0.48, 0.49, 0.3, 0.27, 0.24], [0.77, 0, 0.63, 0.78, 0.78, 0.56, 0.58, 0.7, 0.63, 0.75, 0.82, 0.76, 0.87, 0.96, 0.91, 0.61, 1, 0.71, 0.79, 0.93, 0.73, 0.82, 0.36, 0.44, 0.41, 0.3, 0.23, 0.22], [0.81, 0, 0.69, 0.62, 0.73, 0.7, 0.49, 0.56, 0.49, 0.67, 0.82, 0.74, 0.88, 1, 0.83, 0.64, 0.92, 0.75, 0.8, 0.77, 0.73, 0.75, 0.35, 0.42, 0.4, 0.32, 0.23, 0.2], [0.72, 0, 0.66, 0.74, 0.73, 0.4, 0.51, 0.64, 0.44, 0.6, 0.83, 0.69, 0.85, 0.98, 0.69, 0.67, 0.94, 0.78, 0.67, 0.82, 0.72, 0.78, 0.35, 0.39, 0.38, 0.26, 0.22, 0.22], [0.63, 0, 0.49, 0.74, 0.79, 0.66, 0.53, 0.44, 0.33, 0.62, 0.84, 0.66, 0.78, 0.95, 0.63, 0.63, 0.97, 0.78, 0.72, 0.85, 0.71, 0.65, 0.34, 0.4, 0.34, 0.3, 0.2, 0.22], [0.74, 0, 0.69, 0.71, 0.73, 0.56, 0.61, 0.74, 0.57, 0.76, 0.9, 0.69, 0.66, 0.83, 0.76, 0.68, 1, 0.69, 0.71, 0.77, 0.79, 0.74, 0.46, 0.37, 0.41, 0.35, 0.19, 0.28], [0.72, 0, 0.56, 0.55, 0.34, 0.62, 0.61, 0.64, 0.58, 0.7, 0.88, 0.69, 0.54, 0.79, 0.68, 0.64, 0.98, 0.69, 0.73, 0.79, 0.68, 0.65, 0.49, 0.32, 0.33, 0.28, 0.17, 0.19], [0.75, 0, 0.63, 0.62, 0.53, 0.65, 0.67, 0.61, 0.49, 0.66, 0.88, 0.67, 0.62, 0.82, 0.74, 0.66, 0.88, 0.55, 0.78, 0.81, 0.56, 0.67, 0.39, 0.3, 0.3, 0.26, 0.17, 0.19], [0.79, 0, 0.44, 0.71, 0.71, 0.54, 0.51, 0.38, 0.52, 0.64, 0.88, 0.68, 0.7, 0.78, 0.7, 0.6, 0.87, 0.6, 0.77, 0.75, 0.6, 0.58, 0.37, 0.3, 0.3, 0.25, 0.14, 0.17], [0.79, 0, 0.66, 0.73, 0.75, 0.6, 0.63, 0.59, 0.52, 0.67, 0.89, 0.69, 0.73, 0.79, 0.67, 0.52, 0.9, 0.54, 0.57, 0.72, 0.66, 0.64, 0.39, 0.26, 0.27, 0.23, 0.13, 0.15], [0.75, 0, 0.48, 0.64, 0.7, 0.46, 0.54, 0.7, 0.59, 0.58, 0.85, 0.63, 0.72, 0.84, 0.65, 0.64, 0.91, 0.53, 0.64, 0.65, 0.6, 0.65, 0.32, 0.22, 0.24, 0.23, 0.13, 0.16], [0.89, 0, 0.78, 0.85, 0.79, 0.72, 0.68, 0.8, 0.86, 0.87, 0.9, 0.74, 0.88, 0.85, 0.61, 0.68, 0.93, 0.55, 0.72, 0.81, 0.66, 0.62, 0.6, 0.7, 0.68, 0.35, 0.15, 0.24], [0.9, 0, 0.98, 0.98, 0.93, 0.95, 1, 0.97, 1, 0.93, 1, 0.87, 0.92, 0.89, 0.77, 0.75, 0.83, 0.71, 0.73, 0.81, 0.78, 0.74, 0.66, 0.68, 0.65, 0.47, 0.23, 0.33], [0.79, 0, 0.85, 0.93, 0.9, 0.97, 0.92, 0.77, 0.85, 1, 0.92, 0.71, 0.93, 0.89, 0.79, 0.75, 0.79, 0.6, 0.71, 0.78, 0.7, 0.78, 0.66, 0.59, 0.58, 0.5, 0.25, 0.35], [0.84, 0, 0.89, 0.96, 0.99, 1, 0.9, 0.99, 0.96, 1, 0.9, 0.71, 0.72, 0.71, 0.78, 0.78, 0.81, 0.74, 0.72, 0.78, 0.75, 0.83, 0.64, 0.59, 0.59, 0.45, 0.24, 0.27], [0.81, 0, 0.79, 0.84, 0.83, 0.92, 0.93, 0.99, 0.85, 0.91, 0.76, 0.81, 0.84, 0.83, 0.72, 0.76, 0.76, 0.72, 0.68, 0.79, 0.76, 0.69, 0.69, 0.55, 0.54, 0.38, 0.23, 0.27], [0.84, 0, 0.83, 0.84, 0.69, 0.83, 0.82, 0.84, 0.95, 0.89, 0.77, 0.82, 0.89, 0.75, 0.72, 0.79, 0.88, 0.68, 0.75, 0.83, 0.7, 0.8, 0.7, 0.48, 0.53, 0.36, 0.29, 0.26], [0.83, 0, 0.77, 0.87, 0.85, 0.82, 0.89, 0.79, 0.77, 0.89, 0.8, 0.67, 0.88, 0.79, 0.8, 0.73, 0.93, 0.72, 0.74, 0.75, 0.67, 0.78, 0.62, 0.47, 0.44, 0.36, 0.33, 0.22], [0.82, 0, 0.81, 0.91, 1, 0.99, 0.87, 0.82, 0.83, 0.87, 0.86, 0.74, 0.84, 0.79, 0.82, 0.71, 0.88, 0.79, 0.74, 0.75, 0.72, 0.75, 0.61, 0.49, 0.43, 0.33, 0.44, 0.21], [0.7, 0, 0.71, 0.71, 0.88, 0.96, 0.91, 0.8, 0.69, 0.91, 0.9, 0.78, 0.85, 0.84, 0.79, 0.78, 0.82, 0.76, 0.75, 0.7, 0.74, 0.77, 0.53, 0.46, 0.38, 0.26, 0.47, 0.19], [0.79, 0, 0.68, 0.73, 0.9, 0.9, 0.75, 0.67, 0.79, 0.89, 0.87, 0.76, 0.9, 0.81, 0.7, 0.9, 0.77, 0.8, 0.79, 0.72, 0.65, 0.72, 0.6, 0.48, 0.46, 0.28, 0.41, 0.25], [0.8, 0, 0.73, 0.68, 0.87, 0.88, 0.72, 0.5, 0.73, 0.76, 0.81, 0.72, 0.94, 0.75, 0.73, 0.8, 0.73, 0.69, 0.79, 0.69, 0.63, 0.73, 0.53, 0.46, 0.4, 0.24, 0.44, 0.23], [0.89, 0, 0.79, 0.87, 0.9, 0.68, 0.87, 0.74, 0.76, 0.89, 0.71, 0.68, 0.88, 0.79, 0.69, 0.74, 0.74, 0.71, 0.68, 0.7, 0.67, 0.62, 0.44, 0.49, 0.36, 0.22, 0.42, 0.19], [0.96, 0, 0.89, 0.8, 0.89, 0.83, 0.78, 0.72, 0.75, 0.75, 0.75, 0.7, 0.89, 0.74, 0.66, 0.83, 0.72, 0.67, 0.66, 0.63, 0.62, 0.55, 0.41, 0.44, 0.28, 0.2, 0.38, 0.16], [0.84, 0, 0.53, 0.83, 0.75, 0.74, 0.78, 0.88, 0.7, 0.84, 0.72, 0.73, 0.84, 0.69, 0.65, 0.79, 0.68, 0.74, 0.62, 0.58, 0.59, 0.54, 0.46, 0.42, 0.25, 0.19, 0.37, 0.16], [0.62, 0, 0.78, 0.81, 0.7, 0.71, 0.58, 0.79, 0.75, 0.79, 0.68, 0.67, 0.78, 0.71, 0.58, 0.75, 0.68, 0.76, 0.77, 0.66, 0.62, 0.47, 0.42, 0.4, 0.22, 0.18, 0.33, 0.15], [0.77, 0, 0.62, 0.75, 0.81, 0.77, 0.71, 0.85, 0.71, 0.77, 0.72, 0.67, 0.85, 0.65, 0.59, 0.69, 0.75, 0.65, 0.73, 0.62, 0.53, 0.49, 0.34, 0.36, 0.24, 0.18, 0.31, 0.15], [0.79, 0, 0.75, 0.82, 0.63, 0.72, 0.67, 0.86, 0.76, 0.7, 0.84, 0.78, 0.98, 0.72, 0.89, 0.77, 0.81, 0.72, 0.85, 0.84, 0.7, 0.75, 0.59, 0.43, 0.51, 0.36, 0.31, 0.24], [0.9, 0, 0.84, 0.79, 0.81, 0.79, 0.63, 0.74, 0.78, 0.8, 0.86, 0.81, 0.97, 0.73, 0.96, 0.79, 0.86, 0.69, 0.85, 0.73, 0.77, 0.74, 0.56, 0.44, 0.43, 0.29, 0.3, 0.21], [0.78, 0, 0.53, 0.67, 0.71, 0.63, 0.7, 0.68, 0.68, 0.72, 0.89, 0.77, 0.89, 0.74, 0.96, 0.81, 0.9, 0.7, 0.94, 0.7, 0.78, 0.71, 0.51, 0.39, 0.41, 0.26, 0.27, 0.18], [0.77, 0, 0.66, 0.78, 0.76, 0.59, 0.7, 0.84, 0.62, 0.71, 0.87, 0.78, 0.95, 0.71, 0.99, 0.79, 0.85, 0.83, 0.9, 0.72, 0.73, 0.67, 0.42, 0.37, 0.34, 0.22, 0.25, 0.17], [0.76, 0, 0.61, 0.75, 0.76, 0.63, 0.46, 0.66, 0.68, 0.69, 0.82, 0.8, 0.92, 0.67, 0.97, 0.83, 0.78, 0.81, 0.88, 0.69, 0.86, 0.64, 0.41, 0.39, 0.3, 0.23, 0.24, 0.15], [0.81, 0, 0.69, 0.66, 0.73, 0.7, 0.51, 0.59, 0.48, 0.73, 0.78, 0.8, 0.94, 0.66, 0.9, 0.82, 0.82, 0.72, 0.88, 0.7, 0.84, 0.64, 0.45, 0.35, 0.26, 0.19, 0.21, 0.16], [0.72, 0, 0.65, 0.73, 0.71, 0.53, 0.52, 0.65, 0.59, 0.69, 0.75, 0.72, 0.91, 0.57, 0.79, 0.78, 0.83, 0.75, 0.95, 0.75, 0.78, 0.62, 0.4, 0.31, 0.27, 0.23, 0.2, 0.17], [0.64, 0, 0.5, 0.72, 0.75, 0.62, 0.53, 0.53, 0.62, 0.78, 0.72, 0.71, 0.89, 0.64, 0.67, 0.76, 0.84, 0.81, 0.77, 0.65, 0.69, 0.65, 0.41, 0.35, 0.28, 0.25, 0.18, 0.18], [0.74, 0, 0.68, 0.7, 0.71, 0.57, 0.62, 0.72, 0.61, 0.74, 0.71, 0.78, 0.88, 0.59, 0.77, 0.85, 0.91, 0.65, 0.81, 0.67, 0.71, 0.67, 0.46, 0.38, 0.35, 0.23, 0.17, 0.24], [0.72, 0, 0.56, 0.57, 0.48, 0.65, 0.62, 0.62, 0.63, 0.77, 0.7, 0.71, 0.79, 0.57, 0.79, 0.87, 0.89, 0.71, 0.72, 0.71, 0.63, 0.67, 0.44, 0.31, 0.32, 0.22, 0.14, 0.18], [0.75, 0, 0.62, 0.63, 0.61, 0.68, 0.68, 0.58, 0.63, 0.68, 0.73, 0.74, 0.79, 0.64, 0.82, 0.82, 0.83, 0.68, 0.74, 0.71, 0.63, 0.65, 0.36, 0.29, 0.27, 0.22, 0.14, 0.15], [0.79, 0, 0.45, 0.7, 0.69, 0.55, 0.51, 0.42, 0.63, 0.76, 0.73, 0.71, 0.75, 0.54, 0.82, 0.76, 0.78, 0.56, 0.75, 0.71, 0.6, 0.64, 0.36, 0.29, 0.24, 0.2, 0.12, 0.14], [0.79, 0, 0.66, 0.72, 0.73, 0.59, 0.63, 0.55, 0.63, 0.72, 0.76, 0.76, 0.76, 0.58, 0.83, 0.83, 0.75, 0.58, 0.68, 0.64, 0.68, 0.55, 0.32, 0.27, 0.21, 0.18, 0.12, 0.13], [0.75, 0, 0.47, 0.63, 0.69, 0.45, 0.53, 0.68, 0.68, 0.78, 0.73, 0.67, 0.8, 0.58, 0.76, 0.78, 0.71, 0.54, 0.78, 0.67, 0.63, 0.54, 0.28, 0.22, 0.23, 0.19, 0.12, 0.16], [0.85, 0, 0.66, 0.78, 0.66, 0.74, 0.62, 0.63, 0.84, 0.85, 0.89, 0.74, 0.85, 0.59, 0.67, 0.78, 0.79, 0.59, 0.75, 0.65, 0.54, 0.58, 0.31, 0.28, 0.25, 0.23, 0.13, 0.14], [0.86, 0, 0.96, 0.96, 0.8, 0.94, 1, 0.92, 0.8, 0.95, 1, 0.9, 0.93, 0.65, 0.75, 0.81, 0.82, 0.69, 0.86, 0.65, 0.7, 0.74, 0.63, 0.46, 0.5, 0.38, 0.19, 0.27], [0.8, 0, 0.84, 0.99, 1, 0.97, 0.89, 0.63, 0.89, 0.99, 0.98, 0.95, 0.91, 0.63, 0.88, 0.82, 0.81, 0.77, 0.85, 0.81, 0.71, 0.79, 0.67, 0.58, 0.59, 0.43, 0.27, 0.34], [0.84, 0, 0.87, 0.94, 0.93, 0.96, 0.87, 0.9, 0.91, 0.94, 0.87, 0.89, 0.92, 0.72, 0.88, 0.85, 0.79, 0.77, 0.81, 0.87, 0.65, 0.8, 0.58, 0.53, 0.59, 0.41, 0.25, 0.3], [0.8, 0, 0.7, 0.63, 0.95, 0.9, 0.89, 0.83, 0.77, 0.81, 0.81, 0.87, 0.9, 0.8, 0.89, 0.72, 0.68, 0.6, 0.74, 0.85, 0.71, 0.81, 0.64, 0.53, 0.54, 0.39, 0.22, 0.28], [0.84, 0, 0.83, 0.9, 0.89, 0.74, 0.74, 0.86, 0.76, 0.8, 0.79, 0.87, 0.78, 0.76, 0.89, 0.73, 0.75, 0.6, 0.75, 0.85, 0.69, 0.78, 0.59, 0.46, 0.53, 0.35, 0.23, 0.26], [0.81, 0, 0.74, 0.76, 0.65, 0.88, 0.83, 0.77, 0.67, 0.87, 0.8, 0.83, 0.79, 0.79, 0.93, 0.63, 0.68, 0.73, 0.71, 0.82, 0.63, 0.66, 0.46, 0.4, 0.46, 0.33, 0.18, 0.22], [0.82, 0, 0.8, 0.84, 0.86, 0.82, 0.87, 0.81, 0.77, 0.79, 0.89, 0.72, 0.75, 0.74, 0.95, 0.73, 0.73, 0.73, 0.69, 0.76, 0.49, 0.66, 0.47, 0.35, 0.46, 0.31, 0.16, 0.21], [0.69, 0, 0.75, 0.88, 0.85, 0.61, 0.74, 0.82, 0.81, 0.77, 0.87, 0.62, 0.79, 0.76, 0.82, 0.71, 0.67, 0.68, 0.81, 0.77, 0.53, 0.68, 0.44, 0.35, 0.38, 0.27, 0.16, 0.24], [0.81, 0, 0.75, 0.89, 0.95, 0.86, 0.85, 0.74, 0.69, 0.82, 0.84, 0.64, 0.86, 0.81, 0.72, 0.74, 0.76, 0.83, 0.8, 0.77, 0.5, 0.66, 0.46, 0.35, 0.37, 0.32, 0.22, 0.37], [0.8, 0, 0.72, 0.79, 0.71, 0.7, 0.71, 0.63, 0.7, 0.75, 0.76, 0.57, 0.8, 0.7, 0.83, 0.66, 0.78, 0.8, 0.72, 0.7, 0.52, 0.58, 0.36, 0.33, 0.32, 0.24, 0.15, 0.25], [0.89, 0, 0.77, 0.83, 0.81, 0.67, 0.87, 0.78, 0.73, 0.77, 0.76, 0.65, 0.89, 0.8, 0.73, 0.64, 0.68, 0.74, 0.63, 0.65, 0.44, 0.54, 0.39, 0.35, 0.28, 0.19, 0.13, 0.2], [0.95, 0, 0.85, 0.61, 0.78, 0.77, 0.81, 0.81, 0.8, 0.71, 0.79, 0.65, 0.77, 0.71, 0.79, 0.71, 0.67, 0.81, 0.69, 0.63, 0.45, 0.55, 0.36, 0.29, 0.26, 0.18, 0.1, 0.19], [0.84, 0, 0.58, 0.83, 0.83, 0.76, 0.73, 0.69, 0.69, 0.75, 0.62, 0.65, 0.8, 0.69, 0.88, 0.73, 0.65, 0.79, 0.66, 0.67, 0.47, 0.57, 0.34, 0.26, 0.24, 0.17, 0.1, 0.15], [0.64, 0, 0.79, 0.89, 0.81, 0.53, 0.79, 0.75, 0.7, 0.74, 0.74, 0.65, 0.74, 0.64, 0.93, 0.6, 0.66, 0.69, 0.58, 0.65, 0.44, 0.36, 0.32, 0.26, 0.22, 0.16, 0.08, 0.14], [0.79, 0, 0.71, 0.76, 0.9, 0.83, 0.86, 0.89, 0.76, 0.69, 0.72, 0.77, 0.76, 0.72, 0.94, 0.71, 0.68, 0.67, 0.59, 0.65, 0.42, 0.42, 0.57, 0.63, 0.66, 0.28, 0.14, 0.23], [0.76, 0, 0.82, 0.82, 0.69, 0.88, 0.91, 0.87, 0.85, 0.82, 0.79, 0.79, 0.85, 0.82, 0.8, 0.91, 0.74, 0.75, 0.98, 0.76, 0.58, 0.52, 0.54, 0.61, 0.61, 0.3, 0.19, 0.36], [0.88, 0, 0.8, 0.83, 0.57, 0.86, 0.77, 0.81, 0.74, 0.72, 0.85, 0.78, 0.84, 0.81, 0.74, 0.88, 0.81, 0.74, 1, 0.7, 0.59, 0.57, 0.44, 0.52, 0.43, 0.25, 0.17, 0.33], [0.81, 0, 0.73, 0.8, 0.89, 0.89, 0.9, 0.92, 0.74, 0.59, 0.87, 0.64, 0.72, 0.83, 0.86, 0.83, 0.81, 0.74, 0.89, 0.66, 0.63, 0.57, 0.43, 0.51, 0.45, 0.21, 0.12, 0.22], [0.78, 0, 0.73, 0.76, 0.76, 0.82, 0.82, 0.7, 0.68, 0.71, 0.79, 0.61, 0.76, 0.89, 0.81, 0.91, 0.85, 0.65, 0.79, 0.61, 0.59, 0.47, 0.36, 0.44, 0.39, 0.18, 0.1, 0.16], [0.74, 0, 0.6, 0.66, 0.7, 0.61, 0.64, 0.63, 0.72, 0.46, 0.78, 0.6, 0.74, 0.91, 0.79, 0.93, 0.82, 0.65, 0.8, 0.59, 0.54, 0.47, 0.33, 0.36, 0.36, 0.15, 0.08, 0.13], [0.82, 0, 0.74, 0.68, 0.76, 0.75, 0.68, 0.65, 0.7, 0.67, 0.82, 0.67, 0.75, 0.87, 0.68, 0.76, 0.79, 0.66, 0.81, 0.56, 0.47, 0.43, 0.29, 0.27, 0.25, 0.12, 0.06, 0.09], [0.7, 0, 0.64, 0.6, 0.63, 0.7, 0.7, 0.62, 0.63, 0.67, 0.82, 0.64, 0.71, 0.87, 0.57, 0.64, 0.66, 0.72, 0.71, 0.54, 0.48, 0.42, 0.26, 0.26, 0.22, 0.11, 0.06, 0.09], [0.65, 0, 0.57, 0.7, 0.79, 0.78, 0.61, 0.58, 0.66, 0.69, 0.82, 0.53, 0.7, 0.81, 0.59, 0.77, 0.74, 0.86, 0.6, 0.63, 0.48, 0.43, 0.35, 0.28, 0.29, 0.23, 0.09, 0.19], [0.73, 0, 0.66, 0.67, 0.69, 0.7, 0.55, 0.55, 0.54, 0.68, 0.82, 0.62, 0.87, 0.7, 0.84, 1, 0.8, 0.99, 0.68, 0.75, 0.46, 0.56, 0.5, 0.49, 0.43, 0.49, 0.2, 0.42], [0.71, 0, 0.58, 0.68, 0.78, 0.76, 0.71, 0.67, 0.65, 0.69, 0.79, 0.7, 0.73, 0.66, 0.84, 1, 0.74, 0.93, 0.86, 0.69, 0.62, 0.7, 0.46, 0.44, 0.35, 0.4, 0.18, 0.41], [0.72, 0, 0.66, 0.73, 0.67, 0.72, 0.68, 0.57, 0.74, 0.78, 0.78, 0.66, 0.76, 0.53, 0.85, 0.92, 0.7, 0.83, 0.93, 0.69, 0.65, 0.67, 0.38, 0.47, 0.34, 0.34, 0.15, 0.34], [0.82, 0, 0.62, 0.65, 0.66, 0.57, 0.59, 0.56, 0.63, 0.68, 0.77, 0.68, 0.8, 0.65, 0.78, 0.75, 0.62, 0.81, 0.88, 0.69, 0.72, 0.69, 0.34, 0.41, 0.3, 0.3, 0.14, 0.32], [0.81, 0, 0.69, 0.71, 0.69, 0.58, 0.59, 0.64, 0.62, 0.67, 0.78, 0.69, 0.87, 0.67, 0.66, 0.75, 0.61, 0.72, 0.78, 0.66, 0.73, 0.56, 0.43, 0.42, 0.28, 0.31, 0.16, 0.29], [0.75, 0, 0.37, 0.64, 0.68, 0.38, 0.69, 0.7, 0.72, 0.69, 0.74, 0.66, 0.86, 0.71, 0.62, 0.62, 0.63, 0.73, 0.85, 0.61, 0.68, 0.71, 0.47, 0.38, 0.31, 0.28, 0.15, 0.29], [0.85, 0, 0.66, 0.76, 0.75, 0.75, 0.79, 0.56, 0.66, 0.77, 0.77, 0.71, 0.87, 0.77, 0.66, 0.58, 0.61, 0.67, 0.93, 0.55, 0.71, 0.71, 0.43, 0.43, 0.38, 0.4, 0.25, 0.34], [0.87, 0, 0.97, 0.98, 0.85, 0.95, 0.98, 0.6, 0.67, 0.86, 0.96, 0.78, 0.93, 0.8, 0.87, 0.77, 0.63, 0.85, 0.84, 0.73, 0.71, 0.64, 0.57, 0.44, 0.48, 0.89, 0.77, 0.98], [0.82, 0, 0.86, 0.99, 0.99, 0.97, 0.89, 0.72, 0.78, 0.92, 0.98, 0.78, 0.85, 0.74, 0.86, 0.9, 0.62, 0.87, 0.81, 0.8, 0.64, 0.58, 0.65, 0.56, 0.48, 1, 0.8, 1], [0.83, 0, 0.86, 0.94, 0.94, 0.97, 0.89, 0.72, 0.79, 0.88, 0.84, 0.78, 0.7, 0.67, 0.91, 0.95, 0.66, 0.82, 0.81, 0.71, 0.63, 0.55, 0.66, 0.56, 0.46, 1, 0.74, 0.9], [0.79, 0, 0.7, 0.57, 0.94, 0.89, 0.87, 0.8, 0.75, 0.62, 0.76, 0.7, 0.66, 0.73, 0.9, 0.77, 0.64, 0.75, 0.71, 0.81, 0.62, 0.5, 0.59, 0.54, 0.42, 0.98, 0.65, 0.79], [0.84, 0, 0.82, 0.89, 0.87, 0.73, 0.74, 0.67, 0.66, 0.45, 0.73, 0.64, 0.69, 0.74, 0.83, 0.84, 0.62, 0.72, 0.71, 0.79, 0.58, 0.47, 0.63, 0.47, 0.4, 0.97, 0.66, 0.67], [0.82, 0, 0.75, 0.79, 0.64, 0.87, 0.84, 0.72, 0.66, 0.72, 0.77, 0.77, 0.77, 0.81, 0.76, 0.77, 0.63, 0.77, 0.78, 0.87, 0.59, 0.42, 0.58, 0.47, 0.34, 0.85, 0.52, 0.57], [0.81, 0, 0.79, 0.84, 0.87, 0.81, 0.85, 0.77, 0.58, 0.57, 0.89, 0.74, 0.67, 0.77, 0.73, 0.67, 0.66, 0.69, 0.79, 0.8, 0.47, 0.45, 0.51, 0.43, 0.28, 0.75, 0.46, 0.49], [0.69, 0, 0.75, 0.88, 0.83, 0.48, 0.75, 0.77, 0.73, 0.63, 0.9, 0.72, 0.74, 0.81, 0.79, 0.65, 0.79, 0.65, 0.82, 0.79, 0.53, 0.41, 0.45, 0.45, 0.3, 0.76, 0.45, 0.42], [0.81, 0, 0.74, 0.87, 0.94, 0.86, 0.88, 0.82, 0.7, 0.67, 0.84, 0.68, 0.81, 0.9, 0.81, 0.66, 0.93, 0.66, 0.82, 0.76, 0.6, 0.4, 0.49, 0.48, 0.39, 0.69, 0.42, 0.43], [0.81, 0, 0.72, 0.78, 0.64, 0.72, 0.67, 0.61, 0.64, 0.62, 0.72, 0.69, 0.82, 0.87, 0.7, 0.7, 0.85, 0.67, 0.81, 0.74, 0.59, 0.35, 0.43, 0.41, 0.37, 0.61, 0.33, 0.32], [0.89, 0, 0.77, 0.85, 0.84, 0.65, 0.88, 0.8, 0.67, 0.71, 0.77, 0.74, 0.83, 0.8, 0.64, 0.61, 0.8, 0.7, 0.89, 0.64, 0.49, 0.36, 0.44, 0.42, 0.3, 0.57, 0.29, 0.26], [0.95, 0, 0.84, 0.66, 0.8, 0.78, 0.8, 0.74, 0.81, 0.67, 0.78, 0.65, 0.79, 0.81, 0.7, 0.71, 0.72, 0.6, 0.8, 0.63, 0.52, 0.34, 0.37, 0.34, 0.26, 0.45, 0.25, 0.23], [0.84, 0, 0.58, 0.83, 0.82, 0.76, 0.75, 0.78, 0.5, 0.57, 0.71, 0.64, 0.79, 0.72, 0.74, 0.76, 0.72, 0.52, 0.67, 0.62, 0.51, 0.35, 0.31, 0.32, 0.2, 0.46, 0.21, 0.2], [0.65, 0, 0.8, 0.88, 0.8, 0.54, 0.81, 0.68, 0.55, 0.58, 0.77, 0.65, 0.72, 0.59, 0.63, 0.63, 0.7, 0.44, 0.59, 0.52, 0.42, 0.3, 0.36, 0.31, 0.18, 0.41, 0.16, 0.19], [0.8, 0, 0.59, 0.81, 0.83, 0.7, 0.76, 0.79, 0.81, 0.76, 0.77, 0.61, 0.69, 0.61, 0.61, 0.6, 0.67, 0.52, 0.61, 0.55, 0.46, 0.34, 0.33, 0.3, 0.19, 0.42, 0.18, 0.15], [0.77, 0, 0.73, 0.84, 0.68, 0.72, 0.83, 0.86, 0.82, 0.81, 0.71, 0.75, 0.89, 0.93, 0.69, 0.71, 0.79, 0.72, 0.74, 0.67, 0.69, 0.65, 0.57, 0.52, 0.52, 0.55, 0.27, 0.33], [0.88, 0, 0.82, 0.83, 0.77, 0.76, 0.75, 0.85, 0.78, 0.9, 0.87, 0.68, 0.89, 0.91, 0.69, 0.72, 0.85, 0.67, 0.77, 0.87, 0.71, 0.78, 0.68, 0.54, 0.69, 0.6, 0.34, 0.46], [0.8, 0, 0.63, 0.65, 0.72, 0.74, 0.79, 0.96, 0.87, 0.97, 0.87, 0.54, 0.71, 0.81, 0.73, 0.79, 0.85, 0.7, 0.75, 0.92, 0.62, 0.83, 0.74, 0.51, 0.7, 0.55, 0.35, 0.4], [0.78, 0, 0.64, 0.64, 0.63, 0.72, 0.8, 0.85, 0.79, 0.86, 0.7, 0.64, 0.68, 0.81, 0.67, 0.9, 0.85, 0.72, 0.72, 0.91, 0.69, 0.75, 0.79, 0.53, 0.57, 0.54, 0.33, 0.41], [0.76, 0, 0.49, 0.55, 0.6, 0.51, 0.64, 0.77, 0.69, 0.72, 0.75, 0.65, 0.72, 0.92, 0.58, 0.92, 0.93, 0.66, 0.68, 0.88, 0.72, 0.8, 0.68, 0.47, 0.55, 0.49, 0.31, 0.36], [0.81, 0, 0.69, 0.69, 0.76, 0.7, 0.56, 0.72, 0.65, 0.54, 0.81, 0.63, 0.7, 0.86, 0.66, 0.8, 0.97, 0.83, 0.74, 0.84, 0.68, 0.78, 0.62, 0.45, 0.54, 0.43, 0.27, 0.31], [0.72, 0, 0.66, 0.72, 0.69, 0.57, 0.59, 0.66, 0.68, 0.72, 0.81, 0.55, 0.79, 0.88, 0.69, 0.79, 0.8, 0.74, 0.7, 0.85, 0.69, 0.76, 0.62, 0.38, 0.54, 0.41, 0.26, 0.29], [0.64, 0, 0.54, 0.69, 0.71, 0.6, 0.55, 0.61, 0.67, 0.74, 0.78, 0.63, 0.86, 0.8, 0.71, 0.82, 0.81, 0.64, 0.71, 0.78, 0.7, 0.75, 0.56, 0.38, 0.5, 0.37, 0.24, 0.28], [0.74, 0, 0.69, 0.69, 0.6, 0.43, 0.49, 0.43, 0.56, 0.79, 0.81, 0.63, 0.86, 0.73, 0.62, 0.77, 0.86, 0.84, 0.73, 0.76, 0.65, 0.72, 0.68, 0.39, 0.52, 0.42, 0.23, 0.34], [0.72, 0, 0.49, 0.66, 0.71, 0.66, 0.6, 0.67, 0.58, 0.83, 0.78, 0.5, 0.87, 0.69, 0.65, 0.73, 0.8, 0.72, 0.65, 0.72, 0.64, 0.74, 0.63, 0.3, 0.4, 0.37, 0.22, 0.3], [0.74, 0, 0.59, 0.69, 0.63, 0.66, 0.68, 0.73, 0.66, 0.72, 0.77, 0.56, 0.92, 0.63, 0.73, 0.68, 0.82, 0.74, 0.67, 0.7, 0.61, 0.61, 0.5, 0.28, 0.36, 0.34, 0.2, 0.23], [0.79, 0, 0.37, 0.71, 0.66, 0.47, 0.59, 0.73, 0.47, 0.6, 0.73, 0.6, 0.91, 0.73, 0.71, 0.52, 0.81, 0.8, 0.66, 0.68, 0.53, 0.61, 0.47, 0.28, 0.31, 0.29, 0.17, 0.23], [0.79, 0, 0.68, 0.73, 0.71, 0.57, 0.61, 0.73, 0.51, 0.52, 0.79, 0.53, 0.88, 0.69, 0.61, 0.6, 0.76, 0.75, 0.61, 0.76, 0.62, 0.61, 0.35, 0.26, 0.26, 0.31, 0.17, 0.21], [0.76, 0, 0.51, 0.61, 0.64, 0.36, 0.61, 0.73, 0.65, 0.66, 0.71, 0.51, 0.85, 0.74, 0.5, 0.73, 0.67, 0.79, 0.6, 0.72, 0.61, 0.49, 0.35, 0.24, 0.28, 0.32, 0.13, 0.19], [0.88, 0, 0.76, 0.8, 0.81, 0.64, 0.76, 0.89, 0.83, 0.89, 0.81, 0.64, 0.87, 0.83, 0.74, 0.78, 0.68, 0.8, 0.74, 0.74, 0.65, 0.53, 0.61, 0.67, 0.68, 0.39, 0.17, 0.27], [0.9, 0, 0.98, 0.97, 0.77, 0.87, 1, 1, 0.94, 0.94, 0.93, 0.78, 0.94, 0.88, 0.84, 0.85, 0.96, 0.8, 0.77, 0.81, 0.81, 0.71, 0.63, 0.67, 0.66, 0.54, 0.25, 0.36], [0.79, 0, 0.87, 1, 0.95, 0.9, 0.89, 0.84, 0.84, 0.95, 0.91, 0.75, 0.91, 0.92, 0.84, 0.91, 0.97, 0.77, 0.8, 0.9, 0.74, 0.69, 0.68, 0.6, 0.64, 0.58, 0.3, 0.45], [0.85, 0, 0.92, 1, 1, 0.93, 0.81, 0.92, 1, 1, 0.86, 0.8, 0.73, 0.79, 0.78, 0.8, 0.92, 0.71, 0.78, 0.88, 0.71, 0.78, 0.75, 0.54, 0.69, 0.47, 0.3, 0.41], [0.81, 0, 0.82, 0.81, 0.83, 0.89, 0.85, 0.92, 0.82, 0.81, 0.61, 0.75, 0.81, 0.82, 0.81, 0.8, 0.81, 0.79, 0.76, 0.84, 0.64, 0.73, 0.75, 0.52, 0.58, 0.42, 0.29, 0.37], [0.85, 0, 0.8, 0.88, 0.85, 0.76, 0.74, 0.87, 0.91, 0.78, 0.52, 0.78, 0.87, 0.85, 0.87, 0.72, 0.9, 0.7, 0.71, 0.76, 0.63, 0.72, 0.68, 0.48, 0.55, 0.44, 0.35, 0.33], [0.83, 0, 0.67, 0.7, 0.68, 0.86, 0.82, 0.58, 0.78, 0.73, 0.77, 0.76, 0.85, 0.81, 0.84, 0.82, 0.9, 0.76, 0.69, 0.85, 0.61, 0.77, 0.59, 0.48, 0.52, 0.41, 0.37, 0.3], [0.82, 0, 0.85, 0.86, 0.85, 0.85, 0.89, 0.84, 0.94, 0.7, 0.82, 0.73, 0.81, 0.74, 0.76, 0.81, 0.82, 0.78, 0.72, 0.84, 0.7, 0.74, 0.6, 0.5, 0.52, 0.38, 0.49, 0.3], [0.7, 0, 0.73, 0.88, 0.86, 0.79, 0.69, 0.49, 0.85, 0.75, 0.87, 0.83, 0.77, 0.67, 0.75, 0.72, 0.84, 0.77, 0.69, 0.82, 0.64, 0.75, 0.62, 0.51, 0.49, 0.38, 0.53, 0.28], [0.8, 0, 0.77, 0.91, 0.95, 0.81, 0.87, 0.71, 0.81, 0.81, 0.86, 0.73, 0.91, 0.82, 0.78, 0.82, 0.92, 0.73, 0.62, 0.68, 0.65, 0.71, 0.72, 0.49, 0.53, 0.38, 0.46, 0.34], [0.79, 0, 0.75, 0.83, 0.71, 0.56, 0.92, 0.88, 0.77, 0.7, 0.76, 0.7, 0.94, 0.74, 0.79, 0.78, 0.76, 0.64, 0.56, 0.71, 0.64, 0.74, 0.67, 0.48, 0.44, 0.31, 0.47, 0.28], [0.9, 0, 0.83, 0.86, 0.79, 0.72, 0.86, 0.77, 0.83, 0.76, 0.63, 0.69, 0.94, 0.74, 0.65, 0.51, 0.84, 0.61, 0.57, 0.56, 0.51, 0.56, 0.56, 0.5, 0.39, 0.26, 0.44, 0.22], [0.97, 0, 0.86, 0.59, 0.8, 0.79, 0.77, 0.74, 0.85, 0.71, 0.71, 0.72, 0.95, 0.79, 0.53, 0.62, 0.84, 0.66, 0.57, 0.58, 0.41, 0.58, 0.53, 0.44, 0.36, 0.23, 0.41, 0.2], [0.85, 0, 0.66, 0.79, 0.78, 0.73, 0.77, 0.69, 0.81, 0.68, 0.67, 0.66, 0.83, 0.72, 0.63, 0.62, 0.76, 0.63, 0.51, 0.62, 0.52, 0.56, 0.45, 0.4, 0.27, 0.21, 0.39, 0.17], [0.62, 0, 0.78, 0.84, 0.76, 0.49, 0.67, 0.7, 0.8, 0.73, 0.7, 0.72, 0.84, 0.67, 0.59, 0.67, 0.74, 0.63, 0.49, 0.62, 0.54, 0.45, 0.42, 0.38, 0.27, 0.19, 0.34, 0.16], [0.78, 0, 0.68, 0.69, 0.76, 0.63, 0.71, 0.77, 0.76, 0.76, 0.8, 0.65, 0.8, 0.6, 0.61, 0.62, 0.69, 0.61, 0.49, 0.61, 0.45, 0.41, 0.38, 0.35, 0.25, 0.16, 0.31, 0.14], [0.79, 0, 0.73, 0.74, 0.7, 0.75, 0.77, 0.78, 0.77, 0.76, 0.82, 0.7, 0.78, 0.68, 0.85, 0.65, 0.76, 0.88, 0.71, 0.74, 0.63, 0.66, 0.43, 0.5, 0.52, 0.42, 0.36, 0.35], [0.9, 0, 0.85, 0.8, 0.68, 0.77, 0.79, 0.75, 0.69, 0.72, 0.88, 0.75, 0.84, 0.83, 0.9, 0.76, 0.89, 0.93, 0.7, 0.86, 0.74, 0.85, 0.48, 0.49, 0.59, 0.4, 0.36, 0.36], [0.78, 0, 0.55, 0.7, 0.69, 0.76, 0.78, 0.73, 0.72, 0.77, 0.9, 0.73, 0.77, 0.93, 0.81, 0.73, 0.89, 0.87, 0.66, 0.86, 0.66, 0.84, 0.38, 0.5, 0.54, 0.34, 0.35, 0.29], [0.78, 0, 0.64, 0.74, 0.76, 0.73, 0.81, 0.67, 0.72, 0.74, 0.9, 0.71, 0.65, 0.95, 0.81, 0.77, 0.9, 0.8, 0.74, 0.87, 0.58, 0.75, 0.36, 0.51, 0.51, 0.29, 0.32, 0.3], [0.77, 0, 0.63, 0.75, 0.6, 0.52, 0.61, 0.5, 0.66, 0.7, 0.9, 0.69, 0.72, 0.99, 0.67, 0.82, 0.88, 0.79, 0.67, 0.8, 0.65, 0.77, 0.4, 0.54, 0.58, 0.27, 0.3, 0.27], [0.81, 0, 0.72, 0.76, 0.73, 0.68, 0.63, 0.49, 0.55, 0.59, 0.87, 0.71, 0.66, 1, 0.68, 0.81, 0.81, 0.77, 0.77, 0.81, 0.65, 0.63, 0.34, 0.49, 0.47, 0.28, 0.27, 0.28], [0.72, 0, 0.68, 0.76, 0.71, 0.55, 0.61, 0.47, 0.57, 0.66, 0.8, 0.65, 0.68, 1, 0.61, 0.73, 0.84, 0.72, 0.71, 0.85, 0.61, 0.66, 0.35, 0.46, 0.48, 0.28, 0.23, 0.26], [0.63, 0, 0.55, 0.69, 0.69, 0.58, 0.62, 0.61, 0.64, 0.61, 0.8, 0.61, 0.69, 1, 0.65, 0.77, 0.81, 0.64, 0.66, 0.8, 0.61, 0.63, 0.35, 0.49, 0.43, 0.33, 0.23, 0.3], [0.73, 0, 0.67, 0.67, 0.59, 0.54, 0.74, 0.73, 0.59, 0.69, 0.76, 0.57, 0.89, 1, 0.66, 0.83, 0.75, 0.7, 0.65, 0.83, 0.73, 0.67, 0.52, 0.56, 0.6, 0.47, 0.27, 0.41], [0.72, 0, 0.49, 0.56, 0.65, 0.63, 0.54, 0.53, 0.55, 0.67, 0.63, 0.63, 0.77, 0.93, 0.66, 0.75, 0.81, 0.73, 0.78, 0.86, 0.62, 0.65, 0.54, 0.48, 0.59, 0.39, 0.25, 0.38], [0.75, 0, 0.6, 0.62, 0.64, 0.66, 0.54, 0.62, 0.54, 0.74, 0.55, 0.56, 0.7, 0.81, 0.65, 0.68, 0.68, 0.74, 0.64, 0.92, 0.55, 0.67, 0.54, 0.46, 0.54, 0.35, 0.25, 0.35], [0.79, 0, 0.5, 0.6, 0.53, 0.46, 0.42, 0.55, 0.61, 0.63, 0.63, 0.57, 0.68, 0.72, 0.63, 0.69, 0.79, 0.71, 0.58, 0.83, 0.5, 0.64, 0.58, 0.41, 0.41, 0.34, 0.2, 0.33], [0.79, 0, 0.66, 0.62, 0.61, 0.55, 0.49, 0.55, 0.6, 0.63, 0.66, 0.59, 0.72, 0.78, 0.63, 0.74, 0.91, 0.67, 0.64, 0.86, 0.57, 0.66, 0.52, 0.33, 0.45, 0.34, 0.18, 0.3], [0.75, 0, 0.52, 0.55, 0.58, 0.41, 0.66, 0.7, 0.51, 0.68, 0.64, 0.59, 0.7, 0.83, 0.58, 0.77, 0.84, 0.75, 0.66, 0.83, 0.61, 0.64, 0.5, 0.39, 0.46, 0.33, 0.2, 0.26], [0.89, 0, 0.78, 0.86, 0.83, 0.72, 0.66, 0.81, 0.84, 0.87, 0.86, 0.7, 0.92, 0.88, 0.67, 0.68, 0.8, 0.7, 0.7, 0.88, 0.67, 0.71, 0.66, 0.67, 0.73, 0.43, 0.23, 0.32], [0.9, 0, 0.99, 0.99, 0.94, 0.99, 1, 1, 0.93, 0.91, 0.99, 0.81, 0.9, 0.95, 0.81, 0.73, 0.86, 0.75, 0.67, 0.71, 0.79, 0.75, 0.73, 0.64, 0.72, 0.48, 0.25, 0.38], [0.79, 0, 0.85, 0.97, 0.96, 1, 0.93, 0.81, 0.87, 0.93, 0.94, 0.77, 0.93, 0.95, 0.73, 0.8, 0.9, 0.7, 0.7, 0.74, 0.7, 0.8, 0.72, 0.58, 0.61, 0.5, 0.27, 0.41], [0.84, 0, 0.91, 0.98, 0.99, 1, 0.87, 0.87, 1, 1, 0.9, 0.81, 0.95, 0.83, 0.78, 0.79, 0.83, 0.62, 0.73, 0.69, 0.78, 0.75, 0.68, 0.52, 0.59, 0.42, 0.27, 0.31], [0.81, 0, 0.82, 0.85, 0.87, 0.93, 0.87, 0.92, 0.79, 0.77, 0.68, 0.8, 0.89, 0.8, 0.81, 0.74, 0.86, 0.73, 0.7, 0.68, 0.7, 0.63, 0.68, 0.51, 0.54, 0.35, 0.23, 0.26], [0.84, 0, 0.81, 0.86, 0.57, 0.81, 0.87, 0.89, 0.91, 0.8, 0.69, 0.86, 0.79, 0.84, 0.89, 0.66, 0.78, 0.71, 0.67, 0.69, 0.67, 0.64, 0.6, 0.48, 0.53, 0.37, 0.3, 0.28], [0.83, 0, 0.71, 0.82, 0.78, 0.85, 0.83, 0.8, 0.83, 0.77, 0.72, 0.81, 0.72, 0.77, 0.87, 0.79, 0.78, 0.7, 0.69, 0.69, 0.63, 0.57, 0.45, 0.41, 0.45, 0.34, 0.35, 0.23], [0.82, 0, 0.83, 0.92, 1, 0.97, 0.89, 0.89, 0.95, 0.78, 0.82, 0.8, 0.76, 0.77, 0.78, 0.71, 0.82, 0.68, 0.78, 0.74, 0.67, 0.51, 0.46, 0.46, 0.41, 0.26, 0.43, 0.21], [0.7, 0, 0.7, 0.77, 0.86, 0.97, 0.91, 0.64, 0.79, 0.77, 0.86, 0.88, 0.82, 0.71, 0.82, 0.77, 0.72, 0.61, 0.66, 0.7, 0.57, 0.54, 0.54, 0.46, 0.43, 0.29, 0.48, 0.21], [0.79, 0, 0.73, 0.83, 0.95, 0.91, 0.82, 0.7, 0.76, 0.78, 0.85, 0.75, 0.91, 0.75, 0.8, 0.99, 0.82, 0.61, 0.82, 0.79, 0.56, 0.59, 0.6, 0.56, 0.54, 0.42, 0.43, 0.4], [0.8, 0, 0.77, 0.82, 0.72, 0.85, 0.82, 0.75, 0.73, 0.68, 0.83, 0.75, 0.88, 0.68, 0.69, 0.88, 0.72, 0.67, 0.85, 0.68, 0.61, 0.72, 0.64, 0.57, 0.42, 0.37, 0.44, 0.41], [0.88, 0, 0.81, 0.87, 0.88, 0.69, 0.89, 0.6, 0.88, 0.85, 0.71, 0.72, 0.92, 0.61, 0.55, 0.81, 0.74, 0.67, 0.85, 0.61, 0.68, 0.68, 0.52, 0.61, 0.36, 0.32, 0.43, 0.33], [0.96, 0, 0.87, 0.72, 0.83, 0.81, 0.75, 0.71, 0.84, 0.74, 0.64, 0.74, 0.94, 0.66, 0.64, 0.79, 0.61, 0.64, 0.81, 0.6, 0.77, 0.69, 0.48, 0.53, 0.31, 0.28, 0.38, 0.32], [0.84, 0, 0.64, 0.76, 0.68, 0.78, 0.8, 0.72, 0.75, 0.69, 0.69, 0.71, 0.91, 0.54, 0.74, 0.81, 0.53, 0.62, 0.77, 0.63, 0.79, 0.57, 0.53, 0.47, 0.3, 0.31, 0.38, 0.29], [0.62, 0, 0.77, 0.82, 0.62, 0.64, 0.58, 0.67, 0.83, 0.82, 0.7, 0.74, 0.97, 0.66, 0.65, 0.86, 0.59, 0.57, 0.85, 0.55, 0.73, 0.66, 0.57, 0.46, 0.33, 0.28, 0.35, 0.29], [0.77, 0, 0.66, 0.75, 0.84, 0.79, 0.72, 0.77, 0.79, 0.8, 0.69, 0.68, 0.97, 0.58, 0.53, 0.78, 0.54, 0.65, 0.89, 0.6, 0.7, 0.72, 0.45, 0.47, 0.34, 0.31, 0.34, 0.3], [0.78, 0, 0.72, 0.75, 0.62, 0.76, 0.8, 0.77, 0.7, 0.83, 0.76, 0.72, 0.96, 0.77, 0.69, 0.71, 0.64, 0.7, 0.86, 0.67, 0.73, 0.65, 0.57, 0.43, 0.47, 0.39, 0.31, 0.36], [0.89, 0, 0.85, 0.79, 0.65, 0.71, 0.77, 0.79, 0.8, 0.78, 0.83, 0.7, 0.94, 0.88, 0.66, 0.79, 0.72, 0.73, 0.89, 0.78, 0.68, 0.69, 0.59, 0.47, 0.43, 0.38, 0.3, 0.46], [0.78, 0, 0.57, 0.74, 0.75, 0.67, 0.71, 0.73, 0.8, 0.85, 0.86, 0.69, 0.95, 0.86, 0.66, 0.86, 0.74, 0.72, 0.93, 0.62, 0.78, 0.76, 0.52, 0.44, 0.37, 0.33, 0.3, 0.39], [0.77, 0, 0.65, 0.75, 0.67, 0.49, 0.77, 0.68, 0.64, 0.83, 0.91, 0.73, 0.87, 0.84, 0.68, 0.86, 0.8, 0.67, 0.92, 0.64, 0.72, 0.7, 0.43, 0.45, 0.32, 0.26, 0.27, 0.37], [0.76, 0, 0.63, 0.75, 0.61, 0.55, 0.61, 0.58, 0.67, 0.77, 0.88, 0.73, 0.85, 0.83, 0.62, 0.89, 0.77, 0.67, 0.79, 0.65, 0.83, 0.7, 0.42, 0.46, 0.27, 0.29, 0.25, 0.33], [0.81, 0, 0.72, 0.77, 0.76, 0.68, 0.57, 0.47, 0.64, 0.8, 0.85, 0.7, 0.86, 0.84, 0.53, 0.98, 0.8, 0.75, 0.85, 0.56, 0.82, 0.54, 0.46, 0.44, 0.26, 0.25, 0.23, 0.28], [0.71, 0, 0.68, 0.76, 0.73, 0.61, 0.6, 0.52, 0.66, 0.82, 0.8, 0.68, 0.94, 0.85, 0.56, 0.95, 0.76, 0.69, 0.88, 0.66, 0.72, 0.63, 0.48, 0.4, 0.3, 0.28, 0.23, 0.28], [0.63, 0, 0.56, 0.68, 0.65, 0.53, 0.64, 0.6, 0.63, 0.74, 0.74, 0.63, 0.96, 0.87, 0.64, 0.87, 0.72, 0.62, 0.84, 0.63, 0.71, 0.62, 0.42, 0.36, 0.31, 0.29, 0.2, 0.26], [0.73, 0, 0.67, 0.67, 0.61, 0.56, 0.75, 0.72, 0.69, 0.77, 0.73, 0.69, 1, 0.87, 0.82, 0.86, 0.71, 0.6, 0.78, 0.68, 0.61, 0.59, 0.43, 0.34, 0.31, 0.25, 0.19, 0.29], [0.72, 0, 0.5, 0.59, 0.67, 0.65, 0.55, 0.51, 0.6, 0.75, 0.72, 0.64, 0.93, 0.78, 0.79, 0.88, 0.74, 0.66, 0.72, 0.6, 0.54, 0.53, 0.46, 0.32, 0.27, 0.25, 0.18, 0.26], [0.74, 0, 0.6, 0.64, 0.67, 0.68, 0.56, 0.61, 0.46, 0.66, 0.72, 0.7, 0.86, 0.64, 0.7, 0.81, 0.72, 0.7, 0.77, 0.61, 0.56, 0.57, 0.43, 0.3, 0.22, 0.19, 0.14, 0.22], [0.78, 0, 0.5, 0.59, 0.51, 0.49, 0.45, 0.54, 0.61, 0.75, 0.7, 0.75, 0.82, 0.56, 0.71, 0.81, 0.62, 0.6, 0.63, 0.57, 0.5, 0.48, 0.33, 0.29, 0.18, 0.16, 0.14, 0.18], [0.78, 0, 0.66, 0.62, 0.61, 0.56, 0.5, 0.54, 0.68, 0.67, 0.66, 0.73, 0.75, 0.57, 0.68, 0.9, 0.59, 0.65, 0.65, 0.5, 0.5, 0.42, 0.27, 0.26, 0.14, 0.16, 0.12, 0.16], [0.75, 0, 0.53, 0.54, 0.58, 0.39, 0.64, 0.69, 0.47, 0.7, 0.74, 0.77, 0.81, 0.59, 0.66, 0.84, 0.58, 0.63, 0.65, 0.45, 0.46, 0.4, 0.26, 0.2, 0.15, 0.16, 0.11, 0.15], [0.85, 0, 0.68, 0.82, 0.8, 0.82, 0.87, 0.65, 0.81, 0.87, 0.82, 0.71, 0.83, 0.64, 0.65, 0.77, 0.64, 0.66, 0.63, 0.6, 0.42, 0.54, 0.55, 0.62, 0.59, 0.35, 0.51, 0.48], [0.86, 0, 0.96, 0.97, 0.96, 1, 1, 0.89, 0.93, 0.9, 1, 0.94, 0.88, 0.77, 0.77, 0.76, 0.72, 0.89, 0.8, 0.86, 0.64, 0.79, 1, 0.99, 1, 0.76, 1, 0.89], [0.79, 0, 0.83, 0.95, 1, 1, 0.98, 0.88, 0.99, 0.87, 1, 0.98, 0.83, 0.76, 0.83, 0.84, 0.68, 0.87, 0.78, 0.74, 0.53, 0.75, 1, 0.93, 0.76, 0.63, 1, 0.69], [0.81, 0, 0.86, 0.88, 0.94, 1, 0.95, 0.86, 0.99, 0.85, 0.94, 0.92, 0.67, 0.72, 0.76, 0.77, 0.71, 0.9, 0.64, 0.76, 0.64, 0.68, 0.97, 0.96, 0.74, 0.65, 1, 0.69], [0.79, 0, 0.73, 0.75, 0.9, 0.84, 0.86, 0.93, 0.94, 0.76, 0.89, 0.86, 0.7, 0.8, 0.7, 0.71, 0.68, 0.85, 0.73, 0.81, 0.7, 0.72, 0.95, 0.93, 0.77, 0.55, 0.96, 0.64], [0.82, 0, 0.81, 0.91, 0.91, 0.74, 0.84, 0.86, 0.83, 0.76, 0.84, 0.91, 0.69, 0.76, 0.77, 0.73, 0.69, 0.72, 0.67, 0.84, 0.58, 0.81, 0.92, 0.97, 0.72, 0.55, 0.91, 0.59], [0.81, 0, 0.75, 0.84, 0.85, 0.96, 0.94, 0.9, 0.95, 0.75, 0.82, 0.86, 0.61, 0.78, 0.84, 0.75, 0.57, 0.87, 0.63, 0.85, 0.62, 0.66, 0.89, 0.97, 0.55, 0.49, 0.92, 0.52], [0.8, 0, 0.79, 0.88, 0.98, 0.97, 0.8, 0.82, 0.96, 0.69, 0.82, 0.79, 0.7, 0.71, 0.92, 0.72, 0.57, 0.68, 0.66, 0.81, 0.59, 0.61, 0.79, 0.91, 0.52, 0.4, 0.83, 0.48], [0.69, 0, 0.71, 0.69, 0.87, 0.93, 0.85, 0.83, 0.94, 0.68, 0.91, 0.73, 0.74, 0.75, 0.93, 0.71, 0.55, 0.65, 0.63, 0.77, 0.63, 0.59, 0.83, 0.78, 0.51, 0.43, 0.72, 0.45], [0.79, 0, 0.69, 0.67, 0.83, 0.85, 0.81, 0.86, 0.83, 0.73, 0.88, 0.71, 0.68, 0.76, 0.95, 0.9, 0.71, 0.64, 0.65, 0.75, 0.83, 0.83, 0.81, 0.82, 0.67, 0.45, 0.71, 0.51], [0.8, 0, 0.71, 0.75, 0.7, 0.81, 0.5, 0.87, 0.92, 0.67, 0.81, 0.68, 0.6, 0.75, 0.86, 0.88, 0.74, 0.75, 0.7, 0.77, 0.85, 0.84, 0.74, 0.71, 0.6, 0.38, 0.68, 0.44], [0.87, 0, 0.73, 0.76, 0.79, 0.76, 0.87, 0.79, 0.84, 0.73, 0.68, 0.67, 0.73, 0.85, 0.85, 0.74, 0.7, 0.82, 0.71, 0.8, 0.79, 0.73, 0.73, 0.72, 0.53, 0.38, 0.57, 0.42], [0.94, 0, 0.87, 0.77, 0.74, 0.69, 0.73, 0.82, 0.93, 0.64, 0.73, 0.72, 0.75, 0.86, 0.8, 0.74, 0.71, 0.8, 0.72, 0.84, 0.76, 0.75, 0.7, 0.72, 0.47, 0.3, 0.61, 0.37], [0.82, 0, 0.5, 0.81, 0.8, 0.74, 0.79, 0.77, 0.85, 0.64, 0.78, 0.59, 0.66, 0.95, 0.76, 0.7, 0.76, 0.59, 0.76, 0.81, 0.75, 0.68, 0.65, 0.61, 0.44, 0.27, 0.55, 0.36], [0.65, 0, 0.77, 0.81, 0.55, 0.75, 0.65, 0.62, 0.85, 0.71, 0.78, 0.58, 0.61, 0.95, 0.73, 0.7, 0.64, 0.66, 0.6, 0.77, 0.77, 0.65, 0.59, 0.62, 0.41, 0.26, 0.47, 0.31], [0.78, 0, 0.53, 0.82, 0.92, 0.86, 0.69, 0.79, 0.81, 0.69, 0.75, 0.61, 0.61, 0.93, 0.73, 0.64, 0.55, 0.63, 0.66, 0.66, 0.77, 0.67, 0.58, 0.62, 0.39, 0.28, 0.46, 0.32], [0.78, 0, 0.7, 0.77, 0.74, 0.8, 0.71, 0.85, 0.74, 0.74, 0.77, 0.74, 0.72, 0.93, 0.79, 0.79, 0.76, 0.65, 0.71, 0.78, 0.86, 0.69, 0.53, 0.58, 0.59, 0.39, 0.43, 0.37], [0.88, 0, 0.82, 0.79, 0.8, 0.8, 0.74, 0.78, 0.89, 0.69, 0.83, 0.98, 0.79, 0.95, 0.77, 0.8, 0.79, 0.73, 0.74, 0.88, 0.89, 0.83, 0.54, 0.55, 0.52, 0.41, 0.37, 0.33], [0.79, 0, 0.6, 0.65, 0.7, 0.65, 0.6, 0.84, 0.89, 0.72, 0.87, 0.99, 0.7, 0.95, 0.64, 0.81, 0.86, 0.76, 0.73, 0.87, 0.95, 0.75, 0.54, 0.51, 0.48, 0.28, 0.34, 0.29], [0.77, 0, 0.63, 0.71, 0.69, 0.56, 0.7, 0.78, 0.88, 0.65, 0.87, 0.95, 0.66, 0.88, 0.67, 0.75, 0.81, 0.7, 0.7, 0.86, 0.8, 0.73, 0.48, 0.48, 0.42, 0.28, 0.32, 0.3], [0.76, 0, 0.55, 0.66, 0.22, 0.46, 0.51, 0.8, 0.87, 0.59, 0.85, 0.96, 0.67, 0.84, 0.67, 0.73, 0.75, 0.6, 0.65, 0.84, 0.8, 0.66, 0.49, 0.49, 0.42, 0.28, 0.26, 0.29], [0.8, 0, 0.67, 0.71, 0.71, 0.62, 0.53, 0.79, 0.89, 0.58, 0.83, 0.95, 0.63, 0.87, 0.79, 0.73, 0.77, 0.76, 0.64, 0.77, 0.88, 0.57, 0.5, 0.49, 0.42, 0.28, 0.28, 0.25], [0.71, 0, 0.67, 0.73, 0.71, 0.55, 0.59, 0.8, 0.87, 0.6, 0.81, 0.94, 0.59, 0.85, 0.87, 0.69, 0.61, 0.74, 0.63, 0.78, 0.82, 0.67, 0.48, 0.43, 0.37, 0.28, 0.24, 0.27], [0.64, 0, 0.48, 0.65, 0.67, 0.48, 0.68, 1, 0.98, 0.93, 1, 0.99, 0.79, 0.84, 0.93, 0.76, 0.73, 0.82, 0.74, 0.85, 0.83, 0.77, 0.94, 0.94, 0.96, 0.66, 0.86, 0.82], [0.74, 0, 0.69, 0.67, 0.58, 0.55, 0.7, 0.84, 0.97, 0.74, 0.99, 0.93, 0.68, 0.72, 0.95, 0.74, 0.88, 0.87, 0.65, 0.84, 0.96, 0.82, 1, 0.98, 0.96, 0.8, 1, 0.87], [0.71, 0, 0.57, 0.67, 0.74, 0.69, 0.71, 0.94, 0.98, 0.98, 0.96, 0.92, 0.6, 0.83, 0.96, 0.77, 0.75, 0.76, 0.82, 0.84, 0.87, 0.78, 1, 1, 0.82, 0.7, 1, 0.81], [0.72, 0, 0.59, 0.68, 0.67, 0.67, 0.69, 0.97, 0.97, 0.82, 0.89, 0.93, 0.53, 0.81, 0.9, 0.7, 0.62, 0.74, 0.81, 0.85, 0.86, 0.7, 1, 1, 0.82, 0.66, 1, 0.79], [0.76, 0, 0.39, 0.66, 0.64, 0.55, 0.57, 0.9, 0.81, 0.83, 0.78, 0.9, 0.48, 0.64, 0.85, 0.65, 0.65, 0.78, 0.71, 0.78, 0.87, 0.71, 1, 0.95, 0.77, 0.57, 0.95, 0.71], [0.76, 0, 0.62, 0.66, 0.65, 0.57, 0.63, 0.68, 0.86, 0.72, 0.63, 0.89, 0.45, 0.68, 0.83, 0.67, 0.64, 0.85, 0.56, 0.77, 0.9, 0.74, 0.99, 1, 0.72, 0.58, 0.97, 0.56], [0.73, 0, 0.43, 0.56, 0.55, 0.45, 0.62, 0.87, 0.83, 0.72, 0.71, 0.9, 0.55, 0.78, 0.78, 0.69, 0.76, 0.76, 0.67, 0.83, 0.85, 0.66, 0.91, 1, 0.64, 0.5, 0.92, 0.57], [0.83, 0, 0.65, 0.75, 0.72, 0.7, 0.73, 0.8, 0.91, 0.7, 0.84, 0.85, 0.56, 0.81, 0.81, 0.65, 0.7, 0.61, 0.7, 0.74, 0.86, 0.74, 0.87, 0.86, 0.56, 0.45, 0.8, 0.47], [0.85, 0, 0.95, 0.95, 0.81, 0.95, 0.99, 0.84, 0.91, 0.62, 0.8, 0.86, 0.69, 0.81, 0.86, 0.69, 0.63, 0.76, 0.63, 0.78, 0.84, 0.71, 0.92, 0.84, 0.6, 0.46, 0.77, 0.49], [0.8, 0, 0.84, 0.98, 1, 1, 0.9, 0.83, 0.92, 0.68, 0.7, 0.87, 0.67, 0.83, 0.84, 0.72, 0.73, 0.81, 0.63, 0.87, 0.8, 0.83, 0.78, 0.75, 0.62, 0.41, 0.73, 0.48], [0.84, 0, 0.88, 0.9, 0.82, 0.96, 0.92, 0.91, 0.93, 0.61, 0.68, 0.83, 0.57, 0.83, 0.79, 0.66, 0.68, 0.88, 0.74, 0.8, 0.75, 0.69, 0.76, 0.72, 0.53, 0.47, 0.64, 0.47], [0.8, 0, 0.74, 0.69, 0.83, 0.7, 0.84, 0.94, 0.92, 0.67, 0.78, 0.8, 0.62, 0.85, 0.58, 0.62, 0.68, 0.78, 0.76, 0.73, 0.73, 0.77, 0.77, 0.73, 0.51, 0.4, 0.59, 0.47], [0.84, 0, 0.81, 0.92, 0.97, 0.88, 0.67, 0.8, 0.88, 0.63, 0.8, 0.79, 0.55, 0.91, 0.73, 0.7, 0.75, 0.8, 0.71, 0.86, 0.69, 0.78, 0.69, 0.67, 0.44, 0.38, 0.6, 0.36], [0.81, 0, 0.7, 0.75, 0.86, 0.93, 0.78, 0.77, 0.93, 0.65, 0.65, 0.86, 0.56, 0.93, 0.82, 0.68, 0.74, 0.85, 0.64, 0.87, 0.76, 0.63, 0.64, 0.6, 0.51, 0.34, 0.48, 0.33], [0.81, 0, 0.81, 0.83, 0.87, 0.71, 0.84, 0.9, 0.98, 0.72, 0.7, 0.85, 0.47, 0.9, 0.82, 0.7, 0.55, 0.72, 0.67, 0.82, 0.78, 0.71, 0.57, 0.65, 0.42, 0.3, 0.49, 0.32], [0.71, 0, 0.72, 0.86, 0.86, 0.73, 0.61, 0.82, 0.95, 0.7, 0.68, 0.84, 0.46, 0.85, 0.75, 0.64, 0.54, 0.59, 0.71, 0.69, 0.74, 0.64, 0.56, 0.55, 0.34, 0.27, 0.46, 0.29], [0.82, 0, 0.75, 0.84, 0.84, 0.74, 0.82, 0.79, 0.85, 0.67, 0.76, 0.84, 0.65, 0.85, 0.78, 0.82, 0.64, 0.71, 0.63, 0.68, 0.81, 0.69, 0.59, 0.45, 0.38, 0.29, 0.4, 0.33], [0.8, 0, 0.68, 0.77, 0.76, 0.33, 0.77, 0.84, 0.91, 0.58, 0.78, 0.85, 0.54, 0.79, 0.77, 0.77, 0.61, 0.78, 0.6, 0.83, 0.82, 0.57, 0.56, 0.45, 0.33, 0.29, 0.34, 0.31], [0.89, 0, 0.75, 0.72, 0.7, 0.75, 0.82, 0.81, 0.9, 0.59, 0.79, 0.75, 0.64, 0.7, 0.73, 0.73, 0.62, 0.8, 0.6, 0.78, 0.67, 0.53, 0.54, 0.36, 0.3, 0.25, 0.34, 0.26], [0.95, 0, 0.86, 0.52, 0.78, 0.68, 0.75, 0.82, 0.94, 0.55, 0.79, 0.75, 0.69, 0.62, 0.72, 0.71, 0.44, 0.72, 0.54, 0.6, 0.66, 0.48, 0.53, 0.39, 0.28, 0.21, 0.31, 0.28], [0.83, 0, 0.53, 0.82, 0.86, 0.78, 0.77, 0.74, 0.85, 0.6, 0.73, 0.66, 0.7, 0.69, 0.71, 0.66, 0.57, 0.52, 0.5, 0.58, 0.71, 0.41, 0.46, 0.35, 0.33, 0.25, 0.29, 0.26], [0.66, 0, 0.79, 0.84, 0.54, 0.69, 0.75, 0.57, 0.79, 0.64, 0.7, 0.67, 0.71, 0.73, 0.66, 0.65, 0.67, 0.48, 0.48, 0.61, 0.65, 0.41, 0.43, 0.33, 0.31, 0.21, 0.27, 0.26], [0.79, 0, 0.55, 0.79, 0.87, 0.77, 0.62, 0.74, 0.75, 0.58, 0.59, 0.61, 0.72, 0.77, 0.65, 0.65, 0.7, 0.55, 0.62, 0.64, 0.78, 0.54, 0.6, 0.61, 0.61, 0.39, 0.53, 0.51], [0.78, 0, 0.71, 0.75, 0.73, 0.8, 0.67, 0.84, 0.82, 0.73, 0.61, 0.76, 0.8, 0.78, 0.75, 0.84, 0.86, 0.75, 0.71, 0.8, 0.89, 0.81, 1, 1, 1, 0.8, 1, 0.9], [0.88, 0, 0.82, 0.79, 0.79, 0.82, 0.76, 0.86, 0.93, 0.71, 0.68, 1, 0.8, 0.82, 0.73, 0.81, 0.91, 0.85, 0.68, 0.88, 1, 0.85, 1, 1, 0.81, 0.72, 1, 0.8], [0.78, 0, 0.58, 0.57, 0.5, 0.69, 0.72, 0.87, 0.95, 0.59, 0.67, 1, 0.73, 0.84, 0.74, 0.82, 0.8, 0.84, 0.73, 0.95, 0.9, 0.79, 1, 1, 0.81, 0.72, 1, 0.86], [0.77, 0, 0.62, 0.7, 0.74, 0.74, 0.74, 0.78, 0.9, 0.62, 0.59, 0.97, 0.69, 0.84, 0.78, 0.76, 0.82, 0.82, 0.73, 0.91, 0.84, 0.84, 1, 1, 0.81, 0.66, 1, 0.78], [0.76, 0, 0.56, 0.67, 0.4, 0.56, 0.54, 0.79, 0.88, 0.49, 0.57, 0.97, 0.69, 0.9, 0.79, 0.76, 0.74, 0.83, 0.68, 0.86, 0.87, 0.9, 0.96, 1, 0.75, 0.58, 0.98, 0.7], [0.8, 0, 0.67, 0.68, 0.66, 0.62, 0.52, 0.79, 0.93, 0.64, 0.7, 0.97, 0.65, 0.93, 0.87, 0.73, 0.7, 0.78, 0.63, 0.78, 0.78, 0.76, 0.96, 1, 0.69, 0.52, 0.97, 0.6], [0.72, 0, 0.66, 0.73, 0.68, 0.49, 0.55, 0.78, 0.88, 0.58, 0.74, 0.96, 0.61, 0.92, 0.94, 0.68, 0.67, 0.7, 0.64, 0.75, 0.71, 0.79, 0.84, 0.95, 0.56, 0.47, 0.89, 0.57], [0.64, 0, 0.5, 0.69, 0.73, 0.63, 0.55, 0.82, 0.88, 0.69, 0.78, 0.96, 0.65, 0.91, 0.94, 0.66, 0.68, 0.79, 0.66, 0.72, 0.77, 0.74, 0.91, 0.84, 0.53, 0.43, 0.79, 0.49], [0.73, 0, 0.68, 0.67, 0.57, 0.34, 0.57, 0.78, 0.83, 0.62, 0.82, 0.94, 0.56, 0.88, 0.94, 0.7, 0.9, 0.75, 0.61, 0.78, 0.85, 0.82, 0.86, 0.8, 0.59, 0.4, 0.79, 0.5], [0.72, 0, 0.55, 0.63, 0.69, 0.65, 0.6, 0.76, 0.86, 0.63, 0.83, 0.97, 0.46, 0.87, 0.97, 0.73, 0.74, 0.78, 0.63, 0.83, 0.79, 0.79, 0.8, 0.76, 0.53, 0.37, 0.74, 0.41], [0.74, 0, 0.62, 0.68, 0.69, 0.69, 0.68, 0.73, 0.76, 0.62, 0.79, 0.95, 0.45, 0.83, 0.99, 0.69, 0.61, 0.78, 0.69, 0.89, 0.86, 0.72, 0.75, 0.68, 0.46, 0.37, 0.61, 0.38], [0.78, 0, 0.47, 0.66, 0.6, 0.5, 0.53, 0.69, 0.79, 0.59, 0.78, 0.92, 0.36, 0.73, 0.95, 0.68, 0.65, 0.82, 0.64, 0.94, 0.88, 0.7, 0.72, 0.71, 0.44, 0.31, 0.64, 0.35], [0.78, 0, 0.65, 0.67, 0.65, 0.53, 0.59, 0.73, 0.77, 0.66, 0.79, 0.9, 0.37, 0.66, 0.89, 0.69, 0.63, 0.8, 0.52, 0.9, 0.87, 0.58, 0.66, 0.61, 0.44, 0.3, 0.58, 0.32], [0.75, 0, 0.49, 0.56, 0.58, 0.38, 0.5, 0.76, 0.85, 0.53, 0.78, 0.91, 0.43, 0.71, 0.9, 0.63, 0.73, 0.74, 0.52, 0.87, 0.97, 0.57, 0.59, 0.62, 0.35, 0.28, 0.48, 0.31], [0.84, 0, 0.63, 0.76, 0.71, 0.72, 0.76, 0.69, 0.75, 0.6, 0.75, 0.91, 0.42, 0.75, 0.88, 0.62, 0.74, 0.78, 0.57, 0.83, 0.9, 0.58, 0.6, 0.58, 0.35, 0.26, 0.49, 0.29], [0.86, 0, 0.95, 0.96, 0.86, 0.92, 0.95, 0.88, 0.93, 0.79, 0.79, 0.89, 0.72, 0.74, 0.92, 0.77, 0.7, 0.84, 0.61, 0.87, 0.88, 0.73, 0.69, 0.52, 0.47, 0.32, 0.46, 0.36], [0.81, 0, 0.85, 0.96, 0.94, 0.96, 0.87, 0.82, 0.86, 0.85, 0.72, 0.88, 0.79, 0.76, 0.99, 0.76, 0.8, 0.87, 0.68, 0.8, 0.87, 0.79, 0.68, 0.59, 0.64, 0.4, 0.39, 0.35], [0.85, 0, 0.89, 0.94, 0.97, 1, 0.93, 0.8, 0.78, 0.82, 0.72, 0.91, 0.73, 0.71, 0.96, 0.79, 0.78, 0.83, 0.66, 0.79, 0.9, 0.84, 0.61, 0.49, 0.6, 0.38, 0.35, 0.32], [0.8, 0, 0.77, 0.74, 0.87, 0.91, 0.85, 0.83, 0.64, 0.8, 0.71, 0.88, 0.8, 0.82, 1, 0.66, 0.77, 0.85, 0.65, 0.85, 0.86, 0.87, 0.6, 0.51, 0.5, 0.37, 0.32, 0.29], [0.85, 0, 0.82, 0.87, 0.8, 0.71, 0.7, 0.75, 0.76, 0.85, 0.75, 0.82, 0.87, 0.77, 0.97, 0.77, 0.73, 0.79, 0.69, 0.86, 0.88, 0.74, 0.64, 0.59, 0.55, 0.36, 0.3, 0.27], [0.82, 0, 0.71, 0.81, 0.74, 0.85, 0.81, 0.69, 0.69, 0.83, 0.75, 0.9, 0.92, 0.81, 0.99, 0.67, 0.71, 0.76, 0.72, 0.88, 0.89, 0.83, 0.63, 0.51, 0.57, 0.39, 0.31, 0.25], [0.81, 0, 0.81, 0.9, 0.93, 0.85, 0.87, 0.7, 0.65, 0.88, 0.8, 0.81, 0.81, 0.77, 0.87, 0.72, 0.78, 0.86, 0.68, 0.83, 0.93, 0.79, 0.67, 0.54, 0.6, 0.37, 0.26, 0.25], [0.7, 0, 0.71, 0.84, 0.79, 0.6, 0.68, 0.65, 0.61, 0.76, 0.76, 0.77, 0.65, 0.78, 0.87, 0.76, 0.78, 0.82, 0.77, 0.85, 0.92, 0.81, 0.63, 0.57, 0.59, 0.39, 0.23, 0.28], [0.82, 0, 0.74, 0.84, 0.89, 0.83, 0.79, 0.79, 0.67, 0.72, 0.67, 0.82, 0.66, 0.73, 0.91, 0.71, 0.85, 0.85, 0.78, 0.75, 0.85, 0.75, 0.68, 0.56, 0.56, 0.37, 0.27, 0.34], [0.81, 0, 0.7, 0.64, 0.79, 0.82, 0.79, 0.96, 0.74, 0.83, 0.67, 0.84, 0.67, 0.81, 0.95, 0.59, 0.85, 0.73, 0.75, 0.69, 0.85, 0.78, 0.65, 0.59, 0.53, 0.36, 0.24, 0.3], [0.89, 0, 0.75, 0.84, 0.86, 0.6, 0.75, 0.81, 0.81, 0.78, 0.65, 0.71, 0.61, 0.83, 0.9, 0.64, 0.84, 0.65, 0.83, 0.75, 0.89, 0.86, 0.58, 0.58, 0.61, 0.42, 0.24, 0.33], [0.95, 0, 0.85, 0.71, 0.85, 0.76, 0.69, 0.71, 0.7, 0.81, 0.66, 0.77, 0.65, 0.74, 0.82, 0.6, 0.78, 0.66, 0.75, 0.74, 0.77, 0.86, 0.7, 0.61, 0.62, 0.44, 0.23, 0.33], [0.83, 0, 0.49, 0.85, 0.86, 0.74, 0.78, 0.85, 0.65, 0.87, 0.55, 0.7, 0.53, 0.7, 0.87, 0.56, 0.72, 0.73, 0.74, 0.7, 0.76, 0.82, 0.61, 0.6, 0.54, 0.44, 0.25, 0.31], [0.66, 0, 0.78, 0.84, 0.78, 0.61, 0.83, 0.92, 0.5, 0.78, 0.5, 0.68, 0.63, 0.69, 0.82, 0.52, 0.66, 0.77, 0.74, 0.65, 0.68, 0.77, 0.64, 0.57, 0.53, 0.41, 0.2, 0.31], [0.79, 0, 0.56, 0.71, 0.71, 0.74, 0.63, 0.9, 0.66, 0.74, 0.61, 0.74, 0.64, 0.64, 0.86, 0.54, 0.65, 0.73, 0.69, 0.69, 0.77, 0.85, 0.69, 0.6, 0.61, 0.44, 0.24, 0.3], [0.77, 0, 0.7, 0.79, 0.64, 0.72, 0.74, 0.87, 0.79, 0.94, 0.67, 0.83, 0.87, 0.69, 0.86, 0.61, 0.78, 0.78, 0.85, 0.82, 0.8, 0.86, 0.71, 0.6, 0.66, 0.52, 0.24, 0.34], [0.88, 0, 0.82, 0.78, 0.78, 0.77, 0.84, 0.91, 0.86, 0.99, 0.73, 0.87, 1, 0.63, 0.9, 0.65, 0.81, 0.79, 0.93, 0.78, 0.86, 0.94, 0.66, 0.58, 0.65, 0.5, 0.24, 0.36], [0.79, 0, 0.57, 0.6, 0.48, 0.68, 0.76, 0.89, 0.84, 0.92, 0.66, 0.87, 1, 0.7, 0.76, 0.69, 0.79, 0.76, 0.9, 0.84, 0.81, 0.99, 0.7, 0.6, 0.57, 0.47, 0.25, 0.33], [0.77, 0, 0.62, 0.74, 0.79, 0.77, 0.77, 0.96, 0.88, 0.91, 0.67, 0.84, 1, 0.67, 0.81, 0.66, 0.8, 0.73, 0.8, 0.8, 0.74, 1, 0.69, 0.56, 0.57, 0.42, 0.25, 0.31], [0.75, 0, 0.58, 0.72, 0.75, 0.73, 0.87, 0.91, 0.84, 0.89, 0.57, 0.81, 1, 0.56, 0.86, 0.76, 0.76, 0.79, 0.82, 0.86, 0.8, 0.97, 0.66, 0.58, 0.63, 0.46, 0.26, 0.31], [0.8, 0, 0.67, 0.68, 0.81, 0.79, 0.72, 0.89, 0.85, 0.79, 0.46, 0.8, 1, 0.58, 0.92, 0.79, 0.7, 0.82, 0.81, 0.84, 0.79, 1, 0.62, 0.65, 0.66, 0.47, 0.23, 0.31], [0.71, 0, 0.67, 0.76, 0.71, 0.64, 0.57, 0.61, 0.86, 0.91, 0.68, 0.85, 1, 0.56, 0.86, 0.76, 0.62, 0.83, 0.83, 0.75, 0.81, 0.96, 0.64, 0.59, 0.62, 0.44, 0.24, 0.33], [0.63, 0, 0.5, 0.74, 0.82, 0.76, 0.82, 0.63, 0.82, 0.94, 0.63, 0.72, 1, 0.67, 0.86, 0.74, 0.75, 0.75, 0.77, 0.85, 0.75, 1, 0.63, 0.55, 0.57, 0.42, 0.21, 0.29], [0.73, 0, 0.7, 0.72, 0.65, 0.51, 0.76, 0.83, 0.83, 0.9, 0.69, 0.69, 0.95, 0.84, 0.93, 0.68, 0.88, 0.66, 0.84, 0.96, 0.75, 0.94, 0.71, 0.6, 0.67, 0.44, 0.23, 0.36], [0.71, 0, 0.53, 0.61, 0.69, 0.65, 0.61, 0.71, 0.81, 0.79, 0.55, 0.77, 0.92, 0.73, 0.92, 0.55, 0.81, 0.7, 0.84, 0.75, 0.78, 0.98, 0.69, 0.6, 0.68, 0.46, 0.23, 0.3], [0.75, 0, 0.63, 0.64, 0.59, 0.66, 0.63, 0.76, 0.84, 0.92, 0.67, 0.64, 0.89, 0.72, 0.88, 0.66, 0.77, 0.65, 0.8, 0.83, 0.76, 1, 0.7, 0.56, 0.65, 0.42, 0.23, 0.31], [0.78, 0, 0.45, 0.67, 0.57, 0.47, 0.63, 0.82, 0.77, 0.86, 0.58, 0.65, 0.77, 0.67, 0.93, 0.67, 0.74, 0.72, 0.74, 0.77, 0.79, 0.93, 0.71, 0.58, 0.58, 0.46, 0.23, 0.3], [0.78, 0, 0.65, 0.72, 0.76, 0.66, 0.64, 0.82, 0.73, 0.8, 0.49, 0.66, 0.87, 0.52, 0.9, 0.53, 0.64, 0.65, 0.77, 0.78, 0.75, 0.93, 0.65, 0.62, 0.55, 0.4, 0.21, 0.29], [0.75, 0, 0.48, 0.66, 0.74, 0.55, 0.77, 0.72, 0.79, 0.93, 0.55, 0.68, 0.91, 0.46, 0.9, 0.53, 0.58, 0.62, 0.75, 0.71, 0.72, 0.92, 0.62, 0.56, 0.6, 0.42, 0.23, 0.32], [0.88, 0, 0.75, 0.83, 0.74, 0.6, 0.55, 0.85, 0.87, 0.89, 0.77, 0.68, 0.99, 0.62, 0.88, 0.64, 0.77, 0.83, 0.72, 0.8, 0.73, 0.88, 0.77, 0.76, 0.81, 0.5, 0.53, 0.53], [0.9, 0, 0.98, 0.97, 0.81, 0.83, 0.93, 0.88, 0.93, 0.78, 0.96, 0.81, 1, 0.82, 0.95, 0.94, 0.83, 0.93, 0.98, 0.88, 0.87, 1, 1, 1, 1, 0.79, 1, 0.93], [0.79, 0, 0.85, 0.96, 0.87, 0.87, 0.85, 0.83, 0.92, 0.97, 0.96, 0.67, 0.91, 0.85, 0.81, 0.94, 0.8, 0.74, 1, 0.78, 0.8, 0.9, 1, 0.98, 0.83, 0.66, 1, 0.8], [0.84, 0, 0.9, 0.96, 0.97, 0.94, 0.84, 0.93, 0.93, 0.96, 0.89, 0.57, 0.88, 0.91, 0.87, 0.94, 0.73, 0.79, 0.96, 0.8, 0.81, 0.9, 1, 1, 0.81, 0.66, 1, 0.78], [0.81, 0, 0.79, 0.8, 0.78, 0.88, 0.87, 0.87, 0.66, 0.86, 0.85, 0.71, 0.85, 0.86, 0.94, 0.77, 0.72, 0.77, 0.92, 0.76, 0.69, 0.95, 0.96, 0.97, 0.77, 0.6, 0.99, 0.75], [0.86, 0, 0.83, 0.86, 0.76, 0.76, 0.66, 0.72, 0.89, 0.78, 0.74, 0.63, 0.86, 0.94, 0.79, 0.77, 0.82, 0.74, 0.88, 0.86, 0.64, 0.96, 0.95, 1, 0.68, 0.54, 0.93, 0.66], [0.83, 0, 0.73, 0.75, 0.69, 0.85, 0.72, 0.71, 0.82, 0.93, 0.65, 0.66, 0.91, 0.89, 0.88, 0.83, 0.82, 0.82, 0.8, 0.94, 0.69, 0.86, 0.93, 1, 0.62, 0.5, 0.94, 0.56], [0.83, 0, 0.83, 0.86, 0.91, 0.87, 0.85, 0.58, 0.75, 0.77, 0.71, 0.68, 0.9, 0.97, 0.96, 0.82, 0.71, 0.73, 0.77, 0.85, 0.64, 0.91, 0.8, 0.92, 0.54, 0.45, 0.86, 0.51], [0.69, 0, 0.72, 0.84, 0.79, 0.71, 0.66, 0.74, 0.71, 0.81, 0.67, 0.74, 0.88, 0.86, 0.86, 0.77, 0.78, 0.81, 0.88, 0.72, 0.67, 0.8, 0.86, 0.83, 0.51, 0.44, 0.75, 0.43], [0.8, 0, 0.72, 0.83, 0.9, 0.8, 0.78, 0.74, 0.81, 0.83, 0.78, 0.67, 0.92, 0.93, 0.81, 0.84, 0.88, 0.91, 0.85, 0.64, 0.75, 0.84, 0.81, 0.78, 0.5, 0.46, 0.75, 0.51], [0.79, 0, 0.69, 0.67, 0.7, 0.69, 0.81, 0.82, 0.77, 0.8, 0.79, 0.61, 0.86, 0.74, 0.96, 0.69, 0.81, 0.91, 0.84, 0.75, 0.64, 0.8, 0.77, 0.72, 0.49, 0.35, 0.72, 0.38], [0.89, 0, 0.79, 0.83, 0.83, 0.69, 0.81, 0.75, 0.75, 0.8, 0.76, 0.63, 0.84, 0.71, 0.89, 0.67, 0.8, 0.89, 0.75, 0.89, 0.59, 0.77, 0.75, 0.69, 0.47, 0.34, 0.61, 0.37], [0.97, 0, 0.88, 0.67, 0.85, 0.81, 0.78, 0.75, 0.71, 0.54, 0.78, 0.66, 0.77, 0.77, 0.83, 0.62, 0.73, 0.9, 0.71, 0.88, 0.56, 0.81, 0.77, 0.68, 0.46, 0.32, 0.62, 0.32], [0.85, 0, 0.54, 0.84, 0.82, 0.71, 0.75, 0.82, 0.71, 0.75, 0.69, 0.72, 0.86, 0.79, 0.73, 0.53, 0.77, 0.89, 0.64, 0.8, 0.58, 0.81, 0.71, 0.58, 0.39, 0.28, 0.56, 0.3], [0.59, 0, 0.79, 0.85, 0.74, 0.38, 0.68, 0.77, 0.73, 0.71, 0.65, 0.61, 0.81, 0.79, 0.81, 0.52, 0.82, 0.88, 0.68, 0.8, 0.62, 0.76, 0.63, 0.61, 0.35, 0.3, 0.45, 0.26], [0.77, 0, 0.61, 0.71, 0.71, 0.61, 0.65, 0.73, 0.74, 0.73, 0.67, 0.61, 0.83, 0.81, 0.82, 0.59, 0.79, 0.82, 0.75, 0.77, 0.61, 0.74, 0.62, 0.58, 0.39, 0.28, 0.46, 0.25], [0.78, 0, 0.76, 0.8, 0.69, 0.72, 0.69, 0.66, 0.68, 0.52, 0.77, 0.69, 0.97, 0.73, 0.76, 0.83, 0.7, 0.91, 0.97, 0.84, 0.73, 0.71, 0.6, 0.52, 0.45, 0.36, 0.44, 0.39], [0.9, 0, 0.84, 0.8, 0.8, 0.8, 0.72, 0.91, 0.9, 0.8, 0.8, 0.93, 0.91, 0.84, 0.84, 0.98, 0.72, 0.85, 0.95, 0.86, 0.8, 0.71, 0.56, 0.52, 0.41, 0.32, 0.37, 0.38], [0.78, 0, 0.53, 0.58, 0.52, 0.73, 0.76, 0.89, 0.85, 0.66, 0.83, 0.96, 0.91, 0.72, 0.83, 1, 0.69, 0.79, 0.97, 0.8, 0.82, 0.73, 0.58, 0.47, 0.33, 0.32, 0.33, 0.28], [0.77, 0, 0.65, 0.75, 0.79, 0.75, 0.76, 0.97, 0.83, 0.69, 0.77, 0.92, 0.96, 0.64, 0.92, 0.84, 0.73, 0.8, 0.91, 0.84, 0.8, 0.73, 0.51, 0.46, 0.36, 0.29, 0.31, 0.25], [0.76, 0, 0.63, 0.75, 0.71, 0.51, 0.55, 0.93, 0.83, 0.69, 0.72, 0.89, 0.96, 0.68, 0.95, 0.58, 0.73, 0.95, 0.86, 0.77, 0.84, 0.74, 0.48, 0.42, 0.31, 0.29, 0.26, 0.23], [0.8, 0, 0.68, 0.66, 0.69, 0.68, 0.47, 0.93, 0.77, 0.67, 0.63, 0.91, 0.96, 0.65, 0.94, 0.61, 0.73, 0.94, 0.88, 0.72, 0.83, 0.73, 0.5, 0.43, 0.33, 0.25, 0.27, 0.18], [0.71, 0, 0.64, 0.72, 0.7, 0.5, 0.48, 0.93, 0.8, 0.62, 0.59, 0.89, 0.9, 0.64, 0.96, 0.72, 0.74, 0.9, 0.95, 0.75, 0.8, 0.77, 0.47, 0.47, 0.37, 0.23, 0.22, 0.2], [0.63, 0, 0.49, 0.71, 0.75, 0.63, 0.55, 0.88, 0.8, 0.73, 0.61, 0.91, 0.92, 0.63, 0.99, 0.84, 0.73, 0.94, 0.84, 0.7, 0.76, 0.71, 0.48, 0.41, 0.35, 0.29, 0.19, 0.23], [0.73, 0, 0.68, 0.69, 0.68, 0.52, 0.61, 0.91, 0.83, 0.65, 0.62, 0.99, 0.94, 0.68, 1, 0.88, 0.72, 0.91, 0.8, 0.73, 0.71, 0.65, 0.49, 0.44, 0.38, 0.36, 0.23, 0.34], [0.71, 0, 0.55, 0.58, 0.55, 0.62, 0.61, 0.85, 0.73, 0.72, 0.68, 0.86, 0.81, 0.56, 1, 0.66, 0.6, 0.95, 0.77, 0.69, 0.67, 0.55, 0.44, 0.41, 0.31, 0.22, 0.19, 0.21], [0.74, 0, 0.63, 0.65, 0.62, 0.65, 0.67, 0.89, 0.75, 0.59, 0.58, 0.92, 0.75, 0.63, 1, 0.73, 0.58, 0.87, 0.76, 0.79, 0.69, 0.63, 0.41, 0.39, 0.32, 0.24, 0.14, 0.17], [0.78, 0, 0.45, 0.68, 0.64, 0.49, 0.49, 0.86, 0.8, 0.68, 0.52, 0.81, 0.7, 0.62, 0.93, 0.73, 0.54, 0.87, 0.73, 0.89, 0.63, 0.67, 0.37, 0.32, 0.31, 0.24, 0.13, 0.18], [0.78, 0, 0.65, 0.7, 0.7, 0.57, 0.6, 0.83, 0.82, 0.61, 0.57, 0.91, 0.62, 0.56, 0.96, 0.78, 0.52, 0.83, 0.7, 0.89, 0.68, 0.73, 0.38, 0.37, 0.28, 0.22, 0.12, 0.16], [0.75, 0, 0.47, 0.6, 0.65, 0.41, 0.55, 0.88, 0.76, 0.68, 0.52, 0.85, 0.69, 0.63, 0.91, 0.74, 0.5, 0.72, 0.65, 0.79, 0.59, 0.53, 0.44, 0.35, 0.31, 0.22, 0.1, 0.14], [0.85, 0, 0.69, 0.79, 0.71, 0.71, 0.56, 0.78, 0.78, 0.81, 0.81, 0.87, 0.8, 0.64, 1, 0.7, 0.59, 0.78, 0.7, 0.73, 0.55, 0.6, 0.44, 0.36, 0.26, 0.24, 0.11, 0.16], [0.87, 0, 0.96, 0.97, 0.82, 0.93, 1, 0.9, 0.73, 0.91, 0.99, 0.96, 0.87, 0.63, 1, 0.83, 0.71, 0.73, 0.8, 0.84, 0.66, 0.82, 0.65, 0.5, 0.5, 0.39, 0.19, 0.26], [0.79, 0, 0.85, 0.99, 0.98, 0.96, 0.88, 0.85, 0.91, 1, 0.99, 0.93, 0.81, 0.65, 0.94, 0.88, 0.74, 0.83, 0.82, 0.91, 0.71, 0.79, 0.67, 0.58, 0.6, 0.45, 0.26, 0.34], [0.84, 0, 0.88, 0.95, 0.94, 0.96, 0.86, 0.96, 0.88, 0.96, 0.85, 1, 0.76, 0.75, 0.92, 0.87, 0.68, 0.85, 0.76, 0.85, 0.67, 0.82, 0.58, 0.52, 0.56, 0.4, 0.26, 0.3], [0.79, 0, 0.73, 0.58, 0.94, 0.9, 0.87, 0.9, 0.79, 0.89, 0.83, 0.89, 0.82, 0.85, 0.99, 0.78, 0.71, 0.78, 0.68, 0.8, 0.69, 0.75, 0.62, 0.52, 0.53, 0.35, 0.22, 0.28], [0.84, 0, 0.84, 0.9, 0.88, 0.71, 0.71, 0.91, 0.88, 0.86, 0.88, 0.94, 0.78, 0.74, 0.99, 0.75, 0.75, 0.75, 0.71, 0.81, 0.66, 0.77, 0.56, 0.43, 0.53, 0.33, 0.23, 0.25], [0.81, 0, 0.74, 0.75, 0.64, 0.86, 0.81, 0.83, 0.86, 0.91, 0.77, 0.89, 0.79, 0.78, 0.93, 0.79, 0.74, 0.76, 0.67, 0.84, 0.68, 0.64, 0.44, 0.39, 0.47, 0.32, 0.17, 0.21], [0.81, 0, 0.79, 0.82, 0.85, 0.83, 0.87, 0.83, 0.78, 0.86, 0.92, 0.84, 0.74, 0.78, 0.9, 0.75, 0.74, 0.75, 0.68, 0.78, 0.57, 0.64, 0.45, 0.35, 0.42, 0.3, 0.15, 0.2], [0.69, 0, 0.74, 0.88, 0.85, 0.65, 0.74, 0.9, 0.74, 0.8, 0.93, 0.8, 0.8, 0.81, 0.88, 0.67, 0.72, 0.7, 0.79, 0.77, 0.6, 0.68, 0.42, 0.35, 0.36, 0.27, 0.14, 0.21], [0.8, 0, 0.73, 0.88, 0.95, 0.86, 0.83, 0.74, 0.7, 0.86, 0.82, 0.78, 0.83, 0.87, 0.96, 0.81, 0.75, 0.79, 0.74, 0.74, 0.58, 0.67, 0.43, 0.38, 0.37, 0.25, 0.13, 0.27], [0.79, 0, 0.69, 0.76, 0.67, 0.72, 0.71, 0.76, 0.82, 0.73, 0.87, 0.79, 0.84, 0.73, 0.94, 0.83, 0.77, 0.8, 0.79, 0.73, 0.58, 0.61, 0.37, 0.32, 0.31, 0.21, 0.11, 0.22], [0.88, 0, 0.78, 0.83, 0.81, 0.63, 0.87, 0.81, 0.84, 0.85, 0.85, 0.78, 0.86, 0.79, 0.83, 0.72, 0.76, 0.76, 0.67, 0.67, 0.58, 0.56, 0.35, 0.35, 0.27, 0.17, 0.11, 0.19], [0.95, 0, 0.83, 0.65, 0.77, 0.76, 0.8, 0.85, 0.86, 0.86, 0.82, 0.79, 0.74, 0.75, 0.8, 0.77, 0.67, 0.82, 0.69, 0.73, 0.58, 0.61, 0.35, 0.28, 0.24, 0.16, 0.08, 0.17], [0.84, 0, 0.58, 0.82, 0.83, 0.75, 0.72, 0.82, 0.76, 0.79, 0.8, 0.7, 0.63, 0.69, 0.89, 0.87, 0.69, 0.86, 0.72, 0.72, 0.65, 0.6, 0.28, 0.25, 0.23, 0.15, 0.09, 0.15], [0.65, 0, 0.8, 0.89, 0.81, 0.51, 0.79, 0.76, 0.78, 0.85, 0.79, 0.82, 0.72, 0.65, 0.9, 0.68, 0.58, 0.87, 0.77, 0.73, 0.63, 0.43, 0.3, 0.24, 0.21, 0.14, 0.07, 0.13], [0.78, 0, 0.71, 0.77, 0.89, 0.82, 0.86, 0.88, 0.9, 0.76, 0.68, 0.83, 0.89, 0.73, 0.84, 0.77, 0.67, 0.87, 0.78, 0.78, 0.64, 0.45, 0.57, 0.62, 0.64, 0.27, 0.13, 0.21], [0.75, 0, 0.8, 0.81, 0.67, 0.88, 0.91, 0.88, 0.89, 0.89, 0.74, 0.82, 0.87, 0.87, 0.78, 0.78, 0.83, 0.91, 0.76, 0.88, 0.64, 0.62, 0.57, 0.59, 0.62, 0.31, 0.13, 0.23], [0.88, 0, 0.79, 0.83, 0.61, 0.85, 0.78, 0.83, 0.82, 0.76, 0.83, 0.88, 0.78, 0.87, 0.74, 0.78, 0.93, 0.96, 0.8, 0.82, 0.66, 0.68, 0.48, 0.5, 0.47, 0.25, 0.12, 0.22], [0.8, 0, 0.74, 0.81, 0.89, 0.88, 0.91, 0.93, 0.8, 0.62, 0.84, 0.74, 0.7, 0.85, 0.91, 0.85, 0.88, 0.96, 0.82, 0.82, 0.68, 0.62, 0.43, 0.49, 0.46, 0.19, 0.09, 0.17], [0.78, 0, 0.74, 0.76, 0.74, 0.81, 0.82, 0.77, 0.74, 0.73, 0.73, 0.67, 0.74, 0.9, 0.85, 0.94, 0.86, 0.9, 0.79, 0.88, 0.75, 0.65, 0.42, 0.41, 0.36, 0.16, 0.08, 0.13], [0.72, 0, 0.62, 0.64, 0.72, 0.56, 0.64, 0.71, 0.9, 0.53, 0.76, 0.7, 0.67, 0.89, 0.85, 0.92, 0.91, 0.99, 0.82, 0.82, 0.78, 0.64, 0.45, 0.33, 0.29, 0.12, 0.06, 0.11], [0.82, 0, 0.75, 0.72, 0.78, 0.76, 0.69, 0.69, 0.9, 0.78, 0.86, 0.66, 0.76, 0.89, 0.71, 0.82, 0.87, 0.96, 0.82, 0.81, 0.78, 0.65, 0.41, 0.27, 0.23, 0.1, 0.05, 0.08], [0.68, 0, 0.6, 0.53, 0.61, 0.7, 0.7, 0.77, 0.85, 0.84, 0.8, 0.63, 0.69, 0.87, 0.63, 0.83, 0.72, 0.82, 0.78, 0.81, 0.71, 0.69, 0.41, 0.25, 0.2, 0.09, 0.04, 0.08], [0.64, 0, 0.57, 0.7, 0.79, 0.77, 0.62, 0.7, 0.81, 0.83, 0.76, 0.67, 0.76, 0.83, 0.73, 0.83, 0.77, 1, 0.85, 0.84, 0.81, 0.68, 0.43, 0.27, 0.3, 0.19, 0.11, 0.21], [0.72, 0, 0.67, 0.69, 0.68, 0.69, 0.53, 0.52, 0.67, 0.86, 0.81, 0.69, 0.93, 0.88, 0.81, 1, 1, 0.98, 0.91, 0.8, 0.9, 0.68, 0.56, 0.43, 0.49, 0.38, 0.21, 0.39], [0.7, 0, 0.54, 0.65, 0.77, 0.75, 0.69, 0.66, 0.82, 0.83, 0.75, 0.73, 0.73, 0.89, 0.87, 1, 0.94, 0.99, 0.95, 0.81, 0.85, 0.81, 0.55, 0.44, 0.37, 0.34, 0.17, 0.35], [0.72, 0, 0.66, 0.73, 0.63, 0.71, 0.68, 0.6, 0.82, 0.79, 0.81, 0.71, 0.76, 0.8, 0.72, 0.94, 0.92, 0.97, 1, 0.82, 0.89, 0.76, 0.49, 0.48, 0.33, 0.29, 0.16, 0.33], [0.81, 0, 0.57, 0.69, 0.67, 0.57, 0.6, 0.73, 0.77, 0.71, 0.85, 0.63, 0.82, 0.75, 0.8, 0.78, 0.76, 0.99, 1, 0.89, 0.92, 0.85, 0.5, 0.42, 0.29, 0.26, 0.15, 0.32], [0.8, 0, 0.7, 0.72, 0.71, 0.6, 0.6, 0.76, 0.74, 0.71, 0.79, 0.76, 0.88, 0.79, 0.8, 0.82, 0.88, 0.87, 0.93, 0.84, 0.96, 0.8, 0.55, 0.43, 0.29, 0.28, 0.16, 0.28], [0.74, 0, 0.36, 0.63, 0.69, 0.42, 0.7, 0.74, 0.83, 0.78, 0.81, 0.73, 0.87, 0.74, 0.74, 0.76, 0.9, 0.89, 0.96, 0.78, 0.92, 0.88, 0.56, 0.41, 0.32, 0.26, 0.15, 0.28], [0.84, 0, 0.6, 0.77, 0.75, 0.75, 0.76, 0.51, 0.79, 0.68, 0.82, 0.75, 0.88, 0.82, 0.75, 0.71, 0.87, 0.89, 0.99, 0.85, 0.9, 0.86, 0.55, 0.43, 0.37, 0.4, 0.24, 0.31], [0.85, 0, 0.95, 0.96, 0.84, 0.94, 0.99, 0.73, 0.78, 0.82, 0.94, 0.82, 0.94, 0.85, 0.73, 0.9, 0.81, 0.9, 0.92, 0.86, 0.9, 0.74, 0.58, 0.44, 0.51, 0.88, 0.75, 0.98], [0.8, 0, 0.83, 0.98, 0.99, 0.97, 0.88, 0.73, 0.81, 0.92, 0.97, 0.76, 0.86, 0.78, 0.66, 0.96, 0.79, 0.89, 0.91, 0.86, 0.74, 0.75, 0.69, 0.53, 0.49, 1, 0.78, 1], [0.83, 0, 0.86, 0.94, 0.93, 0.97, 0.88, 0.53, 0.74, 0.83, 0.84, 0.72, 0.79, 0.78, 0.79, 0.94, 0.82, 0.8, 0.83, 0.87, 0.72, 0.8, 0.67, 0.55, 0.48, 1, 0.73, 0.88], [0.79, 0, 0.69, 0.6, 0.94, 0.89, 0.87, 0.74, 0.77, 0.58, 0.69, 0.73, 0.75, 0.77, 0.83, 0.76, 0.81, 0.78, 0.8, 0.9, 0.8, 0.77, 0.66, 0.58, 0.42, 0.94, 0.65, 0.76], [0.83, 0, 0.82, 0.89, 0.87, 0.73, 0.73, 0.76, 0.89, 0.62, 0.75, 0.65, 0.8, 0.71, 0.88, 0.89, 0.77, 0.75, 0.84, 0.95, 0.77, 0.74, 0.63, 0.52, 0.36, 0.94, 0.65, 0.64], [0.81, 0, 0.75, 0.79, 0.68, 0.87, 0.84, 0.82, 0.77, 0.75, 0.79, 0.79, 0.88, 0.83, 0.69, 0.81, 0.74, 0.88, 0.84, 0.9, 0.83, 0.73, 0.6, 0.49, 0.29, 0.83, 0.52, 0.55], [0.8, 0, 0.78, 0.84, 0.87, 0.82, 0.85, 0.85, 0.76, 0.54, 0.92, 0.71, 0.77, 0.82, 0.69, 0.76, 0.83, 0.81, 0.93, 0.9, 0.8, 0.79, 0.6, 0.45, 0.29, 0.75, 0.47, 0.46], [0.68, 0, 0.74, 0.87, 0.82, 0.53, 0.74, 0.82, 0.78, 0.74, 0.93, 0.76, 0.75, 0.82, 0.68, 0.8, 0.85, 0.83, 0.91, 0.88, 0.86, 0.81, 0.59, 0.49, 0.32, 0.75, 0.43, 0.42], [0.81, 0, 0.75, 0.88, 0.94, 0.85, 0.85, 0.79, 0.89, 0.65, 0.87, 0.67, 0.81, 0.88, 0.72, 0.73, 0.93, 0.8, 0.93, 0.91, 0.91, 0.78, 0.62, 0.51, 0.42, 0.67, 0.41, 0.4], [0.79, 0, 0.71, 0.78, 0.62, 0.71, 0.65, 0.72, 0.76, 0.64, 0.74, 0.7, 0.86, 0.9, 0.71, 0.73, 0.87, 0.8, 0.85, 0.83, 0.91, 0.76, 0.6, 0.45, 0.4, 0.59, 0.31, 0.29], [0.88, 0, 0.76, 0.85, 0.85, 0.67, 0.86, 0.87, 0.89, 0.76, 0.75, 0.74, 0.82, 0.82, 0.75, 0.69, 0.89, 0.87, 0.99, 0.87, 0.89, 0.83, 0.62, 0.5, 0.38, 0.55, 0.28, 0.24], [0.94, 0, 0.82, 0.69, 0.8, 0.77, 0.79, 0.8, 0.77, 0.79, 0.87, 0.7, 0.82, 0.81, 0.79, 0.76, 0.72, 0.84, 0.91, 0.75, 0.82, 0.79, 0.55, 0.41, 0.33, 0.44, 0.24, 0.22], [0.83, 0, 0.62, 0.82, 0.82, 0.75, 0.74, 0.75, 0.82, 0.6, 0.67, 0.65, 0.8, 0.73, 0.79, 0.81, 0.85, 0.87, 0.85, 0.75, 0.79, 0.81, 0.59, 0.43, 0.29, 0.43, 0.19, 0.19], [0.66, 0, 0.78, 0.88, 0.8, 0.54, 0.82, 0.8, 0.76, 0.7, 0.81, 0.72, 0.76, 0.65, 0.69, 0.71, 0.83, 0.93, 0.75, 0.8, 0.82, 0.86, 0.54, 0.39, 0.26, 0.4, 0.16, 0.18], [0.78, 0, 0.59, 0.83, 0.83, 0.69, 0.75, 0.83, 0.96, 0.83, 0.84, 0.64, 0.75, 0.68, 0.72, 0.63, 0.81, 0.8, 0.82, 0.8, 0.81, 0.88, 0.61, 0.41, 0.25, 0.41, 0.17, 0.14], [0.76, 0, 0.72, 0.85, 0.72, 0.71, 0.82, 0.88, 0.87, 0.86, 0.61, 0.76, 0.88, 0.94, 0.82, 0.8, 0.84, 0.91, 0.87, 0.86, 0.88, 0.85, 0.67, 0.58, 0.5, 0.54, 0.26, 0.31], [0.87, 0, 0.81, 0.83, 0.79, 0.76, 0.73, 0.9, 0.76, 0.92, 0.8, 0.65, 0.86, 0.9, 0.77, 0.7, 0.92, 0.88, 0.85, 0.95, 0.85, 0.96, 0.71, 0.57, 0.68, 0.58, 0.33, 0.45], [0.78, 0, 0.63, 0.68, 0.73, 0.73, 0.79, 0.91, 0.8, 0.99, 0.84, 0.6, 0.69, 0.82, 0.76, 0.82, 0.93, 0.93, 0.82, 0.96, 0.9, 0.99, 0.8, 0.55, 0.72, 0.54, 0.34, 0.39], [0.77, 0, 0.66, 0.65, 0.55, 0.7, 0.8, 0.83, 0.91, 0.87, 0.74, 0.66, 0.71, 0.82, 0.77, 0.93, 0.87, 0.86, 0.84, 0.98, 0.87, 0.88, 0.82, 0.59, 0.58, 0.51, 0.31, 0.41], [0.75, 0, 0.5, 0.5, 0.61, 0.5, 0.63, 0.85, 0.83, 0.75, 0.74, 0.7, 0.76, 0.93, 0.67, 0.94, 0.94, 0.86, 0.75, 0.95, 1, 0.96, 0.76, 0.52, 0.57, 0.46, 0.3, 0.36], [0.8, 0, 0.7, 0.72, 0.77, 0.7, 0.56, 0.8, 0.75, 0.68, 0.82, 0.64, 0.7, 0.86, 0.75, 0.84, 0.99, 0.97, 0.81, 0.94, 0.92, 0.92, 0.73, 0.5, 0.55, 0.41, 0.26, 0.31], [0.71, 0, 0.62, 0.71, 0.69, 0.55, 0.62, 0.62, 0.7, 0.83, 0.72, 0.61, 0.79, 0.9, 0.78, 0.82, 0.84, 0.86, 0.85, 0.97, 0.94, 0.89, 0.74, 0.47, 0.57, 0.41, 0.25, 0.28], [0.63, 0, 0.5, 0.68, 0.69, 0.57, 0.55, 0.6, 0.86, 0.84, 0.7, 0.65, 0.88, 0.83, 0.73, 0.84, 0.87, 0.88, 0.83, 0.9, 0.95, 0.94, 0.74, 0.48, 0.5, 0.36, 0.24, 0.27], [0.74, 0, 0.7, 0.72, 0.62, 0.45, 0.55, 0.68, 0.73, 0.79, 0.72, 0.71, 0.88, 0.75, 0.77, 0.82, 0.91, 0.95, 0.81, 0.99, 0.95, 0.89, 0.76, 0.47, 0.53, 0.43, 0.24, 0.33], [0.71, 0, 0.38, 0.68, 0.72, 0.64, 0.56, 0.75, 0.83, 0.85, 0.78, 0.5, 0.88, 0.67, 0.67, 0.8, 0.87, 0.9, 0.77, 0.93, 0.98, 0.88, 0.75, 0.46, 0.45, 0.36, 0.22, 0.3], [0.74, 0, 0.58, 0.69, 0.6, 0.65, 0.69, 0.8, 0.8, 0.79, 0.85, 0.63, 0.89, 0.56, 0.72, 0.78, 0.89, 0.83, 0.82, 0.93, 0.86, 0.87, 0.66, 0.43, 0.44, 0.34, 0.19, 0.23], [0.78, 0, 0.26, 0.73, 0.68, 0.49, 0.61, 0.67, 0.75, 0.77, 0.75, 0.6, 0.9, 0.72, 0.82, 0.61, 0.86, 0.92, 0.86, 0.89, 0.84, 0.82, 0.66, 0.42, 0.39, 0.29, 0.17, 0.21], [0.78, 0, 0.7, 0.75, 0.71, 0.56, 0.6, 0.71, 0.58, 0.65, 0.8, 0.61, 0.9, 0.74, 0.8, 0.68, 0.85, 0.93, 0.93, 0.97, 0.92, 0.9, 0.61, 0.43, 0.35, 0.3, 0.16, 0.2], [0.75, 0, 0.52, 0.59, 0.66, 0.42, 0.63, 0.81, 0.85, 0.74, 0.74, 0.54, 0.84, 0.78, 0.64, 0.78, 0.81, 0.92, 0.76, 1, 0.95, 0.84, 0.6, 0.38, 0.37, 0.32, 0.13, 0.2], [0.87, 0, 0.74, 0.79, 0.81, 0.64, 0.75, 0.92, 0.84, 0.86, 0.78, 0.68, 0.88, 0.85, 0.8, 0.74, 0.76, 0.92, 0.86, 0.91, 0.98, 0.86, 0.71, 0.67, 0.68, 0.37, 0.16, 0.26], [0.89, 0, 0.97, 0.96, 0.75, 0.86, 1, 1, 0.95, 0.93, 0.92, 0.79, 0.93, 0.88, 0.86, 0.84, 0.83, 0.95, 0.87, 0.91, 0.93, 0.81, 0.69, 0.68, 0.66, 0.51, 0.23, 0.32], [0.79, 0, 0.86, 1, 0.94, 0.89, 0.88, 0.86, 0.85, 0.95, 0.93, 0.78, 0.91, 0.82, 0.91, 0.87, 0.84, 0.85, 0.87, 0.92, 0.95, 0.89, 0.7, 0.6, 0.64, 0.55, 0.29, 0.42], [0.84, 0, 0.91, 0.99, 0.99, 0.93, 0.8, 0.94, 1, 1, 0.88, 0.78, 0.74, 0.76, 0.86, 0.75, 0.86, 0.83, 0.9, 0.96, 0.85, 0.92, 0.77, 0.54, 0.68, 0.47, 0.3, 0.39], [0.8, 0, 0.81, 0.81, 0.83, 0.89, 0.85, 0.9, 0.84, 0.83, 0.69, 0.74, 0.84, 0.8, 0.84, 0.78, 0.74, 0.84, 0.87, 0.97, 0.87, 0.93, 0.79, 0.52, 0.57, 0.4, 0.29, 0.35], [0.84, 0, 0.8, 0.87, 0.84, 0.76, 0.73, 0.82, 0.91, 0.78, 0.55, 0.77, 0.88, 0.78, 0.88, 0.74, 0.91, 0.9, 0.79, 0.94, 0.83, 0.87, 0.72, 0.49, 0.57, 0.42, 0.34, 0.31], [0.83, 0, 0.68, 0.67, 0.68, 0.86, 0.81, 0.56, 0.79, 0.77, 0.8, 0.83, 0.85, 0.74, 0.89, 0.84, 0.84, 0.91, 0.77, 0.91, 0.82, 0.79, 0.66, 0.53, 0.5, 0.4, 0.35, 0.29], [0.81, 0, 0.83, 0.84, 0.85, 0.85, 0.88, 0.85, 0.95, 0.72, 0.85, 0.79, 0.84, 0.74, 0.78, 0.87, 0.81, 0.95, 0.87, 0.95, 0.92, 0.77, 0.68, 0.52, 0.51, 0.39, 0.47, 0.28], [0.69, 0, 0.71, 0.87, 0.85, 0.79, 0.7, 0.5, 0.86, 0.74, 0.88, 0.81, 0.79, 0.68, 0.87, 0.79, 0.81, 0.94, 0.85, 0.93, 0.87, 0.82, 0.72, 0.58, 0.49, 0.4, 0.51, 0.29], [0.8, 0, 0.77, 0.9, 0.94, 0.79, 0.86, 0.71, 0.86, 0.82, 0.89, 0.82, 0.89, 0.78, 0.93, 0.75, 0.87, 0.97, 0.91, 0.82, 0.84, 0.75, 0.75, 0.56, 0.54, 0.45, 0.46, 0.4], [0.78, 0, 0.74, 0.82, 0.7, 0.54, 0.91, 0.86, 0.8, 0.69, 0.79, 0.77, 0.94, 0.84, 0.88, 0.79, 0.78, 0.96, 0.89, 0.81, 0.84, 0.83, 0.71, 0.49, 0.46, 0.32, 0.47, 0.29], [0.89, 0, 0.82, 0.85, 0.79, 0.72, 0.85, 0.76, 0.84, 0.77, 0.71, 0.71, 0.92, 0.84, 0.72, 0.61, 0.82, 0.88, 0.78, 0.86, 0.81, 0.71, 0.61, 0.52, 0.4, 0.24, 0.43, 0.22], [0.96, 0, 0.84, 0.65, 0.8, 0.79, 0.76, 0.75, 0.87, 0.71, 0.72, 0.74, 0.91, 0.82, 0.72, 0.72, 0.82, 0.71, 0.75, 0.76, 0.71, 0.7, 0.59, 0.45, 0.41, 0.24, 0.4, 0.19], [0.84, 0, 0.68, 0.77, 0.77, 0.72, 0.78, 0.73, 0.9, 0.72, 0.66, 0.69, 0.71, 0.74, 0.62, 0.63, 0.77, 0.91, 0.77, 0.81, 0.77, 0.7, 0.48, 0.47, 0.33, 0.24, 0.38, 0.17], [0.62, 0, 0.76, 0.82, 0.74, 0.51, 0.68, 0.71, 0.82, 0.72, 0.78, 0.77, 0.76, 0.81, 0.82, 0.79, 0.79, 0.89, 0.78, 0.89, 0.82, 0.7, 0.49, 0.46, 0.33, 0.21, 0.34, 0.16], [0.77, 0, 0.68, 0.68, 0.73, 0.61, 0.72, 0.74, 0.81, 0.77, 0.83, 0.66, 0.79, 0.76, 0.75, 0.76, 0.7, 0.92, 0.83, 0.86, 0.76, 0.68, 0.51, 0.43, 0.29, 0.19, 0.3, 0.14], [0.77, 0, 0.71, 0.71, 0.72, 0.75, 0.75, 0.75, 0.81, 0.77, 0.81, 0.68, 0.88, 0.75, 0.91, 0.78, 0.85, 0.9, 0.88, 0.92, 0.78, 0.88, 0.57, 0.49, 0.5, 0.35, 0.35, 0.33], [0.89, 0, 0.84, 0.79, 0.65, 0.76, 0.78, 0.76, 0.8, 0.79, 0.88, 0.71, 0.86, 0.89, 0.96, 0.82, 0.95, 0.93, 0.9, 0.93, 0.77, 0.95, 0.59, 0.49, 0.63, 0.3, 0.36, 0.37], [0.77, 0, 0.5, 0.7, 0.7, 0.75, 0.8, 0.72, 0.81, 0.75, 0.86, 0.75, 0.81, 0.94, 0.94, 0.82, 0.95, 0.83, 0.86, 0.95, 0.81, 0.93, 0.56, 0.51, 0.56, 0.28, 0.34, 0.27], [0.77, 0, 0.64, 0.74, 0.75, 0.72, 0.81, 0.66, 0.84, 0.74, 0.88, 0.76, 0.68, 0.95, 0.82, 0.75, 0.92, 0.87, 0.89, 0.97, 0.83, 0.92, 0.55, 0.51, 0.51, 0.28, 0.32, 0.31], [0.76, 0, 0.64, 0.76, 0.61, 0.53, 0.61, 0.56, 0.7, 0.79, 0.92, 0.75, 0.79, 0.97, 0.68, 0.81, 0.91, 0.89, 0.83, 0.92, 0.83, 0.92, 0.54, 0.54, 0.58, 0.27, 0.29, 0.27], [0.8, 0, 0.73, 0.77, 0.73, 0.67, 0.66, 0.56, 0.82, 0.64, 0.88, 0.72, 0.65, 1, 0.77, 0.83, 0.84, 0.91, 0.88, 0.95, 0.91, 0.84, 0.49, 0.49, 0.5, 0.26, 0.26, 0.27], [0.71, 0, 0.67, 0.76, 0.72, 0.53, 0.64, 0.57, 0.76, 0.75, 0.82, 0.7, 0.72, 1, 0.74, 0.75, 0.87, 0.89, 0.84, 0.99, 0.96, 0.83, 0.5, 0.48, 0.48, 0.26, 0.23, 0.26], [0.61, 0, 0.54, 0.69, 0.68, 0.57, 0.63, 0.68, 0.8, 0.7, 0.77, 0.64, 0.7, 0.99, 0.82, 0.77, 0.86, 0.78, 0.79, 0.91, 0.82, 0.86, 0.54, 0.51, 0.46, 0.31, 0.24, 0.3], [0.73, 0, 0.69, 0.69, 0.61, 0.53, 0.75, 0.77, 0.74, 0.66, 0.78, 0.64, 0.88, 1, 0.92, 0.96, 0.91, 0.9, 0.82, 0.89, 0.85, 0.86, 0.55, 0.58, 0.57, 0.46, 0.33, 0.45], [0.71, 0, 0.44, 0.59, 0.65, 0.62, 0.6, 0.55, 0.85, 0.73, 0.7, 0.62, 0.78, 0.88, 0.91, 0.79, 0.82, 0.96, 0.88, 0.92, 0.77, 0.81, 0.61, 0.49, 0.54, 0.38, 0.27, 0.41], [0.74, 0, 0.6, 0.55, 0.6, 0.65, 0.51, 0.65, 0.75, 0.76, 0.54, 0.63, 0.73, 0.81, 0.89, 0.76, 0.85, 0.95, 0.81, 0.97, 0.75, 0.79, 0.64, 0.48, 0.57, 0.32, 0.25, 0.37], [0.77, 0, 0.47, 0.59, 0.52, 0.49, 0.45, 0.62, 0.7, 0.65, 0.59, 0.66, 0.75, 0.79, 0.76, 0.78, 0.79, 0.93, 0.75, 0.93, 0.74, 0.77, 0.68, 0.41, 0.4, 0.34, 0.21, 0.34], [0.78, 0, 0.67, 0.61, 0.57, 0.54, 0.47, 0.54, 0.74, 0.64, 0.49, 0.7, 0.83, 0.84, 0.77, 0.82, 0.92, 0.87, 0.8, 0.88, 0.78, 0.74, 0.63, 0.39, 0.47, 0.33, 0.19, 0.31], [0.74, 0, 0.57, 0.57, 0.56, 0.45, 0.69, 0.69, 0.79, 0.72, 0.64, 0.69, 0.8, 0.88, 0.77, 0.79, 0.79, 0.93, 0.82, 0.93, 0.82, 0.75, 0.62, 0.44, 0.49, 0.32, 0.22, 0.27], [0.88, 0, 0.77, 0.86, 0.82, 0.72, 0.64, 0.8, 0.86, 0.86, 0.87, 0.71, 0.93, 0.86, 0.8, 0.69, 0.8, 0.81, 0.77, 0.91, 0.79, 0.74, 0.69, 0.66, 0.71, 0.42, 0.2, 0.33], [0.89, 0, 0.98, 0.98, 0.94, 0.98, 1, 1, 0.92, 0.91, 1, 0.83, 0.91, 0.91, 0.89, 0.78, 0.77, 0.95, 0.68, 0.73, 0.77, 0.72, 0.73, 0.62, 0.71, 0.5, 0.22, 0.38], [0.78, 0, 0.85, 0.96, 0.96, 0.99, 0.92, 0.81, 0.87, 0.92, 0.96, 0.79, 0.94, 0.85, 0.88, 0.78, 0.75, 0.96, 0.67, 0.77, 0.7, 0.83, 0.74, 0.57, 0.57, 0.52, 0.27, 0.4], [0.84, 0, 0.9, 0.98, 0.98, 0.99, 0.86, 0.87, 1, 1, 0.9, 0.81, 0.95, 0.79, 0.93, 0.8, 0.7, 0.83, 0.65, 0.72, 0.73, 0.76, 0.67, 0.52, 0.57, 0.48, 0.26, 0.31], [0.81, 0, 0.81, 0.84, 0.87, 0.92, 0.86, 0.91, 0.78, 0.75, 0.74, 0.81, 0.88, 0.77, 0.88, 0.72, 0.83, 0.87, 0.72, 0.74, 0.66, 0.67, 0.66, 0.51, 0.52, 0.38, 0.23, 0.29], [0.83, 0, 0.81, 0.86, 0.53, 0.8, 0.85, 0.88, 0.9, 0.8, 0.73, 0.86, 0.79, 0.78, 0.93, 0.63, 0.72, 0.8, 0.71, 0.69, 0.65, 0.69, 0.58, 0.48, 0.53, 0.36, 0.3, 0.26], [0.83, 0, 0.71, 0.81, 0.77, 0.85, 0.83, 0.8, 0.82, 0.77, 0.71, 0.79, 0.72, 0.72, 0.88, 0.79, 0.69, 0.79, 0.67, 0.68, 0.57, 0.61, 0.44, 0.41, 0.43, 0.34, 0.34, 0.22], [0.81, 0, 0.83, 0.91, 1, 0.97, 0.89, 0.89, 0.94, 0.77, 0.83, 0.8, 0.75, 0.73, 0.78, 0.71, 0.74, 0.76, 0.76, 0.75, 0.64, 0.55, 0.44, 0.45, 0.42, 0.27, 0.44, 0.19], [0.7, 0, 0.69, 0.76, 0.86, 0.96, 0.9, 0.62, 0.78, 0.76, 0.87, 0.88, 0.82, 0.69, 0.82, 0.78, 0.74, 0.68, 0.63, 0.7, 0.55, 0.56, 0.53, 0.47, 0.43, 0.29, 0.48, 0.24], [0.79, 0, 0.73, 0.83, 0.94, 0.91, 0.82, 0.71, 0.76, 0.79, 0.86, 0.74, 0.89, 0.78, 0.87, 0.98, 0.96, 0.65, 0.83, 0.79, 0.66, 0.56, 0.56, 0.55, 0.54, 0.43, 0.44, 0.4], [0.79, 0, 0.77, 0.82, 0.71, 0.84, 0.81, 0.75, 0.74, 0.68, 0.83, 0.76, 0.89, 0.75, 0.69, 0.87, 0.88, 0.7, 0.9, 0.66, 0.69, 0.7, 0.64, 0.57, 0.42, 0.37, 0.45, 0.38], [0.88, 0, 0.81, 0.87, 0.87, 0.69, 0.89, 0.61, 0.89, 0.86, 0.71, 0.74, 0.89, 0.78, 0.57, 0.8, 0.79, 0.65, 0.89, 0.61, 0.71, 0.66, 0.54, 0.6, 0.36, 0.28, 0.44, 0.33], [0.96, 0, 0.86, 0.71, 0.82, 0.81, 0.75, 0.72, 0.85, 0.76, 0.66, 0.76, 0.9, 0.67, 0.7, 0.8, 0.7, 0.63, 0.83, 0.62, 0.76, 0.7, 0.49, 0.53, 0.33, 0.29, 0.4, 0.32], [0.84, 0, 0.65, 0.75, 0.69, 0.77, 0.8, 0.73, 0.77, 0.67, 0.69, 0.74, 0.95, 0.68, 0.75, 0.82, 0.66, 0.63, 0.78, 0.61, 0.79, 0.59, 0.55, 0.49, 0.31, 0.3, 0.37, 0.29], [0.61, 0, 0.76, 0.82, 0.61, 0.63, 0.63, 0.69, 0.85, 0.81, 0.7, 0.77, 0.95, 0.66, 0.67, 0.86, 0.67, 0.59, 0.85, 0.56, 0.74, 0.67, 0.53, 0.47, 0.33, 0.29, 0.32, 0.29], [0.77, 0, 0.68, 0.75, 0.83, 0.78, 0.73, 0.76, 0.81, 0.8, 0.69, 0.72, 0.95, 0.55, 0.6, 0.78, 0.68, 0.64, 0.9, 0.59, 0.74, 0.69, 0.45, 0.46, 0.33, 0.31, 0.32, 0.29], [0.78, 0, 0.7, 0.72, 0.64, 0.76, 0.77, 0.76, 0.74, 0.81, 0.75, 0.75, 0.88, 0.72, 0.7, 0.83, 0.75, 0.71, 0.85, 0.7, 0.75, 0.6, 0.57, 0.46, 0.48, 0.42, 0.32, 0.36], [0.89, 0, 0.85, 0.79, 0.62, 0.71, 0.76, 0.78, 0.82, 0.78, 0.8, 0.72, 0.95, 0.85, 0.65, 0.93, 0.71, 0.71, 0.9, 0.77, 0.68, 0.68, 0.59, 0.49, 0.43, 0.4, 0.31, 0.45], [0.77, 0, 0.57, 0.76, 0.76, 0.67, 0.73, 0.73, 0.82, 0.85, 0.85, 0.7, 0.94, 0.89, 0.67, 0.88, 0.82, 0.68, 0.92, 0.57, 0.76, 0.76, 0.56, 0.46, 0.39, 0.36, 0.29, 0.41], [0.77, 0, 0.65, 0.76, 0.67, 0.48, 0.77, 0.68, 0.68, 0.83, 0.9, 0.74, 0.93, 0.87, 0.67, 0.83, 0.83, 0.64, 0.92, 0.62, 0.72, 0.7, 0.44, 0.47, 0.31, 0.27, 0.26, 0.36], [0.76, 0, 0.63, 0.76, 0.61, 0.55, 0.63, 0.58, 0.69, 0.76, 0.87, 0.74, 0.94, 0.85, 0.61, 0.82, 0.8, 0.65, 0.78, 0.64, 0.83, 0.68, 0.4, 0.45, 0.3, 0.29, 0.25, 0.33], [0.8, 0, 0.72, 0.78, 0.77, 0.67, 0.6, 0.5, 0.67, 0.8, 0.85, 0.72, 0.95, 0.85, 0.52, 0.95, 0.85, 0.73, 0.83, 0.55, 0.81, 0.56, 0.46, 0.43, 0.28, 0.27, 0.23, 0.32], [0.71, 0, 0.68, 0.77, 0.73, 0.61, 0.63, 0.53, 0.67, 0.82, 0.8, 0.7, 0.99, 0.86, 0.54, 0.92, 0.74, 0.67, 0.88, 0.65, 0.71, 0.64, 0.46, 0.39, 0.3, 0.27, 0.22, 0.3], [0.63, 0, 0.57, 0.69, 0.66, 0.53, 0.65, 0.61, 0.65, 0.73, 0.75, 0.68, 0.98, 0.88, 0.63, 0.86, 0.76, 0.67, 0.85, 0.6, 0.7, 0.62, 0.42, 0.36, 0.32, 0.28, 0.19, 0.27], [0.73, 0, 0.66, 0.67, 0.61, 0.54, 0.75, 0.74, 0.73, 0.77, 0.75, 0.71, 0.95, 0.88, 0.62, 0.91, 0.68, 0.67, 0.79, 0.61, 0.59, 0.58, 0.46, 0.36, 0.38, 0.28, 0.19, 0.35], [0.71, 0, 0.47, 0.59, 0.67, 0.65, 0.58, 0.53, 0.63, 0.77, 0.74, 0.64, 0.92, 0.8, 0.57, 0.81, 0.71, 0.65, 0.68, 0.55, 0.49, 0.51, 0.44, 0.35, 0.32, 0.27, 0.15, 0.29], [0.74, 0, 0.58, 0.61, 0.66, 0.68, 0.55, 0.61, 0.43, 0.67, 0.74, 0.65, 0.89, 0.66, 0.59, 0.73, 0.73, 0.73, 0.74, 0.58, 0.6, 0.55, 0.4, 0.31, 0.23, 0.18, 0.15, 0.24], [0.78, 0, 0.51, 0.56, 0.5, 0.47, 0.48, 0.56, 0.64, 0.76, 0.73, 0.67, 0.91, 0.6, 0.59, 0.87, 0.68, 0.64, 0.63, 0.53, 0.46, 0.5, 0.3, 0.3, 0.2, 0.13, 0.13, 0.19], [0.78, 0, 0.65, 0.6, 0.59, 0.55, 0.46, 0.52, 0.7, 0.71, 0.71, 0.63, 0.73, 0.61, 0.57, 0.94, 0.63, 0.66, 0.66, 0.5, 0.51, 0.43, 0.27, 0.28, 0.16, 0.15, 0.1, 0.17], [0.75, 0, 0.54, 0.54, 0.57, 0.39, 0.66, 0.69, 0.44, 0.72, 0.78, 0.66, 0.69, 0.62, 0.57, 0.89, 0.58, 0.64, 0.67, 0.48, 0.45, 0.38, 0.27, 0.21, 0.16, 0.15, 0.11, 0.15], [0.84, 0, 0.66, 0.79, 0.71, 0.72, 0.69, 0.65, 0.81, 0.87, 0.87, 0.69, 0.84, 0.68, 0.6, 0.83, 0.62, 0.55, 0.6, 0.48, 0.43, 0.44, 0.33, 0.25, 0.2, 0.16, 0.1, 0.14], [0.86, 0, 0.96, 0.96, 0.84, 0.96, 0.99, 0.82, 0.88, 0.91, 1, 0.87, 0.9, 0.78, 0.87, 0.87, 0.65, 0.84, 0.79, 0.72, 0.6, 0.58, 0.64, 0.44, 0.5, 0.42, 0.2, 0.33], [0.79, 0, 0.83, 0.98, 1, 1, 0.89, 0.83, 0.94, 0.88, 1, 0.84, 0.89, 0.76, 0.91, 0.93, 0.65, 0.93, 0.75, 0.84, 0.66, 0.72, 0.7, 0.55, 0.55, 0.53, 0.26, 0.35], [0.83, 0, 0.87, 0.9, 0.8, 0.94, 0.87, 0.92, 0.97, 0.94, 0.96, 0.87, 0.85, 0.78, 0.93, 0.86, 0.61, 0.94, 0.79, 0.69, 0.73, 0.71, 0.68, 0.51, 0.55, 0.48, 0.26, 0.32], [0.8, 0, 0.73, 0.66, 0.83, 0.69, 0.84, 0.9, 0.93, 0.82, 0.89, 0.85, 0.8, 0.78, 0.81, 0.87, 0.56, 0.85, 0.84, 0.67, 0.77, 0.73, 0.63, 0.51, 0.5, 0.4, 0.23, 0.34], [0.84, 0, 0.81, 0.91, 0.96, 0.88, 0.69, 0.66, 0.77, 0.81, 0.87, 0.85, 0.81, 0.75, 0.82, 0.92, 0.6, 0.76, 0.84, 0.71, 0.81, 0.66, 0.63, 0.52, 0.53, 0.4, 0.23, 0.32], [0.81, 0, 0.71, 0.71, 0.85, 0.92, 0.75, 0.79, 0.88, 0.67, 0.77, 0.75, 0.87, 0.76, 0.77, 0.85, 0.59, 0.83, 0.78, 0.67, 0.76, 0.64, 0.56, 0.42, 0.46, 0.34, 0.2, 0.26], [0.81, 0, 0.8, 0.81, 0.85, 0.71, 0.82, 0.88, 0.92, 0.79, 0.87, 0.75, 0.91, 0.76, 0.76, 0.73, 0.62, 0.78, 0.85, 0.66, 0.77, 0.58, 0.49, 0.4, 0.43, 0.3, 0.17, 0.24], [0.69, 0, 0.71, 0.84, 0.85, 0.7, 0.62, 0.76, 0.94, 0.76, 0.92, 0.7, 0.91, 0.71, 0.76, 0.85, 0.61, 0.73, 0.76, 0.62, 0.75, 0.62, 0.47, 0.34, 0.37, 0.3, 0.16, 0.28], [0.81, 0, 0.73, 0.82, 0.83, 0.72, 0.79, 0.72, 0.82, 0.84, 0.96, 0.76, 0.93, 0.71, 0.79, 0.94, 0.6, 0.65, 1, 0.62, 0.65, 0.48, 0.47, 0.35, 0.31, 0.29, 0.2, 0.43], [0.8, 0, 0.67, 0.76, 0.75, 0.43, 0.78, 0.75, 0.81, 0.79, 0.88, 0.74, 0.91, 0.69, 0.76, 0.95, 0.57, 0.67, 0.89, 0.61, 0.77, 0.41, 0.39, 0.35, 0.33, 0.23, 0.15, 0.29], [0.88, 0, 0.74, 0.68, 0.71, 0.77, 0.82, 0.85, 0.83, 0.77, 0.8, 0.64, 0.89, 0.66, 0.79, 0.86, 0.6, 0.83, 0.79, 0.65, 0.84, 0.41, 0.33, 0.3, 0.34, 0.21, 0.14, 0.26], [0.95, 0, 0.86, 0.58, 0.79, 0.68, 0.77, 0.79, 0.95, 0.74, 0.73, 0.62, 0.88, 0.61, 0.75, 0.78, 0.53, 0.74, 0.75, 0.61, 0.73, 0.42, 0.35, 0.29, 0.28, 0.2, 0.15, 0.21], [0.83, 0, 0.5, 0.84, 0.88, 0.79, 0.78, 0.71, 0.85, 0.73, 0.8, 0.68, 0.86, 0.53, 0.62, 0.8, 0.44, 0.63, 0.74, 0.51, 0.63, 0.41, 0.42, 0.32, 0.29, 0.18, 0.14, 0.24], [0.64, 0, 0.79, 0.85, 0.41, 0.72, 0.72, 0.75, 0.87, 0.79, 0.78, 0.65, 0.78, 0.37, 0.49, 0.84, 0.45, 0.55, 0.64, 0.57, 0.6, 0.35, 0.35, 0.3, 0.31, 0.16, 0.14, 0.22], [0.78, 0, 0.7, 0.76, 0.93, 0.89, 0.85, 0.93, 0.86, 0.72, 0.77, 0.77, 0.76, 0.55, 0.6, 0.75, 0.46, 0.51, 0.64, 0.55, 0.67, 0.4, 0.58, 0.65, 0.64, 0.33, 0.17, 0.28], [0.75, 0, 0.81, 0.8, 0.84, 0.91, 0.87, 0.87, 0.82, 0.8, 0.78, 0.76, 0.75, 0.59, 0.74, 0.94, 0.61, 0.64, 0.94, 0.74, 0.8, 0.64, 0.54, 0.6, 0.64, 0.35, 0.29, 0.48], [0.88, 0, 0.8, 0.81, 0.57, 0.83, 0.79, 0.89, 0.96, 0.77, 0.67, 1, 0.68, 0.63, 0.81, 0.98, 0.59, 0.69, 0.96, 0.82, 0.91, 0.65, 0.52, 0.54, 0.51, 0.32, 0.26, 0.48], [0.8, 0, 0.71, 0.75, 0.81, 0.85, 0.89, 0.97, 0.96, 0.6, 0.75, 1, 0.67, 0.59, 0.71, 1, 0.61, 0.7, 0.85, 0.76, 1, 0.57, 0.51, 0.55, 0.5, 0.28, 0.18, 0.38], [0.78, 0, 0.72, 0.79, 0.84, 0.84, 0.79, 0.9, 0.93, 0.67, 0.74, 0.98, 0.6, 0.62, 0.84, 0.87, 0.63, 0.65, 0.84, 0.89, 0.9, 0.61, 0.41, 0.48, 0.47, 0.27, 0.15, 0.33], [0.74, 0, 0.64, 0.73, 0.65, 0.68, 0.7, 0.81, 0.87, 0.54, 0.76, 0.98, 0.5, 0.64, 0.87, 0.8, 0.56, 0.72, 0.76, 0.88, 0.89, 0.51, 0.42, 0.38, 0.42, 0.25, 0.14, 0.31], [0.82, 0, 0.71, 0.59, 0.64, 0.69, 0.71, 0.79, 0.92, 0.65, 0.75, 0.98, 0.51, 0.61, 0.9, 0.8, 0.61, 0.81, 0.62, 0.77, 0.79, 0.46, 0.4, 0.33, 0.37, 0.23, 0.12, 0.26], [0.69, 0, 0.66, 0.65, 0.62, 0.65, 0.73, 0.82, 0.89, 0.62, 0.75, 0.93, 0.61, 0.55, 0.91, 0.79, 0.6, 0.71, 0.64, 0.72, 0.8, 0.42, 0.36, 0.32, 0.35, 0.23, 0.1, 0.25], [0.65, 0, 0.54, 0.71, 0.79, 0.77, 0.62, 0.82, 0.85, 0.59, 0.65, 0.94, 0.63, 0.58, 0.97, 0.82, 0.65, 0.71, 0.63, 0.78, 0.82, 0.4, 0.38, 0.31, 0.35, 0.25, 0.13, 0.27], [0.72, 0, 0.66, 0.68, 0.74, 0.71, 0.56, 0.77, 0.79, 0.57, 0.56, 0.97, 0.87, 0.62, 1, 0.89, 0.59, 0.92, 0.58, 0.8, 0.92, 0.5, 0.44, 0.38, 0.44, 0.34, 0.19, 0.35], [0.7, 0, 0.6, 0.67, 0.77, 0.76, 0.74, 0.79, 0.85, 0.48, 0.52, 0.95, 0.77, 0.64, 1, 0.77, 0.5, 0.89, 0.56, 0.71, 0.8, 0.5, 0.41, 0.32, 0.31, 0.26, 0.16, 0.27], [0.71, 0, 0.65, 0.71, 0.71, 0.74, 0.68, 0.69, 0.78, 0.63, 0.54, 0.94, 0.77, 0.53, 0.98, 0.75, 0.47, 0.84, 0.56, 0.69, 0.77, 0.48, 0.45, 0.32, 0.25, 0.2, 0.15, 0.22], [0.82, 0, 0.63, 0.61, 0.65, 0.59, 0.55, 0.71, 0.78, 0.58, 0.54, 0.95, 0.73, 0.52, 0.87, 0.75, 0.45, 0.84, 0.52, 0.75, 0.83, 0.4, 0.39, 0.33, 0.28, 0.19, 0.11, 0.21], [0.8, 0, 0.67, 0.66, 0.63, 0.52, 0.56, 0.75, 0.8, 0.49, 0.53, 0.92, 0.78, 0.55, 0.85, 0.77, 0.5, 0.88, 0.47, 0.73, 0.78, 0.39, 0.4, 0.27, 0.28, 0.16, 0.11, 0.19], [0.74, 0, 0.37, 0.6, 0.63, 0.32, 0.65, 0.8, 0.86, 0.44, 0.44, 0.93, 0.65, 0.49, 0.84, 0.8, 0.52, 0.78, 0.46, 0.79, 0.76, 0.37, 0.42, 0.27, 0.23, 0.18, 0.12, 0.17], [0.85, 0, 0.66, 0.76, 0.71, 0.74, 0.77, 0.67, 0.77, 0.77, 0.8, 0.91, 0.75, 0.47, 0.83, 0.77, 0.54, 0.71, 0.42, 0.69, 0.8, 0.42, 0.46, 0.33, 0.31, 0.32, 0.22, 0.25], [0.87, 0, 0.96, 0.96, 0.83, 0.96, 0.98, 0.83, 0.96, 0.81, 0.98, 0.9, 0.74, 0.57, 0.88, 0.8, 0.53, 0.96, 0.68, 0.79, 0.78, 0.61, 0.55, 0.4, 0.53, 0.85, 0.75, 0.98], [0.81, 0, 0.86, 0.98, 1, 1, 0.91, 0.88, 0.96, 0.77, 0.98, 0.87, 0.67, 0.58, 0.86, 0.74, 0.5, 0.95, 0.66, 0.9, 0.71, 0.55, 0.65, 0.52, 0.49, 1, 0.79, 1], [0.82, 0, 0.86, 0.9, 0.83, 0.95, 0.91, 0.85, 0.96, 0.8, 0.87, 0.86, 0.68, 0.59, 0.86, 0.7, 0.49, 0.95, 0.6, 0.95, 0.81, 0.47, 0.65, 0.55, 0.5, 1, 0.74, 0.93], [0.8, 0, 0.75, 0.72, 0.81, 0.71, 0.82, 0.89, 0.94, 0.77, 0.83, 0.88, 0.66, 0.64, 0.9, 0.71, 0.47, 0.92, 0.6, 0.95, 0.83, 0.55, 0.57, 0.55, 0.44, 0.96, 0.65, 0.79], [0.84, 0, 0.81, 0.91, 0.96, 0.87, 0.67, 0.84, 0.91, 0.73, 0.77, 0.84, 0.65, 0.67, 0.9, 0.76, 0.42, 0.89, 0.61, 0.96, 0.79, 0.45, 0.67, 0.48, 0.43, 0.96, 0.66, 0.65], [0.81, 0, 0.71, 0.75, 0.86, 0.92, 0.75, 0.83, 0.94, 0.68, 0.69, 0.89, 0.57, 0.7, 0.94, 0.68, 0.43, 0.95, 0.52, 0.9, 0.8, 0.4, 0.57, 0.46, 0.35, 0.84, 0.52, 0.58], [0.81, 0, 0.81, 0.82, 0.85, 0.7, 0.82, 0.84, 0.95, 0.63, 0.87, 0.84, 0.69, 0.67, 0.97, 0.7, 0.47, 0.78, 0.51, 0.8, 0.78, 0.39, 0.5, 0.44, 0.33, 0.73, 0.46, 0.47], [0.69, 0, 0.71, 0.85, 0.84, 0.71, 0.62, 0.77, 0.92, 0.63, 0.9, 0.84, 0.68, 0.67, 0.92, 0.57, 0.65, 0.79, 0.58, 0.74, 0.81, 0.39, 0.46, 0.44, 0.3, 0.75, 0.43, 0.42], [0.81, 0, 0.73, 0.83, 0.84, 0.75, 0.82, 0.8, 0.8, 0.71, 0.91, 0.85, 0.58, 0.82, 0.93, 0.52, 0.86, 0.83, 0.56, 0.88, 0.8, 0.41, 0.51, 0.47, 0.4, 0.67, 0.42, 0.4], [0.8, 0, 0.68, 0.76, 0.74, 0.08, 0.77, 0.85, 0.91, 0.62, 0.85, 0.89, 0.55, 0.8, 0.88, 0.5, 0.77, 0.61, 0.59, 0.85, 0.78, 0.43, 0.44, 0.41, 0.37, 0.61, 0.33, 0.33], [0.89, 0, 0.74, 0.71, 0.69, 0.75, 0.82, 0.75, 0.87, 0.69, 0.77, 0.81, 0.62, 0.71, 0.78, 0.56, 0.74, 0.65, 0.6, 0.84, 0.66, 0.41, 0.44, 0.44, 0.31, 0.55, 0.28, 0.28], [0.95, 0, 0.86, 0.53, 0.78, 0.68, 0.75, 0.81, 0.94, 0.54, 0.65, 0.79, 0.61, 0.59, 0.8, 0.57, 0.66, 0.72, 0.57, 0.77, 0.72, 0.3, 0.41, 0.36, 0.27, 0.45, 0.25, 0.27], [0.83, 0, 0.52, 0.83, 0.87, 0.79, 0.78, 0.77, 0.85, 0.56, 0.71, 0.74, 0.55, 0.58, 0.81, 0.56, 0.61, 0.62, 0.47, 0.63, 0.58, 0.42, 0.34, 0.35, 0.24, 0.45, 0.22, 0.24], [0.64, 0, 0.79, 0.84, 0.4, 0.71, 0.74, 0.6, 0.85, 0.61, 0.71, 0.76, 0.56, 0.48, 0.8, 0.56, 0.56, 0.65, 0.46, 0.66, 0.69, 0.39, 0.43, 0.36, 0.24, 0.43, 0.19, 0.25], [0.79, 0, 0.57, 0.79, 0.88, 0.81, 0.71, 0.84, 0.74, 0.7, 0.72, 0.71, 0.55, 0.57, 0.79, 0.49, 0.55, 0.73, 0.48, 0.66, 0.73, 0.41, 0.4, 0.38, 0.24, 0.43, 0.19, 0.23], [0.76, 0, 0.72, 0.75, 0.76, 0.82, 0.73, 0.81, 0.82, 0.84, 0.69, 0.77, 0.84, 0.85, 0.87, 0.65, 0.64, 0.82, 0.58, 0.76, 0.85, 0.69, 0.56, 0.59, 0.52, 0.54, 0.29, 0.35], [0.88, 0, 0.82, 0.8, 0.79, 0.81, 0.73, 0.8, 0.94, 0.81, 0.71, 0.99, 0.88, 0.85, 0.85, 0.69, 0.79, 0.74, 0.73, 0.82, 0.95, 0.77, 0.67, 0.59, 0.62, 0.61, 0.32, 0.39], [0.79, 0, 0.59, 0.59, 0.41, 0.65, 0.76, 1, 1, 0.9, 0.77, 1, 0.67, 0.77, 0.83, 0.76, 0.83, 0.86, 0.71, 1, 0.88, 0.81, 0.66, 0.57, 0.63, 0.54, 0.3, 0.38], [0.77, 0, 0.62, 0.71, 0.76, 0.75, 0.77, 0.88, 0.95, 0.79, 0.67, 0.98, 0.61, 0.71, 0.84, 0.75, 0.85, 0.89, 0.78, 0.96, 0.76, 0.74, 0.7, 0.61, 0.56, 0.47, 0.3, 0.36], [0.76, 0, 0.56, 0.67, 0.29, 0.6, 0.57, 0.66, 0.8, 0.71, 0.71, 0.95, 0.78, 0.8, 0.81, 0.71, 0.79, 0.85, 0.7, 0.87, 0.81, 0.78, 0.58, 0.57, 0.65, 0.43, 0.29, 0.33], [0.8, 0, 0.67, 0.68, 0.65, 0.61, 0.52, 0.78, 0.87, 0.61, 0.76, 0.97, 0.76, 0.85, 0.86, 0.68, 0.73, 0.86, 0.73, 0.86, 0.88, 0.7, 0.51, 0.46, 0.57, 0.4, 0.26, 0.3], [0.72, 0, 0.67, 0.73, 0.66, 0.48, 0.61, 0.86, 0.89, 0.73, 0.79, 0.94, 0.75, 0.89, 0.86, 0.65, 0.7, 0.79, 0.65, 0.85, 0.93, 0.68, 0.56, 0.41, 0.5, 0.37, 0.22, 0.26], [0.63, 0, 0.49, 0.7, 0.75, 0.66, 0.54, 0.82, 0.91, 0.72, 0.83, 0.96, 0.76, 0.89, 0.87, 0.65, 0.62, 0.72, 0.76, 0.84, 0.88, 0.64, 0.49, 0.46, 0.46, 0.35, 0.22, 0.23], [0.73, 0, 0.68, 0.67, 0.55, 0.29, 0.53, 0.74, 0.83, 0.74, 0.8, 0.96, 0.77, 0.85, 0.91, 0.87, 0.58, 0.79, 0.61, 0.7, 0.83, 0.74, 0.56, 0.45, 0.49, 0.36, 0.21, 0.3], [0.71, 0, 0.54, 0.63, 0.7, 0.65, 0.64, 0.69, 0.77, 0.81, 0.78, 0.95, 0.74, 0.86, 0.91, 0.84, 0.77, 0.74, 0.73, 0.85, 0.82, 0.68, 0.49, 0.37, 0.42, 0.34, 0.19, 0.25], [0.73, 0, 0.61, 0.68, 0.69, 0.69, 0.68, 0.73, 0.77, 0.73, 0.75, 0.95, 0.86, 0.74, 0.87, 0.78, 0.82, 0.79, 0.64, 0.89, 0.79, 0.71, 0.45, 0.4, 0.36, 0.3, 0.19, 0.23], [0.78, 0, 0.48, 0.66, 0.61, 0.51, 0.52, 0.82, 0.82, 0.65, 0.75, 0.95, 0.87, 0.69, 0.85, 0.76, 0.7, 0.83, 0.63, 0.84, 0.8, 0.71, 0.55, 0.41, 0.35, 0.28, 0.16, 0.21], [0.78, 0, 0.65, 0.67, 0.65, 0.52, 0.58, 0.7, 0.78, 0.63, 0.77, 0.93, 0.9, 0.66, 0.86, 0.75, 0.63, 0.9, 0.53, 0.89, 0.82, 0.73, 0.48, 0.37, 0.32, 0.29, 0.14, 0.19], [0.75, 0, 0.49, 0.56, 0.57, 0.4, 0.55, 0.79, 0.86, 0.64, 0.63, 0.93, 0.91, 0.63, 0.89, 0.74, 0.74, 0.87, 0.53, 0.88, 0.75, 0.64, 0.46, 0.37, 0.35, 0.29, 0.15, 0.18], [0.88, 0, 0.75, 0.81, 0.81, 0.64, 0.77, 0.92, 0.88, 0.83, 0.85, 0.93, 0.98, 0.73, 0.89, 0.75, 0.67, 0.8, 0.64, 0.79, 0.83, 0.73, 0.63, 0.67, 0.67, 0.36, 0.17, 0.26], [0.89, 0, 0.97, 0.97, 0.81, 0.8, 0.96, 1, 1, 0.88, 0.97, 0.96, 1, 0.93, 0.88, 0.84, 0.93, 0.9, 0.63, 0.73, 0.82, 0.77, 0.68, 0.65, 0.67, 0.47, 0.26, 0.32], [0.79, 0, 0.84, 0.95, 0.84, 0.84, 0.85, 0.82, 0.93, 0.96, 0.89, 0.9, 1, 0.9, 0.76, 0.73, 0.95, 0.8, 0.76, 0.86, 0.74, 0.83, 0.67, 0.6, 0.61, 0.48, 0.26, 0.34], [0.84, 0, 0.9, 0.96, 0.97, 0.93, 0.84, 1, 1, 1, 0.84, 0.88, 0.94, 0.83, 0.85, 0.74, 0.9, 0.82, 0.75, 0.84, 0.71, 0.79, 0.71, 0.53, 0.66, 0.45, 0.27, 0.28], [0.8, 0, 0.79, 0.8, 0.75, 0.88, 0.89, 0.97, 0.9, 0.84, 0.67, 0.91, 0.97, 0.8, 0.78, 0.75, 0.9, 0.75, 0.7, 0.71, 0.79, 0.67, 0.61, 0.49, 0.56, 0.37, 0.26, 0.28], [0.85, 0, 0.82, 0.84, 0.75, 0.77, 0.67, 0.82, 0.92, 0.79, 0.7, 0.83, 0.91, 0.77, 0.61, 0.83, 0.8, 0.78, 0.61, 0.77, 0.76, 0.64, 0.58, 0.48, 0.53, 0.36, 0.3, 0.24], [0.83, 0, 0.74, 0.76, 0.71, 0.85, 0.72, 0.6, 0.8, 0.86, 0.78, 0.87, 0.86, 0.72, 0.73, 0.72, 0.83, 0.83, 0.67, 0.7, 0.65, 0.64, 0.51, 0.45, 0.46, 0.34, 0.33, 0.22], [0.82, 0, 0.82, 0.86, 0.91, 0.87, 0.88, 0.84, 0.86, 0.81, 0.85, 0.79, 0.8, 0.7, 0.71, 0.71, 0.84, 0.75, 0.69, 0.76, 0.69, 0.62, 0.52, 0.47, 0.42, 0.3, 0.45, 0.22], [0.7, 0, 0.72, 0.84, 0.8, 0.74, 0.68, 0.79, 0.8, 0.85, 0.86, 0.76, 0.71, 0.78, 0.65, 0.77, 0.86, 0.77, 0.65, 0.69, 0.66, 0.59, 0.56, 0.51, 0.41, 0.32, 0.5, 0.22], [0.8, 0, 0.72, 0.82, 0.89, 0.79, 0.77, 0.71, 0.74, 0.84, 0.87, 0.82, 0.63, 0.79, 0.67, 0.73, 0.91, 0.7, 0.74, 0.73, 0.79, 0.57, 0.58, 0.53, 0.46, 0.37, 0.45, 0.33], [0.79, 0, 0.69, 0.65, 0.7, 0.68, 0.84, 0.82, 0.72, 0.71, 0.73, 0.83, 0.8, 0.83, 0.84, 0.66, 0.85, 0.68, 0.71, 0.68, 0.76, 0.59, 0.57, 0.49, 0.39, 0.3, 0.46, 0.23], [0.89, 0, 0.79, 0.85, 0.85, 0.71, 0.81, 0.71, 0.71, 0.82, 0.6, 0.78, 0.82, 0.87, 0.82, 0.67, 0.8, 0.65, 0.67, 0.76, 0.63, 0.63, 0.58, 0.48, 0.35, 0.25, 0.43, 0.19], [0.96, 0, 0.88, 0.69, 0.87, 0.82, 0.79, 0.71, 0.77, 0.64, 0.72, 0.78, 0.81, 0.74, 0.65, 0.64, 0.82, 0.7, 0.64, 0.82, 0.59, 0.61, 0.54, 0.43, 0.32, 0.26, 0.4, 0.23], [0.85, 0, 0.52, 0.85, 0.84, 0.7, 0.75, 0.86, 0.7, 0.77, 0.63, 0.77, 0.87, 0.73, 0.54, 0.6, 0.8, 0.69, 0.64, 0.84, 0.6, 0.63, 0.52, 0.46, 0.31, 0.25, 0.39, 0.2], [0.61, 0, 0.79, 0.84, 0.73, 0.47, 0.67, 0.76, 0.68, 0.64, 0.58, 0.73, 0.89, 0.75, 0.62, 0.61, 0.67, 0.66, 0.63, 0.76, 0.66, 0.62, 0.46, 0.42, 0.32, 0.32, 0.35, 0.19], [0.78, 0, 0.62, 0.69, 0.65, 0.6, 0.68, 0.84, 0.6, 0.63, 0.67, 0.71, 0.92, 0.73, 0.6, 0.58, 0.7, 0.7, 0.58, 0.72, 0.64, 0.71, 0.39, 0.4, 0.31, 0.31, 0.33, 0.19], [0.78, 0, 0.75, 0.82, 0.74, 0.69, 0.61, 0.82, 0.58, 0.59, 0.82, 0.78, 0.85, 0.76, 0.78, 0.69, 0.94, 0.79, 0.73, 0.71, 0.79, 0.82, 0.51, 0.52, 0.54, 0.46, 0.36, 0.31], [0.9, 0, 0.84, 0.8, 0.83, 0.82, 0.69, 0.67, 0.69, 0.66, 0.85, 0.86, 0.85, 0.94, 0.81, 0.81, 1, 0.62, 0.77, 0.82, 0.86, 0.92, 0.44, 0.45, 0.48, 0.4, 0.29, 0.27], [0.78, 0, 0.51, 0.64, 0.57, 0.71, 0.76, 0.63, 0.6, 0.75, 0.9, 0.84, 0.75, 0.92, 0.85, 0.72, 0.98, 0.71, 0.8, 0.89, 0.76, 0.81, 0.4, 0.46, 0.47, 0.3, 0.29, 0.22], [0.77, 0, 0.65, 0.78, 0.83, 0.77, 0.75, 0.81, 0.6, 0.63, 0.87, 0.79, 0.72, 0.94, 0.9, 0.67, 0.99, 0.72, 0.74, 0.94, 0.71, 0.82, 0.36, 0.46, 0.47, 0.3, 0.26, 0.23], [0.76, 0, 0.63, 0.77, 0.78, 0.55, 0.57, 0.69, 0.62, 0.75, 0.82, 0.75, 0.77, 0.95, 0.9, 0.63, 1, 0.7, 0.79, 0.94, 0.73, 0.8, 0.34, 0.46, 0.4, 0.29, 0.23, 0.21], [0.81, 0, 0.68, 0.61, 0.72, 0.7, 0.49, 0.55, 0.48, 0.67, 0.81, 0.73, 0.78, 0.99, 0.83, 0.63, 0.91, 0.75, 0.8, 0.77, 0.73, 0.74, 0.35, 0.42, 0.4, 0.31, 0.24, 0.2], [0.71, 0, 0.65, 0.74, 0.72, 0.4, 0.5, 0.63, 0.43, 0.59, 0.82, 0.68, 0.74, 0.97, 0.7, 0.66, 0.93, 0.79, 0.66, 0.8, 0.7, 0.78, 0.35, 0.37, 0.38, 0.26, 0.22, 0.21], [0.63, 0, 0.49, 0.74, 0.78, 0.65, 0.53, 0.4, 0.19, 0.59, 0.84, 0.67, 0.69, 0.94, 0.61, 0.62, 0.97, 0.79, 0.71, 0.83, 0.7, 0.66, 0.26, 0.41, 0.34, 0.31, 0.2, 0.22], [0.73, 0, 0.68, 0.71, 0.72, 0.55, 0.61, 0.71, 0.54, 0.71, 0.85, 0.71, 0.74, 0.88, 0.77, 0.71, 1, 0.71, 0.71, 0.76, 0.79, 0.76, 0.4, 0.38, 0.44, 0.38, 0.21, 0.3], [0.71, 0, 0.55, 0.54, 0.34, 0.62, 0.61, 0.63, 0.57, 0.66, 0.83, 0.71, 0.73, 0.82, 0.69, 0.64, 1, 0.71, 0.74, 0.79, 0.66, 0.71, 0.45, 0.34, 0.33, 0.29, 0.16, 0.2], [0.74, 0, 0.62, 0.61, 0.52, 0.64, 0.66, 0.61, 0.48, 0.6, 0.83, 0.67, 0.77, 0.86, 0.74, 0.68, 0.94, 0.56, 0.79, 0.83, 0.56, 0.7, 0.37, 0.32, 0.3, 0.26, 0.16, 0.2], [0.78, 0, 0.43, 0.71, 0.7, 0.54, 0.51, 0.38, 0.51, 0.59, 0.83, 0.68, 0.79, 0.78, 0.71, 0.66, 0.89, 0.58, 0.75, 0.76, 0.6, 0.56, 0.37, 0.31, 0.3, 0.25, 0.15, 0.17], [0.78, 0, 0.65, 0.72, 0.74, 0.59, 0.62, 0.59, 0.52, 0.64, 0.85, 0.69, 0.79, 0.79, 0.69, 0.52, 0.89, 0.51, 0.56, 0.74, 0.65, 0.62, 0.35, 0.26, 0.28, 0.23, 0.12, 0.15], [0.75, 0, 0.47, 0.63, 0.69, 0.45, 0.54, 0.69, 0.58, 0.52, 0.8, 0.62, 0.7, 0.82, 0.68, 0.58, 0.94, 0.53, 0.64, 0.64, 0.57, 0.65, 0.29, 0.22, 0.26, 0.23, 0.12, 0.15], [0.88, 0, 0.78, 0.85, 0.79, 0.71, 0.67, 0.79, 0.86, 0.88, 0.88, 0.74, 0.86, 0.83, 0.61, 0.64, 0.93, 0.56, 0.72, 0.79, 0.61, 0.61, 0.57, 0.69, 0.66, 0.33, 0.15, 0.25], [0.9, 0, 0.98, 0.98, 0.93, 0.95, 0.99, 0.96, 0.99, 0.93, 0.99, 0.86, 0.81, 0.85, 0.71, 0.74, 0.78, 0.7, 0.71, 0.81, 0.77, 0.7, 0.63, 0.67, 0.64, 0.44, 0.2, 0.3], [0.78, 0, 0.84, 0.93, 0.9, 0.96, 0.91, 0.77, 0.85, 0.99, 0.93, 0.7, 0.73, 0.82, 0.75, 0.77, 0.74, 0.57, 0.72, 0.78, 0.7, 0.75, 0.64, 0.59, 0.58, 0.49, 0.24, 0.34], [0.83, 0, 0.89, 0.96, 0.98, 1, 0.89, 0.99, 0.95, 1, 0.9, 0.71, 0.77, 0.72, 0.75, 0.78, 0.86, 0.72, 0.71, 0.76, 0.75, 0.8, 0.66, 0.59, 0.58, 0.43, 0.24, 0.28], [0.81, 0, 0.79, 0.84, 0.83, 0.91, 0.92, 0.99, 0.84, 0.87, 0.77, 0.81, 0.82, 0.81, 0.68, 0.75, 0.81, 0.71, 0.68, 0.77, 0.75, 0.68, 0.67, 0.55, 0.53, 0.36, 0.23, 0.27], [0.83, 0, 0.82, 0.84, 0.68, 0.83, 0.81, 0.84, 0.95, 0.84, 0.76, 0.81, 0.89, 0.76, 0.7, 0.8, 0.87, 0.67, 0.73, 0.83, 0.69, 0.77, 0.65, 0.48, 0.52, 0.36, 0.28, 0.26], [0.83, 0, 0.76, 0.87, 0.84, 0.82, 0.89, 0.79, 0.76, 0.85, 0.78, 0.67, 0.92, 0.8, 0.78, 0.74, 0.89, 0.71, 0.73, 0.75, 0.67, 0.76, 0.59, 0.47, 0.44, 0.34, 0.32, 0.21], [0.81, 0, 0.81, 0.91, 1, 0.98, 0.86, 0.82, 0.82, 0.81, 0.86, 0.74, 0.95, 0.8, 0.78, 0.7, 0.84, 0.78, 0.74, 0.72, 0.71, 0.73, 0.59, 0.49, 0.42, 0.33, 0.43, 0.21], [0.7, 0, 0.71, 0.71, 0.87, 0.96, 0.9, 0.79, 0.69, 0.87, 0.89, 0.77, 0.92, 0.81, 0.76, 0.76, 0.8, 0.74, 0.74, 0.69, 0.73, 0.75, 0.52, 0.46, 0.38, 0.28, 0.47, 0.2], [0.79, 0, 0.68, 0.72, 0.89, 0.9, 0.75, 0.66, 0.77, 0.81, 0.86, 0.77, 0.96, 0.8, 0.61, 0.81, 0.76, 0.78, 0.78, 0.7, 0.66, 0.64, 0.6, 0.48, 0.47, 0.3, 0.42, 0.28], [0.79, 0, 0.72, 0.67, 0.87, 0.88, 0.71, 0.5, 0.66, 0.69, 0.8, 0.72, 0.93, 0.73, 0.72, 0.7, 0.71, 0.7, 0.79, 0.69, 0.65, 0.69, 0.55, 0.47, 0.39, 0.25, 0.44, 0.21], [0.88, 0, 0.78, 0.86, 0.9, 0.68, 0.87, 0.73, 0.71, 0.84, 0.7, 0.68, 0.87, 0.77, 0.7, 0.8, 0.75, 0.71, 0.68, 0.7, 0.64, 0.57, 0.46, 0.49, 0.35, 0.22, 0.42, 0.17], [0.96, 0, 0.88, 0.8, 0.88, 0.83, 0.77, 0.71, 0.73, 0.75, 0.75, 0.69, 0.8, 0.73, 0.61, 0.89, 0.74, 0.67, 0.66, 0.61, 0.65, 0.54, 0.44, 0.44, 0.28, 0.2, 0.39, 0.18], [0.84, 0, 0.52, 0.83, 0.74, 0.74, 0.78, 0.88, 0.72, 0.81, 0.71, 0.71, 0.8, 0.72, 0.6, 0.87, 0.66, 0.72, 0.62, 0.56, 0.6, 0.49, 0.46, 0.42, 0.25, 0.19, 0.37, 0.16], [0.62, 0, 0.78, 0.8, 0.69, 0.71, 0.57, 0.78, 0.71, 0.75, 0.66, 0.65, 0.81, 0.72, 0.53, 0.83, 0.67, 0.75, 0.78, 0.66, 0.62, 0.43, 0.43, 0.39, 0.23, 0.18, 0.33, 0.15], [0.77, 0, 0.61, 0.75, 0.81, 0.77, 0.71, 0.84, 0.65, 0.71, 0.72, 0.65, 0.87, 0.67, 0.57, 0.71, 0.74, 0.65, 0.74, 0.61, 0.53, 0.44, 0.34, 0.35, 0.24, 0.19, 0.29, 0.15], [0.78, 0, 0.74, 0.82, 0.62, 0.71, 0.66, 0.86, 0.71, 0.67, 0.83, 0.78, 1, 0.67, 0.84, 0.79, 0.78, 0.71, 0.85, 0.83, 0.7, 0.66, 0.52, 0.44, 0.49, 0.31, 0.3, 0.23], [0.89, 0, 0.84, 0.79, 0.81, 0.78, 0.63, 0.74, 0.79, 0.78, 0.86, 0.8, 1, 0.74, 0.92, 0.81, 0.84, 0.71, 0.85, 0.74, 0.75, 0.72, 0.53, 0.42, 0.42, 0.25, 0.29, 0.19], [0.77, 0, 0.53, 0.67, 0.71, 0.62, 0.69, 0.67, 0.71, 0.7, 0.88, 0.76, 0.93, 0.72, 0.92, 0.82, 0.88, 0.71, 0.95, 0.7, 0.78, 0.68, 0.48, 0.38, 0.39, 0.24, 0.28, 0.18], [0.77, 0, 0.65, 0.77, 0.76, 0.59, 0.7, 0.83, 0.64, 0.75, 0.86, 0.77, 0.97, 0.7, 0.95, 0.8, 0.83, 0.83, 0.88, 0.71, 0.73, 0.63, 0.38, 0.36, 0.35, 0.19, 0.24, 0.18], [0.76, 0, 0.61, 0.75, 0.75, 0.62, 0.46, 0.66, 0.69, 0.69, 0.81, 0.8, 0.94, 0.66, 0.95, 0.84, 0.77, 0.79, 0.87, 0.68, 0.84, 0.62, 0.37, 0.41, 0.29, 0.21, 0.23, 0.15], [0.81, 0, 0.69, 0.65, 0.72, 0.69, 0.5, 0.58, 0.5, 0.71, 0.76, 0.8, 0.98, 0.68, 0.87, 0.83, 0.8, 0.71, 0.88, 0.71, 0.82, 0.62, 0.41, 0.36, 0.27, 0.19, 0.21, 0.16], [0.71, 0, 0.65, 0.72, 0.7, 0.53, 0.52, 0.64, 0.59, 0.65, 0.73, 0.72, 0.96, 0.61, 0.75, 0.77, 0.82, 0.74, 0.96, 0.77, 0.77, 0.62, 0.39, 0.32, 0.25, 0.19, 0.21, 0.16], [0.63, 0, 0.49, 0.71, 0.75, 0.62, 0.53, 0.52, 0.64, 0.75, 0.71, 0.7, 0.95, 0.66, 0.64, 0.76, 0.84, 0.81, 0.78, 0.67, 0.68, 0.62, 0.39, 0.33, 0.26, 0.25, 0.17, 0.18], [0.73, 0, 0.67, 0.69, 0.7, 0.57, 0.62, 0.71, 0.65, 0.65, 0.71, 0.78, 0.96, 0.63, 0.78, 0.82, 0.91, 0.66, 0.79, 0.69, 0.68, 0.65, 0.45, 0.36, 0.33, 0.24, 0.17, 0.23], [0.71, 0, 0.56, 0.57, 0.47, 0.64, 0.62, 0.62, 0.57, 0.74, 0.69, 0.7, 0.91, 0.6, 0.79, 0.85, 0.88, 0.69, 0.71, 0.72, 0.61, 0.6, 0.43, 0.3, 0.28, 0.22, 0.13, 0.17], [0.74, 0, 0.62, 0.63, 0.6, 0.67, 0.67, 0.57, 0.6, 0.62, 0.72, 0.73, 0.9, 0.66, 0.81, 0.8, 0.82, 0.68, 0.72, 0.7, 0.6, 0.57, 0.35, 0.28, 0.24, 0.2, 0.13, 0.16], [0.78, 0, 0.44, 0.69, 0.69, 0.54, 0.51, 0.41, 0.55, 0.69, 0.72, 0.71, 0.88, 0.56, 0.79, 0.76, 0.77, 0.57, 0.76, 0.69, 0.6, 0.6, 0.35, 0.25, 0.23, 0.18, 0.11, 0.15], [0.78, 0, 0.65, 0.72, 0.73, 0.59, 0.62, 0.55, 0.57, 0.65, 0.76, 0.75, 0.88, 0.56, 0.79, 0.83, 0.75, 0.57, 0.67, 0.64, 0.67, 0.49, 0.29, 0.27, 0.18, 0.18, 0.12, 0.14], [0.75, 0, 0.47, 0.63, 0.68, 0.44, 0.52, 0.67, 0.6, 0.71, 0.72, 0.67, 0.88, 0.58, 0.72, 0.78, 0.71, 0.53, 0.78, 0.65, 0.61, 0.51, 0.27, 0.21, 0.21, 0.19, 0.12, 0.16], [0.84, 0, 0.66, 0.77, 0.66, 0.73, 0.62, 0.63, 0.81, 0.84, 0.88, 0.74, 0.88, 0.6, 0.62, 0.79, 0.79, 0.59, 0.74, 0.64, 0.55, 0.56, 0.31, 0.27, 0.22, 0.24, 0.13, 0.14], [0.86, 0, 0.95, 0.96, 0.79, 0.93, 1, 0.92, 0.78, 0.92, 0.99, 0.9, 0.93, 0.65, 0.71, 0.8, 0.82, 0.68, 0.85, 0.64, 0.71, 0.7, 0.62, 0.46, 0.48, 0.39, 0.2, 0.27], [0.8, 0, 0.84, 0.98, 0.99, 0.97, 0.88, 0.63, 0.87, 0.97, 0.98, 0.94, 0.89, 0.62, 0.86, 0.81, 0.81, 0.77, 0.84, 0.8, 0.71, 0.79, 0.66, 0.56, 0.57, 0.43, 0.28, 0.34], [0.83, 0, 0.86, 0.93, 0.93, 0.95, 0.87, 0.89, 0.89, 0.92, 0.86, 0.89, 0.9, 0.72, 0.86, 0.84, 0.78, 0.75, 0.79, 0.86, 0.64, 0.77, 0.57, 0.5, 0.59, 0.41, 0.25, 0.3], [0.79, 0, 0.69, 0.62, 0.94, 0.89, 0.88, 0.82, 0.76, 0.78, 0.8, 0.86, 0.88, 0.79, 0.88, 0.72, 0.67, 0.59, 0.72, 0.83, 0.7, 0.78, 0.62, 0.52, 0.52, 0.36, 0.22, 0.27], [0.83, 0, 0.82, 0.89, 0.88, 0.73, 0.72, 0.85, 0.74, 0.78, 0.77, 0.86, 0.73, 0.75, 0.87, 0.73, 0.74, 0.59, 0.75, 0.83, 0.66, 0.76, 0.56, 0.45, 0.51, 0.33, 0.22, 0.25], [0.8, 0, 0.73, 0.75, 0.63, 0.86, 0.81, 0.76, 0.66, 0.86, 0.79, 0.81, 0.79, 0.77, 0.91, 0.64, 0.66, 0.71, 0.69, 0.8, 0.62, 0.63, 0.44, 0.38, 0.46, 0.31, 0.17, 0.22], [0.8, 0, 0.79, 0.83, 0.85, 0.81, 0.85, 0.8, 0.76, 0.78, 0.87, 0.71, 0.77, 0.72, 0.93, 0.73, 0.71, 0.71, 0.66, 0.73, 0.47, 0.62, 0.45, 0.34, 0.43, 0.3, 0.15, 0.19], [0.68, 0, 0.74, 0.87, 0.84, 0.59, 0.72, 0.8, 0.79, 0.75, 0.85, 0.6, 0.8, 0.74, 0.8, 0.68, 0.64, 0.67, 0.77, 0.74, 0.5, 0.65, 0.41, 0.33, 0.36, 0.25, 0.15, 0.22], [0.8, 0, 0.73, 0.87, 0.94, 0.84, 0.83, 0.73, 0.67, 0.8, 0.82, 0.61, 0.86, 0.79, 0.7, 0.72, 0.73, 0.8, 0.76, 0.73, 0.48, 0.63, 0.43, 0.33, 0.35, 0.29, 0.21, 0.34], [0.79, 0, 0.7, 0.77, 0.69, 0.68, 0.69, 0.61, 0.69, 0.73, 0.74, 0.54, 0.78, 0.67, 0.81, 0.64, 0.75, 0.77, 0.69, 0.67, 0.49, 0.55, 0.33, 0.3, 0.3, 0.22, 0.15, 0.22], [0.87, 0, 0.75, 0.81, 0.79, 0.65, 0.85, 0.75, 0.71, 0.75, 0.73, 0.62, 0.87, 0.77, 0.71, 0.61, 0.65, 0.71, 0.6, 0.62, 0.41, 0.51, 0.36, 0.32, 0.26, 0.18, 0.13, 0.19], [0.93, 0, 0.83, 0.59, 0.76, 0.75, 0.79, 0.79, 0.77, 0.69, 0.76, 0.63, 0.75, 0.68, 0.76, 0.68, 0.64, 0.78, 0.66, 0.59, 0.43, 0.52, 0.33, 0.26, 0.25, 0.16, 0.09, 0.17], [0.82, 0, 0.56, 0.8, 0.8, 0.74, 0.7, 0.66, 0.66, 0.73, 0.6, 0.63, 0.77, 0.65, 0.85, 0.7, 0.61, 0.75, 0.62, 0.63, 0.44, 0.53, 0.31, 0.24, 0.22, 0.15, 0.09, 0.14], [0.62, 0, 0.77, 0.86, 0.79, 0.51, 0.76, 0.72, 0.68, 0.72, 0.71, 0.62, 0.72, 0.61, 0.89, 0.56, 0.62, 0.66, 0.54, 0.62, 0.41, 0.33, 0.3, 0.24, 0.2, 0.14, 0.07, 0.12], [0.76, 0, 0.68, 0.74, 0.87, 0.8, 0.83, 0.85, 0.73, 0.66, 0.69, 0.74, 0.72, 0.68, 0.9, 0.67, 0.64, 0.63, 0.55, 0.6, 0.38, 0.38, 0.53, 0.59, 0.6, 0.25, 0.12, 0.2], [0.73, 0, 0.79, 0.79, 0.66, 0.86, 0.88, 0.84, 0.82, 0.79, 0.76, 0.75, 0.82, 0.78, 0.75, 0.86, 0.7, 0.7, 0.92, 0.7, 0.53, 0.47, 0.5, 0.56, 0.55, 0.27, 0.17, 0.33], [0.85, 0, 0.78, 0.8, 0.54, 0.83, 0.74, 0.77, 0.71, 0.68, 0.81, 0.74, 0.81, 0.76, 0.7, 0.84, 0.76, 0.69, 0.95, 0.65, 0.54, 0.52, 0.4, 0.47, 0.38, 0.22, 0.15, 0.29], [0.78, 0, 0.7, 0.78, 0.86, 0.86, 0.87, 0.89, 0.71, 0.55, 0.83, 0.61, 0.69, 0.79, 0.81, 0.79, 0.76, 0.69, 0.83, 0.61, 0.58, 0.51, 0.39, 0.46, 0.39, 0.19, 0.1, 0.19], [0.75, 0, 0.7, 0.73, 0.73, 0.79, 0.79, 0.66, 0.64, 0.68, 0.75, 0.57, 0.73, 0.85, 0.77, 0.86, 0.79, 0.6, 0.73, 0.56, 0.54, 0.41, 0.32, 0.4, 0.34, 0.15, 0.08, 0.14], [0.71, 0, 0.57, 0.63, 0.67, 0.57, 0.6, 0.59, 0.68, 0.42, 0.74, 0.56, 0.71, 0.86, 0.74, 0.88, 0.77, 0.59, 0.74, 0.53, 0.47, 0.4, 0.28, 0.32, 0.3, 0.12, 0.07, 0.11], [0.79, 0, 0.7, 0.64, 0.72, 0.72, 0.64, 0.61, 0.66, 0.63, 0.78, 0.63, 0.71, 0.82, 0.63, 0.71, 0.73, 0.61, 0.75, 0.51, 0.43, 0.38, 0.25, 0.23, 0.21, 0.1, 0.05, 0.08], [0.66, 0, 0.6, 0.56, 0.59, 0.67, 0.65, 0.58, 0.59, 0.63, 0.78, 0.59, 0.66, 0.82, 0.51, 0.58, 0.6, 0.66, 0.64, 0.48, 0.43, 0.36, 0.21, 0.22, 0.19, 0.08, 0.05, 0.07], [0.61, 0, 0.53, 0.66, 0.75, 0.74, 0.57, 0.54, 0.62, 0.65, 0.77, 0.49, 0.65, 0.76, 0.54, 0.71, 0.69, 0.79, 0.55, 0.57, 0.41, 0.37, 0.3, 0.23, 0.25, 0.19, 0.07, 0.15], [0.69, 0, 0.62, 0.63, 0.66, 0.66, 0.51, 0.51, 0.51, 0.64, 0.77, 0.57, 0.82, 0.66, 0.78, 0.98, 0.74, 0.92, 0.61, 0.67, 0.39, 0.49, 0.43, 0.42, 0.37, 0.41, 0.16, 0.34], [0.67, 0, 0.54, 0.63, 0.74, 0.72, 0.67, 0.62, 0.61, 0.65, 0.74, 0.65, 0.67, 0.6, 0.78, 0.94, 0.67, 0.86, 0.79, 0.61, 0.54, 0.61, 0.39, 0.38, 0.29, 0.34, 0.15, 0.33], [0.68, 0, 0.61, 0.69, 0.63, 0.68, 0.63, 0.53, 0.69, 0.73, 0.73, 0.61, 0.71, 0.47, 0.79, 0.85, 0.63, 0.76, 0.85, 0.61, 0.58, 0.58, 0.32, 0.41, 0.28, 0.27, 0.13, 0.28], [0.78, 0, 0.58, 0.61, 0.61, 0.52, 0.54, 0.51, 0.58, 0.63, 0.72, 0.62, 0.74, 0.59, 0.71, 0.68, 0.55, 0.73, 0.79, 0.61, 0.65, 0.6, 0.29, 0.34, 0.24, 0.23, 0.11, 0.25], [0.76, 0, 0.64, 0.66, 0.64, 0.53, 0.54, 0.58, 0.57, 0.62, 0.72, 0.63, 0.81, 0.6, 0.6, 0.68, 0.54, 0.65, 0.69, 0.57, 0.64, 0.48, 0.36, 0.35, 0.22, 0.25, 0.12, 0.22], [0.7, 0, 0.33, 0.59, 0.63, 0.35, 0.63, 0.64, 0.67, 0.64, 0.68, 0.6, 0.8, 0.64, 0.56, 0.55, 0.56, 0.65, 0.76, 0.52, 0.6, 0.61, 0.39, 0.31, 0.24, 0.22, 0.12, 0.22], [0.8, 0, 0.61, 0.71, 0.7, 0.7, 0.73, 0.51, 0.6, 0.71, 0.71, 0.65, 0.8, 0.7, 0.58, 0.51, 0.54, 0.59, 0.83, 0.47, 0.62, 0.61, 0.36, 0.35, 0.3, 0.32, 0.19, 0.26], [0.82, 0, 0.91, 0.92, 0.79, 0.89, 0.92, 0.53, 0.61, 0.8, 0.89, 0.72, 0.86, 0.73, 0.8, 0.68, 0.55, 0.76, 0.74, 0.65, 0.61, 0.54, 0.49, 0.35, 0.39, 0.75, 0.65, 0.79], [0.76, 0, 0.81, 0.94, 0.94, 0.92, 0.83, 0.66, 0.71, 0.85, 0.91, 0.72, 0.78, 0.66, 0.78, 0.81, 0.53, 0.77, 0.72, 0.7, 0.54, 0.49, 0.54, 0.46, 0.39, 0.89, 0.68, 0.83], [0.77, 0, 0.81, 0.89, 0.88, 0.91, 0.83, 0.65, 0.72, 0.81, 0.78, 0.71, 0.64, 0.6, 0.82, 0.86, 0.57, 0.72, 0.7, 0.61, 0.53, 0.45, 0.55, 0.46, 0.35, 0.91, 0.62, 0.72], [0.73, 0, 0.64, 0.51, 0.88, 0.83, 0.81, 0.73, 0.69, 0.56, 0.7, 0.63, 0.59, 0.65, 0.81, 0.69, 0.55, 0.66, 0.61, 0.7, 0.52, 0.4, 0.48, 0.44, 0.34, 0.8, 0.54, 0.62], [0.78, 0, 0.76, 0.83, 0.81, 0.67, 0.67, 0.6, 0.59, 0.39, 0.66, 0.57, 0.62, 0.66, 0.74, 0.75, 0.54, 0.62, 0.6, 0.68, 0.47, 0.37, 0.52, 0.38, 0.31, 0.8, 0.54, 0.5], [0.75, 0, 0.69, 0.73, 0.58, 0.81, 0.77, 0.65, 0.59, 0.65, 0.69, 0.69, 0.7, 0.72, 0.67, 0.67, 0.54, 0.66, 0.67, 0.75, 0.48, 0.33, 0.48, 0.37, 0.26, 0.7, 0.41, 0.42], [0.75, 0, 0.73, 0.78, 0.81, 0.75, 0.78, 0.7, 0.52, 0.51, 0.81, 0.66, 0.59, 0.68, 0.63, 0.57, 0.56, 0.58, 0.67, 0.68, 0.37, 0.34, 0.41, 0.34, 0.2, 0.6, 0.36, 0.35], [0.62, 0, 0.69, 0.81, 0.76, 0.42, 0.68, 0.69, 0.65, 0.56, 0.82, 0.64, 0.65, 0.72, 0.69, 0.55, 0.69, 0.55, 0.7, 0.67, 0.43, 0.31, 0.34, 0.35, 0.23, 0.61, 0.34, 0.31], [0.74, 0, 0.67, 0.81, 0.87, 0.79, 0.8, 0.74, 0.62, 0.59, 0.77, 0.6, 0.73, 0.81, 0.71, 0.57, 0.82, 0.55, 0.69, 0.64, 0.49, 0.3, 0.37, 0.37, 0.28, 0.53, 0.32, 0.3], [0.74, 0, 0.65, 0.71, 0.58, 0.65, 0.59, 0.53, 0.55, 0.54, 0.64, 0.61, 0.73, 0.78, 0.6, 0.6, 0.74, 0.55, 0.68, 0.62, 0.47, 0.25, 0.33, 0.3, 0.25, 0.46, 0.24, 0.22], [0.82, 0, 0.7, 0.78, 0.77, 0.58, 0.8, 0.72, 0.58, 0.63, 0.68, 0.65, 0.74, 0.7, 0.54, 0.5, 0.69, 0.58, 0.75, 0.52, 0.38, 0.26, 0.33, 0.31, 0.22, 0.42, 0.21, 0.18], [0.88, 0, 0.77, 0.58, 0.72, 0.7, 0.72, 0.65, 0.72, 0.58, 0.69, 0.56, 0.69, 0.71, 0.59, 0.59, 0.61, 0.49, 0.67, 0.5, 0.41, 0.25, 0.28, 0.25, 0.19, 0.33, 0.17, 0.16], [0.76, 0, 0.52, 0.75, 0.75, 0.68, 0.66, 0.7, 0.43, 0.48, 0.62, 0.55, 0.69, 0.62, 0.63, 0.65, 0.6, 0.41, 0.54, 0.5, 0.39, 0.25, 0.22, 0.23, 0.14, 0.33, 0.14, 0.13], [0.57, 0, 0.72, 0.8, 0.71, 0.47, 0.72, 0.59, 0.46, 0.49, 0.68, 0.55, 0.62, 0.49, 0.52, 0.51, 0.58, 0.34, 0.46, 0.4, 0.32, 0.21, 0.26, 0.21, 0.12, 0.29, 0.11, 0.12], [0.72, 0, 0.51, 0.73, 0.74, 0.62, 0.66, 0.69, 0.72, 0.67, 0.68, 0.51, 0.58, 0.5, 0.49, 0.48, 0.55, 0.4, 0.47, 0.42, 0.34, 0.24, 0.24, 0.21, 0.12, 0.29, 0.12, 0.1], [0.68, 0, 0.65, 0.75, 0.59, 0.63, 0.74, 0.76, 0.72, 0.71, 0.61, 0.65, 0.78, 0.81, 0.56, 0.59, 0.66, 0.59, 0.59, 0.53, 0.54, 0.49, 0.42, 0.38, 0.37, 0.4, 0.18, 0.22], [0.8, 0, 0.74, 0.75, 0.69, 0.68, 0.65, 0.75, 0.69, 0.8, 0.76, 0.58, 0.78, 0.79, 0.57, 0.59, 0.71, 0.54, 0.61, 0.71, 0.57, 0.6, 0.52, 0.39, 0.5, 0.43, 0.23, 0.31], [0.71, 0, 0.55, 0.56, 0.63, 0.65, 0.69, 0.86, 0.77, 0.87, 0.77, 0.44, 0.6, 0.69, 0.6, 0.66, 0.71, 0.56, 0.59, 0.76, 0.47, 0.66, 0.57, 0.36, 0.51, 0.38, 0.24, 0.26], [0.69, 0, 0.55, 0.55, 0.54, 0.63, 0.7, 0.74, 0.69, 0.75, 0.6, 0.54, 0.57, 0.68, 0.54, 0.75, 0.7, 0.57, 0.57, 0.74, 0.52, 0.57, 0.61, 0.39, 0.39, 0.37, 0.21, 0.27], [0.67, 0, 0.4, 0.46, 0.51, 0.42, 0.54, 0.66, 0.59, 0.61, 0.64, 0.55, 0.61, 0.79, 0.45, 0.77, 0.78, 0.51, 0.52, 0.7, 0.56, 0.61, 0.51, 0.33, 0.39, 0.33, 0.21, 0.23], [0.71, 0, 0.6, 0.6, 0.66, 0.6, 0.46, 0.62, 0.54, 0.43, 0.7, 0.52, 0.58, 0.73, 0.53, 0.65, 0.82, 0.67, 0.57, 0.67, 0.52, 0.59, 0.45, 0.3, 0.35, 0.28, 0.17, 0.19], [0.62, 0, 0.57, 0.63, 0.59, 0.47, 0.48, 0.55, 0.57, 0.61, 0.7, 0.44, 0.66, 0.74, 0.55, 0.63, 0.65, 0.59, 0.53, 0.67, 0.52, 0.56, 0.45, 0.25, 0.35, 0.27, 0.17, 0.17], [0.54, 0, 0.44, 0.59, 0.61, 0.5, 0.45, 0.5, 0.56, 0.62, 0.67, 0.52, 0.74, 0.66, 0.57, 0.66, 0.65, 0.48, 0.54, 0.6, 0.52, 0.56, 0.4, 0.25, 0.32, 0.23, 0.14, 0.17], [0.64, 0, 0.59, 0.6, 0.5, 0.33, 0.39, 0.33, 0.44, 0.67, 0.69, 0.51, 0.73, 0.59, 0.48, 0.62, 0.7, 0.66, 0.54, 0.58, 0.47, 0.52, 0.5, 0.25, 0.33, 0.26, 0.14, 0.2], [0.62, 0, 0.39, 0.56, 0.6, 0.55, 0.49, 0.55, 0.46, 0.71, 0.66, 0.39, 0.74, 0.55, 0.5, 0.58, 0.64, 0.55, 0.48, 0.53, 0.46, 0.54, 0.45, 0.18, 0.25, 0.22, 0.13, 0.18], [0.63, 0, 0.49, 0.59, 0.52, 0.56, 0.57, 0.61, 0.54, 0.59, 0.65, 0.44, 0.78, 0.49, 0.57, 0.53, 0.66, 0.57, 0.5, 0.51, 0.43, 0.43, 0.33, 0.17, 0.22, 0.21, 0.11, 0.13], [0.68, 0, 0.27, 0.6, 0.55, 0.37, 0.47, 0.6, 0.35, 0.48, 0.6, 0.47, 0.77, 0.58, 0.55, 0.37, 0.64, 0.62, 0.48, 0.5, 0.36, 0.42, 0.3, 0.17, 0.18, 0.17, 0.1, 0.12], [0.68, 0, 0.57, 0.62, 0.6, 0.46, 0.49, 0.6, 0.4, 0.4, 0.66, 0.4, 0.74, 0.55, 0.45, 0.44, 0.59, 0.57, 0.42, 0.56, 0.43, 0.41, 0.22, 0.15, 0.16, 0.18, 0.09, 0.11], [0.64, 0, 0.41, 0.49, 0.52, 0.26, 0.49, 0.6, 0.52, 0.53, 0.58, 0.38, 0.7, 0.59, 0.36, 0.56, 0.49, 0.6, 0.42, 0.52, 0.42, 0.31, 0.21, 0.14, 0.16, 0.18, 0.07, 0.1], [0.76, 0, 0.64, 0.68, 0.69, 0.53, 0.63, 0.76, 0.69, 0.75, 0.67, 0.5, 0.72, 0.67, 0.57, 0.6, 0.51, 0.6, 0.54, 0.53, 0.45, 0.34, 0.41, 0.46, 0.42, 0.23, 0.09, 0.14], [0.78, 0, 0.86, 0.85, 0.65, 0.75, 0.88, 0.91, 0.8, 0.8, 0.79, 0.64, 0.78, 0.71, 0.66, 0.66, 0.77, 0.61, 0.56, 0.59, 0.58, 0.48, 0.43, 0.45, 0.41, 0.32, 0.14, 0.19], [0.67, 0, 0.75, 0.88, 0.82, 0.77, 0.75, 0.7, 0.69, 0.8, 0.77, 0.6, 0.75, 0.74, 0.66, 0.71, 0.78, 0.56, 0.57, 0.67, 0.51, 0.46, 0.45, 0.39, 0.38, 0.35, 0.16, 0.24], [0.72, 0, 0.8, 0.87, 0.87, 0.81, 0.67, 0.78, 0.87, 0.85, 0.71, 0.64, 0.58, 0.62, 0.6, 0.6, 0.72, 0.5, 0.57, 0.63, 0.49, 0.54, 0.51, 0.34, 0.41, 0.27, 0.17, 0.22], [0.68, 0, 0.7, 0.69, 0.7, 0.76, 0.71, 0.77, 0.67, 0.66, 0.47, 0.6, 0.64, 0.65, 0.62, 0.59, 0.61, 0.58, 0.53, 0.61, 0.43, 0.48, 0.52, 0.33, 0.33, 0.23, 0.15, 0.19], [0.72, 0, 0.68, 0.75, 0.71, 0.63, 0.59, 0.71, 0.76, 0.63, 0.39, 0.62, 0.7, 0.66, 0.67, 0.52, 0.69, 0.48, 0.48, 0.53, 0.42, 0.47, 0.45, 0.29, 0.31, 0.24, 0.19, 0.17], [0.7, 0, 0.54, 0.57, 0.55, 0.73, 0.67, 0.43, 0.62, 0.58, 0.62, 0.6, 0.67, 0.63, 0.64, 0.61, 0.69, 0.54, 0.47, 0.6, 0.39, 0.51, 0.36, 0.28, 0.29, 0.22, 0.19, 0.15], [0.69, 0, 0.72, 0.72, 0.72, 0.72, 0.74, 0.69, 0.78, 0.54, 0.67, 0.57, 0.63, 0.56, 0.56, 0.6, 0.6, 0.54, 0.49, 0.59, 0.45, 0.46, 0.37, 0.29, 0.28, 0.2, 0.27, 0.14], [0.56, 0, 0.6, 0.74, 0.71, 0.65, 0.54, 0.34, 0.69, 0.59, 0.71, 0.67, 0.6, 0.48, 0.55, 0.52, 0.61, 0.54, 0.46, 0.55, 0.4, 0.49, 0.38, 0.3, 0.26, 0.2, 0.3, 0.13], [0.66, 0, 0.63, 0.76, 0.8, 0.66, 0.71, 0.55, 0.64, 0.64, 0.7, 0.56, 0.72, 0.62, 0.57, 0.59, 0.69, 0.49, 0.39, 0.43, 0.41, 0.45, 0.46, 0.28, 0.29, 0.19, 0.25, 0.15], [0.64, 0, 0.61, 0.68, 0.56, 0.43, 0.75, 0.71, 0.59, 0.53, 0.59, 0.53, 0.74, 0.54, 0.58, 0.55, 0.54, 0.42, 0.33, 0.46, 0.4, 0.46, 0.41, 0.27, 0.23, 0.14, 0.26, 0.13], [0.75, 0, 0.68, 0.71, 0.63, 0.56, 0.69, 0.61, 0.66, 0.59, 0.47, 0.52, 0.74, 0.53, 0.45, 0.33, 0.6, 0.38, 0.34, 0.33, 0.3, 0.32, 0.32, 0.28, 0.19, 0.12, 0.23, 0.1], [0.81, 0, 0.71, 0.44, 0.64, 0.64, 0.6, 0.56, 0.68, 0.54, 0.53, 0.54, 0.75, 0.58, 0.33, 0.4, 0.6, 0.42, 0.33, 0.34, 0.22, 0.32, 0.29, 0.23, 0.17, 0.1, 0.21, 0.09], [0.69, 0, 0.51, 0.63, 0.62, 0.57, 0.6, 0.51, 0.62, 0.5, 0.49, 0.48, 0.63, 0.51, 0.41, 0.4, 0.52, 0.4, 0.29, 0.36, 0.29, 0.31, 0.24, 0.21, 0.12, 0.09, 0.19, 0.07], [0.46, 0, 0.62, 0.69, 0.59, 0.34, 0.49, 0.51, 0.61, 0.55, 0.52, 0.53, 0.63, 0.46, 0.38, 0.43, 0.5, 0.39, 0.27, 0.36, 0.3, 0.23, 0.21, 0.19, 0.12, 0.08, 0.16, 0.06], [0.62, 0, 0.52, 0.54, 0.59, 0.46, 0.53, 0.59, 0.58, 0.57, 0.6, 0.46, 0.6, 0.4, 0.39, 0.39, 0.46, 0.37, 0.27, 0.35, 0.23, 0.2, 0.18, 0.17, 0.11, 0.07, 0.14, 0.05], [0.62, 0, 0.57, 0.57, 0.53, 0.59, 0.58, 0.58, 0.58, 0.56, 0.63, 0.5, 0.56, 0.46, 0.6, 0.41, 0.51, 0.59, 0.43, 0.46, 0.36, 0.37, 0.21, 0.26, 0.25, 0.19, 0.16, 0.14], [0.73, 0, 0.69, 0.63, 0.51, 0.6, 0.6, 0.56, 0.49, 0.52, 0.68, 0.54, 0.62, 0.59, 0.64, 0.5, 0.62, 0.63, 0.42, 0.54, 0.43, 0.51, 0.24, 0.25, 0.29, 0.18, 0.15, 0.15], [0.61, 0, 0.38, 0.53, 0.52, 0.59, 0.59, 0.53, 0.52, 0.57, 0.69, 0.52, 0.55, 0.68, 0.56, 0.47, 0.61, 0.57, 0.37, 0.54, 0.36, 0.49, 0.18, 0.25, 0.25, 0.15, 0.15, 0.11], [0.6, 0, 0.47, 0.57, 0.57, 0.56, 0.61, 0.47, 0.52, 0.53, 0.69, 0.5, 0.43, 0.7, 0.55, 0.5, 0.61, 0.51, 0.44, 0.53, 0.3, 0.41, 0.16, 0.25, 0.23, 0.12, 0.13, 0.11], [0.58, 0, 0.45, 0.57, 0.42, 0.34, 0.41, 0.3, 0.45, 0.49, 0.68, 0.48, 0.49, 0.73, 0.42, 0.53, 0.59, 0.49, 0.37, 0.47, 0.35, 0.42, 0.18, 0.27, 0.26, 0.11, 0.12, 0.1], [0.62, 0, 0.54, 0.57, 0.54, 0.49, 0.43, 0.3, 0.34, 0.39, 0.65, 0.49, 0.43, 0.78, 0.42, 0.53, 0.53, 0.47, 0.45, 0.47, 0.35, 0.32, 0.14, 0.23, 0.19, 0.1, 0.1, 0.1], [0.53, 0, 0.5, 0.57, 0.52, 0.37, 0.4, 0.27, 0.36, 0.45, 0.58, 0.43, 0.44, 0.76, 0.35, 0.45, 0.54, 0.42, 0.4, 0.5, 0.31, 0.33, 0.15, 0.21, 0.19, 0.1, 0.09, 0.09], [0.44, 0, 0.37, 0.5, 0.49, 0.39, 0.41, 0.4, 0.42, 0.4, 0.58, 0.39, 0.45, 0.74, 0.39, 0.47, 0.51, 0.35, 0.35, 0.45, 0.3, 0.3, 0.14, 0.22, 0.17, 0.12, 0.08, 0.1], [0.53, 0, 0.48, 0.48, 0.4, 0.35, 0.52, 0.5, 0.37, 0.46, 0.53, 0.35, 0.63, 0.78, 0.39, 0.52, 0.45, 0.39, 0.33, 0.47, 0.38, 0.32, 0.23, 0.26, 0.25, 0.18, 0.1, 0.14], [0.52, 0, 0.31, 0.37, 0.44, 0.43, 0.33, 0.31, 0.34, 0.44, 0.41, 0.39, 0.51, 0.65, 0.39, 0.44, 0.49, 0.4, 0.43, 0.48, 0.3, 0.31, 0.24, 0.21, 0.23, 0.14, 0.08, 0.13], [0.54, 0, 0.4, 0.42, 0.43, 0.45, 0.32, 0.39, 0.33, 0.5, 0.33, 0.33, 0.44, 0.53, 0.37, 0.37, 0.38, 0.41, 0.32, 0.53, 0.25, 0.31, 0.23, 0.19, 0.21, 0.12, 0.08, 0.12], [0.57, 0, 0.31, 0.39, 0.32, 0.27, 0.22, 0.33, 0.38, 0.39, 0.4, 0.33, 0.42, 0.44, 0.35, 0.38, 0.47, 0.38, 0.26, 0.45, 0.21, 0.28, 0.26, 0.17, 0.14, 0.12, 0.06, 0.1], [0.56, 0, 0.45, 0.41, 0.39, 0.34, 0.28, 0.32, 0.37, 0.39, 0.42, 0.35, 0.44, 0.48, 0.34, 0.41, 0.57, 0.34, 0.3, 0.47, 0.26, 0.3, 0.22, 0.12, 0.16, 0.11, 0.06, 0.09], [0.53, 0, 0.32, 0.33, 0.36, 0.21, 0.42, 0.45, 0.28, 0.42, 0.39, 0.34, 0.42, 0.52, 0.29, 0.43, 0.5, 0.4, 0.31, 0.44, 0.27, 0.27, 0.2, 0.14, 0.16, 0.1, 0.06, 0.07], [0.65, 0, 0.55, 0.63, 0.59, 0.49, 0.4, 0.54, 0.57, 0.59, 0.59, 0.43, 0.62, 0.56, 0.36, 0.35, 0.46, 0.35, 0.33, 0.46, 0.3, 0.31, 0.29, 0.29, 0.28, 0.14, 0.07, 0.09], [0.66, 0, 0.76, 0.75, 0.7, 0.75, 0.77, 0.73, 0.66, 0.63, 0.72, 0.53, 0.6, 0.62, 0.47, 0.38, 0.5, 0.38, 0.3, 0.33, 0.38, 0.32, 0.33, 0.26, 0.27, 0.15, 0.07, 0.11], [0.55, 0, 0.62, 0.73, 0.71, 0.75, 0.66, 0.53, 0.59, 0.64, 0.66, 0.49, 0.62, 0.61, 0.4, 0.44, 0.53, 0.33, 0.31, 0.34, 0.31, 0.36, 0.31, 0.22, 0.2, 0.16, 0.08, 0.11], [0.59, 0, 0.67, 0.74, 0.73, 0.74, 0.6, 0.58, 0.73, 0.7, 0.61, 0.52, 0.63, 0.49, 0.43, 0.42, 0.46, 0.26, 0.33, 0.31, 0.35, 0.31, 0.27, 0.19, 0.19, 0.12, 0.08, 0.08], [0.56, 0, 0.57, 0.6, 0.62, 0.67, 0.59, 0.62, 0.5, 0.48, 0.4, 0.5, 0.56, 0.46, 0.44, 0.37, 0.47, 0.34, 0.29, 0.29, 0.29, 0.24, 0.26, 0.18, 0.17, 0.09, 0.06, 0.06], [0.58, 0, 0.56, 0.61, 0.32, 0.55, 0.57, 0.59, 0.61, 0.5, 0.41, 0.55, 0.47, 0.49, 0.51, 0.3, 0.4, 0.32, 0.27, 0.28, 0.26, 0.23, 0.22, 0.16, 0.16, 0.1, 0.08, 0.06], [0.56, 0, 0.45, 0.55, 0.51, 0.58, 0.54, 0.5, 0.52, 0.47, 0.42, 0.49, 0.39, 0.42, 0.49, 0.4, 0.39, 0.31, 0.28, 0.27, 0.24, 0.19, 0.14, 0.12, 0.12, 0.09, 0.09, 0.05], [0.54, 0, 0.57, 0.65, 0.72, 0.69, 0.59, 0.58, 0.63, 0.46, 0.5, 0.47, 0.42, 0.41, 0.39, 0.32, 0.41, 0.29, 0.34, 0.3, 0.25, 0.16, 0.14, 0.14, 0.1, 0.06, 0.12, 0.04], [0.43, 0, 0.44, 0.49, 0.57, 0.68, 0.59, 0.34, 0.47, 0.45, 0.53, 0.54, 0.46, 0.35, 0.41, 0.36, 0.32, 0.23, 0.25, 0.27, 0.18, 0.17, 0.16, 0.13, 0.11, 0.06, 0.13, 0.04], [0.5, 0, 0.46, 0.54, 0.65, 0.62, 0.5, 0.38, 0.44, 0.45, 0.52, 0.41, 0.53, 0.37, 0.39, 0.53, 0.39, 0.23, 0.34, 0.31, 0.17, 0.18, 0.19, 0.17, 0.14, 0.1, 0.11, 0.08], [0.5, 0, 0.49, 0.53, 0.42, 0.55, 0.49, 0.41, 0.39, 0.35, 0.49, 0.41, 0.51, 0.31, 0.3, 0.43, 0.3, 0.25, 0.35, 0.24, 0.19, 0.24, 0.2, 0.17, 0.1, 0.08, 0.11, 0.08], [0.57, 0, 0.52, 0.57, 0.56, 0.4, 0.55, 0.28, 0.53, 0.5, 0.38, 0.37, 0.52, 0.25, 0.2, 0.36, 0.31, 0.24, 0.34, 0.19, 0.23, 0.21, 0.14, 0.18, 0.08, 0.06, 0.1, 0.06], [0.64, 0, 0.56, 0.41, 0.51, 0.5, 0.42, 0.37, 0.49, 0.39, 0.3, 0.38, 0.53, 0.27, 0.25, 0.33, 0.22, 0.22, 0.3, 0.18, 0.26, 0.2, 0.12, 0.14, 0.06, 0.05, 0.08, 0.06], [0.52, 0, 0.35, 0.45, 0.36, 0.46, 0.45, 0.36, 0.4, 0.34, 0.34, 0.34, 0.5, 0.19, 0.3, 0.34, 0.17, 0.2, 0.26, 0.18, 0.26, 0.14, 0.13, 0.11, 0.05, 0.06, 0.07, 0.05], [0.29, 0, 0.45, 0.49, 0.31, 0.32, 0.25, 0.31, 0.45, 0.43, 0.34, 0.36, 0.54, 0.26, 0.24, 0.37, 0.19, 0.17, 0.3, 0.14, 0.22, 0.17, 0.14, 0.1, 0.05, 0.05, 0.06, 0.04], [0.43, 0, 0.35, 0.42, 0.49, 0.44, 0.35, 0.39, 0.41, 0.41, 0.32, 0.3, 0.53, 0.2, 0.15, 0.3, 0.15, 0.2, 0.32, 0.16, 0.2, 0.19, 0.09, 0.1, 0.05, 0.05, 0.06, 0.04], [0.43, 0, 0.38, 0.4, 0.27, 0.41, 0.41, 0.37, 0.32, 0.42, 0.36, 0.32, 0.5, 0.31, 0.24, 0.23, 0.19, 0.21, 0.28, 0.18, 0.2, 0.15, 0.12, 0.08, 0.08, 0.06, 0.05, 0.05], [0.53, 0, 0.5, 0.43, 0.3, 0.35, 0.37, 0.38, 0.39, 0.36, 0.42, 0.29, 0.48, 0.39, 0.21, 0.27, 0.23, 0.22, 0.28, 0.22, 0.17, 0.16, 0.12, 0.09, 0.06, 0.05, 0.04, 0.06], [0.4, 0, 0.22, 0.38, 0.38, 0.31, 0.32, 0.32, 0.38, 0.41, 0.43, 0.27, 0.46, 0.36, 0.2, 0.31, 0.23, 0.2, 0.29, 0.14, 0.2, 0.17, 0.1, 0.07, 0.05, 0.04, 0.04, 0.05], [0.38, 0, 0.28, 0.37, 0.29, 0.16, 0.35, 0.26, 0.24, 0.39, 0.46, 0.29, 0.38, 0.33, 0.2, 0.29, 0.26, 0.16, 0.28, 0.13, 0.16, 0.14, 0.06, 0.07, 0.04, 0.03, 0.03, 0.04], [0.36, 0, 0.25, 0.36, 0.23, 0.19, 0.21, 0.18, 0.24, 0.31, 0.41, 0.27, 0.34, 0.3, 0.15, 0.3, 0.22, 0.15, 0.19, 0.13, 0.19, 0.13, 0.06, 0.07, 0.03, 0.03, 0.03, 0.03], [0.39, 0, 0.33, 0.36, 0.33, 0.27, 0.17, 0.11, 0.21, 0.32, 0.37, 0.24, 0.32, 0.29, 0.1, 0.33, 0.22, 0.17, 0.2, 0.09, 0.18, 0.07, 0.06, 0.06, 0.02, 0.02, 0.02, 0.02], [0.29, 0, 0.27, 0.33, 0.3, 0.21, 0.17, 0.12, 0.21, 0.32, 0.31, 0.21, 0.38, 0.28, 0.11, 0.3, 0.18, 0.14, 0.19, 0.11, 0.12, 0.09, 0.06, 0.04, 0.03, 0.02, 0.02, 0.02], [0.2, 0, 0.16, 0.25, 0.22, 0.14, 0.17, 0.16, 0.16, 0.24, 0.25, 0.16, 0.37, 0.27, 0.12, 0.23, 0.15, 0.1, 0.16, 0.09, 0.11, 0.08, 0.04, 0.03, 0.02, 0.02, 0.01, 0.02], [0.26, 0, 0.22, 0.22, 0.17, 0.13, 0.24, 0.21, 0.19, 0.24, 0.22, 0.18, 0.39, 0.25, 0.19, 0.19, 0.13, 0.08, 0.12, 0.09, 0.07, 0.06, 0.04, 0.03, 0.02, 0.02, 0.01, 0.02], [0.23, 0, 0.1, 0.15, 0.18, 0.17, 0.1, 0.08, 0.13, 0.2, 0.19, 0.12, 0.29, 0.17, 0.16, 0.18, 0.12, 0.08, 0.09, 0.06, 0.05, 0.04, 0.03, 0.02, 0.01, 0.01, 0.01, 0.01], [0.22, 0, 0.12, 0.16, 0.18, 0.18, 0.09, 0.11, 0.06, 0.13, 0.16, 0.14, 0.22, 0.09, 0.1, 0.13, 0.1, 0.08, 0.08, 0.05, 0.04, 0.04, 0.03, 0.02, 0.01, 0.01, 0.01, 0.01], [0.21, 0, 0.07, 0.1, 0.06, 0.07, 0.04, 0.06, 0.08, 0.14, 0.12, 0.14, 0.15, 0.05, 0.08, 0.09, 0.05, 0.04, 0.04, 0.04, 0.03, 0.02, 0.01, 0.01, 0.01, 0, 0, 0.01], [0.18, 0, 0.13, 0.1, 0.08, 0.06, 0.04, 0.04, 0.09, 0.09, 0.08, 0.1, 0.1, 0.04, 0.05, 0.09, 0.03, 0.03, 0.03, 0.02, 0.02, 0.01, 0.01, 0.01, 0, 0, 0, 0], [0.09, 0, 0.02, 0.02, 0.03, 0, 0.04, 0.04, 0.02, 0.06, 0.06, 0.05, 0.06, 0.02, 0.03, 0.05, 0.02, 0.02, 0.02, 0.01, 0.01, 0.01, 0, 0, 0, 0, 0, 0]], level: [0.378, 0.328, 0.288, 0.195, 0.139, 0.103, 0.063, 0.056, 0.04, 0.033, 0.03, 0.022, 0.021, 0.024, 0.025, 0.022, 0.089, 0.194, 0.238, 0.263, 0.25, 0.198, 0.139, 0.148, 0.139, 0.111, 0.098, 0.084, 0.067, 0.063, 0.27, 0.747, 0.846, 0.749, 0.528, 0.49, 0.394, 0.374, 0.251, 0.138, 0.108, 0.094, 0.086, 0.079, 0.075, 0.056, 0.111, 0.21, 0.23, 0.251, 0.287, 0.27, 0.237, 0.189, 0.145, 0.116, 0.092, 0.075, 0.052, 0.039, 0.135, 0.329, 0.335, 0.293, 0.276, 0.279, 0.261, 0.229, 0.206, 0.156, 0.118, 0.091, 0.064, 0.056, 0.047, 0.041, 0.095, 0.19, 0.241, 0.238, 0.276, 0.295, 0.277, 0.263, 0.214, 0.148, 0.092, 0.066, 0.059, 0.049, 0.041, 0.1, 0.143, 0.172, 0.227, 0.272, 0.298, 0.291, 0.271, 0.249, 0.208, 0.163, 0.108, 0.069, 0.054, 0.277, 0.744, 0.846, 0.738, 0.505, 0.435, 0.324, 0.32, 0.204, 0.171, 0.162, 0.125, 0.08, 0.047, 0.029, 0.109, 0.306, 0.31, 0.265, 0.24, 0.28, 0.3, 0.285, 0.268, 0.22, 0.152, 0.095, 0.068, 0.062, 0.049, 0.042, 0.038, 0.028, 0.023, 0.027, 0.025, 0.021, 0.018, 0.014, 0.015, 0.013, 0.012, 0.011, 8e-3, 8e-3, 0.277, 0.77, 0.886, 0.777, 0.56, 0.529, 0.449, 0.437, 0.328, 0.271, 0.25, 0.252, 0.204, 0.191, 0.215, 0.188, 0.248, 0.34, 0.331, 0.309, 0.312, 0.282, 0.252, 0.214, 0.222, 0.222, 0.252, 0.284, 0.283, 0.273, 0.253, 0.397, 0.365, 0.316, 0.286, 0.285, 0.261, 0.235, 0.223, 0.215, 0.244, 0.25, 0.247, 0.29, 0.291, 0.277, 0.273, 0.229, 0.208, 0.231, 0.277, 0.305, 0.29, 0.278, 0.258, 0.296, 0.266, 0.312, 0.25, 0.183, 0.161, 0.2, 0.221, 0.202, 0.257, 0.269, 0.306, 0.291, 0.278, 0.253, 0.296, 0.255, 0.267, 0.299, 0.286, 0.382, 0.788, 0.858, 0.754, 0.55, 0.515, 0.437, 0.431, 0.32, 0.255, 0.294, 0.268, 0.311, 0.247, 0.182, 0.194, 0.356, 0.287, 0.226, 0.259, 0.268, 0.304, 0.289, 0.275, 0.251, 0.292, 0.252, 0.264, 0.297, 0.283, 0.279, 0.269, 0.229, 0.212, 0.234, 0.275, 0.303, 0.289, 0.275, 0.253, 0.292, 0.266, 0.31, 0.246, 0.181, 0.317, 0.767, 0.861, 0.755, 0.537, 0.491, 0.394, 0.373, 0.251, 0.205, 0.239, 0.261, 0.291, 0.262, 0.187, 0.167, 0.195, 0.213, 0.202, 0.25, 0.267, 0.297, 0.282, 0.273, 0.246, 0.286, 0.245, 0.258, 0.291, 0.279, 0.382, 0.795, 0.864, 0.743, 0.538, 0.494, 0.403, 0.379, 0.264, 0.217, 0.246, 0.265, 0.291, 0.262, 0.189, 0.171, 0.195, 0.212, 0.199, 0.252, 0.267, 0.297, 0.283, 0.273, 0.247, 0.29, 0.251, 0.262, 0.293, 0.28, 0.297, 0.34, 0.312, 0.292, 0.282, 0.286, 0.266, 0.23, 0.205, 0.202, 0.253, 0.247, 0.277, 0.283, 0.26, 0.348, 0.77, 0.862, 0.75, 0.544, 0.504, 0.408, 0.389, 0.247, 0.223, 0.225, 0.254, 0.283, 0.278, 0.266, 0.245, 0.386, 0.349, 0.283, 0.245, 0.195, 0.187, 0.2, 0.165, 0.226, 0.261, 0.27, 0.291, 0.283, 0.255, 0.213, 0.182, 0.207, 0.234, 0.214, 0.18, 0.176, 0.183, 0.139, 0.209, 0.253, 0.266, 0.29, 0.284, 0.256, 0.472, 1, 1, 0.944, 0.772, 0.684, 0.608, 0.704, 0.632, 0.606, 0.482, 0.654, 0.632, 0.547, 0.592, 0.68, 0.797, 0.682, 0.674, 0.547, 0.538, 0.598, 0.481, 0.466, 0.575, 0.576, 0.539, 0.542, 0.495, 0.536, 0.543, 1, 0.948, 0.787, 0.58, 0.551, 0.567, 0.616, 0.558, 0.628, 0.46, 0.659, 0.638, 0.47, 0.505, 0.536, 0.591, 0.657, 0.583, 0.519, 0.491, 0.498, 0.425, 0.43, 0.458, 0.461, 0.47, 0.449, 0.458, 0.433, 0.658, 1, 0.943, 1, 0.621, 0.6, 0.51, 0.603, 0.558, 0.72, 0.59, 0.658, 0.683, 0.428, 0.45, 0.458, 0.533, 0.632, 0.562, 0.583, 0.577, 0.624, 0.561, 0.492, 0.545, 0.435, 0.38, 0.323, 0.394, 0.407, 0.666, 1, 0.945, 1, 0.685, 0.574, 0.466, 0.758, 0.607, 0.609, 0.513, 0.632, 0.614, 0.422, 0.446, 0.477, 0.447, 0.55, 0.544, 0.527, 0.473, 0.523, 0.487, 0.431, 0.446, 0.374, 0.36, 0.325, 0.301, 0.332, 0.498, 1, 1, 0.882, 0.572, 0.702, 0.549, 0.595, 0.599, 0.632, 0.573, 0.595, 0.612, 0.46, 0.418, 0.598, 0.66, 0.699, 0.726, 0.626, 0.536, 0.542, 0.49, 0.504, 0.541, 0.506, 0.463, 0.46, 0.427, 0.421, 0.438, 0.982, 0.958, 0.723, 0.52, 0.67, 0.583, 0.565, 0.521, 0.542, 0.496, 0.525, 0.582, 0.431, 0.366, 0.425, 0.478, 0.636, 0.715, 0.595, 0.486, 0.551, 0.549, 0.555, 0.553, 0.517, 0.485, 0.475, 0.466, 0.47, 0.698, 1, 0.753, 0.918, 0.666, 0.513, 0.47, 0.585, 0.431, 0.55, 0.409, 0.557, 0.627, 0.441, 0.382, 0.345, 0.481, 0.598, 0.5, 0.523, 0.459, 0.447, 0.412, 0.396, 0.414, 0.359, 0.347, 0.363, 0.389, 0.349, 0.602, 1, 0.754, 0.916, 0.69, 0.552, 0.515, 0.73, 0.576, 0.501, 0.462, 0.541, 0.583, 0.399, 0.35, 0.351, 0.487, 0.583, 0.439, 0.462, 0.413, 0.393, 0.336, 0.309, 0.32, 0.291, 0.318, 0.303, 0.347, 0.308, 0.443, 0.909, 0.924, 0.78, 0.633, 0.545, 0.455, 0.501, 0.428, 0.505, 0.364, 0.516, 0.552, 0.385, 0.406, 0.494, 0.594, 0.536, 0.513, 0.4, 0.329, 0.373, 0.297, 0.303, 0.378, 0.385, 0.358, 0.327, 0.339, 0.336, 0.375, 0.88, 0.862, 0.729, 0.5, 0.452, 0.414, 0.475, 0.432, 0.524, 0.379, 0.529, 0.547, 0.377, 0.363, 0.358, 0.44, 0.541, 0.492, 0.39, 0.35, 0.382, 0.346, 0.32, 0.329, 0.327, 0.313, 0.321, 0.318, 0.284, 0.56, 0.962, 0.816, 0.874, 0.571, 0.544, 0.44, 0.523, 0.464, 0.588, 0.458, 0.573, 0.618, 0.368, 0.366, 0.346, 0.421, 0.537, 0.493, 0.513, 0.477, 0.521, 0.462, 0.425, 0.456, 0.325, 0.275, 0.253, 0.325, 0.316, 0.581, 1, 0.859, 0.919, 0.62, 0.528, 0.441, 0.703, 0.553, 0.541, 0.446, 0.57, 0.564, 0.372, 0.406, 0.43, 0.436, 0.517, 0.486, 0.473, 0.422, 0.453, 0.426, 0.387, 0.427, 0.339, 0.306, 0.266, 0.261, 0.277, 0.438, 1, 1, 0.888, 0.594, 0.629, 0.624, 0.669, 0.596, 0.493, 0.444, 0.497, 0.56, 0.438, 0.403, 0.482, 0.491, 0.634, 0.587, 0.507, 0.489, 0.509, 0.482, 0.747, 0.691, 0.711, 0.614, 0.454, 0.417, 0.445, 0.462, 0.766, 0.827, 0.639, 0.44, 0.629, 0.54, 0.538, 0.479, 0.475, 0.442, 0.489, 0.558, 0.405, 0.347, 0.359, 0.512, 0.665, 0.601, 0.554, 0.53, 0.566, 0.538, 0.532, 0.514, 0.506, 0.456, 0.427, 0.418, 0.412, 0.396, 0.759, 0.68, 0.753, 0.599, 0.526, 0.513, 0.578, 0.388, 0.458, 0.466, 0.516, 0.535, 0.413, 0.387, 0.34, 0.493, 0.673, 0.616, 0.68, 0.642, 0.631, 0.582, 0.516, 0.448, 0.377, 0.402, 0.347, 0.385, 0.447, 0.539, 0.923, 0.753, 0.831, 0.587, 0.541, 0.52, 0.571, 0.413, 0.513, 0.424, 0.525, 0.611, 0.441, 0.396, 0.337, 0.427, 0.634, 0.558, 0.547, 0.504, 0.524, 0.481, 0.471, 0.541, 0.497, 0.474, 0.39, 0.428, 0.337, 0.428, 0.932, 0.905, 0.852, 0.705, 0.646, 0.489, 0.55, 0.536, 0.527, 0.413, 0.544, 0.561, 0.415, 0.463, 0.519, 0.599, 0.54, 0.529, 0.413, 0.374, 0.439, 0.356, 0.352, 0.429, 0.42, 0.397, 0.394, 0.405, 0.402, 0.433, 0.855, 0.831, 0.695, 0.501, 0.486, 0.466, 0.517, 0.474, 0.545, 0.381, 0.552, 0.566, 0.402, 0.412, 0.45, 0.475, 0.546, 0.49, 0.444, 0.409, 0.411, 0.358, 0.359, 0.372, 0.376, 0.386, 0.368, 0.377, 0.347, 0.555, 0.918, 0.806, 0.881, 0.558, 0.534, 0.459, 0.544, 0.477, 0.608, 0.49, 0.568, 0.591, 0.374, 0.391, 0.382, 0.452, 0.564, 0.498, 0.507, 0.495, 0.53, 0.47, 0.409, 0.467, 0.383, 0.34, 0.292, 0.359, 0.365, 0.591, 1, 0.846, 0.908, 0.613, 0.519, 0.42, 0.685, 0.548, 0.549, 0.464, 0.568, 0.556, 0.385, 0.408, 0.432, 0.399, 0.497, 0.493, 0.475, 0.428, 0.475, 0.444, 0.396, 0.402, 0.331, 0.313, 0.296, 0.268, 0.279, 0.434, 0.934, 0.962, 0.791, 0.521, 0.636, 0.485, 0.529, 0.519, 0.567, 0.496, 0.55, 0.576, 0.426, 0.37, 0.553, 0.608, 0.612, 0.644, 0.559, 0.482, 0.495, 0.459, 0.457, 0.511, 0.469, 0.442, 0.439, 0.408, 0.389, 0.418, 0.908, 0.897, 0.684, 0.495, 0.63, 0.534, 0.523, 0.483, 0.511, 0.471, 0.491, 0.554, 0.407, 0.348, 0.396, 0.462, 0.614, 0.666, 0.552, 0.455, 0.51, 0.519, 0.546, 0.508, 0.501, 0.475, 0.457, 0.457, 0.447, 0.662, 1, 0.731, 0.897, 0.672, 0.507, 0.45, 0.539, 0.403, 0.467, 0.38, 0.531, 0.609, 0.437, 0.385, 0.348, 0.461, 0.574, 0.46, 0.485, 0.432, 0.417, 0.382, 0.366, 0.394, 0.346, 0.348, 0.348, 0.363, 0.322, 0.573, 0.965, 0.714, 0.888, 0.659, 0.528, 0.5, 0.724, 0.561, 0.486, 0.44, 0.52, 0.57, 0.396, 0.347, 0.344, 0.491, 0.581, 0.433, 0.454, 0.406, 0.391, 0.341, 0.322, 0.346, 0.31, 0.325, 0.299, 0.342, 0.304, 0.429, 0.877, 0.884, 0.738, 0.596, 0.509, 0.426, 0.463, 0.393, 0.46, 0.329, 0.461, 0.49, 0.336, 0.352, 0.423, 0.504, 0.452, 0.427, 0.331, 0.27, 0.302, 0.238, 0.24, 0.297, 0.299, 0.275, 0.249, 0.255, 0.25, 0.275, 0.641, 0.625, 0.521, 0.353, 0.316, 0.286, 0.323, 0.291, 0.349, 0.248, 0.341, 0.352, 0.239, 0.226, 0.22, 0.267, 0.325, 0.29, 0.228, 0.203, 0.218, 0.193, 0.176, 0.179, 0.175, 0.165, 0.166, 0.162, 0.142, 0.275, 0.467, 0.389, 0.412, 0.263, 0.247, 0.197, 0.231, 0.199, 0.247, 0.189, 0.231, 0.246, 0.143, 0.139, 0.129, 0.152, 0.191, 0.171, 0.174, 0.158, 0.169, 0.146, 0.13, 0.136, 0.094, 0.078, 0.069, 0.086, 0.081, 0.142, 0.255, 0.2, 0.206, 0.133, 0.11, 0.088, 0.133, 0.101, 0.094, 0.074, 0.09, 0.085, 0.052, 0.054, 0.054, 0.05, 0.056, 0.048, 0.043, 0.035, 0.034, 0.029, 0.022, 0.022, 0.014, 0.011, 7e-3, 5e-3, 2e-3] };

  // src/site.js
  var $ = (s) => document.querySelector(s);
  var $$ = (s) => [...document.querySelectorAll(s)];
  var startSite = (api) => {
    const { render, state, view } = api;
    const audio = $("#bgm");
    const track = $("#track");
    const nav = $("#nav");
    const navLinks = $$("#nav a");
    const bandTop = $("#band-top");
    const bandBot = $("#band-bot");
    const hitSound = $("#hit-sound");
    const hitReplay = $("#hit-replay");
    const hint = $("#hint");
    const sections = $$("[data-sec]");
    let raf = 0;
    let playing = false;
    let ended = false;
    let clock0 = 0;
    let audioReady = false;
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const clockNow = () => (performance.now() - clock0) / 1e3;
    const tick = () => {
      raf = 0;
      if (playing) {
        const T = clockNow();
        if (T >= DUR) {
          finish();
          return;
        }
        state.T = T;
        if (audio && !audio.paused && Math.abs(audio.currentTime - T) > 0.12) {
          try {
            audio.currentTime = T;
          } catch (e) {
          }
        }
      }
      state.vel *= 0.86;
      if (state.vel < 4e-3) state.vel = 0;
      placeHits(render());
      if (playing || state.vel > 0 || state.blocked) kick();
    };
    const prepareAudio = () => {
      if (!audio) return Promise.resolve();
      const inlineUrl = () => {
        const b64 = window.__QIAO_AUDIO_DATA__;
        if (!b64) return "";
        try {
          const bin = atob(b64);
          const u8 = new Uint8Array(bin.length);
          for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
          return URL.createObjectURL(new Blob([u8], { type: "audio/mpeg" }));
        } catch (e) {
          return "";
        }
      };
      const direct = () => {
        audio.src = "audio/qiao_20.5s.mp3";
      };
      const inl = inlineUrl();
      const p = inl ? Promise.resolve().then(() => {
        audio.src = inl;
      }) : /^https?:$/.test(location.protocol) ? fetch("audio/qiao_20.5s.mp3").then((r) => {
        if (!r.ok) throw new Error("http " + r.status);
        return r.blob();
      }).then((b) => {
        audio.src = URL.createObjectURL(b);
      }).catch(direct) : Promise.resolve().then(direct);
      return p.then(() => {
        try {
          audio.load();
        } catch (e) {
        }
      }).then(() => new Promise((res) => {
        if (audio.readyState >= 1) {
          res();
          return;
        }
        const done = () => {
          audio.removeEventListener("loadedmetadata", done);
          audio.removeEventListener("error", done);
          res();
        };
        audio.addEventListener("loadedmetadata", done, { once: true });
        audio.addEventListener("error", done, { once: true });
        setTimeout(done, 5e3);
      })).then(() => {
        audioReady = true;
      });
    };
    const seekAudio = (t) => {
      if (!audio) return;
      const want = clamp(t, 0, DUR - 0.05);
      const go = () => {
        try {
          audio.currentTime = want;
        } catch (e) {
        }
      };
      if (audio.readyState >= 1) go();
      else audio.addEventListener("loadedmetadata", go, { once: true });
    };
    const syncAudio = () => {
      if (!audio || !audioReady) {
        kick();
        return;
      }
      if (!state.sound || !playing) {
        if (!audio.paused) {
          try {
            audio.pause();
          } catch (e) {
          }
        }
        kick();
        return;
      }
      if (audio.paused) {
        seekAudio(state.T);
        const p = audio.play();
        if (p && p.catch) p.catch(() => {
          if (!gestured) onBlocked();
        });
      }
      kick();
    };
    let gestured = false;
    let unlockArmed = false;
    let userMuted = false;
    const armUnlock = () => {
      if (unlockArmed) return;
      unlockArmed = true;
      const types = ["pointerdown", "pointerup", "touchend", "keydown", "click"];
      const unlock = (e) => {
        if (e.target === hitSound) return;
        if (e.type === "keydown" && /^[mr]$/i.test(e.key || "")) return;
        types.forEach((t) => window.removeEventListener(t, unlock, true));
        gestured = true;
        state.blocked = false;
        if (!userMuted) state.sound = true;
        syncAudio();
      };
      types.forEach((t) => window.addEventListener(t, unlock, true));
    };
    const onBlocked = () => {
      if (gestured || state.blocked) return;
      state.blocked = true;
      state.sound = false;
      armUnlock();
      kick();
    };
    const startPlay = () => {
      playing = true;
      ended = false;
      state.T = 0;
      state.replay = false;
      clock0 = performance.now();
      if (audio && audioReady && state.sound) {
        try {
          audio.currentTime = 0;
        } catch (e) {
        }
      }
      syncAudio();
      kick();
    };
    const finish = () => {
      if (ended) return;
      playing = false;
      ended = true;
      state.T = DUR;
      state.replay = true;
      state.vel = 0;
      if (audio) {
        try {
          audio.pause();
        } catch (e) {
        }
      }
      syncUI();
      kick();
    };
    const replay = () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      lastY = 0;
      state.sp = 0;
      state.page = 0;
      state.scrollPx = 0;
      gestured = true;
      state.blocked = false;
      if (!userMuted) state.sound = true;
      onScroll();
      startPlay();
    };
    const toggleSound = () => {
      state.sound = !state.sound;
      userMuted = !state.sound;
      if (state.sound) {
        state.blocked = false;
        gestured = true;
      }
      syncAudio();
    };
    let lastY = window.scrollY || 0;
    const syncUI = () => {
      const sp = state.sp;
      const o = seg(sp, 0.42, 0.7);
      bandTop.style.opacity = o;
      bandBot.style.opacity = o;
      const navO = seg(sp, 0.5, 0.92);
      nav.style.opacity = navO;
      nav.style.pointerEvents = navO > 0.6 ? "auto" : "none";
      hint.style.opacity = ended ? 1 - seg(sp, 0, 0.1) : 0;
    };
    const onScroll = () => {
      const y = window.scrollY || window.pageYOffset;
      const vh = window.innerHeight;
      const range = Math.max(1, track.offsetHeight - vh);
      const sp = clamp(y / range);
      const docH = document.documentElement.scrollHeight - vh;
      state.page = docH > 0 ? clamp(y / docH) : 0;
      state.scrollPx = y;
      const dy = y - lastY;
      lastY = y;
      state.vel = clamp(state.vel * 0.55 + Math.abs(dy) / 55 * 0.45, 0, 1);
      if (y > 6 && !ended) finish();
      state.sp = sp;
      syncUI();
      const mid = y + vh * 0.45;
      let cur = 0, name = "INDEX";
      sections.forEach((el, i) => {
        const top = el.getBoundingClientRect().top + y;
        if (mid >= top) {
          cur = i + 1;
          name = el.dataset.sec;
        }
      });
      state.section = cur;
      state.sectionName = name;
      navLinks.forEach((a, i) => a.classList.toggle("on", i + 1 === cur));
      kick();
    };
    const layout = () => {
      const k = view.hs;
      const d = view.dpr;
      document.documentElement.style.setProperty("--band", `${Math.round(128 * k)}px`);
      document.documentElement.style.setProperty("--k", String(k));
      nav.style.left = `${view.navPx.right / d + 44 * k}px`;
      nav.style.top = `${view.navPx.cy / d}px`;
      nav.style.fontSize = `${15 * k}px`;
      nav.style.gap = `${34 * k}px`;
      hint.style.fontSize = `${13 * k}px`;
      hint.style.bottom = `${Math.round(96 * k)}px`;
    };
    const placeHits = (rects) => {
      const d = view.dpr;
      const put = (el, r) => {
        if (!r) {
          el.style.display = "none";
          return;
        }
        el.style.display = "block";
        el.style.left = `${r.x / d}px`;
        el.style.top = `${r.y / d}px`;
        el.style.width = `${r.w / d}px`;
        el.style.height = `${r.h / d}px`;
      };
      put(hitSound, rects.sound);
      put(hitReplay, rects.replay);
    };
    const reveals = $$("[data-reveal]");
    const decodeJobs = [];
    const io = new IntersectionObserver((ents) => {
      ents.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target;
        io.unobserve(el);
        const d = parseInt(el.dataset.d || "0", 10);
        setTimeout(() => {
          el.classList.add("in");
          if (el.dataset.reveal === "decode") {
            const text = el.dataset.text || el.textContent;
            const t0 = performance.now();
            decodeJobs.push({ el, text, t0, dur: 620 });
            kickGfx();
          }
        }, d);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach((el) => io.observe(el));
    const gfx = $$("canvas[data-gfx]").map((cv) => ({
      cv,
      kind: cv.dataset.gfx,
      visible: false,
      t0: 0,
      prog: 0
    }));
    const gio = new IntersectionObserver((ents) => {
      ents.forEach((e) => {
        const g = gfx.find((x) => x.cv === e.target);
        if (!g) return;
        g.visible = e.isIntersecting;
        if (g.visible && !g.t0) g.t0 = performance.now();
      });
      kickGfx();
    }, { threshold: 0.05 });
    gfx.forEach((g) => gio.observe(g.cv));
    let graf = 0;
    const kickGfx = () => {
      if (!graf) graf = requestAnimationFrame(gfxTick);
    };
    const D = 400;
    const drawGfx = (g, now) => {
      const cv = g.cv;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = Math.max(2, Math.round(cv.clientWidth * dpr));
      const ch = Math.max(2, Math.round(cv.clientHeight * dpr));
      if (cv.width !== cw || cv.height !== ch) {
        cv.width = cw;
        cv.height = ch;
      }
      const ctx = cv.getContext("2d");
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, cw, ch);
      const s = Math.min(cw, ch) / D;
      ctx.setTransform(s, 0, 0, s, (cw - D * s) / 2, (ch - D * s) / 2);
      const cx = D / 2, cy = D / 2;
      const t = (now - g.t0) / 1e3;
      const prog = clamp(t / 0.9);
      const ink = PAL.ink, acc = PAL.accent;
      if (g.kind === "orbit") {
        drawOrbit(ctx, {
          cx,
          cy,
          R: 140,
          T: t,
          color: ink,
          accent: acc,
          prog,
          alpha: 0.9,
          rot: t * 0.5,
          speed: 0.6,
          lwScale: 0.7,
          rings: [1, 0.82, 0.64, 0.46],
          ticks: 72
        });
      } else if (g.kind === "grid") {
        drawGrid(ctx, { x: 50, y: 50, w: 300, h: 300, step: 50, color: ink, alpha: 0.24, prog });
        const wob = Math.sin(t * 1.3) * 34;
        drawBezier(ctx, {
          p0: [78, 300],
          p1: [78 + wob, 96],
          p2: [322 - wob, 304],
          p3: [322, 100],
          color: ink,
          accent: acc,
          bg: PAL.bgEnd,
          prog,
          lw: 3
        });
      } else {
        drawField(ctx, {
          cx,
          cy: cy + 12,
          T: t,
          cols: 26,
          rows: 26,
          w: 480,
          h: 480,
          color: ink,
          accent: acc,
          amp: 0.8,
          prog,
          alpha: 1,
          tilt: 0.66,
          dot: 0.85,
          links: true
        });
      }
    };
    const gfxTick = () => {
      graf = 0;
      const now = performance.now();
      for (let i = decodeJobs.length - 1; i >= 0; i--) {
        const j = decodeJobs[i];
        const p = clamp((now - j.t0) / j.dur);
        j.el.textContent = scramble(j.text, p, j.text.length, now / 1e3);
        if (p >= 1) {
          j.el.textContent = j.text;
          decodeJobs.splice(i, 1);
        }
      }
      let alive = decodeJobs.length > 0;
      gfx.forEach((g) => {
        if (g.visible) {
          drawGfx(g, now);
          alive = true;
        }
      });
      if (alive) kickGfx();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    api.onResize(() => {
      layout();
      onScroll();
      kick();
    });
    hitSound.addEventListener("click", toggleSound);
    hitReplay.addEventListener("click", replay);
    navLinks.forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      const el = document.querySelector(a.getAttribute("href"));
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }));
    window.addEventListener("keydown", (e) => {
      if (e.key === "r" || e.key === "R") replay();
      if (e.key === "m" || e.key === "M") toggleSound();
    });
    layout();
    onScroll();
    startPlay();
    prepareAudio().then(syncAudio);
  };

  // src/main.js
  var boot2 = async () => {
    const faces = [
      new FontFace("Space Grotesk", space_grotesk_latin_400_normal_default, { weight: "400" }),
      new FontFace("Space Grotesk", space_grotesk_latin_500_normal_default, { weight: "500" }),
      new FontFace("Space Grotesk", space_grotesk_latin_700_normal_default, { weight: "700" }),
      new FontFace("Space Mono", space_mono_latin_400_normal_default, { weight: "400" }),
      new FontFace("Space Mono", space_mono_latin_700_normal_default, { weight: "700" })
    ];
    await Promise.all(faces.map((f) => f.load()));
    faces.forEach((f) => document.fonts.add(f));
    const out = document.getElementById("out");
    const hudC = document.getElementById("hud");
    const octx = out.getContext("2d");
    const hctx = hudC.getContext("2d");
    const content = document.createElement("canvas");
    const cctx = content.getContext("2d");
    const bloom = document.createElement("canvas");
    const bctx = bloom.getContext("2d");
    const glc = document.createElement("canvas");
    const gl = glc.getContext("webgl", { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
    if (!gl) throw new Error("WebGL \u4E0D\u53EF\u7528");
    const compile = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const prog = gl.createProgram();
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, POST_VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, POST_FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const U = {};
    ["uTex", "uRes", "uTime", "uCA", "uZoom", "uFlash", "uFlashCol", "uGrain", "uVig", "uSlice", "uSquash", "uInvert"].forEach((n) => {
      U[n] = gl.getUniformLocation(prog, n);
    });
    const view = { cw: W, ch: H, S: 1, ox: 0, oy: 0, hs: 1, dpr: 1, vw: W, vh: H, nav: null, navPx: null };
    const state = {
      T: 0,
      sp: 0,
      page: 0,
      vel: 0,
      scrollPx: 0,
      section: 0,
      sectionName: "INDEX",
      sound: true,
      replay: false,
      blocked: false
    };
    let contentDirty = true;
    const resize = () => {
      const R2 = !!window.__RENDER;
      const vw = R2 ? W : Math.max(320, window.innerWidth);
      const vh = R2 ? H : Math.max(240, window.innerHeight);
      const dpr = R2 ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      let cw = Math.round(vw * dpr), ch = Math.round(vh * dpr);
      const MAXPX = 2560 * 1440;
      if (cw * ch > MAXPX) {
        const f = Math.sqrt(MAXPX / (cw * ch));
        cw = Math.round(cw * f);
        ch = Math.round(ch * f);
      }
      view.vw = vw;
      view.vh = vh;
      view.cw = cw;
      view.ch = ch;
      view.dpr = cw / vw;
      view.S = Math.min(cw / W, ch / H);
      view.ox = (cw - W * view.S) / 2;
      view.oy = (ch - H * view.S) / 2;
      view.hs = clamp(Math.min(vw / 1920, vh / 1080), 0.8, 1.5);
      for (const c of [out, hudC, content, glc]) {
        c.width = cw;
        c.height = ch;
      }
      bloom.width = Math.max(2, Math.round(cw / 2));
      bloom.height = Math.max(2, Math.round(ch / 2));
      const k = view.hs * view.dpr;
      const pad = PAD0 * k;
      const nh = 34 * k;
      const ny = pad + 20 * k;
      view.navPx = { left: pad, right: pad + WM_W * nh, cy: ny, h: nh, k };
      view.nav = {
        cx: (pad + WM_W * nh / 2 - view.ox) / view.S,
        cy: (ny - view.oy) / view.S,
        h: nh / view.S
      };
      contentDirty = true;
    };
    resize();
    const specAt = (T) => spec_default.spec[clamp(Math.floor(T * spec_default.fps), 0, spec_default.spec.length - 1)];
    const levelAt = (T) => spec_default.level[clamp(Math.floor(T * spec_default.fps), 0, spec_default.level.length - 1)];
    const velSpec = (vel, t) => {
      const n = spec_default.bands;
      const arr = new Array(n);
      const tick = Math.floor(t * 24);
      for (let i = 0; i < n; i++) {
        const a = hash(i * 3.17, tick, 1.3);
        const shape = 0.45 + 0.55 * Math.abs(Math.sin(i * 0.42 + t * 2.1));
        const idle = 0.09 + 0.08 * Math.abs(Math.sin(i * 0.9 + 1.3));
        arr[i] = clamp(idle + vel * (0.25 + 0.75 * a) * shape);
      }
      return arr;
    };
    const render = () => {
      const T = clamp(state.T, 0, DUR - 1e-4);
      const sp = state.sp;
      const v = view;
      const env = { view: v, nav: v.nav, sp };
      if (sp < 1 || contentDirty) {
        cctx.setTransform(1, 0, 0, 1, 0, 0);
        cctx.globalAlpha = 1;
        cctx.globalCompositeOperation = "source-over";
        cctx.filter = "none";
        if (sp > 0) drawHeroScroll(cctx, T, sp, env);
        else drawContent(cctx, T, env);
        const bl = sp > 0 ? 0 : bloomAt(T);
        if (bl > 0) {
          const bw = bloom.width, bh = bloom.height;
          const bk = v.cw / W;
          bctx.filter = "none";
          bctx.globalCompositeOperation = "source-over";
          bctx.clearRect(0, 0, bw, bh);
          bctx.drawImage(content, 0, 0, bw, bh);
          bctx.filter = `blur(${9 * bk}px)`;
          bctx.globalCompositeOperation = "lighter";
          bctx.drawImage(bloom, 0, 0, bw, bh);
          bctx.filter = `blur(${22 * bk}px)`;
          bctx.drawImage(bloom, 0, 0, bw, bh);
          bctx.filter = "none";
          cctx.save();
          cctx.setTransform(1, 0, 0, 1, 0, 0);
          cctx.globalCompositeOperation = "lighter";
          cctx.globalAlpha = bl;
          cctx.drawImage(bloom, 0, 0, v.cw, v.ch);
          cctx.restore();
        }
        const p = postAt(T);
        gl.viewport(0, 0, v.cw, v.ch);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, content);
        gl.uniform1i(U.uTex, 0);
        gl.uniform2f(U.uRes, v.cw, v.ch);
        gl.uniform1f(U.uTime, T);
        gl.uniform1f(U.uCA, p.ca * (v.cw / W));
        gl.uniform1f(U.uZoom, p.zoom);
        gl.uniform1f(U.uFlash, p.flash);
        gl.uniform3fv(U.uFlashCol, p.flashCol);
        gl.uniform1f(U.uGrain, p.grain);
        gl.uniform1f(U.uVig, p.vig);
        gl.uniform1f(U.uSlice, p.slice);
        gl.uniform1f(U.uSquash, p.squash);
        gl.uniform1f(U.uInvert, p.invert);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.flush();
        octx.setTransform(1, 0, 0, 1, 0, 0);
        octx.globalAlpha = 1;
        octx.globalCompositeOperation = "source-over";
        octx.drawImage(glc, 0, 0, v.cw, v.ch);
        contentDirty = sp < 1;
      }
      hctx.setTransform(1, 0, 0, 1, 0, 0);
      hctx.globalAlpha = 1;
      hctx.globalCompositeOperation = "source-over";
      hctx.clearRect(0, 0, v.cw, v.ch);
      if (sp > 0) drawNavWordmark(hctx, sp, env);
      const ink = hudInkAt(T);
      const acc = ink === PAL.accent ? PAL.ink : PAL.accent;
      return drawHud(hctx, {
        T,
        vw: v.cw,
        vh: v.ch,
        hs: v.hs * v.dpr,
        ink,
        accent: acc,
        scene: sceneAt(T),
        spec: sp > 0 ? velSpec(state.vel, performance.now() / 1e3) : specAt(T),
        level: levelAt(T),
        boot: clamp(T / 0.5),
        alpha: 1,
        live: `${v.vw}\xD7${v.vh} \xB7 60FPS`,
        sp,
        page: state.page,
        scrollPx: state.scrollPx,
        beat: sp > 0 ? Math.floor(state.scrollPx / 90) : void 0,
        section: state.section,
        sectionName: state.sectionName,
        sound: state.sound,
        replay: state.replay,
        blocked: state.blocked,
        controls: !window.__RENDER
      });
    };
    const grabCanvas = document.createElement("canvas");
    window.renderFrame = (T) => {
      state.T = T;
      state.sp = 0;
      contentDirty = true;
      render();
    };
    window.grabFrame = (T) => {
      window.renderFrame(T);
      if (grabCanvas.width !== view.cw || grabCanvas.height !== view.ch) {
        grabCanvas.width = view.cw;
        grabCanvas.height = view.ch;
      }
      const g = grabCanvas.getContext("2d");
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.globalCompositeOperation = "source-over";
      g.drawImage(out, 0, 0);
      g.drawImage(hudC, 0, 0);
      return grabCanvas.toDataURL("image/jpeg", 0.95);
    };
    window.FPS = FPS;
    window.DUR = DUR;
    window.FRAMES = Math.round(DUR * FPS);
    const api = {
      render,
      state,
      view,
      markDirty: () => {
        contentDirty = true;
      },
      onResize(fn) {
        window.addEventListener("resize", () => {
          resize();
          fn();
        });
      }
    };
    window.__api = api;
    render();
    if (!window.__RENDER) startSite(api);
    return api;
  };
  window.ready = boot2().then((r) => {
    window.__ok = true;
    return r;
  }).catch((e) => {
    window.__err = String(e && e.stack || e);
    throw e;
  });
})();
