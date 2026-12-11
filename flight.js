import { $, all, pad, scenes as sections } from "./js/content.js";
export function flight(motion, go, onActive) {
  const canvas = document.querySelector("#world"),
    ctx = canvas.getContext("2d"),
    stage = document.querySelector(".stage"),
    colors = sections.map(() => "#a4ffac"),
    names = sections.map((el) => el.id.toUpperCase()),
    last = sections.length - 1;
  document.querySelector(".track").style.height = last * 110 + "vh";
  let reduce = motion.matches;
  let w = 1,
    h = 1,
    dpr = 1,
    p = 0,
    target = 0,
    mouse = { x: 0, y: 0 },
    mx = 0,
    my = 0,
    active = -1,
    classic = false,
    bg = null,
    lastFrame = 0,
    lastDomP = NaN,
    lastPitch = NaN,
    lastLayoutVersion = -1,
    layoutVersion = 0,
    slowFrames = 0,
    lowQuality = false;
  const step = 1100,
    depth = 690;
  const rail = document.querySelector("#steps"),
    chapter = document.querySelector("#chapter");
  sections.forEach((el, i) => {
    el.style.setProperty("--page-accent", colors[i]);
    el.style.visibility = "hidden";
    el.style.willChange = "auto";
    const b = document.createElement("button");
    b.setAttribute("aria-label", pad(i + 1) + "  " + names[i]);
    b.addEventListener("click", () => go(el.id));
    rail.append(b);
  });
  const buttons = [...rail.children];
  function resize() {
    w = Math.max(1, stage.clientWidth);
    h = Math.max(1, stage.clientHeight);
    dpr = Math.min(devicePixelRatio || 1, lowQuality ? 0.85 : w < 700 ? 1.15 : 1.5);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg = ctx.createRadialGradient(w * 0.72, h * 0.48, 0, w * 0.72, h * 0.48, Math.max(w, h) * 0.75);
    bg.addColorStop(0, "#102915");
    bg.addColorStop(0.36, "#06130a");
    bg.addColorStop(1, "#020503");
    layoutVersion++;
  }
  function limit(v, a, b) {
    return Math.min(b, Math.max(a, v));
  }
  let raf = 0,
    snap,
    expected = 0,
    focusOnArrival = false;
  function schedule() {
    if (!raf && !classic && !document.hidden) raf = requestAnimationFrame(render);
  }
  const maximum = () => Math.max(1, document.documentElement.scrollHeight - innerHeight);
  function move(i, instant = false, focus = true) {
    clearTimeout(snap);
    target = i;
    focusOnArrival = focus;
    if (instant || reduce) p = target;
    expected = Math.round((maximum() * i) / last);
    scrollTo({ top: expected, behavior: "instant" });
    schedule();
  }
  function mode(value) {
    classic = value;
    if (!classic) schedule();
  }
  window.addEventListener(
    "scroll",
    () => {
      if (
        classic ||
        Math.abs(scrollY - expected) < 1 ||
        document.body.classList.contains("assembling") ||
        $("dialog").open
      )
        return;
      const raw = limit((scrollY / maximum()) * last, 0, last);
      target = limit(raw, p - 1.6, p + 1.6);
      focusOnArrival = false;
      schedule();
      clearTimeout(snap);
      snap = setTimeout(() => {
        if (!$("dialog").open && !classic)
          go(sections[Math.round(target)].id, { replace: true, focus: false });
      }, 180);
    },
    { passive: true },
  );
  // Mouse wheels and trackpads share a bounded gesture, including momentum.
  let wheelTime = 0,
    dir = 0,
    accum = 0;
  window.addEventListener(
    "wheel",
    (event) => {
      if (
        classic ||
        event.ctrlKey ||
        !event.deltaY ||
        $("dialog").open ||
        document.body.classList.contains("assembling")
      )
        return;
      const panel = event.target.closest(".panel");
      if (
        panel &&
        (event.deltaY > 0
          ? panel.scrollTop + panel.clientHeight < panel.scrollHeight - 1
          : panel.scrollTop > 0)
      )
        return;
      event.preventDefault();
      const t = performance.now(),
        sign = Math.sign(event.deltaY);
      if (t - wheelTime > 160 || sign !== dir) accum = 0;
      wheelTime = t;
      dir = sign;
      const before = accum;
      accum += Math.abs(event.deltaY) * (event.deltaMode ? 32 : 1);
      if (before < 33 && accum >= 33)
        go(sections[limit(Math.round(target) + sign, 0, last)].id, { focus: false });
    },
    { passive: false },
  );
  window.addEventListener("resize", () => {
    resize();
    move(Math.round(target), true, false);
  });
  motion.addEventListener("change", () => {
    reduce = motion.matches;
    resize();
    schedule();
  });
  document.addEventListener("visibilitychange", schedule);
  stage.addEventListener("pointermove", (e) => {
    if (reduce || e.pointerType === "touch") return;
    mouse.x = e.clientX / w - 0.5;
    mouse.y = e.clientY / h - 0.5;
    schedule();
  });
  stage.addEventListener("pointerleave", () => {
    mouse.x = mouse.y = 0;
    schedule();
  });
  // Seeded stars and dust throughout the corridor, with genuine perspective and near clipping.
  let seed = 1985;
  function rnd() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const dust = Array.from({ length: 1050 }, () => [
    (rnd() - 0.5) * 2400,
    (rnd() - 0.5) * 1500,
    rnd() * (last * step + 1800) + 150,
    rnd(),
  ]);
  let camZ = 0,
    cx = 0,
    cy = 0,
    f = 600;
  function project(x, y, z) {
    const d = z - camZ;
    if (d < 20) return null;
    const k = f / d;
    return [w * 0.5 + (x - cx) * k, h * 0.5 + (y - cy) * k, k];
  }
  function path(points, color, width = 1, close = false, fill = null) {
    ctx.beginPath();
    for (let j = 0; j < points.length; j++) {
      const v = project(...points[j]);
      if (!v) return;
      if (j === 0) ctx.moveTo(v[0], v[1]);
      else ctx.lineTo(v[0], v[1]);
    }
    if (close) ctx.closePath();
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
  function dot(x, y, z, r, color) {
    const v = project(x, y, z);
    if (!v || v[0] < -8 || v[0] > w + 8 || v[1] < -8 || v[1] > h + 8) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(v[0], v[1], limit(r * v[2], 0.45, 8), 0, Math.PI * 2);
    ctx.fill();
  }
  function hex(col, a) {
    return (
      col +
      Math.round(limit(a, 0, 1) * 255)
        .toString(16)
        .padStart(2, "0")
    );
  }
  // Generate the wireframe meshes once. Only camera projection and rotation change per frame.
  function makeModel(i) {
    const lines = [],
      dots = [];
    const line = (points, alpha = 0.7, width = 1, close = false) =>
      lines.push({ points, alpha, width, close });
    const ring = (r, plane = 0, phase = 0) => {
      const v = [];
      for (let n = 0; n <= 48; n++) {
        const theta = (n / 48) * Math.PI * 2 + phase,
          u = r * Math.cos(theta),
          v2 = r * Math.sin(theta);
        v.push(plane === 0 ? [u, v2, 0] : plane === 1 ? [u, 0, v2] : [0, u, v2]);
      }
      line(v, 0.55, 1.25);
    };
    if (i === 0 || i === last) {
      for (let j = 0; j < 6; j++) ring(170 + j * 13, j % 3, j * 0.25);
      const v = [];
      for (let k = 0; k < 12; k++) {
        const b = (k / 12) * Math.PI * 2;
        v.push([145 * Math.cos(b), 145 * Math.sin(b), Math.sin(b * 3) * 90]);
      }
      line(v, 0.95, 2, true);
      for (const q of v) dots.push([q, 3]);
    } else if (i === 1) {
      for (let j = 0; j < 11; j++) {
        const points = [];
        for (let k = 0; k < 40; k++) {
          const b = (k / 39) * Math.PI * 2,
            r = 110 + 22 * Math.sin(b * 3 + j * 0.35);
          points.push([Math.cos(b) * r, Math.sin(b) * r, (j - 5) * 24]);
        }
        line(points, 0.45, 1);
      }
      for (let j = 0; j < 12; j++) {
        const b = (j / 12) * Math.PI * 2;
        line(
          [
            [Math.cos(b) * 130, Math.sin(b) * 130, -120],
            [Math.cos(b) * 130, Math.sin(b) * 130, 120],
          ],
          0.5,
        );
      }
    } else if (i === 2) {
      for (let X = -1; X <= 1; X++)
        for (let Y = -1; Y <= 1; Y++)
          for (let Z = -1; Z <= 1; Z++) {
            const q = [X * 130, Y * 130, Z * 130];
            dots.push([q, 4]);
            if (X < 1) line([q, [q[0] + 130, q[1], q[2]]], 0.72, 1.1);
            if (Y < 1) line([q, [q[0], q[1] + 130, q[2]]], 0.72, 1.1);
            if (Z < 1) line([q, [q[0], q[1], q[2] + 130]], 0.72, 1.1);
          }
    } else if (i === 3) {
      for (let j = 0; j < 8; j++) {
        const D = 85 + j * 12;
        line(
          [
            [-D, -D, j * 18],
            [D, -D, j * 18],
            [D, D, j * 18],
            [-D, D, j * 18],
          ],
          0.4,
          1,
          true,
        );
      }
      for (let m = -2; m <= 2; m++)
        for (let n = -2; n <= 2; n++) {
          if ((m * m + n * n) % 3 === 1) {
            const u = m * 40,
              v = n * 40;
            line(
              [
                [u, v, -30],
                [u + 30, v, -30],
                [u + 30, v + 30, -30],
                [u, v + 30, -30],
              ],
              0.95,
              2,
              true,
            );
          }
        }
    } else if (i === 4) {
      for (let j = -4; j <= 4; j++) {
        const v = [];
        for (let k = 0; k <= 60; k++) {
          const u = k * 5 - 150;
          v.push([u, Math.sin(k * 0.25 + j * 0.4) * 35 + Math.sin(k * 0.8) * 12, j * 28]);
        }
        line(v, 0.7, 1.3);
      }
      for (let j = 0; j < 7; j++) {
        const u = j * 48 - 144;
        line(
          [
            [u, -120, -85],
            [u, 120, -85],
          ],
          0.22,
        );
      }
    } else {
      for (let j = 0; j < 3; j++) ring(145, j);
      for (let j = 0; j < 8; j++) {
        const b = (j / 8) * Math.PI * 2,
          v = [Math.cos(b) * 170, Math.sin(b) * 170, 0];
        dots.push([v, 4]);
        line([[0, 0, 0], v], 0.45);
      }
    }
    return { lines, dots };
  }
  const models = sections.map((_, i) => makeModel(i));
  function artwork(i, z, t) {
    const c = colors[i],
      x = w < 700 ? 180 : 230,
      y = w < 700 ? -190 : -20,
      a = t * 0.00022 + i * 0.65,
      b = 0.2 + Math.sin(t * 0.0004) * 0.1,
      ca = Math.cos(a),
      sa = Math.sin(a),
      cb = Math.cos(b),
      sb = Math.sin(b);
    const world = ([X, Y, Z = 0]) => {
      const xx = X * ca - Z * sa,
        zz = X * sa + Z * ca;
      return [x + xx, y + Y * cb - zz * sb, z + Y * sb + zz * cb];
    };
    const model = models[i];
    for (const line of model.lines)
      path(line.points.map(world), hex(c, line.alpha), line.width, line.close);
    for (const [q, r] of model.dots) dot(...world(q), r, c);
    const pos = project(x, y, z);
    if (pos) {
      const radius = Math.max(1, 220 * pos[2]);
      if (pos[0] + radius > 0 && pos[0] - radius < w && pos[1] + radius > 0 && pos[1] - radius < h) {
        ctx.save();
        ctx.globalAlpha = 0.09;
        const g = ctx.createRadialGradient(pos[0], pos[1], 0, pos[0], pos[1], radius);
        g.addColorStop(0, c);
        g.addColorStop(1, "transparent");
        ctx.fillStyle = g;
        ctx.fillRect(
          Math.max(0, pos[0] - radius),
          Math.max(0, pos[1] - radius),
          Math.min(w, pos[0] + radius) - Math.max(0, pos[0] - radius),
          Math.min(h, pos[1] + radius) - Math.max(0, pos[1] - radius),
        );
        ctx.restore();
      }
    }
  }
  function render(t) {
    raf = 0;
    const rawDt = lastFrame ? t - lastFrame : 16.67;
    lastFrame = t;
    if (!classic && !document.hidden) {
      const dt = limit(rawDt, 1, 50),
        intro = document.body.classList.contains("assembling"),
        pitch = intro ? Number(document.body.dataset.buildPitch || 0) : 0;
      const moving =
        Math.abs(target - p) > 0.0005 ||
        Math.abs(mouse.x - mx) > 0.002 ||
        Math.abs(mouse.y - my) > 0.002;
      slowFrames = rawDt > 25 && rawDt < 100 ? slowFrames + 1 : Math.max(0, slowFrames - 1);
      if (!lowQuality && slowFrames > 25) {
        lowQuality = true;
        resize();
      }
      p = reduce ? target : p + (target - p) * (1 - Math.pow(0.867, dt / 16.67));
      if (Math.abs(target - p) < 0.0005) p = target;
      const m = 1 - Math.pow(0.945, dt / 16.67);
      mx += (mouse.x - mx) * m;
      my += (mouse.y - my) * m;
      camZ = p * step;
      cx = reduce ? 0 : Math.sin(p * Math.PI) * 44 + mx * 70;
      cy = reduce ? 0 : my * 48;
      f = Math.min(w * 0.53, h * 0.77);
      const draw = moving || p !== lastDomP || layoutVersion !== lastLayoutVersion;
      if (draw) {
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        // A low-resolution wireframe terminal environment. Perspective grid recedes to the phosphor horizon.
        const horizon = h * 0.18,
          vx = w * 0.5 + Math.sin(p * Math.PI * 0.6) * w * 0.018;
        ctx.save();
        ctx.lineWidth = 1;
        for (const major of [false, true]) {
          ctx.beginPath();
          for (let j = -18; j <= 18; j++)
            if ((j % 5 === 0) === major) {
              ctx.moveTo(vx, horizon);
              ctx.lineTo(vx + j * w * 0.1, h);
            }
          ctx.strokeStyle = major ? "#4fba533c" : "#2d7a3133";
          ctx.stroke();
          ctx.beginPath();
          for (let j = 0; j < 24; j++)
            if ((j % 5 === 0) === major) {
              const v = (j / 24 + p * 0.23) % 1,
                Y = horizon + (h - horizon) * v * v;
              ctx.moveTo(0, Y);
              ctx.lineTo(w, Y);
            }
          ctx.strokeStyle = major ? "#7aaa7545" : "#3a8b3936";
          ctx.stroke();
        }
        ctx.strokeStyle = "#6ebd7048";
        ctx.beginPath();
        ctx.moveTo(0, horizon);
        ctx.lineTo(w, horizon);
        ctx.stroke();
        // Sparse, procedural console glyphs float in the depth field, in the spirit of vintage vector graphics.
        ctx.textAlign = "center";
        for (let j = 0; j < 390; j++) {
          const u = ((j * 73) % 997) / 997,
            v = ((j * 43) % 983) / 983;
          const x = u * w - mx * 14,
            y = (v * h + p * 20 - my * 8 + h) % h;
          ctx.fillStyle = j % 11 === 0 ? "#a4ffac9f" : "#8be79767";
          if (j % 11 === 0) {
            ctx.font = (j % 2 ? 11 : 17) + "px monospace";
            ctx.fillText("+", x, y);
          } else ctx.fillRect(x, y, 1.25, 1.25);
        }
        ctx.restore();
        for (const [x, y, z, s] of dust) {
          if (z - camZ > 20 && z - camZ < 4600)
            dot(x, y, z, 0.8 + s * 1.7, hex("#8ddd91", 0.12 + s * 0.5));
        }
        // Flight tunnel: longitudinal lines and successive illuminated gateways.
        for (let i = 17; i >= 0; i--) {
          const z = Math.floor(camZ / step) * step + (i * step) / 2 + 320;
          if (z <= camZ + 20) continue;
          const fade = limit(1 - (z - camZ) / 5500, 0.08, 1),
            c = colors[Math.min(last, Math.round((z - depth) / step))] || colors[0];
          const v = [
            [-480, -300, z],
            [480, -300, z],
            [620, -160, z],
            [620, 160, z],
            [480, 300, z],
            [-480, 300, z],
            [-620, 160, z],
            [-620, -160, z],
          ];
          path(v, hex(c, fade * 0.21), 1, true);
          ctx.beginPath();
          for (const a of v) {
            const q = project(...a),
              r = project(a[0], a[1], z + step / 2);
            if (q && r) {
              ctx.moveTo(q[0], q[1]);
              ctx.lineTo(r[0], r[1]);
            }
          }
          ctx.strokeStyle = hex(c, fade * 0.115);
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        for (let i = last; i >= 0; i--) {
          let z = i * step + depth;
          if (i !== 0 && z - camZ > 55 && z - camZ < 3000) {
            const d = z - camZ;
            const c = colors[i],
              alpha = limit(1 - (d - 500) / 2600, 0.08, 0.8);
            const X = w < 700 ? 180 : 230;
            const rect = [
              [X - 220, -220, z],
              [X + 220, -220, z],
              [X + 220, 220, z],
              [X - 220, 220, z],
            ];
            path(rect, hex(c, alpha * 0.78), 1, true, hex(c, 0.018));
            path(
              rect.map((v) => [v[0], v[1], v[2] + 115]),
              hex(c, alpha * 0.25),
              1,
              true,
            );
            for (const v of rect) path([v, [v[0], v[1], v[2] + 115]], hex(c, alpha * 0.3));
            artwork(i, z, reduce ? 0 : p * 800);
            const label = project(X - 205, 245, z);
            if (label && label[2] < 4) {
              ctx.font = `${limit(13 * label[2], 8, 18)}px monospace`;
              ctx.fillStyle = hex(c, alpha);
              ctx.fillText(`${String(i + 1).padStart(2, "0")}   ${names[i]}`, label[0], label[1]);
            }
          }
        }
      }
      const index = Math.round(p);
      if (index !== active) {
        active = index;
        $("#site-title").hidden = !index;
        document.documentElement.style.setProperty("--accent", colors[index]);
        sections.forEach((el, i) => {
          const enabled = i === index;
          el.classList.toggle("active", enabled);
          el.style.zIndex = String(enabled ? 50 : 20 - i);
          el.inert = !enabled;
          el.setAttribute("aria-hidden", String(!enabled));
          buttons[i].toggleAttribute("aria-current", enabled);
          if (enabled) buttons[i].setAttribute("aria-current", "true");
        });
        chapter.textContent = pad(index + 1) + "/" + pad(sections.length);
        $(".travel").lastChild.textContent = index === last ? " Back to home" : " Scroll to explore";
        $(".travel span").textContent = index === last ? "↑" : "↓";
        $("#path").textContent = "~/" + sections[index].dataset.file;
        const tab = sections[index].classList.contains("project") ? "projects" : sections[index].id;
        all(".hud nav a").forEach((a) => {
          if (a.hash === "#" + tab) a.setAttribute("aria-current", "page");
          else a.removeAttribute("aria-current");
        });
        onActive();
      }
      // Maintain every page on the same spatial axis. Future pages remain visible as a receding stack; the current page stays live HTML, not a screenshot.
      if (
        !Number.isFinite(lastDomP) ||
        p !== lastDomP ||
        pitch !== lastPitch ||
        layoutVersion !== lastLayoutVersion
      ) {
        lastDomP = p;
        lastPitch = pitch;
        lastLayoutVersion = layoutVersion;
        const small = w < 700,
          x = Math.sin(p * Math.PI) * -8;
        sections.forEach((el, i) => {
          const d = i - p,
            distance = Math.max(d, 0),
            past = Math.max(-d, 0),
            opacity = reduce
              ? i === active
                ? 1
                : 0
              : d < -0.8
                ? 0
                : Math.min(1, Math.max(0, 1 - past * 1.3)) * Math.max(0.12, 1 - distance * 0.17),
            visible = opacity > 0.02 && d < 3.2;
          if (!visible) {
            if (el.style.visibility !== "hidden") {
              el.style.visibility = "hidden";
              el.style.willChange = "auto";
            }
            return;
          }
          if (el.style.visibility !== "visible") {
            el.style.visibility = "visible";
          }
          el.style.willChange = p !== target ? "transform, opacity" : "auto";
          const scale = 1 / (1 + distance * 1.02) + past * 0.34,
            rise = (distance * (small ? h * 0.47 : Math.min(h * 0.54, 550))) / (1 + distance * 0.67),
            fall = past * (small ? 430 : 560),
            near = limit(Math.abs(d), 0, 1),
            lift = near * near * (3 - 2 * near),
            baseAngle = reduce ? 0 : (distance > 0 ? 46 : 20) * lift + Math.min(14, distance * 4),
            angle = baseAngle + (i === 0 ? pitch : 0),
            y = (h < 550 ? 4 : small ? 12 : 25) - rise + fall;
          el.style.opacity = String(opacity);
          el.style.transform = reduce
            ? "translate(-50%,-50%)"
            : `translate(-50%,-50%) translate3d(${x.toFixed(3)}px,${y.toFixed(3)}px,0) perspective(1100px) rotateX(${angle.toFixed(3)}deg) scale(${scale.toFixed(5)})`;
        });
      }
      if (p === target && focusOnArrival) {
        focusOnArrival = false;
        if (!$("dialog").open && !intro) sections[index].focus({ preventScroll: true });
      }
      if ((moving && !reduce) || p !== target) schedule();
    }
  }
  resize();
  schedule();
  return { move, mode, schedule, current: () => Math.round(target) };
}
