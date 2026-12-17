/* SM-09 is a fictional recording. All instruments read this one simulation.
   t is seconds since acquisition, angles in radians, reception on a 0 to 100 scale. */
const Pass = (() => {
  const end = 90,
    hold = 12,
    sector = 96,
    total = 9 * sector,
    dt = 1 / 30;
  const stations = ["Coast", "Ridge", "Valley"];
  // The last pass moves west to east. The receivers lose sight of SM-09 in order.
  const horizons = [73, 81, end];
  const events = {
    bus: 7,
    array: 23,
    drift: 33,
    restored: 48,
    reserve: 60,
    gyro: 69,
    redline: 75,
    emergency: 80,
  };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const { sin, cos, PI } = Math;
  const two = (n) => ("0" + n).slice(-2);
  const when = (t) => two(Math.floor(Math.abs(t) / 60)) + ":" + two(Math.floor(Math.abs(t) % 60));
  const smooth = (x) => {
    x = clamp(x);
    return x * x * (3 - 2 * x);
  };
  const overlap = (t, start, end, ramp) => smooth((t - start) / ramp) * smooth((end - t) / ramp);
  // Each record is divided into 96 slices. Verify the reconstructed byte buffers on receipt.
  function checksum(buf) {
    let crc = 0xffff;
    for (const byte of buf) {
      crc ^= byte << 8;
      for (let i = 0; i < 8; i++) crc = ((crc << 1) ^ (crc & 0x8000 ? 0x1021 : 0)) & 0xffff;
    }
    return crc.toString(16).padStart(4, "0").toUpperCase();
  }
  const records = projects.map((p) => new TextEncoder().encode(JSON.stringify(p)));
  const originals = records.map(checksum);
  function sample(t) {
    const roll = 0.41 * t + 0.042 * Math.max(t - 32, 0) + 0.57 * sin(t * 0.177);
    const fade = overlap(t, events.drift, events.restored + 1, 6);
    const blackout = overlap(t, 40, events.restored, 1.65);
    const levels = stations.map((_, i) => {
      const visible = smooth((horizons[i] - t) / 6);
      const sweep = 26 + 69 * Math.exp(-(((t - [6, 44, 78][i]) / 26) ** 2));
      const flutter = 6 * sin(roll * 1.75 + 2.6 * i) + 3.5 * cos(roll * 5 - 2 * i) + 2.1 * sin(t * 6 + i);
      const shadow = 18 * Math.max(0, sin(roll + i * 1.9)) ** 8;
      return clamp((sweep + flutter - shadow) * (1 - fade * 0.2) * (1 - blackout * 0.98) * visible, 0, 100);
    });
    return { roll, levels, fade, blackout };
  }
  function create() {
    let time = 0,
      selected = -1,
      tuned = 0,
      packets = 0,
      next = 0,
      firstLost = false,
      complete = false;
    const log = [];
    function push(from, text, kind = "normal") {
      log.unshift({ at: Math.min(time, end), from, text, kind });
      log.length = Math.min(log.length, 100);
    }
    const script = [
      [0, "Control", "SM-09 is on battery power. One last pass to copy nine projects.", "alarm"],
      [5, "Siddharth", "Start with Unveil. I want the audit to survive even if the model doesn’t."],
      [11, "Control", "Three stations in range. Stay on auto or select a receiver below."],
      [17, "Siddharth", "Grid X listens for a heartbeat from each machine. Funny being on this end of it."],
      [
        events.array,
        "Telemetry",
        "The arrays have turned away from the sun. Charge current is zero.",
        "alarm",
      ],
      [29, "Siddharth", "Keep the emulator. There’s a two-player Pong game tucked inside."],
      [35, "Control", "Carrier drifting. Save the last complete packet.", "alarm"],
      [41, "Ridge", "Nothing on any frequency. Did we lose it?", "alarm"],
      [44, "Siddharth", "… don’t restart … last … packet …", "alarm"],
      [events.restored, "Control", "Carrier recovered. Resuming from the last complete packet.", "ok"],
      [53, "Siddharth", "I helped build an inbox assistant. You’d think I’d answer emails faster."],
      [events.reserve, "Power", "Bus voltage below 24 volts. We’re running out of battery.", "alarm"],
      [65, "Siddharth", "Look for VredeFort. We tried to find what traffic does to a city in an emergency."],
      [events.gyro, "Control", "Cut power to the gyros. Give the recorder every last volt.", "alarm"],
      [horizons[0], "Coast", "It’s below our horizon. Ridge, Valley, over to you.", "alarm"],
      [76, "Siddharth", "One more thing. There’s a return address in the archive."],
      [horizons[1], "Ridge", "Lost visual. Valley is the last station in range.", "alarm"],
      [85, "Siddharth", "If you build something with these, write to me. I’d like to see it."],
    ];
    const transfer = [],
      buffers = records.map((r) => new Uint8Array(r.length));
    let receivedBytes = 0,
      crc = "FFFF",
      latestData = "";
    function copyPacket(n) {
      const record = Math.floor(n / sector),
        section = n % sector;
      const input = records[record],
        output = buffers[record];
      const start = Math.floor((input.length * section) / sector);
      const stop = Math.floor((input.length * (section + 1)) / sector);
      const bytes = input.subarray(start, stop);
      output.set(bytes, start);
      latestData = Array.from(bytes, (b) => b.toString(16).padStart(2, "0"))
        .join(" ")
        .toUpperCase();
      receivedBytes += bytes.length;
      crc = checksum(output.subarray(0, stop));
      if (section === sector - 1 && crc !== originals[record]) throw Error("Transfer mismatch");
    }
    function tune(n) {
      if (time >= end) return;
      selected = n;
      tick(0);
      push(
        "Ground",
        n === -1
          ? "Automatic station selection restored."
          : stations[n] + " receiver locked manually. Select AUTO to release.",
      );
    }
    const pps = (q) => (q < 14 ? 0 : 1.45 + q * 0.116);
    function tick(step) {
      time += step;
      if (Math.abs(time - Math.round(time)) < 1e-8) time = Math.round(time);
      const { levels } = sample(time);
      const best = levels.indexOf(Math.max(...levels));
      const choice = selected < 0 ? (levels[best] > levels[tuned] + 12 ? best : tuned) : selected;
      if (tuned !== choice) {
        tuned = choice;
        if (selected === -1)
          push("Handoff", stations[tuned] + " has the strongest return. Switching receivers.", "ok");
      }
      if (time < end) {
        const rate = pps(levels[tuned]);
        if (!rate && !firstLost) {
          firstLost = true;
          if (time < 86)
            push("Receiver", "Carrier lost. Buffer held at packet " + Math.floor(packets) + ".", "alarm");
        } else if (rate) firstLost = false;
        const before = Math.floor(packets / sector),
          first = Math.floor(packets);
        packets = Math.min(total, packets + step * rate);
        for (let n = first; n < Math.floor(packets); n++) copyPacket(n);
        if (before < Math.floor(packets / sector)) {
          transfer[before] = time;
          if (packets === total) push("Archive", "All nine files verified. The local copy is safe.", "ok");
          else push("Archive", projects[before].title + " received. Checksum valid.", "ok");
        }
      }
      while (next < script.length && time >= script[next][0]) {
        push(...script[next++].slice(1));
      }
      if (time >= end && !complete) {
        complete = true;
        push(
          "End of pass",
          packets === total
            ? "Contact lost. All nine projects survived. The return channel is yours."
            : "Contact lost. " +
                Math.floor(packets / sector) +
                " of 9 copied. The full archive is on the ground mirror.",
          "alarm",
        );
      }
    }
    function reset() {
      buffers.forEach((b) => b.fill(0));
      receivedBytes = 0;
      crc = "FFFF";
      latestData = "";
      time = 0;
      next = 0;
      selected = -1;
      tuned = 0;
      packets = 0;
      firstLost = false;
      complete = false;
      log.length = 0;
      transfer.length = 0;
      tick(0);
    }
    function run(elapsed) {
      while (elapsed > 1e-6) {
        const step = Math.min(elapsed, dt);
        tick(step);
        elapsed -= step;
        if (time >= end + hold) reset();
      }
    }
    function read() {
      const { levels, roll, blackout, fade } = sample(time);
      const quality = levels[tuned],
        count = Math.floor(packets / sector);
      const current = Math.min(count, 8),
        done = packets === total;
      const rate = complete || done ? 0 : pps(quality);
      const loss = quality < 14;
      const out = horizons.map((horizon) => time >= horizon);
      const charge = clamp((end - time) / end);
      const volts = 22 + 6 * charge - 2.5 * smooth((time - events.reserve) / (end - events.reserve));
      const speed = levels[tuned] > 0.5 ? 1 + (100 - quality) * 0.14 : 0;
      return {
        t: time,
        left: Math.max(0, end - time),
        complete,
        done,
        out,
        charge,
        volts,
        roll,
        fade,
        blackout,
        levels,
        tuned,
        selected,
        rate,
        quality,
        speed,
        loss,
        packets: Math.floor(packets),
        count,
        current,
        log,
        transfer,
        latestData,
        receivedBytes,
        crc,
        percent: done ? 100 : Math.floor((100 * (packets % sector)) / sector),
        status: complete
          ? "SIGNAL LOST"
          : out[tuned]
            ? "OUT OF RANGE"
            : loss
              ? "NO CARRIER"
              : time >= events.emergency
                ? "HORIZON LIMIT"
                : time >= events.reserve
                  ? "LOW VOLTAGE"
                  : time >= events.restored
                    ? "RESERVE POWER"
                    : time >= events.drift
                      ? "SIGNAL FADING"
                      : time >= events.array
                        ? "ARRAY FAULT"
                        : "POWER FAILURE",
      };
    }
    reset();
    return { read, run, tune, reset };
  }
  return {
    create,
    sample,
    end,
    hold,
    total,
    sector,
    stations,
    horizons,
    events,
    clamp,
    two,
    when,
    smooth,
    overlap,
  };
})();
