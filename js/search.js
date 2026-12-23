// Busca no Nominatim, seguindo a política de uso:
// https://operations.osmfoundation.org/policies/nominatim/
// Só busca quando o usuário envia (sem autocompletar), no máximo 1 por segundo, com cache.
const KEY = 'busca-cache-v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let queue = Promise.resolve(), lastCall = 0;

export function searchAddress(url, text, near) {
  const q = text.trim();
  const params = new URLSearchParams({ q, format: 'jsonv2', limit: '6', 'accept-language': 'pt-BR' });
  // Prioriza resultados perto de você (sem excluir os distantes).
  if (near) params.set('viewbox', [near[0] - .3, near[1] + .3, near[0] + .3, near[1] - .3].map(n => n.toFixed(1)).join(','));
  const id = params.toString().toLowerCase();
  const job = queue.then(async () => {
    const cache = load();
    if (cache[id]) return cache[id];
    let other = 0;
    try { other = Number(localStorage.getItem('busca-ultima')) || 0; } catch {}
    const wait = Math.max(lastCall, other) + 1100 - Date.now();
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
    lastCall = Date.now(); save('busca-ultima', lastCall);
    const res = await fetch(`${url}?${params}`, { signal: AbortSignal.timeout(12000) });
    if (!res.ok) throw new Error(`Busca indisponível (${res.status})`);
    const list = (await res.json()).map(r => ({
      name: r.name || r.display_name.split(',')[0], detail: r.display_name, pos: [Number(r.lon), Number(r.lat)] }));
    cache[id] = list;
    save(KEY, Object.fromEntries(Object.entries(cache).slice(-80)));
    return list;
  });
  queue = job.catch(() => {});
  return job;
}
