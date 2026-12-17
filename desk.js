(() => {
  const $ = (q) => document.querySelector(q),
    $$ = (q) => [...document.querySelectorAll(q)];
  const game = Pass.create(),
    motion = matchMedia("(prefers-reduced-motion: reduce)");
  const radio = $("#audio"),
    hold = $("#pause"),
    reader = $("#reader");
  let paused = motion.matches,
    speed = 1,
    prev = performance.now(),
    raf = 0,
    loop = 1,
    lastEvent = null,
    ac,
    enabled = false;
  function chirp(kind = "key") {
    if (!enabled || !ac || ac.state !== "running") return;
    const pitch = { alarm: [350, 263], ok: [652, 870], key: [1046], normal: [822, 615] };
    (pitch[kind] || pitch.key).forEach((hz, i) => {
      const osc = ac.createOscillator(),
        gain = ac.createGain(),
        start = ac.currentTime + i * 0.086;
      osc.type = kind === "alarm" ? "triangle" : "sine";
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.042, start + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.116);
      osc.connect(gain).connect(ac.destination);
      osc.start(start);
      osc.stop(start + 0.12);
    });
  }
  radio.onclick = async () => {
    try {
      ac ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === "suspended") await ac.resume();
      enabled = !enabled;
      radio.setAttribute("aria-pressed", enabled);
      radio.textContent = enabled ? "SOUND ON" : "SOUND OFF";
      chirp("ok");
    } catch {
      radio.textContent = "AUDIO N/A";
    }
  };
  const paint = makeMonitor({
    tune(n) {
      game.tune(n);
      refresh(true);
    },
  });
  function refresh(force = false) {
    const s = game.read();
    if (s.log[0] !== lastEvent) {
      if (lastEvent) chirp(s.log[0].kind);
      lastEvent = s.log[0];
      if (!reader.hidden) syncReader(s);
    }
    paint(s, force);
    if (!reader.hidden) syncClock(s);
    $("#pass-id").textContent = Pass.two(loop);
  }
  const stopped = () => paused || document.hidden;
  function frame(now) {
    raf = 0;
    if (stopped()) return;
    if (now - prev >= 39) {
      const old = game.read().t;
      game.run(Math.min(0.5, (now - prev) * 0.001) * speed);
      prev = now;
      if (game.read().t < old) loop++;
      refresh();
    }
    raf = requestAnimationFrame(frame);
  }
  function schedule() {
    prev = performance.now();
    if (!stopped() && !raf) raf = requestAnimationFrame(frame);
    document.body.classList.toggle("held", stopped());
    hold.textContent = paused ? "PLAY" : "HOLD";
    hold.title = paused ? "Resume playback" : "Pause playback";
    hold.setAttribute("aria-pressed", paused);
    $$("[data-speed]").forEach((el) =>
      el.setAttribute("aria-pressed", !paused && +el.dataset.speed === speed),
    );
  }
  hold.onclick = () => {
    paused = !paused;
    chirp();
    schedule();
  };
  for (const btn of $$("[data-speed]"))
    btn.onclick = () => {
      speed = +btn.dataset.speed;
      paused = false;
      chirp();
      schedule();
    };
  $("#replay").onclick = () => {
    game.reset();
    loop = 1;
    paused = false;
    refresh(true);
    schedule();
  };
  $("#auto").onclick = () => {
    game.tune(-1);
    refresh(true);
  };
  document.addEventListener("visibilitychange", schedule);
  motion.addEventListener("change", (e) => {
    if (e.matches) paused = true;
    schedule();
    refresh(true);
  });
  new ResizeObserver(() => refresh(true)).observe($("#desk"));
  document.fonts.ready.then(() => refresh(true));
  refresh(true);
  schedule();
  const page = $("#page"),
    filter = $("#filter");
  const email = "siddharth.madhavan2007@gmail.com";
  const resume = $("#resume-pdf");
  const aliases = {
    about: "profile",
    skills: "profile",
    current: "experience",
    education: "study",
    achievements: "honours",
    work: "projects",
    resume: "contact",
    lab: "vredefort",
    chip8: "chip-8",
  };
  let activeFile = "",
    activeTab = "",
    backTarget = null,
    scanAddress = null;
  const esc = (text) => text.replace(/[&<>]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[ch]);
  const external = (href, label) =>
    `<a class="ext" href="${href}" target="_blank" rel="noopener">${label}</a>`;
  filter.onclick = () => {
    const off = document.body.classList.toggle("clean");
    filter.textContent = off ? "CRT OFF" : "CRT ON";
    filter.setAttribute("aria-pressed", !off);
    refresh(true);
  };
  function displayProject(idx) {
    const p = projects[idx];
    const number = Pass.two(idx + 1);
    const list = projects
      .map(
        (rec, i) =>
          `<a href="#${rec.id}" ${idx === i ? 'aria-current="page"' : ""}><b>${Pass.two(i + 1)}</b> ${rec.title} <i data-bank="${i}"></i></a>`,
      )
      .join("");
    return `<div class="work-view">
    <nav class="bank" aria-label="Project files">${list}</nav>
    <article class="paper" tabindex="0">
      <div class="category">${p.field}</div>
      <h3>${p.title}</h3>
      <b class="context">${p.context}</b>
      <p>${p.summary}</p><p>${p.work}</p>
      <div class="tools">${p.stack}</div>
      <div class="links">${external("https://github.com/" + p.repo, "Source code")}${p.live ? external(p.live, "Live demo") : ""}</div>
    </article>
    <div class="bank-foot"><span id="transfer-line"></span><div><a aria-label="Prev project" title="Previous project" href="#${projects[(idx + 8) % 9].id}">Prev</a> ${number} / 09 <a aria-label="Next project" href="#${projects[(idx + 1) % 9].id}">Next</a></div></div>
  </div>`;
  }
  const tabs = {
    profile: "Profile",
    experience: "Experience",
    study: "Education",
    honours: "Highlights",
  };
  function profile(tab) {
    const nav = Object.entries(tabs)
      .map(
        ([hash, title]) =>
          `<a href="#${hash}" ${tab === hash ? 'aria-current="page"' : ""}>${title}</a>`,
      )
      .join("");
    const pages = {
      profile: `<div class="bio"><figure><img src="assets/siddharth.jpg" alt="Siddharth Madhavan at OpenAI DevDay Exchange Bengaluru"><figcaption>DevDay Exchange · Bengaluru</figcaption></figure>
      <div><h3>Siddharth Madhavan</h3>
      <p>I study computer science at NIT Calicut and data science through IIT Madras. I like building systems I can take apart and understand.</p>
      <p>That’s led me to some oddly specific questions. Can the computers in one room share a Python job? Where do the errors in a model actually land? How do you get two copies of Pong to agree on where the ball is?</p>
      <div class="tools">Python · C · SQL · JavaScript · Swift · React · Git · MySQL · Qdrant · Docker · WebSockets · REST</div></div></div>`,
      experience: roles
        .map(
          (r) =>
            `<section class="job"><b>${r.dates}</b><h4>${r.title}</h4><h5>${r.role}</h5><p>${r.summary}</p></section>`,
        )
        .join(""),
      study: `<section class="job"><b>Aug 2025 to Aug 2029 (expected)</b><h4>NIT Calicut</h4><p>B.Tech in Computer Science and Engineering</p>
    ${external("https://nitc.ac.in/imgserver/uploads/attachments/Ed__5564815e-2c2b-46ae-87c2-67101431d466_.pdf", "Course structure")}</section>
    <section class="job"><b>May 2025 to Dec 2029 (expected)</b><h4>IIT Madras</h4><p>BS in Data Science and Applications (online)</p>
    ${external("https://study.iitm.ac.in/ds/academics.html", "Program curriculum")}</section>`,
      honours: `<dl class="awards">
    <dt>1 of 100</dt><dd><a href="#experience">OpenAI Student Collective Campus Leads in India</a></dd>
    <dt>1st</dt><dd>nitc CTF</dd><dt>2nd</dt><dd>NullPointer CTF</dd>
    <dt>4th</dt><dd><a href="#grid-x">Grid X · Code INIT, NIT Calicut</a></dd>
    <dt>Top 23</dt><dd><a href="#vendorhub">VendorHub · DevFusion 2.0, IIT Bombay</a></dd>
    <dt>Finalist</dt><dd><a href="#chip-8">CHIP-8 · Top 27 of ~250 at TatHack</a></dd>
    <dt>Round 2</dt><dd><a href="#meditrack">MediTrack AI · Convolve 4.0</a></dd></dl>`,
    };
    return `<nav class="tabs" aria-label="Profile sections">${nav}</nav><div class="paper profile-content" tabindex="0">${pages[tab]}</div>`;
  }
  function contact() {
    // One column per character of the return address, most significant bit at the top.
    const columns = Array.from(email, (ch, i) => {
      const bits = ch.charCodeAt(0).toString(2).padStart(7, "0");
      const marks = Array.from(bits, (bit, row) =>
        `<rect x="2" y="${1 + row * 10}" width="16" height="7" rx="1" class="${bit === "1" ? "mark" : "space"}"/>`
      ).join("");
      return `<g transform="translate(${i * 20} 0)">${marks}</g>`;
    }).join("");
    // Browsers can ignore download when a loose HTML file links to another local file.
    const localPDF = resume.protocol === "file:";
    const channel = (n, name, value, url, filename) =>
      `<a class="channel" href="${url}" ${filename ? `download="${filename}"` : 'target="_blank" rel="noopener"'}>
        <b aria-hidden="true">${n}</b><span class="service">${name}</span><i></i>
        <span class="destination">${value}</span>
      </a>`;
    return `<div class="return">
      <div class="channel direct">
        <b aria-hidden="true">01</b><h3 class="service">Email</h3><i></i>
        <button type="button" id="copy"><span id="feedback" role="status">Copy address</span></button>
        <a class="compose" href="mailto:${email}">Write email</a>
      </div>
      <div class="address-frame">
        <div class="address-tape" style="--length:${email.length}">
          <a class="email" href="mailto:${email}">${email}</a>
          <svg aria-hidden="true" viewBox="0 0 ${20 * email.length} 70" preserveAspectRatio="none">${columns}</svg>
        </div>
        <div class="byte-info" aria-hidden="true">
          <span>7-bit ASCII</span><i></i><span>Byte <strong id="byte-index"></strong> / ${email.length}</span>
          <span>Hex <strong id="byte-value"></strong></span>
        </div>
      </div>
      ${channel("02", "GitHub", "@SiddharthMadhavan", "https://github.com/SiddharthMadhavan")}
      ${channel("03", "LinkedIn", "Siddharth Madhavan", "https://www.linkedin.com/in/siddharth-madhavan-900544212/")}
      ${channel("04", "Résumé", localPDF ? "View PDF" : "Download PDF", resume.href, localPDF ? null : resume.download)}
    </div>`;
  }
  function connectAddress() {
    const tape = $(".address-tape"),
      columns = $$(".address-tape g"),
      index = $("#byte-index"),
      value = $("#byte-value"),
      address = $(".email"),
      copy = $("#copy"),
      feedback = $("#feedback");
    let current = -1, pin = null, reset;
    function scan(t) {
      const position = pin ?? (motion.matches ? 0 : Math.floor(t * 4) % email.length);
      if (position === current) return;
      columns[current]?.classList.remove("lit");
      current = position;
      columns[current].classList.add("lit");
      tape.style.setProperty("--index", current);
      index.textContent = Pass.two(current + 1);
      value.textContent = email.charCodeAt(current).toString(16).toUpperCase().padStart(2, "0");
    }
    tape.onpointermove = (event) => {
      if (event.pointerType !== "mouse") return;
      const { left, width } = tape.getBoundingClientRect();
      pin = Pass.clamp(Math.floor((event.clientX - left) * email.length / width), 0, email.length - 1);
      scan(game.read().t);
    };
    tape.onpointerleave = () => {
      pin = null;
      scan(game.read().t);
    };
    copy.onclick = async () => {
      let copied = false;
      try {
        await navigator.clipboard.writeText(email);
        copied = true;
      } catch {
        if (!address.isConnected) return;
        const range = document.createRange();
        range.selectNodeContents(address);
        const select = window.getSelection();
        select.removeAllRanges();
        select.addRange(range);
        try {
          copied = document.execCommand("copy");
        } catch {}
        if (copied) select.removeAllRanges();
      }
      if (!copy.isConnected) return;
      clearTimeout(reset);
      feedback.textContent = copied ? "Copied" : "Selected";
      copy.classList.toggle("copied", copied);
      reset = setTimeout(() => {
        feedback.textContent = "Copy address";
        copy.classList.remove("copied");
      }, 2000);
    };
    return scan;
  }
  function transcript() {
    return `<div class="story paper"><p><b>Last Pass</b> is a fictional transmission. SM-09 has lost main power, and the ground crew has 90 seconds to copy Siddharth’s nine projects. Pick a station, or let AUTO follow the best signal. The original files are always available in Projects.</p>
    <div class="story-controls"><button id="log-pause"></button><button id="log-restart">Replay pass</button><span id="log-clock"></span></div></div><ul id="chronicle" aria-label="Radio messages in this pass" tabindex="0"></ul>`;
  }
  function syncReader(s) {
    if (activeFile === "log") {
      const ul = $("#chronicle");
      if (!ul) return;
      const top = ul.scrollTop,
        old = ul.scrollHeight;
      ul.innerHTML = s.log
        .map(
          (e) =>
            `<li data-kind="${e.kind}"><span>${Pass.when(e.at)}</span><b>${e.from}</b><span>${esc(e.text)}</span></li>`,
        )
        .join("");
      if (top > 2) ul.scrollTop = top + ul.scrollHeight - old;
      syncClock(s);
    } else if (activeFile === "projects") {
      const i = projects.findIndex((p) => p.id === activeTab);
      $$("#page [data-bank]").forEach(
        (el, index) =>
          (el.className = index < s.count ? "copied" : index === s.current ? "pending" : ""),
      );
      const saved = s.transfer[i];
      $("#transfer-line").textContent = saved
        ? "Received at +" + Pass.when(saved)
        : "Ground mirror · Original file";
    }
  }
  function syncClock(s) {
    if (activeFile === "contact") scanAddress?.(s.t);
    if (activeFile !== "log" || !$("#log-pause")) return;
    $("#log-pause").textContent = paused ? "Play" : "Hold";
    $("#log-clock").textContent = Pass.when(Math.min(s.t, Pass.end)) + " / 01:30";
  }
  function route(navigated = false) {
    const hash = location.hash.slice(1).toLowerCase(),
      id = Object.hasOwn(aliases, hash) ? aliases[hash] : hash;
    const i = id === "projects" ? 0 : projects.findIndex((p) => p.id === id);
    const file =
      i >= 0
        ? "projects"
        : Object.hasOwn(tabs, id)
          ? "profile"
          : ["contact", "log"].includes(id)
            ? id
            : "";
    const changed = activeFile !== file,
      wasReading = activeFile !== "";
    if (!wasReading && file) backTarget = document.activeElement;
    activeFile = file;
    scanAddress = null;
    activeTab = file === "projects" ? projects[i].id : id;
    reader.hidden = !file;
    $(".orbit").hidden = !!file;
    document.body.dataset.file = file;
    for (const a of $$(".wing")) {
      if (a.hash === "#" + file) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    if (file) {
      const title = {
        projects: "Project archive",
        profile: "Personnel record",
        contact: "Communications",
        log: "Radio log",
      }[file];
      $("#file-head").textContent = title;
      document.title = (i >= 0 ? projects[i].title : title) + " · Siddharth Madhavan";
      page.innerHTML =
        file === "projects"
          ? displayProject(i)
          : file === "profile"
            ? profile(id)
            : file === "contact"
              ? contact()
              : transcript();
      if (file === "log") {
        $("#log-pause").onclick = () => {
          hold.click();
          syncClock(game.read());
        };
        $("#log-restart").onclick = () => {
          $("#replay").click();
          location.hash = "home";
        };
      }
      if (file === "contact") scanAddress = connectAddress();
      syncReader(game.read());
      refresh(true);
      page.scrollTop = 0;
      const focus = changed ? reader : page.querySelector("[aria-current=page]") || reader;
      focus.focus({ preventScroll: true });
      if (matchMedia("(max-width: 800px)").matches) reader.scrollIntoView({ block: "start" });
    } else {
      document.title = "Last Pass · Siddharth Madhavan";
      refresh(true);
      if (navigated && wasReading) {
        if (backTarget?.isConnected && backTarget !== document.body)
          backTarget.focus({ preventScroll: true });
        if (matchMedia("(max-width:800px)").matches) window.scrollTo(0, 0);
      }
    }
    if (navigated) chirp();
  }
  window.addEventListener("hashchange", () => route(true));
  window.addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === "Escape" && activeFile) location.hash = "home";
    if (activeFile === "projects" && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
      const idx = projects.findIndex((p) => p.id === activeTab);
      location.hash = projects[(idx + (e.key === "ArrowRight" ? 1 : 8)) % 9].id;
      e.preventDefault();
    }
  });
  $("#fallback").remove();
  route();
})();
