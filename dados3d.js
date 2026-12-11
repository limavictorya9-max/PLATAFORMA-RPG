/* Vertex VTT — dados 3D desenhados em canvas, sem biblioteca externa.
   Dice3D.show([{ sides: 20, value: 17 }], 'legenda') rola e para com o valor virado para a frente. */
(function () {
  const PHI = (1 + Math.sqrt(5)) / 2;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const signs = (list) => list.reduce((out, v) => out.flatMap((p) => (v ? [[...p, v], [...p, -v]] : [[...p, 0]])), [[]]);
  const cycles = (v) => signs(v).flatMap(([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]]);

  function vertices(sides) {
    if (sides === 4) return [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]];
    if (sides === 6) return signs([1, 1, 1]);
    if (sides === 8) return [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
    if (sides === 12) return [...signs([1, 1, 1]), ...cycles([0, 1 / PHI, PHI])];
    if (sides === 20) return cycles([0, 1, PHI]);
    /* d10: dois polos e um anel em zigue-zague (a altura do zigue-zague deixa as faces planas). */
    const z = (1 - Math.cos(Math.PI / 5)) / (1 + Math.cos(Math.PI / 5));
    const ring = Array.from({ length: 10 }, (_, i) => [Math.cos((i * Math.PI) / 5), Math.sin((i * Math.PI) / 5), i % 2 ? -z : z]);
    return [[0, 0, 1], [0, 0, -1], ...ring];
  }

  /* Acha as faces: todo plano que deixa os outros pontos do mesmo lado. */
  const cache = {};
  function solid(sides) {
    if (cache[sides]) return cache[sides];
    const raw = vertices(sides), radius = Math.max(...raw.map((p) => Math.hypot(...p)));
    const points = raw.map((p) => p.map((n) => n / radius)), faces = [];
    for (let i = 0; i < points.length; i++) for (let j = i + 1; j < points.length; j++) for (let k = j + 1; k < points.length; k++) {
      let normal = unit(cross(sub(points[j], points[i]), sub(points[k], points[i])));
      let offset = dot(normal, points[i]);
      if (offset < 0) { normal = normal.map((n) => -n); offset = -offset; }
      if (points.some((p) => dot(normal, p) > offset + 1e-4) || faces.some((f) => dot(f.normal, normal) > .999)) continue;
      const corners = points.filter((p) => Math.abs(dot(normal, p) - offset) < 1e-4);
      const center = [0, 1, 2].map((a) => corners.reduce((s, p) => s + p[a], 0) / corners.length);
      /* No d10 o topo do número aponta para o polo. */
      const pole = sides === 10 && corners.find((p) => Math.abs(p[2]) > .99);
      const up = unit(sub(pole || corners[0], center)), right = cross(up, normal);
      const angle = (p) => Math.atan2(dot(sub(p, center), up), dot(sub(p, center), right));
      corners.sort((a, b) => angle(a) - angle(b));
      faces.push({ normal, center, up, right, corners });
    }
    return (cache[sides] = faces);
  }

  /* Gira o vetor em torno de um eixo (fórmula de Rodrigues). */
  function spin(v, axis, angle) {
    const c = Math.cos(angle), s = Math.sin(angle), x = cross(axis, v), k = dot(axis, v) * (1 - c);
    return [0, 1, 2].map((i) => v[i] * c + x[i] * s + axis[i] * k);
  }

  function drawDie(ctx, die, cx, cy, size, t) {
    const faces = solid(die.shape), target = faces[die.face];
    const left = Math.pow(1 - Math.min(1, t), 3);
    /* Orientação final: a face sorteada de frente, levemente inclinada para parecer 3D. */
    const orient = (v) => {
      let p = [dot(v, target.right), dot(v, target.up), dot(v, target.normal)];
      p = spin(spin(p, [1, 0, 0], -.22), [0, 1, 0], .18);
      return spin(p, die.axis, left * die.turns);
    };
    const light = unit([-.45, .65, .7]);
    const project = (p) => [cx + p[0] * size, cy - p[1] * size];

    faces
      .map((face, i) => ({ face, i, normal: orient(face.normal) }))
      .filter((f) => f.normal[2] > 0)
      .sort((a, b) => orient(a.face.center)[2] - orient(b.face.center)[2])
      .forEach(({ face, i, normal }) => {
        const shade = Math.max(0, dot(normal, light));
        ctx.beginPath();
        face.corners.forEach((p, n) => ctx[n ? 'lineTo' : 'moveTo'](...project(orient(p))));
        ctx.closePath();
        ctx.fillStyle = `hsl(${die.hue} 68% ${16 + shade * 46}%)`;
        ctx.fill();
        ctx.lineWidth = Math.max(1.5, size / 45);
        ctx.lineJoin = 'round';
        ctx.strokeStyle = `hsl(${die.hue} 90% ${55 + shade * 25}%)`;
        ctx.stroke();

        /* Número "colado" na face: usa os eixos da própria face como eixos do texto. */
        const [x, y] = project(orient(face.center)), r = orient(face.right), u = orient(face.up);
        ctx.save();
        ctx.transform(r[0], -r[1], -u[0], u[1], x, y);
        const scale = { 4: .34, 6: .62, 8: .36, 10: .3, 12: .34, 20: .27 }[die.shape];
        ctx.font = `700 ${size * scale}px 'Space Grotesk', system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = i === die.face ? '#fff' : 'rgba(255,255,255,.6)';
        const label = die.labels[i];
        ctx.fillText(label, 0, 0);
        if (label === '6' || label === '9') ctx.fillRect(-size * scale * .22, size * scale * .5, size * scale * .44, size * scale * .08);
        ctx.restore();
      });
  }

  const box = document.createElement('div');
  box.id = 'dice3d';
  box.setAttribute('aria-hidden', 'true');
  box.setAttribute('popover', 'manual');
  box.innerHTML = '<canvas></canvas><p></p>';
  document.body.append(box);
  const style = document.createElement('style');
  style.textContent = `
#dice3d{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:transparent;overflow:hidden;pointer-events:none;color:#fff}
#dice3d canvas{position:absolute;inset:0;width:100%;height:100%}
#dice3d p{position:absolute;left:50%;top:66%;transform:translateX(-50%);max-width:min(560px,90vw);padding:10px 18px;border-radius:10px;background:rgba(10,10,12,.92);border:1px solid rgba(255,255,255,.18);font:600 15px/1.4 Inter,system-ui,sans-serif;text-align:center;opacity:0;transition:opacity .2s}
#dice3d p.on{opacity:1}`;
  document.head.append(style);

  const canvas = box.querySelector('canvas'), caption = box.querySelector('p');
  let frame = 0, closer = 0;

  function hide() {
    cancelAnimationFrame(frame);
    if (box.matches(':popover-open')) box.hidePopover();
  }

  function show(list, text) {
    if (!list.length) return;
    hide();
    clearTimeout(closer);
    box.showPopover();
    const width = window.innerWidth, height = window.innerHeight, ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const ctx = canvas.getContext('2d');
    const shown = list.slice(0, 8);
    const size = Math.min(shown.length > 3 ? 62 : 92, width / (shown.length * 2.5));

    const dice = shown.map(({ sides, value }, n) => {
      const shape = [4, 6, 8, 10, 12, 20].includes(sides) ? sides : sides === 100 ? 10 : 20;
      const count = solid(shape).length;
      const face = (value - 1) % count;
      /* As outras faces recebem números diferentes do sorteado. */
      const labels = Array.from({ length: count }, (_, i) => String(((value - 1 + (i - face) + count * 100) % Math.max(count, sides)) + 1));
      labels[face] = String(value);
      return { shape, face, labels, axis: unit([Math.random() - .5, Math.random() - .5, Math.random() - .5]), turns: 11 + Math.random() * 6, hue: sides === 20 ? (value === 20 ? 150 : value === 1 ? 0 : 255) : [255, 215, 285, 190][n % 4] };
    });
    caption.textContent = text || '';
    caption.className = '';

    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const began = performance.now(), length = still ? 1 : 1300;
    (function tick(now) {
      const t = Math.min(1, Math.max(0, (now - began) / length));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const ease = 1 - Math.pow(1 - t, 3);
      dice.forEach((die, i) => {
        const goal = width / 2 + (i - (dice.length - 1) / 2) * size * 2.35;
        const x = goal - (1 - ease) * width * .45;
        const bounce = Math.abs(Math.cos(t * Math.PI * 2.5)) * (1 - t) * height * .22;
        const y = height * .46 - bounce;
        ctx.fillStyle = `rgba(0,0,0,${.45 * ease})`;
        ctx.beginPath();
        ctx.ellipse(x, height * .46 + size * 1.08, size * (.85 - bounce / height), size * .18, 0, 0, Math.PI * 2);
        ctx.fill();
        drawDie(ctx, die, x, y, size, t);
      });
      if (t < 1) frame = requestAnimationFrame(tick);
      else caption.className = 'on';
    })(began);
    closer = setTimeout(hide, 3400);
  }

  window.Dice3D = { show, hide };
})();

/* ---------- Bandeja de dados ---------- */
function rollFree(count, sides, mod = 0) {
  const rolls = Array.from({ length: count }, () => d(sides));
  const total = rolls.reduce((a, b) => a + b, 0) + mod;
  const text = `${count}d${sides}: ${rolls.join(' + ')}${mod ? ' (' + signed(mod) + ')' : ''}`;
  showRoll(total, text, count === 1 && sides === 20 ? rolls[0] : undefined);
  Dice3D.show(rolls.map((value) => ({ sides, value })), `${text} = ${total}`);
}
(function () {
  const open = Object.assign(document.createElement('button'), { className: 'btn', textContent: 'Outros dados' });
  open.setAttribute('aria-expanded', 'false');
  const tray = document.createElement('div');
  tray.id = 'diceTray';
  tray.hidden = true;
  tray.setAttribute('role', 'group');
  tray.setAttribute('aria-label', 'Escolher dado');
  tray.innerHTML = `<label>Quantos<select class="field" id="diceCount">${[1, 2, 3, 4, 5, 6].map((n) => `<option>${n}</option>`).join('')}</select></label>` +
    [4, 6, 8, 10, 12, 20, 100].map((s) => `<button class="btn" data-die="${s}">d${s}</button>`).join('');
  $('d20').after(open);
  document.querySelector('.dock').append(tray);
  const style = document.createElement('style');
  style.textContent = `
.dock{position:relative}
#diceTray{position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:8px;width:max-content;max-width:calc(100% - 16px);padding:12px;background:var(--surface);border:1px solid var(--line-2);border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.55);z-index:11}
#diceTray label{display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--text-2)}
#diceTray .btn{min-width:56px;font-family:var(--mono)}`;
  document.head.append(style);
  const toggle = (show) => { tray.hidden = !show; open.setAttribute('aria-expanded', String(show)); };
  open.onclick = () => toggle(tray.hidden);
  tray.onclick = (e) => {
    const button = e.target.closest('[data-die]');
    if (!button) return;
    rollFree(Number($('diceCount').value), Number(button.dataset.die));
    toggle(false);
    open.focus();
  };
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !tray.hidden) { toggle(false); open.focus(); } });
})();
