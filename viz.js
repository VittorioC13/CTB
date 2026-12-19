{
// ---------- shared: theme colours and soft Gaussian splat sprites ----------
const bgc = getComputedStyle(document.body).backgroundColor.match(/\d+/g).map(Number);
const dark = (bgc[0] + bgc[1] + bgc[2]) / 3 < 100;
const COL = dark
  ? { ink: '#E7E6E1', soft: '#8E928E', line: '#4A4E4B', accent: '#D98A64', accent2: '#F0B48E', sky: '#7E95A2', water: '#5F7C8A', sage: '#7F8F7E', snow: '#F4F2EC', ice: '#A9C6D6', warm: '#F2C49E' }
  : { ink: '#2A2C2B', soft: '#8D918E', line: '#BEBBB3', accent: '#B0623F', accent2: '#D9906A', sky: '#9FB2BC', water: '#7E98A6', sage: '#9AA894', snow: '#FFFFFF', ice: '#8FB2C2', warm: '#E3A57B' };
const KEYS = Object.keys(COL), CI = k => KEYS.indexOf(k);
const SPR = KEYS.map(k => {
  const s = document.createElement('canvas'); s.width = s.height = 48;
  const g = s.getContext('2d'), gr = g.createRadialGradient(24, 24, 0, 24, 24, 24), c = COL[k];
  gr.addColorStop(0, c); gr.addColorStop(0.4, c + 'B0'); gr.addColorStop(1, c + '00');
  g.fillStyle = gr; g.fillRect(0, 0, 48, 48); return s;
});
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const R = Math.random, rr = (a, b) => a + R() * (b - a);
const gauss = () => (R() + R() + R() - 1.5) * 1.15;

const view = cv => {
  const v = { cv, ctx: cv.getContext('2d'), w: 1, h: 1, dpr: 1, vis: false };
  const fit = () => { const r = cv.getBoundingClientRect(); v.dpr = Math.min(devicePixelRatio || 1, 2); v.w = r.width || 1; v.h = r.height || 1; cv.width = v.w * v.dpr; cv.height = v.h * v.dpr; };
  const ro = new ResizeObserver(fit); ro.observe(cv); fit();
  const io = new IntersectionObserver(e => { v.vis = e[0].isIntersecting; }); io.observe(cv);
  return v;
};

// a point set: x,y,z, colour index, radius, motion type, phase
const mk = n => ({ n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), c: new Uint8Array(n), r: new Float32Array(n), k: new Uint8Array(n), p: new Float32Array(n) });
const fill = (list, n) => { // resample a list of [x,y,z,c,r,k] to exactly n points
  const P = mk(n);
  for (let i = 0; i < n; i++) {
    const s = list[i < list.length ? i : (R() * list.length) | 0], j = i < list.length ? 0 : 0.01;
    P.x[i] = s[0] + gauss() * j; P.y[i] = s[1] + gauss() * j; P.z[i] = s[2] + gauss() * j;
    P.c[i] = CI(s[3]); P.r[i] = s[4] || 0.05; P.k[i] = s[5] || 0; P.p[i] = R() * 10;
  }
  return P;
};
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (R() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// shape helpers push [x,y,z,colour,radius,type]
const box = (L, cx, cy, cz, w, h, d, c, n, r = 0.05) => {
  for (let i = 0; i < n; i++) {
    const p = [rr(-.5, .5) * w, rr(-.5, .5) * h, rr(-.5, .5) * d], a = (R() * 3) | 0;
    p[a] = (R() < 0.5 ? -.5 : .5) * [w, h, d][a];
    L.push([cx + p[0], cy + p[1], cz + p[2], typeof c === 'function' ? c(p, a) : c, r]);
  }
};
const ell = (L, cx, cy, cz, rx, ry, rz, c, n, r = 0.05, keep) => {
  for (let i = 0; i < n; i++) {
    let x = gauss(), y = gauss(), z = gauss(); const m = Math.hypot(x, y, z) || 1; x /= m; y /= m; z /= m;
    if (keep && !keep(x, y, z)) { i--; continue; }
    L.push([cx + x * rx, cy + y * ry, cz + z * rz, typeof c === 'function' ? c(x, y, z) : c, r]);
  }
};
const plane = (L, x0, x1, z0, z1, y, c, n, r = 0.05, k = 0) => { for (let i = 0; i < n; i++) L.push([rr(x0, x1), y, rr(z0, z1), c, r, k]); };
const figure = (L, x, z, y0, c, s = 1) => { ell(L, x, y0 + 0.15 * s, z, 0.07 * s, 0.15 * s, 0.07 * s, c, 26, 0.035 * s); ell(L, x, y0 + 0.36 * s, z, 0.055 * s, 0.055 * s, 0.055 * s, 'soft', 12, 0.03 * s); };

const draw = (v, P, ry, rx, scale, cy, t) => {
  const { ctx, w, h, dpr } = v; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
  const n = P.n, cs = Math.cos(ry), sn = Math.sin(ry), cr = Math.cos(rx), sr = Math.sin(rx), f = Math.min(w * 0.36, h * 0.52) * scale;
  const sx = draw.sx || (draw.sx = new Float32Array(4000)), sy = draw.sy || (draw.sy = new Float32Array(4000)), sz = draw.sz || (draw.sz = new Float32Array(4000)), ss = draw.ss || (draw.ss = new Float32Array(4000));
  const ord = P.ord || (P.ord = Array.from({ length: n }, (_, i) => i));
  for (let i = 0; i < n; i++) {
    let y = P.y[i]; const k = P.k[i];
    if (k === 1) y += (t * 0.22 + P.p[i]) % 0.9;
    else if (k === 2) y += Math.sin(P.x[i] * 5 + t * 1.6) * 0.03;
    else if (k === 3) y -= (t * 0.12 + P.p[i]) % 2.1;
    const x1 = P.x[i] * cs - P.z[i] * sn, z1 = P.x[i] * sn + P.z[i] * cs;
    const y1 = y * cr - z1 * sr, z2 = y * sr + z1 * cr, q = 4 / (4 + z2);
    sx[i] = w / 2 + x1 * f * q; sy[i] = h * cy - y1 * f * q; sz[i] = z2; ss[i] = Math.max(0.9, P.r[i] * f * q * 0.55);
  }
  ord.sort((a, b) => sz[b] - sz[a]);
  ctx.globalAlpha = dark ? 0.9 : 0.82;
  for (const i of ord) { const s = ss[i]; ctx.drawImage(SPR[P.c[i]], sx[i] - s, sy[i] - s, s * 2, s * 2); }
  ctx.globalAlpha = 1;
};

// morphing between point sets, through a noisy cloud like a diffusion model
const morpher = n => {
  const M = { cur: mk(n), from: mk(n), noise: mk(n), to: null, t: 1, dur: 1.6, viaNoise: false };
  M.go = (to, viaNoise, dur) => {
    const c = M.cur; for (const a of ['x', 'y', 'z', 'r']) M.from[a].set(c[a]);
    M.from.c.set(c.c); M.from.k.set(c.k);
    for (let i = 0; i < n; i++) { M.noise.x[i] = gauss() * 1.1; M.noise.y[i] = gauss() * 0.8; M.noise.z[i] = gauss() * 1.1; }
    M.to = to; M.t = 0; M.viaNoise = viaNoise; M.dur = dur || 1.6;
  };
  M.step = dt => {
    if (!M.to) return; M.t = Math.min(1, M.t + dt / M.dur);
    const c = M.cur, a = M.from, b = M.to, N = M.noise, t = M.t, e = t * t * (3 - 2 * t);
    for (let i = 0; i < n; i++) {
      if (M.viaNoise) {
        if (t < 0.25) { const u = t / 0.25; c.x[i] = a.x[i] + (N.x[i] - a.x[i]) * u; c.y[i] = a.y[i] + (N.y[i] - a.y[i]) * u; c.z[i] = a.z[i] + (N.z[i] - a.z[i]) * u; }
        else { const u = (t - 0.25) / 0.75, s = 1 - (1 - u) ** 3; c.x[i] = N.x[i] + (b.x[i] - N.x[i]) * s; c.y[i] = N.y[i] + (b.y[i] - N.y[i]) * s; c.z[i] = N.z[i] + (b.z[i] - N.z[i]) * s; }
      } else { c.x[i] = a.x[i] + (b.x[i] - a.x[i]) * e; c.y[i] = a.y[i] + (b.y[i] - a.y[i]) * e; c.z[i] = a.z[i] + (b.z[i] - a.z[i]) * e; }
      c.r[i] = a.r[i] + (b.r[i] - a.r[i]) * e;
      const sw = t > (M.viaNoise ? 0.25 : 0.5); c.c[i] = sw ? b.c[i] : a.c[i]; c.k[i] = sw ? b.k[i] : a.k[i]; c.p[i] = b.p[i];
    }
  };
  return M;
};

// ---------- 1. How it works: photo -> splats -> object -> placed ----------
{
  const cv = document.getElementById('morph'), v = view(cv), N = 1500, NO = 950;
  const teapot = () => {
    const L = [];
    const shade = (x, y) => y > 0.25 || x < -0.3 ? 'accent2' : 'accent';
    ell(L, 0, 0, 0, 0.78, 0.56, 0.78, (x, y, z) => Math.abs(y) < 0.06 ? 'ink' : shade(x, y), 560, 0.06);
    ell(L, 0, 0.52, 0, 0.36, 0.12, 0.36, 'accent2', 80, 0.05);
    ell(L, 0, 0.68, 0, 0.08, 0.08, 0.08, 'ink', 30, 0.04);
    for (let i = 0; i < 150; i++) { const t = R(), a = R() * Math.PI * 2, rad = 0.13 - t * 0.08; L.push([0.62 + t * 0.62, -0.1 + t * 0.55 + t * t * 0.1 + Math.sin(a) * rad, Math.cos(a) * rad, 'accent', 0.045]); }
    for (let i = 0; i < 130; i++) { const u = rr(-1.7, 1.7), a = R() * Math.PI * 2; L.push([-0.72 - Math.cos(u) * 0.34 + Math.cos(a) * 0.05 * Math.cos(u), 0.05 + Math.sin(u) * 0.3 + Math.sin(a) * 0.05, Math.sin(a) * 0.05, 'accent', 0.045]); }
    return shuffle(L).slice(0, NO);
  };
  const T = teapot();
  const stages = [];
  { // 0 photo: flat picture of the teapot in a frame
    const L = T.map(p => [p[0] * 0.8, p[1] * 0.8 + 0.05, 0, p[3], 0.045]);
    const E = []; plane(E, -1.45, 1.45, 0, 0, 0, 'line', 0, 0.05);
    for (let i = 0; i < N - NO; i++) { const edge = i < 220; let x = rr(-1.45, 1.45), y = rr(-1.0, 1.0); if (edge) { if (R() < 0.5) x = R() < 0.5 ? -1.45 : 1.45; else y = R() < 0.5 ? -1.0 : 1.0; } E.push([x, y, 0.08, edge ? 'soft' : 'line', edge ? 0.035 : 0.06]); }
    stages.push(fill(L.concat(E), N));
  }
  { // 1 reconstruct: blurry cloud converging on the shape
    const L = T.map(p => [p[0] + gauss() * 0.22, p[1] + gauss() * 0.18, p[2] + gauss() * 0.22, p[3], 0.11]);
    const E = []; for (let i = 0; i < N - NO; i++) E.push([gauss() * 1.2, gauss() * 0.8, gauss() * 1.2, R() < 0.5 ? 'line' : 'soft', 0.07]);
    stages.push(fill(L.concat(E), N));
  }
  { // 2 object: crisp splats, soft shadow
    const L = T.map(p => [p[0], p[1], p[2], p[3], p[4]]);
    const E = []; for (let i = 0; i < N - NO; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 0.95; E.push([Math.cos(a) * r, -0.6, Math.sin(a) * r, 'line', 0.06]); }
    stages.push(fill(L.concat(E), N));
  }
  { // 3 placed on the plaza, with people around
    const s = 0.36, L = T.map(p => [p[0] * s + 0.15, p[1] * s - 0.37, p[2] * s, p[3], p[4] * s * 1.4]);
    const E = [];
    for (let i = 0; i < 340; i++) { const a = R() * Math.PI * 2, r = Math.sqrt(R()) * 1.7; E.push([Math.cos(a) * r, -0.58, Math.sin(a) * r, 'line', 0.05]); }
    [[-0.7, 0.3, 'ink'], [0.75, -0.4, 'sage'], [-0.25, -0.8, 'accent2'], [0.9, 0.55, 'soft'], [-1.1, -0.3, 'sky']].forEach(([x, z, c]) => figure(E, x, z, -0.58, c, 1.1));
    stages.push(fill(L.concat(E), N));
  }
  const M = morpher(N); M.go(stages[0], false, 0.01); M.step(1);
  const tabs = [...document.querySelectorAll('#mtabs button')], quote = document.getElementById('quote');
  let st = 0, timer = 0, hold = 0, ry = 0, rx = 0, t = 0;
  const set = i => { st = i; M.go(stages[i], false, i === 1 ? 1.3 : 1.5); tabs.forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-selected', j === i); }); quote.hidden = i !== 3; timer = 0; };
  tabs.forEach((b, i) => b.addEventListener('click', () => { set(i); hold = 10; }));
  set(0);
  let last = performance.now();
  const loop = now => {
    requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!v.vis) return; t += dt;
    if (!reduce) { if (hold > 0) hold -= dt; else if ((timer += dt) > 3.8) set((st + 1) % 4); }
    M.step(reduce ? 1 : dt);
    const spin = st !== 0 && !reduce;
    if (spin) ry += dt * 0.45; else { const tg = Math.round(ry / (Math.PI * 2)) * Math.PI * 2; ry += (tg - ry) * Math.min(1, dt * 4); }
    rx += ((st === 0 ? 0 : st === 3 ? 0.45 : 0.3) - rx) * Math.min(1, dt * 3);
    draw(v, M.cur, ry, rx, st === 3 ? 1.05 : 0.95, 0.5, t);
  };
  requestAnimationFrame(loop);
}

// ---------- 2. World model demo: words -> splat scene ----------
{
  const cv = document.getElementById('splat'), v = view(cv), N = 2600;
  const scenes = {
    alley: ['A noodle alley in Chengdu', () => {
      const L = []; plane(L, -0.5, 0.5, -2, 2, -0.6, 'line', 380);
      for (const s of [-1, 1]) for (let z = -2; z < 2; z += 0.5) {
        const h = rr(0.6, 1.4); box(L, s * 0.95, -0.6 + h / 2, z + 0.25, 0.7, h, 0.46, (p, a) => a === 0 && p[0] * s < 0 && R() < 0.18 ? 'warm' : (R() < 0.5 ? 'soft' : 'line'), 85);
      }
      for (let z = -1.6; z < 1.8; z += 0.55) for (let i = 0; i < 14; i++) { const u = i / 13, x = -0.6 + u * 1.2, y = 0.5 - Math.sin(u * Math.PI) * 0.14; L.push([x, y, z, 'ink', 0.018]); if (i % 4 === 2) ell(L, x, y - 0.07, z, 0.05, 0.06, 0.05, 'accent', 8, 0.04); }
      for (let i = 0; i < 220; i++) L.push([0.32 + gauss() * 0.06, -0.45, -0.4 + gauss() * 0.06, 'snow', 0.06, 1]);
      [[-0.2, 0.6, 'ink'], [0.15, 1.2, 'accent2'], [-0.1, -1.3, 'sage'], [0.25, -0.2, 'sky']].forEach(([x, z, c]) => figure(L, x, z, -0.6, c, 1));
      return L;
    }],
    harbour: ['A harbour in Lagos', () => {
      const L = []; plane(L, -2.1, 2.1, -1.4, 1.8, -0.55, 'water', 1100, 0.06, 2);
      box(L, 0, -0.45, -1.55, 4.2, 0.2, 0.35, 'line', 260);
      for (let x = -2; x < 2; x += 0.32) { const h = rr(0.3, 1.3); box(L, x, -0.35 + h / 2, -1.95 - R() * 0.2, 0.28, h, 0.25, R() < 0.3 ? 'sky' : 'soft', 34); }
      [[-1, 0.3, 'accent'], [0.4, -0.5, 'ink'], [1.2, 0.7, 'accent2'], [-0.2, 1.1, 'sky']].forEach(([x, z, c]) => {
        ell(L, x, -0.52, z, 0.38, 0.13, 0.13, c, 90, 0.045, (a, b) => b < 0.2);
        for (let i = 0; i < 18; i++) L.push([x, -0.5 + i * 0.03, z, 'ink', 0.015]);
      });
      for (const cx of [-1.4, 1.5]) { for (let i = 0; i < 30; i++) L.push([cx, -0.35 + i * 0.045, -1.55, 'ink', 0.02]); for (let i = 0; i < 26; i++) L.push([cx + i * 0.03 * (cx < 0 ? 1 : -1), 1.0, -1.55 + i * 0.02, 'ink', 0.02]); }
      return L;
    }],
    snow: ['A snowy street in Harbin', () => {
      const L = []; plane(L, -1.8, 1.8, -2, 2, -0.6, 'snow', 520);
      for (const s of [-1, 1]) for (let z = -1.8; z < 1.8; z += 0.72) {
        const h = rr(0.5, 0.9), x = s * 1.0; box(L, x, -0.6 + h / 2, z, 0.75, h, 0.6, (p, a) => a === 0 && p[0] * s < 0 && R() < 0.15 ? 'warm' : 'line', 80);
        for (let i = 0; i < 70; i++) { const u = rr(-0.5, 0.5), side = R() < 0.5 ? -1 : 1; L.push([x + u * 0.85, -0.6 + h + (0.5 - Math.abs(u)) * 0.5 * 0.9, z + side * rr(0, 0.32), 'snow', 0.05]); }
      }
      for (let z = -1.6; z < 1.8; z += 0.6) ell(L, (z * 7 | 0) % 2 ? 0.42 : -0.42, -0.5, z, 0.07, 0.1, 0.07, 'ice', 18, 0.05);
      for (let i = 0; i < 6; i++) { const x = rr(-1.6, 1.6), z = rr(-2, -1.4); for (let j = 0; j < 40; j++) { const h = R(); const a = R() * 6.28; L.push([x + Math.cos(a) * (1 - h) * 0.22, -0.6 + h * 0.8, z + Math.sin(a) * (1 - h) * 0.22, 'sage', 0.04]); } }
      for (let i = 0; i < 480; i++) L.push([rr(-1.8, 1.8), 1.5, rr(-2, 2), 'snow', 0.025, 3]);
      [[0, 0.4, 'accent'], [-0.2, -0.9, 'ink']].forEach(([x, z, c]) => figure(L, x, z, -0.6, c, 1));
      return L;
    }],
  };
  const order = ['alley', 'harbour', 'snow'];
  const built = {}; const get = k => built[k] || (built[k] = fill(shuffle(scenes[k][1]()), N));
  const M = morpher(N); for (let i = 0; i < N; i++) { M.cur.x[i] = gauss() * 1.1; M.cur.y[i] = gauss() * 0.8; M.cur.z[i] = gauss() * 1.1; M.cur.c[i] = CI(R() < 0.5 ? 'soft' : 'line'); M.cur.r[i] = 0.05; }
  const stat = document.getElementById('wstat'), chips = [...document.querySelectorAll('#chips button')];
  let cur = '', label = '', started = false, ix = 0;
  const gen = (k, note) => {
    cur = k; label = note || scenes[k][0]; M.go(get(k), true, reduce ? 0.01 : 2.4);
    chips.forEach(c => c.classList.toggle('on', c.dataset.k === k));
  };
  chips.forEach(c => c.addEventListener('click', () => gen(c.dataset.k)));
  document.getElementById('pform').addEventListener('submit', e => {
    e.preventDefault(); const q = document.getElementById('pin').value.toLowerCase().trim(); if (!q) return;
    let k = /harbou?r|port|sea|boat|lagos|beach|river|lake|fish|water|coast/.test(q) ? 'harbour' : /snow|winter|harbin|ice|cold|mountain|frozen/.test(q) ? 'snow' : /noodle|alley|chengdu|food|market|lane|street|shop|city|town/.test(q) ? 'alley' : order[ix++ % 3];
    gen(k, 'Closest scene in this demo: ' + scenes[k][0].toLowerCase());
  });
  let ry = 0.6, rx = 0.42, drag = null, t = 0, last = performance.now();
  cv.addEventListener('pointerdown', e => { drag = e.clientX; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (drag === null) return; ry += (e.clientX - drag) * 0.006; drag = e.clientX; });
  cv.addEventListener('pointerup', () => { drag = null; });
  const loop = now => {
    requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!v.vis) return;
    if (!started) { started = true; gen('alley'); }
    t += dt; M.step(dt);
    if (M.t < 1) stat.textContent = 'Denoising · step ' + Math.max(1, Math.ceil(M.t * 24)) + ' of 24';
    else stat.textContent = label;
    if (drag === null && !reduce) ry += dt * 0.12;
    draw(v, M.cur, ry, rx, 0.56, 0.56, reduce ? 0 : t);
  };
  requestAnimationFrame(loop);
}

// ---------- 3. Prototype timeline ----------
{
  const tl = document.getElementById('tl');
  const nodes = [
    ['done', 'Done', 'Greybox plaza', 'Blender, generated by code'],
    ['done', 'Done', 'First-person world', 'Unreal Engine 5, C++'],
    ['done', 'Dec 2026', 'This website', 'Mission, team, survey'],
    ['now', 'Now', 'Web pilot', 'Object, story and replies'],
    ['', '28 Dec', 'Survey opens', 'Before and after'],
    ['', '11–17 Jan', 'Pilot', '20–40 students'],
    ['goal', '20 Jan', 'Submission', 'Report, video, site'],
    ['', 'Next', 'World-model places', 'Photo-to-3D and splats'],
  ];
  tl.innerHTML = '<span class="fill"></span><span class="today">Today</span>' + nodes.map(([c, w, h, p]) => `<div class="node ${c}"><i></i><p class="when">${w}</p><h3>${h}</h3><p>${p}</p></div>`).join('');
  const fillEl = tl.querySelector('.fill'), today = tl.querySelector('.today'), now = tl.querySelector('.node.now');
  const place = () => {
    const vertical = innerWidth <= 860;
    if (vertical) { fillEl.style.width = '3px'; fillEl.style.setProperty('--h', (now.offsetTop + 8) + 'px'); }
    else { fillEl.style.width = (now.offsetLeft + 8) + 'px'; fillEl.style.removeProperty('--h'); today.style.left = (now.offsetLeft + 8) + 'px'; }
  };
  const ro2 = new ResizeObserver(place); ro2.observe(tl);
}

// ---------- 4. Pilot study animation ----------
{
  const cv = document.getElementById('pilotc'), v = view(cv), ctx = v.ctx, n = 20;
  const ph = [...document.querySelectorAll('#phases p')];
  const dots = [];
  for (let i = 0; i < n * 2; i++) dots.push({ g: i < n ? 0 : 1, x: R(), y: R(), hx: 0, hy: 0 });
  const home = () => dots.forEach((d, i) => { const j = i % n, col = j % 4, row = (j / 4) | 0; d.hx = (d.g ? 0.72 : 0.1) + col * 0.05 + (row % 2) * 0.012; d.hy = 0.24 + row * 0.14; });
  home();
  const pair = (d, i) => { const j = i % n, col = j % 5, row = (j / 5) | 0; return [0.34 + col * 0.08 + (d.g ? 0.022 : -0.022), 0.26 + row * 0.16]; };
  let phase = 0, pt = 0, t = 0, last = performance.now();
  dots.forEach(d => { d.x = d.hx; d.y = d.hy; });
  const setPh = i => { phase = i; pt = 0; ph.forEach((p, j) => p.classList.toggle('on', j === i)); };
  setPh(0);
  const inkC = COL.ink, accC = COL.accent;
  const loop = now => {
    requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, 0.05); last = now;
    if (!v.vis) return; t += dt; pt += dt;
    if (!reduce && pt > 3.6) setPh((phase + 1) % 3);
    const { w, h, dpr } = v; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, w, h);
    const s = Math.min(w, h * 1.6);
    dots.forEach((d, i) => {
      let tx = d.hx, ty = d.hy;
      if (phase >= 1) { [tx, ty] = pair(d, i); if (phase === 1 && !reduce) { const a = t * 0.8 + (i % n); tx += Math.cos(a) * 0.004 * (d.g ? 1 : -1); ty += Math.sin(a) * 0.006 * (d.g ? 1 : -1); } }
      const k = reduce ? 1 : Math.min(1, dt * 2.6); d.x += (tx - d.x) * k; d.y += (ty - d.y) * k;
    });
    if (phase >= 1) { ctx.strokeStyle = COL.line; ctx.lineWidth = 1; for (let j = 0; j < n; j++) { const a = dots[j], b = dots[j + n]; ctx.beginPath(); ctx.moveTo(a.x * w, a.y * h); ctx.lineTo(b.x * w, b.y * h); ctx.stroke(); } }
    const r = Math.max(4, s * 0.009);
    dots.forEach(d => {
      const x = d.x * w, y = d.y * h; ctx.fillStyle = d.g ? accC : inkC;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      if (phase !== 1) { const u = Math.min(1, pt / 1.2); ctx.strokeStyle = d.g ? accC : inkC; ctx.globalAlpha = 0.35 * u; ctx.beginPath(); ctx.arc(x, y, r + 5 + u * 3, 0, Math.PI * 2 * u); ctx.stroke(); ctx.globalAlpha = 1; }
    });
  };
  requestAnimationFrame(loop);
  const bars = [['Warmth toward people from the other region', '0–100 scale'], ['Comfort working with someone from another region', '1–5 scale'], ['Friends from other regions', 'Number']];
  document.getElementById('bars').innerHTML = bars.map(([a, b]) => `<div class="bar"><h3>${a} <span class="small" style="margin:0">· ${b}</span></h3><div class="r"><span>Before</span><div class="t"><b></b></div></div><div class="r"><span>After</span><div class="t"><b></b></div></div></div>`).join('');
}
}
