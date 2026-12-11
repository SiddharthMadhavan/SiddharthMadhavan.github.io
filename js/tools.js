import { $, node, scenes, projects, books, lab, contacts, roles, awards, lines } from "./content.js";
import { root, pathOf, resolve } from "./filesystem.js";
import { shell } from "./terminal.js";
import { resume } from "../data/library.js";

function match(label, query) {
  const text = label.toLowerCase(),
    start = text.indexOf(query);
  if (start >= 0) return { rank: start === 0 ? 0 : 1, chars: Array.from(query, (_, i) => start + i) };
  let pos = -1,
    chars = [];
  for (const c of query) {
    if (c === " ") continue;
    pos = text.indexOf(c, pos + 1);
    if (pos < 0) return null;
    chars.push(pos);
  }
  return { rank: 3 + (pos - chars[0] - chars.length) / text.length, chars };
}
export function tools(api) {
  const { show, go, book, read } = api,
    { terminal, registry } = shell(api);
  let recent = [];
  try {
    recent = JSON.parse(sessionStorage.getItem("recent") || "[]");
    if (!Array.isArray(recent)) recent = [];
  } catch {}
  const entries = [];
  const add = (label, run) => entries.push({ label, run });
  const link = (url) => () => window.open(url, "_blank", "noopener,noreferrer");
  add("Terminal / SiddShell", () => terminal());
  add("Files / Explorer", () => files());
  add("Projects / Overview", () => go("projects"));
  for (const el of scenes.filter((el) => !el.matches(".project")))
    add(el.dataset.file, () => go(el.id));
  for (const p of projects)
    add(p.title + " · " + p.category + " · " + p.details.at(-1), () => go(p.id));
  for (const [i, [title]] of roles.entries())
    add("Experience / " + title, () => {
      document.querySelectorAll("#experience details")[i].open = true;
      go("experience");
    });
  for (const a of awards) add("Achievements / " + a.text, () => go(a.to || "achievements"));
  for (const item of lab) add("Lab / " + item.name, () => go("lab"));
  for (const item of books) add("Writings / " + item.title, () => book(item.file));
  for (const key of ["education", "skills"])
    for (const part of lines("#" + key).split(/, |\n/)) add(key + " / " + part, () => go("about"));
  for (const key of Object.keys(contacts)) add("Contact / " + key, () => link(contacts[key])());
  for (const [cmd, { help }] of registry) add("> " + cmd + "  ·  " + help, () => terminal(cmd));
  function find() {
    const input = node("input", null, {
      placeholder: "Search files, skills or commands…",
      "aria-label": "Find",
      role: "combobox",
      "aria-expanded": "true",
      "aria-controls": "results",
      autocomplete: "off",
    });
    const list = node("div", null, { id: "results", role: "listbox", "aria-label": "Matches" });
    const status = node("small", null, { role: "status" });
    let results = [],
      active;
    function select(i) {
      if (!results.length) return;
      list.children[active]?.setAttribute("aria-selected", "false");
      active = (i + results.length) % results.length;
      const row = list.children[active];
      row.setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", row.id);
      row.scrollIntoView({ block: "nearest" });
    }
    function choose(index) {
      const item = results[index];
      if (!item) return;
      recent = [item.label, ...recent.filter((s) => s !== item.label)].slice(0, 5);
      try {
        sessionStorage.setItem("recent", JSON.stringify(recent));
      } catch {}
      item.run();
    }
    function render() {
      const q = input.value.trim().toLowerCase();
      results = entries
        .flatMap((item) => {
          const m = match(item.label, q);
          if (!m) return [];
          const order = recent.indexOf(item.label);
          return [{ ...item, ...m, rank: !q && order >= 0 ? order - 6 : m.rank }];
        })
        .sort((a, b) => a.rank - b.rank);
      list.replaceChildren();
      input.removeAttribute("aria-activedescendant");
      status.textContent = results.length
        ? q
          ? results.length + " matches"
          : recent.length
            ? "Recent first · ↑ ↓ to select"
            : "↑ ↓ to select · Enter to open"
        : "No matches";
      results.forEach(({ label, chars }, i) => {
        const row = node("button", null, {
          role: "option",
          id: "r" + i,
          class: "result",
          tabindex: -1,
        });
        let offset = 0;
        for (const j of chars) {
          row.append(label.slice(offset, j), node("mark", label[j]));
          offset = j + 1;
        }
        row.append(label.slice(offset));
        row.onclick = () => choose(i);
        list.append(row);
      });
      select(0);
    }
    input.oninput = render;
    input.onkeydown = (e) => {
      if (["ArrowUp", "ArrowDown", "Enter"].includes(e.key)) {
        e.preventDefault();
        if (e.key === "Enter") choose(active);
        else select(active + (e.key === "ArrowDown" ? 1 : -1));
      }
    };
    show("find", "Find / Portfolio", input, status, list);
    render();
  }
  function files(names = []) {
    const { entry } = resolve(pathOf(names)),
      columns = node("div", null, { class: "columns" });
    const left = node("div"),
      right = node("div");
    function button(parent, title, fn, selected = false) {
      const b = node("button", title);
      b.onclick = fn;
      if (selected) b.setAttribute("aria-current", "true");
      parent.append(b);
    }
    function launch(item) {
      if (item.action === "resume" && resume) return link(resume)();
      if (typeof item.action === "string") return go(item.action);
      const dest = item.action();
      if (dest.read) read(dest.read);
      else book(dest.book);
    }
    button(left, "~/", () => files([]), !names.length);
    for (const [key, item] of Object.entries(root.children))
      if (item.children) button(left, "├ " + key + "/", () => files([key]), names[0] === key);
    if (names.length) button(right, "← ..", () => files(names.slice(0, -1)));
    if (names.length && entry.action) button(right, "Open " + names.at(-1) + " →", () => launch(entry));
    for (const [key, item] of Object.entries(entry.children)) {
      if (key.startsWith(".")) continue;
      if (item.children) button(right, "[+] " + key + "/", () => files([...names, key]));
      else if (key.endsWith(".URL"))
        right.append(node("a", key + " ↗", { href: item.text, target: "_blank", rel: "noopener" }));
      else button(right, key, () => launch(item));
    }
    if (!Object.keys(entry.children).length) right.append(node("small", "Empty directory"));
    columns.append(left, right);
    show("files", "Files / " + pathOf(names), columns);
    $("button", right)?.focus();
  }
  return { find, terminal, files };
}
