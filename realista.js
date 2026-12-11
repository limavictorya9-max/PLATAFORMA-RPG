/* Vertex VTT — piso da cripta calculado pixel a pixel: pedra com relevo e luz de tocha,
   em vez de formas desenhadas. Substitui ART.crypt. */
ART.crypt = function (pillars) {
  const W = 960, H = 600;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const ctx = canvas.getContext('2d'), image = ctx.createImageData(W, H);

  const hash = (x, y) => { let h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const smooth = (t) => t * t * (3 - 2 * t);
  const noise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = smooth(x - xi), v = smooth(y - yi);
    const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), e = hash(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + e) * u * v;
  };
  const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.1, y * 2.1) * .27 + noise(x * 4.3, y * 4.3) * .15 + noise(x * 9.1, y * 9.1) * .08;
  const clamp = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

  const columns = pillars.map((p) => p.split(',').map((n) => n * 60 + 30));
  const height = new Float32Array(W * H), albedo = new Float32Array(W * H * 3), shade = new Float32Array(W * H);

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    const wx = x + (fbm(x / 23, y / 23) - .5) * 9, wy = y + (fbm(x / 23 + 40, y / 23) - .5) * 9;
    const inside = x > 56 && x < 904 && y > 56 && y < 544;
    let h, tone, edge;

    if (inside) {
      /* Lajes irregulares: cada pixel pertence à pedra de centro mais próximo. */
      const size = 58, gx = Math.floor(wx / size), gy = Math.floor(wy / size);
      let first = 1e9, second = 1e9, id = 0;
      for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
        const cx = gx + ox, cy = gy + oy;
        const px = (cx + .2 + hash(cx, cy) * .6) * size, py = (cy + .2 + hash(cx + 91, cy + 17) * .6) * size;
        const dist = Math.max(Math.abs(wx - px), Math.abs(wy - py)) * .6 + Math.hypot(wx - px, wy - py) * .4;
        if (dist < first) { second = first; first = dist; id = hash(cx + 7, cy + 3); } else if (dist < second) second = dist;
      }
      edge = clamp((second - first - 1) / 7);
      h = smooth(edge) * 5 + fbm(x / 11, y / 11) * 4 + fbm(x / 3, y / 3) * 1.1 + id * 1.5;
      tone = .30 + id * .13 + (fbm(x / 38, y / 38) - .5) * .22;
    } else {
      /* Paredes: blocos mais altos em fiadas. */
      const side = x <= 56 || x >= 904;
      const along = side ? wy : wx, across = side ? wx : wy;
      const row = Math.floor(across / 28), offset = hash(row, 5) * 70;
      const block = Math.floor((along + offset) / 66);
      const joint = Math.min((along + offset) % 66, 66 - ((along + offset) % 66), Math.abs(across % 28), 28 - Math.abs(across % 28));
      edge = clamp((joint - .5) / 5);
      h = 16 + smooth(edge) * 6 + fbm(x / 9, y / 9) * 6 + hash(block, row) * 3;
      tone = .24 + hash(block, row) * .12 + (fbm(x / 30, y / 30) - .5) * .18;
    }

    const grain = (hash(x, y) - .5) * .045;
    const crack = Math.abs(fbm(x / 47 + 11, y / 47 + 5) - .5) < .006 && inside ? .55 : 1;
    const base = (tone + grain) * (.35 + .65 * edge) * crack;
    const moss = clamp((fbm(x / 70 + 3, y / 70 + 9) - .56) * 5) * (1 - edge * .6);
    let r = base * 1.04, g = base * 1.0, b = base * .95;
    r += (.12 - r) * moss * .7; g += (.19 - g) * moss * .7; b += (.09 - b) * moss * .7;

    let occlusion = 1;
    if (inside) occlusion = .45 + .55 * clamp(Math.min(x - 56, 904 - x, y - 56, 544 - y) / 34);

    for (const [px, py] of columns) {
      const dist = Math.hypot(x - px, y - py);
      if (dist < 25) {
        const top = dist < 17;
        h = top ? 34 + fbm(x / 6, y / 6) * 3 : 22 + Math.sqrt(Math.max(0, 25 - dist)) * 3;
        const stone = .40 + fbm(x / 7, y / 7) * .2 - .1;
        r = stone * 1.05; g = stone; b = stone * .93;
        occlusion = 1;
      } else {
        const fall = Math.hypot(x - px - 9, y - py - 11);
        if (fall < 44) occlusion *= .35 + .65 * clamp((fall - 22) / 22);
      }
    }

    height[i] = h; shade[i] = occlusion;
    albedo[i * 3] = r; albedo[i * 3 + 1] = g; albedo[i * 3 + 2] = b;
  }

  const torches = [[220, 60], [540, 60], [868, 60], [220, 540], [540, 540], [868, 540], [60, 320]];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    let nx = height[y * W + Math.max(0, x - 1)] - height[y * W + Math.min(W - 1, x + 1)];
    let ny = height[Math.max(0, y - 1) * W + x] - height[Math.min(H - 1, y + 1) * W + x];
    const length = Math.hypot(nx, ny, 2.2);
    nx /= length; ny /= length;
    const nz = 2.2 / length;
    const sky = Math.max(0, nx * -.35 + ny * -.55 + nz * .75);
    let r = .30 + sky * .38, g = .34 + sky * .40, b = .46 + sky * .46, glow = 0;
    for (const [tx, ty] of torches) {
      const dx = tx - x, dy = ty - y, flat = dx * dx + dy * dy;
      if (flat > 150000) continue;
      const dist = Math.sqrt(flat + 2500);
      const light = Math.max(0, (nx * dx + ny * dy + nz * 50) / dist) * (1.9 / (1 + flat / 11000)) * (1 - flat / 150000);
      r += light * 1.35; g += light * .78; b += light * .36;
      glow += Math.exp(-flat / 130);
    }
    const o = shade[i], vignette = 1 - .38 * (((x - 480) / 560) ** 2 + ((y - 300) / 380) ** 2);
    const tone = (v) => 255 * clamp(Math.pow(v / (1 + v * .28), .95));
    image.data[i * 4] = tone(albedo[i * 3] * r * o * vignette * 1.15 + glow * 1.4);
    image.data[i * 4 + 1] = tone(albedo[i * 3 + 1] * g * o * vignette * 1.15 + glow * .85);
    image.data[i * 4 + 2] = tone(albedo[i * 3 + 2] * b * o * vignette * 1.15 + glow * .35);
    image.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  return canvas.toDataURL('image/jpeg', .9);
};
