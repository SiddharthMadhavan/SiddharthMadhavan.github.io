// A small orthographic drawing engine for the recorder and ground projection.
function trackingDisplay(canvas) {
  const ctx = canvas.getContext("2d");
  const { sin, cos, PI, min, max, sqrt } = Math,
    tau = 2 * PI;
  const white = "#fff4c6",
    amber = "#ffa737",
    red = "#ff321d",
    jade = "#61ffc1",
    gold = "#ffd768";
  const chart = document.createElement("canvas");
  const field = chart.getContext("2d");
  const ghost = document.createElement("canvas");
  const echo = ghost.getContext("2d");
  const labels = [...document.querySelectorAll("#antennas button")];
  const angles = [...document.querySelectorAll(".attitude b")];
  let w, h, dpr, ground, readout;
  function stroke(c, pts, col, size = 1, closed = false, fill = null) {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (closed) c.closePath();
    if (fill) {
      c.fillStyle = fill;
      c.fill();
    }
    if (col) {
      c.strokeStyle = col;
      c.lineWidth = size;
      c.stroke();
    }
  }
  function ring(c, x, y, a, b, col, lw = 1) {
    c.beginPath();
    c.ellipse(x, y, a, b, 0, 0, tau);
    c.lineWidth = lw;
    c.strokeStyle = col;
    c.stroke();
  }
  function light(c, x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, col);
    g.addColorStop(0.17, col + "83");
    g.addColorStop(0.4, col + "39");
    g.addColorStop(1, col + "00");
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function drawField() {
    const c = field;
    const project = (x, y) => {
      const k = 1 / (1.63 - y * 0.094);
      return [w * (0.5 + (x + 0.16 * y - 1.6) * 0.092 * k), h * (0.44 + 0.043 * y * k)];
    };
    c.save();
    // The ground is a flat honeycomb grid in perspective. Long paths repeat every three cells.
    const grad = c.createLinearGradient(0, h * 0.4, 0, h * 1.09);
    grad.addColorStop(0, "#0a542f00");
    grad.addColorStop(0.2, "#3bad82bc");
    grad.addColorStop(0.48, "#367d93d4");
    grad.addColorStop(0.98, "#573aacba");
    const neon = c.createLinearGradient(0, h * 0.41, 0, h * 1.12);
    neon.addColorStop(0, "#3adf9c00");
    neon.addColorStop(0.44, "#55fba7e8");
    neon.addColorStop(1, "#00a68a");
    for (let pass = 0; pass < 2; pass++) {
      c.beginPath();
      for (let row = -4; row < 12; row++) {
        for (let col = -13; col <= 13; col++) {
          const x = 1.732 * (col + (Math.abs(row) % 2) * 0.5),
            y = row * 1.5;
          for (let i = 0; i < 4; i++) {
            const a = ((i * 60 - 30) * PI) / 180;
            const p = project(x + cos(a), y + sin(a));
            const bold =
              ((col + Math.floor(row / 2) + 16) % 4 === 0 && i === 1) || (row % 4 === 0 && i !== 1);
            if (!i || (pass === 1 && !bold)) c.moveTo(...p);
            else c.lineTo(...p);
          }
        }
      }
      c.strokeStyle = pass ? neon : grad;
      c.lineWidth = pass ? w * 0.00155 : max(0.65, w * 0.00091);
      c.shadowColor = "#32db8a";
      c.shadowBlur = pass ? 5 : 0;
      c.stroke();
    }
    c.restore();
    // Range marks on both sides of the downlink footprint.
    for (let i = 0; i <= 60; i++) {
      const y = h * (0.203 + i * 0.011);
      const len = w * (i % 10 === 0 ? 0.017 : i % 5 === 0 ? 0.01 : 0.004);
      stroke(
        c,
        [
          [w - len, y],
          [w, y],
        ],
        i % 10 === 0 ? "#f09847" : "#8c5025",
        0.9,
      );
    }
  }
  function resize(resolution) {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    dpr = resolution;
    for (const el of [canvas, chart, ghost]) {
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      el.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    drawField();
    ground = [
      [0.205, 0.722],
      [0.527, 0.812],
      [0.805, 0.653],
    ].map(([x, y], i) => {
      labels[i].style.left = x * 100 + "%";
      labels[i].style.top = (y + 0.035) * 100 + "%";
      return [x * w, y * h];
    });
  }
  // Painter's algorithm. Parts are built in satellite coordinates and sorted by depth.
  function vehicle(s) {
    const t = min(Pass.end, s.t),
      pitch = 0.74 + 0.13 * sin(s.roll * 0.48),
      yaw = -0.44 + 0.19 * cos(s.roll * 0.6);
    const drift = max(0, t - Pass.events.gyro);
    const roll = 0.285 + 0.075 * sin(s.roll * 0.43) - 0.00087 * drift ** 2;
    const sampleKey = Math.floor(t * 6) + ":" + s.loss;
    if (readout !== sampleKey) {
      readout = sampleKey;
      [pitch, yaw, roll].forEach(
        (v, i) =>
          (angles[i].textContent = s.loss
            ? "N/A"
            : (v < 0 ? "−" : "+") + ((Math.abs(v) * 180) / PI).toFixed(1) + "°"),
      );
    }
    const cx = w * (0.566 + 0.034 * (min(t, 90) / 90) + 0.008 * sin(t * 0.29));
    const cy = h * (0.354 + 0.016 * cos(t * 0.2) + 0.04 * s.fade + drift * 0.0006);
    const u = min(w * 0.075, h * 0.108) * (1 - 0.1 * Pass.smooth(drift / 20));
    const a = sin(pitch),
      b = cos(pitch),
      g = sin(yaw),
      k = cos(yaw),
      j = sin(roll),
      m = cos(roll);
    const project = ([x, y, z]) => {
      const p = x * k + z * g,
        q = y * b + a * (x * g - z * k),
        d = y * a + b * (-x * g + z * k);
      const scale = u / (1 - d * 0.036);
      return [cx + scale * (p * m - q * j), cy - scale * (p * j + q * m), d];
    };
    const faces = [];
    const closed = (pts, edge = gold, lw = 1, bg = "#110b06") => {
      const path = pts.map(project);
      faces.push({ path, col: edge, lw, bg, depth: path.reduce((v, p) => v + p[2], 0) / pts.length });
    };
    const line = (p, q, col = amber, lw = 1, raise = 0.018) => {
      const path = [project(p), project(q)];
      faces.push({ path, col, lw, depth: (path[0][2] + path[1][2]) / 2 + raise });
    };
    const frame = (x, y, z, dx, dy, dz, col, fill) => {
      const v = (i, t, l) => [x + dx * i, y + dy * t, z + dz * l];
      for (const n of [-1, 1]) {
        closed([v(n, -1, -1), v(n, -1, 1), v(n, 1, 1), v(n, 1, -1)], col, 1, fill);
        closed([v(-1, n, -1), v(1, n, -1), v(1, n, 1), v(-1, n, 1)], col, 1, fill);
        closed([v(-1, -1, n), v(1, -1, n), v(1, 1, n), v(-1, 1, n)], col, 1, fill);
      }
    };
    const polar = (i, n, r, z) => [r * cos((i * tau) / n), r * sin((i * tau) / n), z];
    function tube(z1, z2, r1, r2, n, col, fill, slats = 0) {
      const ring1 = [],
        ring2 = [];
      for (let i = 0; i < n; i++) {
        const p = polar(i, n, r1, z1),
          q = polar(i + 1, n, r1, z1),
          r = polar(i + 1, n, r2, z2),
          l = polar(i, n, r2, z2);
        closed([p, q, r, l], col, 0.86, fill);
        ring1.push(p);
        ring2.push(l);
        for (let o = 1; o <= slats; o++) {
          const v = o / (slats + 1),
            radius = (1 - v) * r1 + v * r2,
            z = z1 + v * (z2 - z1);
          line(polar(i, n, radius, z), polar(i + 1, n, radius, z), col, 0.68);
        }
      }
      closed(ring1, col, 0.95, fill);
      closed(ring2, col, 1.15, fill);
    }
    // Photovoltaic wings. Rails, panel hinges, individual cell strings and bracing.
    for (const side of [-1, 1]) {
      frame(side * 0.99, 0, -0.17, 0.42, 0.09, 0.08, white, "#231506");
      const tilt = 0.18 + 0.31 * sin(s.roll * 0.65);
      const panel = (x, y, z = 0) => [side * x, y * cos(tilt) + 0.19 * (x - 1.24), -0.17 + sin(tilt) * y + z];
      for (let p = 0; p < 3; p++) {
        const x = 1.25 + p * 1.045,
          nx = x + 1;
        for (let v = 0; v < 5; v++) {
          const L = x + v * 0.2;
          for (let row = 0; row < 6; row++) {
            const y = -0.7 + row * (1.4 / 6);
            closed(
              [panel(L, y), panel(L + 0.2, y), panel(L + 0.2, y + 1.4 / 6), panel(L, y + 1.4 / 6)],
              "#ffd275",
              0.68,
              "#171007",
            );
          }
        }
        for (const y of [-0.73, 0.73, 0]) line(panel(x, y), panel(nx, y), white, 1.45, 0.6);
        for (const X of [x, nx]) line(panel(X, -0.73), panel(X, 0.73), white, 1.3, 0.65);
        for (const y of [-0.66, 0.66]) {
          line(panel(x, y), panel(nx, y), amber, 0.8, 0.6);
          line(panel(x - 0.09, y), panel(x + 0.07, y), white, 2.3, 0.7);
        }
        line(panel(x + 0.5, -0.7), panel(x + 0.5, 0.7), amber, 0.88, 0.7);
      }
      for (let n of [-1, 1]) {
        line(panel(0.84, 0), panel(1.25, 0.6 * n), white, 1.55);
        line(panel(1.25, 0.5 * n), panel(1.25, 0.5 * n, 0.12), gold, 2);
      }
    }
    // Equipment drum, stabiliser struts and attitude antenna.
    tube(-1.4, -0.92, 0.43, 0.59, 16, amber, "#130c05", 2);
    tube(-0.93, -0.82, 0.8, 0.85, 12, white, "#251408");
    tube(-0.82, 0.23, 0.84, 0.84, 12, gold, "#150d03", 2);
    tube(0.23, 0.39, 0.86, 0.78, 16, white, "#231606", 1);
    tube(0.38, 0.92, 0.63, 0.48, 16, amber, "#100700", 2);
    for (let o = 0; o < 12; o++)
      line(polar(o, 12, 0.847, -0.79), polar(o + 1, 12, 0.847, 0.16), "#ffb947", 1);
    for (const n of [-1, 1]) {
      frame(0.24, n * 0.83, -0.38, 0.33, 0.14, 0.36, amber, "#201003");
      line([0.23, n * 0.9, -0.37], [0.23, n * 1.72, -0.67], white, 1.2);
      line([0.15, n * 1.72, -0.67], [0.34, n * 1.72, -0.67], red, 2);
    }
    // Mesh parabolic high-gain antenna, ribs, rings and suspended feed.
    const dish = (i, f) => polar(i, 24, f * 0.86, 0.99 + 0.37 * f * f);
    for (let i = 0; i < 24; i++) {
      for (let r = 0; r < 4; r++) {
        const r1 = r / 4,
          r2 = r1 + 0.25;
        closed(
          [dish(i, r1), dish(i + 1, r1), dish(i + 1, r2), dish(i, r2)],
          r === 3 ? white : gold,
          0.7,
          "#1f1204",
        );
      }
      line(dish(i, 1), dish(i + 1, 1), white, 1.4, 0.35);
      if (i % 8 === 0) line(dish(i, 0.96), [0, 0, 2.06], white, 1.25, 1.4);
    }
    tube(2.04, 2.24, 0.115, 0.09, 8, amber, "#ff7424");
    const draw = () => {
      ctx.save();
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      const thickness = max(0.65, min(1.45, w / 825));
      for (const f of faces.sort((a, b) => a.depth - b.depth)) {
        stroke(ctx, f.path, f.col, thickness * f.lw, !!f.bg, f.bg);
      }
      for (const p of [project([0, 0, 2.23]), project([0.23, 1.72, -0.67]), project([0.23, -1.72, -0.67])]) {
        light(ctx, p[0], p[1], u * (0.22 + 0.06 * sin(t * 3.4)), red);
        ctx.fillStyle = "#ffe591";
        ctx.fillRect(p[0] - 1, p[1] - 1, 2, 2);
      }
      ctx.restore();
    };
    return {
      draw,
      focus: project([0, 0, 2.16]),
      wing: project([-3.4, 0.35, -0.17]),
      drum: project([0.83, 0, 0.24]),
      cx,
      cy,
      u,
    };
  }
  // Trace the two latched failures to the appropriate components on the moving model.
  function pointer(point, x, y, color) {
    const [px, py] = point;
    const r = max(2.5, w * 0.006);
    ctx.save();
    ctx.lineWidth = 1.2;
    ctx.shadowColor = color;
    ctx.shadowBlur = 3;
    stroke(
      ctx,
      [
        [x, y],
        [x + Math.sign(px - x) * w * 0.035, y],
        [px, py],
      ],
      color,
      1.15,
    );
    stroke(
      ctx,
      [
        [px, py - r],
        [px + r, py],
        [px, py + r],
        [px - r, py],
      ],
      color,
      1.4,
      true,
      "#160404",
    );
    ctx.restore();
  }
  function detune(video) {
    // Recombine two faint, horizontally misaligned copies of the color channels.
    const { depth, burst } = video;
    if (!video.live || depth < 0.05) return;
    const offset = ((0.38 + 3.5 * depth + 4.6 * burst) * w) / 900;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const channel of [0, 1]) {
      echo.globalCompositeOperation = "source-over";
      echo.fillStyle = "#000";
      echo.fillRect(0, 0, w + 1, h + 1);
      echo.drawImage(canvas, 0, 0, w, h);
      echo.globalCompositeOperation = "multiply";
      echo.fillStyle = channel ? "#ff0900" : "#00edff";
      echo.fillRect(0, 0, w, h);
      ctx.globalAlpha = 0.11 + depth * 0.47;
      ctx.drawImage(ghost, channel ? -offset * 1.3 : offset, 0, w, h);
    }
    ctx.restore();
  }
  function update(s, video) {
    const resolution = video.clean
      ? min(2, devicePixelRatio || 1)
      : min(1, [825, 715, 600, 485][video.grade] / max(1, canvas.clientWidth));
    if (!w || w !== canvas.clientWidth || h !== canvas.clientHeight || dpr !== resolution) resize(resolution);
    if (!w || !h) return;
    const c = ctx,
      t = s.t;
    c.clearRect(0, 0, w, h);
    c.drawImage(chart, 0, 0, w, h);
    const { draw, focus, wing, drum, cy, u } = vehicle(s);
    const [fx, fy] = focus;
    // Downlink geometry. The selected station has a wider acquisition cone.
    for (let i = 0; i < 3; i++) {
      const [x, y] = ground[i],
        q = s.levels[i] / 100,
        selected = s.tuned === i;
      const col = q < 0.14 ? red : selected ? gold : "#ff9b2c";
      c.save();
      if (!s.complete && !s.out[i]) {
        c.globalAlpha = 0.18 + q * 0.75;
        const footprint = u * (0.23 + 0.3 * q);
        if (q < 0.14) c.setLineDash([3, 7]);
        for (const j of [-1, 0, 1]) {
          if (!selected && j) continue;
          stroke(
            c,
            [
              [fx, fy],
              [x + j * footprint, y],
            ],
            j === 0 && selected ? white : col,
            selected ? 1.42 : 0.95,
          );
        }
        c.setLineDash([]);
        if (selected && q >= 0.14) {
          stroke(
            c,
            [
              [fx, fy],
              [x - footprint, y],
              [x + footprint, y],
            ],
            null,
            1,
            true,
            "#ffbf2813",
          );
          for (let n = 0; n < 4; n++) {
            const a = (t * (0.34 + 0.36 * q) + n * 0.25) % 1;
            const Y = fy + (y - fy) * a,
              X = fx + (x - fx) * a;
            ring(c, X, Y, footprint * a, footprint * 0.22 * a, col, 1.07);
            light(c, X, Y, 6, white);
          }
        }
      }
      c.globalAlpha = 1;
      // Each receiver has six tracking beacons with the same line of sight.
      for (let p = 0; p < 6; p++) {
        const a = (p * PI) / 3 + i * 0.45;
        const X = x + cos(a) * u * 1.62,
          Y = y + sin(a) * u * 0.59;
        const P = x + cos(a) * u * 0.67,
          Q = y + sin(a) * u * 0.25 - h * 0.091;
        stroke(
          c,
          [
            [x, y],
            [P, Q],
            [X, Y],
          ],
          q < 0.14 ? "#c53b298c" : selected ? "#ffd478" : "#ed983da3",
          1,
        );
        stroke(
          c,
          [
            [P, Q],
            [x + cos(a + PI / 3) * u * 0.67, y + sin(a + PI / 3) * u * 0.25 - h * 0.091],
          ],
          selected ? white : "#dd9439",
          1.15,
        );
        ring(c, X, Y, u * 0.107, u * 0.047, p % 2 ? col : red, 1.5);
        light(c, X, Y, u * 0.2, p % 2 ? amber : red);
        if (p % 2 === 0)
          stroke(
            c,
            [
              [P - u * 0.075, Q],
              [P, Q - u * 0.052],
              [P + u * 0.075, Q],
              [P, Q + u * 0.052],
            ],
            red,
            1.4,
            true,
          );
      }
      light(c, x, y, u * 0.6, col);
      for (const r of [0.17, 0.29, 0.46, 0.68]) {
        ring(c, x, y, r * u, r * u * 0.31, r < 0.3 ? white : col, r === 0.46 ? 2 : 1);
      }
      if (selected && !s.loss) {
        const f = (t * 0.65) % 1;
        c.globalAlpha = 1 - f;
        ring(c, x, y, (0.69 + f) * u, (0.69 + f) * u * 0.31, gold, 2.1);
      }
      c.restore();
    }
    // The last video field closes into a thin line. The ground receivers and
    // transfer report keep running independently after the transmitter dies.
    const age = t - Pass.end;
    const squeeze = s.complete && video.live ? 1 - Pass.smooth(age / 0.46) : s.complete ? 0 : 1;
    if (squeeze > 0.01) {
      ctx.save();
      ctx.translate(0, cy * (1 - squeeze));
      ctx.scale(1, squeeze);
      ctx.globalAlpha = 1 - 0.45 * s.blackout;
      draw();
      ctx.restore();
    }
    if (s.complete && video.live && age < 0.9) {
      const span = w * 0.34 * Pass.overlap(age, 0.06, 0.9, 0.37);
      ctx.save();
      ctx.shadowColor = amber;
      ctx.shadowBlur = 12;
      stroke(
        ctx,
        [
          [w * 0.58 - span, cy],
          [w * 0.58 + span, cy],
        ],
        white,
        2,
      );
      ctx.restore();
    }
    if (!s.complete && t >= Pass.events.array) pointer(wing, w * 0.34, h * 0.206, red);
    if (!s.complete && t >= Pass.events.gyro) pointer(drum, w * 0.8, h * 0.364, red);
    detune(video);
  }
  return { update };
}
