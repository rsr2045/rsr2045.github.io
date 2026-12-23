// Rota pelo OSRM, instruções em português e acompanhamento do trajeto.
import { distance } from './geo.js';

export async function fetchRoute(url, from, to, heading) {
  const params = new URLSearchParams({ overview: 'full', geometries: 'geojson', steps: 'true' });
  if (heading != null) params.set('bearings', `${Math.round(heading) % 360},90;`);
  const res = await fetch(`${url}/${from.join(',')};${to.join(',')}?${params}`, { signal: AbortSignal.timeout(15000) });
  const data = await res.json().catch(() => ({}));
  if (data.code !== 'Ok') {
    if (heading != null) return fetchRoute(url, from, to, null);
    throw new Error(data.code === 'NoRoute' ? 'Não há caminho de carro até esse ponto.' : 'Servidor de rotas indisponível.');
  }
  const r = data.routes[0], line = r.geometry.coordinates, cum = [0];
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + distance(line[i - 1], line[i]));
  const total = cum.at(-1), scale = total / (r.distance || 1);
  let at = 0;
  const steps = r.legs.flatMap(l => l.steps).map(s => {
    const step = { at, type: s.maneuver.type, modifier: s.maneuver.modifier, exit: s.maneuver.exit, street: s.name };
    at += s.distance * scale;
    return step;
  });
  return { line, cum, total, duration: r.duration, steps, to };
}

export function progress(route, pos) {
  const k = Math.cos(pos[1] * Math.PI / 180), M = 111320;
  let best = { off: Infinity, i: 1, along: 0, point: route.line[0] };
  for (let i = 1; i < route.line.length; i++) {
    const a = route.line[i - 1], b = route.line[i];
    const ax = (a[0] - pos[0]) * k * M, ay = (a[1] - pos[1]) * M;
    const dx = (b[0] - a[0]) * k * M, dy = (b[1] - a[1]) * M;
    const f = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    const off = Math.hypot(ax + dx * f, ay + dy * f);
    // Empate (rua percorrida duas vezes): prefere o trecho ainda não passado.
    const along = route.cum[i - 1] + (route.cum[i] - route.cum[i - 1]) * f;
    const penalty = along < (route.done || 0) - 50 ? 25 : 0;
    if (off + penalty < best.off) best = { off: off + penalty, real: off, i, along, point: [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f] };
  }
  route.done = best.along;
  const left = route.total - best.along;
  return {
    off: best.real, left,
    time: route.duration * left / (route.total || 1),
    rest: [best.point, ...route.line.slice(best.i)],
    next: route.steps.find(s => s.at > best.along + 8) || route.steps.at(-1),
    along: best.along
  };
}

const SIDE = { left: 'à esquerda', right: 'à direita', 'slight left': 'levemente à esquerda', 'slight right': 'levemente à direita',
  'sharp left': 'acentuadamente à esquerda', 'sharp right': 'acentuadamente à direita', straight: 'em frente' };

export function instruction(s) {
  const on = s.street ? ` na ${s.street}` : '';
  if (s.type === 'arrive') return 'Chegada ao destino';
  if (s.type === 'roundabout' || s.type === 'rotary') return `Na rotatória, pegue a ${s.exit || 1}ª saída${on}`;
  if (s.modifier === 'uturn') return `Faça o retorno${on}`;
  if (s.modifier === 'straight' || !s.modifier) return `Siga em frente${on}`;
  if (s.type === 'fork' || s.type.includes('ramp')) return `Mantenha-se ${SIDE[s.modifier]}${on}`;
  return `Vire ${SIDE[s.modifier]}${on}`;
}
export function arrow(s) {
  if (s.type === 'arrive') return '●';
  if (s.type === 'roundabout' || s.type === 'rotary') return '↻';
  return { left: '←', right: '→', 'slight left': '↖', 'slight right': '↗', 'sharp left': '↙', 'sharp right': '↘', uturn: '↶' }[s.modifier] || '↑';
}
export const formatDistance = m => m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(1).replace('.', ',')} km`;
export const formatTime = s => s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : `${Math.floor(s / 3600)} h ${Math.round(s % 3600 / 60)} min`;
