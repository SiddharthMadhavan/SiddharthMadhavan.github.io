import { updated, notes } from "../data/now.js";
import { resume, writings } from "../data/library.js";
export const $ = (sel, root = document) => root.querySelector(sel);
export const all = (sel, root = document) => Array.from(root.querySelectorAll(sel));
export function node(tag, text, attrs = {}) {
  const el = document.createElement(tag);
  if (text != null) el.textContent = text;
  for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
  return el;
}
export const pad = (n) => String(n).padStart(2, "0");
export const ist = () => new Date().toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata" }) + " IST";
export const scenes = all(".scene");
const plain = (el) => el.textContent.trim().replace(/\s+/g, " ");
export const profile = plain($("#profile"));
export const name = plain($("#home h1"));
export const contacts = Object.fromEntries(
  ["email", "github", "linkedin"].map((id) => [id, $("#" + id).href]),
);
const textLines = (el) =>
  Array.from(el.childNodes, (n) => (n.tagName === "BR" ? "\n" : plain(n)))
    .join(" ")
    .trim();
export const lines = (selector) => all(selector).map(textLines).join("\n");
export const roles = all("#experience details").map((el) => [
  textLines($("summary", el)),
  plain($("p", el)),
]);
export const awards = all(".records li").map((el) => ({
  text: textLines(el),
  to: $("a", el)?.hash.slice(1),
  result: $("a", el)?.textContent.split(" · ")[1],
}));
export const lab = all(".lab-entry").map((el) => ({
  name: $("a", el).textContent,
  text: textLines(el),
  href: $("a", el).href,
}));
export const now = notes.map((pair) => pair.join("\n")).join("\n\n") + "\n\nUpdated " + updated;
export const books = Object.entries(writings).flatMap(([category, list]) =>
  list.map((entry) => ({ ...entry, category })),
);
export const projects = all(".project").map((el, i) => {
  const { id } = el,
    { category, event } = el.dataset,
    title = $("h2", el).textContent;
  const result = awards.find((a) => a.to === id)?.result;
  const summary = plain($("p", el)),
    details = all("details p", el).map(plain);
  const source = $(".source", el)?.href,
    live = $(".live", el)?.href,
    img = $("img", el);
  const text = [title, category, summary, ...details, event, result, source, live]
    .filter(Boolean)
    .join("\n\n");
  return {
    id,
    title,
    category,
    summary,
    details,
    event,
    result,
    source,
    live,
    img,
    text,
    number: pad(i + 1),
    el,
  };
});
const artwork = {
  "grid-x": String.raw`
           +---------+
          /|        /|
         / |       / |
        +---------+  |
        |  |      |  |
        |  +------+--+
        | /       | /
        |/        |/
        +---------+`,
  "chip-8": `
        ║ ║ ║ ║ ║ ║
      ╔═╩═╩═╩═╩═╩═╩═╗
    ══╣ •           ╠══
    ══╣   CHIP–8    ╠══
    ══╣   ░▒▓██▓▒░  ╠══
    ══╣             ╠══
      ╚═╦═╦═╦═╦═╦═╦═╝
        ║ ║ ║ ║ ║ ║`,
  meditrack: `
     ┌─────────────┐
     │     ███     │
     │   ███████   │
     │     ███     │
     │             │
     │  ├─── • ──  │
     │  ├─ • ────  │
     │  └──── • ─  │
     └─────────────┘`,
  reposense: `
    ●─────┬── /src
    │     ├──── ●
    │     └─────── ●
    │              │
    ├─────●        │
    │     └────────●
    │              │
    ●──────────────┘`,
};
export function prepare() {
  for (const p of projects) {
    const { el, id, number, img, result, event } = p;
    el.dataset.file = "PROJECTS/" + id.toUpperCase() + "/";
    $("details", el).remove();
    const copy = node("div", null, { class: "copy" });
    copy.append(
      $("h2", el),
      node("div", p.category, { class: "category" }),
      $("p", el),
      node("p", result || event, { class: "meta" }),
    );
    const links = node("div", null, { class: "links" });
    links.append(node("button", "README", { class: "cta primary", "data-read": id }));
    for (const link of all("a", el)) links.append(link);
    links.append(node("a", "All projects", { href: "#projects" }));
    copy.append(links);
    el.append(copy);
    if (img) {
      const preview = node("a", null, {
        class: "shot",
        href: img.getAttribute("src"),
        target: "_blank",
        rel: "noopener",
      });
      preview.append(img, node("span", "[ Open capture ↗ ]"));
      el.append(preview);
    } else
      el.append(
        node("pre", artwork[id] || "  [ " + number + " ]", { class: "emblem", "aria-hidden": "true" }),
      );
  }
  for (const [heading, body] of notes) $("#now").append(node("h3", heading), node("p", body));
  $("#now").append(node("small", "Updated " + updated));
  for (const [category, entries] of Object.entries(writings)) {
    const row = node("div", null, { class: "shelf" });
    row.append(node("h3", category + "/"), node("small", entries.length + " files"));
    entries.forEach((e) => row.append(node("button", e.title, { "data-book": e.file })));
    $("#writings").append(row);
  }
  if (!books.length) $("#writings").append(node("p", "No public entries yet."));
  $("#request").href = contacts.email + "?subject=Resume%20request";
  if (resume) {
    $("#availability").replaceWith(
      node("a", "Open resume PDF ↗", { href: resume, target: "_blank", class: "cta primary" }),
    );
    $('#home a[href="#resume"]').href = resume;
  }
  for (const a of all('a[href^="https:"]')) {
    a.target = "_blank";
    a.rel = "noopener";
  }
  scenes.forEach((el, i) => {
    el.tabIndex = -1;
    const panel = node("div", null, { class: "panel" });
    panel.append(...el.childNodes);
    const label = node("div", null, { class: "file" });
    label.append(
      node("span", "~/" + el.dataset.file),
      node("span", pad(i + 1) + " / " + pad(scenes.length)),
    );
    el.append(label, panel, node("i", null, { "aria-hidden": "true" }));
  });
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("#email").textContent);
      $("#copied").textContent = "Copied";
    } catch {
      const range = document.createRange();
      range.selectNodeContents($("#email"));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      $("#copied").textContent = "Email selected. Use Copy.";
    }
  };
}
