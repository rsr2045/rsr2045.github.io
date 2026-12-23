// Monta o estilo do mapa (esquema OpenMapTiles) a partir de uma skin.
const EMPTY = { type: 'FeatureCollection', features: [] };
const width = (a, b) => ['interpolate', ['exponential', 1.5], ['zoom'], 11, a, 19, b];
const isClass = (...c) => ['match', ['get', 'class'], c, true, false];

export function buildLayers(t) {
  const m = t.map;
  const road = (id, classes, color, w1, w2) => [
    { id: `${id}-casing`, type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 11,
      filter: isClass(...classes), layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': m.casing, 'line-width': width(w1 + 1, w2 + 6) } },
    { id, type: 'line', source: 'omt', 'source-layer': 'transportation',
      filter: isClass(...classes), layout: { 'line-join': 'round' },
      paint: { 'line-color': color, 'line-width': width(w1, w2), ...(m.dash && { 'line-dasharray': m.dash }) } }
  ];
  const fill = (id, layer, color, extra = {}) =>
    ({ id, type: 'fill', source: 'omt', 'source-layer': layer, paint: { 'fill-color': color }, ...extra });
  const label = { 'text-color': m.label, 'text-halo-color': m.halo, 'text-halo-width': 1.8 };
  const name = ['coalesce', ['get', 'name:pt'], ['get', 'name']];

  return [
    { id: 'bg', type: 'background', paint: { 'background-color': m.land } },
    fill('landcover', 'landcover', m.green, { filter: isClass('grass', 'wood', 'wetland', 'farmland') }),
    fill('sand', 'landcover', m.sand, { filter: isClass('sand') }),
    fill('park', 'park', m.green),
    fill('water', 'water', m.water),
    { id: 'waterway', type: 'line', source: 'omt', 'source-layer': 'waterway', paint: { 'line-color': m.water, 'line-width': width(1, 8) } },
    ...road('road-minor', ['minor', 'service', 'track', 'path'], m.roadMinor, 0.5, 14),
    ...road('road-major', ['primary', 'secondary', 'tertiary'], m.roadMajor, 1.6, 24),
    ...road('road-highway', ['motorway', 'trunk'], m.highway, 2.2, 30),
    { id: 'road-center', type: 'line', source: 'omt', 'source-layer': 'transportation', minzoom: 15,
      filter: isClass('motorway', 'trunk', 'primary', 'secondary'),
      paint: { 'line-color': m.center || m.land, 'line-opacity': m.center ? 0.9 : 0, 'line-width': 1.2, 'line-dasharray': [4, 4] } },
    { id: 'building-outline', type: 'line', source: 'omt', 'source-layer': 'building', minzoom: 14,
      paint: { 'line-color': m.outline || m.land, 'line-opacity': m.outline ? 1 : 0, 'line-width': 2.5, 'line-blur': 1 } },
    { id: 'building-3d', type: 'fill-extrusion', source: 'omt', 'source-layer': 'building', minzoom: 14,
      filter: ['!=', ['get', 'hide_3d'], true],
      paint: {
        'fill-extrusion-color': ['match', ['%', ['floor', ['/', ['to-number', ['id'], 0], 10]], 4], 0, m.buildings[0], 1, m.buildings[1], 2, m.buildings[2], m.buildings[3]],
        'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 5],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-opacity': m.buildingOpacity
      } },
    { id: 'route-casing', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': m.routeCasing, 'line-width': width(8, 26) } },
    { id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': m.route, 'line-width': width(5, 18) } },
    { id: 'road-label', type: 'symbol', source: 'omt', 'source-layer': 'transportation_name', minzoom: 13,
      layout: { 'symbol-placement': 'line', 'text-field': name, 'text-font': [m.font], 'text-size': 13 }, paint: label },
    { id: 'place-label', type: 'symbol', source: 'omt', 'source-layer': 'place',
      filter: isClass('city', 'town', 'village', 'suburb', 'neighbourhood'),
      layout: { 'text-field': name, 'text-font': [m.font], 'text-size': 15 }, paint: label }
  ];
}

export const buildStyle = (theme, cfg) => ({
  version: 8,
  glyphs: cfg.glyphsUrl,
  sources: {
    omt: { type: 'vector', url: cfg.tilesUrl,
      attribution: '<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://openmaptiles.org">OpenMapTiles</a> Dados © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' },
    route: { type: 'geojson', data: EMPTY }
  },
  layers: buildLayers(theme)
});

// Troca de skin sem recarregar: só atualiza pintura e fontes das camadas.
export function applyTheme(map, from, to) {
  const old = new Map(buildLayers(from).map(l => [l.id, l]));
  for (const layer of buildLayers(to)) {
    const prev = old.get(layer.id);
    for (const key of new Set([...Object.keys(prev.paint || {}), ...Object.keys(layer.paint || {})]))
      map.setPaintProperty(layer.id, key, layer.paint[key]);
    if (layer.layout?.['text-font']) map.setLayoutProperty(layer.id, 'text-font', layer.layout['text-font']);
  }
}
