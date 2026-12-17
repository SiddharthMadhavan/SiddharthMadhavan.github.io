// All disturbance follows recording time. Pausing, replaying and changing rate also
// control the horizontal sync, tape noise and the picture on the orbital monitor.
function pictureTube() {
  const desk = document.querySelector("#desk");
  const snow = document.querySelector("#snow");
  const c = snow.getContext("2d");
  const lineMap = document.querySelector("#deflection");
  const shift = document.querySelector("#offset");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const { smooth, clamp, events, end } = Pass;
  const { sin, floor, max, min, abs, exp } = Math;
  let seed = 6919;
  function noise() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  // Red encodes the horizontal delay of each line. Keep green neutral so the
  // vertical sync stays put. A sudden slip decays in a series of smaller echoes.
  const strips = [
    [0.08, 0.7],
    [0.25, -0.45],
    [0.34, 1],
    [0.375, 0.4],
    [0.53, 0.45],
    [0.77, -0.9],
    [0.94, 0.6],
    [1.12, -0.75],
    [1.4, 1],
    [1.58, -0.6],
    [1.61, 0.35],
    [1.87, 0.84],
    [1.96, -0.45],
  ];
  function delayMap() {
    const map = document.createElement("canvas");
    map.width = 4;
    map.height = 1536;
    const ctx = map.getContext("2d");
    const px = ctx.createImageData(4, map.height);
    for (let row = 0; row < map.height; row++) {
      let delay = (noise() - 0.5) * 0.017 + 0.007 * sin(row * 0.25);
      for (const [height, strength] of strips) {
        const d = row - floor(height * 768);
        if (d < 0 || d > 40) continue;
        delay +=
          strength * (d < 2 ? 0.96 : d < 7 ? 0.44 : -0.36 * exp((7 - d) / 8)) * (0.66 + noise() * 0.48);
        if (d === 17) delay += strength * 0.35;
      }
      for (let i = row * 16; i < row * 16 + 16; i += 4) {
        px.data[i] = 128 + 127 * delay;
        px.data[i + 1] = 128;
        px.data[i + 3] = 255;
      }
    }
    ctx.putImageData(px, 0, 0);
    lineMap.setAttribute("href", map.toDataURL());
  }

  // Generate the static once. Sample a different patch for each field.
  const grit = document.createElement("canvas");
  grit.width = 512;
  grit.height = 256;
  const gc = grit.getContext("2d");
  const pixels = gc.createImageData(grit.width, grit.height);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = 255 * noise() ** 5;
    pixels.data[i] = v * (0.78 + noise() * 0.4);
    pixels.data[i + 1] = v;
    pixels.data[i + 2] = v * (0.85 + noise() * 0.25);
    pixels.data[i + 3] = 255;
  }
  gc.putImageData(pixels, 0, 0);
  delayMap();
  let lastFrame = -1,
    lastSlip = false;
  function scratches(frame, depth, burst, origin) {
    seed = (frame + 121) * 5297;
    const w = snow.width,
      h = snow.height;
    c.clearRect(0, 0, w, h);
    c.imageSmoothingEnabled = false;
    c.globalAlpha = (0.056 + 0.077 * depth + 0.028 * burst) * min(1, 0.56 + w / 1800);
    const dx = floor(noise() * grit.width),
      dy = floor(noise() * grit.height);
    for (let y = -dy; y < h; y += grit.height)
      for (let x = -dx; x < w; x += grit.width) c.drawImage(grit, x, y);
    // Dropouts along the very same rows as the line displacement, with the
    // high frequencies stretched into short horizontal runs.
    for (const [height, strength] of strips) {
      const top = (height - origin) * h;
      if (top < -20 || top > h) continue;
      const intensity = (0.32 * depth + 0.68 * burst) * abs(strength);
      for (let j = 0; j < 2 + 11 * intensity; j++) {
        const y = floor(top + 0.017 * h * noise() ** 2);
        const width = floor(w * (j === 0 ? 1 : 0.05 + noise() * 0.85));
        const x = floor(noise() * (w - width));
        c.globalAlpha = intensity * (0.2 + 0.57 * noise());
        c.drawImage(
          grit,
          0,
          floor(noise() * 255),
          max(1, width * (0.05 + 0.42 * noise())),
          1,
          x,
          y,
          width,
          1,
        );
      }
    }
    c.globalAlpha = 1;
  }
  return function signal(s, force) {
    const clean = document.body.classList.contains("clean");
    const live = !clean && !reduced.matches && !document.body.dataset.file;
    const { t } = s;
    const relative = (start, span) => smooth((t - start) / span);
    const release = 1 - relative(end, 0.86);
    const weakness = 1 - smooth(s.quality / 58);
    // Narrow bursts at power changes, on top of a growing loss of sync.
    const hits = [
      [4.2, 0.1],
      [13, 0.17],
      [events.array, 0.36],
      [events.drift, 0.3],
      [40.9, 0.67],
      [47.2, 0.47],
      [events.reserve, 0.41],
      [events.gyro, 0.5],
      [73, 0.56],
      [events.redline, 0.47],
      [events.emergency, 0.7],
      [84.5, 0.86],
      [88.6, 1],
    ];
    const kick = hits.reduce((v, [start, level]) => max(v, level * exp(-abs(t - start) * 4.9)), 0);
    const wear =
      0.22 * relative(6, 45) +
      0.29 * relative(46, 27) +
      0.38 * relative(70, 20) +
      0.2 * weakness +
      0.25 * s.blackout;
    const depth = live ? clamp(wear + kick * 0.52) * release : 0;
    const frame = floor(t * 12);
    const sweep = 0.5 + 0.47 * sin(0.65 * t + 0.047 * max(0, t - 64) ** 2);
    const origin = Math.round(clamp(sweep + 0.015 * sin(frame * 4.5)) * 1000) / 1000;
    const flutter = 0.5 + 0.5 * sin(t * 4.53 + 1.87 * sin(6.8 * t));
    const burst = live ? max(kick * release, depth ** 1.55 * (0.23 + 0.77 * flutter)) : 0;
    const grade =
      !live || t > end + 0.85
        ? 0
        : t >= events.emergency
          ? 3
          : t >= events.reserve || s.blackout > 0.5
            ? 2
            : t >= events.array
              ? 1
              : 0;
    if (desk.dataset.wear !== String(grade)) desk.dataset.wear = grade;
    if (live && (lastFrame !== frame || force)) {
      const w = min(1024, Math.round(innerWidth * 0.76));
      const h = min(1100, Math.round(desk.clientHeight * 0.8));
      if (snow.width !== w || snow.height !== h) {
        snow.width = w;
        snow.height = h;
      }
      scratches(frame, depth, burst, origin);
      lastFrame = frame;
    } else if (!live && lastFrame !== -1) {
      c.clearRect(0, 0, snow.width, snow.height);
      lastFrame = -1;
    }
    const displacement = (depth * 6 + burst * 68) * min(1.28, desk.clientWidth / 1400);
    const slipping = displacement > 2;
    if (slipping !== lastSlip) {
      desk.classList.toggle("slipping", slipping);
      lastSlip = slipping;
    }
    if (slipping) {
      lineMap.setAttribute("y", (-100 * origin).toFixed(1) + "%");
      shift.setAttribute("scale", displacement.toFixed(1));
    }
    return { clean, live, depth, burst, grade };
  };
}
