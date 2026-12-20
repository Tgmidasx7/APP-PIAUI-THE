/* Mapa de Teresina — MapLibre GL JS auto-hospedado, carregado sob demanda.
   Base da demonstração: OpenFreeMap (OSM/ODbL, atribuição visível).
   Extrusão 3D é opt-in; pixel ratio ≤1,5; lista equivalente na página. */
let map = null;
let markers = [];
let poisRef = [];
let selectRef = null;

function loadCss(href) {
  return new Promise((resolve, reject) => {
    const l = document.createElement('link');
    l.rel = 'stylesheet'; l.href = href;
    l.onload = resolve; l.onerror = () => reject(new Error('CSS do mapa não carregou'));
    document.head.append(l);
  });
}
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src; s.async = true;
    s.onload = resolve; s.onerror = () => reject(new Error('Biblioteca do mapa não carregou'));
    document.head.append(s);
  });
}
function recolor(style) {
  const s = JSON.parse(JSON.stringify(style));
  (s.layers || []).forEach(layer => {
    layer.paint = layer.paint || {};
    const id = (layer.id || '').toLowerCase();
    if (layer.type === 'background') layer.paint['background-color'] = '#020604';
    if (/water|ocean|river|lake/.test(id) && layer.type === 'fill') layer.paint['fill-color'] = '#06351c';
    if (/water|river/.test(id) && layer.type === 'line') layer.paint['line-color'] = '#1f9d63';
    if (/building/.test(id) && layer.type === 'fill') { layer.paint['fill-color'] = '#0a2a16'; layer.paint['fill-outline-color'] = '#14532d'; }
    if (/park|wood|grass|landcover|landuse/.test(id) && layer.type === 'fill') layer.paint['fill-color'] = '#041a0d';
    if (layer.type === 'line' && /road|street|highway|motorway|trunk|primary/.test(id)) {
      layer.paint['line-color'] = /motorway|trunk|primary/.test(id) ? '#37d67a' : '#1d7a45';
    }
    if (layer.type === 'symbol') {
      layer.paint['text-color'] = '#d8ffe2';
      layer.paint['text-halo-color'] = '#020604';
      layer.paint['text-halo-width'] = 1.4;
    }
  });
  return s;
}

export async function initMap(pois, selectPoi, logEvent) {
  poisRef = pois; selectRef = selectPoi;
  if (!window.WebGLRenderingContext) throw new Error('WebGL não disponível');
  await loadCss('assets/vendor/maplibre-gl.css');
  await loadScript('assets/vendor/maplibre-gl.js');
  if (!window.maplibregl) throw new Error('MapLibre não inicializou');
  const styleRes = await fetch('https://tiles.openfreemap.org/styles/dark', { credentials: 'omit', referrerPolicy: 'no-referrer' });
  if (!styleRes.ok) throw new Error(`Base cartográfica HTTP ${styleRes.status}`);
  const style = recolor(await styleRes.json());

  map = new window.maplibregl.Map({
    container: 'map',
    style,
    center: [-42.8016, -5.0892],
    zoom: 12,
    minZoom: 9,
    maxZoom: 18,
    maxBounds: [[-43.05, -5.35], [-42.55, -4.85]],
    pitch: 0,
    bearing: 0,
    pixelRatio: Math.min(window.devicePixelRatio || 1, 1.5),
    attributionControl: { compact: false },
    cooperativeGestures: true,
  });
  map.addControl(new window.maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
  map.addControl(new window.maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
  map.addControl(new window.maplibregl.FullscreenControl(), 'top-right');

  await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('Mapa demorou demais para carregar')), 20000);
    map.on('load', () => { clearTimeout(timer); resolve(); });
    map.on('error', e => { if (e && e.error && /style|tile/i.test(String(e.error.message || ''))) logEvent(`Mapa: ${e.error.message}`); });
  });
  logEvent('Mapa de Teresina carregado (OpenStreetMap/OpenFreeMap, atribuição visível).');

  // Marcadores = pontos públicos verificados (botões acessíveis)
  markers = pois.map((poi, i) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'poi-marker';
    btn.textContent = String(i + 1);
    btn.title = poi.name;
    btn.setAttribute('aria-label', `Ponto ${i + 1}: ${poi.name}`);
    btn.addEventListener('click', () => selectPoi(i, false));
    const marker = new window.maplibregl.Marker({ element: btn })
      .setLngLat([poi.lon, poi.lat])
      .addTo(map);
    return { marker, btn, poi };
  });

  buildControls(logEvent);

  window.__piauiMapSelect = (i, fly) => {
    markers.forEach((m, j) => m.btn.classList.toggle('sel', j === i));
    const poi = poisRef[i];
    if (fly && map) map.flyTo({ center: [poi.lon, poi.lat], zoom: Math.max(map.getZoom(), 14.5), essential: false });
    if (map) {
      const content = document.createElement('div');
      const title = document.createElement('strong'); title.textContent = poi.name;
      const note = document.createElement('p'); note.textContent = poi.note;
      const src = document.createElement('a');
      src.href = poi.source; src.target = '_blank'; src.rel = 'noopener noreferrer';
      src.textContent = 'Fonte da coordenada';
      content.append(title, note, src);
      new window.maplibregl.Popup({ offset: 22, closeButton: true })
        .setLngLat([poi.lon, poi.lat]).setDOMContent(content).addTo(map);
    }
  };
  window.__piauiMapResize = () => { if (map) setTimeout(() => map.resize(), 60); };
  return map;
}

function buildControls(logEvent) {
  const host = document.getElementById('mapControls');
  if (!host || host.dataset.built) return;
  host.dataset.built = '1';
  const mkBtn = (label, pressed, fn) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = label;
    b.setAttribute('aria-pressed', String(pressed));
    b.addEventListener('click', () => fn(b));
    host.append(b); return b;
  };
  mkBtn('Vista da cidade', false, () => map && map.flyTo({ center: [-42.8016, -5.0892], zoom: 12, pitch: 0, bearing: 0 }));
  mkBtn('Centro e pontes', false, () => map && map.flyTo({ center: [-42.808, -5.082], zoom: 13.6, pitch: 0 }));
  mkBtn('Encontro dos Rios', false, () => map && map.flyTo({ center: [-42.8387, -5.0355], zoom: 13.4, pitch: 0 }));
  let is3d = false;
  mkBtn('3D (opt-in)', false, b => {
    if (!map) return;
    is3d = !is3d;
    b.setAttribute('aria-pressed', String(is3d));
    map.easeTo({ pitch: is3d ? 52 : 0, bearing: is3d ? -18 : 0, zoom: is3d ? Math.max(map.getZoom(), 14.2) : map.getZoom() });
    // Extrusão de prédios somente se a base tiver camada de edifícios
    try {
      const layers = map.getStyle().layers || [];
      const building = layers.find(l => /building/.test(l.id) && l.type === 'fill');
      if (is3d && building && !map.getLayer('piaui-3d-buildings')) {
        map.addLayer({
          id: 'piaui-3d-buildings', type: 'fill-extrusion',
          source: building.source, 'source-layer': building['source-layer'],
          minzoom: 14,
          paint: {
            'fill-extrusion-color': '#0e3d1e',
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], ['get', 'height'], 9],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 0.85,
          },
        });
        logEvent('Extrusão 3D ligada (volumetria aproximada da base OSM — demonstração, não dado oficial).');
      }
      if (!is3d && map.getLayer('piaui-3d-buildings')) map.removeLayer('piaui-3d-buildings');
      if (is3d && !building) logEvent('3D: inclinação ligada; base sem camada de prédios para extrusão neste zoom.');
    } catch (err) {
      logEvent(`3D indisponível nesta base: ${err.message}`);
    }
  });
  const cats = [...new Set(poisRef.map(p => p.cat))];
  cats.forEach(cat => {
    mkBtn(`Pontos: ${cat}`, true, b => {
      const on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      markers.forEach(m => {
        if (m.poi.cat === cat) m.btn.style.display = on ? '' : 'none';
      });
    });
  });
  const note = document.createElement('span');
  note.className = 'small muted';
  note.textContent = 'Arraste para explorar · role para zoom até a rua · 3D desligado por padrão em aparelho simples.';
  host.append(note);
}
