/* Vertex VTT — régua e formatos de área (esfera, cilindro, cone, linha, cubo).
   As posições são em quadrados do mapa; 1 quadrado = 1,5 m. */

const SHAPE_NAMES = { esfera: 'Esfera', cilindro: 'Cilindro', cone: 'Cone', linha: 'Linha', cubo: 'Cubo' };
const directional = (shape) => shape === 'cone' || shape === 'linha'; /* saem de quem usa */
const CONE_HALF = Math.atan(0.5); /* a ponta do cone é tão larga quanto o comprimento */

/* Quadrados atingidos. Para cone e linha, `from` é quem usa e `to` é para onde aponta.
   Para as outras formas, `to` é o centro da área. */
function areaCells(shape, size, from, to) {
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]), list = [];
  for (let x = 0; x < 16; x++) for (let y = 0; y < 10; y++) {
    const cx = x + .5, cy = y + .5;
    let inside;
    if (directional(shape)) {
      const dx = cx - from[0], dy = cy - from[1];
      const along = dx * Math.cos(angle) + dy * Math.sin(angle);
      const side = Math.abs(dy * Math.cos(angle) - dx * Math.sin(angle));
      inside = along > .4 && (shape === 'cone'
        ? Math.hypot(dx, dy) <= size + .5 && side <= along * .5 + .3
        : along <= size + .3 && side <= .55);
    } else if (shape === 'cubo') inside = Math.max(Math.abs(cx - to[0]), Math.abs(cy - to[1])) <= size + .01;
    else inside = Math.hypot(cx - to[0], cy - to[1]) <= size + .25;
    if (inside) list.push([x, y]);
  }
  return list;
}

/* Desenho da área: quadrados pintados e o contorno da forma. */
function shapeSvg(shape, size, from, to) {
  const px = (n) => n * CELL;
  let svg = areaCells(shape, size, from, to).map(([x, y]) => `<rect class="hit" x="${px(x) + 2}" y="${px(y) + 2}" width="${CELL - 4}" height="${CELL - 4}" rx="6"/>`).join('');
  const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
  if (shape === 'cone') {
    const reach = (size + .5) / Math.cos(CONE_HALF);
    const point = (a) => `${px(from[0] + Math.cos(a) * reach)} ${px(from[1] + Math.sin(a) * reach)}`;
    svg += `<path class="outline" d="M${px(from[0])} ${px(from[1])}L${point(angle - CONE_HALF)}L${point(angle + CONE_HALF)}Z"/>`;
  } else if (shape === 'linha') {
    svg += `<rect class="outline" x="${px(from[0])}" y="${px(from[1]) - CELL / 2}" width="${px(size + .3)}" height="${CELL}" rx="6" transform="rotate(${(angle * 180) / Math.PI} ${px(from[0])} ${px(from[1])})"/>`;
  } else if (shape === 'cubo') {
    svg += `<rect class="outline" x="${px(to[0] - size - .5)}" y="${px(to[1] - size - .5)}" width="${px(size * 2 + 1)}" height="${px(size * 2 + 1)}" rx="6"/>`;
  } else {
    svg += `<circle class="outline" cx="${px(to[0])}" cy="${px(to[1])}" r="${px(size + .5)}"/>`;
    /* O cilindro é uma coluna: o anel de dentro diferencia da esfera. */
    if (shape === 'cilindro') svg += `<ellipse class="outline thin" cx="${px(to[0])}" cy="${px(to[1])}" rx="${px(size + .5) * .72}" ry="${px(size + .5) * .72}"/><circle class="dotmark" cx="${px(to[0])}" cy="${px(to[1])}" r="7"/>`;
  }
  return svg;
}

const centerOf = (t) => [t.x + t.size / 2, t.y + t.size / 2];

/* Quem é atingido se a habilidade for apontada para o quadrado (x, y). */
function hitsFor(userKey, ability, x, y) {
  const cells = new Set(areaCells(ability.shape, ability.area, centerOf(tokens[userKey]), [x + .5, y + .5]).map(String));
  return alive().filter((k) => !(directional(ability.shape) && k === userKey) && cellsOf(tokens[k]).some((c) => cells.has(String(c))));
}

const labelSvg = (x, y, text) => {
  const width = text.length * 8.2 + 20;
  const left = Math.min(960 - width - 4, Math.max(4, x - width / 2)), top = Math.max(4, y - 44);
  return `<g class="tag"><rect x="${left}" y="${top}" width="${width}" height="28" rx="8"/><text x="${left + width / 2}" y="${top + 19}">${text}</text></g>`;
};

/* ---------- Régua ---------- */
const ruler = { on: false, shape: 'linha', keep: false, from: null, to: null, drawing: false };

function rulerSvg() {
  if (!ruler.from) return '';
  const { from, to, shape } = ruler;
  const size = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]));
  const end = [to[0] * CELL, to[1] * CELL];
  if (shape === 'linha') {
    return `<path class="measure" d="M${from[0] * CELL} ${from[1] * CELL}L${end[0]} ${end[1]}"/><circle class="dotmark" cx="${from[0] * CELL}" cy="${from[1] * CELL}" r="6"/><circle class="dotmark" cx="${end[0]}" cy="${end[1]}" r="6"/>` +
      labelSvg(end[0], end[1], `${meters(size)} · ${size} ${size === 1 ? 'passo' : 'passos'}`);
  }
  if (!size) return `<circle class="dotmark" cx="${end[0]}" cy="${end[1]}" r="6"/>`;
  const text = shape === 'cone' ? `Cone de ${meters(size)}` : shape === 'cubo' ? `Cubo de ${meters(size * 2 + 1)}` : `${SHAPE_NAMES[shape]}: raio ${meters(size)}`;
  /* No cone a ponta fica onde você clicou; nas outras formas, ali é o centro. */
  return shapeSvg(shape, size, from, shape === 'cone' ? to : from) + labelSvg(end[0], end[1], text);
}
const paintRuler = () => { const layer = $('rulerLayer'); if (layer) layer.innerHTML = rulerSvg(); };

(function () {
  /* Toda vez que o mapa é redesenhado, recoloca as camadas por cima. */
  const base = drawMap;
  drawMap = function () {
    base();
    $('map').insertAdjacentHTML('beforeend', '<g id="rulerLayer"></g><g id="stepLayer"></g>');
    $('map').classList.toggle('measuring', ruler.on);
    paintRuler();
  };

  const button = Object.assign(document.createElement('button'), { className: 'btn', id: 'measureBtn', innerHTML: 'Medir <kbd>G</kbd>' });
  button.setAttribute('aria-pressed', 'false');
  $('uploadBtn').before(button);

  const panel = document.createElement('div');
  panel.id = 'measureBar';
  panel.hidden = true;
  panel.innerHTML = `<span class="muted">Forma</span>
    <div class="segment" role="group" aria-label="Forma da medida">${['linha', 'cone', 'esfera', 'cilindro', 'cubo'].map((s) => `<button data-shape="${s}" aria-pressed="${s === 'linha'}">${SHAPE_NAMES[s]}</button>`).join('')}</div>
    <label><input type="checkbox" id="measureKeep">Deixar na tela</label>
    <span class="muted">Arraste no mapa. 1 passo = 1,5 m.</span>`;
  document.querySelector('#battle .hintbar').after(panel);

  const toggle = (on) => {
    ruler.on = on; ruler.from = null; ruler.drawing = false;
    panel.hidden = !on;
    button.setAttribute('aria-pressed', String(on));
    button.classList.toggle('primary', on);
    if (on && aim !== null) aim = null;
    render();
  };
  button.onclick = () => toggle(!ruler.on);
  panel.addEventListener('click', (e) => {
    const el = e.target.closest('[data-shape]');
    if (!el) return;
    ruler.shape = el.dataset.shape; ruler.from = null;
    panel.querySelectorAll('[data-shape]').forEach((b) => b.setAttribute('aria-pressed', String(b === el)));
    paintRuler();
  });
  $('measureKeep').onchange = (e) => { ruler.keep = e.target.checked; if (!ruler.keep) { ruler.from = null; paintRuler(); } };

  /* Posição do mouse em quadrados, presa ao centro do quadrado. */
  const cellAt = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform($('map').getScreenCTM().inverse());
    return [Math.floor(p.x / CELL) + .5, Math.floor(p.y / CELL) + .5];
  };
  const wrap = document.querySelector('.map-wrap');
  wrap.addEventListener('pointerdown', (e) => {
    if (!ruler.on) return;
    e.stopPropagation(); e.preventDefault();
    ruler.from = cellAt(e); ruler.to = ruler.from; ruler.drawing = true;
    paintRuler();
  }, true);
  window.addEventListener('pointermove', (e) => { if (ruler.drawing) { ruler.to = cellAt(e); paintRuler(); } });
  window.addEventListener('pointerup', () => {
    if (!ruler.drawing) return;
    ruler.drawing = false;
    if (!ruler.keep) { ruler.from = null; paintRuler(); }
  });
  /* Enquanto mede, cliques no mapa não andam nem atacam. */
  wrap.addEventListener('click', (e) => { if (ruler.on) e.stopPropagation(); }, true);

  /* Passar o mouse num quadrado de movimento mostra quanto vai andar. */
  $('map').addEventListener('pointerover', (e) => {
    const layer = $('stepLayer'), cell = e.target.closest('.cell');
    if (!layer) return;
    if (!cell || ruler.on) { layer.innerHTML = ''; return; }
    const me = actor(), steps = Math.max(Math.abs(me.x - cell.dataset.x), Math.abs(me.y - cell.dataset.y));
    const from = centerOf(me), to = [+cell.dataset.x + me.size / 2, +cell.dataset.y + me.size / 2];
    layer.innerHTML = `<path class="measure" d="M${from[0] * CELL} ${from[1] * CELL}L${to[0] * CELL} ${to[1] * CELL}"/>` +
      labelSvg(to[0] * CELL, to[1] * CELL, `${meters(steps)} de ${meters(move)}`);
  });
  $('map').addEventListener('pointerleave', () => { if ($('stepLayer')) $('stepLayer').innerHTML = ''; });

  document.addEventListener('keydown', (e) => {
    if ($('table').hidden || mode !== 'combat' || document.querySelector('dialog[open]') || e.target.closest('input,textarea,select') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key.toLowerCase() === 'g') toggle(!ruler.on);
    else if (e.key === 'Escape' && ruler.on) toggle(false);
  });

  const style = document.createElement('style');
  style.textContent = `
#measureBar{display:flex;align-items:center;flex-wrap:wrap;gap:10px 14px;padding:6px 14px;border-bottom:1px solid var(--line);background:var(--surface)}
#measureBar label{display:flex;align-items:center;gap:8px;min-height:44px;font-size:13px}
#map.measuring,#map.measuring *{cursor:crosshair}
#rulerLayer,#stepLayer,#blast{pointer-events:none}
.hit{fill:rgba(239,68,68,.30)}
.outline{fill:rgba(251,191,36,.07);stroke:#FBBF24;stroke-width:3;stroke-dasharray:12 7;stroke-linejoin:round}
.outline.thin{fill:none;stroke-width:1.5;stroke-dasharray:4 5}
.measure{fill:none;stroke:#FBBF24;stroke-width:4;stroke-dasharray:10 6;stroke-linecap:round}
.dotmark{fill:#FBBF24;stroke:#14100A;stroke-width:2}
.tag rect{fill:rgba(10,10,12,.94);stroke:#FBBF24}
.tag text{fill:#fff;font:700 14px var(--body);text-anchor:middle}`;
  document.head.append(style);
})();
