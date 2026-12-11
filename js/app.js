import { $, all, scenes, projects, prepare, node, ist, books } from "./content.js";
import { flight } from "../flight.js";
import { builder } from "../build.js";
import { watcher } from "./watcher.js";

import { tools } from "./tools.js";
if (window.earlySkip) window.removeEventListener("keydown", window.earlySkip, true);
prepare();
const body = document.body,
  motion = matchMedia("(prefers-reduced-motion: reduce)");
body.classList.add("ready");
const dialog = $("dialog"),
  utility = $("#utility");
const refresh = watcher($("#eye"), motion);
const camera = flight(motion, go, refresh);
const boot = builder(camera);
const aliases = new Map(
  Object.entries({
    work: "unveil",
    chip8: "chip-8",
    skills: "about",
    education: "about",
    coursework: "about",
    current: "experience",
    persona: "about",
    writing: "writings",
    "now.txt": "now",
    system: "about",
  }),
);
let restore,
  classic = false;
function close(navigating = false) {
  if (!dialog.open) return;
  dialog.close();
  body.classList.remove("overview");
  refresh();
  if (restore?.isConnected && !restore.closest("[inert]")) restore.focus({ preventScroll: true });
  if (navigating !== true && (location.hash === "#projects" || location.hash === "#terminal"))
    history.replaceState(null, "", "#" + scenes[camera.current()].id);
}
function show(type, title, ...content) {
  if (!dialog.open) restore = document.activeElement;
  dialog.className = type;
  $("#utility-title").textContent = title;
  utility.replaceChildren(...content);
  utility.scrollTop = 0;
  body.classList.toggle("overview", type === "overview");
  if (!dialog.open) dialog.showModal();
  refresh();
  ($("#utility input") || $("#utility button") || $("#dismiss")).focus({ preventScroll: true });
}
function overview() {
  const grid = node("div", null, { class: "grid" });
  for (const p of projects) {
    const tile = node("button", null, { "data-go": p.id });
    tile.append(
      node("small", p.number + " / " + p.category),
      node("strong", p.title),
      node("span", p.summary),
    );
    if (p.result) tile.append(node("small", p.result));
    grid.append(tile);
  }
  show("overview", "~/Projects/", grid);
}
function mode(value) {
  classic = value;
  body.classList.toggle("classic", classic);
  $("#classic-view").hidden = !classic;
  $("#flight").inert = classic;
  $("#spatial").setAttribute("aria-pressed", !classic);
  $("#classic").setAttribute("aria-pressed", classic);
  if (classic && !$("#classic-frame").hasAttribute("src")) $("#classic-frame").src = "classic.html";
  $("#path").textContent = classic ? "~/CLASSIC.HTML" : "~/" + scenes[camera.current()].dataset.file;
  camera.mode(value);
  refresh();
}
function go(route, { replace = false, instant = false, focus = true, historyEvent = false } = {}) {
  if (boot.busy()) boot.finish();
  const key = route
    .toLowerCase()
    .replace(/^#|^~?\//g, "")
    .replace(/^projects\//, "")
    .replace(/\/$/, "");
  const id =
    aliases.get(key) || scenes.find((s) => s.dataset.file.toLowerCase() === key)?.id || key || "home";
  close(true);
  if (classic) mode(false);
  const index = scenes.findIndex((s) => s.id === id);
  if (!historyEvent && location.hash !== "#" + id)
    history[replace ? "replaceState" : "pushState"](null, "", "#" + id);
  if (index >= 0) camera.move(index, instant, focus);
  else if (id === "projects") overview();
  else if (id === "terminal") runTool("terminal");
  else if (id === "classic") mode(true);
  else camera.move(0, true, false);
}
function read(id) {
  const p = projects.find((p) => p.id === id);
  const doc = node("div", null, { class: "document" });
  doc.append(
    node("h3", p.title),
    node("small", p.category),
    ...[p.summary, ...p.details, p.event, p.result].filter(Boolean).map((txt) => node("p", txt)),
  );
  const links = node("div", null, { class: "links" });
  for (const [url, label] of [
    [p.source, "Source ↗"],
    [p.live, "Live ↗"],
    [p.img?.src, "Media ↗"],
  ])
    if (url) links.append(node("a", label, { href: url, target: "_blank", rel: "noopener" }));
  links.append(node("button", "All projects", { class: "cta", "data-go": "projects" }));
  doc.append(links);
  show("reader", "~/" + p.el.dataset.file + "README", doc);
}
function book(file) {
  const entry = books.find((e) => e.file === file);
  show(
    "reader",
    "~/WRITINGS/" + entry.file,
    node("h3", entry.title),
    node("div", entry.text, { class: "prose" }),
  );
}
function system() {
  const grid = node("div", null, { class: "menu" });
  for (const [id, label] of [
    ["files", "Files"],
    ["terminal", "Terminal"],
    ["find", "Find"],
    ["reboot", "Replay intro"],
    ["classic", "Classic view"],
  ])
    grid.append(node("button", label, { "data-tool": id }));
  for (const id of [
    "home",
    "projects",
    ...scenes.filter((s) => !s.classList.contains("project") && s.id !== "home").map((s) => s.id),
  ])
    grid.append(node("button", id, { "data-go": id }));
  show("system", "SiddOS 2.0 / System", grid);
}
const utilities = tools({ go, close, show, read, book, runTool });
function runTool(tool) {
  if (tool === "system") system();
  else if (tool === "reboot") {
    go("home", { instant: true });
    boot.launch(true);
  } else if (tool === "classic") {
    close();
    go("classic");
  } else if (tool === "spatial") {
    close();
    go(scenes[camera.current()].id);
  } else utilities[tool]?.();
}
function step(dir) {
  const ix = camera.current() + dir;
  go(scenes[Math.max(0, Math.min(ix, scenes.length - 1))].id);
}
$("#dismiss").onclick = close;
dialog.oncancel = (e) => {
  e.preventDefault();
  close();
};
dialog.onclick = (e) => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
};
$("#classic").onclick = () => runTool("classic");
$("#spatial").onclick = () => runTool("spatial");
document.addEventListener("click", (e) => {
  const el = e.target.closest("button,a");
  if (!el || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const d = el.dataset;
  if (d.tool) runTool(d.tool);
  else if (d.read) read(d.read);
  else if (d.book) book(d.book);
  else if (d.go) go(d.go);
  else if (d.next !== undefined) camera.current() === scenes.length - 1 ? go("home") : step(1);
  else if (el.matches('a[href^="#"]')) {
    e.preventDefault();
    if (el.hash === "#flight") scenes[camera.current()].focus({ preventScroll: true });
    else go(el.hash);
  }
});
document.addEventListener("keydown", (e) => {
  if (e.defaultPrevented || boot.busy() || e.altKey) return;
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    runTool("find");
    return;
  }
  if (e.metaKey || e.ctrlKey || e.target.matches("input,textarea")) return;
  if (["`", "~"].includes(e.key)) {
    e.preventDefault();
    runTool("terminal");
    return;
  }
  if (dialog.open) {
    if (["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      const items = all("button,a", utility);
      if (!items.length) return;
      let amount =
        ["ArrowDown", "ArrowUp"].includes(e.key) && $(".grid", utility)
          ? getComputedStyle($(".grid", utility)).gridTemplateColumns.split(" ").length
          : 1;
      if (["ArrowUp", "ArrowLeft"].includes(e.key)) amount *= -1;
      e.preventDefault();
      items[(items.indexOf(document.activeElement) + items.length + amount) % items.length].focus();
    }
    return;
  }
  if (classic) return;
  const panel = e.target.closest(".panel");
  if (
    panel &&
    panel.scrollHeight > panel.clientHeight &&
    ["ArrowUp", "ArrowDown", "PageUp", "PageDown"].includes(e.key)
  )
    return;
  if (e.key === "Escape" && scenes[camera.current()].matches(".project")) {
    e.preventDefault();
    go("projects");
    return;
  }
  if (e.key === " " && e.target.closest("button,summary,a")) return;
  const keys = {
    ArrowDown: 1,
    PageDown: 1,
    ArrowRight: 1,
    " ": 1,
    ArrowUp: -1,
    PageUp: -1,
    ArrowLeft: -1,
  };
  if (Object.hasOwn(keys, e.key)) {
    e.preventDefault();
    step(keys[e.key]);
  }
  if (["Home", "End"].includes(e.key)) {
    e.preventDefault();
    go(e.key === "Home" ? "home" : "contact");
  }
});
function sync() {
  go(location.hash, { instant: true, historyEvent: true, focus: false });
}
window.addEventListener("hashchange", sync);
const initial = location.hash || document.documentElement.dataset.initialHash;
if (initial) {
  go(initial, { instant: true, historyEvent: true, focus: false });
  const restoreHash = () => {
    if (!location.hash) history.replaceState(null, "", initial);
  };
  if (document.readyState === "complete") restoreHash();
  else addEventListener("load", restoreHash, { once: true });
}
$("#clock").textContent = ist();
setInterval(() => {
  if (!document.hidden) $("#clock").textContent = ist();
}, 1000);
// Match the usable viewport on mobile browsers that overlay the keyboard.
function fit() {
  const v = window.visualViewport;
  dialog.style.setProperty("--viewport", Math.floor(v.height * 0.94) + "px");
  dialog.style.top = v.offsetTop + "px";
  dialog.style.bottom = Math.max(0, innerHeight - v.height - v.offsetTop) + "px";
}
if (window.visualViewport) {
  visualViewport.addEventListener("resize", fit);
  visualViewport.addEventListener("scroll", fit);
  fit();
}
