// Distâncias, direção, GPS real e simulador.
const R = 6371000, rad = d => d * Math.PI / 180;

export function distance(a, b) { // [lng, lat], em metros
  const x = rad(b[0] - a[0]) * Math.cos(rad((a[1] + b[1]) / 2)), y = rad(b[1] - a[1]);
  return Math.hypot(x, y) * R;
}
export function bearing(a, b) {
  const x = rad(b[0] - a[0]) * Math.cos(rad((a[1] + b[1]) / 2)), y = rad(b[1] - a[1]);
  return (Math.atan2(x, y) * 180 / Math.PI + 360) % 360;
}

export function watchGps(onFix, onError) {
  if (!window.isSecureContext) { onError('O GPS só funciona em HTTPS (ou em localhost).'); return () => {}; }
  if (!navigator.geolocation) { onError('Este navegador não tem GPS.'); return () => {}; }
  let anchor = null, last = null, heading = 0;
  const id = navigator.geolocation.watchPosition(({ coords, timestamp }) => {
    const pos = [coords.longitude, coords.latitude];
    let speed = coords.speed;
    if (speed == null && last) {
      const d = distance(last.pos, pos), dt = (timestamp - last.t) / 1000;
      speed = dt > 0 && d > Math.min(coords.accuracy, 8) ? d / dt : 0;
    }
    // Parado, o GPS não sabe a direção: mantém a última conhecida.
    if (coords.heading != null && !Number.isNaN(coords.heading) && speed > 1) heading = coords.heading;
    else if (anchor && distance(anchor, pos) > Math.max(6, Math.min(coords.accuracy, 25))) heading = bearing(anchor, pos);
    if (!anchor || distance(anchor, pos) > 6) anchor = pos;
    last = { pos, t: timestamp };
    onFix({ pos, speed: speed || 0, heading, accuracy: coords.accuracy });
  }, err => onError(err.code === 1
    ? 'Permissão de localização negada. Libere nas configurações do navegador.'
    : 'Sem sinal de GPS. Tentando de novo…'),
  { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
  return () => navigator.geolocation.clearWatch(id);
}

// Modo teste: anda pela rota a ~50 km/h; sem rota, fica parado.
export function simulate(start, getRoute, onFix) {
  let pos = start, heading = 0, along = 0, line = null;
  const speed = 14, tick = 0.5;
  const timer = setInterval(() => {
    const route = getRoute();
    if (!route) { line = null; return onFix({ pos, speed: 0, heading, accuracy: 5 }); }
    if (route.line !== line) { line = route.line; along = 0; }
    along = Math.min(along + speed * tick, route.total);
    let i = 1;
    while (i < route.cum.length - 1 && route.cum[i] < along) i++;
    const a = line[i - 1], b = line[i], f = (along - route.cum[i - 1]) / ((route.cum[i] - route.cum[i - 1]) || 1);
    pos = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    heading = bearing(a, b);
    onFix({ pos, speed: along < route.total ? speed : 0, heading, accuracy: 5 });
  }, tick * 1000);
  onFix({ pos, speed: 0, heading, accuracy: 5 });
  return () => clearInterval(timer);
}
