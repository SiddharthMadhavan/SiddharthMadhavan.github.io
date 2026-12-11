// A celestial eye. Sample an engraved field once, then project a rotating
// iris and orbital rings into a character buffer. Only glyphs reach canvas.
export function watcher(canvas, motion) {
  const ctx = canvas.getContext("2d"),
    tau = Math.PI * 2;
  let cols,
    rows,
    base,
    cells,
    atlas,
    cellW,
    cellH,
    visible = false,
    timer,
    frame,
    x = 0,
    y = 0;
  const glyphs = " .:;-=+*xX#%@/\\|oO'";
  const palette = [
    "#284d32",
    "#346b40",
    "#4c9054",
    "#61bc70",
    "#86e88d",
    "#acffaf",
    "#d3ffd5",
    "#ecffeb",
  ];
  function stamp(u, v, light, char) {
    const a = Math.round(((u + 1) * cols) / 2),
      b = Math.round((v * 0.5 * cols) / 1.5 + rows / 2);
    if (a < 0 || b < 0 || a >= cols || b >= rows) return;
    const slot = b * cols + a;
    const shade = Math.max(0, Math.min(7, Math.floor(light * 8)));
    const glyph = char ? glyphs.indexOf(char) : 1 + Math.floor(Math.min(0.999, light) * 12);
    cells[slot] = Math.max(cells[slot], shade * 32 + glyph);
  }
  function point(u, v, light, c) {
    stamp(u, v, Math.max(0.02, light), c);
  }
  function star(u, v, r) {
    for (let j = -r; j <= r; j++) {
      point(u + (j * 2) / cols, v, 0.68 / (1 + Math.abs(j)), "-");
      point(u, v + (j * 3) / cols, 0.95 / (1 + Math.abs(j)), "|");
    }
    point(u, v, 0.95, "+");
  }
  function engrave() {
    let seed = 921;
    const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
    for (let j = 0; j < 390; j++) {
      const u = random() * 2 - 1,
        v = random() * 1.7 - 0.85;
      if (Math.hypot(u, v) > 0.46) point(u, v, random() * 0.6, random() < 0.94 ? "." : "+");
    }
    for (const [u, v, r] of [
      [-0.74, -0.43, 2],
      [0.78, 0.36, 2],
      [0.55, -0.6, 1],
      [-0.5, 0.65, 1],
      [0, -0.78, 2],
      [0, 0.78, 2],
      [-0.94, 0.08, 1],
      [0.88, -0.2, 1],
    ])
      star(u, v, r);
    for (let j = 0; j < 720; j++) {
      const t = (j / 720) * tau,
        c = Math.cos(t),
        s = Math.sin(t);
      for (const r of [0.59, 0.71, 0.735])
        if (j % 3 === 0 || r === 0.71)
          point(c * r, s * r, r === 0.71 ? 0.25 : 0.12, j % 15 === 0 ? "+" : ".");
      if (j % 5 === 0 && Math.abs(s) > 0.28) {
        const end = 0.45 + random() * 0.18 + (j % 30 === 0 ? 0.11 : 0);
        for (let r = 0.33; r < end; r += 0.012) {
          const a = t + 0.045 * Math.sin(15 * r + t * 5);
          point(Math.cos(a) * r, Math.sin(a) * r, (end - r) * 1.9 + random() * 0.15);
        }
      }
    }
    // Tapered filaments curl away from both eyelids.
    for (const flip of [-1, 1])
      for (const dir of [-1, 1])
        for (let k = 0; k < 8; k++) {
          const start = 0.17 + k * 0.078,
            phase = random() * tau;
          for (let j = 0; j < 220; j++) {
            const f = j / 220,
              u = start + f * (0.64 - start * 0.52) + 0.06 * Math.sin(f * 7 + phase),
              v =
                0.38 * (1 - start ** 1.7) +
                (0.12 + random() * 0.006) * Math.sin(f * 5 + phase) +
                f * (0.36 - start * 0.22);
            point(flip * u, dir * v, (1 - f) * 0.49 + 0.12);
          }
        }
    for (let j = -500; j <= 500; j++) {
      const u = j / 600,
        q = Math.abs(j / 500),
        height = 0.348 * (1 - q ** 1.65);
      for (const dir of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
          const v = height + (1 - q) * i * 0.017 + 0.012 * Math.sin(u * 15 + i * 0.5);
          point(u, dir * v, i < 2 ? 0.73 + random() * 0.24 : i % 2 ? 0.19 : 0.5 - i * 0.028);
        }
        for (let v = 0; v < height; v += 0.012) {
          const d = Math.hypot(u, v),
            crease = Math.sin(v * 82 + u * u * 61 + Math.sin(u * 25) * 2);
          if (d > 0.316) point(u, dir * v, 0.08 + (0.5 + 0.5 * crease) * 0.23 + random() * 0.13);
        }
      }
    }
  }
  function size() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    cols = w < 290 ? 89 : 145;
    rows = Math.round(((h / w) * cols) / 1.5);
    cellW = 6;
    cellH = 9;
    canvas.width = cellW * cols;
    canvas.height = cellH * rows;
    atlas = document.createElement("canvas");
    atlas.width = 32 * cellW;
    atlas.height = 8 * cellH;
    const a = atlas.getContext("2d");
    a.font = "bold 10px monospace";
    a.textAlign = "center";
    palette.forEach((color, i) => {
      a.fillStyle = color;
      [...glyphs].forEach((c, j) => a.fillText(c, j * cellW + 3, i * cellH + 8));
    });
    cells = new Uint8Array(cols * rows);
    engrave();
    base = cells.slice();
    draw(0);
  }
  function draw(time) {
    if (!base) return;
    cells.set(base);
    const t = motion.matches ? 0 : time * 0.00023;
    // Inclined rings with a shared perspective divide.
    for (let j = 0; j < 380; j++) {
      const a = t + (j * tau) / 380;
      const X = Math.cos(a) * 0.94,
        Y = Math.sin(a) * 0.94,
        Z = Y * 0.91;
      const k = 3.5 / (3.5 - Z);
      const tilt = -0.41 + 0.085 * Math.sin(t);
      const u = k * (X * Math.cos(tilt) - Y * 0.4 * Math.sin(tilt)),
        v = k * (X * Math.sin(tilt) + Y * 0.4 * Math.cos(tilt));
      if (Math.hypot(u, v) > 0.488) point(u, v, 0.32 + Z * 0.19, j % 76 === 0 ? "o" : ".");
    }
    const dx = motion.matches ? 0 : x * 0.063 + 0.016 * Math.sin(t),
      dy = motion.matches ? 0 : y * 0.036;
    for (let i = 0; i < cells.length; i++) {
      const u = (((i % cols) - cols * 0.5) * 2) / cols - dx,
        v = ((Math.floor(i / cols) - rows * 0.5) * 3) / cols - dy;
      const r = Math.hypot(u, v);
      if (r > 0.33) continue;
      cells[i] = 0;
      const angle = Math.atan2(v, u) + t,
        depth = Math.sqrt(Math.max(0, 1 - (r / 0.33) ** 2));
      const spoke = Math.sin(angle * 33 + depth * 5) * 0.17 + Math.sin(angle * 69 - depth * 8) * 0.1;
      let l = 0.41 + spoke + 0.12 * Math.cos(82 * r) + 0.08 * depth;
      if (r > 0.292) l = r > 0.315 ? 0.18 : 0.87;
      if (r < 0.27 && r > 0.24) l = 0.13;
      const slit = Math.hypot(u * 2.45, v);
      if (slit < 0.2) continue;
      if (slit < 0.229) l = 0.94;
      if (r > 0.2 && r < 0.215) l = 0.72;
      point(u + dx, v + dy, l);
    }
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let i = 0; i < cells.length; i++) {
      const code = cells[i];
      if (!code) continue;
      ctx.drawImage(
        atlas,
        (code % 32) * cellW,
        (code >> 5) * cellH,
        cellW,
        cellH,
        (i % cols) * cellW,
        Math.floor(i / cols) * cellH,
        cellW,
        cellH,
      );
    }
  }
  function loop(time) {
    draw(time);
    if (!motion.matches) timer = setTimeout(() => (frame = requestAnimationFrame(loop)), 66);
  }
  function refresh() {
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    if (
      visible &&
      !document.hidden &&
      !document.querySelector("dialog").open &&
      canvas.closest(".active") &&
      !document.body.classList.contains("classic")
    )
      loop(performance.now());
  }
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(canvas);
  document.addEventListener(
    "pointermove",
    (e) => {
      x = e.clientX / innerWidth - 0.5;
      y = e.clientY / innerHeight - 0.5;
    },
    { passive: true },
  );
  document.addEventListener("visibilitychange", refresh);
  motion.addEventListener("change", refresh);
  return refresh;
}
