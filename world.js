{
// ---------- Page content rendered from data ----------
const people = [
  ['Lead developer', 'Unreal Engine, C++ and the 3D world', ''],
  ['Research lead', 'Interviews, surveys and the pilot study', '#2F5D6E'],
  ['Design and story', 'Quests, characters and the look of the world', '#E2B65C'],
  ['Web and AI', 'This website and the AI pipelines', '#6FA89A'],
  ['Mentor', 'Teacher and project adviser', '#1E2B33'],
];
document.getElementById('people').innerHTML = people.map(([r, d, c]) =>
  `<div class="person"><div class="avatar" style="background:${c}"></div><h3>${r}</h3><p>${d}</p><p class="blank">Name to add</p></div>`).join('');

// ---------- Example stories ----------
const stories = [
  ['From Chengdu', 'A bamboo steamer', 'My grandma steams buns in this every Sunday. The whole stairwell smells like it. When I moved for school, she gave me a small one and told me to invite friends, not eat alone.'],
  ['From Lagos', 'A football with my name on it', 'We played every evening on the road outside my uncle’s shop until it got dark. Cars had to wait. Nobody minded.'],
  ['From Harbin', 'An ice lantern mould', 'In winter we fill it with water, leave it outside overnight, and put a candle inside. Minus 25 degrees is good for something.'],
  ['From Mexico City', 'A paper flag from a festival', 'My mum cuts these by hand for every birthday in our family. She says the holes are where the wind gets to join the party.'],
  ['From Kashgar', 'A tea glass', 'My grandfather pours tea for every visitor before asking their name. He says you learn more about someone after the second glass.'],
  ['From Brooklyn', 'A MetroCard', 'My first ride alone on the subway. I was nervous, and an old man showed me which train to take without me asking.'],
  ['From Mumbai', 'A tiffin box', 'Three steel layers: rice, dal, and whatever my aunt felt like. Kids at school would trade anything for the top layer.'],
];
const card = document.getElementById('story');
const show = i => {
  const [f, o, t] = stories[i % stories.length];
  document.getElementById('sfrom').textContent = f;
  document.getElementById('sobj').textContent = o;
  document.getElementById('stext').textContent = t;
  card.hidden = false;
};
document.getElementById('close').addEventListener('click', () => { card.hidden = true; });

// ---------- The 3D world ----------
const hero = document.querySelector('.hero');
const cv = document.getElementById('world');
let gl = null;
try { gl = window.THREE && new THREE.WebGLRenderer({ canvas: cv, antialias: true }); } catch (e) { gl = null; }
if (!gl) { hero.classList.add('nogl'); }
else {
  const T = THREE, R = gl;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  R.setPixelRatio(Math.min(devicePixelRatio, 2));
  const S = new T.Scene();
  const css = getComputedStyle(document.body), BG = new T.Color(css.backgroundColor), dark = BG.getHSL({}).l < 0.4;
  S.fog = new T.Fog(BG, 40, 160);
  const cam = new T.PerspectiveCamera(55, 1, 0.1, 800);

  // sky
  const skyG = new T.SphereGeometry(400, 32, 16), sp = skyG.attributes.position, sc = [];
  const top = BG.clone().lerp(new T.Color(dark ? '#2A3136' : '#D9E0E2'), 0.9), hor = BG.clone();
  for (let i = 0; i < sp.count; i++) {
    const k = Math.max(0, Math.min(1, (sp.getY(i) / 400 + 0.02) / 0.55));
    const c = hor.clone().lerp(top, k); sc.push(c.r, c.g, c.b);
  }
  skyG.setAttribute('color', new T.Float32BufferAttribute(sc, 3));
  S.add(new T.Mesh(skyG, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide, fog: false })));
  const sun = new T.Mesh(new T.CircleGeometry(16, 40), new T.MeshBasicMaterial({ color: dark ? '#E9E4D8' : '#FFFFFF', fog: false, transparent: true, opacity: dark ? 0.5 : 0.9 }));
  sun.position.set(-150, 34, -300); sun.lookAt(0, 0, 0); S.add(sun);

  S.add(new T.HemisphereLight(dark ? '#9AA3A8' : '#FFFFFF', dark ? '#202422' : '#B9BAB4', dark ? 0.55 : 0.8));
  const dl = new T.DirectionalLight(dark ? '#C8D2DA' : '#FFF6EC', dark ? 0.45 : 0.7); dl.position.set(-50, 40, -70); S.add(dl);

  // ground
  const H = (x, z) => {
    const r = Math.hypot(x, z), f = Math.max(0, Math.min(1, (r - 26) / 34));
    return f * (Math.sin(x * 0.07) * 2.4 + Math.cos(z * 0.06) * 2.8 + Math.sin((x + z) * 0.025) * 5 + (r - 26) * 0.14);
  };
  const gG = new T.PlaneGeometry(420, 420, 110, 110); gG.rotateX(-Math.PI / 2);
  const gp = gG.attributes.position, gc = [];
  const cSand = new T.Color(dark ? '#3A3D3B' : '#E9E8E3'), cGrass = new T.Color(dark ? '#333834' : '#D3D6CF'), cHigh = new T.Color(dark ? '#3E4440' : '#E2E4DF');
  for (let i = 0; i < gp.count; i++) {
    const x = gp.getX(i), z = gp.getZ(i), y = H(x, z); gp.setY(i, y);
    const r = Math.hypot(x, z);
    const c = r < 30 ? cSand.clone() : cGrass.clone().lerp(cHigh, Math.min(1, y / 18));
    c.offsetHSL(0, 0, (Math.sin(x * 1.7 + z * 2.3) * 0.012)); gc.push(c.r, c.g, c.b);
  }
  gG.setAttribute('color', new T.Float32BufferAttribute(gc, 3)); gG.computeVertexNormals();
  S.add(new T.Mesh(gG, new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: 1 })));

  const std = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, flatShading: true, roughness: 0.9 }, o));
  const add = (g, m, x, y, z) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); S.add(o); return o; };

  // plaza
  add(new T.CylinderGeometry(24, 24.5, 0.4, 64), std(dark ? '#4A4D4B' : '#F7F6F2'), 0, 0.2, 0);
  const ring = add(new T.RingGeometry(10, 11.2, 64), new T.MeshBasicMaterial({ color: dark ? '#565A57' : '#E2E0D9' }), 0, 0.42, 0); ring.rotation.x = -Math.PI / 2;
  add(new T.CylinderGeometry(3.2, 3.6, 0.9, 24), std(dark ? '#565A57' : '#E6E4DE'), 0, 0.8, 6);
  add(new T.CylinderGeometry(2.6, 2.6, 0.2, 24), std(dark ? '#2C3438' : '#C9D3D6', { roughness: 0.3 }), 0, 1.2, 6);

  // the team's spiral tower: three ribbons twisting round an open core
  const tower = new T.Group(); tower.position.set(0, 0.4, -12); S.add(tower);
  const rib = std(dark ? '#6A6E6B' : '#FBFAF7'), tip = std(dark ? '#8A8E8B' : '#FFFFFF', { emissive: '#D98A64', emissiveIntensity: dark ? 0.1 : 0.05 });
  for (let k = 0; k < 3; k++) for (let i = 0; i < 70; i++) {
    const h = i * 0.36, t = i / 70;
    const rad = 3.6 - Math.sin(Math.min(t, 0.75) / 0.75 * Math.PI / 2) * 2.5 + Math.max(0, t - 0.8) * 3;
    const a = k * 2.094 + t * Math.PI * 1.1;
    const m = new T.Mesh(new T.BoxGeometry(0.5, 0.55, 1.6 + rad * 0.4), i > 62 ? tip : rib);
    m.position.set(Math.cos(a) * rad, h, Math.sin(a) * rad); m.rotation.y = -a; tower.add(m);
  }
  const spire = new T.Mesh(new T.ConeGeometry(0.25, 6, 6), tip); spire.position.y = 27.5; tower.add(spire);

  // pavilions (neutral shapes, the stories make them specific)
  const pav = [
    ['gable'], ['dome'], ['stack'], ['gable'], ['dome'], ['stack'], ['arch'],
  ];
  pav.forEach(([kind], i) => {
    const a = Math.PI * 0.62 + i * (Math.PI * 1.76 / pav.length), r = 32;
    const g = new T.Group(); g.position.set(Math.cos(a) * r, H(Math.cos(a) * r, Math.sin(a) * r), Math.sin(a) * r);
    g.lookAt(0, g.position.y, 0); S.add(g);
    const m = std(dark ? '#5A5E5B' : '#FAF9F6'), roof = std(dark ? '#3F4341' : '#CFCDC6');
    const put = (geo, mat, y, ry = 0) => { const o = new T.Mesh(geo, mat); o.position.y = y; o.rotation.y = ry; g.add(o); return o; };
    if (kind === 'gable') { put(new T.BoxGeometry(7, 4, 6), m, 2); const p = put(new T.CylinderGeometry(0.01, 4.6, 3, 4, 1), roof, 5.5, Math.PI / 4); p.scale.set(1.05, 1, 0.9); }
    if (kind === 'dome') { put(new T.CylinderGeometry(3.6, 3.6, 3.4, 16), m, 1.7); put(new T.SphereGeometry(3.6, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), std(dark ? '#4A4F4D' : '#E4E6E3'), 3.4); }
    if (kind === 'stack') { [[6, 2.4], [4.6, 2], [3.2, 1.8]].reduce((y, [w, h]) => { put(new T.BoxGeometry(w, h, w), m, y + h / 2); put(new T.BoxGeometry(w + 1.2, 0.3, w + 1.2), roof, y + h + 0.15); return y + h + 0.3; }, 0); }
    if (kind === 'arch') { put(new T.BoxGeometry(1.2, 6, 1.2), m, 3).position.x = -2.4; put(new T.BoxGeometry(1.2, 6, 1.2), m, 3).position.x = 2.4; put(new T.BoxGeometry(6.4, 1.2, 1.6), m, 6.4); }
  });

  // trees
  const leafs = (dark ? ['#3F4844', '#46504A', '#3A423E', '#4C5550'] : ['#B9C2B8', '#C6CDC3', '#AEB8AE', '#D0D5CC']).map(c => std(c)), trunk = std(dark ? '#3A3634' : '#B8B0A6');
  for (let i = 0; i < 170; i++) {
    const a = Math.random() * Math.PI * 2, r = 38 + Math.random() * 120, x = Math.cos(a) * r, z = Math.sin(a) * r, y = H(x, z), s = 0.8 + Math.random() * 1.2;
    add(new T.CylinderGeometry(0.15 * s, 0.2 * s, 1.2 * s, 5), trunk, x, y + 0.6 * s, z);
    add(new T.ConeGeometry(1.3 * s, 3.4 * s, 6), leafs[i % 4], x, y + 2.6 * s, z);
  }

  // walkers
  const shirts = dark ? ['#9A9E9B', '#6E7471', '#C8C5BE', '#55605C', '#B6A99A', '#D98A64'] : ['#2B2D2C', '#8D918E', '#C9C5BC', '#5E6A66', '#E9E6DF', '#B0623F', '#A39A8E', '#3F4744'];
  const skins = ['#F1D3B8', '#D8A882', '#A8744F', '#7A4E33', '#E6BE9A', '#5C3A26'];
  const shadowM = new T.MeshBasicMaterial({ color: '#000', transparent: true, opacity: dark ? 0.3 : 0.08, depthWrite: false });
  const walkers = [];
  const rnd = () => { const a = Math.random() * Math.PI * 2, r = 3 + Math.random() * 19; return new T.Vector3(Math.cos(a) * r, 0.4, Math.sin(a) * r); };
  for (let i = 0; i < 30; i++) {
    const g = new T.Group(), s = 0.85 + Math.random() * 0.3;
    const body = new T.Mesh(new T.CylinderGeometry(0.26, 0.34, 1.0, 8), std(shirts[i % shirts.length])); body.position.y = 0.95;
    const legs = new T.Mesh(new T.CylinderGeometry(0.3, 0.26, 0.5, 8), std(dark ? '#2A2D2C' : '#55595A')); legs.position.y = 0.25;
    const head = new T.Mesh(new T.SphereGeometry(0.24, 12, 8), std(skins[i % skins.length])); head.position.y = 1.68;
    const sh = new T.Mesh(new T.CircleGeometry(0.45, 16), shadowM); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02;
    g.add(body, legs, head, sh); g.scale.setScalar(s);
    g.position.copy(rnd()); S.add(g);
    walkers.push({ g, to: rnd(), sp: 1 + Math.random() * 0.7, wait: Math.random() * 3, ph: Math.random() * 9 });
  }

  // story lights
  const glowC = document.createElement('canvas'); glowC.width = glowC.height = 64;
  const gx = glowC.getContext('2d'), grd = gx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,214,170,.9)'); grd.addColorStop(0.35, 'rgba(240,170,120,.3)'); grd.addColorStop(1, 'rgba(240,160,110,0)');
  gx.fillStyle = grd; gx.fillRect(0, 0, 64, 64);
  const glowM = new T.SpriteMaterial({ map: new T.CanvasTexture(glowC), blending: T.AdditiveBlending, depthWrite: false, transparent: true });
  const lightM = new T.MeshBasicMaterial({ color: dark ? '#F2C49E' : '#D98A64' });
  const lights = [];
  for (let i = 0; i < stories.length; i++) {
    const a = i / stories.length * Math.PI * 2 + 0.4, r = 9 + (i % 3) * 4.5;
    const g = new T.Group(); g.position.set(Math.cos(a) * r, 1.6, Math.sin(a) * r); S.add(g);
    const gem = new T.Mesh(new T.OctahedronGeometry(0.38), lightM); gem.userData.i = i; g.add(gem);
    const halo = new T.Sprite(glowM); halo.scale.setScalar(dark ? 2.6 : 1.8); g.add(halo);
    add(new T.CylinderGeometry(0.06, 0.08, 1.2, 6), std(dark ? '#6A6E6B' : '#BDBBB4'), g.position.x, 0.95, g.position.z);
    lights.push({ g, gem, ph: Math.random() * 6 });
  }

  // drifting fireflies
  const fp = [];
  for (let i = 0; i < 140; i++) fp.push((Math.random() - 0.5) * 120, 1 + Math.random() * 14, (Math.random() - 0.5) * 120);
  const fG = new T.BufferGeometry(); fG.setAttribute('position', new T.Float32BufferAttribute(fp, 3));
  const flies = new T.Points(fG, new T.PointsMaterial({ color: dark ? '#F2D9BC' : '#9DA19E', size: 0.16, transparent: true, opacity: dark ? 0.7 : 0.45 })); S.add(flies);

  // ---------- controls ----------
  let walking = false, yaw = 0, pitch = 0, orbit = 0.6, mx = 0, my = 0;
  const pos = new T.Vector3(0, 0, 22), keys = {};
  let drag = null, hold = false;
  const btn = document.getElementById('walk'), hint = document.getElementById('hint');
  btn.addEventListener('click', () => {
    walking = !walking; hero.classList.toggle('walking', walking); btn.classList.toggle('on', walking);
    btn.textContent = walking ? 'Fly back out' : 'Walk in';
    hint.textContent = walking ? 'WASD or arrow keys to walk · drag to look · click a light to read' : 'Click a glowing light to read a story · drag to look around';
    if (walking) { pos.set(Math.cos(orbit) * 22, 0, Math.sin(orbit) * 22); yaw = Math.atan2(-pos.x, -pos.z) + Math.PI; pitch = 0; }
  });
  addEventListener('keydown', e => { if (walking && /^(Key[WASD]|Arrow)/.test(e.code)) { keys[e.code] = 1; e.preventDefault(); } });
  addEventListener('keyup', e => { keys[e.code] = 0; });
  const fwd = document.getElementById('fwd');
  fwd.addEventListener('pointerdown', e => { hold = true; e.preventDefault(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => fwd.addEventListener(t, () => { hold = false; }));

  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY }; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    const b = cv.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width - 0.5; my = (e.clientY - b.top) / b.height - 0.5;
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
    if (walking) { yaw -= dx * 0.004; pitch = Math.max(-1, Math.min(1, pitch - dy * 0.004)); } else orbit -= dx * 0.004;
  });
  const ray = new T.Raycaster(), v2 = new T.Vector2();
  cv.addEventListener('pointerup', e => {
    if (drag && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) {
      const b = cv.getBoundingClientRect();
      v2.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1);
      ray.setFromCamera(v2, cam);
      const hit = ray.intersectObjects(lights.map(l => l.g), true)[0];
      if (hit) { const i = lights.findIndex(l => l.g === hit.object.parent); if (i >= 0) show(i); }
    }
    drag = null;
  });

  // ---------- loop ----------
  const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); };
  const ro = new ResizeObserver(fit); ro.observe(cv);
  let on = true;
  const io = new IntersectionObserver(es => { on = es[0].isIntersecting; }); io.observe(hero);
  const clock = new T.Clock(); let t = 0;
  const dir = new T.Vector3();
  const frame = () => {
    requestAnimationFrame(frame);
    if (!on || document.hidden) { clock.getDelta(); return; }
    const dt = Math.min(clock.getDelta(), 0.05), m = reduce ? 0 : 1; t += dt;
    for (const w of walkers) {
      if (w.wait > 0) { w.wait -= dt; continue; }
      dir.subVectors(w.to, w.g.position); dir.y = 0; const d = dir.length();
      if (d < 0.4) { w.to = rnd(); w.wait = Math.random() * 4; continue; }
      dir.normalize(); w.g.position.addScaledVector(dir, w.sp * dt * m);
      w.g.rotation.y = Math.atan2(dir.x, dir.z);
      w.g.position.y = 0.4 + Math.abs(Math.sin(t * 7 + w.ph)) * 0.07 * m;
    }
    for (const l of lights) { l.g.position.y = 1.7 + Math.sin(t * 1.5 + l.ph) * 0.15 * m; l.gem.rotation.y += dt * m; }
    flies.rotation.y += dt * 0.01 * m;
    if (walking) {
      const f = (keys.KeyW || keys.ArrowUp || hold ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
      const s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
      yaw += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * dt * 1.6;
      pos.x += (-Math.sin(yaw) * f + Math.cos(yaw) * s) * dt * 6;
      pos.z += (-Math.cos(yaw) * f - Math.sin(yaw) * s) * dt * 6;
      const r = Math.hypot(pos.x, pos.z); if (r > 150) pos.multiplyScalar(150 / r);
      const ground = Math.hypot(pos.x, pos.z) < 24.5 ? 0.4 : H(pos.x, pos.z);
      cam.position.set(pos.x, ground + 1.7 + Math.abs(Math.sin(t * 8)) * 0.04 * (f || s ? 1 : 0), pos.z);
      cam.rotation.order = 'YXZ'; cam.rotation.set(pitch, yaw, 0);
    } else {
      orbit += dt * 0.035 * m;
      const r = 46;
      cam.position.set(Math.cos(orbit) * r + mx * 4, 13 + Math.sin(t * 0.2) * 1.2 - my * 3, Math.sin(orbit) * r);
      cam.lookAt(0, 7, 0);
    }
    R.render(S, cam);
  };
  fit(); frame();
}
}
