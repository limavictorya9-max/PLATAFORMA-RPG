/* Arte do Vertex VTT, pintada em canvas no navegador. Cada função devolve uma imagem (data URL). */
(function () {
  let seed = 7;
  const rnd = (a = 1, b = 0) => {
    seed = (seed * 16807) % 2147483647;
    return b + (seed / 2147483647) * (a - b);
  };
  const pick = (list) => list[Math.floor(rnd(list.length))];
  const TAU = Math.PI * 2;

  function canvas(w, h, scale) {
    const c = document.createElement('canvas');
    c.width = w * scale;
    c.height = h * scale;
    const g = c.getContext('2d');
    g.scale(scale, scale);
    return [c, g];
  }
  function rect(g, x, y, w, h, color) { g.fillStyle = color; g.fillRect(x, y, w, h); }
  function circle(g, x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  function speckle(g, x, y, w, h, count, colors, size = 1.6) {
    for (let i = 0; i < count; i++) rect(g, x + rnd(w), y + rnd(h), rnd(size, .4), rnd(size, .4), pick(colors));
  }
  function glow(g, x, y, r, color, mode = 'lighter') {
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, color);
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.save();
    g.globalCompositeOperation = mode;
    circle(g, x, y, r, gr);
    g.restore();
  }
  function vignette(g, w, h, strength) {
    const gr = g.createRadialGradient(w / 2, h / 2, h * .3, w / 2, h / 2, w * .68);
    gr.addColorStop(0, 'rgba(0,0,0,0)');
    gr.addColorStop(1, `rgba(0,0,0,${strength})`);
    rect(g, 0, 0, w, h, gr);
  }
  function stone(g, x, y, w, h, light) {
    g.fillStyle = `hsl(${rnd(250, 215)} ${rnd(10, 5)}% ${light + rnd(5, -5)}%)`;
    g.beginPath();
    g.moveTo(x + rnd(5, 1), y + rnd(4, 1));
    g.lineTo(x + w - rnd(5, 1), y + rnd(4, 1));
    g.lineTo(x + w - rnd(4, 1), y + h - rnd(5, 1));
    g.lineTo(x + rnd(4, 1), y + h - rnd(4, 1));
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,.09)';
    g.lineWidth = 1;
    g.beginPath(); g.moveTo(x + 4, y + h - 5); g.lineTo(x + 4, y + 4); g.lineTo(x + w - 5, y + 4); g.stroke();
  }

  /* ---------- Cripta (combate). Grid de 60px, área jogável de 60,60 a 900,540. ---------- */
  function crypt(pillars) {
    seed = 41;
    const [c, g] = canvas(960, 600, 2);
    rect(g, 0, 0, 960, 600, '#0c0b0f');
    speckle(g, 0, 0, 960, 600, 3000, ['#1c1a22', '#16141b', '#232028'], 4);
    rect(g, 60, 60, 840, 480, '#1b1a20');
    for (let y = 60; y < 540; y += 60) {
      for (let x = 60; x < 900; x += 60) {
        const roll = rnd();
        if (roll < .55) stone(g, x, y, 60, 60, 27);
        else if (roll < .78) { stone(g, x, y, 60, 30, 26); stone(g, x, y + 30, 60, 30, 28); }
        else { stone(g, x, y, 30, 60, 28); stone(g, x + 30, y, 30, 60, 25); }
      }
    }
    speckle(g, 60, 60, 840, 480, 5000, ['rgba(0,0,0,.35)', 'rgba(255,255,255,.08)'], 2);
    for (let i = 0; i < 26; i++) { /* rachaduras */
      let x = rnd(880, 80), y = rnd(520, 80);
      g.strokeStyle = 'rgba(5,4,8,.55)'; g.lineWidth = rnd(1.4, .5);
      g.beginPath(); g.moveTo(x, y);
      for (let j = 0; j < 4; j++) { x += rnd(18, -8); y += rnd(14, -14); g.lineTo(x, y); }
      g.stroke();
    }
    for (let i = 0; i < 22; i++) glow(g, rnd(890, 70), pick([rnd(140, 62), rnd(538, 450)]), rnd(48, 16), 'rgba(70,110,60,.28)', 'source-over');

    /* tapete */
    rect(g, 128, 246, 700, 108, 'rgba(0,0,0,.35)');
    rect(g, 124, 242, 700, 108, '#5a1822');
    g.strokeStyle = '#a77b35'; g.lineWidth = 3; g.strokeRect(132, 250, 684, 92);
    g.lineWidth = 1; g.strokeRect(139, 257, 670, 78);
    for (let x = 175; x < 800; x += 58) {
      g.strokeStyle = 'rgba(214,165,80,.5)';
      g.beginPath(); g.moveTo(x, 280); g.lineTo(x + 16, 296); g.lineTo(x, 312); g.lineTo(x - 16, 296); g.closePath(); g.stroke();
    }
    speckle(g, 124, 242, 700, 108, 1400, ['rgba(0,0,0,.35)', 'rgba(255,200,160,.12)'], 2.4);

    /* círculo ritual */
    g.strokeStyle = 'rgba(150,115,255,.55)'; g.lineWidth = 2;
    [66, 52].forEach((r) => { g.beginPath(); g.arc(720, 180, r, 0, TAU); g.stroke(); });
    g.beginPath();
    for (let i = 0; i <= 5; i++) {
      const a = -Math.PI / 2 + (i * 2 * TAU) / 5;
      g[i ? 'lineTo' : 'moveTo'](720 + Math.cos(a) * 52, 180 + Math.sin(a) * 52);
    }
    g.stroke();
    glow(g, 720, 180, 110, 'rgba(110,70,255,.3)');

    for (let i = 0; i < 90; i++) { /* entulho e ossos */
      const x = rnd(885, 72), y = pick([rnd(105, 68), rnd(532, 495)]);
      circle(g, x + 2, y + 2, rnd(4.5, 1.5), 'rgba(0,0,0,.5)');
      circle(g, x, y, rnd(4, 1.2), pick(['#595563', '#474350', '#bcb29a']));
    }

    /* sombra interna e paredes */
    [[60, 60, 840, 34, 0, 1], [60, 506, 840, 34, 0, -1], [60, 60, 34, 480, 1, 0], [866, 60, 34, 480, -1, 0]].forEach(([x, y, w, h, dx, dy]) => {
      const gr = g.createLinearGradient(dx < 0 ? x + w : x, dy < 0 ? y + h : y, dx > 0 ? x + w : dx < 0 ? x : x, dy > 0 ? y + h : dy < 0 ? y : y);
      gr.addColorStop(0, 'rgba(0,0,0,.65)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      rect(g, x, y, w, h, gr);
    });
    for (let x = 32; x < 928;) { const w = Math.min(rnd(62, 30), 928 - x); stone(g, x, 32, w, 28, 40); stone(g, x, 540, w, 28, 34); x += w; }
    for (let y = 60; y < 540;) { const h = Math.min(rnd(56, 28), 540 - y); stone(g, 32, y, 28, h, 37); stone(g, 900, y, 28, h, 37); y += h; }

    pillars.forEach((p) => {
      const [col, row] = p.split(',').map(Number);
      const x = col * 60 + 30, y = row * 60 + 30;
      glow(g, x + 8, y + 10, 42, 'rgba(0,0,0,.9)', 'source-over');
      rect(g, x - 26, y - 26, 52, 52, '#3d3946');
      const gr = g.createRadialGradient(x - 8, y - 10, 2, x, y, 25);
      gr.addColorStop(0, '#9a95a8'); gr.addColorStop(1, '#3b3745');
      circle(g, x, y, 22, gr);
      g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.stroke();
      speckle(g, x - 18, y - 18, 36, 36, 60, ['rgba(0,0,0,.35)', 'rgba(255,255,255,.14)']);
    });

    rect(g, 0, 0, 960, 600, 'rgba(8,10,30,.28)');
    [[180, 60], [480, 60], [780, 60], [180, 540], [480, 540], [780, 540], [60, 300], [900, 300]].forEach(([x, y]) => {
      glow(g, x, y, 190, 'rgba(255,140,40,.34)');
      glow(g, x, y, 34, 'rgba(255,200,90,.9)');
      circle(g, x, y, 4, '#fff1c4');
    });
    vignette(g, 960, 600, .6);
    return c.toDataURL('image/jpeg', .92);
  }

  /* ---------- Cidade murada (exploração) ---------- */
  function city() {
    seed = 913;
    const [c, g] = canvas(960, 600, 2);
    rect(g, 0, 0, 960, 600, '#6f8250');
    speckle(g, 0, 0, 960, 600, 9000, ['#7f9159', '#61743f', '#8a995f', '#566b3b'], 4);

    const wall = [[70, 80], [270, 30], [640, 34], [890, 90], [915, 320], [850, 530], [560, 575], [250, 562], [60, 470], [40, 250]];
    const path = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); };
    path(wall); g.closePath(); g.fillStyle = 'rgba(176,156,112,.5)'; g.fill();
    speckle(g, 80, 70, 800, 470, 2600, ['rgba(120,100,65,.4)', 'rgba(225,205,160,.35)'], 3);

    const roads = [];
    const curve = (a, b, d, width) => {
      const pts = [];
      for (let t = 0; t <= 1.001; t += .025) {
        const u = 1 - t;
        pts.push([u * u * a[0] + 2 * u * t * b[0] + t * t * d[0], u * u * a[1] + 2 * u * t * b[1] + t * t * d[1]]);
      }
      roads.push({ pts, width });
    };
    curve([30, 285], [480, 330], [935, 270], 20);
    curve([455, 25], [500, 300], [440, 585], 20);
    curve([120, 120], [300, 330], [210, 530], 12);
    curve([820, 120], [640, 300], [780, 520], 12);
    curve([140, 170], [470, 20], [800, 160], 12);
    curve([130, 440], [470, 590], [800, 440], 12);
    curve([250, 60], [300, 180], [450, 190], 10);
    curve([465, 420], [640, 390], [670, 560], 10);

    g.lineCap = 'round'; g.lineJoin = 'round';
    [['#8d7a52', 5], ['#d8c598', 0]].forEach(([color, extra]) => {
      roads.forEach((r) => { path(r.pts); g.strokeStyle = color; g.lineWidth = r.width + extra; g.stroke(); });
    });

    const inside = (x, y) => {
      let hit = false;
      for (let i = 0, j = wall.length - 1; i < wall.length; j = i++) {
        const [xi, yi] = wall[i], [xj, yj] = wall[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
      }
      return hit;
    };
    const nearRoad = (x, y, gap) => roads.some((r) => r.pts.some(([px, py]) => Math.hypot(px - x, py - y) < r.width / 2 + gap));
    const plaza = (x, y, gap) => Math.hypot(x - 470, y - 298) < 52 + gap;
    const taken = [];
    const free = (x, y, r) => inside(x - r, y - r) && inside(x + r, y + r) && inside(x + r, y - r) && inside(x - r, y + r) &&
      !nearRoad(x, y, r * .8) && !plaza(x, y, r) && taken.every(([tx, ty, tr]) => Math.hypot(tx - x, ty - y) > tr + r);

    /* lavouras */
    [[170, 190, 78, 52, .2], [690, 400, 82, 56, -.25], [330, 460, 70, 44, .1], [720, 190, 66, 46, .3]].forEach(([x, y, w, h, a]) => {
      g.save(); g.translate(x, y); g.rotate(a);
      rect(g, -w / 2, -h / 2, w, h, '#b99a55');
      for (let i = -w / 2 + 3; i < w / 2; i += 7) rect(g, i, -h / 2 + 3, 3, h - 6, '#8c7a38');
      g.restore();
      taken.push([x, y, Math.max(w, h) / 2]);
    });

    function tree(x, y, r) {
      circle(g, x + r * .5, y + r * .6, r, 'rgba(20,30,10,.38)');
      circle(g, x, y, r, '#3f5c2a');
      circle(g, x - r * .25, y - r * .25, r * .68, '#557a35');
      circle(g, x - r * .4, y - r * .4, r * .32, '#7a9d4b');
    }
    function house(x, y, w, h, angle) {
      const [roofA, roofB] = pick([['#b85c38', '#8f4128'], ['#a8492f', '#7e3321'], ['#8b6a4a', '#684c33'], ['#707782', '#515864'], ['#c0784a', '#955632']]);
      g.save(); g.translate(x + 5, y + 6); g.rotate(angle); rect(g, -w / 2, -h / 2, w, h, 'rgba(25,18,8,.4)'); g.restore();
      g.save(); g.translate(x, y); g.rotate(angle);
      rect(g, -w / 2, -h / 2, w, h / 2, roofA);
      rect(g, -w / 2, 0, w, h / 2, roofB);
      for (let i = -w / 2 + 3; i < w / 2; i += 4) rect(g, i, -h / 2, 1, h, 'rgba(0,0,0,.16)');
      rect(g, -w / 2, -1, w, 1.6, 'rgba(255,230,200,.55)');
      g.strokeStyle = 'rgba(40,22,10,.8)'; g.lineWidth = 1; g.strokeRect(-w / 2, -h / 2, w, h);
      if (rnd() < .5) rect(g, rnd(w / 2 - 6, -w / 2 + 2), -h / 2 + 2, 4, 4, '#3c332c');
      g.restore();
    }

    for (let i = 0; i < 5000; i++) {
      const x = rnd(900, 60), y = rnd(560, 45), w = rnd(32, 16), h = rnd(20, 12), r = Math.hypot(w, h) / 2;
      if (!free(x, y, r)) continue;
      let best = null, dist = 1e9;
      roads.forEach((rd) => rd.pts.forEach((p, k) => {
        const d = Math.hypot(p[0] - x, p[1] - y);
        if (d < dist) { dist = d; const q = rd.pts[k + 1] || rd.pts[k - 1]; best = Math.atan2(q[1] - p[1], q[0] - p[0]); }
      }));
      house(x, y, w, h, best + rnd(.12, -.12));
      taken.push([x, y, r * .9]);
    }
    for (let i = 0; i < 2600; i++) {
      const x = rnd(900, 60), y = rnd(560, 45), r = rnd(8, 4);
      if (free(x, y, r * .7)) { tree(x, y, r); taken.push([x, y, r * .7]); }
    }
    for (let i = 0; i < 700; i++) {
      const x = rnd(960), y = rnd(600);
      if (!inside(x, y) && !nearRoad(x, y, 8)) tree(x, y, rnd(12, 5));
    }

    /* praça e fonte */
    circle(g, 470, 298, 48, '#d9c89f');
    g.strokeStyle = '#a38d5f'; g.lineWidth = 2;
    [48, 34].forEach((r) => { g.beginPath(); g.arc(470, 298, r, 0, TAU); g.stroke(); });
    circle(g, 473, 302, 18, 'rgba(30,20,10,.35)');
    circle(g, 470, 298, 18, '#b9b3a5');
    circle(g, 470, 298, 13, '#4bb6c8');
    circle(g, 466, 294, 5, '#a9e5ec');

    /* muralha */
    g.save(); g.translate(5, 7); path(wall); g.closePath(); g.strokeStyle = 'rgba(20,15,5,.4)'; g.lineWidth = 15; g.stroke(); g.restore();
    path(wall); g.closePath(); g.strokeStyle = '#6d6a62'; g.lineWidth = 14; g.stroke();
    g.strokeStyle = '#b5b1a4'; g.lineWidth = 8; g.stroke();
    g.setLineDash([3, 6]); g.strokeStyle = '#57544d'; g.lineWidth = 11; g.stroke(); g.setLineDash([]);
    wall.forEach(([x, y]) => {
      circle(g, x + 6, y + 8, 19, 'rgba(20,15,5,.4)');
      circle(g, x, y, 18, '#6d6a62'); circle(g, x, y, 13, '#c3bfb2'); circle(g, x, y, 7, '#8d4a34');
    });

    glow(g, 200, 80, 520, 'rgba(255,225,160,.16)');
    vignette(g, 960, 600, .4);
    return c.toDataURL('image/jpeg', .92);
  }

  /* ---------- Taverna (modo narrativo) ---------- */
  function tavern() {
    seed = 2024;
    const W = 1600, H = 900;
    const [c, g] = canvas(W, H, 1);

    /* parede de tábuas */
    for (let x = 0; x < W; x += 74) {
      rect(g, x, 0, 74, 650, `hsl(22 ${rnd(34, 24)}% ${rnd(15, 10)}%)`);
      rect(g, x, 0, 3, 650, 'rgba(0,0,0,.6)');
      for (let i = 0; i < 14; i++) rect(g, x + rnd(68, 6), rnd(650), rnd(2, .6), rnd(170, 30), pick(['rgba(0,0,0,.3)', 'rgba(255,190,130,.07)']));
    }
    /* chão em perspectiva */
    rect(g, 0, 650, W, 250, '#22150d');
    for (let i = -14; i <= 14; i++) {
      g.fillStyle = `hsl(24 ${rnd(40, 30)}% ${rnd(15, 9)}%)`;
      g.beginPath(); g.moveTo(800 + i * 82, 650); g.lineTo(800 + (i + 1) * 82, 650); g.lineTo(800 + (i + 1) * 190, 900); g.lineTo(800 + i * 190, 900); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineWidth = 3; g.beginPath(); g.moveTo(800 + i * 82, 650); g.lineTo(800 + i * 190, 900); g.stroke();
    }
    speckle(g, 0, 650, W, 250, 2200, ['rgba(0,0,0,.4)', 'rgba(255,190,120,.1)'], 3);

    /* vigas */
    const beam = (x, y, w, h) => {
      rect(g, x + 8, y + 10, w, h, 'rgba(0,0,0,.45)');
      rect(g, x, y, w, h, '#2b1a10');
      rect(g, x, y, w > h ? w : 5, w > h ? 5 : h, 'rgba(255,180,110,.12)');
      speckle(g, x, y, w, h, (w * h) / 160, ['rgba(0,0,0,.5)', 'rgba(255,180,110,.08)'], 6);
    };
    beam(0, 60, W, 46); beam(90, 0, 44, 650); beam(1470, 0, 44, 650); beam(0, 636, W, 24);

    /* janela com noite chuvosa */
    const arch = () => { g.beginPath(); g.moveTo(240, 480); g.lineTo(240, 290); g.arc(390, 290, 150, Math.PI, 0); g.lineTo(540, 480); g.closePath(); };
    g.save(); arch(); g.clip();
    const sky = g.createLinearGradient(0, 140, 0, 480);
    sky.addColorStop(0, '#0d1b35'); sky.addColorStop(1, '#33507a');
    rect(g, 240, 130, 300, 360, sky);
    glow(g, 460, 225, 90, 'rgba(190,210,255,.55)');
    circle(g, 460, 225, 27, '#e6eeff');
    [[240, 400, 80], [310, 370, 66], [372, 420, 74], [444, 385, 96]].forEach(([x, y, w]) => {
      g.fillStyle = '#0b1223';
      g.beginPath(); g.moveTo(x, 490); g.lineTo(x, y); g.lineTo(x + w / 2, y - 34); g.lineTo(x + w, y); g.lineTo(x + w, 490); g.fill();
      for (let i = 0; i < 3; i++) rect(g, x + rnd(w - 12, 6), y + rnd(60, 10), 6, 8, '#f5b454');
    });
    g.strokeStyle = 'rgba(190,215,255,.45)';
    for (let i = 0; i < 230; i++) {
      const x = rnd(580, 230), y = rnd(480, 130);
      g.lineWidth = rnd(1.5, .5); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 7, y + rnd(28, 12)); g.stroke();
    }
    g.restore();
    arch(); g.strokeStyle = '#4a2f1d'; g.lineWidth = 22; g.stroke();
    g.strokeStyle = 'rgba(255,190,120,.18)'; g.lineWidth = 3; g.stroke();
    rect(g, 385, 142, 10, 338, '#3b2517'); rect(g, 240, 300, 300, 10, '#3b2517'); rect(g, 240, 392, 300, 8, '#3b2517');
    rect(g, 218, 478, 344, 22, '#573824');

    /* prateleiras com garrafas */
    [220, 330].forEach((y) => {
      rect(g, 1215, y + 6, 230, 14, 'rgba(0,0,0,.5)'); rect(g, 1210, y, 230, 14, '#5a3a22');
      for (let x = 1225; x < 1415; x += rnd(36, 26)) {
        const h = rnd(62, 34), color = pick(['#2f5d46', '#6d2f2a', '#7a5a1f', '#2e4768', '#4b3560']);
        rect(g, x, y - h * .65, 20, h * .65, color);
        rect(g, x + 6, y - h, 8, h * .4, color);
        rect(g, x + 3, y - h * .6, 3, h * .5, 'rgba(255,225,180,.35)');
      }
    });

    /* lareira */
    rect(g, 680, 250, 390, 400, 'rgba(0,0,0,.45)');
    for (let y = 260, row = 0; y < 650; y += 34, row++) {
      for (let x = 668 - (row % 2) * 30; x < 1048; x += 64) stone(g, Math.max(668, x), y, Math.min(64, 1048 - Math.max(668, x), x + 64 - 668), 34, 30);
    }
    rect(g, 640, 232, 436, 32, '#5b3b24'); rect(g, 640, 232, 436, 6, '#8a6040');
    const hole = () => { g.beginPath(); g.moveTo(752, 640); g.lineTo(752, 450); g.arc(858, 450, 106, Math.PI, 0); g.lineTo(964, 640); g.closePath(); };
    hole(); g.fillStyle = '#0d0605'; g.fill();
    g.save(); hole(); g.clip();
    glow(g, 858, 610, 170, 'rgba(255,95,10,.9)');
    const flame = (x, w, h, color) => {
      g.fillStyle = color; g.beginPath(); g.moveTo(x - w, 620);
      g.bezierCurveTo(x - w, 620 - h * .5, x - w * .1, 620 - h * .55, x + rnd(14, -14), 620 - h);
      g.bezierCurveTo(x + w * .15, 620 - h * .5, x + w, 620 - h * .45, x + w, 620);
      g.fill();
    };
    g.filter = 'blur(3px)';
    for (let i = 0; i < 9; i++) flame(rnd(925, 790), rnd(36, 18), rnd(150, 70), 'rgba(238,98,20,.75)');
    for (let i = 0; i < 6; i++) flame(rnd(900, 815), rnd(24, 12), rnd(105, 55), 'rgba(255,170,40,.85)');
    for (let i = 0; i < 4; i++) flame(rnd(885, 830), rnd(14, 8), rnd(65, 35), 'rgba(255,235,160,.95)');
    g.filter = 'none';
    g.strokeStyle = '#2a150b'; g.lineWidth = 18; g.lineCap = 'round';
    g.beginPath(); g.moveTo(785, 612); g.lineTo(920, 632); g.moveTo(795, 636); g.lineTo(930, 610); g.stroke();
    for (let i = 0; i < 40; i++) circle(g, rnd(940, 775), rnd(580, 400), rnd(2.4, .6), '#ffc46a');
    g.restore();

    /* lampião */
    const lamp = (x, y) => {
      g.strokeStyle = '#120b07'; g.lineWidth = 3; g.beginPath(); g.moveTo(x, 106); g.lineTo(x, y - 24); g.stroke();
      glow(g, x, y, 190, 'rgba(255,165,60,.38)');
      rect(g, x - 17, y - 24, 34, 48, '#ffc766'); rect(g, x - 22, y - 30, 44, 9, '#1c110a'); rect(g, x - 22, y + 22, 44, 9, '#1c110a');
      rect(g, x - 2, y - 24, 4, 48, '#1c110a');
    };
    lamp(620, 180); lamp(1135, 190);

    rect(g, 0, 0, W, H, 'rgba(14,10,34,.3)');
    glow(g, 858, 560, 560, 'rgba(255,115,25,.34)');
    glow(g, 390, 330, 300, 'rgba(70,120,210,.22)');

    /* mesa, canecas e vela */
    g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(430, 812, 260, 36, 0, 0, TAU); g.fill();
    rect(g, 405, 720, 40, 110, '#241309');
    g.fillStyle = '#5a361d'; g.beginPath(); g.ellipse(425, 712, 220, 44, 0, 0, TAU); g.fill();
    g.strokeStyle = '#a56c38'; g.lineWidth = 4; g.beginPath(); g.ellipse(425, 708, 218, 41, 0, 0, TAU); g.stroke();
    [[330, 640], [515, 654]].forEach(([x, y]) => {
      rect(g, x, y, 46, 58, '#7b5732'); rect(g, x, y + 10, 46, 6, '#3b2815'); rect(g, x, y + 40, 46, 6, '#3b2815');
      rect(g, x + 4, y - 7, 38, 11, '#e9dcc0');
      g.strokeStyle = '#7b5732'; g.lineWidth = 8; g.beginPath(); g.arc(x + 48, y + 28, 14, -1.4, 1.4); g.stroke();
    });
    rect(g, 424, 640, 14, 60, '#e7d9b8');
    glow(g, 431, 622, 120, 'rgba(255,180,70,.55)');
    g.fillStyle = '#ffe3a0'; g.beginPath(); g.ellipse(431, 624, 6, 15, 0, 0, TAU); g.fill();

    /* figura encapuzada */
    g.fillStyle = '#08060a';
    g.beginPath(); g.moveTo(1150, 900);
    g.bezierCurveTo(1150, 700, 1195, 575, 1262, 552);
    g.bezierCurveTo(1235, 470, 1285, 425, 1335, 428);
    g.bezierCurveTo(1395, 432, 1428, 490, 1400, 556);
    g.bezierCurveTo(1475, 590, 1530, 720, 1540, 900);
    g.fill();
    g.strokeStyle = 'rgba(255,140,50,.55)'; g.lineWidth = 4;
    g.beginPath(); g.moveTo(1156, 880); g.bezierCurveTo(1158, 705, 1198, 578, 1262, 552); g.bezierCurveTo(1237, 475, 1282, 430, 1330, 429); g.stroke();

    for (let i = 0; i < 130; i++) circle(g, rnd(1300, 450), rnd(760, 180), rnd(1.8, .4), 'rgba(255,200,130,.5)');
    vignette(g, W, H, .78);
    return c.toDataURL('image/jpeg', .92);
  }

  /* ---------- Mapa de mundo (capas das campanhas) ---------- */
  function world(number, theme) {
    seed = number;
    const themes = {
      verde: { sea: '#1d4a63', land: '#7f9557', dark: '#4f6a36', sand: '#d3bd85' },
      brasa: { sea: '#2a1620', land: '#a8582f', dark: '#6e2f22', sand: '#e0a45c' },
      gelo: { sea: '#2b4a6b', land: '#c3d3dc', dark: '#7e99ab', sand: '#e8f0f3' },
      arcano: { sea: '#17102f', land: '#5b3f9c', dark: '#35236a', sand: '#a98be8' }
    };
    const t = themes[theme];
    const [c, g] = canvas(640, 360, 1);
    rect(g, 0, 0, 640, 360, t.sea);
    speckle(g, 0, 0, 640, 360, 1400, ['rgba(255,255,255,.1)', 'rgba(0,0,0,.18)'], 3);
    const blob = (x, y, r) => {
      const pts = [];
      for (let i = 0; i < 46; i++) {
        const a = (i / 46) * TAU, k = r * rnd(1.22, .78);
        pts.push([x + Math.cos(a) * k * 1.35, y + Math.sin(a) * k]);
      }
      const trace = () => { g.beginPath(); pts.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](px, py)); g.closePath(); };
      g.lineJoin = 'round';
      trace(); g.strokeStyle = 'rgba(255,255,255,.14)'; g.lineWidth = 18; g.stroke();
      trace(); g.strokeStyle = t.sand; g.lineWidth = 7; g.stroke();
      trace(); g.fillStyle = t.land; g.fill();
      g.save(); trace(); g.clip();
      for (let i = 0; i < 12; i++) glow(g, x + rnd(r, -r), y + rnd(r, -r), rnd(r * .7, 20), t.dark, 'source-over');
      speckle(g, x - r * 1.5, y - r * 1.2, r * 3, r * 2.4, 700, ['rgba(0,0,0,.25)', 'rgba(255,255,255,.18)'], 2.4);
      for (let i = 0; i < 34; i++) {
        const mx = x + rnd(r, -r), my = y + rnd(r * .8, -r * .8), s = rnd(13, 6);
        g.fillStyle = t.dark; g.beginPath(); g.moveTo(mx - s, my + s * .7); g.lineTo(mx, my - s); g.lineTo(mx + s, my + s * .7); g.fill();
        g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(mx, my - s); g.lineTo(mx + s, my + s * .7); g.lineTo(mx + s * .2, my + s * .2); g.fill();
      }
      g.restore();
    };
    blob(rnd(300, 200), rnd(210, 150), rnd(120, 100));
    blob(rnd(540, 460), rnd(150, 80), rnd(66, 46));
    blob(rnd(520, 440), rnd(310, 270), rnd(42, 28));
    g.setLineDash([6, 8]); g.strokeStyle = 'rgba(255,240,200,.8)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(180, 220); g.bezierCurveTo(260, 90, 370, 300, 490, 120); g.stroke(); g.setLineDash([]);
    [[180, 220], [490, 120]].forEach(([x, y]) => { circle(g, x, y, 7, '#f5c04a'); circle(g, x, y, 3, '#3a2408'); });
    vignette(g, 640, 360, .65);
    return c.toDataURL('image/jpeg', .9);
  }

  window.ART = { crypt, city, tavern, world };
})();
