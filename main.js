/* =========================================================
   ПАКЕТ — main.js
   1. Плавен скрол и навигация
   2. 3D глобус с пакети (Three.js) — влачи и кликай
   3. Технологии (карти)
   4. Пътят на заявката (хоризонтален скрол)
   5. Анатомия на URL
   6. Облачни модели
   7. Състезание по скорост
   8. Игра с протоколи (влачене)
   9. Машина на времето
   10. Светът онлайн (точки)
   ========================================================= */
import * as THREE from 'three';
import { LAND, LAND_N } from './land.js';

const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (RM) document.documentElement.classList.add('rm');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const fmt = (n, d = 0) => n.toLocaleString('bg-BG', { maximumFractionDigits: d, minimumFractionDigits: d });
gsap.registerPlugin(ScrollTrigger);

/* =========================================================
   1. СКРОЛ И НАВИГАЦИЯ
   ========================================================= */
let lenis = null;
if (!RM) {
  lenis = new Lenis({ lerp: 0.1 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const navLinks = $('#navLinks'), menuBtn = $('#menuBtn');
const closeMenu = () => { navLinks.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
menuBtn.addEventListener('click', () => { const o = navLinks.classList.toggle('open'); menuBtn.setAttribute('aria-expanded', String(o)); });
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const id = a.getAttribute('href');
  e.preventDefault(); closeMenu();
  if (id === '#top') return lenis ? lenis.scrollTo(0, { duration: 1.6 }) : scrollTo({ top: 0, behavior: 'smooth' });
  const t = $(id); if (!t) return;
  lenis ? lenis.scrollTo(t, { offset: -20, duration: 1.4 }) : t.scrollIntoView({ behavior: 'smooth' });
});
$$('.nav-links a').forEach((a) => {
  const s = $(a.getAttribute('href')); if (!s) return;
  ScrollTrigger.create({ trigger: s, start: 'top 40%', end: 'bottom 40%', refreshPriority: -1, onToggle: (st) => a.classList.toggle('active', st.isActive) });
});
const navPing = $('#navPing');

/* =========================================================
   2. ГЛОБУС
   ========================================================= */
// Реални координати на градове (ширина, дължина) + една проверена подробност за интернета там
const CITIES = [
  { n: 'София', lat: 42.70, lon: 23.32, home: true, ix: 'BIX.BG',
    f: 'Тук е BIX.BG – първата българска точка за обмен на интернет трафик (от 2009 г.). Свързва мрежи в над 10 центъра за данни в София и има директна връзка с Франкфурт.',
    src: ['DE-CIX: BIX.BG', 'https://www.de-cix.net/en/locations/sofia'] },
  { n: 'Франкфурт', lat: 50.11, lon: 8.68, ix: 'DE-CIX Frankfurt',
    f: 'DE-CIX Frankfurt е най-голямата обменна точка в Европа. През ноември 2026 г. трафикът в пиковите моменти мина 22 терабита в секунда.',
    src: ['DE-CIX, 19.11.2026', 'https://www.de-cix.net/_Resources/Persistent/2/3/f/7/23f7278c04ff2fdd7a09698b5d57ec176a3fcf87/2026-11-19%20DE-CIX%20GTA%20VI%20Launch.pdf'] },
  { n: 'Лондон', lat: 51.51, lon: -0.13, ix: 'LINX',
    f: 'LINX LON1 в Лондон свързва над 800 мрежи и е сред най-големите обменни точки в света.',
    src: ['ix.report (PeeringDB)', 'https://ix.report/'] },
  { n: 'Ню Йорк', lat: 40.71, lon: -74.01, ix: 'DE-CIX New York',
    f: 'DE-CIX New York е една от обменните точки, през които в пиковите моменти минава над 1 терабит в секунда.',
    src: ['Wikipedia: DE-CIX', 'https://en.wikipedia.org/wiki/DE-CIX'] },
  { n: 'Сао Пауло', lat: -23.55, lon: -46.63, ix: 'IX.br São Paulo',
    f: 'IX.br São Paulo е най-голямата обменна точка в света – и по трафик, и по брой свързани мрежи. През март 2026 г. достигна 32 терабита в секунда.',
    src: ['NIC.br, 2026', 'https://nic.br/noticia/releases/ix-br-hits-record-50-tbit-s-of-aggregated-internet-traffic-driven-by-content-and-digital-services/'] },
  { n: 'Йоханесбург', lat: -26.20, lon: 28.05, ix: 'NAPAfrica',
    f: 'NAPAfrica в Йоханесбург свързва над 550 мрежи – влиза в първите 10 обменни точки в света по брой участници.',
    src: ['ix.report (PeeringDB)', 'https://ix.report/'] },
  { n: 'Мумбай', lat: 19.08, lon: 72.88, ix: 'DE-CIX Mumbai',
    f: 'DE-CIX Mumbai се смята за най-голямата обменна точка в Азиатско-тихоокеанския регион по данни на PeeringDB (2021).',
    src: ['Wikipedia: DE-CIX', 'https://en.wikipedia.org/wiki/DE-CIX'] },
  { n: 'Сингапур', lat: 1.35, lon: 103.82, ix: 'Equinix Singapore',
    f: 'Equinix Singapore е трета в света по свързан капацитет – около 70 терабита в секунда.',
    src: ['ix.report (PeeringDB)', 'https://ix.report/'] },
  { n: 'Токио', lat: 35.68, lon: 139.69, ix: 'BBIX Tokyo',
    f: 'BBIX Tokyo е в първите 10 обменни точки в света по свързан капацитет.',
    src: ['ix.report (PeeringDB)', 'https://ix.report/'] },
];
const CABLE_FACT = {
  tag: 'Знаеш ли?', t: 'Интернетът минава под морето',
  d: 'Над 99% от данните между континентите пътуват по подводни оптични кабели, а не през сателити. Кликни град или избери от бутоните отдолу.',
  src: ['TeleGeography', 'https://resources.telegeography.com/2023-mythbusting-part-3'],
};
const R = 1.6;
const toVec = (lat, lon, r = R) => {
  const phi = (90 - lat) * Math.PI / 180, th = (lon + 180) * Math.PI / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(th), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(th));
};
const kmBetween = (a, b) => a.clone().normalize().angleTo(b.clone().normalize()) * 6371;
// светлината в оптичен кабел ≈ 200 000 км/с → 1 ms на 100 км за отиване и връщане (теоретичен минимум)
const minRtt = (km) => Math.max(1, Math.round(km / 100));
const G = { yaw: 0, pitch: 0.55, vYaw: 0, drag: false, idle: 0 };
const faceAngles = (v) => ({ yaw: -Math.atan2(v.x, v.z), pitch: clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -0.9, 0.9) });
{ const a = faceAngles(toVec(CITIES[0].lat, CITIES[0].lon)); G.yaw = a.yaw - 0.25; }   // започваме с Европа отпред
let globe = null;
try { globe = initGlobe(); } catch (err) { console.warn('WebGL липсва', err); $('#globe').style.display = 'none'; }

function initGlobe() {
  const canvas = $('#globe');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 6.9);
  const world = new THREE.Group(); scene.add(world);

  // вътрешна сфера (крие задните точки)
  world.add(new THREE.Mesh(new THREE.SphereGeometry(R * 0.985, 64, 64), new THREE.MeshBasicMaterial({ color: 0x0f27d6 })));

  // точки: суша (ярки) и океан (бледи). Маската е от картата Natural Earth (land.js)
  const bits = Uint8Array.from(atob(LAND), (ch) => ch.charCodeAt(0));
  const isLand = (i) => (bits[i >> 3] >> (7 - (i & 7))) & 1;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const land = [], sea = [], all = [];
  for (let i = 0; i < LAND_N; i++) {
    const y = 1 - (i / (LAND_N - 1)) * 2, rr = Math.sqrt(1 - y * y), t = i * golden;
    const p = [Math.cos(t) * rr * R, y * R, Math.sin(t) * rr * R];
    const l = isLand(i); all.push(l);
    if (l) land.push(...p); else if (i % 3 === 0) sea.push(...p);
  }
  const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.arc(32, 32, 26, 0, Math.PI * 2); g.fill(); return new THREE.CanvasTexture(c); })();
  const pointsOf = (arr, size, color, opacity) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(arr), 3));
    return new THREE.Points(geo, new THREE.PointsMaterial({ size, map: dotTex, transparent: true, opacity, color, depthWrite: false, alphaTest: 0.1 }));
  };
  world.add(pointsOf(sea, 0.014, 0x7f95ff, 0.22), pointsOf(land, 0.036, 0xffffff, 1));
  // суша или океан в дадена точка (най-близката точка от мрежата)
  const surfaceAt = (v) => {
    const n = v.clone().normalize(); let best = -2, bi = 0;
    for (let i = 0; i < LAND_N; i += 1) {
      const y = 1 - (i / (LAND_N - 1)) * 2; if (Math.abs(y - n.y) > 0.03) continue;
      const rr = Math.sqrt(1 - y * y), t = i * golden;
      const d = Math.cos(t) * rr * n.x + y * n.y + Math.sin(t) * rr * n.z;
      if (d > best) { best = d; bi = i; }
    }
    return all[bi] ? 'land' : 'sea';
  };
  // екватор като тънка линия (чертеж)
  const ringMat = new THREE.LineBasicMaterial({ color: 0xb9c4ff, transparent: true, opacity: 0.28 });
  { const pts = []; for (let i = 0; i <= 128; i++) { const a = (i / 128) * Math.PI * 2; pts.push(new THREE.Vector3(Math.cos(a) * R * 1.003, 0, Math.sin(a) * R * 1.003)); } world.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), ringMat)); }

  // възли (градове) с пулсиращ ореол
  const nodeMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const homeMat = new THREE.MeshBasicMaterial({ color: 0xff6b2c });
  const haloGeo = new THREE.RingGeometry(0.05, 0.065, 32);
  CITIES.forEach((c, i) => {
    c.v = toVec(c.lat, c.lon);
    c.mesh = new THREE.Mesh(new THREE.SphereGeometry(c.home ? 0.045 : 0.034, 16, 16), c.home ? homeMat : nodeMat);
    c.mesh.position.copy(c.v); world.add(c.mesh);
    c.halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ color: c.home ? 0xff6b2c : 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }));
    c.halo.position.copy(c.v.clone().multiplyScalar(1.004)); c.halo.lookAt(c.v.clone().multiplyScalar(2)); c.halo.userData.phase = i * 0.7;
    world.add(c.halo);
  });
  // етикети
  const labelsBox = $('#globeLabels');
  CITIES.forEach((c) => { c.label = el('span', 'city' + (c.home ? ' home' : ''), c.n); c.label.style.opacity = 0; labelsBox.append(c.label); });

  /* --- Дъги и пакети (ниски дъги: данните вървят по кабели по повърхността) --- */
  const arcs = [];
  const arcMat = (op) => new THREE.MeshBasicMaterial({ color: 0xff6b2c, transparent: true, opacity: op });
  const pkGeo = new THREE.SphereGeometry(0.05, 16, 16);
  function sendPacket(a, b, user = false) {
    const dist = a.angleTo(b);
    const h = 0.05 + dist * 0.14;
    const A = a.clone().normalize(), B = b.clone().normalize(), pts = [];
    for (let i = 0; i <= 64; i++) {
      const t = i / 64;
      const p = new THREE.Vector3().copy(A).lerp(B, t);
      if (p.lengthSq() < 1e-6) p.set(0, 1, 0);                 // противоположни точки
      pts.push(p.normalize().multiplyScalar(R + Math.sin(Math.PI * t) * h));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, user ? 0.012 : 0.007, 6, false), arcMat(user ? 0.95 : 0.45));
    const pk = new THREE.Mesh(pkGeo, new THREE.MeshBasicMaterial({ color: user ? 0xffffff : 0xffb08a }));
    if (!user) pk.scale.setScalar(0.6);
    tube.geometry.setDrawRange(0, 0);
    world.add(tube, pk);
    arcs.push({ curve, tube, pk, t: 0, speed: 0.55 / (0.6 + dist), total: tube.geometry.index.count, fade: 1 });
  }
  function ripple(v) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.02, 0.05, 32), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide }));
    m.position.copy(v.clone().normalize().multiplyScalar(R * 1.01)); m.lookAt(v.clone().multiplyScalar(2));
    world.add(m);
    arcs.push({ ripple: m, t: 0 });
  }

  let ambient = 0;   // таймер за фоновите пакети

  /* --- Карта с информация --- */
  const card = $('#globeCard');
  let userCount = 0, selected = null;
  function showCard({ tag, title, route, text, src }) {
    const fill = () => {
      $('#gcTag').textContent = tag; $('#gcTitle').textContent = title;
      const r = $('#lastRoute'); r.hidden = !route; r.textContent = route || '';
      $('#gcText').textContent = text;
      const s = $('#gcSrc'); s.textContent = `Източник: ${src[0]}`; s.href = src[1];
    };
    if (RM) return fill();
    gsap.timeline().to(card, { y: 8, autoAlpha: 0.2, duration: 0.14, onComplete: fill }).to(card, { y: 0, autoAlpha: 1, duration: 0.3, ease: 'power2.out' });
  }
  function countPacket() {
    userCount++;
    $('#packetCount').textContent = `${userCount} ${userCount === 1 ? 'пакет' : 'пакета'}`;
  }
  function routeTo(from, to, fromName, toName) {
    ripple(from); sendPacket(from, to, true); countPacket();
    const km = kmBetween(from, to), ms = minRtt(km);
    navPing.textContent = `мин. ${ms} ms`;
    return `${fromName} → ${toName} · ≈${fmt(Math.round(km))} км · мин. ${ms} ms`;
  }
  // град: пакет от София до града (от София → до Франкфурт)
  function selectCity(c, rotate = false) {
    selected = c;
    const home = CITIES[0], dest = c.home ? CITIES[1] : c;
    const route = routeTo(home.v, dest.v, home.n, dest.n);
    flashLabel(home); flashLabel(dest);
    $$('#cityChips button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.city === c.n)));
    showCard({ tag: `${c.ix} · обменна точка`, title: c.n, route, text: c.f, src: c.src });
    if (rotate) turnTo(home.v.clone().normalize().add(dest.v.clone().normalize()));
  }
  // плавно завъртане към точка
  function turnTo(v) {
    if (v.lengthSq() < 1e-4) return;
    const a = faceAngles(v);
    let dy = a.yaw - G.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
    G.vYaw = 0; G.idle = -2.5;
    gsap.to(G, { yaw: G.yaw + dy, pitch: a.pitch, duration: RM ? 0 : 1.1, ease: 'power3.inOut', overwrite: true });
  }

  /* --- Посочване и клик --- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hitSphere = new THREE.Mesh(new THREE.SphereGeometry(R, 32, 32), new THREE.MeshBasicMaterial({ visible: false }));
  world.add(hitSphere);
  let hovered = null;
  const tmp = new THREE.Vector3(), camDir = new THREE.Vector3();
  function cityAt(cx, cy, radius) {
    const r = canvas.getBoundingClientRect(); let best = null, bd = radius;
    CITIES.forEach((c) => { if (c.sx == null || !c.facing) return; const d = Math.hypot(c.sx - (cx - r.left), c.sy - (cy - r.top)); if (d < bd) { bd = d; best = c; } });
    return best;
  }
  function clickAt(cx, cy, isTouch) {
    const c = cityAt(cx, cy, isTouch ? 30 : 20);
    if (c) return selectCity(c);
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObject(hitSphere)[0];
    if (!hit) return;
    const local = world.worldToLocal(hit.point.clone());
    const home = CITIES[0];
    const route = routeTo(local, home.v, 'Твоята точка', home.n);
    flashLabel(home);
    const where = surfaceAt(local);
    showCard({
      tag: where === 'sea' ? 'Точка в океана' : 'Точка на сушата',
      title: where === 'sea' ? 'Под водата има кабели' : 'Пакет към София',
      route,
      text: where === 'sea'
        ? 'Над 99% от данните между континентите минават по подводни оптични кабели. „мин.“ е най-бързото възможно време по права линия – истинският ping е по-голям, защото кабелите заобикалят, а всеки рутер по пътя добавя малко време.'
        : '„мин.“ е най-бързото възможно време за отиване и връщане, ако кабелът вървеше по права линия. Истинският ping е по-голям: кабелите заобикалят, а всеки рутер по пътя добавя малко време.',
      src: where === 'sea' ? CABLE_FACT.src : ['Светлината в оптичен кабел', 'https://en.wikipedia.org/wiki/Fiber-optic_cable#Propagation_speed_and_delay'],
    });
  }
  const flash = new Map();
  const flashLabel = (c) => flash.set(c, 2.5);

  /* --- Влачене --- */
  let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, moved: 0 }; G.drag = true; gsap.killTweensOf(G); canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!down) {
      if (e.pointerType === 'mouse') { hovered = cityAt(e.clientX, e.clientY, 20); canvas.classList.toggle('on-city', !!hovered); }
      return;
    }
    const dx = e.clientX - down.x, dy = e.clientY - down.y;
    down.moved += Math.abs(dx) + Math.abs(dy); down.x = e.clientX; down.y = e.clientY;
    if (down.moved > 4) canvas.classList.add('dragging');
    if (e.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) return;   // вертикалното плъзгане скролва страницата
    G.vYaw = dx * 0.006; G.yaw += G.vYaw;
    G.pitch = clamp(G.pitch + dy * 0.004, -0.9, 0.9);
    G.idle = 0;
  });
  canvas.addEventListener('pointerleave', () => { hovered = null; canvas.classList.remove('on-city'); });
  const up = (e) => {
    if (down && down.moved < 6 && e.type === 'pointerup') clickAt(e.clientX, e.clientY, e.pointerType !== 'mouse');
    down = null; G.drag = false; canvas.classList.remove('dragging');
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);

  /* --- Бутони с градове --- */
  const chips = $('#cityChips');
  CITIES.filter((c) => !c.home).forEach((c) => {
    const b = el('button', 'city-chip', c.n); b.type = 'button'; b.dataset.city = c.n; b.setAttribute('aria-pressed', 'false');
    b.addEventListener('click', () => selectCity(c, true));
    b.addEventListener('mouseenter', () => { hovered = c; });
    b.addEventListener('mouseleave', () => { hovered = null; });
    chips.append(b);
  });
  showCard({ tag: CABLE_FACT.tag, title: CABLE_FACT.t, route: '', text: CABLE_FACT.d, src: CABLE_FACT.src });

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  resize(); addEventListener('resize', resize);

  let clock = 0;
  function frame(dt) {
    clock += dt; G.idle += dt;
    if (!G.drag && !gsap.isTweening(G)) { G.vYaw *= 0.94; G.yaw += G.vYaw + (G.idle > 1.5 ? dt * 0.05 : 0); }
    world.rotation.set(G.pitch, G.yaw, 0);
    ambient -= dt;
    if (ambient <= 0) {
      ambient = 0.9 + Math.random() * 0.9;
      const a = CITIES[(Math.random() * CITIES.length) | 0], b = CITIES[(Math.random() * CITIES.length) | 0];
      if (a !== b) sendPacket(a.v, b.v);
    }
    for (let i = arcs.length - 1; i >= 0; i--) {
      const A = arcs[i];
      if (A.ripple) {
        A.t += dt; const s = 1 + A.t * 3; A.ripple.scale.setScalar(s); A.ripple.material.opacity = 1 - A.t / 0.9;
        if (A.t > 0.9) { world.remove(A.ripple); A.ripple.geometry.dispose(); A.ripple.material.dispose(); arcs.splice(i, 1); }
        continue;
      }
      A.t += dt * A.speed;
      const t = Math.min(A.t, 1);
      A.tube.geometry.setDrawRange(0, Math.floor(A.total * t / 6) * 6);
      A.pk.position.copy(A.curve.getPointAt(t));
      if (A.t >= 1) {
        A.pk.visible = false;
        A.fade -= dt * 1.4;
        A.tube.material.opacity *= 0.96;
        if (A.fade <= 0) { world.remove(A.tube, A.pk); A.tube.geometry.dispose(); A.tube.material.dispose(); A.pk.material.dispose(); arcs.splice(i, 1); }
      }
    }
    // пулсиране на ореолите; избраният/посоченият град свети оранжево
    CITIES.forEach((c) => {
      const hot = c === hovered || c === selected;
      const k = (Math.sin(clock * 2.4 + c.halo.userData.phase) + 1) / 2;
      c.halo.scale.setScalar((hot ? 1.6 : 1) + k * 0.6);
      c.halo.material.opacity = (hot ? 0.9 : 0.45) * (1 - k * 0.6);
      c.halo.material.color.setHex(hot || c.home ? 0xff6b2c : 0xffffff);
      c.mesh.scale.setScalar(hot ? 1.5 : 1);
    });
    renderer.render(scene, camera);
    // етикети: София винаги (ако е отпред), посоченият/избраният град и градовете от последния маршрут
    const rect = canvas.getBoundingClientRect();
    camera.getWorldDirection(camDir);
    CITIES.forEach((c) => {
      tmp.copy(c.v); world.localToWorld(tmp);
      c.facing = tmp.clone().normalize().dot(camDir) < -0.15;
      const f = flash.get(c) || 0; if (f > 0) flash.set(c, f - dt);
      const show = c.facing && (c.home || f > 0 || c === hovered || c === selected);
      tmp.project(camera);
      c.sx = (tmp.x + 1) / 2 * rect.width; c.sy = (1 - tmp.y) / 2 * rect.height;
      c.label.style.left = `${c.sx}px`; c.label.style.top = `${c.sy}px`;
      c.label.style.opacity = show ? 1 : 0;
      c.label.classList.toggle('hot', c === hovered || c === selected);
    });
  }
  return { frame, canvas };
}
let globeVisible = true;
ScrollTrigger.create({ trigger: '#hero', start: 'top bottom', end: 'bottom top', onToggle: (s) => { globeVisible = s.isActive; } });

/* =========================================================
   3. ТЕХНОЛОГИИ
   ========================================================= */
const TECH = [
  { t: 'Облачни услуги', d: 'Файлове, програми и сървъри, които живеят в чужди центрове за данни и ги ползваш през интернет.', ex: ['Google Drive', 'iCloud', 'OneDrive'], ico: '<path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 9.5 4.25 4.25 0 0 0 7 18z"/>' },
  { t: 'Уеб приложения', d: 'Програми, които отваряш в браузъра, без да ги инсталираш. Работят на всяко устройство.', ex: ['Gmail', 'Google Docs', 'Canva'], ico: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/>' },
  { t: 'Интернет на нещата', d: 'Предмети със сензори, които сами изпращат данни: термостати, часовници, камери, коли.', ex: ['Смарт часовник', 'Умна крушка', 'Камера'], ico: '<circle cx="12" cy="12" r="3"/><path d="M5 12a7 7 0 0 1 14 0M2 12a10 10 0 0 1 20 0"/>' },
  { t: 'Стрийминг', d: 'Видео и музика, които се изпращат на малки парчета, докато ги гледаш, вместо да се свалят цели.', ex: ['YouTube', 'Spotify', 'Twitch'], ico: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/>' },
  { t: 'Съобщения и видеовръзка', d: 'Текст, глас и видео в реално време между хора на различни краища на света.', ex: ['Discord', 'Viber', 'Zoom'], ico: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 10h8M8 13h5"/>' },
  { t: 'Онлайн пазаруване и плащане', d: 'Магазини, банкиране и плащания, които разчитат на сигурна (криптирана) връзка.', ex: ['Онлайн магазини', 'Банково приложение', 'Плащане с телефон'], ico: '<path d="M4 6h16l-1.5 9h-13z"/><circle cx="8" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>' },
];
const techGrid = $('#techGrid');
TECH.forEach((x, i) => {
  const b = el('button', 'tcard'); b.type = 'button'; b.setAttribute('aria-expanded', 'false');
  b.innerHTML = `<span class="tnum">0${i + 1}</span><span class="ico"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${x.ico}</svg></span><h3></h3><p></p><span class="ex"></span><span class="more">Виж примери +</span>`;
  $('h3', b).textContent = x.t; $('p', b).textContent = x.d;
  x.ex.forEach((e) => $('.ex', b).append(el('span', '', e)));
  b.addEventListener('click', () => {
    const o = b.classList.toggle('open');
    b.setAttribute('aria-expanded', String(o));
    $('.more', b).textContent = o ? 'Скрий −' : 'Виж примери +';
    ScrollTrigger.refresh();
  });
  techGrid.append(b);
});

/* =========================================================
   4. ПЪТЯТ НА ЗАЯВКАТА
   ========================================================= */
const track = $('#journeyTrack'), svg = $('#journeySvg'), pathFg = $('#journeyPath'), pathBg = $('#journeyPathBg'), dot = $('#packetDot');
const stops = $$('.stop'), msCounter = $('#msCounter');
let pathLen = 0;
function buildPath() {
  const W = track.scrollWidth, H = track.offsetHeight;
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const tr = track.getBoundingClientRect();
  const pts = [[0, H / 2]];
  stops.forEach((s) => { const r = s.getBoundingClientRect(); pts.push([r.left - tr.left + r.width / 2, r.top - tr.top + r.height / 2]); });
  pts.push([W, H / 2]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i], [x2, y2] = pts[i + 1], mx = (x1 + x2) / 2;
    d += ` C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
  }
  pathFg.setAttribute('d', d); pathBg.setAttribute('d', d);
  pathLen = pathFg.getTotalLength();
  pathFg.style.strokeDasharray = pathLen;
  stops.forEach((s, i) => { s._x = pts[i + 1][0]; });
}
function pointAtX(x) {                     // пътят върви само надясно → двоично търсене по x
  let lo = 0, hi = pathLen;
  for (let k = 0; k < 22; k++) { const mid = (lo + hi) / 2; if (pathFg.getPointAtLength(mid).x < x) lo = mid; else hi = mid; }
  return lo;
}
function journeyUpdate(p, shift) {
  const x = window.innerWidth * 0.5 + p * shift;
  const L = pointAtX(x), pt = pathFg.getPointAtLength(L);
  pathFg.style.strokeDashoffset = pathLen - L;
  dot.setAttribute('transform', `translate(${pt.x},${pt.y})`);
  // активна спирка и брояч на милисекунди
  let idx = 0; stops.forEach((s, i) => { if (x >= s._x - 120) idx = i; });
  stops.forEach((s, i) => s.classList.toggle('active', i === idx));
  const a = stops[idx], b = stops[idx + 1];
  const msA = +a.dataset.ms, msB = b ? +b.dataset.ms : msA + 30;
  const f = b ? clamp((x - a._x) / (b._x - a._x)) : clamp((x - a._x) / 300);
  msCounter.textContent = `${Math.round(msA + (msB - msA) * f)} ms`;
}
const mmJ = gsap.matchMedia();
mmJ.add('(min-width: 861px) and (prefers-reduced-motion: no-preference)', () => {
  buildPath();
  const shift = () => track.scrollWidth - window.innerWidth;
  const tw = gsap.to(track, {
    x: () => -shift(), ease: 'none',
    scrollTrigger: {
      trigger: '#journey', start: 'top top', end: () => '+=' + shift() * 1.1, pin: true, scrub: 0.6, invalidateOnRefresh: true,
      onRefresh: () => buildPath(),
      onUpdate: (s) => journeyUpdate(s.progress, shift()),
    },
  });
  journeyUpdate(0, shift());
  // клик върху спирка → скрол точно до нея
  const goStop = (s) => {
    const st = tw.scrollTrigger; if (!st) return;
    const p = clamp((s._x - window.innerWidth * 0.5) / shift());
    const y = st.start + p * (st.end - st.start);
    lenis ? lenis.scrollTo(y, { duration: 1.1 }) : scrollTo({ top: y, behavior: 'smooth' });
  };
  stops.forEach((s) => { s.tabIndex = 0; s.onclick = () => goStop(s); s.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goStop(s); } }; });
  return () => { tw.scrollTrigger?.kill(); tw.kill(); gsap.set(track, { x: 0 }); };
});

/* =========================================================
   5. URL
   ========================================================= */
const urlInput = $('#urlInput'), urlParts = $('#urlParts'), urlExplain = $('#urlExplain'), urlLock = $('#urlLock');
const PART_INFO = {
  scheme: { cap: 'протокол', c: '#1736ff', fg: '#fff', h: 'Протокол', t: (v) => v === 'https' ? 'HTTPS означава, че връзката е криптирана. Никой по пътя не може да прочете какво изпращаш.' : v === 'http' ? 'HTTP без „s“ – връзката НЕ е криптирана. Не въвеждай пароли или данни за карта на такъв сайт.' : `Протокол „${v}“ – правилото, по което браузърът ще говори със сървъра.` },
  sep: { cap: '', c: '#e3e8ff', h: 'Разделител', t: () => '„://“ отделя протокола от адреса на сървъра.' },
  sub: { cap: 'поддомейн', c: '#9db2ff', h: 'Поддомейн', t: (v) => `„${v}“ е част от основния домейн. Собственикът може да създава колкото иска поддомейни, напр. за уроци, магазин или поща.` },
  domain: { cap: 'домейн', c: '#ff6b2c', h: 'Име на домейн', t: (v) => `„${v}“ е регистрираното име на сайта. Измамниците често сменят една буква тук, затова го проверявай внимателно.` },
  tld: { cap: 'TLD', c: '#ffd0b8', h: 'Домейн от първо ниво', t: (v) => `„.${v}“ е окончанието: .bg е за България, .com за компании, .org за организации. (.example е запазено само за примери.)` },
  port: { cap: 'порт', c: '#0a0f3d', fg: '#fff', h: 'Порт', t: (v) => `Порт ${v} е „вратата“ на сървъра. HTTPS обикновено ползва 443, HTTP – 80, затова портът рядко се пише.` },
  path: { cap: 'път', c: '#c9f2d8', h: 'Път', t: (v) => `„${v}“ е като папка и файл на сървъра – коя точно страница искаш.` },
  query: { cap: 'параметри', c: '#ffe58a', h: 'Параметри на заявката', t: (v) => `След „?“ идват настройки във вид ключ=стойност, разделени с „&“: ${v}. Сайтът ги чете, за да покаже точно това, което искаш.` },
  hash: { cap: 'фрагмент', c: '#f2c4ff', h: 'Фрагмент', t: (v) => `„#${v}“ показва място в страницата. Той изобщо не се изпраща до сървъра – използва се само от браузъра.` },
};
function explain(kind, val) {
  const info = PART_INFO[kind];
  urlExplain.className = 'url-explain';
  urlExplain.replaceChildren(el('h4', '', info.h), el('p', '', info.t(val)));
}
function renderUrl() {
  let raw = urlInput.value.trim(), u;
  try { u = new URL(raw); } catch { try { u = new URL('https://' + raw); raw = 'https://' + raw; } catch { u = null; } }
  urlParts.replaceChildren();
  if (!u || !u.hostname) {
    urlExplain.className = 'url-explain err';
    urlExplain.replaceChildren(el('h4', '', 'Това не прилича на адрес'), el('p', '', 'Опитай нещо като https://www.primer.example/stranica?x=1'));
    return;
  }
  const scheme = u.protocol.replace(':', '');
  urlLock.classList.toggle('insecure', scheme !== 'https');
  const labels = u.hostname.split('.');
  const parts = [['scheme', scheme], ['sep', '://']];
  if (labels.length > 2) parts.push(['sub', labels.slice(0, -2).join('.') + '.']);
  if (labels.length >= 2) parts.push(['domain', labels[labels.length - 2]], ['tld', '.' + labels[labels.length - 1]]);
  else parts.push(['domain', labels[0]]);
  const portMatch = raw.match(/^[a-z]+:\/\/[^/?#]+:(\d+)/i);
  if (portMatch) parts.push(['port', ':' + portMatch[1]]);
  if (u.pathname && u.pathname !== '/') parts.push(['path', decodeURIComponent(u.pathname)]);
  if (u.search) parts.push(['query', decodeURIComponent(u.search)]);
  if (u.hash) parts.push(['hash', decodeURIComponent(u.hash)]);
  parts.forEach(([k, v], i) => {
    const info = PART_INFO[k];
    const b = el('button', 'part'); b.type = 'button';
    b.style.setProperty('--c', info.c); if (info.fg) b.style.setProperty('--fg', info.fg);
    b.append(el('span', 'txt', v), el('span', 'cap', info.cap));
    const clean = k === 'sub' ? v.slice(0, -1) : k === 'tld' ? v.slice(1) : k === 'port' ? v.slice(1) : k === 'hash' ? v.slice(1) : k === 'query' ? [...u.searchParams].map(([a, c]) => `${a}=${c}`).join(', ') : v;
    const act = () => { $$('.part', urlParts).forEach((p) => p.classList.remove('on')); b.classList.add('on'); explain(k, clean); };
    b.addEventListener('click', act); b.addEventListener('mouseenter', act);
    urlParts.append(b);
    if (i === 0) act();
  });
  if (!RM) gsap.from(urlParts.children, { y: 14, autoAlpha: 0, stagger: 0.04, duration: 0.35, ease: 'power2.out' });
}
urlInput.addEventListener('input', renderUrl);
$$('.url-presets button').forEach((b) => b.addEventListener('click', () => { urlInput.value = b.dataset.url; renderUrl(); }));
renderUrl();

/* =========================================================
   6. ОБЛАК
   ========================================================= */
const LAYERS = ['Приложение', 'Данни', 'Среда за изпълнение', 'Междинен софтуер', 'Операционна система', 'Виртуализация', 'Сървъри', 'Съхранение', 'Мрежа'];
const MODELS = {
  onprem: { you: 9, t: 'Собствен сървър', d: 'Купуваш и поддържаш всичко сам: от кабелите и хардуера до самото приложение. Пълен контрол, но и пълна отговорност.', pizza: 'Като пица у дома: купуваш продуктите, месиш тестото и печеш във фурната си.', ex: 'Пример: сървърно помещение в училище или фирма' },
  iaas: { you: 5, t: 'IaaS', d: 'Infrastructure as a Service – наемаш виртуални сървъри, мрежа и място. Операционната система и всичко над нея са твоя грижа.', pizza: 'Като готово тесто от магазина: печеш и слагаш продуктите сам.', ex: 'Пример: Amazon EC2, Microsoft Azure Virtual Machines' },
  paas: { you: 2, t: 'PaaS', d: 'Platform as a Service – качваш само своя код и данни. Доставчикът се грижи за сървърите, системата и средата.', pizza: 'Като доставка на пица: избираш вкуса, а някой друг я пече.', ex: 'Пример: Google App Engine, Heroku' },
  saas: { you: 0, t: 'SaaS', d: 'Software as a Service – просто използваш готовата програма в браузъра. Всичко останало е на доставчика.', pizza: 'Като пица в ресторант: сядаш и ядеш, без да мислиш за нищо.', ex: 'Пример: Gmail, Google Docs, Microsoft 365' },
};
const stack = $('#stack');
LAYERS.forEach((l) => { const li = el('li'); li.append(el('span', '', l), el('span', 'who mono', '')); stack.append(li); });
function setModel(key) {
  const m = MODELS[key];
  $$('.cloud-tabs button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.model === key)));
  [...stack.children].forEach((li, i) => {
    const you = i < m.you;
    setTimeout(() => { li.className = you ? 'you' : 'prov'; $('.who', li).textContent = you ? 'ти' : 'доставчик'; }, RM ? 0 : (LAYERS.length - i) * 45);
  });
  $('#cloudTitle').textContent = m.t; $('#cloudText').textContent = m.d; $('#cloudPizza').textContent = m.pizza; $('#cloudEx').textContent = m.ex;
}
$$('.cloud-tabs button').forEach((b) => b.addEventListener('click', () => setModel(b.dataset.model)));
setModel('onprem');

/* =========================================================
   7. СКОРОСТ
   ========================================================= */
const NETS = [{ n: '3G', s: 5 }, { n: '4G', s: 40 }, { n: '5G', s: 300 }, { n: 'Оптика', s: 1000 }, { n: 'Твоят', s: 100, mine: true }];   // Mbit/s (примерни)
const race = $('#race'), sizeRange = $('#sizeRange'), sizeOut = $('#sizeOut');
let sizeMB = 5;
const fmtSize = (mb) => mb >= 1000 ? `${fmt(mb / 1000, mb >= 10000 ? 0 : 1)} GB` : `${fmt(mb, mb < 10 ? 1 : 0)} MB`;
const fmtTime = (s) => s < 1 ? `${fmt(s * 1000)} мс` : s < 60 ? `${fmt(s, s < 10 ? 1 : 0)} сек.` : s < 3600 ? `${fmt(s / 60, 1)} мин.` : `${fmt(s / 3600, 1)} ч.`;
NETS.forEach((n) => {
  const lane = el('div', 'lane' + (n.mine ? ' mine' : ''));
  const name = el('div', 'lane-name', n.n); n.small = el('small', '', `≈ ${fmt(n.s)} Mbit/s`); name.append(n.small);
  const bar = el('div', 'lane-bar'); bar.append(el('i'));
  lane.append(name, bar, el('div', 'lane-time', '—'));
  n.lane = lane; race.append(lane);
});
function setSize(mb, fromSlider) {
  sizeMB = mb; sizeOut.textContent = fmtSize(mb);
  if (!fromSlider) sizeRange.value = Math.round(Math.log10(mb) / 5 * 1000);
  $$('.files button').forEach((b) => b.classList.toggle('active', +b.dataset.mb === mb));
  NETS.forEach((n) => { $('.lane-time', n.lane).textContent = fmtTime(mb * 8 / n.s); });
  runRace();
}
let raceTl = null;
function runRace() {
  raceTl?.kill();
  const times = NETS.map((n) => sizeMB * 8 / n.s), maxT = Math.max(...times);
  raceTl = gsap.timeline();
  NETS.forEach((n, i) => {
    const bar = $('.lane-bar i', n.lane);
    n.lane.classList.remove('done');
    const dur = RM ? 0 : 0.5 + 4 * (Math.log10(times[i] + 1) / Math.log10(maxT + 1));   // логаритмична скала, за да се вижда разликата
    raceTl.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: dur, ease: 'none', onComplete: () => n.lane.classList.add('done') }, 0);
  });
}
sizeRange.addEventListener('input', () => {
  const mb = Math.pow(10, sizeRange.value / 1000 * 5);
  setSize(mb < 10 ? Math.round(mb * 10) / 10 : Math.round(mb), true);
});
$$('.files button').forEach((b) => b.addEventListener('click', () => setSize(+b.dataset.mb)));
$('#raceBtn').addEventListener('click', runRace);
// собствена скорост
const mySpeed = $('#mySpeed'), mine = NETS.find((n) => n.mine);
let mySpeedT = 0;
mySpeed.addEventListener('input', () => {
  const v = clamp(Math.round(+mySpeed.value || 0), 1, 10000);
  mine.s = v; mine.small.textContent = `${fmt(v)} Mbit/s`;
  $('.lane-time', mine.lane).textContent = fmtTime(sizeMB * 8 / v);
  clearTimeout(mySpeedT); mySpeedT = setTimeout(runRace, 350);
});
ScrollTrigger.create({ trigger: '#speed', start: 'top 60%', once: true, onEnter: () => setSize(5) });
NETS.forEach((n) => { $('.lane-time', n.lane).textContent = fmtTime(5 * 8 / n.s); });

/* =========================================================
   8. ИГРА С ПРОТОКОЛИ
   ========================================================= */
const PAIRS = [
  ['HTTPS', 'Зарежда уеб страници по криптирана, сигурна връзка.'],
  ['DNS', 'Превежда имената на сайтове в IP адреси.'],
  ['SMTP', 'Изпраща имейли от един сървър до друг.'],
  ['FTP', 'Прехвърля файлове между компютри (стар и некриптиран).'],
  ['WebSocket', 'Държи постоянна двупосочна връзка – за чатове и онлайн игри.'],
  ['MQTT', 'Лек протокол, с който малки IoT устройства изпращат данни.'],
];
const chipsBox = $('#chips'), slotsBox = $('#slots'), gameMsg = $('#gameMsg');
const game = { score: 0, tries: 0, picked: null };
const shuffle = (a) => { const c = [...a]; for (let i = c.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [c[i], c[j]] = [c[j], c[i]]; } return c; };
function newGame() {
  game.score = 0; game.tries = 0; game.picked = null;
  $('#gameScore').textContent = 0; $('#gameTries').textContent = 0; gameMsg.textContent = '';
  chipsBox.replaceChildren(...shuffle(PAIRS).map(([p]) => { const c = el('button', 'chip', p); c.type = 'button'; c.dataset.p = p; return c; }));
  slotsBox.replaceChildren(...shuffle(PAIRS).map(([p, d]) => { const s = el('button', 'slot'); s.type = 'button'; s.dataset.p = p; s.append(el('p', '', d), el('span', 'drop', 'пусни тук')); return s; }));
}
function attempt(chip, slot) {
  if (!chip || !slot || slot.classList.contains('ok')) return;
  game.tries++; $('#gameTries').textContent = game.tries;
  if (chip.dataset.p === slot.dataset.p) {
    game.score++; $('#gameScore').textContent = game.score;
    slot.classList.remove('bad'); slot.classList.add('ok'); $('.drop', slot).textContent = chip.dataset.p;
    chip.remove();
    gameMsg.textContent = game.score === PAIRS.length
      ? (game.tries === PAIRS.length ? 'Перфектно! Всичко от първия опит.' : `Готово! ${PAIRS.length} от ${PAIRS.length} с ${game.tries} опита.`)
      : `Вярно: ${chip.dataset.p}.`;
  } else {
    slot.classList.remove('bad'); void slot.offsetWidth; slot.classList.add('bad');
    setTimeout(() => slot.classList.remove('bad'), 900);
    gameMsg.textContent = `Не, ${chip.dataset.p} не е това. Опитай пак.`;
  }
  $$('.chip', chipsBox).forEach((c) => c.classList.remove('picked')); game.picked = null;
}
// влачене с показалец (мишка и пръст) + клик/докосване за избор
let drag = null;
chipsBox.addEventListener('pointerdown', (e) => {
  const chip = e.target.closest('.chip'); if (!chip) return;
  drag = { chip, x: e.clientX, y: e.clientY, ghost: null, moved: false };
  chip.setPointerCapture(e.pointerId);
});
chipsBox.addEventListener('pointermove', (e) => {
  if (!drag) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 6) {
    drag.moved = true;
    const r = drag.chip.getBoundingClientRect();
    drag.ghost = drag.chip.cloneNode(true); drag.ghost.classList.add('dragging');
    drag.ox = e.clientX - r.left; drag.oy = e.clientY - r.top;
    document.body.append(drag.ghost); drag.chip.style.opacity = 0.3;
  }
  if (drag.ghost) {
    drag.ghost.style.left = `${e.clientX - drag.ox}px`; drag.ghost.style.top = `${e.clientY - drag.oy}px`;
    const over = document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot');
    $$('.slot', slotsBox).forEach((s) => s.classList.toggle('hover', s === over && !s.classList.contains('ok')));
  }
});
chipsBox.addEventListener('pointerup', (e) => {
  if (!drag) return;
  const { chip, ghost, moved } = drag; drag = null;
  if (moved) {
    ghost.remove(); chip.style.opacity = '';
    $$('.slot', slotsBox).forEach((s) => s.classList.remove('hover'));
    attempt(chip, document.elementFromPoint(e.clientX, e.clientY)?.closest('.slot'));
  } else {
    const was = chip.classList.contains('picked');
    $$('.chip', chipsBox).forEach((c) => c.classList.remove('picked'));
    if (!was) { chip.classList.add('picked'); game.picked = chip; gameMsg.textContent = `Избра ${chip.dataset.p}. Сега докосни описание.`; } else game.picked = null;
  }
});
chipsBox.addEventListener('pointercancel', () => { if (drag?.ghost) drag.ghost.remove(); if (drag) drag.chip.style.opacity = ''; drag = null; });
slotsBox.addEventListener('click', (e) => { const s = e.target.closest('.slot'); if (s && game.picked) attempt(game.picked, s); });
$('#gameReset').addEventListener('click', newGame);
newGame();

/* =========================================================
   9. МАШИНА НА ВРЕМЕТО
   ========================================================= */
const EVENTS = [
  { y: 1969, date: '29 октомври 1969', t: 'Първото съобщение: „LO“', d: 'Студент в UCLA се опитва да изпрати думата „login“ до компютър в Станфордския изследователски институт по мрежата ARPANET. Системата блокира след „L“ и „O“, а час по-късно цялото съобщение минава.', src: ['UCLA, Леонард Клайнрок', 'https://www.lk.cs.ucla.edu/internet_first_words.html'] },
  { y: 1983, date: '1 януари 1983', t: 'Всички започват да говорят TCP/IP', d: 'Всички компютри в ARPANET едновременно сменят стария протокол NCP с TCP/IP. Затова денят често се смята за раждането на съвременния интернет.', src: ['CircleID', 'https://circleid.com/posts/20130101_30_years_ago_today_the_switch_to_tcp_ip/'] },
  { y: 1989, date: 'Март 1989', t: 'Идеята за уеба', d: 'Тим Бърнърс-Лий в CERN предлага система за свързване на документи чрез хипертекст. От нея по-късно се ражда World Wide Web.', src: ['CERN, Web at 30', 'https://web30.web.cern.ch/web-history.html'] },
  { y: 1990, date: 'Декември 1990', t: 'Първият сайт', d: 'В CERN вече работят HTML, HTTP и URL, първият уеб сървър, първият браузър и първият сайт – info.cern.ch.', src: ['История на уеба', 'https://en.wikipedia.org/wiki/History_of_the_World_Wide_Web'] },
  { y: 1993, date: '30 април 1993', t: 'Уебът става безплатен за всички', d: 'CERN пуска софтуера на уеба в публичното пространство. Същата година браузърът Mosaic прави уеба лесен за обикновените хора.', src: ['CERN, Web at 30', 'https://web30.web.cern.ch/web-history.html'] },
  { y: 1999, date: '1999', t: 'Интернет на нещата', d: 'Кевин Аштън използва израза „Internet of Things“ в презентация за Procter & Gamble – за предмети, които сами събират данни чрез сензори и RFID.', src: ['RFID Journal, Кевин Аштън', 'https://www.rfidjournal.com/expert-views/that-internet-of-things-thing/73881/'] },
  { y: 2006, date: '14 март 2006', t: 'Облакът под наем', d: 'Amazon Web Services пуска S3 – хранилище, което всеки разработчик може да наеме през интернет. През август идват и сървърите EC2.', src: ['AWS News Blog', 'https://aws.amazon.com/blogs/aws/twenty-years-of-amazon-s3-and-building-whats-next/'] },
  { y: 2019, date: '3 април 2019', t: 'Първата 5G мрежа за смартфони', d: 'Южна Корея пуска първата национална търговска 5G мрежа, а часове по-късно и Verizon в няколко американски града.', src: ['Reuters', 'https://www.reuters.com/article/us-southkorea-5g-idUSKCN1RF0MF'] },
  { y: 2025, date: '2025', t: '6 милиарда души онлайн', d: 'По оценка на ITU около 6 милиарда души – 74% от населението – използват интернет. 2,2 милиарда все още са офлайн.', src: ['ITU, Facts and Figures 2025', 'https://www.itu.int/en/mediacentre/Pages/PR-2025-11-17-facts-and-figures.aspx'] },
];
const yearRange = $('#yearRange'), yearBig = $('#yearBig'), ticks = $('#ticks'), yearCard = $('#yearCard');
EVENTS.forEach((ev, i) => { const b = el('button', '', String(ev.y)); b.type = 'button'; b.addEventListener('click', () => setYear(i)); ticks.append(b); });
let yearIdx = -1;
const yObj = { v: 1969 };
function setYear(i) {
  i = clamp(i, 0, EVENTS.length - 1); if (i === yearIdx) return;
  const ev = EVENTS[i], dir = i > yearIdx ? 1 : -1; yearIdx = i;
  yearRange.value = i;
  $$('button', ticks).forEach((b, k) => b.classList.toggle('on', k === i));
  gsap.to(yObj, { v: ev.y, duration: RM ? 0 : 0.6, ease: 'power3.out', onUpdate: () => { yearBig.textContent = Math.round(yObj.v); } });
  const fill = () => {
    $('#yearDate').textContent = ev.date; $('#yearTitle').textContent = ev.t; $('#yearText').textContent = ev.d;
    const s = $('#yearSrc'); s.textContent = `Източник: ${ev.src[0]}`; s.href = ev.src[1];
  };
  if (RM) return fill();
  gsap.timeline().to(yearCard, { x: -30 * dir, autoAlpha: 0, duration: 0.18, ease: 'power2.in', onComplete: fill })
    .fromTo(yearCard, { x: 30 * dir }, { x: 0, autoAlpha: 1, duration: 0.35, ease: 'power2.out' });
}
yearRange.addEventListener('input', () => setYear(+yearRange.value));
$('#prevYear').addEventListener('click', () => setYear(yearIdx - 1));
$('#nextYear').addEventListener('click', () => setYear(yearIdx + 1));
setYear(0);
let playT = null;
const playBtn = $('#playYears');
function stopPlay() { clearInterval(playT); playT = null; playBtn.textContent = '▶ Пусни историята'; playBtn.setAttribute('aria-pressed', 'false'); }
playBtn.addEventListener('click', () => {
  if (playT) return stopPlay();
  if (yearIdx >= EVENTS.length - 1) setYear(0);
  playBtn.textContent = '❚❚ Пауза'; playBtn.setAttribute('aria-pressed', 'true');
  playT = setInterval(() => { if (yearIdx >= EVENTS.length - 1) return stopPlay(); setYear(yearIdx + 1); }, 2600);
});
['#prevYear', '#nextYear'].forEach((id) => $(id).addEventListener('click', stopPlay));
yearRange.addEventListener('pointerdown', stopPlay);
$('.time-machine').addEventListener('keydown', (e) => {
  if (e.target === yearRange) return;
  if (e.key === 'ArrowRight') { stopPlay(); setYear(yearIdx + 1); }
  if (e.key === 'ArrowLeft') { stopPlay(); setYear(yearIdx - 1); }
});

/* =========================================================
   10. СВЕТЪТ ОНЛАЙН
   ========================================================= */
const dots = $('#dots'), dotTip = $('#dotTip');
for (let i = 0; i < 100; i++) {
  const d = el('i'); d.dataset.on = i < 74 ? '1' : '0';
  const show = () => { dotTip.textContent = `${i + 1}-ва точка: ${d.dataset.on === '1' ? 'онлайн' : 'офлайн'} · 1% ≈ 80 млн. души`; $$('i', dots).forEach((x) => x.classList.remove('hot')); d.classList.add('hot'); };
  d.addEventListener('mouseenter', show); d.addEventListener('click', show);
  dots.append(d);
}
dots.addEventListener('mouseleave', () => { dotTip.textContent = '74 онлайн · 26 офлайн'; $$('i', dots).forEach((x) => x.classList.remove('hot')); });
const allDots = $$('i', dots);
if (RM) allDots.forEach((d) => d.classList.toggle('on', d.dataset.on === '1'));
else ScrollTrigger.create({
  trigger: '#world', start: 'top 70%', end: 'center 50%', scrub: true,
  onUpdate: (s) => { const n = Math.round(s.progress * 74); allDots.forEach((d, i) => d.classList.toggle('on', i < n)); },
});

/* =========================================================
   11. КОНТАКТ — съобщението като пакет
   ========================================================= */
// >>> СМЕНИ ТУК с вашия имейл <<<
const CONTACT_EMAIL = 'ekip.paket@example.com';
const toastEl = $('#toast');
let toastT = 0;
function toast(msg) { toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('show'), 2200); }
async function copy(text, okMsg) {
  try { await navigator.clipboard.writeText(text); toast(okMsg); }
  catch { const t = el('textarea'); t.value = text; document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); toast(okMsg); }
}
const form = $('#contactForm'), cName = $('#cName'), cEmail = $('#cEmail'), cMsg = $('#cMsg');
const MSS = 1460;   // толкова байта данни побират обикновено в един TCP пакет (Ethernet)
const enc = new TextEncoder();
$('#pvTo').textContent = CONTACT_EMAIL;
$('#copyEmail').textContent = `${CONTACT_EMAIL}  ⧉`;
$('#copyEmail').addEventListener('click', () => copy(CONTACT_EMAIL, 'Имейлът е копиран'));
const RULES = {
  cName: (v) => v.trim().length < 2 ? 'Напиши поне 2 букви.' : '',
  cEmail: (v) => !v.trim() ? 'Напиши имейл, за да можем да ти отговорим.' : /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? '' : 'Това не прилича на имейл – провери за „@“ и точка.',
  cMsg: (v) => v.trim().length < 10 ? `Още ${10 - v.trim().length} символа – напиши поне едно изречение.` : '',
};
const touched = new Set();
function check(input, force) {
  const msg = RULES[input.id](input.value), f = input.closest('.field');
  const show = force || touched.has(input.id);
  f.classList.toggle('bad', show && !!msg); f.classList.toggle('ok', !msg && input.value.trim() !== '');
  $(`.err[data-for="${input.id}"]`, form).textContent = show ? msg : '';
  return !msg;
}
const topicVal = () => $('input[name=topic]:checked', form).value;
function buildBody() {
  return `${cMsg.value.trim()}\n\n— ${cName.value.trim()} (${cEmail.value.trim()})`;
}
let lastPk = -1;
function updatePacket() {
  const bytes = enc.encode(buildBody()).length, chars = cMsg.value.length, pk = Math.max(1, Math.ceil(bytes / MSS));
  $('#pvFrom').textContent = cEmail.value.trim() || '—';
  $('#pvTopic').textContent = topicVal();
  $('#pvChars').textContent = fmt(chars);
  $('#pvBytes').textContent = `${fmt(bytes)} байта`;
  $("#cCount").textContent = `${chars} / 2000`; $("#cCount").classList.toggle("near", chars > 1800);
  const box = $('#pvPackets');
  if (pk !== lastPk || !box.children.length) {
    box.replaceChildren();
    for (let i = 0; i < 3; i++) { const b = el('i', i < pk ? '' : 'empty'); b.append(el('b')); box.append(b); }
    if (lastPk !== -1 && pk > lastPk && !RM) gsap.from(box.children[pk - 1], { scale: 0.3, duration: 0.4, ease: 'back.out(2)' });
    lastPk = pk;
  }
  // запълване на последния пакет
  [...box.children].forEach((b, i) => { const fill = i < pk - 1 ? 1 : i === pk - 1 ? ((bytes - (pk - 1) * MSS) / MSS) : 0; b.firstChild.style.height = `${Math.round(clamp(fill) * 100)}%`; });
  $('#pvNote').textContent = pk === 1
    ? `Съобщението се побира в 1 пакет (до ${fmt(MSS)} байта данни). Всяка буква на кирилица заема 2 байта, а на латиница – 1.`
    : `Съобщението е ${fmt(bytes)} байта, затова ще пътува в ${pk} пакета. Получателят ги сглобява обратно в правилния ред.`;
}
[cName, cEmail, cMsg].forEach((i) => {
  i.addEventListener('input', () => { check(i); updatePacket(); });
  i.addEventListener('blur', () => { if (i.value) touched.add(i.id); check(i); });
});
$$('input[name=topic]', form).forEach((r) => r.addEventListener('change', updatePacket));
updatePacket();
const sent = $('#sent');
let mailHref = '#';
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const ok = [cName, cEmail, cMsg].map((i) => { touched.add(i.id); return check(i, true); });
  if (ok.includes(false)) {
    const b = $('#sendBtn'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    [cName, cEmail, cMsg][ok.indexOf(false)].focus();
    toast('Провери полетата в червено');
    return;
  }
  const subject = `[Пакет] ${topicVal()} от ${cName.value.trim()}`;
  mailHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(buildBody())}`;
  $('#mailLink').href = mailHref;
  $('#sentName').textContent = cName.value.trim().split(' ')[0];
  sent.hidden = false;
  const pk = $('.sent-pk', sent), track = $('.sent-track', sent);
  if (!RM) {
    gsap.fromTo(sent, { autoAlpha: 0, scale: 0.97 }, { autoAlpha: 1, scale: 1, duration: 0.4, ease: 'power2.out' });
    gsap.fromTo(pk, { x: 0, rotate: 0 }, { x: () => track.clientWidth - pk.offsetWidth, rotate: 360, duration: 1.4, ease: 'power2.inOut', delay: 0.2 });
  }
  setTimeout(() => { location.href = mailHref; }, RM ? 0 : 1500);
});
$('#copyMsg').addEventListener('click', () => copy(`До: ${CONTACT_EMAIL}\nТема: [Пакет] ${topicVal()}\n\n${buildBody()}`, 'Съобщението е копирано'));
$('#newMsg').addEventListener('click', () => {
  form.reset(); touched.clear(); sent.hidden = true;
  $$('.field', form).forEach((f) => f.classList.remove('bad', 'ok')); $$('.err', form).forEach((x) => { x.textContent = ''; });
  updatePacket(); cName.focus();
});

/* =========================================================
   12. ДРЕБНИ ВЗАИМОДЕЙСТВИЯ
   ========================================================= */
// лента за напредък в менюто
const prog = el('span', 'nav-progress'); $('.nav').append(prog);
ScrollTrigger.create({ start: 0, end: 'max', onUpdate: (s) => { prog.style.transform = `scaleX(${s.progress.toFixed(4)})`; } });
// наклон на картите и „магнитни“ бутони (само с мишка)
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !RM) {
  $$('.tcard').forEach((c) => {
    c.addEventListener('pointerenter', () => { c.style.transition = 'box-shadow 0.3s, background 0.3s'; });
    c.addEventListener('pointermove', (e) => {
      const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      gsap.to(c, { rotateY: x * 8, rotateX: -y * 8, y: -4, transformPerspective: 700, duration: 0.4, ease: 'power2.out' });
    });
    c.addEventListener('pointerleave', () => gsap.to(c, { rotateY: 0, rotateX: 0, y: 0, duration: 0.6, ease: 'power3.out' }));
  });
  $$('.btn').forEach((b) => {
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.18, y: (e.clientY - r.top - r.height / 2) * 0.25, duration: 0.3 }); });
    b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.5, ease: 'elastic.out(1, 0.5)' }));
  });
}

/* Плавно появяване */
const reveals = $$('.sec-head, .tcard, .url-box, .cloud-ui, .speed-ui, .game, .time-machine, .world-grid, .contact-grid');
reveals.forEach((n) => n.classList.add('reveal'));
const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.12 });
reveals.forEach((n) => io.observe(n));

/* Главен цикъл */
let last = performance.now();
gsap.ticker.add(() => {
  const now = performance.now(), dt = Math.min((now - last) / 1000, 0.05); last = now;
  if (globe && globeVisible) globe.frame(dt);
});
addEventListener('load', () => { ScrollTrigger.sort(); ScrollTrigger.refresh(); });
