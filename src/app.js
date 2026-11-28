import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/BufferGeometryUtils.js';
import { stage, damp, clamp, lerp, smoothstep, ease, canvasTex, rng, noise2, calm, coarse, webglOK } from 'kit';

const { $, $$, toast } = window.Demo;

/* ---------------- data ---------------- */
const TRAILERS = [
  { id: 'inloader', name: 'Inloader per vetro', short: 'Inloader', spec: [['Lastre fino a', '6 × 3,21 m'], ['Portata', '25 t'], ['Carico', 'senza muletto']], for: 'Vetro piano su cavalletti, dalla vetreria al trasformatore. Esiste anche in versione intermodale, che sale sul treno.' },
  { id: 'centinato', name: 'Centinato', short: 'Centinato', spec: [['Lunghezza', '13,6 m'], ['Bancali', '33 EPAL'], ['Portata', '24 t']], for: 'Carichi completi e parziali. Teli scorrevoli sui lati e tetto apribile per caricare anche dall’alto.' },
  { id: 'mega', name: 'Megavolume', short: 'Megavolume', spec: [['Volume', '100 m³'], ['Altezza interna', '3 m'], ['Bancali', '33 EPAL']], for: 'Merce leggera e ingombrante: imballi, isolanti, componenti d’arredo e automotive.' },
  { id: 'cassa', name: 'Cassa mobile', short: 'Cassa mobile', spec: [['Lunghezza', '13,6 m'], ['Sul treno', 'con la gru'], ['Altezze', 'varie']], for: 'Per il trasporto combinato strada e rotaia: la cassa passa dal camion al carro senza aprire il carico.' },
];
const TR_ICON = [
  '<svg viewBox="0 0 64 22" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 4h4v14H2zM8 4h54v4M8 18h54M12 8l6 10M18 8l-6 10M26 8l6 10M32 8l-6 10" /><circle cx="50" cy="19.5" r="2"/><circle cx="56" cy="19.5" r="2"/></svg>',
  '<svg viewBox="0 0 64 22" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="60" height="13" rx="1"/><path d="M14 3v13M26 3v13M38 3v13M50 3v13"/><circle cx="48" cy="19" r="2.2"/><circle cx="55" cy="19" r="2.2"/></svg>',
  '<svg viewBox="0 0 64 22" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="1" width="60" height="17" rx="1"/><path d="M14 1v17M26 1v17M38 1v17M50 1v17"/><circle cx="49" cy="20" r="1.6"/><circle cx="55" cy="20" r="1.6"/></svg>',
  '<svg viewBox="0 0 64 22" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="60" height="13"/><path d="M6 3v13M10 3v13M14 3v13M18 3v13M22 3v13M26 3v13M30 3v13M34 3v13M38 3v13M42 3v13M46 3v13M50 3v13M54 3v13M58 3v13" stroke-width="1"/><circle cx="48" cy="19" r="2.2"/><circle cx="55" cy="19" r="2.2"/></svg>',
];
// name, country, lat, lon
const CITIES = [
  ['Cuneo', 'IT', 44.384, 7.543], ['Torino', 'IT', 45.07, 7.686], ['Milano', 'IT', 45.464, 9.19], ['Verona', 'IT', 45.438, 10.992], ['Bologna', 'IT', 44.494, 11.343], ['Roma', 'IT', 41.902, 12.496], ['Bari', 'IT', 41.117, 16.872],
  ['Lione', 'FR', 45.764, 4.835], ['Parigi', 'FR', 48.857, 2.352], ['Barcellona', 'ES', 41.385, 2.173], ['Madrid', 'ES', 40.417, -3.704],
  ['Charleroi', 'BE', 50.411, 4.444], ['Anversa', 'BE', 51.219, 4.402], ['Colonia', 'DE', 50.938, 6.96], ['Monaco di Baviera', 'DE', 48.135, 11.582], ['Amburgo', 'DE', 53.551, 9.994],
  ['Poznań', 'PL', 52.406, 16.925], ['Varsavia', 'PL', 52.23, 21.012], ['Teplice', 'CZ', 50.64, 13.825], ['Praga', 'CZ', 50.075, 14.438], ['Cluj-Napoca', 'RO', 46.771, 23.624], ['Bucarest', 'RO', 44.427, 26.103],
];
const RAIL_OK = new Set(['IT', 'BE', 'DE', 'FR', 'PL', 'CZ']);
// CO2 corridors: label, road km, share of the trip on rail
const ROUTES = [['Cuneo → Charleroi', 1060, 0.82], ['Torino → Anversa', 1080, 0.8], ['Novara → Colonia', 900, 0.78], ['Verona → Poznań', 1250, 0.84], ['Cuneo → Teplice', 1150, 0.76]];
const JOBS = [['Autista professionale', 'Asti, Italia'], ['HGV Driver (Class 1)', 'Goole, Regno Unito'], ['Şofer de camion', 'Cluj-Napoca, Romania'], ['Řidič kamionu', 'Teplice, Repubblica Ceca']];
// shipment bar: state per stop and km at each stop boundary
const STATES = ['In carico a Cuneo', 'In viaggio verso il terminal', 'Al terminal, sale sul treno', 'In treno verso il Belgio', 'Nel magazzino di Charleroi', 'Consegnata al cliente'];
const KM = [0, 0, 162, 162, 1048, 1060, 1074];

const grp = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
const R2 = Math.PI / 180;
function gcKm(a, b) {
  const la1 = a[2] * R2, lo1 = a[3] * R2, la2 = b[2] * R2, lo2 = b[3] * R2;
  return 2 * 6371 * Math.asin(Math.sqrt(Math.sin((la2 - la1) / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin((lo2 - lo1) / 2) ** 2));
}

const S = { tr: 0 };
const onTrailer = [];
function setTrailer(i) { if (i === S.tr) return; S.tr = i; paintTrailer(); onTrailer.forEach((f) => f(i)); }

/* ---------------- page ---------------- */
const head = $('#head');
const secs = $$('[data-shot]');
let anchors = [];
const measure = () => { anchors = secs.map((s, i) => (i === 0 ? 0 : s.getBoundingClientRect().top + scrollY - innerHeight * 0.25)); };
measure(); addEventListener('resize', measure); new ResizeObserver(measure).observe(document.body);
function shotAt() {
  const y = scrollY; let i = 0;
  while (i < anchors.length - 2 && y >= anchors[i + 1]) i++;
  const fr = clamp((y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i]), 0, 1);
  return { i, fr, hold: smoothstep(0.42, 1, fr), J: i + fr };
}

const bolla = $('#bolla'), blState = $('#blState'), blKm = $('#blKm'), blFill = $('#blFill'), stops = $$('[data-stop]');
let lastKm = -1, lastStop = -1;
function onScroll() {
  head.classList.toggle('solid', scrollY > 60);
  const { i, J } = shotAt();
  const dk = secs[Math.min(secs.length - 1, Math.round(J))]?.classList.contains('dk');
  head.classList.toggle('dark', !!dk); bolla.classList.toggle('dark', !!dk);
  // journey: chapters 1..6 are the six stops
  const j = clamp(J - 1, 0, 5.999), s = Math.floor(j), f = j - s;
  const km = J < 1 ? 0 : lerp(KM[s], KM[s + 1], smoothstep(0.1, 0.9, f));
  const stop = J < 0.6 ? -1 : Math.min(5, Math.floor(j + 0.15));
  if (Math.round(km) !== lastKm) { lastKm = Math.round(km); blKm.textContent = `${grp(km)} km`; }
  if (stop !== lastStop) {
    lastStop = stop;
    blState.textContent = stop < 0 ? 'In attesa di carico' : STATES[stop];
    stops.forEach((li, k) => { li.classList.toggle('done', k <= stop); li.classList.toggle('on', k === stop); });
  }
  blFill.style.width = `${clamp(j / 5, 0, 1) * 100}%`;
  bolla.classList.toggle('away', i >= 8 && innerWidth < 760);
}
addEventListener('scroll', onScroll, { passive: true }); onScroll();

/* trailer picker */
const trSel = $('#trSel');
trSel.innerHTML = TRAILERS.map((t, i) => `<button type="button" role="radio" data-tr="${i}" aria-checked="false">${TR_ICON[i]}${t.short}</button>`).join('');
function paintTrailer() {
  const t = TRAILERS[S.tr];
  $$('[data-tr]').forEach((b) => { const on = +b.dataset.tr === S.tr; b.setAttribute('aria-checked', String(on)); b.tabIndex = on ? 0 : -1; });
  $('#trName').innerHTML = `${t.name}`;
  $('#trList').innerHTML = t.spec.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('#trFor').textContent = t.for;
}
trSel.addEventListener('click', (e) => { const b = e.target.closest('[data-tr]'); if (b) setTrailer(+b.dataset.tr); });
trSel.addEventListener('keydown', (e) => {
  const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
  e.preventDefault(); setTrailer((S.tr + d + 4) % 4); trSel.querySelector(`[data-tr="${S.tr}"]`).focus();
});
paintTrailer();

/* CO2 */
const coRoute = $('#coRoute'), coN = $('#coN');
coRoute.innerHTML = ROUTES.map((r, i) => `<option value="${i}">${r[0]}</option>`).join('');
function co2() {
  const [, km, share] = ROUTES[+coRoute.value], n = +coN.value, t = 24, trips = n * 52;
  const road = t * km * 62, inter = t * (km * (1 - share) * 62 + km * share * 1.08 * 22); // grams per trip
  $('#coNOut').textContent = n;
  $('#coT').textContent = `${grp(((road - inter) * trips) / 1e6)} t`;
  $('#coKm').textContent = `${grp(km * share * trips)} km`;
}
coRoute.addEventListener('change', co2); coN.addEventListener('input', co2); co2();

/* tracking */
const fmtD = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
$('#track').addEventListener('submit', (e) => {
  e.preventDefault();
  const code = $('#tkCode').value.trim().toUpperCase() || 'LN-24817';
  if (!/^LN-?\d{3,7}$/.test(code)) { $('#tkList').innerHTML = '<li class="next"><time>—</time><span>Codice non trovato. Il codice è sulla conferma d’ordine e inizia con LN, per esempio LN-24817.</span></li>'; return; }
  const now = new Date(), d = (k, h) => { const x = new Date(now); x.setDate(x.getDate() + k); return `${fmtD(x)} ${h}`; };
  const ev = [[d(-3, '07:40'), 'Ritirata in vetreria a Cuneo'], [d(-3, '11:05'), 'Arrivata al terminal, caricata sul treno'], [d(-2, '18:30'), 'Arrivata al terminal di Charleroi'], [d(-1, '08:15'), 'In magazzino, controllo qualità superato']];
  $('#tkList').innerHTML = ev.map(([t, s]) => `<li><time>${t}</time><span>${s}</span></li>`).join('') + `<li class="next"><time>${d(0, '14:00')}</time><span>Consegna prevista · esempio per ${code.replace(/^LN-?/, 'LN-')}</span></li>`;
});

/* quote */
const qFrom = $('#qFrom'), qTo = $('#qTo'), qKind = $('#qKind');
const opts = CITIES.map((c, i) => `<option value="${i}">${c[0]}</option>`).join('');
qFrom.innerHTML = opts; qTo.innerHTML = opts; qFrom.value = '0'; qTo.value = '11';
let rush = 0;
function quote(user) {
  const a = CITIES[+qFrom.value], b = CITIES[+qTo.value], kind = +qKind.value;
  if (a === b) { $('#qKm').textContent = '—'; $('#qTr').textContent = '—'; $('#qMode').textContent = 'Scegli due città diverse'; $('#qDays').textContent = '—'; return; }
  const km = gcKm(a, b) * 1.22 + 15;
  const rail = !rush && km > 650 && RAIL_OK.has(a[1]) && RAIL_OK.has(b[1]) && a[1] !== b[1] && kind !== 4;
  const tr = kind === 0 ? 0 : kind === 3 ? 2 : rail ? 3 : 1;
  let days = rush ? Math.max(1, Math.ceil(km / 1150)) : Math.max(1, Math.ceil(km / 640)) + (rail ? 1 : 0) + (kind === 2 ? 1 : 0);
  $('#qKm').textContent = `${grp(Math.round(km / 10) * 10)} km`;
  $('#qTr').textContent = TRAILERS[tr].name + (kind === 4 ? ' ADR' : '');
  $('#qMode').textContent = rail ? 'Strada e treno' : km > 900 && rush ? 'Strada, doppio autista' : 'Solo strada';
  $('#qDays').textContent = rush && km <= 1150 ? 'Entro 24 ore' : `${days} ${days === 1 ? 'giorno' : 'giorni'} lavorativi`;
  if (user) setTrailer(tr);
}
[qFrom, qTo, qKind].forEach((el) => el.addEventListener('change', () => quote(true)));
$('#qSwap').addEventListener('click', () => { const v = qFrom.value; qFrom.value = qTo.value; qTo.value = v; quote(true); });
$$('[data-rush]').forEach((b) => b.addEventListener('click', () => { rush = +b.dataset.rush; $$('[data-rush]').forEach((x) => x.setAttribute('aria-checked', String(x === b))); quote(true); }));
$('#qf').addEventListener('submit', (e) => e.preventDefault());
quote(false);
$('#ask').addEventListener('submit', (e) => {
  e.preventDefault();
  const co = $('#aCo'), mail = $('#aMail');
  if (!co.value.trim()) { co.focus(); toast('Scrivi il nome dell’azienda.'); return; }
  if (!/^\S+@\S+\.\S+$/.test(mail.value.trim())) { mail.focus(); toast('Controlla l’indirizzo email.'); return; }
  const done = $('#done');
  done.textContent = `Grazie. Il preventivo per ${CITIES[+qFrom.value][0]} → ${CITIES[+qTo.value][0]} arriverebbe a ${mail.value.trim()} entro un giorno lavorativo. È una demo: nessun dato è stato inviato o salvato.`;
  done.hidden = false; e.target.reset();
});

/* jobs */
$('#jobs').innerHTML = JOBS.map(([t, l], i) => `<li><b>${t}</b><span>${l}</span><button type="button" data-job="${i}" aria-pressed="false">Candidati</button></li>`).join('');
$('#jobs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-job]'); if (!b) return;
  b.setAttribute('aria-pressed', 'true'); b.textContent = 'Inviata';
  toast(`<b>Candidatura demo</b> · ${JOBS[+b.dataset.job][0]}: nessun dato è stato inviato.`);
});

/* ---------------- 3D ---------------- */
const canvas = $('#gl');
if (!webglOK()) { canvas.remove(); } else {
  const go = () => { try { scene3d(); } catch (err) { console.error(err); canvas.remove(); } };
  (document.fonts && document.fonts.load ? document.fonts.load('800 100px Archivo').catch(() => {}) : Promise.resolve()).then(go);
}

function scene3d() {
  const small = innerWidth < 760;
  const st = stage(canvas, { host: canvas, fov: coarse ? 40 : 32, near: 0.5, far: 7000, exposure: 1.0, always: true, shadows: true, envIntensity: 0.55, dprMax: coarse ? 1.5 : 1.75 });
  const { renderer, scene, camera } = st;
  scene.fog = new THREE.Fog(0xdfe6e3, 200, 2000);

  /* ---------- sky ---------- */
  const U = { uTop: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSun: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color() }, uNight: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(5000, 40, 20), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform vec3 uTop, uHor, uSun, uSunCol; uniform float uNight; varying vec3 vW;
      void main(){ vec3 d = normalize(vW - cameraPosition); float y = d.y;
        vec3 col = mix(uHor, uTop, pow(clamp(y, 0.0, 1.0), 0.5));
        float s = max(dot(d, normalize(uSun)), 0.0);
        col += uSunCol * (pow(s, 900.0) * 6.0 + pow(s, 12.0) * 0.25);
        vec3 q = floor(d * 260.0); float h = fract(sin(dot(q, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        vec3 f = fract(d * 260.0) - 0.5;
        col += vec3(step(0.997, h) * smoothstep(0.25, 0.0, length(f.xy))) * smoothstep(0.6, 1.0, uNight) * smoothstep(0.05, 0.3, y);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -2; scene.add(sky);

  const sun = new THREE.DirectionalLight(0xffffff, 3);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06;
  scene.add(sun, sun.target);
  const hemi = new THREE.HemisphereLight(0xdfe9f2, 0x6d7a5c, 1.1); scene.add(hemi);
  const head1 = new THREE.SpotLight(0xfff1d6, 0, 90, 0.42, 0.55, 1.3); scene.add(head1, head1.target);

  // time of day: k, sky top, horizon (= fog), sun colour, sun intensity, elevation°, azimuth, hemi
  const KEYS = [
    [0.0, '#8fb3d3', '#e4e9e3', '#fff0d8', 2.6, 20, -0.9, 1.0],
    [0.35, '#6f9fcf', '#dde6e8', '#ffffff', 3.1, 50, -0.2, 1.1],
    [0.66, '#7d9cc2', '#e8e0cf', '#ffe2bd', 2.7, 24, 0.6, 1.0],
    [0.8, '#4e5d86', '#e3ae86', '#ffa86b', 1.9, 6, 1.0, 0.75],
    [0.9, '#1d2747', '#7e6170', '#ff8655', 0.6, 0.5, 1.2, 0.4],
    [1.0, '#050a17', '#151d31', '#9fb4ff', 0.35, 38, 2.4, 0.22],
  ].map((r) => ({ k: r[0], top: new THREE.Color(r[1]), hor: new THREE.Color(r[2]), sun: new THREE.Color(r[3]), si: r[4], el: r[5] * R2, az: r[6], hemi: r[7] }));
  const night = { v: 0 };
  function tod(k) {
    let i = 0; while (i < KEYS.length - 2 && k > KEYS[i + 1].k) i++;
    const A = KEYS[i], B = KEYS[i + 1], t = smoothstep(A.k, B.k, k);
    U.uTop.value.copy(A.top).lerp(B.top, t); U.uHor.value.copy(A.hor).lerp(B.hor, t);
    scene.fog.color.copy(U.uHor.value);
    U.uSunCol.value.copy(A.sun).lerp(B.sun, t);
    const el = lerp(A.el, B.el, t), az = lerp(A.az, B.az, t);
    U.uSun.value.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    sun.color.copy(U.uSunCol.value); sun.intensity = lerp(A.si, B.si, t);
    hemi.intensity = lerp(A.hemi, B.hemi, t);
    hemi.color.copy(U.uTop.value).lerp(U.uHor.value, 0.5);
    night.v = smoothstep(0.82, 0.97, k); U.uNight.value = night.v;
    scene.environmentIntensity = 0.55 * (1 - night.v * 0.85);
  }

  /* ---------- materials ---------- */
  const mat = (c, r = 0.7, m = 0, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
  const MT = {
    paint: new THREE.MeshPhysicalMaterial({ color: '#00703c', roughness: 0.38, metalness: 0.15, clearcoat: 0.7, clearcoatRoughness: 0.2 }),
    paintDk: mat('#0b4a2a', 0.5, 0.1),
    white: mat('#eef0ed', 0.55), grey: mat('#9aa19d', 0.7), steel: mat('#5b625e', 0.55, 0.4), dark: mat('#1d2220', 0.75),
    chrome: mat('#d5d9da', 0.22, 1), tyre: mat('#161817', 0.92), rim: mat('#b8bdbc', 0.4, 0.7),
    win: mat('#0f1a16', 0.12, 0.6), amber: mat('#f2b100', 0.5, 0.1), red: mat('#a3221c', 0.5),
    lamp: new THREE.MeshStandardMaterial({ color: '#fff7e6', emissive: '#fff1cf', emissiveIntensity: 0.2, roughness: 0.3 }),
    tail: new THREE.MeshStandardMaterial({ color: '#7a1410', emissive: '#ff2a1a', emissiveIntensity: 0.1 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#8fd3b8', roughness: 0.08, metalness: 0.05, transparent: true, opacity: 0.55, depthWrite: false, clearcoat: 1 }),
    glassEdge: mat('#4fae8c', 0.2, 0.1),
    concrete: mat('#c9ccc6', 0.95), asphalt: mat('#4a4f4c', 0.95), ballast: mat('#7c7569', 1), sleeper: mat('#6b665e', 0.95), rail: mat('#8b8f92', 0.35, 0.8),
    clad: mat('#e2e5e1', 0.75), cladDk: mat('#aeb5b0', 0.8), solar: mat('#1e2a45', 0.3, 0.4), loco: mat('#30363a', 0.5, 0.3), locoNose: mat('#c9cdc9', 0.5, 0.2),
    trunk: mat('#5a4a38', 1), smoke: new THREE.MeshBasicMaterial({ color: '#f3f4f2', transparent: true, opacity: 0.5, depthWrite: false }),
  };
  // wordmark curtains
  const word = (bg, fg, band) => canvasTex(2048, 384, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(0,0,0,.07)'; for (let x = 0; x < w; x += 64) g.fillRect(x, 0, 3, h);
    g.fillStyle = 'rgba(255,255,255,.05)'; for (let x = 30; x < w; x += 64) g.fillRect(x, 0, 2, h);
    if (band) { g.fillStyle = band; g.fillRect(0, h - 58, w, 26); }
    g.save(); g.translate(w * 0.5, h * 0.53); g.transform(1, 0, -0.18, 1, 0, 0);
    g.font = '900 210px Archivo, Arial Black, sans-serif'; try { g.fontStretch = 'expanded'; } catch (e) { /* older browsers */ }
    g.letterSpacing = '6px'; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LANNUTTI', 0, 0); g.restore();
  });
  MT.curtain = new THREE.MeshStandardMaterial({ map: word('#00703c', '#ffffff'), roughness: 0.75 });
  MT.curtainW = new THREE.MeshStandardMaterial({ map: word('#eef0ed', '#00703c', '#00703c'), roughness: 0.75 });
  MT.boxSide = new THREE.MeshStandardMaterial({ map: canvasTex(1024, 256, (g, w, h) => {
    g.fillStyle = '#cfd5d2'; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = x % 32 ? 'rgba(0,0,0,.09)' : 'rgba(255,255,255,.25)'; g.fillRect(x, 0, 6, h); }
    g.fillStyle = '#00703c'; g.fillRect(0, h * 0.68, w, h * 0.12);
    g.save(); g.translate(w * 0.5, h * 0.42); g.transform(1, 0, -0.18, 1, 0, 0); g.font = '900 96px Archivo, Arial Black, sans-serif'; g.fillStyle = '#00703c'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LANNUTTI', 0, 0); g.restore();
  }), roughness: 0.6, metalness: 0.2 });
  MT.door = new THREE.MeshStandardMaterial({ map: canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = '#00703c'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w / 2, h / 2); g.transform(1, 0, -0.18, 1, 0, 0); g.font = '900 34px Archivo, Arial Black, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LANNUTTI', 0, 0); g.restore();
  }), roughness: 0.4, metalness: 0.1 });
  MT.facade = new THREE.MeshStandardMaterial({ map: canvasTex(2048, 256, (g, w, h) => {
    g.fillStyle = '#00703c'; g.fillRect(0, 0, w, h);
    g.save(); g.translate(w * 0.5, h * 0.52); g.transform(1, 0, -0.18, 1, 0, 0); g.font = '900 150px Archivo, Arial Black, sans-serif'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('LANNUTTI', 0, 0); g.restore();
  }), roughness: 0.5 });

  /* ---------- geometry kit: merges parts per material ---------- */
  const BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(1, 1, 1, 20), CYL8 = new THREE.CylinderGeometry(1, 1, 1, 8), PLANE = new THREE.PlaneGeometry(1, 1);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3();
  function kit() {
    const parts = new Map();
    const api = {
      add(geo, m, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) {
        const g = geo.index ? geo.toNonIndexed() : geo.clone();
        _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s.set(sx, sy, sz)); g.applyMatrix4(_m);
        if (!parts.has(m)) parts.set(m, []); parts.get(m).push(g); return api;
      },
      box(m, x0, x1, y0, y1, z0, z1) { return api.add(BOX, m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)); },
      build(shadow = true) {
        const g = new THREE.Group();
        for (const [m, arr] of parts) { const mesh = new THREE.Mesh(mergeGeometries(arr), m); mesh.castShadow = shadow && !m.transparent; mesh.receiveShadow = true; g.add(mesh); arr.forEach((a) => a.dispose()); }
        return g;
      },
    };
    return api;
  }
  // a wheel (axis along z) as its own mesh so it can spin
  const WHEEL = (() => {
    const k = kit(); k.add(CYL, MT.tyre, 0, 0, 0, 1, 1, 1, Math.PI / 2); k.add(CYL, MT.rim, 0, 0, 0.51, 0.6, 0.02, 0.6, Math.PI / 2); k.add(CYL8, MT.dark, 0, 0, 0.53, 0.18, 0.04, 0.18, Math.PI / 2);
    const g = k.build(); return g;
  })();
  function wheel(r, w, x, y, z, flip, list) {
    const o = WHEEL.clone(); o.scale.set(r, r, w); o.position.set(x, y, z); if (flip) o.rotation.y = Math.PI; list.push(o); return o;
  }

  /* ---------- tractor (origin: rear axle on the ground, +x forward) ---------- */
  function tractor(spin) {
    const k = kit(), wheels = [];
    k.box(MT.steel, -1.6, 4.0, 0.72, 1.02, -0.5, 0.5);
    k.add(new RoundedBoxGeometry(2.3, 3.0, 2.48, 3, 0.16), MT.paint, 3.05, 2.6, 0);
    k.box(MT.paint, 2.05, 3.95, 4.02, 4.5, -1.15, 1.15);
    k.add(BOX, MT.paint, 2.7, 4.62, 0, 1.1, 0.3, 2.2, 0, 0, -0.35);
    k.box(MT.win, 4.16, 4.22, 2.75, 3.82, -1.12, 1.12);
    k.box(MT.win, 3.3, 4.05, 2.75, 3.7, -1.255, 1.255);
    k.box(MT.dark, 4.16, 4.24, 3.86, 4.0, -1.18, 1.18);
    k.box(MT.dark, 4.15, 4.21, 1.45, 2.55, -0.95, 0.95);
    for (let i = 0; i < 4; i++) k.box(MT.chrome, 4.2, 4.25, 1.6 + i * 0.25, 1.68 + i * 0.25, -0.9, 0.9);
    k.box(MT.steel, 4.12, 4.38, 0.7, 1.28, -1.26, 1.26);
    k.box(MT.lamp, 4.36, 4.4, 1.0, 1.18, -1.18, -0.72); k.box(MT.lamp, 4.36, 4.4, 1.0, 1.18, 0.72, 1.18);
    k.add(PLANE, MT.door, 2.6, 2.05, 1.248, 1.6, 0.42, 1); k.add(PLANE, MT.door, 2.6, 2.05, -1.248, 1.6, 0.42, 1, 0, Math.PI);
    for (const s of [-1, 1]) {
      k.box(MT.dark, 3.95, 4.0, 2.9, 3.0, s * 1.25, s * 1.55); k.box(MT.dark, 3.85, 4.05, 2.5, 3.25, s * 1.5, s * 1.62);
      k.box(MT.steel, 2.0, 2.6, 0.55, 1.15, s * 1.05, s * 1.28);
      k.add(CYL, MT.chrome, 1.2, 0.95, s * 0.95, 0.32, 1.1, 0.32, 0, 0, Math.PI / 2);
      k.box(MT.dark, -0.75, 0.75, 1.08, 1.14, s * 0.55, s * 1.3);
      k.box(MT.tail, -1.62, -1.56, 0.85, 1.02, s * 0.6, s * 0.95);
    }
    k.add(CYL, MT.dark, 0.2, 1.16, 0, 0.75, 0.1, 0.75);
    const g = k.build();
    for (const s of [-1, 1]) { wheel(0.52, 0.34, 3.4, 0.52, s * 1.06, s < 0, wheels); wheel(0.52, 0.62, 0, 0.52, s * 0.92, s < 0, wheels); }
    wheels.forEach((w) => g.add(w));
    g.userData.wheels = spin ? wheels : [];
    return g;
  }

  /* ---------- trailers (origin: king pin on the ground, body runs towards -x) ---------- */
  const FRONT = 1.2, REAR = -12.4, AX = [-7.9, -9.25, -10.6];
  function chassisUnder(k, deck) {
    k.box(MT.steel, REAR + 0.2, FRONT - 0.3, deck - 0.3, deck, -0.5, 0.5);
    k.box(MT.dark, REAR, REAR + 0.15, 0.45, 0.62, -1.15, 1.15);
    for (const s of [-1, 1]) { k.box(MT.steel, -2.0, -1.8, 0.25, deck - 0.3, s * 0.85, s * 0.95); k.box(MT.grey, -6.6, -2.4, deck - 0.75, deck - 0.3, s * 1.2, s * 1.24); }
  }
  function axles(g, r, list, inner) {
    for (const x of AX) for (const s of [-1, 1]) wheel(r, 0.36, x, r, s * (inner ? 1.0 : 0.98), s < 0, list);
    list.forEach((w) => g.add(w));
  }
  function trailer(type, withRack, spin) {
    const k = kit(), wheels = [];
    if (type === 0) { // inloader: open frame, the glass rack rides between the side beams
      k.box(MT.paint, FRONT - 2.6, FRONT, 1.15, 4.0, -1.27, 1.27);
      k.box(MT.paintDk, FRONT - 2.7, FRONT - 2.6, 0.45, 4.0, -1.27, 1.27);
      for (const s of [-1, 1]) {
        k.box(MT.paint, REAR, FRONT - 2.6, 0.32, 0.7, s * 1.08, s * 1.27);
        k.box(MT.paint, REAR, FRONT - 2.6, 3.86, 4.0, s * 1.12, s * 1.27);
        for (let x = FRONT - 2.6; x >= REAR - 0.01; x -= 2.75) k.box(MT.paint, x - 0.1, x, 0.7, 3.86, s * 1.17, s * 1.24);
        k.box(MT.tail, REAR - 0.04, REAR, 0.5, 0.66, s * 0.9, s * 1.2);
      }
      k.box(MT.paint, REAR, REAR + 0.3, 3.7, 4.0, -1.27, 1.27);
      for (const x of AX) for (const s of [-1, 1]) k.box(MT.dark, x - 0.62, x + 0.62, 0.95, 1.08, s * 1.0, s * 1.27);
    } else if (type === 1 || type === 2) {
      const deck = type === 1 ? 1.25 : 0.98, top = 4.0;
      chassisUnder(k, deck);
      k.box(MT.white, REAR, FRONT, deck, deck + 0.18, -1.27, 1.27);
      k.box(MT.white, REAR, FRONT, top - 0.12, top, -1.27, 1.27);
      k.box(type === 1 ? MT.paintDk : MT.grey, FRONT - 0.08, FRONT, deck + 0.18, top - 0.12, -1.27, 1.27);
      k.box(MT.grey, REAR, REAR + 0.08, deck + 0.18, top - 0.12, -1.27, 1.27);
      k.box(MT.steel, REAR - 0.02, REAR, deck + 0.4, top - 0.3, -0.02, 0.02);
      const m = type === 1 ? MT.curtain : MT.curtainW, h = top - 0.12 - (deck + 0.18), cy = (top - 0.12 + deck + 0.18) / 2, L = FRONT - REAR - 0.16, cx = (FRONT + REAR) / 2;
      k.add(PLANE, m, cx, cy, 1.272, L, h, 1); k.add(PLANE, m, cx, cy, -1.272, L, h, 1, 0, Math.PI);
      for (const s of [-1, 1]) k.box(MT.tail, REAR - 0.04, REAR, deck - 0.2, deck - 0.05, s * 0.85, s * 1.2);
    } else { // swap body on a skeletal chassis
      k.box(MT.steel, REAR + 0.1, FRONT - 0.3, 0.95, 1.22, -0.55, 0.55);
      for (const s of [-1, 1]) k.box(MT.steel, REAR + 0.1, FRONT - 0.3, 1.05, 1.22, s * 1.0, s * 1.15);
      k.box(MT.cladDk, REAR, FRONT, 1.28, 4.0, -1.255, 1.255);
      const L = FRONT - REAR, cx = (FRONT + REAR) / 2;
      k.add(PLANE, MT.boxSide, cx, 2.64, 1.257, L, 2.72, 1); k.add(PLANE, MT.boxSide, cx, 2.64, -1.257, L, 2.72, 1, 0, Math.PI);
      for (const x of [REAR, FRONT - 0.25]) for (const s of [-1, 1]) for (const y of [1.28, 3.75]) k.box(MT.dark, x, x + 0.25, y, y + 0.25, s * 1.0, s * 1.27);
      for (const s of [-1, 1]) k.box(MT.tail, REAR - 0.04, REAR, 0.8, 0.95, s * 0.85, s * 1.15);
    }
    // landing legs
    for (const s of [-1, 1]) k.box(MT.steel, -1.5, -1.38, 0.2, type === 0 ? 1.15 : 1.0, s * 0.7, s * 0.82);
    const g = k.build();
    axles(g, type === 2 ? 0.4 : 0.5, wheels, type === 0);
    if (withRack && type === 0) { const r = rack(); g.add(r); g.userData.rack = r; }
    g.userData.wheels = spin ? wheels : [];
    return g;
  }
  // glass rack (A-frame stillage) with two stacks of 6 m panes; origin at its centre on the ground
  function rack() {
    const k = kit();
    k.box(MT.steel, -4.3, 4.3, 0, 0.16, -1.0, 1.0);
    for (let x = -3.9; x <= 3.95; x += 1.95) {
      k.add(BOX, MT.steel, x, 1.7, 0, 0.12, 3.4, 0.12);
      for (const s of [-1, 1]) k.add(BOX, MT.steel, x, 1.7, s * 0.2, 0.1, 3.4, 0.08, s * 0.12, 0, 0);
    }
    k.box(MT.steel, -4.3, 4.3, 3.3, 3.42, -0.12, 0.12);
    const g = k.build();
    for (const s of [-1, 1]) {
      const p = new THREE.Group(); p.position.set(0, 0.2, s * 0.52); p.rotation.x = s * 0.11;
      const slab = new THREE.Mesh(BOX, MT.glass); slab.scale.set(6.0, 3.21, 0.48); slab.position.y = 1.62; slab.renderOrder = 2; p.add(slab);
      const edge = new THREE.Mesh(BOX, MT.glassEdge); edge.scale.set(6.02, 0.05, 0.5); edge.position.y = 3.23; edge.castShadow = true; p.add(edge);
      const edge2 = edge.clone(); edge2.scale.set(0.05, 3.21, 0.5); edge2.position.set(3.0, 1.62, 0); p.add(edge2);
      const edge3 = edge2.clone(); edge3.position.x = -3.0; p.add(edge3);
      g.add(p);
    }
    return g;
  }
  // full truck with all four trailers prebuilt (shown one at a time)
  function rig(spin, withRack) {
    const g = new THREE.Group(), t = tractor(spin);
    const trs = [0, 1, 2, 3].map((i) => { const x = trailer(i, withRack, spin); x.position.x = 0.2; x.visible = i === S.tr; g.add(x); return x; });
    g.add(t); g.userData = { tractor: t, trailers: trs, drop: 1 };
    return g;
  }

  /* ---------- the world ---------- */
  const W = kit();
  const N2 = noise2(11), R = rng(5);
  // road from the glass works to the terminal (and beyond, west)
  const ROAD = new THREE.CatmullRomCurve3([[-260, 0, 6], [-120, 0, 6], [2, 0, 0], [70, 0, 2], [140, 0, -22], [215, 0, -18], [280, 0, 18], [345, 0, 40], [395, 0, 48], [440.4, 0, 48], [470, 0, 48]].map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const ROAD_N = 700, roadPts = ROAD.getSpacedPoints(ROAD_N);
  const roadLen = ROAD.getLength();
  // the truck drives between these two arc-length fractions
  const uOf = (x) => { let best = 0, bd = 1e9; roadPts.forEach((p, i) => { const d = Math.abs(p.x - x) + Math.abs(p.z) * 0.001; if (d < bd) { bd = d; best = i; } }); return best / ROAD_N; };
  const U0 = uOf(0.02), U1 = (() => { let best = 0, bd = 1e9; roadPts.forEach((p, i) => { const d = Math.hypot(p.x - 440.4, p.z - 48); if (d < bd) { bd = d; best = i; } }); return best / ROAD_N; })();
  {
    const pos = [], uv = [], idx = [], hw = 4.2; let acc = 0;
    for (let i = 0; i <= ROAD_N; i++) {
      const p = roadPts[i], q = roadPts[Math.min(ROAD_N, i + 1)], o = roadPts[Math.max(0, i - 1)];
      const dx = q.x - o.x, dz = q.z - o.z, l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l;
      if (i) acc += p.distanceTo(roadPts[i - 1]);
      pos.push(p.x + nx * hw, 0.06, p.z + nz * hw, p.x - nx * hw, 0.06, p.z - nz * hw); uv.push(0, acc / 12, 1, acc / 12);
      if (i < ROAD_N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const tex = canvasTex(128, 256, (c, w, h) => {
      c.fillStyle = '#4c514e'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { c.fillStyle = `rgba(${R() > 0.5 ? '255,255,255' : '0,0,0'},${R() * 0.06})`; c.fillRect(R() * w, R() * h, 2, 2); }
      c.fillStyle = '#e9ece6'; c.fillRect(6, 0, 4, h); c.fillRect(w - 10, 0, 4, h); c.fillRect(w / 2 - 2, 0, 4, h * 0.45);
    }, { repeat: [1, 1] });
    tex.wrapT = THREE.RepeatWrapping;
    const road = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92, polygonOffset: true, polygonOffsetFactor: -2 }));
    road.receiveShadow = true; scene.add(road);
  }
  // distance helpers for keeping the ground flat and trees away from the infrastructure
  const SITES = [[-30, -20, 110], [450, 60, 120], [1440, 25, 120]];
  const RAIL_Z = [62, 68, 74], RAIL_X0 = 300, RAIL_X1 = 1750, MAIN_X1 = 2600;
  function clearance(x, z) {
    let d = 1e9;
    for (let i = 0; i <= ROAD_N; i += 6) { const p = roadPts[i]; const e = (p.x - x) ** 2 + (p.z - z) ** 2; if (e < d) d = e; }
    d = Math.sqrt(d);
    if (x > RAIL_X0 - 20 && x < MAIN_X1) d = Math.min(d, Math.abs(z - 62));
    for (const [sx, sz, r] of SITES) d = Math.min(d, Math.max(0, Math.hypot(x - sx, z - sz) - r));
    return d;
  }
  // ground: a quilt of fields (Po valley), flat near roads and sites, rolling further out
  {
    const GW = 7400, GD = 2400, sx = small ? 150 : 230, sz = small ? 76 : 116;
    const g = new THREE.PlaneGeometry(GW, GD, sx, sz); g.rotateX(-Math.PI / 2); g.translate(650, 0, -150);
    const p = g.attributes.position, col = [];
    const F = ['#9db07a', '#8aa36b', '#b9b383', '#a99a74', '#7f9a63', '#c4bf92', '#94ab70'].map((c) => new THREE.Color(c));
    const c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), cl = clearance(x, z);
      const hill = smoothstep(30, 160, cl) * (N2.fbm(x * 0.004, z * 0.004, 3) * 0.5 + 0.5) ** 1.6 * 46 * smoothstep(-200, -800, z) + smoothstep(40, 200, cl) * N2(x * 0.01, z * 0.01) * 3;
      p.setY(i, Math.max(0, hill) - (cl < 6 ? 0.05 : 0));
      // field cells on a slightly rotated grid
      const u = x * 0.96 + z * 0.28, v = -x * 0.28 + z * 0.96;
      const cx = Math.floor(u / 70), cz = Math.floor(v / 46), h = Math.abs(Math.sin(cx * 12.9898 + cz * 78.233) * 43758.5453) % 1;
      c.copy(F[Math.floor(h * F.length)]);
      c.lerp(F[0], smoothstep(10, 60, hill) * 0.6);
      if (cl < 12) c.lerp(new THREE.Color('#aab09c'), 0.35);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const ground = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
    ground.receiveShadow = true; scene.add(ground);
  }
  // the Alps on the horizon
  {
    const g = new THREE.PlaneGeometry(6400, 1500, small ? 200 : 320, small ? 48 : 76); g.rotateX(-Math.PI / 2); g.translate(650, 0, -2000);
    const p = g.attributes.position, col = [], c = new THREE.Color();
    const forest = new THREE.Color('#5f7563'), rock = new THREE.Color('#8b9399'), snow = new THREE.Color('#f4f6f8');
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      const back = smoothstep(-1300, -1900, z);
      let r = 0, a = 1, f = 0.0016;
      for (let o = 0; o < 5; o++) { r += a * (1 - Math.abs(N2(x * f + 40, z * f + 9))); a *= 0.5; f *= 2.1; }
      const peak = Math.exp(-((x - 140) ** 2) / 90000 - ((z + 1750) ** 2) / 70000) * 260;
      const h = Math.max(0, (r - 0.55) * 380 * back + peak * 0.8 * back);
      p.setY(i, h);
      const sn = smoothstep(175, 235, h + N2(x * 0.02, z * 0.02) * 30);
      c.copy(forest).lerp(rock, smoothstep(60, 160, h)).lerp(snow, sn);
      col.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const alps = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
    scene.add(alps);
  }

  /* glass works at the start of the road */
  W.box(MT.concrete, -95, 40, 0, 0.05, -30, 22);
  W.box(MT.clad, -70, 20, 0, 11, -62, -32);
  for (let x = -66; x < 18; x += 7) W.box(MT.win, x, x + 2.2, 11, 11.5, -60, -34);
  W.box(MT.win, -68, 18, 6.2, 7.6, -32.05, -31.95);
  W.box(MT.paint, -70, 20, 10.2, 11, -32.1, -31.9);
  W.box(MT.clad, -95, -66, 0, 19, -66, -36);
  W.box(MT.cladDk, -95, -66, 19, 20, -66, -36);
  W.add(CYL, MT.clad, -84, 24, -24, 2.4, 48, 2.4).add(CYL, MT.dark, -84, 42, -24, 2.45, 2, 2.45).add(CYL, MT.dark, -84, 47.5, -24, 2.45, 1, 2.45);
  W.box(MT.cladDk, -40, -8, 0, 7, -32, -24);
  // racks waiting in the yard
  const yardRacks = [[-32, 10], [-32, 16], [-46, 10], [-46, 16]];
  // fence and gate

  /* terminal */
  W.box(MT.asphalt, 360, 560, 0, 0.05, 30, 86);
  for (const z of RAIL_Z) {
    const x1 = z === 62 ? MAIN_X1 : 600;
    W.box(MT.ballast, RAIL_X0, x1, 0, 0.32, z - 1.9, z + 1.9);
    for (const s of [-1, 1]) W.box(MT.rail, RAIL_X0, x1, 0.42, 0.56, z + s * 0.72 - 0.04, z + s * 0.72 + 0.04);
  }
  // sleepers (instanced)
  {
    const xs = []; for (const z of RAIL_Z) { const x1 = z === 62 ? Math.min(MAIN_X1, 1900) : 600; for (let x = RAIL_X0; x < x1; x += 0.75) xs.push([x, z]); }
    const im = new THREE.InstancedMesh(BOX, MT.sleeper, xs.length), m = new THREE.Matrix4();
    xs.forEach(([x, z], i) => { m.compose(_p.set(x, 0.36, z), _q.identity(), _s.set(0.24, 0.12, 2.5)); im.setMatrixAt(i, m); });
    im.receiveShadow = true; scene.add(im);
  }
  // catenary masts along the main line
  for (let x = RAIL_X0 + 300; x < MAIN_X1; x += 60) { W.box(MT.steel, x, x + 0.3, 0, 7.4, 66.4, 66.7); W.box(MT.steel, x, x + 0.18, 6.9, 7.1, 61.6, 66.7); }
  W.box(MT.dark, 600, MAIN_X1, 6.65, 6.7, 61.97, 62.03);
  // gantry crane over the truck lane and the tracks
  const CRANE_X = 435;
  for (const z of [41, 82]) {
    for (const s of [-1, 1]) { W.box(MT.amber, CRANE_X + s * 7 - 0.5, CRANE_X + s * 7 + 0.5, 0.6, 17, z - 0.5, z + 0.5); W.box(MT.dark, CRANE_X + s * 7 - 1.1, CRANE_X + s * 7 + 1.1, 0, 0.9, z - 0.7, z + 0.7); }
    W.box(MT.amber, CRANE_X - 8, CRANE_X + 8, 0.6, 1.5, z - 0.55, z + 0.55);
    W.add(BOX, MT.amber, CRANE_X, 9, z, 0.4, 16, 0.4, 0, 0, 1.03).add(BOX, MT.amber, CRANE_X, 9, z, 0.4, 16, 0.4, 0, 0, -1.03);
  }
  for (const s of [-1, 1]) W.box(MT.amber, CRANE_X + s * 2.1 - 0.7, CRANE_X + s * 2.1 + 0.7, 16.6, 18.4, 36, 87);
  W.box(MT.dark, CRANE_X - 1.4, CRANE_X + 1.4, 18.4, 18.8, 36, 87);
  W.box(MT.white, 520, 548, 0, 7, 34, 46).box(MT.win, 520.5, 547.5, 4, 5.6, 45.98, 46.02);
  // parked units in the terminal yard
  // light masts
  const LAMPS = [];
  for (const [x, z] of [[380, 36], [500, 36], [380, 86], [500, 86], [560, 58], [1372, 57], [1508, 57], [1384, 38], [1497, 38]]) { W.box(MT.steel, x - 0.2, x + 0.2, 0, 22, z - 0.2, z + 0.2); W.box(MT.dark, x - 1.2, x + 1.2, 21.6, 22.2, z - 0.6, z + 0.6); LAMPS.push([x, 21.4, z, 1]); }

  /* warehouse with a solar roof and loading docks */
  const WX = 1440, WZ0 = -12, WZ1 = 32;
  W.box(MT.asphalt, 1370, 1520, 0, 0.05, 32, 58);
  W.box(MT.clad, WX - 56, WX + 56, 0, 15, WZ0, WZ1);
  W.box(MT.cladDk, WX - 56.3, WX + 56.3, 14.4, 15.4, WZ0 - 0.3, WZ1 + 0.3);
  W.add(PLANE, MT.facade, WX - 28, 12.2, WZ1 + 0.31, 26, 3.2, 1);
  for (let x = WX - 52; x < WX + 52; x += 6.4) { const i = Math.round((x - WX + 52) / 6.4); W.box(MT.dark, x, x + 3.3, 0.9, 4.2, WZ1, WZ1 + 0.06).box(MT.amber, x - 0.25, x, 0.9, 1.6, WZ1, WZ1 + 0.35).box(MT.amber, x + 3.3, x + 3.55, 0.9, 1.6, WZ1, WZ1 + 0.35); if (i % 2 === 0) W.box(MT.grey, x - 0.4, x + 3.7, 4.4, 4.6, WZ1, WZ1 + 2.0); }
  {
    const n = []; for (let x = WX - 52; x < WX + 52; x += 2.3) for (let z = WZ0 + 3; z < WZ1 - 2; z += 4.2) n.push([x, z]);
    const im = new THREE.InstancedMesh(BOX, MT.solar, n.length), m = new THREE.Matrix4();
    n.forEach(([x, z], i) => { m.compose(_p.set(x, 15.8, z), _q.setFromEuler(_e.set(-0.18, 0, 0)), _s.set(2.1, 0.08, 3.6)); im.setMatrixAt(i, m); });
    im.castShadow = true; scene.add(im);
  }
  scene.add(W.build());

  /* trees: poplar rows on field edges and copses on the hills */
  {
    const pts = [], r = rng(21);
    for (let i = 0; i < (small ? 1400 : 2600); i++) {
      const x = -900 + r() * 3300, z = -1150 + r() * 1700;
      const cl = clearance(x, z); if (cl < 30 || (x > 280 && Math.abs(z - 62) < 70)) continue;
      const dens = N2.fbm(x * 0.006, z * 0.006, 3);
      if (dens < 0.05 && r() > 0.12) continue;
      pts.push([x, z, 0.8 + r() * 0.7]);
    }
    // poplar rows along a few field edges
    for (let row = 0; row < 14; row++) { const z0 = -320 + row * 60 + r() * 20, x0 = -500 + r() * 2600; for (let k = 0; k < 18; k++) { const x = x0 + k * 7, z = z0 + k * 2; if (clearance(x, z) > 18) pts.push([x, z, -1]); } }
    const cone = new THREE.ConeGeometry(1, 1, 7); cone.translate(0, 0.5, 0);
    const im = new THREE.InstancedMesh(cone, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), pts.length), m = new THREE.Matrix4(), c = new THREE.Color();
    const hgt = (x, z) => { const cl = clearance(x, z); return Math.max(0, smoothstep(30, 160, cl) * (N2.fbm(x * 0.004, z * 0.004, 3) * 0.5 + 0.5) ** 1.6 * 46 * smoothstep(-200, -800, z)); };
    pts.forEach(([x, z, s], i) => {
      const pop = s < 0, y = hgt(x, z) - 0.3;
      if (pop) m.compose(_p.set(x, y, z), _q.identity(), _s.set(1.2, 12, 1.2)); else m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(0, r() * 6, 0)), _s.set(2.5 * s, 6.8 * s, 2.5 * s));
      im.setMatrixAt(i, m); im.setColorAt(i, c.set(pop ? '#6f8a4c' : (r() > 0.5 ? '#4f6b45' : '#5e7a4a')));
    });
    im.castShadow = true; im.receiveShadow = true; scene.add(im);
  }

  /* ---------- vehicles ---------- */
  const hero = rig(true, false); scene.add(hero);
  const RACK = rack(); scene.add(RACK); RACK.position.set(-6.7, 0.2, 0);
  yardRacks.forEach(([x, z]) => { const r = rack(); r.position.set(x, 0, z); r.rotation.y = Math.PI / 2; scene.add(r); });
  // delivery truck at the warehouse, backed onto a dock (facing +z)
  const DX = WX - 11.95;
  const del = rig(false, true); del.rotation.y = -Math.PI / 2; del.position.set(DX, 0, 45.2); scene.add(del);
  const parked = [];
  [[WX - 24.75, 2], [WX + 13.65, 1], [WX + 32.85, 3]].forEach(([x, t]) => { const g = new THREE.Group(); const tr = trailer(t, true, false); tr.position.x = 0.2; g.add(tr); if (t !== 3) g.add(tractor(false)); g.rotation.y = -Math.PI / 2; g.position.set(x, 0, 45.2); scene.add(g); parked.push(g); });
  // terminal yard: trailers waiting in rows
  [[392, 1], [399, 3], [406, 2], [413, 1], [478, 3], [485, 1], [492, 0]].forEach(([x, t]) => { const tr = trailer(t, true, false); tr.rotation.y = -Math.PI / 2; tr.position.set(x, 0, 42); scene.add(tr); });
  // train: locomotive + pocket wagons
  const train = new THREE.Group(); scene.add(train);
  const WAG = 19.5, loads = [-1, 1, 3, 0, 1, 3];
  {
    const k = kit();
    k.box(MT.loco, -9.4, 9.4, 1.15, 4.2, -1.45, 1.45);
    k.add(BOX, MT.locoNose, 9.2, 2.9, 0, 1.2, 2.6, 2.9, 0, 0, -0.32).add(BOX, MT.locoNose, -9.2, 2.9, 0, 1.2, 2.6, 2.9, 0, 0, 0.32);
    k.box(MT.win, 9.55, 9.7, 3.1, 3.9, -1.25, 1.25).box(MT.win, -9.7, -9.55, 3.1, 3.9, -1.25, 1.25);
    k.box(MT.amber, -9.4, 9.4, 1.6, 1.85, -1.47, 1.47);
    k.box(MT.dark, -6, 6, 4.2, 4.5, -0.9, 0.9);
    k.add(BOX, MT.steel, 3, 5.4, 0, 2.6, 0.08, 0.08, 0, 0, 0.5).add(BOX, MT.steel, -3, 5.4, 0, 2.6, 0.08, 0.08, 0, 0, -0.5);
    k.box(MT.lamp, 9.85, 9.95, 1.4, 1.65, -1.0, -0.6).box(MT.lamp, 9.85, 9.95, 1.4, 1.65, 0.6, 1.0);
    for (const x of [-6, 6]) { k.box(MT.dark, x - 1.6, x + 1.6, 0.5, 1.2, -1.2, 1.2); for (const dx of [-1, 1]) for (const s of [-1, 1]) k.add(CYL, MT.steel, x + dx, 0.55, s * 0.75, 0.48, 0.15, 0.48, Math.PI / 2); }
    const loco = k.build(); loco.position.set(WAG / 2 + 10.2, 0.1, 0); train.add(loco);
  }
  const wagonGeo = (() => {
    const k = kit();
    k.box(MT.steel, -9.2, 9.2, 0.75, 1.05, -1.35, 1.35);
    k.box(MT.dark, -9.4, -6.5, 0.4, 1.25, -1.4, 1.4).box(MT.dark, 6.5, 9.4, 0.4, 1.25, -1.4, 1.4);
    for (const x of [-7.8, 7.8]) for (const dx of [-0.95, 0.95]) for (const s of [-1, 1]) k.add(CYL, MT.steel, x + dx, 0.5, s * 0.75, 0.45, 0.14, 0.45, Math.PI / 2);
    return k;
  })();
  const wagonMesh = wagonGeo.build();
  const wagons = [];
  for (let i = 0; i < loads.length; i++) {
    const w = wagonMesh.clone(); w.position.x = -i * WAG; train.add(w); wagons.push(w);
    if (loads[i] >= 0) { const tr = trailer(loads[i], true, false); tr.position.set(-i * WAG + 5.6, 0.62, 0); train.add(tr); }
  }
  const trainHead = [];
  train.position.set(CRANE_X, 0.32, 62);

  /* crane trolley and spreader */
  const trolley = new THREE.Group(); scene.add(trolley);
  {
    const k = kit();
    k.box(MT.dark, -2.5, 2.5, 18.8, 20.2, -2.2, 2.2);
    k.box(MT.amber, -6.4, 6.4, 0, 0.5, -1.3, 1.3);
    for (const x of [-5.6, 5.6]) k.box(MT.amber, x - 0.3, x + 0.3, -0.9, 0, -1.2, 1.2);
    const sp = k.build(); trolley.add(sp);
  }
  const spreader = trolley.children[0];
  const cables = new THREE.Mesh(BOX, MT.dark); trolley.add(cables);
  trolley.position.set(CRANE_X, 0, 48);

  /* night lights: glow sprites */
  const glowTex = canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,240,210,1)'); r.addColorStop(0.25, 'rgba(255,220,170,.55)'); r.addColorStop(1, 'rgba(255,200,140,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const glows = [];
  const glow = (x, y, z, s, parent) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 })); m.position.set(x, y, z); m.scale.setScalar(s); (parent || scene).add(m); glows.push(m); return m; };
  LAMPS.forEach(([x, y, z]) => glow(x, y, z, 9));
  for (let x = WX - 52; x < WX + 52; x += 12.8) glow(x + 1.6, 5.2, WZ1 + 0.8, 3.5);
  const delHead = [glow(4.45, 1.1, -0.95, 2.2, del.userData.tractor), glow(4.45, 1.1, 0.95, 2.2, del.userData.tractor)];
  const heroHead = [glow(4.45, 1.1, -0.95, 2.2, hero.userData.tractor), glow(4.45, 1.1, 0.95, 2.2, hero.userData.tractor)];
  trainHead.push(glow(WAG / 2 + 20.2, 1.55, -0.8, 2, train), glow(WAG / 2 + 20.2, 1.55, 0.8, 2, train));

  /* chimney steam */
  const puffs = [];
  for (let i = 0; i < 14; i++) { const s = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), MT.smoke.clone()); s.userData.o = i / 14; scene.add(s); puffs.push(s); }

  /* trailer swap: the new trailer drops in from above */
  onTrailer.push((i) => {
    [hero, del].forEach((g) => { g.userData.trailers.forEach((t, k) => { t.visible = k === i; }); g.userData.drop = 0; });
  });

  /* ---------- camera shots ---------- */
  // a: anchor (w world, trk hero truck local frame, trl hero trailer centre, trn train), p camera, t look-at, jx/jy screen shift, k time of day
  const SH = [
    { a: 'w', p: [118, 24, 118], t: [-8, 9, -40], jx: 0.24, k: 0.06 },
    { a: 'trl', p: [12, 11, 27], t: [2.5, 1.2, 0], jx: -0.2, k: 0.18 },
    { a: 'trk', p: [21, 6.5, 19], t: [-4, 2, 0], jx: 0.2, k: 0.3 },
    { a: 'w', p: [CRANE_X + 44, 32, 134], t: [CRANE_X, 5, 60], jx: -0.2, k: 0.44 },
    { a: 'trn', p: [-16, 12, 40], t: [8, 2.5, 0], jx: 0.2, k: 0.56 },
    { a: 'w', p: [WX + 86, 56, 158], t: [WX, 6, 18], jx: -0.22, k: 0.68 },
    { a: 'w', p: [DX + 22, 6.2, 70], t: [DX - 1, 2.2, 44], jx: 0.22, k: 0.8 },
    { a: 'w', p: [DX + 4.2, 2.2, 63.5], t: [DX, 2.4, 49], jx: -0.18, k: 0.9 },
    { a: 'w', p: [WX + 150, 70, 230], t: [WX - 70, 4, 10], jx: 0, jy: 0.12, k: 1 },
  ];
  const base = new THREE.Vector3(), tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3();
  function resolve(S, outP, outT) {
    if (S.a === 'w') { outP.fromArray(S.p); outT.fromArray(S.t); return; }
    if (S.a === 'trk') {
      const tr = hero; const c = Math.cos(tr.rotation.y), s = Math.sin(tr.rotation.y);
      const loc = (v, o) => o.set(tr.position.x + v[0] * c + v[2] * s, tr.position.y + v[1], tr.position.z - v[0] * s + v[2] * c);
      loc(S.p, outP); loc(S.t, outT); return;
    }
    if (S.a === 'trl') base.copy(heroTrailerCentre); else base.set(train.position.x, 0, train.position.z);
    outP.fromArray(S.p).add(base); outT.fromArray(S.t).add(base);
  }
  const heroTrailerCentre = new THREE.Vector3();

  const cam = { p: new THREE.Vector3(160, 40, 180), t: new THREE.Vector3(), jx: 0.2, jy: 0 };
  const pA = new THREE.Vector3(), tA = new THREE.Vector3(), pB = new THREE.Vector3(), tB = new THREE.Vector3();
  const mouse = { x: 0, y: 0, sx: 0, sy: 0 };
  if (!coarse) addEventListener('pointermove', (e) => { mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });

  /* ---------- the journey, driven by scroll ---------- */
  let lastRoadU = U0, first = true;
  function journey(J, dt) {
    // 1) reverse under the rack (J 0.25 → 1.1), 2) lift it (1.05 → 1.35), 3) drive (1.45 → 2.95), 4) crane (3.02 → 3.42), 5) train (3.5 → 4.95)
    const rev = smoothstep(0.25, 1.1, J), up = smoothstep(1.05, 1.35, J), drv = smoothstep(1.45, 2.95, J), crane = smoothstep(3.02, 3.42, J), rail = smoothstep(3.5, 4.95, J);
    const tr = hero, T = tr.userData.trailers[S.tr];
    let u, x, z, ang;
    if (drv <= 0) {
      x = lerp(24, 0, ease(rev)); z = 0; ang = 0; u = U0;
    } else {
      u = lerp(U0, U1, drv);
      const p = ROAD.getPointAt(u), q = ROAD.getPointAt(Math.min(1, u + 0.002));
      x = p.x; z = p.z; ang = Math.atan2(-(q.z - p.z), q.x - p.x);
    }
    // wheels spin with distance
    const dist = Math.abs(u - lastRoadU) * roadLen + (drv <= 0 ? Math.abs(x - tr.position.x) : 0);
    lastRoadU = u;
    if (!first) [...tr.userData.tractor.userData.wheels, ...T.userData.wheels].forEach((w) => { w.rotation.z -= dist / 0.52 * Math.sign(w.rotation.y === 0 ? 1 : -1); });
    first = false;
    tr.position.set(x, 0, z); tr.rotation.y = ang;
    // trailer articulation: point it along the road a little behind the tractor
    const tAng = drv > 0 ? (() => { const ub = Math.max(0, u - 7 / roadLen), p = ROAD.getPointAt(ub), q = ROAD.getPointAt(Math.min(1, ub + 0.002)); return Math.atan2(-(q.z - p.z), q.x - p.x); })() : 0;
    tr.userData.trailers.forEach((t) => { t.rotation.y = tAng - ang; });
    // crane: the trailer leaves the truck, goes up, over and down onto the first wagon
    const ly = crane < 0.35 ? smoothstep(0, 0.35, crane) * 6.5 : crane < 0.7 ? 6.5 : lerp(6.5, 0.94, smoothstep(0.7, 1, crane));
    const lz = lerp(48, 62, smoothstep(0.35, 0.7, crane));
    const onTrain = crane > 0;
    const tx = lerp(CRANE_X, CRANE_X + 940, ease(rail));
    train.position.x = tx;
    tr.userData.drop = Math.min(1, tr.userData.drop + dt * 1.6);
    del.userData.drop = Math.min(1, del.userData.drop + dt * 1.6);
    const dropY = (g) => (1 - ease(g.userData.drop)) * 6;
    tr.userData.trailers.forEach((t) => {
      if (onTrain) {
        // move the trailer into world space above the wagon (keep it a child, undo the truck transform)
        const wx = (rail > 0 ? tx : CRANE_X) + 5.6, wz = rail > 0 ? 62 : lz, wy = rail > 0 ? 0.94 : ly;
        const c = Math.cos(ang), s = Math.sin(ang), dx = wx - x, dz = wz - z;
        t.position.set(dx * c - dz * s, wy, dx * s + dz * c); t.rotation.y = -ang;
      } else { t.position.set(0.2, dropY(tr), 0); }
    });
    // glass rack: on the ground until lifted, then rides in the inloader
    hero.updateMatrixWorld(true);
    if (S.tr === 0 || J < 1.45) {
      RACK.visible = true;
      const Tm = tr.userData.trailers[0];
      if (up > 0 || J >= 1.35) {
        RACK.position.set(-6.9, 0.2 + up * 0.14, 0).applyMatrix4(Tm.matrixWorld);
        RACK.rotation.y = ang + Tm.rotation.y;
        RACK.visible = Tm.visible;
      } else { RACK.position.set(-6.9 + 0.2, 0.2, 0); RACK.rotation.y = 0; }
    } else RACK.visible = false;
    // trolley follows the lifted trailer
    trolley.position.set(CRANE_X, 0, crane > 0 && crane < 1 ? lz : 48);
    const sy = crane > 0 && crane < 1 ? ly + 4.05 : 10.5;
    spreader.position.y = sy;
    cables.scale.set(0.06, 18.8 - sy, 3.6); cables.position.set(0, sy + (18.8 - sy) / 2, 0);
    // delivery truck drop
    del.userData.trailers.forEach((t) => { t.position.y = dropY(del); });
    // hero trailer centre for the camera
    const Tv = tr.userData.trailers[S.tr]; hero.updateMatrixWorld(true);
    heroTrailerCentre.set(-5.6, 0, 0).applyMatrix4(Tv.matrixWorld);
    // parked tractor stays at the terminal once unhitched
    return { drv, crane };
  }

  /* ---------- frame ---------- */
  const hfovRef = (vfov) => 2 * Math.atan(Math.tan((vfov * R2) / 2) * 1.6);
  st.frame((dt, t) => {
    const { i, hold, J, fr } = shotAt();
    const A = SH[i], B = SH[i + 1] || A;
    tod(lerp(A.k, B.k, fr));
    journey(J, dt);

    resolve(A, pA, tA); resolve(B, pB, tB);
    const aspect = st.size.w / st.size.h, narrow = aspect < 1;
    const hNow = 2 * Math.atan(Math.tan((camera.fov * R2) / 2) * aspect);
    const fit = narrow ? Math.max(1, (Math.tan(hfovRef(camera.fov) / 2) / Math.tan(hNow / 2)) * 0.7) : 1;
    const tp = tmp.copy(pA).lerp(pB, hold), tt = tmp2.copy(tA).lerp(tB, hold);
    tp.sub(tt).multiplyScalar(fit).add(tt);
    let jx = lerp(A.jx, B.jx, hold), jy = lerp(A.jy || 0, B.jy || 0, hold);
    if (narrow) { jx = 0; jy = i === 0 && hold < 0.5 ? -0.27 : 0.2; }
    tp.x += mouse.sx * 3; tp.y -= mouse.sy * 2;
    const kd = calm ? 60 : 3;
    cam.p.x = damp(cam.p.x, tp.x, kd, dt); cam.p.y = damp(cam.p.y, tp.y, kd, dt); cam.p.z = damp(cam.p.z, tp.z, kd, dt);
    cam.t.x = damp(cam.t.x, tt.x, kd, dt); cam.t.y = damp(cam.t.y, tt.y, kd, dt); cam.t.z = damp(cam.t.z, tt.z, kd, dt);
    cam.jx = damp(cam.jx, jx, 2.5, dt); cam.jy = damp(cam.jy, jy, 2.5, dt);
    mouse.sx = damp(mouse.sx, mouse.x, 2, dt); mouse.sy = damp(mouse.sy, mouse.y, 2, dt);
    camera.position.copy(cam.p); camera.lookAt(cam.t);
    camera.setViewOffset(st.size.w, st.size.h, -cam.jx * st.size.w, cam.jy * st.size.h, st.size.w, st.size.h);

    // fog and shadows scale with how far we look
    const d = cam.p.distanceTo(cam.t);
    scene.fog.near = d * 0.8 + 60; scene.fog.far = d * 4 + 3600;
    sky.position.copy(camera.position);
    const ss = clamp(d * 0.75, 45, 420);
    const sc = sun.shadow.camera; if (sc.right !== ss) { sc.left = -ss; sc.right = ss; sc.top = ss; sc.bottom = -ss; sc.near = 1; sc.far = ss * 4 + 400; sc.updateProjectionMatrix(); }
    sun.target.position.copy(cam.t); sun.position.copy(U.uSun.value).multiplyScalar(ss * 2 + 200).add(cam.t);

    // lights at night
    const nv = night.v;
    glows.forEach((g) => { g.material.opacity = nv; });
    MT.lamp.emissiveIntensity = 0.2 + nv * 3; MT.tail.emissiveIntensity = 0.1 + nv * 2;
    head1.intensity = nv * 260; del.userData.tractor.updateMatrixWorld(true);
    head1.position.set(4.6, 1.2, 0).applyMatrix4(del.userData.tractor.matrixWorld);
    head1.target.position.set(30, -2, 0).applyMatrix4(del.userData.tractor.matrixWorld);

    // steam from the glass works chimney
    puffs.forEach((p) => {
      const a = (p.userData.o + t * (calm ? 0 : 0.035)) % 1;
      p.position.set(-84 + a * 26, 50 + a * 30, -24 + a * 8); p.scale.setScalar(2.4 + a * 9);
      p.material.opacity = 0.5 * Math.sin(a * Math.PI) * (1 - nv * 0.6);
    });
  });
  renderer.compile(scene, camera);
}
