import { THEMES } from './themes.js';
import { VEHICLES } from './icons.js';
import { buildStyle, applyTheme } from './map-style.js';
import { watchGps, simulate, distance } from './geo.js';
import { searchAddress } from './search.js';
import { fetchRoute, progress, instruction, arrow, formatDistance, formatTime } from './route.js';

const $ = id => document.getElementById(id);
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }
};
const cfg = await (await fetch('config.json', { cache: 'no-cache' })).json();

let themeId = THEMES[store.get('tema')] ? store.get('tema') : 'vice';
const map = new maplibregl.Map({
  container: 'map', style: buildStyle(THEMES[themeId], cfg),
  center: store.get('ultimaPos', cfg.centroInicial), zoom: 15.5, pitch: 55, maxPitch: 70,
  attributionControl: { compact: true }
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
const ready = new Promise(r => map.once('load', r));

const el = document.createElement('div');
const vehicle = new maplibregl.Marker({ element: el, rotationAlignment: 'map', pitchAlignment: 'map' });
let pin = null;

let fix = null, shown = null, following = true, northUp = false, touching = false;
let route = null, navigating = false, destination = null, stopSource = null, simulating = false;
let offCount = 0, lastReroute = 0, rerouting = false, spoken = '', voice = store.get('voz', true), wake = null, request = 0;

// ---------- Skins ----------
function setTheme(id, apply = true) {
  const t = THEMES[id];
  if (apply && id !== themeId) applyTheme(map, THEMES[themeId], t);
  themeId = id; store.set('tema', id);
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(t.ui)) root.setProperty(`--${k}`, v);
  root.setProperty('--titleFont', t.ui.titleFont || t.ui.font);
  el.innerHTML = VEHICLES[t.vehicle];
  document.querySelector('meta[name=theme-color]').content = t.ui.bg;
  for (const b of $('themes').children) b.setAttribute('aria-pressed', b.dataset.id === id);
}
for (const [id, t] of Object.entries(THEMES)) {
  const b = document.createElement('button');
  b.dataset.id = id; b.textContent = t.name;
  b.style.setProperty('--swatch', t.map.route);
  b.onclick = async () => { await ready; setTheme(id); $('themes').hidden = true; };
  $('themes').append(b);
}
setTheme(themeId, false);
$('themeBtn').onclick = () => $('themes').hidden = !$('themes').hidden;

let toastTimer;
function toast(msg, ms = 4500) {
  $('toast').textContent = msg; $('toast').hidden = false;
  clearTimeout(toastTimer); toastTimer = setTimeout(() => $('toast').hidden = true, ms);
}

// ---------- Câmera e posição ----------
const padding = () => ({ top: Math.round(innerHeight * .35), bottom: 0, left: 0, right: 0 });
function camera(extra = {}) {
  return { center: shown.pos, bearing: northUp ? 0 : shown.heading, padding: padding(), ...extra };
}
function follow() {
  following = true; $('recenter').hidden = true;
  if (shown) map.easeTo(camera({ zoom: Math.max(map.getZoom(), 16.5), pitch: map.getPitch(), duration: 700 }));
  else toast('Esperando o primeiro sinal do GPS…');
}
for (const ev of ['dragstart', 'rotatestart', 'pitchstart'])
  map.on(ev, e => { if (e.originalEvent) { following = false; $('recenter').hidden = false; } });
const canvas = map.getCanvasContainer();
canvas.addEventListener('pointerdown', () => touching = true);
for (const ev of ['pointerup', 'pointercancel']) addEventListener(ev, () => touching = false);
canvas.addEventListener('touchend', e => { if (!e.touches.length) touching = false; });
let wheelUntil = 0;
canvas.addEventListener('wheel', () => wheelUntil = performance.now() + 600, { passive: true });

let anim = 0;
function moveTo(target) {
  cancelAnimationFrame(anim);
  if (!shown || distance(shown.pos, target.pos) > 500) {
    shown = target; vehicle.setLngLat(shown.pos).setRotation(shown.heading).addTo(map);
    if (following) map.jumpTo(camera());
    return;
  }
  const from = shown, start = performance.now(), turn = ((target.heading - from.heading + 540) % 360) - 180;
  const dur = simulating ? 500 : 900;
  const frame = now => {
    const f = Math.max(0, Math.min(1, (now - start) / dur));
    shown = { pos: [from.pos[0] + (target.pos[0] - from.pos[0]) * f, from.pos[1] + (target.pos[1] - from.pos[1]) * f],
      heading: (from.heading + turn * f + 360) % 360 };
    vehicle.setLngLat(shown.pos).setRotation(shown.heading);
    if (following && !touching && now > wheelUntil && !map.isEasing()) map.jumpTo(camera());
    if (f < 1) anim = requestAnimationFrame(frame);
  };
  anim = requestAnimationFrame(frame);
}

function onFix(f) {
  if (fix && !simulating && f.accuracy > 150 && fix.accuracy < 50) return; // descarta leitura ruim
  const first = !fix;
  fix = f;
  $('speed').textContent = Math.round(f.speed * 3.6);
  if (!simulating) store.set('ultimaPos', f.pos);
  moveTo(f);
  if (first) follow();
  if (navigating) track();
}

function start(sim) {
  stopSource?.();
  simulating = sim; fix = null;
  $('sim').setAttribute('aria-pressed', sim);
  if (sim) stopSource = simulate(shown?.pos || map.getCenter().toArray(), () => navigating ? route : null, onFix);
  else stopSource = watchGps(onFix, msg => toast(msg));
}
$('sim').onclick = () => { start(!simulating); toast(simulating ? 'Modo teste: posição simulada.' : 'Voltando ao GPS real.'); };
$('recenter').onclick = follow;
$('view3d').onclick = () => {
  const flat = map.getPitch() > 10;
  map.easeTo({ pitch: flat ? 0 : 55 }); $('view3d').textContent = flat ? '3D' : '2D';
};
$('north').onclick = () => {
  northUp = !northUp; $('north').setAttribute('aria-pressed', northUp);
  map.easeTo({ bearing: northUp ? 0 : shown?.heading || 0 });
};

// ---------- Destino e rota ----------
function draw(coords) {
  map.getSource('route').setData({ type: 'FeatureCollection', features: coords ? [{ type: 'Feature', geometry: { type: 'LineString', coordinates: coords } }] : [] });
}
function setPin(pos) {
  pin?.remove();
  pin = new maplibregl.Marker({ color: '#e0201b' }).setLngLat(pos).addTo(map);
}

async function preview(dest) {
  await ready;
  if (!fix) return toast('Ainda não sei onde você está. Libere o GPS ou ligue o modo teste (botão TESTE).');
  const mine = ++request;
  stopNavigation();
  destination = dest; setPin(dest.pos); toast('Calculando rota…', 15000);
  try {
    const r = await fetchRoute(cfg.osrmUrl, fix.pos, dest.pos);
    if (mine !== request) return;
    route = r; draw(r.line); $('toast').hidden = true;
    $('tripName').textContent = dest.name;
    $('tripInfo').textContent = `${formatTime(r.duration)} · ${formatDistance(r.total)}`;
    $('go').hidden = false; $('go').textContent = 'Iniciar'; $('trip').hidden = false;
    following = false; $('recenter').hidden = false;
    const bounds = r.line.reduce((b, p) => b.extend(p), new maplibregl.LngLatBounds(r.line[0], r.line[0]));
    map.fitBounds(bounds, { padding: { top: 140, bottom: 200, left: 50, right: 70 }, pitch: 0, bearing: 0, maxZoom: 16.5 });
  } catch (e) {
    if (mine === request) { cancel(); toast(e.name === 'Error' ? e.message : 'Não consegui calcular a rota. Verifique a internet.'); }
  }
}

async function keepAwake() {
  try { wake = await navigator.wakeLock?.request('screen'); } catch {}
}
document.addEventListener('visibilitychange', () => { if (navigating && document.visibilityState === 'visible') keepAwake(); });

function speak(text) {
  if (!voice || !window.speechSynthesis) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = 'pt-BR';
  speechSynthesis.speak(u);
}
$('voice').setAttribute('aria-pressed', voice);
$('voice').onclick = () => {
  voice = !voice; store.set('voz', voice); $('voice').setAttribute('aria-pressed', voice);
  if (!voice) window.speechSynthesis?.cancel(); else speak('Voz ligada');
};

$('go').onclick = () => {
  navigating = true; offCount = 0; spoken = '';
  document.body.classList.add('navigating');
  $('go').hidden = true;
  speak('Rota iniciada'); keepAwake();
  map.setPitch(55);
  follow(); track();
};
function stopNavigation() {
  navigating = false; document.body.classList.remove('navigating'); $('maneuver').hidden = true;
  wake?.release().catch(() => {}); wake = null;
}
function cancel() {
  request++; stopNavigation(); route = null; destination = null; pin?.remove(); $('trip').hidden = true;
  if (map.getSource('route')) draw(null);
}
$('stop').onclick = () => { cancel(); follow(); };

function track() {
  if (!route || !fix) return;
  const p = progress(route, fix.pos);
  if (p.left < 30 && p.off < 40) {
    stopNavigation(); draw(null); $('tripInfo').textContent = 'Você chegou'; speak('Você chegou ao destino');
    return;
  }
  offCount = p.off > Math.max(45, fix.accuracy * 1.2) ? offCount + 1 : 0;
  // Recalcula só se saiu mesmo da rota, e no máximo a cada 12 s (limite de uso do servidor).
  if (offCount >= 3 && !rerouting && Date.now() - lastReroute > 12000) reroute();
  draw(p.rest);
  const meters = Math.max(0, p.next.at - p.along), text = instruction(p.next);
  $('maneuver').hidden = false;
  $('arrow').textContent = arrow(p.next);
  $('dist').textContent = formatDistance(meters);
  $('street').textContent = text;
  const eta = new Date(Date.now() + p.time * 1000).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  $('tripInfo').textContent = `${formatTime(p.time)} · ${formatDistance(p.left)} · chega ${eta}`;
  const stage = meters < 50 ? 'agora' : meters < 250 ? 'perto' : '';
  const key = `${Math.round(p.next.at)}-${stage}`;
  if (stage && key !== spoken) { spoken = key; speak(stage === 'agora' ? text : `Em ${formatDistance(meters).replace(' m', ' metros')}, ${text}`); }
}

async function reroute() {
  rerouting = true; lastReroute = Date.now();
  const mine = request;
  toast('Recalculando rota…');
  try {
    const r = await fetchRoute(cfg.osrmUrl, fix.pos, destination.pos, fix.speed > 2 ? fix.heading : null);
    if (mine === request && navigating) { route = r; offCount = 0; spoken = ''; track(); }
  } catch { toast('Sem rota nova por enquanto. Vou tentar de novo.'); }
  rerouting = false;
}

// Toque no mapa: confirma antes de trocar o destino (evita toque sem querer).
map.on('click', e => {
  if (!$('themes').hidden || !$('results').hidden) { $('themes').hidden = true; $('results').hidden = true; return; }
  if (navigating) return;
  const pos = e.lngLat.toArray();
  const box = document.createElement('button');
  box.className = 'here'; box.textContent = 'Rota até aqui';
  const popup = new maplibregl.Popup({ closeButton: false }).setLngLat(pos).setDOMContent(box).addTo(map);
  box.onclick = () => { popup.remove(); preview({ name: 'Ponto marcado no mapa', pos }); };
});

// ---------- Busca ----------
function list(items, empty) {
  $('results').replaceChildren(...items.map(item => {
    const b = document.createElement('button'), name = document.createElement('strong'), detail = document.createElement('small');
    b.type = 'button'; name.textContent = item.name; detail.textContent = item.detail; b.append(name, detail);
    b.onclick = () => {
      $('results').hidden = true; $('q').value = item.name; $('q').blur();
      store.set('recentes', [item, ...store.get('recentes', []).filter(r => r.detail !== item.detail)].slice(0, 6));
      preview(item);
    };
    return b;
  }));
  if (!items.length && empty) $('results').textContent = empty;
  $('results').hidden = !items.length && !empty;
}
$('q').onfocus = () => { if (!$('q').value) list(store.get('recentes', [])); };
$('search').onsubmit = async e => {
  e.preventDefault();
  if (!cfg.buscaAtiva) return toast('A busca está desligada no config.json.');
  if ($('q').value.trim().length < 3) return toast('Digite pelo menos 3 letras.');
  list([], 'Buscando…');
  try { list(await searchAddress(cfg.nominatimUrl, $('q').value, fix?.pos), 'Nada encontrado. Tente incluir bairro ou cidade, ou toque no mapa.'); }
  catch { list([], 'A busca falhou. Verifique a internet e tente de novo.'); }
};

map.on('error', e => console.warn(e.error));
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
ready.then(() => start(false));
