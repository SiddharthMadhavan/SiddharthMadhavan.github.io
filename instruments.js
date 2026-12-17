function counter(holder) {
  const segs = [
    "4,0 25,0 27,2 23,6 6,6 2,2",
    "28,3 29,4 29,23 26,26 23,23 23,8",
    "26,28 29,31 29,50 28,51 23,46 23,31",
    "6,48 23,48 27,52 25,54 4,54 2,52",
    "0,31 3,28 6,31 6,46 1,51 0,50",
    "0,4 1,3 6,8 6,23 3,26 0,23",
    "4,27 7,24 22,24 25,27 22,30 7,30",
  ];
  const lit = ["abcdef", "bc", "abdeg", "abcdg", "bcfg", "acdfg", "acdefg", "abc", "abcdefg", "abcdfg"];
  const faces = [0, 33, 78, 111, 153, 177].map(
    (x, i) =>
      `<g transform="translate(${x} ${i < 4 ? 0 : 17.28}) scale(${i < 4 ? 1 : 0.68})">${segs.map((s) => '<polygon points="' + s + '"/>').join("")}</g>`,
  );
  holder.innerHTML =
    '<svg viewBox="0 0 197 54" preserveAspectRatio="none" aria-hidden="true">' +
    faces.join("") +
    '<circle cx="70" cy="17" r="3.1"/><circle cx="70" cy="38" r="3.1"/><circle cx="147" cy="50" r="3.2"/></svg>';
  const sets = Array.from(holder.querySelectorAll("g"), (g) => [...g.children]);
  let last = "";
  return (seconds) => {
    const n = Math.max(0, Math.ceil(seconds * 100));
    const value = Pass.two(Math.floor(n / 6000)) + Pass.two(Math.floor(n / 100) % 60) + Pass.two(n % 100);
    for (let i = 0; i < 6; i++)
      if (value[i] !== last[i])
        sets[i].forEach((p, j) => p.classList.toggle("unlit", !lit[value[i]].includes("abcdefg"[j])));
    if (last.slice(0, 4) !== value.slice(0, 4))
      holder.setAttribute("aria-label", Math.ceil(seconds) + " seconds to signal loss");
    last = value;
  };
}

function oscilloscope(canvas) {
  const c = canvas.getContext("2d"),
    { sin, cos } = Math;
  let w, h, resolution;
  return (s, video) => {
    const d = video.clean ? Math.min(2, devicePixelRatio || 1) : [1, 0.94, 0.83, 0.75][video.grade];
    if (w !== canvas.clientWidth || h !== canvas.clientHeight || resolution !== d) {
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      resolution = d;
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      c.setTransform(d, 0, 0, d, 0, 0);
    }
    if (!w || !h) return;
    const x = (u) => w * (0.06 + 0.91 * u),
      y = (v) => h * (0.505 - 0.288 * v);
    c.clearRect(0, 0, w, h);
    c.lineWidth = 0.8;
    c.strokeStyle = "#48d28a";
    c.beginPath();
    for (let i = 1; i < 12; i++) {
      const a = x(i / 12);
      if (i % 3 === 0) {
        c.moveTo(a, y(-1.1));
        c.lineTo(a, y(1.1));
      }
      for (let j = -2; j <= 2; j++) {
        const b = y(j / 2);
        c.moveTo(a - 3, b);
        c.lineTo(a + 3, b);
        c.moveTo(a, b - 3);
        c.lineTo(a, b + 3);
      }
    }
    c.stroke();
    c.strokeStyle = "#f49743";
    c.fillStyle = "#ffa149";
    c.font = "bold " + Math.max(9, Math.round(h * 0.047)) + "px Rx, sans-serif";
    c.textAlign = "center";
    c.beginPath();
    c.moveTo(x(0), y(1.11));
    c.lineTo(x(0), y(-1.1));
    c.lineTo(x(1), y(-1.1));
    for (let i = 0; i <= 120; i++) {
      const a = x(i / 120);
      c.moveTo(a, y(-1.1));
      c.lineTo(a, y(-1.1) + (i % 10 === 0 ? 6 : 3));
      if (i % 10 === 0) c.fillText((i > 60 ? "+" : "") + (i - 60), a, h * 0.89);
    }
    for (let i = 0; i <= 30; i++) {
      const b = y(-1 + i / 15);
      c.moveTo(x(0), b);
      c.lineTo(x(0) - (i % 5 === 0 ? 6 : 3), b);
    }
    c.stroke();
    const t = s.t;
    c.save();
    c.strokeStyle = s.loss ? "#ff3520" : "#ff9e32";
    c.shadowColor = s.loss ? "#ff1807" : "#fc5012";
    c.shadowBlur = 4;
    c.lineJoin = "round";
    c.lineWidth = Math.max(1.2, w / 280);
    c.beginPath();
    // Trace a continuous, folded timebase. The angle samples underneath also give the RMS readout.
    const center = 0.48 + s.tuned * 0.09 + 0.045 * sin(t * 0.8),
      span = 0.094 + 0.084 * (1 - s.quality / 100);
    const amp = 1.7 + (100 - s.quality) * 0.113;
    let ss = 0;
    for (let i = 0; i <= 800; i++) {
      const p = i / 800,
        r = p * 2 * Math.PI;
      const u =
        center +
        span * (0.87 * sin(7 * r + t * 1.23) + 0.22 * sin(15 * r - 0.5 * t) + 0.07 * cos(29 * r + t));
      const phi =
        amp * (0.69 * cos(r * 5 + t * 1.11) + 0.23 * cos(r * 14 - t * 0.78) + 0.11 * sin(22 * r + 0.41 * t));
      ss += phi * phi;
      const v = (phi / amp) * (0.69 + amp * 0.025);
      if (!i) {
        c.moveTo(x(0), y(0));
        if (!s.loss) c.bezierCurveTo(x(0.23), y(0), x(center - 0.18), y(v), x(u), y(v));
      }
      if (!s.loss) c.lineTo(x(u), y(v));
    }
    if (!s.loss) {
      c.lineTo(x(0.86), y(0.18));
      c.lineTo(x(0.86), y(0.067));
      c.lineTo(x(0.923), y(0.067));
      c.lineTo(x(0.923), y(0));
    }
    c.lineTo(x(1), y(0));
    c.stroke();
    c.restore();
    return s.loss ? "N/A" : Math.sqrt(ss / 801).toFixed(2) + "°";
  };
}

function makeMonitor(game) {
  const $ = (q) => document.querySelector(q);
  const names = [
    "Unveil",
    "Grid X",
    "CHIP-8",
    "MediTrack",
    "VendorHub",
    "InboxZero",
    "RepoSense",
    "VredeFort",
    "Thermal",
  ];
  const files = $("#files"),
    rx = $("#receivers"),
    ant = $("#antennas");
  rx.replaceChildren();
  ant.replaceChildren();
  files.innerHTML = names
    .map((n, i) => `<li><a href="#${projects[i].id}"><span>${Pass.two(i + 1)}</span>${n}<i></i></a></li>`)
    .join("");
  Pass.stations.forEach((station, i) => {
    const id = Pass.two(i + 1);
    const key = document.createElement("button"),
      label = document.createElement("button");
    key.innerHTML = `<span><strong>${id}</strong><small>${station.toUpperCase()}</small></span><span class="meter"><i></i></span><output aria-live="off"></output><span class="range-flag" hidden></span>`;
    label.textContent = id + " " + station.toUpperCase();
    for (const el of [key, label]) {
      el.title = "Tune to " + station;
      el.onclick = () => game.tune(i);
    }
    rx.append(key);
    ant.append(label);
  });
  const links = [...files.querySelectorAll("a")],
    stations = [...rx.children],
    displays = [...ant.children];
  const clock = counter($("#digits")),
    tube = pictureTube(),
    draw = trackingDisplay($("#space")),
    scope = oscilloscope($("#wave"));
  const set = (q, v) => {
    const el = $(q);
    if (el.textContent !== v) el.textContent = v;
  };
  let latest = null,
    stamp = "",
    lastText = -1;
  function paint(s, force = false) {
    const { t, tuned, levels, selected, current, count, done, loss, complete } = s;
    const number = Pass.two(tuned + 1);
    const { bus, array, drift, restored, reserve, gyro, redline, emergency } = Pass.events;
    const drifting = t >= drift && t < restored;
    const danger = t >= redline && !complete;
    const finalCall = t >= emergency && !complete;
    const key = [
      s.status,
      tuned,
      selected,
      count,
      loss,
      complete,
      t >= bus,
      t >= array,
      drifting,
      t >= reserve,
      t >= gyro,
      danger,
      finalCall,
      s.out.join(),
      levels.map((q) => q < 14).join(),
    ].join(":");
    const video = tube(s, force);
    const err = scope(s, video);
    draw.update(s, video);
    clock(s.left);
    if (stamp !== key || force) {
      stamp = key;
      set("#condition", s.status);
      set(
        "#fault-context",
        complete
          ? "BELOW HORIZON"
          : loss
            ? s.out[tuned]
              ? "RETUNE RECEIVER"
              : done
                ? "ARCHIVE SAFE"
                : "BUFFER HELD"
            : danger
              ? "FINAL APPROACH"
              : t >= reserve
                ? "RESERVE CELL"
                : t >= restored
                  ? "EMERGENCY LINK"
                  : t >= array
                    ? "ARRAY DRIFT"
                    : "AUXILIARY CELL",
      );
      set("#trace-station", "RX-" + number);
      set("#wave-mode", loss ? "NO SIGNAL" : drifting ? "CARRIER DRIFT" : "TRACKING");
      set("#recovered", Pass.two(count) + " / 09");
      set("#time-head", complete ? "END OF PASS" : danger ? "SIGNAL LOSS IMMINENT" : "TIME TO SIGNAL LOSS");
      set("#time-jp", complete ? "通信終了" : danger ? "緊急" : "通信終了まで");
      set("#station-lock", "RX " + number + " · " + Pass.stations[tuned].toUpperCase());
      set(
        "#lock-caption",
        complete ? "END OF PASS" : loss ? "NO LOCK" : selected === -1 ? "AUTO LOCK" : "MANUAL LOCK",
      );
      set("#current-label", done ? "ARCHIVE" : "FILE " + Pass.two(current + 1));
      set("#file-title", done ? "VERIFIED" : names[current].toUpperCase());
      $(".time").classList.toggle("late", t >= redline);
      $(".time").classList.toggle("critical", finalCall);
      $(".orbit").classList.toggle("ended", complete);
      $(".bus").hidden = t < bus || complete;
      $(".bus").classList.toggle("low", t >= reserve);
      set("#bus-state", danger ? "CRITICAL" : t >= reserve ? "LOW" : "DC BUS");
      $(".array-fault").hidden = t < array || complete;
      $(".gyro-fault").hidden = t < gyro || complete;
      $(".mayday").hidden = !finalCall;
      $(".sync-flag").hidden = complete || (!loss && !drifting && !finalCall);
      set(".sync-flag", loss ? "SYNC LOST" : drifting ? "PHASE DRIFT" : "LAST LINK");
      $(".sync-flag").classList.toggle("lost", loss);
      $(".lock").classList.toggle("unlocked", loss);
      $("#loss").hidden = !loss || finalCall;
      set("#loss strong", complete ? "SIGNAL LOST" : s.out[tuned] ? "OUT OF RANGE" : "NO CARRIER");
      set(
        "#loss-message",
        complete
          ? done
            ? "ALL 09 PROJECTS RECOVERED"
            : count + " OF 09 RECOVERED · GROUND MIRROR ONLINE"
          : s.out[tuned]
            ? "RX " + number + " BELOW HORIZON · SELECT AUTO"
            : done
              ? "LOCAL COPY VERIFIED"
              : "HOLDING PACKET " + s.packets + " · SEARCHING",
      );
      $("#auto").setAttribute("aria-pressed", selected === -1);
      $("#auto").disabled = complete;
      links.forEach((a, i) => (a.className = i < count ? "saved" : i === current ? "current" : ""));
      stations.forEach((btn, i) => {
        const flag = btn.querySelector(".range-flag");
        flag.hidden = levels[i] >= 14 || complete;
        flag.textContent = s.out[i] ? "OUT OF RANGE" : "NO CARRIER";
        displays[i].classList.toggle("below", s.out[i]);
        for (const el of [btn, displays[i]]) {
          el.setAttribute("aria-pressed", i === tuned);
          el.disabled = complete;
        }
      });
    }
    if (force || lastText !== Math.floor(t * 8)) {
      lastText = Math.floor(t * 8);
      set("#volts", s.loss ? "N/A" : s.volts.toFixed(1) + " V");
      $(".capacity i").style.width = 100 * s.charge + "%";
      if (finalCall) {
        const text = s.out[tuned] ? "RETUNE TO 03 VALLEY" : loss ? "NO CARRIER" : "FINAL DOWNLINK";
        set("#deadline", text + " · CUTOFF IN " + Pass.two(Math.ceil(s.left)) + " S");
      }
      set(
        "#play-time",
        complete ? "REPLAY IN " + Math.ceil(Pass.hold + Pass.end - t) + " S" : "T+" + Pass.when(t),
      );
      set("#packet-count", String(s.packets).padStart(3, "0") + " / 864 PKT");
      set("#packet-rate", s.rate.toFixed(1) + " PKT/S");
      set("#file-id", done ? "" : "· " + s.percent + "%");
      set(
        "#data-stream",
        s.loss
          ? "CARRIER UNAVAILABLE"
          : done
            ? s.receivedBytes + " BYTES VERIFIED"
            : s.latestData || "AWAITING PACKET",
      );
      set("#crc", "CRC " + s.crc);
      links[current].style.setProperty("--written", done ? "100%" : s.percent + "%");
      set("#error-rate", err || "N/A");
      stations.forEach((el, i) => {
        el.querySelector("output").textContent = Math.round(levels[i]) + "%";
        el.querySelector("i").style.setProperty("--cut", 100 - levels[i] + "%");
      });
    }
    if (latest !== s.log[0]) {
      latest = s.log[0];
      $("#messages").innerHTML = s.log
        .slice(0, 2)
        .map(
          (line) =>
            `<article data-kind="${line.kind}"><h3>${Pass.when(line.at)}　${line.from}</h3><p>${line.text}</p></article>`,
        )
        .join("");
      if (s.log.length === 1)
        $("#messages").insertAdjacentHTML(
          "beforeend",
          "<article><h3>GROUND</h3><p>Auto tracking engaged. You can tune any of the three receivers.</p></article>",
        );
    }
  }
  return paint;
}
